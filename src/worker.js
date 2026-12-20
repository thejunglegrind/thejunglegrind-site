// Serves the static site from public/, plus a small API:
//   GET  /api/videos -> latest uploads from the YouTube channel's public RSS feed.
//   POST /api/subscribe -> newsletter signup. Saves to KV (binding LEADS) as a backup,
//                          forwards to Kit when the KIT_FORM_ID variable is set, and returns
//                          the free "Train in Cambodia" guide PDF link. /api/guide is an alias.
// Cached at the edge for 30 minutes, so new uploads appear on /videos automatically.

const CHANNEL_ID = "UCSsgHh7QJRJZFD9Rp3LqFVQ"; // youtube.com/@TheJungleGrindWithZac
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const CACHE_SECONDS = 1800;

function decode(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();
}

function pick(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1]) : "";
}

function parseFeed(xml) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return entries
    .map((e) => ({
      id: pick(e, "yt:videoId"),
      title: pick(e, "title"),
      published: pick(e, "published"),
    }))
    .filter((v) => /^[\w-]{11}$/.test(v.id));
}

async function videos(request, ctx) {
  const cache = caches.default;
  const key = new Request(new URL("/api/videos", request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;

  let body;
  let status = 200;
  try {
    const res = await fetch(FEED_URL, { cf: { cacheTtl: CACHE_SECONDS } });
    if (!res.ok) throw new Error(`feed ${res.status}`);
    body = { videos: parseFeed(await res.text()) };
  } catch (err) {
    body = { videos: [], error: "feed_unavailable" };
    status = 502;
  }

  const response = new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": status === 200 ? `public, max-age=${CACHE_SECONDS}` : "no-store",
    },
  });
  if (status === 200) ctx.waitUntil(cache.put(key, response.clone()));
  return response;
}

const GUIDE_PDF = "/guides/train-in-cambodia.pdf";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

const clip = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

async function subscribe(request, env, ctx) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let data;
  try {
    const type = request.headers.get("content-type") || "";
    data = type.includes("application/json")
      ? await request.json()
      : Object.fromEntries(await request.formData());
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  // Honeypot: bots fill the hidden "website" field. Pretend it worked.
  if (clip(data.website, 200)) return json({ ok: true, download: GUIDE_PDF });

  const email = clip(data.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "invalid_email" }, 400);

  const lead = {
    type: "newsletter",
    source: "train-in-cambodia-guide",
    email,
    name: clip(data.name, 80),
    level: clip(data.level, 40),
    page: clip(data.page, 80),
    country: request.cf?.country || "",
    at: new Date().toISOString(),
  };
  if (env.LEADS) {
    // One key per email, so repeat downloads don't create duplicates.
    await env.LEADS.put(`subscriber:${email}`, JSON.stringify(lead), {
      metadata: { name: lead.name, level: lead.level, country: lead.country, at: lead.at },
    });
  }
  if (env.KIT_FORM_ID) {
    // Kit (kit.com) public form endpoint. Set KIT_FORM_ID in the Worker's variables to switch it on.
    const form = new URLSearchParams({ email_address: email });
    if (lead.name) form.set("fields[first_name]", lead.name);
    ctx.waitUntil(
      fetch(`https://app.kit.com/forms/${encodeURIComponent(env.KIT_FORM_ID)}/subscriptions`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
        body: form,
      })
        .then((r) => { if (!r.ok) console.log(`Kit forward failed: HTTP ${r.status}`); })
        .catch((e) => console.log(`Kit forward error: ${e}`))
    );
  }
  return json({ ok: true, download: GUIDE_PDF });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/videos") return videos(request, ctx);
    if (url.pathname === "/api/subscribe" || url.pathname === "/api/guide") return subscribe(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
