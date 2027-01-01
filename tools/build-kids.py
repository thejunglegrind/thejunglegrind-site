#!/usr/bin/env python3
"""Builds /kids: a clip and a profile for each kid who trains with Zac, English and Khmer side by side.

    python3 tools/build-kids.py && node tools/sync-footer.mjs

Zac asked on Jan 1, 2027: each kid's best take, a full profile of what they like, English and Khmer, like the Ocean Club page on zaccrush.com.
- What they like comes only from what they say in the video. Add nothing of our own.
- First names only: no surnames, ages or schools. The profiles stay out of search snippets (data-nosnippet), the structured data and the llms files.
- The Khmer lines were written down from the recording with speech recognition, and our own Khmer was written by Claude: have a native speaker read both.
- Clips: public/video/kids/kid-N.mp4, 3:4, loud (-12 LUFS), no words on the picture. Photos: public/img/kids/kid-N.jpg.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
URL = "https://thejunglegrind.com/kids"
TITLE = "The Kids of The Jungle Grind | ក្មេងៗនៃ The Jungle Grind"
DESC = "Meet five kids who train with Zac Crush in Banlung, Ratanakiri, Cambodia. They say why they like wrestling and MMA, in Khmer and English."

# who = (English, Khmer); likes = (English, Khmer); lines = (start, end, Khmer as said, English), in seconds of the clip
KIDS = [
    dict(who=("Sithideth", "ស៊ីធីដេត"), likes=[
            ("Wrestling and MMA", "ចំបាប់ និង MMA"),
            ("A sport that keeps you healthy", "កីឡាដែលជួយឱ្យសុខភាពល្អ")],
         lines=[(.2, 1.25, "ខ្ញុំបាទឈ្មោះ ស៊ីធីដេត។", "My name is Sithideth."),
                (1.25, 3.52, "មូលហេតុដែលខ្ញុំមកហាត់ Wrestling ឬក៏ MMA នេះ", "The reason I come to train wrestling, or MMA,"),
                (3.52, 4.9, "ព្រោះខ្ញុំស្រលាញ់សុខភាពខ្ញុំ", "is that I love my health,"),
                (4.9, 6.45, "ហើយខ្ញុំស្រលាញ់កីឡានេះផងដែរ។", "and I love this sport too.")]),
    dict(who=("Lyheng", "លីហេង"), likes=[
            ("This sport, ever since Lyheng was little", "កីឡានេះ តាំងពីតូច"),
            ("Good health", "សុខភាពល្អ"),
            ("Getting stronger", "បង្កើនកម្លាំង")],
         lines=[(.1, 1.12, "ខ្ញុំបាទឈ្មោះ លីហេង។", "My name is Lyheng."),
                (1.12, 3.8, "មូលហេតុដែលខ្ញុំមកហាត់កីឡាមួយនេះ", "The reason I come to train this sport"),
                (3.8, 6.3, "ព្រោះតែដើម្បីធ្វើឱ្យសុខភាពល្អ", "is to be healthy"),
                (6.3, 8.2, "និងបង្កើនកម្លាំង។", "and to get stronger."),
                (8.2, 10.95, "ហើយមួយទៀត ដោយសារខ្ញុំស្រលាញ់តាំងពីតូច។", "And one more thing: I’ve loved it since I was little.")]),
    dict(who=("Visith", "វិសិទ្ធ"), likes=[
            ("This sport", "កីឡានេះ"),
            ("Building ability", "បង្កើនសមត្ថភាព"),
            ("Good health", "សុខភាពល្អ")],
         lines=[(.1, 1.5, "ខ្ញុំឈ្មោះ វិសិទ្ធ។", "My name is Visith."),
                (2.6, 6.15, "មូលហេតុដែលខ្ញុំចូលចិត្តកីឡានេះ", "The reason I like this sport"),
                (6.15, 8.15, "ព្រោះវាបង្កើនសមត្ថភាព", "is that it builds my ability"),
                (8.15, 9.65, "និងសុខភាព។", "and my health.")]),
    dict(who=("Sovannreaksa", "សុវណ្ណរក្សា"), likes=[
            ("The training itself", "ការវឹកហាត់"),
            ("Good health", "សុខភាពល្អ"),
            ("Building ability", "បង្កើនសមត្ថភាព")],
         lines=[(.1, 1.6, "ខ្ញុំបាទឈ្មោះ សុវណ្ណរក្សា។", "My name is Sovannreaksa."),
                (1.8, 4.98, "មូលហេតុដែលខ្ញុំចូលចិត្តការវឹកហាត់នេះ", "The reason I like this training"),
                (4.98, 8.5, "ព្រោះវាបង្កើនសុខភាពល្អ", "is that it builds good health"),
                (8.5, 10.25, "និងបង្កើនសមត្ថភាព។", "and builds my ability.")]),
    dict(who=("Sovannvireak", "សុវណ្ណវីរៈ"), likes=[
            ("This sport", "កីឡានេះ"),
            ("Movies where people fight", "រឿងដែលគេវាយគ្នា"),
            ("Training for real, after seeing it in movies", "ចង់ហាត់ដែរ ក្រោយពីឃើញក្នុងរឿង")],
         lines=[(.1, 1.7, "ខ្ញុំឈ្មោះ សុវណ្ណវីរៈ។", "My name is Sovannvireak."),
                (1.9, 3.3, "ខ្ញុំចូលចិត្តកីឡានេះ។", "I like this sport."),
                (3.3, 5.85, "ខ្ញុំឃើញគេ មើលរឿងចឹង", "I saw people doing it, watching movies,"),
                (5.85, 8.2, "រហូតទៅ ខ្ញុំចង់ហាត់ដែរ។", "until I wanted to train too.")]),
]


def km(s, tag="span"):
    return f'<{tag} class="km" lang="km">{s}</{tag}>'


def kid(n, k):
    en, kh = k["who"]
    likes = "".join(f"<li>{a}{km(b)}</li>" for a, b in k["likes"])
    lines = "".join(f'<li data-a="{a}" data-b="{b}">{km(h)}<span>{e}</span></li>' for a, b, h, e in k["lines"])
    return f'''        <article class="kid" id="kid-{n}">
          <video src="/video/kids/kid-{n}.mp4" poster="/img/kids/kid-{n}.jpg" width="720" height="960" controls playsinline preload="none" aria-label="{en} says why they train, in Khmer"></video>
          <div class="kid-text">
            <h2>{en}{km(kh)}</h2>
            <h3>Likes {km("ចូលចិត្ត")}</h3>
            <ul class="kid-likes">{likes}</ul>
            <h3>In the video {km("ក្នុងវីដេអូ")}</h3>
            <ul class="kid-lines">{lines}</ul>
          </div>
        </article>'''


src = (PUB / "bam-media.html").read_text()
sprite = src[src.index('<svg width="0"'):src.index('<header class="site">')]
header = src[src.index('<header class="site">'):src.index("<main>")]
footer = (ROOT / "tools/footer.html").read_text().strip()
ld = {"@context": "https://schema.org", "@type": "WebPage", "@id": URL + "#page", "url": URL, "name": TITLE, "description": DESC, "inLanguage": ["en", "km"],
      "isPartOf": {"@id": "https://thejunglegrind.com/#site"}, "about": {"@type": "Organization", "@id": "https://thejunglegrind.com/#org", "name": "The Jungle Grind", "url": "https://thejunglegrind.com/"}}
CSS = '''
    .km { font-family: "Kantumruy Pro", "Khmer OS", "Noto Sans Khmer", sans-serif; line-height: 1.7; }
    :is(h1, h2) .km { display: block; font-family: Koulen, "Khmer OS Muol Light", sans-serif; line-height: 1.5; font-size: .72em; color: var(--sun-2); }
    #kids-all { font-family: inherit; }
    .kids-top h1 { font-size: clamp(2.6rem, 8vw, 4.6rem); }
    .kids { display: grid; gap: clamp(56px, 8vw, 96px); }
    .kid { display: grid; gap: 24px; align-items: center; scroll-margin-top: 90px; }
    .kid video { display: block; width: 100%; height: auto; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 18px; background: var(--card); }
    .kid h2 { font-size: clamp(2rem, 6vw, 3.2rem); overflow-wrap: anywhere; }
    .kid h3 { font-size: 1.15rem; margin: 22px 0 10px; color: var(--sun-2); }
    .kid h3 .km { font-weight: 700; margin-left: .35em; }
    .kid ul { list-style: none; margin: 0; padding: 0; }
    .kid-likes { display: grid; gap: 12px; font-weight: 800; }
    .kid-likes .km { display: block; font-weight: 400; color: var(--muted); }
    .kid-lines { display: grid; gap: 4px; }
    .kid-lines li { padding: 6px 12px; margin-left: -12px; border-radius: 10px; transition: background .2s; }
    .kid-lines li.on { background: var(--card-2); }
    .kid-lines span { display: block; }
    .kid-lines .km { font-weight: 600; }
    .kid-lines span:not(.km) { color: var(--muted); }
    @media (min-width: 760px) {
      .kid { grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: clamp(32px, 5vw, 64px); }
      .kid:nth-child(even) video { order: 2; }
    }
    @media (prefers-reduced-motion: reduce) { .kid-lines li { transition: none; } }'''
JS = '''
    (function () {
      var v = [].slice.call(document.querySelectorAll('.kid video')), all = false;
      function go(i) {
        v[i].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        var p = v[i].play(); if (p) p.catch(function () { all = false; });
      }
      v.forEach(function (m, i) {
        var li = [].slice.call(m.parentNode.querySelectorAll('.kid-lines li'));
        m.addEventListener('play', function () { v.forEach(function (o) { if (o !== m) o.pause(); }); });
        m.addEventListener('timeupdate', function () {
          li.forEach(function (l) { l.classList.toggle('on', !m.ended && m.currentTime >= +l.dataset.a && m.currentTime < +l.dataset.b); });
        });
        m.addEventListener('pause', function () { if (!m.ended) all = false; });
        m.addEventListener('ended', function () { if (all && v[i + 1]) go(i + 1); else all = false; });
      });
      var b = document.getElementById('kids-all'); b.hidden = false;
      b.addEventListener('click', function () { v.forEach(function (m) { if (m.currentTime) m.currentTime = 0; }); all = true; go(0); });
    })();'''
page = f'''<!DOCTYPE html>
<!-- Built by tools/build-kids.py. Edit that file, not this one. -->
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{TITLE}</title>
  <meta name="description" content="{DESC}">
  <link rel="canonical" href="{URL}">
  <meta name="theme-color" content="#08251a">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="The Jungle Grind">
  <meta property="og:title" content="{TITLE}">
  <meta property="og:description" content="{DESC}">
  <meta property="og:url" content="{URL}">
  <meta property="og:image" content="https://thejunglegrind.com/og-image-v2.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="The Jungle Grind">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@400;600;800&family=Kantumruy+Pro:wght@400;600;700&family=Koulen&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  <style>{CSS}
  </style>
  <script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=1)}
  </script>
</head>
<body>
  {sprite}{header}<main>
    <section class="page-hero kids-top">
      <div class="wrap">
        <h1>Meet the kids.{km("ស្គាល់ក្មេងៗរបស់យើង")}</h1>
        <p class="muted">Five kids who train with Zac Crush in Banlung, Ratanakiri. They say why they like it, in their own words.</p>
        {km("ក្មេងៗ ៥ នាក់ ដែលហាត់ជាមួយ Zac Crush នៅបានលុង ខេត្តរតនគិរី។ ពួកគេប្រាប់ពីមូលហេតុដែលពួកគេចូលចិត្ត។", "p")}
        <div class="cta-row"><button class="btn btn-primary" id="kids-all" type="button" hidden>Watch all five&nbsp;{km("មើលទាំង ៥")}</button></div>
      </div>
    </section>
    <section data-nosnippet>
      <div class="wrap kids">
{chr(10).join(kid(n, k) for n, k in enumerate(KIDS, 1))}
      </div>
    </section>
    <section class="alt">
      <div class="wrap">
        <h2>Train with us.{km("មកហាត់ជាមួយយើង")}</h2>
        <p class="muted">Local athletes train free at Jungle Grind MMA.</p>
        {km("អត្តពលិកក្នុងស្រុកហាត់ឥតគិតថ្លៃ នៅ Jungle Grind MMA។", "p")}
        <div class="cta-row"><a class="btn btn-primary" href="/mma#book">Message Zac&nbsp;{km("ផ្ញើសារទៅ Zac")}</a><a class="btn btn-ghost" href="/bam-bam">Meet BAM BAM&nbsp;{km("ស្គាល់ BAM BAM")}</a></div>
      </div>
    </section>
  </main>

  {footer}
  <script>{JS}
  </script>
</body>
</html>
'''
(PUB / "kids.html").write_text(page)
print("built public/kids.html:", len(KIDS), "kids")
