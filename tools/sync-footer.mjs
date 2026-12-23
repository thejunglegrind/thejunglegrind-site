#!/usr/bin/env node
// Puts the footer from tools/footer.html on every page in public/.
//
// Runs by itself on every Cloudflare build ("build" in wrangler.jsonc), so all
// published pages carry the same footer. To change the footer, edit
// tools/footer.html, then run this to update the copies in the repo:
//     node tools/sync-footer.mjs
//
// A page with no footer gets one after </main>. Icons the footer uses are
// copied from the home page if a page lacks them. The build stops with an
// error if a page can't be given the footer.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const pub = join(root, "public");
const footer = readFileSync(join(root, "tools/footer.html"), "utf8").trim();
const home = readFileSync(join(pub, "index.html"), "utf8");
const footerRe = /[ \t]*<footer\b[^>]*class="site"[^>]*>[\s\S]*?<\/footer>/g;
const iconIds = [...new Set([...footer.matchAll(/href="#(i-\w+)"/g)].map((m) => m[1]))];
const icons = Object.fromEntries(
  iconIds.map((id) => {
    const symbol = home.match(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`));
    if (!symbol) throw new Error(`public/index.html: missing icon ${id}`);
    return [id, symbol[0]];
  }),
);

let changed = 0;
const pages = readdirSync(pub, { recursive: true }).filter((f) => f.endsWith(".html") && !f.startsWith("email"));
for (const page of pages) {
  const file = join(pub, page);
  const old = readFileSync(file, "utf8");
  let html = old;

  const found = html.match(footerRe)?.length ?? 0;
  if (found > 1) throw new Error(`public/${page}: ${found} site footers, expected one`);
  if (found) html = html.replace(footerRe, () => `  ${footer}`);
  else if (html.includes("</main>")) html = html.replace("</main>", () => `</main>\n\n  ${footer}`);
  else throw new Error(`public/${page}: no footer and no </main> to put one after`);

  if (!html.includes('href="/styles.css')) throw new Error(`public/${page}: does not load /styles.css, so the footer would be unstyled`);

  const missing = iconIds.filter((id) => !html.includes(`id="${id}"`)).map((id) => icons[id]);
  if (missing.length) {
    const block = missing.join("\n    ");
    html = html.includes("<symbol ")
      ? html.replace("<symbol ", () => `${block}\n    <symbol `)
      : html.replace(/<body[^>]*>/, (body) => `${body}\n  <svg width="0" height="0" style="position:absolute" aria-hidden="true">\n    ${block}\n  </svg>`);
  }

  if (html !== old) {
    writeFileSync(file, html);
    changed++;
    console.log(`footer updated: public/${page}`);
  }
}
console.log(`footer: ${pages.length} pages match tools/footer.html (${changed} updated)`);
