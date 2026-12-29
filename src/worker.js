// Serves the static site from public/, plus a small API:
//   GET  /api/videos -> latest uploads from the YouTube channel's public RSS feed.
//                       A cron (every 5 minutes, see wrangler.jsonc) saves the list to KV and
//                       visitors read that copy. YouTube's feed often returns errors, so a
//                       failed fetch never replaces the last good list.
//   POST /api/subscribe -> newsletter signup. Saves to KV (binding LEADS) as a backup,
//                          forwards to Kit when the KIT_FORM_ID variable is set, and returns
//                          the free "Train in Cambodia" guide PDF link. /api/guide is an alias.
//   GET/POST /api/predict -> "Who wins?" for Bam Bam's fight. Votes are counted in the Predictions Durable Object.
//                          A name, Facebook or Instagram page is optional and copied to KV under "prediction:" so Zac can
//                          read them next to the "subscriber:" keys. None of that is ever shown.
//                          The wall (?wall=1, zaccrush.com/road-to-vortex/#picks) shows only people who asked to be on it:
//                          the name and place they typed there, their pick, and one of the ready-made lines. Never a page,
//                          a country or the id. They can take themselves off, and Zac can take anybody off (WALL_KEY).
//                          After the fight set PREDICT.result (only when Zac says).
//   POST /api/team -> the team calendar behind /team. Needs the team link's key in the Authorization header.
//                          Dates live in the TeamCalendar Durable Object only. This repo is public: never put them,
//                          or the key, in here. To change the link: new random key, put its SHA-256 in TEAM_KEY, deploy.

import { DurableObject } from "cloudflare:workers";

const PREDICT = {
  fight: "road-to-vortex-2026-12-28",
  picks: ["bambam", "varantak"],
  how: ["ko", "sub", "dec"],
  closes: Date.parse("2026-12-28T19:30:00+07:00"), // first fight of the night, Phnom Penh time
  result: { winner: "varantak", how: "dec" }, // three rounds, from Zac, 29 Dec 2026
};
// zaccrush.com shows the same game and shares the same count.
// Ready-made lines for the wall. The words, in English and Khmer, are in predict.js.
const WALL_LINES = ["stand", "heart", "first", "loud", "coco", "bow", "team", "sorry"];
// SHA-256 of the key in Zac's private link. The key itself is only in his link, never in this repo.
const WALL_KEY = "ba8de1ae2193755af6d60d34478a128e5cffe1be225c5bd570c77ebb48706770";
const TEAM_KEY = "0cfb3e77e266910460da3474bd1f8f57105a558cc6b4788640303e3399933191"; // same idea, for the team calendar
const LINKY = /https?:|www\.|\.(?:com|net|org|vn|kh|io|ru|xyz|top|shop|me)\b|[{}\\@]/i;
// Whole words only, and never "Porn": it is a common Khmer name.
const RUDE = /(?<![\p{L}])(fuck\p{L}*|motherfuck\p{L}*|(?:bull)?shits?|shitty|cunts?|bitch(?:es|y)?|assholes?|dicks?|pussy|nigg(?:er|a)s?|fag(?:got)?s?|retard(?:s|ed)?|whores?|sluts?|rap(?:e[ds]?|ists?|ing)|casinos?|viagra|địt|đụ|lồn|cặc|đéo|đĩ|đcm|đkm|vcl|clgt)(?![\p{L}])|ចុយ|ក្ដរ|ក្តរ|សំផឹង/iu;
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
    // Only people who pressed "Put me on the wall". pub is what the page sees; id is the phone's own secret and never leaves here.
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS wall (id TEXT PRIMARY KEY, pub TEXT NOT NULL UNIQUE, name TEXT NOT NULL, place TEXT NOT NULL DEFAULT '', line TEXT NOT NULL DEFAULT '', off INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL)"
    );
  }
  wall() {
    return this.ctx.storage.sql
      .exec("SELECT w.pub, w.name, w.place, w.line, w.at, p.pick, p.how FROM wall w JOIN picks p ON p.id = w.id WHERE w.off = 0 ORDER BY w.at DESC LIMIT 500")
      .toArray();
  }
  putOnWall(id, w) {
    const sql = this.ctx.storage.sql;
    const old = sql.exec("SELECT * FROM wall WHERE id = ?", id).toArray()[0];
    const pub = old?.pub || crypto.randomUUID().slice(0, 8);
    sql.exec("INSERT OR REPLACE INTO wall (id, pub, name, place, line, off, at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id, pub, w.name, w.place, w.line, old?.off || 0, old?.at || new Date().toISOString());
    return pub;
  }
  leaveWall(id) { this.ctx.storage.sql.exec("DELETE FROM wall WHERE id = ? AND off = 0", id); return this.wall(); }
  takeDown(pub) { this.ctx.storage.sql.exec("UPDATE wall SET off = 1 WHERE pub = ?", pub); return this.wall(); }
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
  if (request.method === "GET") {
    const counts = state(await box.counts());
    return reply(new URL(request.url).searchParams.has("wall") ? { ...counts, wall: await box.wall() } : counts);
  }
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  let d;
  try {
    d = await request.json();
  } catch {
    return reply({ error: "bad_request" }, 400);
  }
  // Coming off the wall works after the fight too.
  if (d?.down !== undefined) {
    const given = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(d.key || "")));
    if ([...new Uint8Array(given)].map((x) => x.toString(16).padStart(2, "0")).join("") !== WALL_KEY) return reply({ error: "not_you" }, 403);
    return reply({ ...state(await box.counts()), wall: d.down ? await box.takeDown(clip(String(d.down), 8)) : await box.wall() });
  }
  if (d?.wall === false && /^[a-z0-9-]{16,40}$/i.test(clip(d.id, 40))) return reply({ ...state(await box.counts()), wall: await box.leaveWall(clip(d.id, 40)) });
  if (!open) return reply({ ...state(await box.counts()), error: "closed" }, 409);
  if (clip(d?.website, 200)) return reply(state(await box.counts())); // bots fill the hidden field
  const id = clip(d?.id, 40);
  if (!/^[a-z0-9-]{16,40}$/i.test(id) || !PREDICT.picks.includes(d.pick)) return reply({ error: "bad_request" }, 400);
  if (d.how !== undefined && d.how !== "" && !PREDICT.how.includes(d.how)) return reply({ error: "bad_request" }, 400);
  const text = (v, n) => (typeof v === "string" ? clip(v.replace(/[\u0000-\u001f<>]/g, " "), n) : undefined);
  let onWall;
  if (d.wall && typeof d.wall === "object") {
    const tidy = (v) => String(v ?? "").normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}\u200e\u200f\u202a-\u202e\u2066-\u2069<>]/gu, "").replace(/\s+/g, " ").trim();
    const name = tidy(d.wall.name), place = tidy(d.wall.place);
    const bad = (v, max) => v.length > max || LINKY.test(v) || RUDE.test(v) || /\p{Nd}{5}/u.test(v);
    if (!/\p{L}/u.test(name) || bad(name, 30)) return reply({ error: "name" }, 422);
    if (place && (!/\p{L}/u.test(place) || bad(place, 30))) return reply({ error: "place" }, 422);
    onWall = { name, place, line: WALL_LINES.includes(d.wall.line) ? d.wall.line : "" };
    if (d.name === undefined) d.name = name;
  }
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
  if (!onWall) return reply(state(done.counts));
  const pub = await box.putOnWall(id, onWall);
  return reply({ ...state(done.counts), pub, wall: await box.wall() });
}

const sha256 = async (text) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map((x) => x.toString(16).padStart(2, "0")).join("");

const TEAM_KINDS = ["comp", "camp", "task", "merch", "away"];
const TEAM_STATUS = ["fixed", "plan", "tbc"];
const TEAM_WHO = ["zac", "brett", "staff"];
const TEAM_GROUPS = ["train", "camp", "room", "extra"]; // the price sheet's four lists
const TEAM_MAX = 1500; // dates, removed ones included

// The team calendar. Removing a date only hides it, so it can be put back.
// rev goes up with every change: saving over somebody else's newer change is refused.
export class TeamCalendar extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS dates (id TEXT PRIMARY KEY, first TEXT NOT NULL, last TEXT NOT NULL, time TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, place TEXT NOT NULL, who TEXT NOT NULL, note TEXT NOT NULL, link TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, gone INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 1, by TEXT NOT NULL, at TEXT NOT NULL)"
    );
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS prices (id TEXT PRIMARY KEY, grp TEXT NOT NULL, name TEXT NOT NULL, price TEXT NOT NULL, sure INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL, pos INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0, rev INTEGER NOT NULL DEFAULT 1, by TEXT NOT NULL, at TEXT NOT NULL)"
    );
  }
  list() {
    const sql = this.ctx.storage.sql;
    return {
      dates: sql.exec("SELECT * FROM dates WHERE gone = 0 ORDER BY first, time, title").toArray(),
      gone: sql.exec("SELECT * FROM dates WHERE gone = 1 ORDER BY at DESC LIMIT 20").toArray(),
      prices: sql.exec("SELECT * FROM prices WHERE gone = 0 ORDER BY pos, at").toArray(),
    };
  }
  // The price sheet. Same rules as the dates.
  savePrice(id, rev, d, by) {
    const sql = this.ctx.storage.sql;
    const at = new Date().toISOString();
    if (!id) {
      const { n, top } = sql.exec("SELECT COUNT(*) AS n, COALESCE(MAX(pos), 0) AS top FROM prices").one();
      if (n >= 300) return { error: "full" };
      id = crypto.randomUUID();
      sql.exec("INSERT INTO prices (id, grp, name, price, sure, note, pos, by, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", id, d.grp, d.name, d.price, d.sure, d.note, top + 1, by, at);
      return { id };
    }
    const old = sql.exec("SELECT rev, gone FROM prices WHERE id = ?", id).toArray()[0];
    if (!old || old.gone) return { error: "gone" };
    if (old.rev !== rev) return { error: "changed" };
    sql.exec("UPDATE prices SET grp = ?, name = ?, price = ?, sure = ?, note = ?, rev = rev + 1, by = ?, at = ? WHERE id = ?", d.grp, d.name, d.price, d.sure, d.note, by, at, id);
    return { id };
  }
  hidePrice(id, on, by) {
    const done = this.ctx.storage.sql.exec("UPDATE prices SET gone = ?, rev = rev + 1, by = ?, at = ? WHERE id = ?", on ? 1 : 0, by, new Date().toISOString(), id);
    return done.rowsWritten ? { id } : { error: "gone" };
  }
  save(id, rev, d, by) {
    const sql = this.ctx.storage.sql;
    const at = new Date().toISOString();
    if (!id) {
      if (sql.exec("SELECT COUNT(*) AS n FROM dates").one().n >= TEAM_MAX) return { error: "full" };
      id = crypto.randomUUID();
      sql.exec("INSERT INTO dates (id, first, last, time, title, kind, status, place, who, note, link, by, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        id, d.first, d.last, d.time, d.title, d.kind, d.status, d.place, d.who, d.note, d.link, by, at);
      return { id };
    }
    const old = sql.exec("SELECT rev, gone FROM dates WHERE id = ?", id).toArray()[0];
    if (!old || old.gone) return { error: "gone" };
    if (old.rev !== rev) return { error: "changed" };
    sql.exec("UPDATE dates SET first = ?, last = ?, time = ?, title = ?, kind = ?, status = ?, place = ?, who = ?, note = ?, link = ?, rev = rev + 1, by = ?, at = ? WHERE id = ?",
      d.first, d.last, d.time, d.title, d.kind, d.status, d.place, d.who, d.note, d.link, by, at, id);
    return { id };
  }
  flag(id, column, on, by) {
    const set = { done: "done = ?", gone: "gone = ?" }[column];
    const done = this.ctx.storage.sql.exec(`UPDATE dates SET ${set}, rev = rev + 1, by = ?, at = ? WHERE id = ?`, on ? 1 : 0, by, new Date().toISOString(), id);
    return done.rowsWritten ? { id } : { error: "gone" };
  }
}

const isDay = (v) => /^20\d\d-\d\d-\d\d$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v;

// Returns the tidy date, or the name of the box that is wrong.
function teamDate(v) {
  const line = (x, n) => clip(String(x ?? "").replace(/[\u0000-\u001f]/g, " "), n);
  const d = {
    first: line(v?.first, 10), last: line(v?.last, 10) || line(v?.first, 10), time: line(v?.time, 5), title: line(v?.title, 120),
    kind: v?.kind, status: v?.status, place: line(v?.place, 120), link: line(v?.link, 400),
    who: TEAM_WHO.filter((w) => Array.isArray(v?.who) && v.who.includes(w)).join(","),
    note: clip(String(v?.note ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, ""), 1500),
  };
  if (!d.title) return "title";
  if (!isDay(d.first)) return "first";
  if (!isDay(d.last) || d.last < d.first || Date.parse(d.last) - Date.parse(d.first) > 366 * 864e5) return "last";
  if (d.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.time)) return "time";
  if (!TEAM_KINDS.includes(d.kind)) return "kind";
  if (!TEAM_STATUS.includes(d.status)) return "status";
  if (d.link && !(URL.canParse(d.link) && /^https?:$/.test(new URL(d.link).protocol))) return "link";
  return d;
}

function teamPrice(v) {
  const line = (x, n) => clip(String(x ?? "").replace(/[\u0000-\u001f]/g, " "), n);
  const d = { grp: v?.grp, name: line(v?.name, 100), price: line(v?.price, 60), sure: v?.sure ? 1 : 0, note: clip(String(v?.note ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, ""), 800) };
  return !TEAM_GROUPS.includes(d.grp) ? "grp" : !d.name ? "name" : !d.price ? "price" : d;
}

async function team(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const key = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  if ((await sha256(key.slice(0, 200))) !== TEAM_KEY) return json({ error: "not_you" }, 403);
  let d;
  try {
    d = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const box = env.TEAM.get(env.TEAM.idFromName("jungle-grind"));
  const by = clip(d?.by, 30);
  const id = clip(d?.id, 40);
  let did = {};
  if (d?.act === "save") {
    const date = teamDate(d.date);
    if (typeof date === "string") return json({ error: "check", box: date }, 422);
    did = await box.save(id, Number(d.rev), date, by);
  } else if (d?.act === "done" || d?.act === "gone") {
    did = await box.flag(id, d.act, !!d.on, by);
  } else if (d?.act === "price") {
    const price = teamPrice(d.price);
    if (typeof price === "string") return json({ error: "check", box: price }, 422);
    did = await box.savePrice(id, Number(d.rev), price, by);
  } else if (d?.act === "price-gone") {
    did = await box.hidePrice(id, !!d.on, by);
  } else if (d?.act !== "list") {
    return json({ error: "bad_request" }, 400);
  }
  return json({ ...(await box.list()), ...did }, did.error ? 409 : 200);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/videos") return videos(env, ctx);
    if (url.pathname === "/api/subscribe" || url.pathname === "/api/guide") return subscribe(request, env, ctx);
    if (url.pathname === "/api/predict") return predict(request, env, ctx);
    if (url.pathname === "/api/team") return team(request, env);
    return env.ASSETS.fetch(request);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(refreshVideos(env));
  },
};
