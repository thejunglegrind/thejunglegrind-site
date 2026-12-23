#!/usr/bin/env python3
"""Rebuild public/llms-full.txt from public/llms.txt and the site's pages.

Run from the repo root after changing prices, FAQs or page copy:
    python3 tools/build-llms-full.py

llms.txt is written by hand (key facts + page index). This script copies it,
then adds each page's title, URL, description and every FAQ answer from the
page's FAQPage schema, so AI tools get the site's exact wording in one file.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
SITE = "https://thejunglegrind.com"

# Page order in the full file. Pages not listed here are skipped on purpose
# (404, newsletter archive, the gated guide).
PAGES = [
    ("mma.html", "/mma"),
    ("competitions.html", "/competitions"),
    ("faq.html", "/faq"),
    ("plan-your-trip.html", "/plan-your-trip"),
    ("from-the-us.html", "/from-the-us"),
    ("cambodia-vs-thailand-fight-camp.html", "/cambodia-vs-thailand-fight-camp"),
    ("cheap-mma-training-camp-asia.html", "/cheap-mma-training-camp-asia"),
    ("wrestling-bjj-training-vacation.html", "/wrestling-bjj-training-vacation"),
    ("martial-arts-in-cambodia.html", "/martial-arts-in-cambodia"),
    ("ratanakiri-adventures.html", "/ratanakiri-adventures"),
    ("train-in-cambodia.html", "/train-in-cambodia"),
    ("about-zac.html", "/about-zac"),
    ("zac-crush-cambodia.html", "/zac-crush-cambodia"),
    ("watch/why-zac-crush-built-a-gym-in-cambodia.html", "/watch/why-zac-crush-built-a-gym-in-cambodia"),
    ("watch/zac-crush-moves-to-ratanakiri.html", "/watch/zac-crush-moves-to-ratanakiri"),
    ("watch/zac-crush-wrestling-prey-veng.html", "/watch/zac-crush-wrestling-prey-veng"),
    ("watch/island-fight-koh-horai-cambodia.html", "/watch/island-fight-koh-horai-cambodia"),
    ("watch/zac-crush-fight-recap-kiri-super-fights.html", "/watch/zac-crush-fight-recap-kiri-super-fights"),
    ("bam-media.html", "/bam-media"),
    ("fightbook-mma.html", "/fightbook-mma"),
    ("videos.html", "/videos"),
    ("index.html", "/"),
]


def meta(src, pattern):
    m = re.search(pattern, src, re.S)
    return html.unescape(m.group(1)).strip() if m else ""


def faqs(src):
    out = []
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', src, re.S):
        data = json.loads(block)
        for node in data.get("@graph", [data]):
            if node.get("@type") == "FAQPage":
                for q in node["mainEntity"]:
                    out.append((q["name"].strip(), q["acceptedAnswer"]["text"].strip()))
    return out


def main():
    parts = [(PUBLIC / "llms.txt").read_text().rstrip(), "", "# Full text", ""]
    seen = set()
    for fname, path in PAGES:
        src = (PUBLIC / fname).read_text()
        title = meta(src, r"<title>(.*?)</title>")
        desc = meta(src, r'<meta name="description" content="(.*?)"')
        parts += [f"## {title}", "", f"URL: {SITE}{path}", "", desc, ""]
        qa = [(q, a) for q, a in faqs(src) if q.lower() not in seen]
        for q, a in qa:
            seen.add(q.lower())
            parts += [f"### {q}", "", a, ""]
    text = "\n".join(parts).rstrip() + "\n"
    (PUBLIC / "llms-full.txt").write_text(text)
    print(f"wrote public/llms-full.txt ({len(text):,} chars, {len(seen)} Q&As)")


if __name__ == "__main__":
    main()
