// Serves the static site from public/, plus two small APIs:
//   GET /api/videos -> latest uploads from the YouTube channel's public RSS feed.
// Cached at the edge for 30 minutes, so new uploads appear on /videos automatically.
//   POST /api/waitlist -> Adventures waitlist signups (KV + email to the brand inbox).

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

// POST /api/waitlist -> saves an Adventures waitlist signup to KV (WAITLIST) and
// emails it to The Jungle Grind inbox via the send_email binding (WAITLIST_EMAIL).
const WAITLIST_TO = "thejunglegrind1@gmail.com";
const WAITLIST_FROM = "waitlist@thejunglegrind.com";
const TRIPS = ["Banlung Lakes Day", "Sesan River Expedition", "The Jungle Grind Week", "Not sure yet / custom"];
const GROUPS = ["1", "2", "3", "4", "5", "6", "7+"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v, max) {
  return String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function waitlist(request, env, ctx) {
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
  const type = request.headers.get("content-type") || "";
  const wantsJson = type.includes("application/json") || (request.headers.get("accept") || "").includes("application/json");
  let raw = {};
  try {
    if (type.includes("application/json")) raw = await request.json();
    else raw = Object.fromEntries((await request.formData()).entries());
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }

  const done = (extra = {}) =>
    wantsJson
      ? json({ ok: true, ...extra })
      : Response.redirect(new URL("/adventures?waitlist=joined#waitlist", request.url).toString(), 303);

  // Spam traps: hidden field filled, or submitted faster than a human could.
  const t = Number(raw.t);
  if (clean(raw.website, 200) || (t && Date.now() - t < 2500)) return done();

  const entry = {
    name: clean(raw.name, 80),
    email: clean(raw.email, 120).toLowerCase(),
    whatsapp: clean(raw.whatsapp, 30),
    trip: TRIPS.includes(clean(raw.trip, 60)) ? clean(raw.trip, 60) : "Not sure yet / custom",
    dates: clean(raw.dates, 80),
    group: GROUPS.includes(clean(raw.group, 3)) ? clean(raw.group, 3) : "",
    notes: String(raw.notes ?? "").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ").trim().slice(0, 600),
  };
  if (!entry.name) return json({ ok: false, error: "name_required" }, 400);
  if (entry.email && !EMAIL_RE.test(entry.email)) return json({ ok: false, error: "email_invalid" }, 400);
  if (!entry.email && !entry.whatsapp) return json({ ok: false, error: "contact_required" }, 400);

  const at = new Date().toISOString();
  const id = `${at}_${crypto.randomUUID().slice(0, 8)}`;
  const record = { ...entry, at, country: request.cf?.country || "", page: request.headers.get("referer") || "" };

  let saved = false;
  if (env.WAITLIST) {
    try {
      await env.WAITLIST.put(`signup:${id}`, JSON.stringify(record));
      saved = true;
    } catch (err) {
      console.error("waitlist kv", err);
    }
  }

  let emailed = false;
  if (env.WAITLIST_EMAIL) {
    const wa = entry.whatsapp.replace(/[^\d]/g, "");
    const text = [
      `New Adventures waitlist signup`,
      ``,
      `Name: ${entry.name}`,
      `Trip: ${entry.trip}`,
      `Preferred dates: ${entry.dates || "-"}`,
      `Group size: ${entry.group || "-"}`,
      `Email: ${entry.email || "-"}`,
      `WhatsApp: ${entry.whatsapp || "-"}${wa ? `  (https://wa.me/${wa})` : ""}`,
      `Notes: ${entry.notes || "-"}`,
      ``,
      `Country: ${record.country || "-"}`,
      `Received: ${at}`,
      `Ref: ${id}`,
      ``,
      entry.email ? `Reply to this email to answer ${entry.name} directly.` : `No email given. Reply on WhatsApp.`,
    ].join("\n");
    const msg = {
      from: { email: WAITLIST_FROM, name: "Jungle Grind Waitlist" },
      to: WAITLIST_TO,
      subject: `Waitlist: ${entry.trip} - ${entry.name}${entry.group ? ` (${entry.group})` : ""}`,
      text,
    };
    if (entry.email) msg.replyTo = { email: entry.email, name: entry.name };
    try {
      await env.WAITLIST_EMAIL.send(msg);
      emailed = true;
    } catch (err) {
      console.error("waitlist email", err && (err.code || err.message || err));
    }
  }

  if (!saved && !emailed) return json({ ok: false, error: "unavailable" }, 503);
  if (saved && env.WAITLIST) ctx.waitUntil(env.WAITLIST.put(`signup:${id}`, JSON.stringify({ ...record, emailed })).catch(() => {}));
  return done({ saved, emailed });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/videos") return videos(request, ctx);
    if (url.pathname === "/api/waitlist") return waitlist(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
};
