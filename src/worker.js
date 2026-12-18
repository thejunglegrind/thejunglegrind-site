// Serves the static site from public/, plus one small API:
//   GET /api/videos -> latest uploads from the YouTube channel's public RSS feed.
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/videos") return videos(request, ctx);
    return env.ASSETS.fetch(request);
  },
};
