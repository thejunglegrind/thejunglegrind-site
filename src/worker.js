// Serves the static site from public/, plus a small API:
//   GET  /api/videos -> latest uploads from the YouTube channel's public RSS feed.
//                       A cron (every 5 minutes, see wrangler.jsonc) saves the list to KV and
//                       visitors read that copy. YouTube's feed often returns errors, so a
//                       failed fetch never replaces the last good list.
//   POST /api/subscribe -> newsletter signup. Saves to KV (binding LEADS) as a backup,
//                          forwards to Kit when the KIT_FORM_ID variable is set, and returns
//                          the free "Train in Cambodia" guide PDF link. /api/guide is an alias.

const CHANNEL_ID = "UCSsgHh7QJRJZFD9Rp3LqFVQ"; // youtube.com/@TheJungleGrindWithZac
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const VIDEOS_KEY = "videos:latest"; // in the LEADS KV namespace, next to the "subscriber:" keys
const STALE_MS = 15 * 60 * 1000; // older than this means the cron missed, so a visit refreshes it
const FEED_ATTEMPTS = 3;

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

async function fetchFeed() {
  let error;
  for (let i = 0; i < FEED_ATTEMPTS; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1000));
    try {
      // no-store: Cloudflare's own cache can keep serving an old feed while YouTube is failing.
      const res = await fetch(FEED_URL, { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = parseFeed(await res.text());
      if (!list.length) throw new Error("no videos in feed");
      return list;
    } catch (err) {
      error = err;
    }
  }
  throw error;
}

// Returns the fresh list, or null when YouTube is failing (the saved list is left alone).
async function refreshVideos(env) {
  let list;
  try {
    list = await fetchFeed();
  } catch (err) {
    console.log(`YouTube feed failed: ${err}`);
    return null;
  }
  try {
    await env.LEADS?.put(VIDEOS_KEY, JSON.stringify({ videos: list, checkedAt: Date.now() }));
  } catch (err) {
    console.log(`Saving videos failed: ${err}`);
  }
  return list;
}

async function videos(env, ctx) {
  let saved = null;
  try {
    saved = await env.LEADS?.get(VIDEOS_KEY, "json");
  } catch (err) {
    console.log(`Reading videos failed: ${err}`);
  }
  if (saved?.videos?.length) {
    if (Date.now() - saved.checkedAt > STALE_MS) ctx.waitUntil(refreshVideos(env));
    return json({ videos: saved.videos });
  }
  const list = await refreshVideos(env);
  return list ? json({ videos: list }) : json({ videos: [], error: "feed_unavailable" }, 502);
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
    if (url.pathname === "/api/videos") return videos(env, ctx);
    if (url.pathname === "/api/subscribe" || url.pathname === "/api/guide") return subscribe(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshVideos(env));
  },
};
