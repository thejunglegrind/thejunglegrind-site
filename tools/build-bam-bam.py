#!/usr/bin/env python3
"""Builds BAM BAM's fighter page in English, Khmer and Vietnamese: public/bam-bam.html, public/km/bam-bam.html and public/vi/bam-bam.html.
The Vietnamese lines are in tools/bam_bam_vi.py, by their English line; the build stops if one is missing. It has no article and no prediction game.

Both come from this one file, so they always match. Edit here, then run from the repo root:
    python3 tools/build-bam-bam.py && node tools/sync-footer.mjs

L("English", "Khmer") holds every line. The Khmer was written by Claude (Dec 27, 2026): have a native speaker read it.
After a fight: change the stats in the hero, its line in `bouts`, the "Last fight" block, and PREDICT.result in src/worker.js. Results only when Zac says.
Dec 31, 2026 (Zac: "it should be enough for a promoter to accept him as a fighter"): the page opens with what a matchmaker needs, then the full fight, the record, every video, and how to book him.
- Age: 30, from Zac (Dec 31, 2026). Road to Vortex's tale of the tape said 22, so don't take it from there again. Height is from that tape. Never give the opponent's age. Stance, reach, walk-around weight and passport aren't known yet: ask Zac, don't guess.
- The record has three parts: pro MMA, grappling, and the island fight (not a sanctioned bout). The two matches of November 2026 are from Zac's own video, KHcWo-VqapA.
- Videos: VIDEOS below. Public ones only, played in place. Left out: the four with BTV's pictures of the fight (I0idNpqHFyw, sqNXOmwCeSI, TCu3tv2qCzM, CwUiVuBkLT8), until BTV or Hun Chanreach says yes.
Pictures of the man beside BAM BAM are fine; he isn't named, because Zac hasn't said who he is.
"""
import html, json, re
from pathlib import Path
from urllib.parse import quote

from bam_bam_vi import SKIP, VI

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
SITE = "https://thejunglegrind.com"
YT = "https://www.youtube.com/@TheJungleGrindWithZac"
ZYT = "https://www.youtube.com/@zac_crush"
IMG = "/img/bam-bam/"
UPDATED = "2026-12-31"
LIVE = "xRyDJPANL5w"      # BTV's own livestream on its YouTube channel, Kun Khmer on Bayon TV: embedded, never copied. Road to Vortex's Facebook copy (1797427822102602) can't be embedded, and its times are 13 to 17 seconds earlier
ZV = "https://zaccrush.com/assets/video/"
home = (PUB / "index.html").read_text()
SPRITE = re.search(r"<svg width=\"0\".*?</svg>", home, re.S).group(0)
FOOTER = (ROOT / "tools/footer.html").read_text().strip()


# Every public video he is in: (YouTube id, or (picture, file on zaccrush.com), English, Khmer, small line, its Khmer). META holds (upload time, length) for search engines.
VIDEOS = [
    ("Matches and weigh-ins", "ការប្រកួត និងការថ្លឹងទម្ងន់", [
        ("KHcWo-VqapA", "His First Two Grappling Matches", "ការប្រកួតចំបាប់ ២ ដំបូង", "Phnom Penh, Nov 2026", "ភ្នំពេញ វិច្ឆិកា ២០២៦"),
        ("bLT-2HqB4fI", "Kiri Super Fights: Zac’s Honest Recap", "Kiri Super Fights៖ Zac និយាយត្រង់ៗ", "12 Dec 2026", "១២ ធ្នូ ២០២៦"),
        ("BRkm3U8KRhk", "By Kayak to the Island Fight", "ជិះកាយ៉ាក់ទៅប្រកួតលើកោះ", "17 Dec 2026", "១៧ ធ្នូ ២០២៦"),
        ("acvMGlEuY7U", "He Brought a Crossbow to the Weigh-In", "គាត់យកស្នាមកថ្លឹងទម្ងន់", "Road to Vortex", "Road to Vortex"),
        (("face-off", "vortex-raw-face-off"), "The Whole Face-Off, Uncut", "ការប្រឈមមុខពេញ មិនកាត់", "Road to Vortex", "Road to Vortex"),
        ("MDIFkahJ2N4", "Weigh-In for Nine MMA Fights", "ថ្លឹងទម្ងន់ MMA ៩ គូ", "Road to Vortex", "Road to Vortex")]),
    ("Training", "ការហ្វឹកហាត់", [
        ("CcElYtIz4PA", "Twelve Days Out: Takedowns, Bag, Lake", "នៅសល់ ១២ ថ្ងៃ៖ បោកទម្លាក់ វាយការ៉ុង និងហែលទឹក", "Fight camp", "ត្រៀមប្រកួត"),
        ("1SG9lTHG60I", "Four Takedowns on His Coach", "បោកគ្រូរបស់គាត់ ៤ ដង", "Wrestling", "ចំបាប់"),
        ("RXg2d72mgSg", "800 m Across the Lake and 800 Back", "ហែលឆ្លងបឹង ៨០០ ម៉ែត្រទៅមក", "Cardio", "កម្លាំងទ្រាំ"),
        ("eMmqEaKxBVU", "Training in Phnom Penh", "ហ្វឹកហាត់នៅភ្នំពេញ", "On the road", "ធ្វើដំណើរ"),
        (("coach-jackson-round", "coach-jackson-round"), "One Round with Coach Jackson", "មួយទឹកជាមួយ Coach Jackson", "Grappling", "ចំបាប់"),
        (("coach-jackson-lesson", "coach-jackson-lesson"), "A Kick, Then One to the Body", "ទាត់មួយ រួចវាយចំពោះមួយ", "Striking", "វាយប្រហារ"),
        ("Y9Cx4kVBUO0", "Day One on the Mats", "ថ្ងៃដំបូងលើពូក", "Live wrestling", "ចំបាប់"),
        ("oAZqOM_qeNQ", "His First Wrestling Session", "មេរៀនចំបាប់ដំបូង", "Banlung", "បានលុង"),
        ("u8Bg6pOI6ww", "The Mountain Run, Zac vs BAM BAM", "រត់ឡើងភ្នំ Zac ទល់នឹង BAM BAM", "Cardio", "កម្លាំងទ្រាំ"),
        ("RGVN-nU7z3M", "Sunrise Run to the Crater Lake", "រត់ពេលព្រឹកទៅបឹងយក្សឡោម", "Cardio", "កម្លាំងទ្រាំ"),
        ("DKiDCMt_LE0", "A Morning at Yeak Laom", "ព្រឹកមួយនៅបឹងយក្សឡោម", "The lake", "បឹង"),
        ("2KcOKHHd9bA", "All of Ratanakiri Is Behind Him", "រតនគិរីទាំងមូលគាំទ្រគាត់", "The team", "ក្រុម")]),
    ("His story", "រឿងរបស់គាត់", [
        ("cXLZwCUiG7U", "Zac Meets a Coconut Farmer", "Zac ជួបកសិករដូង", "5 minutes", "៥ នាទី"),
        ("5tVYYxE5B3c", "Chapter 1: A River Swim and a Big Dream", "ជំពូកទី ១៖ ហែលទន្លេ និងក្តីស្រមៃធំ", "1 minute", "១ នាទី"),
        ("YYQDNzWUKZU", "Coconut Farmer to Pro in Under 2 Months", "ពីកសិករដូង ទៅអាជីព មិនដល់ ២ ខែ", "25 Dec", "២៥ ធ្នូ"),
        ("bdvfZTLJluU", "“A Lot of People Told Me I Was Crazy”", "«មនុស្សជាច្រើនថាខ្ញុំឆ្កួត»", "31 Dec", "៣១ ធ្នូ"),
        ("nACpicLzPs4", "There Are More of Us Coming", "នៅមានពួកយើងមកទៀត", "27 Dec", "២៧ ធ្នូ"),
        ("fBYSxPm_C48", "This Is Bam Bam", "នេះគឺ Bam Bam", "27 Dec", "២៧ ធ្នូ"),
        ("XPTmuAVczN4", "What This Debut Means", "អត្ថន័យនៃការប្រកួតនេះ", "25 Dec", "២៥ ធ្នូ"),
        ("2xo4qQam8m4", "Thanks, ChanReach", "អរគុណ ChanReach", "23 Dec", "២៣ ធ្នូ"),
        ("JSbZ8FUWVfo", "Are We Crazy for Doing This?", "យើងឆ្កួតទេដឹង?", "14 Dec", "១៤ ធ្នូ"),
        ("By6VGM9tQL0", "The Deal", "កិច្ចព្រមព្រៀង", "30 Dec", "៣០ ធ្នូ"),
        ("VlVgbTmSZdU", "Once We Jump In, No Turning Back", "លោតចូលហើយ គ្មានថយក្រោយ", "31 Dec", "៣១ ធ្នូ"),
        ("ANi53VFmpWU", "He Sees His First Fight Poster", "គាត់ឃើញផ្ទាំងប្រកួតដំបូង", "5 Dec", "៥ ធ្នូ"),
        ("w3wrcPkPnXs", "Four Days to Kiri Super Fights", "នៅ ៤ ថ្ងៃទៀតដល់ Kiri Super Fights", "7 Dec", "៧ ធ្នូ"),
        ("zDdS-Tu02vc", "Ratanakiri to Phnom Penh", "ពីរតនគិរី ទៅភ្នំពេញ", "10 Dec", "១០ ធ្នូ"),
        ("G9ZQOtKe8Tg", "He Gives a Young Fan His Rash Guard", "គាត់ជូនអាវដល់អ្នកគាំទ្រវ័យក្មេង", "25 Dec", "២៥ ធ្នូ"),
        ("EOsK3wcVDsc", "Up the Palm for a Coconut", "ឡើងបេះដូង", "7 Nov", "៧ វិច្ឆិកា"),
        ("Yv4nSPjyFpY", "He Brings Zac Coconuts", "គាត់យកដូងមកឱ្យ Zac", "8 Nov", "៨ វិច្ឆិកា"),
        ("PLzWJByi09c", "First Time in the Media", "លើកដំបូងក្នុងប្រព័ន្ធផ្សព្វផ្សាយ", "11 Nov", "១១ វិច្ឆិកា"),
        ("W7D8zMGX5AM", "Something Big Is Coming", "រឿងធំកំពុងមក", "12 Nov", "១២ វិច្ឆិកា"),
        ("TINgL1a4Cvc", "On the Way to His First Matches", "តាមផ្លូវទៅប្រកួតដំបូង", "13 Nov", "១៣ វិច្ឆិកា"),
        ("doOO6hNhxyE", "First Trip to the Capital", "ដំណើរដំបូងទៅរាជធានី", "15 Nov", "១៥ វិច្ឆិកា"),
        ("-ButC55JdGs", "Pick the Team Rashguard", "ជ្រើសរើសអាវក្រុម", "19 Nov", "១៩ វិច្ឆិកា")]),
]
WIDE = {"DbzSozB1yug", "cXLZwCUiG7U", "5tVYYxE5B3c"}
META = {k: v.split() for k, v in {
    "DbzSozB1yug": "2026-12-30T07:17:55Z PT4M59S", "KHcWo-VqapA": "2026-11-17T01:05:16Z PT41S", "bLT-2HqB4fI": "2026-12-12T07:26:46Z PT27S", "BRkm3U8KRhk": "2026-12-17T07:43:05Z PT49S", "acvMGlEuY7U": "2026-12-27T13:30:14Z PT24S", "MDIFkahJ2N4": "2026-12-27T13:30:53Z PT43S", "CcElYtIz4PA": "2026-12-16T08:36:27Z PT32S", "1SG9lTHG60I": "2026-11-21T08:15:31Z PT18S", "RXg2d72mgSg": "2026-12-27T13:31:08Z PT32S", "eMmqEaKxBVU": "2026-11-14T13:07:56Z PT44S", "Y9Cx4kVBUO0": "2026-11-12T05:39:15Z PT59S", "oAZqOM_qeNQ": "2026-11-13T00:15:37Z PT1M7S", "u8Bg6pOI6ww": "2026-11-18T16:42:18Z PT47S", "RGVN-nU7z3M": "2026-12-03T00:00:18Z PT53S", "DKiDCMt_LE0": "2026-12-22T00:00:35Z PT40S", "2KcOKHHd9bA": "2026-12-21T04:30:50Z PT23S", "cXLZwCUiG7U": "2026-11-06T10:00:01Z PT5M3S", "5tVYYxE5B3c": "2026-11-30T13:28:34Z PT1M1S", "YYQDNzWUKZU": "2026-12-25T15:19:43Z PT1M31S", "bdvfZTLJluU": "2026-12-31T03:19:30Z PT2M41S", "nACpicLzPs4": "2026-12-27T16:51:43Z PT38S", "fBYSxPm_C48": "2026-12-27T09:02:40Z PT45S", "XPTmuAVczN4": "2026-12-25T01:18:39Z PT32S", "2xo4qQam8m4": "2026-12-23T00:00:01Z PT1M24S", "JSbZ8FUWVfo": "2026-12-14T08:29:15Z PT1M25S", "By6VGM9tQL0": "2026-12-30T07:17:58Z PT30S", "VlVgbTmSZdU": "2026-12-31T05:00:11Z PT27S", "ANi53VFmpWU": "2026-12-05T11:08:13Z PT10S", "w3wrcPkPnXs": "2026-12-07T07:36:57Z PT22S", "zDdS-Tu02vc": "2026-12-10T12:03:23Z PT30S", "G9ZQOtKe8Tg": "2026-12-25T01:22:03Z PT50S", "EOsK3wcVDsc": "2026-11-07T01:00:12Z PT1M6S", "Yv4nSPjyFpY": "2026-11-08T01:13:22Z PT15S", "PLzWJByi09c": "2026-11-11T02:48:29Z PT27S", "W7D8zMGX5AM": "2026-11-12T10:30:19Z PT19S", "TINgL1a4Cvc": "2026-11-13T11:53:35Z PT29S", "doOO6hNhxyE": "2026-11-15T14:09:41Z PT25S", "-ButC55JdGs": "2026-11-19T07:59:52Z PT14S"}.items()}


def build(lang):
    km, vi = lang == "km", lang == "vi"
    missing = []

    def L(en, k):
        if vi and en not in VI and en not in SKIP:
            missing.append(en)
        return VI.get(en, en) if vi else k if km else en
    e = html.escape
    here = "/bam-bam" if lang == "en" else f"/{lang}/bam-bam"
    U = SITE + here

    def btn(href, text, cls="btn-ghost", icon=""):
        out = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
        ic = f'<svg aria-hidden="true"><use href="#i-{icon}"/></svg>' if icon else ""
        return f'<a class="btn {cls}" href="{href}"{out}>{ic}{e(text)}</a>'

    def two(a, b, tag="h2"):
        return f'<{tag} class="two-line"><span class="bubble">{e(a)}</span><br><span class="sun-text">{e(b)}</span></{tag}>'

    title = L("BAM BAM, Pro MMA Fighter: Record, Full Fight & Booking | Jungle Grind MMA", "BAM BAM៖ ប្រវត្តិប្រកួត លទ្ធផលប្រកួត MMA អាជីពលើកដំបូង និងវីដេអូ")
    desc = L("BAM BAM, pro MMA fighter from Ratanakiri, Cambodia. 30 years old, 164 cm, 53 kg. Full record, his full pro debut, his videos, and how to book him for a fight.",
             "BAM BAM កសិករដូងពីខេត្តរតនគិរី ប្រកួត MMA អាជីពលើកដំបូងគ្រប់ ៣ ទឹក ថ្ងៃទី ២៨ ធ្នូ ២០២៦ ចាញ់ពិន្ទុ ហើយឈ្នះរង្វាន់ Takedown of the Night។ មើលប្រវត្តិប្រកួត រឿង និងវីដេអូរបស់គាត់។")

    # ------------------------------------------------------------------ hero
    hero = f'''    <section class="page-hero fighter-hero bb-hero">
      <div class="wrap grid-2">
        <div>
          <div class="lang-row">{"".join(f'<a class="lang-btn" href="{h}" lang="{c}" hreflang="{c}">{t}</a>' for c, h, t in (("en", "/bam-bam", "Read in English"), ("km", "/km/bam-bam", "អានជាភាសាខ្មែរ"), ("vi", "/vi/bam-bam", "Tiếng Việt")) if c != lang)}</div>
          <span class="eyebrow">{L("Fighter #1 · Jungle Grind MMA", "អ្នកប្រយុទ្ធលេខ ១ · Jungle Grind MMA")}</span>
          <h1 class="two-line"><span class="bubble">{L("Meet", "ស្គាល់")}</span><br><span class="sun-text">BAM BAM.</span></h1>
          <p class="muted">{L("Pro MMA fighter from Ratanakiri, Cambodia. He went all three rounds in his debut and won Takedown of the Night.", "អ្នកប្រយុទ្ធ MMA អាជីពមកពីខេត្តរតនគិរី កម្ពុជា។ គាត់ប្រកួតគ្រប់ ៣ ទឹកក្នុងការប្រកួតអាជីពលើកដំបូង ហើយឈ្នះរង្វាន់ Takedown of the Night។")}</p>
          <ul class="bb-stats">
            <li><b>0-1</b><span>{L("Pro MMA", "MMA អាជីព")}</span></li>
            <li><b>30</b><span>{L("Years old", "អាយុ (ឆ្នាំ)")}</span></li>
            <li><b>164<small>{L("cm", "ស.ម")}</small></b><span>{L("Height", "កម្ពស់")}</span></li>
            <li><b>53<small>{L("kg", "គីឡូ")}</small></b><span>{L("Last fight", "ការប្រកួតចុងក្រោយ")}</span></li>
          </ul>
          <div class="cta-row">
            {btn("#full-fight", L("Watch the full fight", "មើលការប្រកួតពេញ"), "btn-primary")}
            {btn("#book", L("Book BAM BAM", "អញ្ជើញ BAM BAM ប្រកួត"), "btn-sky")}
          </div>
        </div>
        <img class="fighter-portrait bb-portrait" src="{IMG}weigh-in-hero-760.webp" srcset="{IMG}weigh-in-hero-480.webp 480w, {IMG}weigh-in-hero-760.webp 760w" sizes="(max-width: 859px) 88vw, 440px" width="760" height="1014" alt="{L("BAM BAM at the Road to Vortex weigh-in in a red headband and white beads, with a crossbow across his shoulders", "BAM BAM នៅពិធីថ្លឹងទម្ងន់ Road to Vortex ពាក់ក្រមាក្រហម ខ្សែកអង្កាំស និងកាន់ស្នា")}" fetchpriority="high">
      </div>
    </section>'''

    # ------------------------------------------------------------------ the sheet a matchmaker reads first
    facts = [(L("Ring name", "ឈ្មោះក្នុងសង្វៀន"), L("BAM BAM", "BAM BAM (បាម បាម)")), (L("Name", "ឈ្មោះ"), L("Dar", "ដារ")),
             (L("From", "មកពី"), L("Banlung, Ratanakiri, Cambodia (Tampuon)", "បានលុង ខេត្តរតនគិរី កម្ពុជា (ជនជាតិទំពួន)")), (L("Age", "អាយុ"), L("30", "៣០ ឆ្នាំ")), (L("Height", "កម្ពស់"), L("164 cm", "១៦៤ ស.ម")),
             (L("Weight", "ទម្ងន់"), L("MMA debut at 53 kg catchweight. Grappled in a -66 kg match.", "MMA លើកដំបូងនៅ ៥៣ គីឡូ (catchweight)។ ចំបាប់ No-gi នៅ -៦៦ គីឡូ។")),
             (L("Style", "ស្ទីល"), L("Wrestling and no-gi grappling, with a heavy right hand", "ចំបាប់ និង No-gi រួមនឹងកណ្តាប់ដៃស្តាំធ្ងន់")), (L("Pro MMA", "MMA អាជីព"), L("0-1", "ឈ្នះ ០ ចាញ់ ១")),
             (L("Training since", "ហ្វឹកហាត់តាំងពី"), L("November 2026", "ខែវិច្ឆិកា ២០២៦")), (L("Gym", "ក្លឹប"), "Jungle Grind MMA, " + L("Banlung", "បានលុង")), (L("Coach", "គ្រូ"), "Zac Crush"), (L("Sponsor", "អ្នកឧបត្ថម្ភ"), "BAM Media")]
    gives = [(L("Takedowns", "ការបោកទម្លាក់"), L("Takedown of the Night at Road to Vortex. In round one he lifted his opponent off the mat and brought him down.", "ឈ្នះរង្វាន់ Takedown of the Night នៅ Road to Vortex។ ក្នុងទឹកទី ១ គាត់លើកដៃគូផុតពីកម្រាល ហើយបោកទម្លាក់។")),
             (L("A right hand", "កណ្តាប់ដៃស្តាំ"), L("In round three his overhand right put his opponent on his hands and knees.", "ក្នុងទឹកទី ៣ កណ្តាប់ដៃស្តាំរបស់គាត់ធ្វើឱ្យដៃគូដួលលុតជង្គង់ និងច្រត់ដៃ។")),
             (L("Cardio", "កម្លាំងទ្រាំ"), L("Three full rounds in his first pro fight. In camp he swam 800 m across a lake and 800 m back.", "ប្រកួតគ្រប់ ៣ ទឹកក្នុងការប្រកួតអាជីពលើកដំបូង។ ពេលហ្វឹកហាត់ គាត់ហែលឆ្លងបឹង ៨០០ ម៉ែត្រទៅ និង ៨០០ ម៉ែត្រមក។")),
             (L("A walkout", "ការដើរចូលសង្វៀន"), L("Tampuon dress, a red headband and a crossbow. BAM Media in Cambodia films his road.", "សម្លៀកបំពាក់ទំពួន ក្រមាក្រហម និងស្នា។ BAM Media នៅកម្ពុជាថតដំណើររបស់គាត់។"))]
    sheet = f'''    <section id="fighter-sheet">
      <div class="wrap">
        <span class="eyebrow">{L("For matchmakers", "សម្រាប់អ្នករៀបចំការប្រកួត")}</span>
        {two(L("Fighter", "ព័ត៌មាន"), L("sheet.", "អ្នកប្រយុទ្ធ។"))}
        <div class="bb-sheet">
          <dl class="bb-facts">{"".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>" for a, b in facts)}</dl>
          <ul class="bb-gives">{"".join(f"<li><b>{e(a)}</b><p>{e(b)}</p></li>" for a, b in gives)}</ul>
        </div>
        <p class="bb-note muted">{L("Height as shown on Road to Vortex’s tale of the tape, 28 December 2026.", "កម្ពស់ តាមតារាងផ្លូវការរបស់ Road to Vortex ថ្ងៃទី ២៨ ធ្នូ ២០២៦។")}</p>
      </div>
    </section>'''

    # ------------------------------------------------------------------ the next fight + the game
    nl = "\n"
    moments = [("1:28:05", L("Walkout", "ដើរចូលសង្វៀន")), ("1:34:54", L("Round 1", "ទឹកទី ១")), ("1:36:50", L("Lift and takedown", "លើក និងបោកទម្លាក់")), ("1:42:09", L("Round 2", "ទឹកទី ២")), ("1:49:19", L("Round 3", "ទឹកទី ៣")), ("1:49:36", L("Overhand right, knockdown", "កណ្តាប់ដៃស្តាំ ដៃគូដួល")), ("1:57:25", L("Decision", "លទ្ធផល"))]
    fight = f'''    <section id="full-fight" class="bb-night">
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
        <div class="bb-stage" data-live="{LIVE}" data-t="5285" data-title="{L("BAM BAM vs Varantak Chanreach, the full fight", "BAM BAM ទល់នឹង Varantak Chanreach ការប្រកួតពេញ")}">
          <button type="button" class="cover" data-t="5285" aria-label="{L("Play the full fight", "ចាក់ការប្រកួតពេញ")}"><img src="{IMG}fight-stage.webp" width="1120" height="630" loading="lazy" alt="{L("BAM BAM and Varantak Chanreach face to face at the Road to Vortex weigh-in", "BAM BAM និង Varantak Chanreach ប្រឈមមុខគ្នា")}"><i class="play" aria-hidden="true"></i></button>
        </div>
        <ul class="bb-times" aria-label="{L("Jump to a moment", "ទៅកាន់ពេលសំខាន់")}">
{nl.join(f'          <li><button type="button" data-t="{sum(int(x) * m for x, m in zip(c.split(":"), (3600, 60, 1)))}"><b>{c}</b> {e(w)}</button></li>' for c, w in moments)}
        </ul>
        <p class="bb-note">{L("The official livestream, from Bayon TV’s channel. You can also", "ការផ្សាយផ្ទាល់ផ្លូវការ ពីឆានែលរបស់ Bayon TV។ អ្នកក៏អាច")} <a href="https://www.youtube.com/watch?v={LIVE}&amp;t=5285s" target="_blank" rel="noopener">{L("open it on YouTube", "បើកវានៅ YouTube")}</a>.</p>
      </div>
    </section>'''

    predict = f'''    <section id="predict" class="alt bb-predict">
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
        <div class="bb-weigh is-photos">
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
             L("His first pro MMA fight. He fought all three rounds, knocked his opponent down with a right hand in the third, lost the decision and won Takedown of the Night. Hun ChanReach, the promoter, told Zac about BAM BAM on camera: “Technically no experience, and then he took on almost an elite striker. So he did good.” Thank you to him for letting him in and treating him well.", "ការប្រកួត MMA អាជីពលើកដំបូងរបស់គាត់។ គាត់ប្រកួតគ្រប់ ៣ ទឹក ចាញ់ពិន្ទុ ហើយឈ្នះរង្វាន់ Takedown of the Night។ ក្នុងទឹកទី ៣ កណ្តាប់ដៃស្តាំរបស់គាត់ធ្វើឱ្យដៃគូដួល។ Hun ChanReach អ្នករៀបចំកម្មវិធី បាននិយាយក្នុងវីដេអូថា៖ «ជាក់ស្តែង គាត់គ្មានបទពិសោធន៍ទេ ហើយគាត់ប្រកួតជាមួយអ្នកវាយប្រហារស្ទើរតែកម្រិតកំពូល។ ដូច្នេះ គាត់ធ្វើបានល្អ»។ អរគុណគាត់ ដែលឱ្យគាត់ចូលរួម ហើយរាក់ទាក់ចំពោះគាត់។"),
             [btn("#full-fight", L("Watch the full fight", "មើលការប្រកួតពេញ"), "btn-primary"), btn("/competitions#vortex", L("The full fight card", "តារាងប្រកួតពេញ"))], [L("Decision, 3 rounds", "ពិន្ទុ ៣ ទឹក"), "Takedown of the Night", "Road to Vortex", "MMA", L("53 kg", "៥៣ គីឡូ"), "MPL Arena"]),
        bout("island-win-600.webp", 600, 750, L("BAM BAM in a white BAM shirt and red gloves on a river island, both hands raised by the two men beside him", "BAM BAM ពាក់អាវ BAM ពណ៌ស និងស្រោមដៃក្រហមលើកោះ ដៃទាំងពីរត្រូវបានលើកឡើង"), L("18 Dec 2026", "១៨ ធ្នូ ២០២៦"), L("Win", "ឈ្នះ"), "is-won", L("vs Bong Ah Run", "ទល់នឹង បង Ah Run"), "",
             L("An arranged fight filmed in Ratanakiri, not a sanctioned bout, so it isn’t in his pro record. Down the river by kayak to an island, then a fight on the sand against a combat veteran with a Krav Maga black belt. A drone filmed it. BAM BAM made him tap.", "ការប្រកួតដែលរៀបចំ និងថតនៅរតនគិរី មិនមែនការប្រកួតផ្លូវការទេ ដូច្នេះមិនរាប់ក្នុងប្រវត្តិអាជីព។ ចុះទូកកាយ៉ាក់តាមទន្លេទៅកោះ រួចប្រកួតលើដីខ្សាច់ ទល់នឹងអតីតទាហានខ្សែក្រវាត់ខ្មៅ Krav Maga។ ដ្រូនថតពីលើអាកាស។ BAM BAM ចាប់ចងគាត់រហូតដល់សុំចុះចាញ់។"),
             [btn("/zac-crush-cambodia#island-fight", L("Watch the build-up", "មើលមុនការប្រកួត"), "btn-sky")], [L("Submission", "ចាប់ចងឱ្យចុះចាញ់"), L("Koh Horai Island", "កោះហូរ៉ៃ"), L("Se San River", "ទន្លេសេសាន")]),
        bout("kiri-poster-560.webp", 560, 700, L("Kiri Super Fights 6th Edition poster: Dar vs Meng", "ផ្ទាំងរូបភាព Kiri Super Fights លើកទី ៦"), L("11 Dec 2026", "១១ ធ្នូ ២០២៦"), L("Loss", "ចាញ់"), "is-lost", L("vs Meng, Mekong Grappling Club", "ទល់នឹង Meng, Mekong Grappling Club"), "",
             L("His first match on a card. Big slam, then an armbar. First-fight nerves got him. He took the night bus home to Ratanakiri and went straight back to work.", "ការប្រកួតផ្លូវការលើកដំបូងរបស់គាត់។ ត្រូវគេលើកបោក រួចជាប់ក្បាច់កាច់ដៃ។ គាត់ភ័យព្រោះជាលើកដំបូង។ គាត់ជិះឡានយប់ត្រឡប់ទៅរតនគិរី ហើយហ្វឹកហាត់បន្តភ្លាម។"),
             [btn("/zac-crush-cambodia#kiri-recap", L("Zac’s honest recap", "Zac និយាយត្រង់ៗ"), "btn-sky"), btn("https://www.instagram.com/kiri.jiujitsu/", "Kiri Jiu Jitsu", icon="ig")], [L("Armbar", "កាច់ដៃ"), "Kiri Super Fights 6", L("No-gi, -66 kg", "No-gi, -៦៦ គីឡូ")]),
        bout("KHcWo-VqapA.webp", 360, 640, L("BAM BAM in a blue shirt in a collar tie with an opponent on the mats in Phnom Penh", "BAM BAM ពាក់អាវខៀវ ចាប់កដៃគូលើពូកនៅភ្នំពេញ"), L("Nov 2026", "វិច្ឆិកា ២០២៦"), L("Two losses", "ចាញ់ ២"), "is-lost", L("Two matches in Phnom Penh", "ការប្រកួត ២ នៅភ្នំពេញ"), "",
             L("Seven days after his first lesson he took two grappling matches against more experienced men. He lost both and still lifted one of them off the mat.", "៧ ថ្ងៃក្រោយមេរៀនដំបូង គាត់ប្រកួតចំបាប់ ២ គូ ទល់នឹងអ្នកមានបទពិសោធន៍ជាង។ គាត់ចាញ់ទាំងពីរ តែនៅតែលើកដៃគូម្នាក់ផុតពីពូកបាន។"),
             [btn("#watch", L("Watch the clips", "មើលវីដេអូ"), "btn-sky")], [L("No-gi grappling", "ចំបាប់ No-gi"), L("Phnom Penh", "ភ្នំពេញ")]),
    ]
    parts = [(L("Pro MMA", "MMA អាជីព"), "0-1", bouts[:1]), (L("Grappling", "ចំបាប់"), "0-3", bouts[2:]), (L("Island fight", "ការប្រកួតលើកោះ"), "1-0", bouts[1:2])]
    record = f'''    <section id="record" class="alt">
      <div class="wrap">
        <span class="eyebrow">{L("Fight record", "ប្រវត្តិប្រកួត")}</span>
        {two(L("Every fight", "គ្រប់ការប្រកួត"), L("so far.", "រហូតមកដល់ពេលនេះ។"))}
{nl.join(f'''        <h3 class="bb-part">{e(a)} <b>{b}</b></h3>
        <ol class="bb-bouts">
{nl.join(c)}
        </ol>''' for a, b, c in parts)}
      </div>
    </section>'''

    # ------------------------------------------------------------------ made in the jungle
    # The article (Zac, Dec 29, 2026: "write an article on thejunglegrind.com"). It lives on this page and not on one of its own, because he wants fewer pages.
    # English only until a Khmer speaker can write it. Facts: the record above, Zac's own videos, and /bam-media for the sponsorship.
    article = "" if lang != "en" else f'''
        <div class="prose bb-article" id="two-months">
          <h3>Two months from the farm to a pro fight</h3>
          <p>Zac met BAM BAM on a coconut farm on the Se San River and offered him a deal. They would swim to an island and wrestle, and if he had what it takes, he could become a fighter. BAM BAM said “Deal” and they got in the water.</p>
          <p>He could hardly swim 300 metres then. Training was takedowns, the heavy bag and the lake. Seven weeks later he swam 800 metres across Yeak Laom and 800 back.</p>
          <h3>Three fights in 18 days</h3>
          <p>He had already lost two grappling matches in Phnom Penh in November. On 11 December he lost his first match on a card, at Kiri Super Fights, to a slam and an armbar. He took the night bus home and trained. On 18 December he fought a combat veteran on a river island and won by submission. On 28 December he was in the cage at Road to Vortex.</p>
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
      </div>
    </section>'''

    # ------------------------------------------------------------------ every video
    def vid(i, en, k, small, ksmall):
        t = L(en, k); own = not i in META
        href, at = (ZV + i[1] + ".mp4", f'data-src="{ZV}{i[1]}.mp4"') if own else (f"https://www.youtube.com/{'watch?v=' if i in WIDE else 'shorts/'}{i}", f'data-yt="{i}"')
        pic, wide = (i[0] if own else i), (not own and i in WIDE)
        return f'''          <a class="short-card{" is-wide" if wide else ""}" href="{href}" {at} target="_blank" rel="noopener">
            <span class="cover"><img src="{IMG}{pic}.webp" width="{640 if wide else 360}" height="{360 if wide else 640}" loading="lazy" alt=""><i class="play" aria-hidden="true"></i></span>
            <span class="meta"><small>{e(L(small, ksmall))}</small><strong>{e(t)}</strong></span>
          </a>'''
    groups = f"\n".join(f'''        <h3 class="bb-part">{e(L(a, b))}</h3>
        <div class="shorts bb-wall{" is-small" if n == 2 else ""}">
{nl.join(vid(*v) for v in vs)}
        </div>''' for n, (a, b, vs) in enumerate(VIDEOS))
    watch = f'''    <section id="watch" class="alt">
      <div class="wrap">
        <span class="eyebrow">{L("Watch", "មើល")}</span>
        {two(L("Watch", "មើល"), L("him work.", "វីដេអូ។"))}
        <p class="muted" style="max-width:680px">{L("Matches first, then training, then his story. Tap one and it plays right here.", "ការប្រកួតមុន បន្ទាប់មកការហ្វឹកហាត់ និងរឿងរបស់គាត់។ ចុចមួយ វានឹងចាក់នៅទីនេះ។")}</p>
        <a class="short-card bb-film" href="https://www.youtube.com/watch?v=DbzSozB1yug" data-yt="DbzSozB1yug" target="_blank" rel="noopener">
          <span class="cover"><img src="{IMG}DbzSozB1yug.webp" width="1120" height="630" loading="lazy" alt="{L("BAM BAM in a red Tampuon headband", "BAM BAM ពាក់ក្រមាក្រហមទំពួន")}"><i class="play" aria-hidden="true"></i></span>
          <span class="meta"><small>{L("The film, 5 minutes", "ខ្សែភាពយន្ត ៥ នាទី")}</small><strong>{L("From Coconut Farmer to Pro MMA Fight in 2 Months", "ពីកសិករដូង ទៅការប្រកួត MMA អាជីព ក្នុងរយៈពេល ២ ខែ")}</strong></span>
        </a>
{groups}
      </div>
    </section>'''

    # ------------------------------------------------------------------ how to book him
    WA = "https://wa.me/15406180904?text=" + quote("Hi Zac, I'd like to offer BAM BAM a fight.\nPromotion: \nDate and city: \nWeight: \nRules: \nOpponent: ")
    book = f'''    <section id="book" class="bb-book">
      <div class="wrap">
        <span class="eyebrow">{L("Promoters and matchmakers", "អ្នករៀបចំកម្មវិធី និងអ្នកផ្គូផ្គងការប្រកួត")}</span>
        {two(L("Book", "អញ្ជើញ"), "BAM BAM.")}
        <p>{L("Send Zac Crush, his coach, the date, city, weight, rules and opponent. He’ll answer on availability.", "ផ្ញើថ្ងៃ ទីក្រុង ទម្ងន់ វិធាន និងដៃគូ ទៅ Zac Crush គ្រូរបស់គាត់។ Zac នឹងឆ្លើយអំពីពេលវេលាដែលគាត់អាចប្រកួតបាន។")}</p>
        <div class="cta-row center">
          {btn(WA, L("Offer a fight on WhatsApp", "ផ្ញើតាម WhatsApp"), "btn-primary")}
          {btn("https://t.me/+15406180904", "Telegram", "btn-sky")}
          {btn("https://m.me/crushza", "Messenger")}{btn("https://zalo.me/84938964170", "Zalo") if vi else ""}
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
    names = {"DbzSozB1yug": "From Coconut Farmer to Pro MMA Fight in 2 Months", **{v[0]: v[1] for g in VIDEOS for v in g[2] if v[0] in META}}
    vids = [(i, "BAM BAM: " + names[i], f"{names[i]}. BAM BAM, pro MMA fighter from Jungle Grind MMA in Ratanakiri, Cambodia.", *META[i]) for i in names]
    old = (PUB / "bam-bam.html").read_text()
    data = json.loads(re.search(r'application/ld\+json">(.*?)</script>', old, re.S).group(1)) if lang == "en" else json.loads(EN["ld"])
    graph = [g for g in data["@graph"] if g["@type"] != "VideoObject"]
    for g in graph:
        if g["@type"] == "ProfilePage":
            g.update({"@id": U + "#page", "url": U, "name": title, "description": desc, "inLanguage": lang, "dateModified": UPDATED, "primaryImageOfPage": f"{SITE}{IMG}weigh-in-hero-760.webp"})
        if g["@type"] == "Person":
            g.update({"height": {"@type": "QuantitativeValue", "value": 164, "unitCode": "CMT"}, "award": "Takedown of the Night, Road to Vortex, 28 December 2026"})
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
    if lang == "en":
        graph.append({"@type": "Article", "@id": U + "#two-months", "headline": "BAM BAM: two months from the coconut farm to a pro MMA fight", "description": "How BAM BAM of Jungle Grind MMA trained for two months, fought three times in 18 days and won Takedown of the Night at Road to Vortex in Phnom Penh.",
                      "url": U + "#two-months", "image": f"{SITE}{IMG}og-result.jpg", "datePublished": "2026-12-29", "dateModified": UPDATED, "inLanguage": "en", "mainEntityOfPage": {"@id": U + "#page"},
                      "author": {"@type": "Organization", "name": "The Jungle Grind", "url": SITE + "/"}, "publisher": {"@type": "Organization", "name": "The Jungle Grind", "url": SITE + "/"}, "about": {"@id": SITE + "/bam-bam#athlete"}})
    graph += [{"@type": "VideoObject", "name": n, "description": x, "thumbnailUrl": f"https://i.ytimg.com/vi/{i}/{'maxresdefault' if i in WIDE else 'oar2'}.jpg", "uploadDate": u, "duration": t, "embedUrl": f"https://www.youtube.com/embed/{i}", "url": f"https://www.youtube.com/watch?v={i}", "about": {"@id": SITE + "/bam-bam#athlete"}} for i, n, x, u, t in vids]
    data["@graph"] = graph
    ld = json.dumps(data, indent=1, ensure_ascii=False)
    if lang == "en":
        EN["ld"] = ld

    header = re.search(r'<header class="site">.*?</header>', home, re.S).group(0)
    if km:
        for a, b in (("Fighters", "អ្នកប្រយុទ្ធ"), ("Videos", "វីដេអូ"), ("About Zac", "អំពី Zac"), ("Plan your trip", "រៀបចំដំណើរ"), ("Join The Grind", "ចូលរួម")):
            header = header.replace(f">{a}</a>", f">{b}</a>")
    header = header.replace('href="#', 'href="/#').replace(' aria-current="page"', "")
    fonts = "family=Lilita+One&family=Nunito:wght@400;600;800" + ("&family=Kantumruy+Pro:wght@400;600;700&family=Koulen" if km else "&family=Baloo+2:wght@800" if vi else "")
    page = f'''<!DOCTYPE html>
<!-- Built by tools/build-bam-bam.py. Edit that file, not this one. -->
<html lang="{lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{e(title)}</title>
  <meta name="description" content="{e(desc)}">
  <link rel="canonical" href="{U}">
  <link rel="alternate" hreflang="en" href="{SITE}/bam-bam">
  <link rel="alternate" hreflang="km" href="{SITE}/km/bam-bam">
  <link rel="alternate" hreflang="vi" href="{SITE}/vi/bam-bam">
  <link rel="alternate" hreflang="x-default" href="{SITE}/bam-bam">
  <meta name="theme-color" content="#08251a">
  <meta property="og:type" content="profile">
  <meta property="og:site_name" content="The Jungle Grind">
  <meta property="og:locale" content="{'km_KH' if km else 'vi_VN' if vi else 'en_US'}">
  <meta property="og:title" content="{L("BAM BAM: pro MMA fighter from Cambodia", "BAM BAM៖ អ្នកប្រយុទ្ធ MMA អាជីពកម្ពុជា")}">
  <meta property="og:description" content="{e(desc)}">
  <meta property="og:url" content="{U}">
  <meta property="og:image" content="{SITE}{IMG}og-result.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="BAM BAM and Varantak Chanreach face to face at the Road to Vortex weigh-in">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{L("BAM BAM: pro MMA fighter from Cambodia", "BAM BAM៖ អ្នកប្រយុទ្ធ MMA អាជីពកម្ពុជា")}">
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

  <main data-inline>
{hero}

{sheet}

{fight}

{record}

{watch}

{book}

{story}

{weigh}

{"" if vi else predict}

{follow}
  </main>

  {FOOTER}

  <script>document.getElementById('yr').textContent = new Date().getFullYear();</script>
  <script src="/predict.js" defer></script>
  <script src="/player.js" defer></script>
</body>
</html>
'''
    if missing:
        raise SystemExit("No Vietnamese for:\n" + "\n".join(dict.fromkeys(missing)))
    out = PUB / (here[1:] + ".html")
    out.parent.mkdir(exist_ok=True)
    out.write_text(page)
    print("built", out.relative_to(ROOT), len(page))


EN = {}
for lang in ("en", "km", "vi"):
    build(lang)
