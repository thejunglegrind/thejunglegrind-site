#!/usr/bin/env python3
"""Builds BAM BAM's fighter page in English and Khmer: public/bam-bam.html and public/km/bam-bam.html.

Both come from this one file, so they always match. Edit here, then run from the repo root:
    python3 tools/build-bam-bam.py && node tools/sync-footer.mjs

L("English", "Khmer") holds every line. The Khmer was written by Claude (Dec 27, 2026): have a native speaker read it.
After a fight: change the stats in the hero, its line in `bouts`, the "Last fight" block, and PREDICT.result in src/worker.js. Results only when Zac says.
Pictures of the man beside BAM BAM are fine; he isn't named, because Zac hasn't said who he is.
"""
import html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
SITE = "https://thejunglegrind.com"
YT = "https://www.youtube.com/@TheJungleGrindWithZac"
ZYT = "https://www.youtube.com/@zac_crush"
IMG = "/img/bam-bam/"
UPDATED = "2026-12-29"
home = (PUB / "index.html").read_text()
SPRITE = re.search(r"<svg width=\"0\".*?</svg>", home, re.S).group(0)
FOOTER = (ROOT / "tools/footer.html").read_text().strip()


def build(km):
    L = lambda en, k: k if km else en
    e = html.escape
    here = "/km/bam-bam" if km else "/bam-bam"
    U = SITE + here

    def btn(href, text, cls="btn-ghost", icon=""):
        out = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
        ic = f'<svg aria-hidden="true"><use href="#i-{icon}"/></svg>' if icon else ""
        return f'<a class="btn {cls}" href="{href}"{out}>{ic}{e(text)}</a>'

    def yt(i, small, title, page=None):
        href = f"https://www.youtube.com/shorts/{i}"
        return f'''          <a class="short-card" href="{href}" data-yt="{i}" target="_blank" rel="noopener">
            <span class="cover"><img src="{IMG}{i}.webp" width="360" height="640" loading="lazy" alt=""><i class="play" aria-hidden="true"></i></span>
            <span class="meta"><small>{small}</small><strong>{e(title)}</strong></span>
          </a>'''

    def two(a, b, tag="h2"):
        return f'<{tag} class="two-line"><span class="bubble">{e(a)}</span><br><span class="sun-text">{e(b)}</span></{tag}>'

    title = L("BAM BAM: Fight Record, Pro MMA Debut Result & Videos | Jungle Grind MMA", "BAM BAM៖ ប្រវត្តិប្រកួត លទ្ធផលប្រកួត MMA អាជីពលើកដំបូង និងវីដេអូ")
    desc = L("BAM BAM, the coconut farmer from Ratanakiri, went three rounds in his first pro MMA fight on 28 Dec 2026, lost the decision and won Takedown of the Night. His record, story and videos.",
             "BAM BAM កសិករដូងពីខេត្តរតនគិរី ប្រកួត MMA អាជីពលើកដំបូងគ្រប់ ៣ ទឹក ថ្ងៃទី ២៨ ធ្នូ ២០២៦ ចាញ់ពិន្ទុ ហើយឈ្នះរង្វាន់ Takedown of the Night។ មើលប្រវត្តិប្រកួត រឿង និងវីដេអូរបស់គាត់។")

    # ------------------------------------------------------------------ hero
    hero = f'''    <section class="page-hero fighter-hero bb-hero">
      <div class="wrap grid-2">
        <div>
          <a class="lang-btn" href="{'/bam-bam' if km else '/km/bam-bam'}" lang="{'en' if km else 'km'}" hreflang="{'en' if km else 'km'}">{'Read in English' if km else 'អានជាភាសាខ្មែរ'}</a>
          <span class="eyebrow">{L("Fighter #1 · Jungle Grind MMA", "អ្នកប្រយុទ្ធលេខ ១ · Jungle Grind MMA")}</span>
          <h1 class="two-line"><span class="bubble">{L("Meet", "ស្គាល់")}</span><br><span class="sun-text">BAM BAM.</span></h1>
          <p class="muted">{L("Two months ago he was picking coconuts. On 28 December he went three rounds in his first pro MMA fight.", "ពីរខែមុន គាត់នៅបេះដូង។ ថ្ងៃទី ២៨ ធ្នូ គាត់ប្រកួត MMA អាជីពលើកដំបូងគ្រប់ ៣ ទឹក។")}</p>
          <ul class="bb-stats">
            <li><b>0-1</b><span>{L("Pro MMA", "MMA អាជីព")}</span></li>
            <li><b>1-1</b><span>{L("Other fights", "ការប្រកួតផ្សេងទៀត")}</span></li>
            <li><b>3</b><span>{L("Fights in 18 days", "ការប្រកួតក្នុង ១៨ ថ្ងៃ")}</span></li>
            <li><b>53<small>{L("kg", "គីឡូ")}</small></b><span>{L("Last fight", "ការប្រកួតចុងក្រោយ")}</span></li>
          </ul>
          <div class="cta-row">
            {btn("#record", L("How it went", "លទ្ធផលប្រកួត"), "btn-primary")}
            {btn("#weigh-in", L("Watch the weigh-in", "មើលថ្លឹងទម្ងន់"), "btn-sky")}
          </div>
        </div>
        <img class="fighter-portrait bb-portrait" src="{IMG}weigh-in-hero-760.webp" srcset="{IMG}weigh-in-hero-480.webp 480w, {IMG}weigh-in-hero-760.webp 760w" sizes="(max-width: 859px) 88vw, 440px" width="760" height="1014" alt="{L("BAM BAM at the Road to Vortex weigh-in in a red headband and white beads, with a crossbow across his shoulders", "BAM BAM នៅពិធីថ្លឹងទម្ងន់ Road to Vortex ពាក់ក្រមាក្រហម ខ្សែកអង្កាំស និងកាន់ស្នា")}" fetchpriority="high">
      </div>
    </section>'''

    # ------------------------------------------------------------------ the next fight + the game
    tale = [(L("Pro debut", "លើកដំបូងជាអាជីព"), L("Pro record", "ប្រវត្តិអាជីព"), "")]
    fight = f'''    <section id="next-fight" class="bb-night">
      <div class="wrap">
        <div class="bb-vs">
          <div class="bb-corner a"><img src="{IMG}cut-bam-bam.webp" width="289" height="420" alt=""><strong>BAM BAM</strong><span>{L("Jungle Grind MMA, Banlung", "Jungle Grind MMA, បានលុង")}</span></div>
          <div class="bb-mid">
            <span class="eyebrow">{L("Last fight", "ការប្រកួតចុងក្រោយ")}</span>
            <h2>Road to Vortex</h2>
            <p>{L("Monday, 28 December 2026", "ថ្ងៃចន្ទ ទី ២៨ ខែធ្នូ ឆ្នាំ ២០២៦")}<br>MPL Arena, {L("Phnom Penh", "ភ្នំពេញ")}</p>
            <p class="bb-free">{L("Three rounds. Lost by decision. Won Takedown of the Night.", "បីទឹក។ ចាញ់ពិន្ទុ។ ឈ្នះរង្វាន់ Takedown of the Night។")}</p>
          </div>
          <div class="bb-corner b"><img src="{IMG}cut-varantak.webp" width="246" height="420" alt=""><strong>Varantak Chanreach</strong><span>Cambodian Top Team</span></div>
        </div>
        <div class="cta-row center">
          {btn("https://zaccrush.com/km/road-to-vortex/" if km else "https://zaccrush.com/road-to-vortex/", L("All nine fights", "ការប្រកួតទាំង ៩ គូ"), "btn-primary")}
          {btn("https://www.facebook.com/vortexpromma/videos/1797427822102602", L("Watch the full livestream", "មើលការផ្សាយផ្ទាល់ទាំងមូល"), "btn-sky")}
          {btn("https://www.facebook.com/kun.khmer.3/posts/the-official-road-to-vortex-fight-card-rtv-dont-forget-to-come-and-join-our-even/29531036316553947/", L("Official post", "ប្រកាសផ្លូវការ"), icon="fb")}
        </div>
      </div>
    </section>

    <section id="predict" class="alt bb-predict">
      <div class="wrap">
        <span class="eyebrow">{L("Your picks", "ការទាយរបស់អ្នក")}</span>
        {two(L("Who did", "អ្នកបានទាយ"), L("you pick?", "អ្នកណា?"))}
        <p class="muted">{L("Picks closed when the fights started. Varantak won by decision.", "ការទាយបានបិទពេលការប្រកួតចាប់ផ្តើម។ Varantak ឈ្នះពិន្ទុ។")}</p>
        <div data-predict data-lang="{'km' if km else 'en'}" data-share="{U}#predict"></div>
        <noscript><p>{L("Turn on JavaScript to see the picks.", "សូមបើក JavaScript ដើម្បីមើលការទាយ។")}</p></noscript>
      </div>
    </section>'''

    # ------------------------------------------------------------------ weigh-in
    weigh = f'''    <section id="weigh-in">
      <div class="wrap">
        <span class="eyebrow">{L("27 December 2026", "ថ្ងៃទី ២៧ ធ្នូ ២០២៦")}</span>
        {two(L("He brought", "គាត់យក"), L("a crossbow.", "ស្នាមក!"))}
        <p class="muted" style="max-width:680px">{L("Most people bring a towel to a weigh-in. BAM BAM came dressed for home, stepped on the scale, and stood nose to nose with his opponent.", "គេភាគច្រើនយកកន្សែងមកថ្លឹងទម្ងន់។ BAM BAM មកក្នុងសម្លៀកបំពាក់ស្រុកកំណើត ឡើងជញ្ជីង ហើយឈរទល់មុខដៃគូរបស់គាត់។")}</p>
        <div class="bb-weigh">
          <div class="shorts">
{yt("acvMGlEuY7U", L("BAM BAM walks in", "BAM BAM ដើរចូល"), L("He Brought a Crossbow to the Weigh-In", "គាត់យកស្នាមកថ្លឹងទម្ងន់"))}
{yt("MDIFkahJ2N4", L("All the fighters", "អ្នកប្រយុទ្ធទាំងអស់"), L("Phnom Penh Gets Ready for Nine MMA Fights", "ភ្នំពេញត្រៀមខ្លួនសម្រាប់ MMA ៩ គូ"))}
          </div>
          <img src="{IMG}weigh-in-crossbow-480.webp" width="480" height="953" loading="lazy" alt="{L("BAM BAM flexing on the scale with a crossbow on his shoulder", "BAM BAM លើជញ្ជីង មានស្នានៅលើស្មា")}">
          <img src="{IMG}weigh-in-face-off-800.webp" srcset="{IMG}weigh-in-face-off-480.webp 480w, {IMG}weigh-in-face-off-800.webp 800w" sizes="(max-width: 859px) 46vw, 360px" width="800" height="1278" loading="lazy" alt="{L("BAM BAM and Varantak Chanreach face off at the Road to Vortex weigh-in", "BAM BAM និង Varantak Chanreach ប្រឈមមុខគ្នា")}">
        </div>
        <div class="cta-row">
          {btn("https://zaccrush.com/km/road-to-vortex/#weigh-in" if km else "https://zaccrush.com/road-to-vortex/#weigh-in", L("Ten more weigh-in clips", "វីដេអូថ្លឹងទម្ងន់ ១០ ទៀត"), "btn-primary")}
          {btn(YT + "/shorts", L("The Jungle Grind on YouTube", "The Jungle Grind នៅ YouTube"), icon="yt")}
          {btn(ZYT, L("Zac Crush on YouTube", "Zac Crush នៅ YouTube"), icon="yt")}
        </div>
      </div>
    </section>'''

    # ------------------------------------------------------------------ record
    def bout(img, w, h, alt, date, res, cls, name, where, story, buttons, tags):
        return f'''          <li class="bb-bout {cls}">
            <img src="{(IMG + img).replace("bam-bam/../", "")}" width="{w}" height="{h}" loading="lazy" alt="{e(alt)}">
            <div>
              <p class="bb-res"><b>{e(res)}</b><span>{e(date)}</span></p>
              <h3>{e(name)}</h3>
              <ul class="bb-tags">{"".join(f"<li>{e(t)}</li>" for t in tags)}</ul>
              <p class="muted">{e(story)}</p>
              <div class="cta-row">{"".join(buttons)}</div>
            </div>
          </li>'''
    bouts = [
        bout("road-to-vortex-600.webp", 600, 800, L("Road to Vortex fight card poster", "ផ្ទាំងរូបភាព Road to Vortex"), L("28 Dec 2026", "២៨ ធ្នូ ២០២៦"), L("Loss", "ចាញ់"), "is-lost", L("vs Varantak Chanreach", "ទល់នឹង Varantak Chanreach"), "",
             L("His first pro MMA fight. He fought all three rounds, lost the decision and won Takedown of the Night. Zac, his coach, says the referees kept standing them up when BAM BAM was on top. Hun ChanReach, the promoter, told Zac about BAM BAM on camera: “Technically no experience, and then he took on almost an elite striker. So he did good.” Thank you to him for letting him in and treating him well.", "ការប្រកួត MMA អាជីពលើកដំបូងរបស់គាត់។ គាត់ប្រកួតគ្រប់ ៣ ទឹក ចាញ់ពិន្ទុ ហើយឈ្នះរង្វាន់ Takedown of the Night។ Zac គ្រូរបស់គាត់ និយាយថា អាជ្ញាកណ្តាលឱ្យពួកគេក្រោកឈរជាច្រើនដង ពេល BAM BAM នៅខាងលើ។ Hun ChanReach អ្នករៀបចំកម្មវិធី បាននិយាយក្នុងវីដេអូថា៖ «ជាក់ស្តែង គាត់គ្មានបទពិសោធន៍ទេ ហើយគាត់ប្រកួតជាមួយអ្នកវាយប្រហារស្ទើរតែកម្រិតកំពូល។ ដូច្នេះ គាត់ធ្វើបានល្អ»។ អរគុណគាត់ ដែលឱ្យគាត់ចូលរួម ហើយរាក់ទាក់ចំពោះគាត់។"),
             [btn("https://zaccrush.com/km/road-to-vortex/#result" if km else "https://zaccrush.com/road-to-vortex/#result", L("How it went", "លទ្ធផលប្រកួត"), "btn-primary"), btn("/competitions#vortex", L("The full fight card", "តារាងប្រកួតពេញ"))], [L("Decision", "ពិន្ទុ"), "Takedown of the Night", "Road to Vortex", "MMA", L("53 kg", "៥៣ គីឡូ"), "MPL Arena"]),
        bout("../adventures/kayak-crew-540.webp", 540, 720, L("Kayaks on the Se San River on the way to the island fight", "ទូកកាយ៉ាក់លើទន្លេសេសាន"), L("18 Dec 2026", "១៨ ធ្នូ ២០២៦"), L("Win", "ឈ្នះ"), "is-won", L("vs Bong Ah Run", "ទល់នឹង បង Ah Run"), "",
             L("Down the river by kayak to an island, then a fight on the sand against a combat veteran with a Krav Maga black belt. A drone filmed it. BAM BAM made him tap.", "ចុះទូកកាយ៉ាក់តាមទន្លេទៅកោះ រួចប្រកួតលើដីខ្សាច់ ទល់នឹងអតីតទាហានខ្សែក្រវាត់ខ្មៅ Krav Maga។ ដ្រូនថតពីលើអាកាស។ BAM BAM ចាប់ចងគាត់រហូតដល់សុំចុះចាញ់។"),
             [btn("/zac-crush-cambodia#island-fight", L("Watch the build-up", "មើលមុនការប្រកួត"), "btn-sky")], [L("Submission", "ចាប់ចងឱ្យចុះចាញ់"), L("Koh Horai Island", "កោះហូរ៉ៃ"), L("Se San River", "ទន្លេសេសាន")]),
        bout("kiri-poster-560.webp", 560, 700, L("Kiri Super Fights 6th Edition poster: Dar vs Meng", "ផ្ទាំងរូបភាព Kiri Super Fights លើកទី ៦"), L("11 Dec 2026", "១១ ធ្នូ ២០២៦"), L("Loss", "ចាញ់"), "is-lost", L("vs Meng, Mekong Grappling Club", "ទល់នឹង Meng, Mekong Grappling Club"), "",
             L("His first match anywhere. Big slam, then an armbar. First-fight nerves got him. He took the night bus home to Ratanakiri and went straight back to work.", "ការប្រកួតដំបូងក្នុងជីវិតគាត់។ ត្រូវគេលើកបោក រួចជាប់ក្បាច់កាច់ដៃ។ គាត់ភ័យព្រោះជាលើកដំបូង។ គាត់ជិះឡានយប់ត្រឡប់ទៅរតនគិរី ហើយហ្វឹកហាត់បន្តភ្លាម។"),
             [btn("/zac-crush-cambodia#kiri-recap", L("Zac’s honest recap", "Zac និយាយត្រង់ៗ"), "btn-sky"), btn("https://www.instagram.com/kiri.jiujitsu/", "Kiri Jiu Jitsu", icon="ig")], [L("Armbar", "កាច់ដៃ"), "Kiri Super Fights 6", L("No-gi, -66 kg", "No-gi, -៦៦ គីឡូ")]),
    ]
    nl = "\n"
    record = f'''    <section id="record" class="alt">
      <div class="wrap">
        <span class="eyebrow">{L("Fight record", "ប្រវត្តិប្រកួត")}</span>
        {two(L("Every fight", "គ្រប់ការប្រកួត"), L("so far.", "រហូតមកដល់ពេលនេះ។"))}
        <ol class="bb-bouts">
{nl.join(bouts)}
        </ol>
      </div>
    </section>'''

    # ------------------------------------------------------------------ made in the jungle
    made = [("RXg2d72mgSg", L("800 m, twice", "៨០០ ម៉ែត្រ ២ ដង"), L("Seven weeks ago he struggled to swim 300. Now it’s across the lake and back.", "ប្រាំពីរសប្តាហ៍មុន ហែល ៣០០ ម៉ែត្រក៏ពិបាក។ ឥឡូវ ហែលឆ្លងបឹងទៅមក។")),
            ("CcElYtIz4PA", L("The work", "ការហ្វឹកហាត់"), L("Takedowns, the heavy bag, then the lake. Every day.", "បោកទម្លាក់ វាយការ៉ុង រួចហែលទឹក។")),
            ("fBYSxPm_C48", L("Zero sport", "មិនធ្លាប់លេងកីឡា"), L("He never played sports and had never been in a real fight. Then a gym opened, and it was free.", "គាត់មិនធ្លាប់លេងកីឡា ហើយមិនធ្លាប់ប្រកួតទេ។ រួចក្លឹបមួយបើក ហើយហ្វឹកហាត់ឥតគិតថ្លៃ។"))]
    # The article (Zac, Dec 29, 2026: "write an article on thejunglegrind.com"). It lives on this page and not on one of its own, because he wants fewer pages.
    # English only until a Khmer speaker can write it. Facts: the record above, Zac's own videos, and /bam-media for the sponsorship.
    article = "" if km else f'''
        <div class="prose bb-article" id="two-months">
          <h3>Two months from the farm to a pro fight</h3>
          <p>Zac met BAM BAM on a coconut farm on the Se San River and offered him a deal. They would swim to an island and wrestle, and if he had what it takes, he could become a fighter. BAM BAM said “Deal” and they got in the water.</p>
          <p>He could hardly swim 300 metres then. Training was takedowns, the heavy bag and the lake. Seven weeks later he swam 800 metres across Yeak Laom and 800 back.</p>
          <h3>Three fights in 18 days</h3>
          <p>On 11 December he lost his first grappling match in Phnom Penh to a slam and an armbar. He took the night bus home and trained. On 18 December he fought a combat veteran on a river island and won by submission. On 28 December he was in the cage at Road to Vortex.</p>
          <p>Half a minute into round one he was on top against the fence, gloves over Varantak Chanreach’s face, when the referee moved his hands away. The referee stood them up three times in the first two rounds with BAM BAM on top. Between those he lifted Varantak off the mat and brought him down. In round three his overhand right put Varantak on his hands and knees. Varantak got up, finished the fight on top and won the decision. BAM BAM left with Takedown of the Night. “He went the entire distance,” Zac said the next day. “I’m very proud of that, and I’m proud of our team.”</p>
          <h3>Who pays for it</h3>
          <p>Local athletes train free at Jungle Grind MMA. <a href="/bam-media">BAM Media</a> sponsors BAM BAM and covers his food, lodging and travel for a year. It is backing five Cambodian fighters under The Jungle Grind. BAM BAM is the first, and four places are open.</p>
          <h3>If you want to fight in Cambodia</h3>
          <ul>
            <li><strong>Cambodian fighters:</strong> message Zac with your experience, your record and your weight. Training is free, and you can ask about the four sponsored places.</li>
            <li><strong>Fighters from abroad:</strong> train by the day, week or month. With <a href="/mma#prices">Document Your Journey</a> we film your training, and you get an island fight, a bout on a promotion, or both. It’s by application.</li>
            <li><strong>New to all of it:</strong> start with training and a grappling match. Two months was fast, and Zac tells most people to <a href="https://zaccrush.com/articles/how-long-to-train-before-first-mma-fight/" target="_blank" rel="noopener">take a year or two before a first MMA fight</a>.</li>
          </ul>
          <p>The next dates are on the <a href="/competitions">competition schedule</a>.</p>
        </div>'''
    story = f'''    <section id="story">
      <div class="wrap">
        <span class="eyebrow">{L("His story", "រឿងរបស់គាត់")}</span>
        {two(L("No sports.", "មិនធ្លាប់លេងកីឡា។"), L("All heart.", "តែបេះដូងធំ។"))}
        <div class="bb-story">
          <div>
            <p class="muted">{L("Dar, known as BAM BAM, is Tampuon, from Banlung in Ratanakiri, in the far northeast of Cambodia. He farmed coconuts. He had never played a sport when Jungle Grind MMA opened in town. He became the first fighter to train there under Zac Crush.", "ដារ ហៅ BAM BAM ជាជនជាតិទំពួន មកពីបានលុង ខេត្តរតនគិរី ភាគឦសាននៃកម្ពុជា។ គាត់ជាកសិករដូង។ មុនពេល Jungle Grind MMA បើក ខេត្តនេះគ្មានក្លឹបក្បាច់គុនសូម្បីមួយ។ គាត់ជាអ្នកប្រយុទ្ធទីមួយដែលហ្វឹកហាត់ជាមួយ Zac Crush។")}</p>
            <p class="muted">{L("He’s soft-spoken. He works hard. BAM Media sponsors him, and he trains for free, like every local in Banlung can.", "គាត់និយាយតិច ធ្វើការខ្លាំង។ BAM Media ឧបត្ថម្ភគាត់ ហើយគាត់ហ្វឹកហាត់ឥតគិតថ្លៃ ដូចប្រជាជនក្នុងតំបន់គ្រប់រូប។")}</p>
            <div class="cta-row">
              {btn("/mma", L("His gym", "ក្លឹបរបស់គាត់"), "btn-primary")}
              {btn("/bam-media", L("His sponsor, BAM Media", "អ្នកឧបត្ថម្ភ BAM Media"))}
              {btn("/about-zac", L("His coach", "គ្រូរបស់គាត់"))}
            </div>
          </div>
          <img src="/img/bam-bam.webp" width="664" height="1184" loading="lazy" alt="{L("BAM BAM flexing in a navy Cambodia jersey with BAM on the chest, in a green field in Ratanakiri", "BAM BAM ពាក់អាវកម្ពុជា នៅវាលស្រែក្នុងខេត្តរតនគិរី")}">
        </div>{article}
        <ul class="bb-made">
{nl.join(f'          <li><a class="cover" href="https://www.youtube.com/shorts/{i}" data-yt="{i}" target="_blank" rel="noopener" aria-label="{L("Play", "ចាក់")}: {e(a)}"><img src="{IMG}{i}.webp" width="360" height="640" loading="lazy" alt=""><i class="play" aria-hidden="true"></i></a><div><b>{e(a)}</b><p class="muted">{e(b)}</p></div></li>' for i, a, b in made)}
        </ul>
      </div>
    </section>'''

    # ------------------------------------------------------------------ every video
    d = lambda n, en: f"{n}&nbsp;{L('Dec', 'ធ្នូ')}" if not km else f"{n}&nbsp;ធ្នូ"
    watch = f'''    <section id="watch" class="alt">
      <div class="wrap">
        <span class="eyebrow">{L("Watch", "មើល")}</span>
        {two(L("The road", "ផ្លូវដែលគាត់"), L("so far.", "បានដើរ។"))}
        <p class="muted" style="max-width:680px">{L("Newest first. Tap one and it plays right here.", "ថ្មីបំផុតមុនគេ។ ចុចមួយ វានឹងចាក់នៅទីនេះ។")}</p>
        <div class="shorts shorts-7">
{nl.join(yt(i, f"{e(s)} ·&nbsp;{d(n, 0)}", t) for i, s, n, t in [
    ("nACpicLzPs4", "Ratanakiri", 27, L("There Are More of Us Coming", "នៅមានពួកយើងមកទៀត")),
    ("YYQDNzWUKZU", L("His road", "ផ្លូវរបស់គាត់"), 25, L("Coconut Farmer to Pro MMA Fighter in Under 2 Months", "ពីកសិករដូង ទៅអ្នកប្រយុទ្ធ MMA ក្នុងរយៈពេលមិនដល់ ២ ខែ")),
    ("XPTmuAVczN4", L("The Tampuon", "ជនជាតិទំពួន"), 25, L("From Kachon Krom to MPL Arena: What This Debut Means", "ពីកាចូនក្រោម ទៅ MPL Arena៖ អត្ថន័យនៃការប្រកួតនេះ")),
    ("2xo4qQam8m4", L("Thank you", "អរគុណ"), 23, L("Thanks ChanReach! We’re on the Road to Vortex", "អរគុណ ChanReach! យើងនៅលើផ្លូវទៅ Vortex")),
    ("2KcOKHHd9bA", "Road to Vortex", 21, L("All of Ratanakiri Is Behind Bam Bam", "រតនគិរីទាំងមូលគាំទ្រ Bam Bam")),
    ("JSbZ8FUWVfo", L("Fight booked", "បានកក់ការប្រកួត"), 14, L("Are We Crazy for Doing This? 14 Days to Go", "យើងឆ្កួតទេដឹង? នៅ ១៤ ថ្ងៃទៀត")),
    ("bLT-2HqB4fI", L("Recap", "សង្ខេប"), 12, L("Brutally Honest: His First Match Didn’t Go to Plan", "និយាយត្រង់៖ ការប្រកួតដំបូងមិនដូចផែនការ"))])}
        </div>
        <div class="cta-row" style="margin-top:28px">
          {btn(YT + "?sub_confirmation=1", L("Subscribe to The Jungle Grind", "ជាវ The Jungle Grind"), "btn-primary", "yt")}
          {btn("/videos", L("All our videos", "វីដេអូទាំងអស់"), "btn-sky")}
        </div>
      </div>
    </section>'''

    # ------------------------------------------------------------------ links
    links = [("yt", "YouTube", "The Jungle Grind", YT), ("yt", "YouTube", "Zac Crush", ZYT), ("tt", "TikTok", "The Jungle Grind", "https://www.tiktok.com/@thejunglegrindwithzac"), ("tt", "TikTok", L("BAM Media, in Khmer", "BAM Media ជាភាសាខ្មែរ"), "https://www.tiktok.com/@bamkhmer01"),
             ("fb", "Facebook", "The Jungle Grind", "https://www.facebook.com/thejunglegrindwithzac/"), ("ig", "Instagram", "The Jungle Grind", "https://www.instagram.com/thejunglegrindwithzac/"),
             ("fb", "Facebook", "Cambodian Top Team", "https://www.facebook.com/CambodianTopTeam/"), ("fb", "Facebook", "Hun ChanReach", "https://www.facebook.com/HunChanReachOfficial/")]
    K = "https://zaccrush.com/km" if km else "https://zaccrush.com"
    follow = f'''    <section id="follow">
      <div class="wrap">
        <span class="eyebrow">{L("What’s next", "បន្ទាប់")}</span>
        {two(L("Follow", "តាមដាន"), L("the road.", "ផ្លូវនេះ។"))}
        <ul class="bb-links">
{nl.join(f'          <li><a href="{u}" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#i-{i}"/></svg><span><small>{n}</small><strong>{e(w)}</strong></span></a></li>' for i, n, w, u in links)}
        </ul>
        <div class="cta-row">
          {btn(K + "/road-to-vortex/", "Road to Vortex", "btn-primary")}
          {btn(K + "/vortex-pro/", "Vortex Pro MMA League", "btn-sky")}
          {btn("https://www.fightbookmma.com/bam-media-bam-bam-cambodia-mma-story/", L("His story on FightBook MMA", "រឿងគាត់នៅ FightBook MMA"))}
          {btn("/competitions", L("What’s next on the calendar", "ប្រតិទិនប្រកួត"))}
        </div>
      </div>
    </section>

    <section class="alt">
      <div class="wrap">
        <span class="eyebrow">{L("Train where he trains", "ហ្វឹកហាត់កន្លែងដែលគាត់ហ្វឹកហាត់")}</span>
        {two(L("Your turn", "ដល់វេន"), L("on the mats.", "អ្នកហើយ។"))}
        <p class="muted" style="max-width:680px">{L("Locals train free. Visitors are welcome. And if you want your own story filmed, there’s a spot for you.", "អ្នកក្នុងតំបន់ហ្វឹកហាត់ឥតគិតថ្លៃ។ ភ្ញៀវក៏ស្វាគមន៍ដែរ។ ចង់ឱ្យគេថតរឿងរបស់អ្នក? មកលេងជាមួយយើង។")}</p>
        <div class="cta-row">
          {btn("/mma#book", L("Join The Grind", "ចូលរួមជាមួយយើង"), "btn-primary")}
          {btn("/mma#prices", L("Prices and Document Your Journey", "តម្លៃ និងថតរឿងរបស់អ្នក"))}
        </div>
      </div>
    </section>'''

    # ------------------------------------------------------------------ data for search engines
    vids = [("acvMGlEuY7U", "He Brought a Crossbow to the Weigh-In | BAM BAM, Road to Vortex", "BAM BAM walks into the Road to Vortex weigh-in in Phnom Penh in traditional dress with a crossbow and faces off with Varantak Chanreach.", "2026-12-27", "PT23S"),
            ("MDIFkahJ2N4", "Road to Vortex Weigh-In: Phnom Penh Gets Ready for Nine MMA Fights", "The weigh-in for the nine MMA fights of Road to Vortex in Phnom Penh, Cambodia.", "2026-12-27", "PT42S"),
            ("RXg2d72mgSg", "Seven Weeks Ago He Couldn’t Swim", "Zac Crush on how far BAM BAM has come in the water in seven weeks, at Yeak Laom lake in Ratanakiri.", "2026-12-27", "PT31S"),
            ("nACpicLzPs4", "There Are More of Us Coming | Bam Bam and the Fighters of Ratanakiri", "In Khmer: BAM BAM came from Ratanakiri to Phnom Penh to fight, and more fighters from the province are on their way.", "2026-12-27", "PT38S")]
    old = (PUB / "bam-bam.html").read_text()
    data = json.loads(re.search(r'application/ld\+json">(.*?)</script>', old, re.S).group(1)) if not km else json.loads(EN["ld"])
    graph = [g for g in data["@graph"] if g["@type"] != "VideoObject"]
    for g in graph:
        if g["@type"] == "ProfilePage":
            g.update({"@id": U + "#page", "url": U, "name": title, "description": desc, "inLanguage": "km" if km else "en", "dateModified": UPDATED, "primaryImageOfPage": f"{SITE}{IMG}weigh-in-hero-760.webp"})
        if g["@type"] == "Person":
            g["image"] = [f"{SITE}{IMG}weigh-in-hero-760.webp", f"{SITE}/img/bam-bam.webp"]
        if g["@type"] == "SportsEvent":
            g["description"] = "Road to Vortex MMA fight card. BAM BAM (Jungle Grind MMA) vs Varantak Chanreach, catchweight 53 kg: BAM BAM's pro MMA debut. Varantak Chanreach won by decision after three rounds. BAM BAM won Takedown of the Night."
            # Google's recommended event fields. Entry was free, from doors at 18:30.
            fighters = [{"@type": "Person", "@id": SITE + "/bam-bam#athlete", "name": "BAM BAM", "url": SITE + "/bam-bam"}, {"@type": "Person", "name": "Varantak Chanreach"}]
            g.update({"endDate": "2026-12-28", "url": SITE + "/competitions#vortex", "competitor": fighters, "performer": fighters,
                      "offers": {"@type": "Offer", "name": "Free entry", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock",
                                 "validFrom": g["doorTime"], "validThrough": "2026-12-28", "url": SITE + "/competitions#vortex"}})
            g["organizer"]["url"] = "https://www.facebook.com/kun.khmer.3"
        if g["@type"] == "BreadcrumbList":
            g["itemListElement"][-1]["item"] = U
    graph = [g for g in graph if g["@type"] != "Article"]
    if not km:
        graph.append({"@type": "Article", "@id": U + "#two-months", "headline": "BAM BAM: two months from the coconut farm to a pro MMA fight", "description": "How BAM BAM of Jungle Grind MMA trained for two months, fought three times in 18 days and won Takedown of the Night at Road to Vortex in Phnom Penh.",
                      "url": U + "#two-months", "image": f"{SITE}{IMG}og-result.jpg", "datePublished": "2026-12-29", "dateModified": UPDATED, "inLanguage": "en", "mainEntityOfPage": {"@id": U + "#page"},
                      "author": {"@type": "Organization", "name": "The Jungle Grind", "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": "The Jungle Grind", "url": SITE + "/"}, "about": {"@id": SITE + "/bam-bam#athlete"}})
    graph += [{"@type": "VideoObject", "name": n, "description": x, "thumbnailUrl": f"https://i.ytimg.com/vi/{i}/oar2.jpg", "uploadDate": u + "T20:31:00+07:00", "duration": t, "embedUrl": f"https://www.youtube.com/embed/{i}", "url": f"https://www.youtube.com/shorts/{i}", "about": {"@id": SITE + "/bam-bam#athlete"}} for i, n, x, u, t in vids]
    data["@graph"] = graph
    ld = json.dumps(data, indent=1, ensure_ascii=False)
    if not km:
        EN["ld"] = ld

    header = re.search(r'<header class="site">.*?</header>', home, re.S).group(0)
    if km:
        for a, b in (("Fighters", "អ្នកប្រយុទ្ធ"), ("Videos", "វីដេអូ"), ("About Zac", "អំពី Zac"), ("Plan your trip", "រៀបចំដំណើរ"), ("Join The Grind", "ចូលរួម")):
            header = header.replace(f">{a}</a>", f">{b}</a>")
    header = header.replace('href="#', 'href="/#').replace(' aria-current="page"', "")
    fonts = "family=Lilita+One&family=Nunito:wght@400;600;800" + ("&family=Kantumruy+Pro:wght@400;600;700&family=Koulen" if km else "")
    page = f'''<!DOCTYPE html>
<!-- Built by tools/build-bam-bam.py. Edit that file, not this one. -->
<html lang="{'km' if km else 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <link rel="canonical" href="{U}">
  <link rel="alternate" hreflang="en" href="{SITE}/bam-bam">
  <link rel="alternate" hreflang="km" href="{SITE}/km/bam-bam">
  <link rel="alternate" hreflang="x-default" href="{SITE}/bam-bam">
  <meta name="theme-color" content="#08251a">
  <meta property="og:type" content="profile">
  <meta property="og:site_name" content="The Jungle Grind">
  <meta property="og:locale" content="{'km_KH' if km else 'en_US'}">
  <meta property="og:title" content="{L("BAM BAM went three rounds in his first pro fight", "BAM BAM ប្រកួតអាជីពលើកដំបូងគ្រប់ ៣ ទឹក")}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:url" content="{U}">
  <meta property="og:image" content="{SITE}{IMG}og-result.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="BAM BAM and Varantak Chanreach face to face at the Road to Vortex weigh-in">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{L("BAM BAM went three rounds in his first pro fight", "BAM BAM ប្រកួតអាជីពលើកដំបូងគ្រប់ ៣ ទឹក")}">
  <meta name="twitter:description" content="{e(desc)}">
  <meta name="twitter:image" content="{SITE}{IMG}og-result.jpg">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
  <link rel="icon" href="/favicon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?{fonts}&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/predict.css">
  <script type="application/ld+json">
{ld}
  </script>
</head>
<body class="bb">
  {SPRITE}

  {header}

  <main>
{hero}

{fight}

{weigh}

{record}

{story}

{watch}

{follow}
  </main>

  {FOOTER}

  <script>document.getElementById('yr').textContent = new Date().getFullYear();</script>
  <script src="/predict.js" defer></script>
  <script src="/player.js" defer></script>
</body>
</html>
'''
    out = PUB / ("km/bam-bam.html" if km else "bam-bam.html")
    out.parent.mkdir(exist_ok=True)
    out.write_text(page)
    print("built", out.relative_to(ROOT), len(page))


EN = {}
build(False)
build(True)
