// Serves the static site from public/, plus a small API:
//   GET  /api/videos -> latest uploads from the YouTube channel's public RSS feed.
//                       A cron (every 5 minutes, see wrangler.jsonc) saves the list to KV and
//                       visitors read that copy. YouTube's feed often returns errors, so a
//                       failed fetch never replaces the last good list.
//   POST /api/subscribe -> newsletter signup. Saves to KV (binding LEADS) as a backup,
//                          forwards to Kit when the KIT_FORM_ID variable is set, and returns
//                          the free "Train in Cambodia" guide PDF link. /api/guide is an alias.
//   GET/POST /api/predict -> "Who wins?" for Bam Bam's fight. Votes are counted in the Predictions Durable Object.
//                          A name, Facebook or Instagram page is optional, never shown on the site, and copied to KV
//                          under "prediction:" so Zac can read them next to the "subscriber:" keys.
//                          After the fight set PREDICT.result (only when Zac says).

import { DurableObject } from "cloudflare:workers";

const PREDICT = {
  fight: "road-to-vortex-2026-12-28",
  picks: ["bambam", "varantak"],
  how: ["ko", "sub", "dec"],
  closes: Date.parse("2026-12-28T19:30:00+07:00"), // first fight of the night, Phnom Penh time
  result: null, // e.g. { winner: "bambam", how: "sub" }
};
// zaccrush.com shows the same game and shares the same count.
const PREDICT_ORIGINS = /^https:\/\/(www\.)?(zaccrush\.com|thejunglegrind\.com)$/;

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

// One object holds every vote for a fight, so the count is exact.
export class Predictions extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.recent = new Map(); // hashed address -> [count, window start], in memory only
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS picks (id TEXT PRIMARY KEY, pick TEXT NOT NULL, how TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', facebook TEXT NOT NULL DEFAULT '', instagram TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT '', at TEXT NOT NULL)"
    );
  }
  counts() {
    const out = Object.fromEntries(PREDICT.picks.map((p) => [p, { total: 0, ko: 0, sub: 0, dec: 0 }]));
    for (const r of this.ctx.storage.sql.exec("SELECT pick, how, COUNT(*) AS n FROM picks GROUP BY pick, how")) {
      if (!out[r.pick]) continue;
      out[r.pick].total += r.n;
      if (r.how) out[r.pick][r.how] += r.n;
    }
    return out;
  }
  // Generous on purpose: a whole arena can share one address.
  tooMany(who) {
    const now = Date.now();
    const [n, since] = this.recent.get(who) || [0, now];
    if (this.recent.size > 5000) this.recent.clear();
    this.recent.set(who, now - since > 3600e3 ? [1, now] : [n + 1, since]);
    return now - since <= 3600e3 && n >= 600;
  }
  vote(v, who) {
    const sql = this.ctx.storage.sql;
    const old = sql.exec("SELECT * FROM picks WHERE id = ?", v.id).toArray()[0];
    if (!old && this.tooMany(who)) return null;
    const row = { ...old, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) };
    if (old && v.pick && v.pick !== old.pick && v.how === undefined) row.how = "";
    sql.exec(
      "INSERT OR REPLACE INTO picks (id, pick, how, name, facebook, instagram, country, lang, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      row.id, row.pick, row.how || "", row.name || "", row.facebook || "", row.instagram || "", row.country || "", row.lang || "", old?.at || new Date().toISOString()
    );
    return { counts: this.counts(), row };
  }
}

async function predict(request, env, ctx) {
  const origin = request.headers.get("origin") || "";
  const reply = (body, status = 200) => {
    const res = json(body, status);
    if (PREDICT_ORIGINS.test(origin)) res.headers.set("access-control-allow-origin", origin);
    res.headers.set("vary", "origin");
    return res;
  };
  if (request.method === "OPTIONS") {
    const res = new Response(null, { status: 204 });
    if (PREDICT_ORIGINS.test(origin)) {
      res.headers.set("access-control-allow-origin", origin);
      res.headers.set("access-control-allow-methods", "GET, POST");
      res.headers.set("access-control-allow-headers", "content-type");
      res.headers.set("access-control-max-age", "86400");
    }
    return res;
  }
  const box = env.PREDICTIONS.get(env.PREDICTIONS.idFromName(PREDICT.fight));
  const open = !PREDICT.result && Date.now() < PREDICT.closes;
  const state = (counts) => ({ counts, open, closes: PREDICT.closes, result: PREDICT.result });
  if (request.method === "GET") return reply(state(await box.counts()));
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  if (!open) return reply({ ...state(await box.counts()), error: "closed" }, 409);

  let d;
  try {
    d = await request.json();
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  if (clip(d?.website, 200)) return reply(state(await box.counts())); // bots fill the hidden field
  const id = clip(d?.id, 40);
  if (!/^[a-z0-9-]{16,40}$/i.test(id) || !PREDICT.picks.includes(d.pick)) return reply({ error: "bad_request" }, 400);
  if (d.how !== undefined && d.how !== "" && !PREDICT.how.includes(d.how)) return reply({ error: "bad_request" }, 400);
  const text = (v, n) => (typeof v === "string" ? clip(v.replace(/[\u0000-\u001f<>]/g, " "), n) : undefined);
  const vote = {
    id, pick: d.pick, how: d.how, name: text(d.name, 60), facebook: text(d.facebook, 120), instagram: text(d.instagram, 120),
    country: request.cf?.country || "", lang: d.lang === "km" ? "km" : "en",
  };
  const done = await box.vote(vote, request.headers.get("cf-connecting-ip") || "");
  if (!done) return reply({ error: "slow_down" }, 429);
  const r = done.row;
  if (env.LEADS && (vote.name || vote.facebook || vote.instagram)) {
    const lead = { fight: PREDICT.fight, pick: r.pick, how: r.how || "", name: r.name || "", facebook: r.facebook || "", instagram: r.instagram || "", country: r.country, at: new Date().toISOString() };
    ctx.waitUntil(
      env.LEADS.put(`prediction:${PREDICT.fight}:${id}`, JSON.stringify(lead), { metadata: { name: lead.name, pick: lead.pick, how: lead.how } })
        .catch((e) => console.log(`Saving prediction failed: ${e}`))
    );
  }
  return reply(state(done.counts));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/videos") return videos(env, ctx);
    if (url.pathname === "/api/subscribe" || url.pathname === "/api/guide") return subscribe(request, env, ctx);
    if (url.pathname === "/api/predict") return predict(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshVideos(env));
  },
};
