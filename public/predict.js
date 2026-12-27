// "Who wins?" One tap counts. Everything after that is optional. Draws itself into every <div data-predict>.
//   data-lang: "en", "km", or "both" (English with the Khmer under it). data-img: the folder with cut-bam-bam.webp and cut-varantak.webp. data-share: the link people share.
//   data-wall: also draws the wall, everybody's picks, into the <div data-picks> on the same page, and a poster to share (data-poster-a, data-poster-b: the photos).
// Votes: /api/predict on thejunglegrind.com (src/worker.js there). A name goes on the wall only when somebody presses "Put me on the wall". Facebook and Instagram pages never come back from the API.
(function () {
  var API = 'https://thejunglegrind.com/api/predict';
  if (/^(www\.)?thejunglegrind\.com$|^localhost$/.test(location.hostname)) API = '/api/predict';
  var A = 'BAM BAM', B = 'Varantak Chanreach';
  var T = {
    en: { tap: 'I pick him', mine: 'My pick', how: 'How does it end?', ko: 'Knockout', sub: 'Submission', dec: 'Decision',
      who: 'Put your name on it', opt: 'Only if you want to. Only Zac sees this.', name: 'Name', fb: 'Facebook', ig: 'Instagram', save: 'Save my name', share: 'Share my pick', change: 'Tap the other fighter to change your mind.',
      n: function (n) { return n === 1 ? '1 prediction so far' : n.toLocaleString('en') + ' predictions so far'; }, first: 'You’re the first one.', saved: 'Saved. See you on fight night.', counted: 'Your pick is in.', copied: 'Copied. Paste it anywhere.',
      err: 'That didn’t go through. Tap again.', closed: 'Predictions are closed.', done: function (w) { return w + ' won. This is what you all said.'; },
      wins: function (w, h) { return w + { ko: ' by knockout', sub: ' by submission', dec: ' by decision' , '': ' wins' }[h || '']; },
      msg: function (w, h) { return 'I’ve got ' + w + (h ? ' by ' + { ko: 'knockout', sub: 'submission', dec: 'decision' }[h] : '') + '. Who’s yours?'; },
      wallT: 'Put it on the wall', wallS: 'Everyone can see your name here. A first name or a nickname is fine.', from: 'Where are you from?', lineT: 'Say something', join: 'Put me on the wall', joined: 'You’re on the wall.', upd: 'Save my changes', off: 'Take me off the wall', gone: 'Done. You’re off the wall. Your pick still counts.',
      zac: 'Leave your page for Zac. Only he sees it.', zacS: 'Send it to Zac', badname: 'Use a name or a nickname, up to 30 letters. No links or phone numbers.', badplace: 'Just the town or the country.', poster: 'Save the poster', posterOk: 'Poster saved and link copied.',
      all: 'Everyone', empty: 'The wall is empty. Be the first name on it.', emptyBtn: 'Pick your winner', you: 'You', same: 'Same here', more: 'Show more', called: 'Called it', down: 'Take down', whos: 'Who’s yours?',
      stand: 'Ratanakiri, let’s go!', heart: 'All heart.', first1: 'First round.', loud: 'I’ll be the loudest one there.', coco: 'Coconuts for everyone.', bow: 'He has a crossbow.', team: 'Cambodian Top Team!', sorry: 'Sorry, Bam Bam.' },
    km: { tap: 'ខ្ញុំជ្រើសរើសគាត់', mine: 'ជម្រើសរបស់ខ្ញុំ', how: 'ឈ្នះដោយរបៀបណា?', ko: 'វាយសន្លប់', sub: 'ចាប់ចងឱ្យចុះចាញ់', dec: 'ឈ្នះពិន្ទុ',
      who: 'ដាក់ឈ្មោះរបស់អ្នក', opt: 'ដាក់ក៏បាន មិនដាក់ក៏បាន។ មានតែ Zac ទេដែលឃើញ។', name: 'ឈ្មោះ', fb: 'Facebook', ig: 'Instagram', save: 'រក្សាទុកឈ្មោះខ្ញុំ', share: 'ចែករំលែកជម្រើសខ្ញុំ', change: 'ចង់ប្តូរចិត្ត? ចុចលើអ្នកប្រយុទ្ធម្នាក់ទៀត។',
      n: function (n) { return 'មានអ្នកទាយ ' + n.toLocaleString('en') + ' នាក់ហើយ'; }, first: 'អ្នកជាមនុស្សទីមួយ!', saved: 'រក្សាទុករួចហើយ។ ជួបគ្នាយប់ប្រកួត!', counted: 'បានទទួលជម្រើសរបស់អ្នកហើយ។', copied: 'ចម្លងរួចហើយ។ អាចដាក់នៅកន្លែងណាក៏បាន។',
      err: 'មិនទាន់បានទេ។ សូមចុចម្តងទៀត។', closed: 'ការទាយបានបិទហើយ។', done: function (w) { return w + ' ឈ្នះ។ នេះជាអ្វីដែលអ្នកទាំងអស់គ្នាបានទាយ។'; },
      wins: function (w, h) { return w + { ko: ' ឈ្នះ ដោយវាយសន្លប់', sub: ' ឈ្នះ ដោយចាប់ចងឱ្យចុះចាញ់', dec: ' ឈ្នះពិន្ទុ', '': ' ឈ្នះ' }[h || '']; },
      msg: function (w, h) { return 'ខ្ញុំទាយថា ' + T.km.wins(w, h) + '។ ចុះអ្នកវិញ?'; },
      wallT: 'ដាក់លើជញ្ជាំង', wallS: 'គ្រប់គ្នាអាចឃើញឈ្មោះរបស់អ្នកនៅទីនេះ។ ដាក់តែឈ្មោះហៅក្រៅក៏បាន។', from: 'អ្នកមកពីណា?', lineT: 'និយាយអ្វីមួយ', join: 'ដាក់ខ្ញុំលើជញ្ជាំង', joined: 'ឈ្មោះអ្នកនៅលើជញ្ជាំងហើយ។', upd: 'រក្សាទុកការកែប្រែ', off: 'ដកឈ្មោះខ្ញុំចេញ', gone: 'ដកឈ្មោះរួចហើយ។ ជម្រើសរបស់អ្នកនៅតែរាប់។',
      zac: 'ទុកទំព័ររបស់អ្នកឱ្យ Zac។ មានតែគាត់ទេដែលឃើញ។', zacS: 'ផ្ញើទៅ Zac', badname: 'សូមដាក់ឈ្មោះ ឬឈ្មោះហៅក្រៅ យ៉ាងច្រើន ៣០ អក្សរ។ កុំដាក់តំណ ឬលេខទូរស័ព្ទ។', badplace: 'ដាក់តែឈ្មោះក្រុង ឬប្រទេស។', poster: 'រក្សាទុករូបភាព', posterOk: 'រក្សាទុករូបភាព និងចម្លងតំណរួចហើយ។',
      all: 'ទាំងអស់គ្នា', empty: 'ជញ្ជាំងនៅទំនេរ។ សូមក្លាយជាឈ្មោះទីមួយ!', emptyBtn: 'ជ្រើសរើសអ្នកឈ្នះ', you: 'អ្នក', same: 'ខ្ញុំក៏ដូចគ្នា', more: 'បង្ហាញបន្ថែម', called: 'ទាយត្រូវ!', down: 'ដកចេញ', whos: 'ចុះអ្នកវិញ?',
      stand: 'រតនគិរី តោះ!', heart: 'អស់ពីបេះដូង!', first1: 'ទឹកទីមួយ!', loud: 'ខ្ញុំនឹងស្រែកឮជាងគេ!', coco: 'ដូងសម្រាប់គ្រប់គ្នា!', bow: 'គាត់មានស្នា!', team: 'Cambodian Top Team!', sorry: 'សុំទោស Bam Bam!' }
  };
  var LINES = { bambam: ['stand', 'heart', 'first', 'coco', 'bow', 'loud'], varantak: ['team', 'heart', 'first', 'loud', 'sorry'] };
  var KEY = 'predict:road-to-vortex', DESK = 'predict:desk', mem = null;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { return mem; } }
  function keep(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function id() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Words people typed: Khmer gets its own font and spacing.
  function theirs(cls, v, before) { return '<span class="' + cls + '"' + (/[\u1780-\u17ff]/.test(v) ? ' lang="km"' : '') + '>' + (before || '') + esc(v) + '</span>'; }
  var man = function (p) { return p === 'varantak' ? B : A; }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-predict]').forEach(function (box) {
    var mode = T[box.dataset.lang] ? [box.dataset.lang] : box.dataset.lang === 'both' ? ['en', 'km'] : ['en'], walled = box.hasAttribute('data-wall'), wall = walled && document.querySelector('[data-picks]');
    var img = box.dataset.img || '/img/bam-bam/', me = load() || { id: id() }, busy = false, last = null, drawn = '', seen = null, only = '', room = innerWidth < 700 ? 10 : 24, desk = '', poster = null, posterFor = '';
    var url = box.dataset.share || location.origin + location.pathname + '#predict';
    // One line in one language, or the English with the Khmer under it.
    function txt(k) { var a = [].slice.call(arguments, 1); return mode.map(function (l) { var v = T[l][k]; return typeof v === 'function' ? v.apply(null, a) : v; }); }
    function h() { var v = txt.apply(null, arguments); return v.length < 2 || v[0] === v[1] ? esc(v[0]) : '<span class="en">' + esc(v[0]) + '</span><span class="kh" lang="km">' + esc(v[1]) + '</span>'; }
    var btn = function (cls, attr, k) { return '<button class="' + cls + '" ' + attr + '>' + h(k) + '</button>'; };
    var hp = '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">';
    var fbig = '<label>' + h('fb') + '<input name="facebook" maxlength="120" autocapitalize="none" spellcheck="false"></label><label>' + h('ig') + '<input name="instagram" maxlength="120" autocapitalize="none" spellcheck="false" placeholder="@"></label>';

    box.className += ' pk' + (mode.length > 1 ? ' bi' : '');
    box.innerHTML =
      '<div class="pk-two">' + [['a', 'bambam', 'cut-bam-bam', 289], ['b', 'varantak', 'cut-varantak', 246]].map(function (f) {
        return '<button type="button" class="pk-man ' + f[0] + '" data-pick="' + f[1] + '" aria-pressed="false"><span class="n">' + man(f[1]) + '</span><img src="' + img + f[2] + '.webp" alt="" width="' + f[3] + '" height="420"><span class="tap">' + h('tap') + '</span></button>'; }).join('') + '</div>' +
      '<p class="pk-say" role="status"></p>' +
      '<div class="pk-more"><div>' +
        '<div class="pk-bar" role="img"><span class="a"></span><span class="b"></span></div><p class="pk-count"></p>' +
        '<div class="pk-ask"><h3>' + h('how') + '</h3><div class="pk-how">' + ['ko', 'sub', 'dec'].map(function (k) { return '<button type="button" data-how="' + k + '" aria-pressed="false">' + h(k) + '</button>'; }).join('') + '</div>' +
        (walled ?
          '<div class="pk-put"><form novalidate data-join><h3 class="w">' + h('wallT') + '</h3><p class="pk-small w">' + h('wallS') + '</p>' +
            '<label>' + h('name') + '<input name="name" maxlength="30" autocomplete="given-name" enterkeyhint="done"></label><label>' + h('from') + '<input name="place" maxlength="30" autocomplete="address-level2" enterkeyhint="done" placeholder="Banlung"></label>' +
            '<div class="w pk-lines" role="group" aria-label="' + esc(txt('lineT').join(' / ')) + '"></div><p class="pk-bad w" role="alert" hidden></p>' + hp +
            '<div class="pk-acts">' + btn('pk-go main', 'type="submit"', 'join') + '</div></form>' +
            '<div class="pk-poster"><img alt="" width="1080" height="1920"><div class="pk-acts">' + btn('pk-go main', 'type="button" data-share', 'share') + btn('pk-go', 'type="button" data-save', 'poster') + '</div></div></div>' +
            '<details class="pk-zac"><summary>' + h('zac') + '</summary><form novalidate data-zac>' + fbig + '<div class="pk-acts">' + btn('pk-go', 'type="submit"', 'zacS') + '</div></form></details>'
        : '<h3>' + h('who') + '</h3><p class="pk-small" style="margin:-6px 0 12px">' + h('opt') + '</p>' +
          '<form novalidate data-zac><label class="w">' + h('name') + '<input name="name" maxlength="60" autocomplete="name" enterkeyhint="done"></label>' + fbig + hp +
          '<div class="pk-acts">' + btn('pk-go main', 'type="submit"', 'save') + btn('pk-go', 'type="button" data-share', 'share') + '</div></form>') +
        '<p class="pk-small" style="margin-top:14px">' + h('change') + '</p></div>' +
      '</div></div>';
    var $ = function (s) { return box.querySelector(s); }, men = box.querySelectorAll('.pk-man'), hows = box.querySelectorAll('[data-how]'), say = $('.pk-say'), join = $('[data-join]'), zac = $('[data-zac]');
    [join, zac].forEach(function (f) { if (f) ['name', 'place', 'facebook', 'instagram'].forEach(function (k) { if (me[k] && f.elements[k]) f.elements[k].value = me[k]; }); });
    function tell() { say.innerHTML = h.apply(null, arguments); }

    function draw() {
      men.forEach(function (m) { var on = me.pick === m.dataset.pick; m.setAttribute('aria-pressed', on); m.querySelector('.tap').innerHTML = h(on ? 'mine' : 'tap'); });
      hows.forEach(function (x) { x.setAttribute('aria-pressed', me.how === x.dataset.how); });
      if (join) {
        var chips = (LINES[me.pick] || []).map(function (l) { return '<button type="button" data-line="' + l + '" aria-pressed="' + (me.line === l) + '">' + h(l === 'first' ? 'first1' : l) + '</button>'; }).join(''); if (chips !== $('.pk-lines').was) $('.pk-lines').innerHTML = $('.pk-lines').was = chips;
        join.querySelector('[type=submit]').innerHTML = h(me.pub ? 'upd' : 'join');
        if (me.pick) paint();
      }
      if (!last) return;
      var a = last.counts.bambam.total, b = last.counts.varantak.total, n = a + b, pa = n ? Math.round(a / n * 100) : 50, shut = !last.open;
      box.classList.toggle('done', !!me.pick || shut);
      $('.pk-ask').hidden = shut; if (shut) men.forEach(function (m) { m.disabled = true; m.querySelector('.tap').innerHTML = me.pick === m.dataset.pick ? h('mine') : man(m.dataset.pick); });
      var x = $('.pk-bar .a'), y = $('.pk-bar .b'); x.style.flexGrow = pa; y.style.flexGrow = 100 - pa; x.textContent = pa + '%'; y.textContent = 100 - pa + '%'; x.classList.toggle('zero', n > 0 && !a); y.classList.toggle('zero', n > 0 && !b);
      $('.pk-bar').setAttribute('aria-label', A + ' ' + pa + '%, ' + B + ' ' + (100 - pa) + '%');
      $('.pk-count').innerHTML = n === 1 && me.pick ? h('first') : h('n', n);
      if (shut) { if (last.result) tell('done', man(last.result.winner)); else tell('closed'); }
      if (wall) drawWall();
    }
    function send(extra, ok, then) {
      if (busy) return; busy = true;
      var body = Object.assign({ id: me.id, pick: me.pick, lang: mode[0] }, extra);
      // text/plain keeps it one request from the other site (no preflight); the API reads JSON either way.
      fetch(API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (d) {
        busy = false; if (d.counts) last = Object.assign(d, { wall: d.wall || (last && last.wall) });
        if (d.error === 'name' || d.error === 'place') { bad(d.error); return; }
        if (d.error && d.error !== 'closed') throw 0;
        if (d.pub) me.pub = d.pub;
        // My own card follows my pick at once, without asking again.
        if (last.wall) last.wall.forEach(function (w) { if (w.pub === me.pub) { w.pick = me.pick; w.how = me.how || ''; } });
        keep(me); draw(); if (!d.error) { tell(ok); if (then) then(); }
      }).catch(function () { busy = false; tell('err'); });
    }
    function bad(f) { var p = $('.pk-bad'); p.hidden = !f; if (f) { p.innerHTML = h('bad' + f); join.elements[f].focus(); } }
    men.forEach(function (m) { m.addEventListener('click', function () {
      if (busy) return; if (me.pick !== m.dataset.pick) { me.pick = m.dataset.pick; me.how = ''; if (LINES[me.pick].indexOf(me.line) < 0) me.line = ''; }
      box.classList.add('done'); draw(); send({}, 'counted');
    }); });
    hows.forEach(function (x) { x.addEventListener('click', function () { if (busy) return; me.how = x.dataset.how; draw(); send({ how: me.how }, 'counted'); }); });
    zac.addEventListener('submit', function (e) {
      e.preventDefault(); var x = {}; ['name', 'facebook', 'instagram'].forEach(function (k) { if (zac.elements[k]) me[k] = x[k] = zac.elements[k].value.trim(); }); if (zac.elements.website) x.website = zac.elements.website.value;
      if (me.how) x.how = me.how; if (document.activeElement) document.activeElement.blur(); send(x, 'saved'); say.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    });

    // Sharing: the poster where the phone can share a picture, else the words and the link.
    function copy(s, k) { return navigator.clipboard ? navigator.clipboard.writeText(s).then(function () { tell(k); say.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }, function () {}) : null; }
    function words() { return txt('msg', man(me.pick), me.how).join('\n'); }
    $('[data-share]').addEventListener('click', function () {
      var f = poster && [new File([poster], 'my-pick.jpg', { type: 'image/jpeg' })];
      if (f && navigator.canShare && navigator.canShare({ files: f }) && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) navigator.share({ files: f, text: words() + '\n' + url }).catch(function () {});
      else if (navigator.share) navigator.share({ text: words(), url: url }).catch(function () {});
      else copy(words() + '\n' + url, 'copied');
    });
    if (!join) { draw(); fetch(API).then(function (r) { return r.json(); }).then(function (d) { if (d.counts) { last = d; draw(); } }).catch(function () {}); return; }

    /* ---------- the poster, drawn on their own phone ---------- */
    $('[data-save]').addEventListener('click', function () { if (!poster) return; var a = document.createElement('a'); a.href = URL.createObjectURL(poster); a.download = 'my-pick-road-to-vortex.jpg'; a.click(); copy(url, 'posterOk'); });
    var photos = {};
    function photo(p) { return photos[p] = photos[p] || new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = box.dataset[p === 'varantak' ? 'posterB' : 'posterA']; }); }
    function paint() {
      var want = [me.pick, me.how, me.name, me.line].join('|'); if (want === posterFor) return; posterFor = want;
      var fonts = document.fonts ? Promise.all(['italic 900 90px Archivo', '90px Brush'].map(function (f) { return document.fonts.load(f, 'Aa'); }).concat(['700 50px Kantumruy', '50px Moul'].map(function (f) { return document.fonts.load(f, 'ខ្មែរ'); }))).catch(function () {}) : null;
      Promise.all([photo(me.pick), fonts]).then(function (r) {
        if (want !== posterFor) return;
        var c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1920, p = r[0], ph = W * p.naturalHeight / p.naturalWidth, mid = W / 2;
        g.fillStyle = '#0b0304'; g.fillRect(0, 0, W, H); g.drawImage(p, 0, me.pick === 'varantak' ? -300 : -170, W, ph);
        var s = g.createLinearGradient(0, 620, 0, 1190); s.addColorStop(0, 'rgba(11,3,4,0)'); s.addColorStop(.6, 'rgba(11,3,4,.82)'); s.addColorStop(1, '#0b0304'); g.fillStyle = s; g.fillRect(0, 620, W, H);
        var glow = g.createRadialGradient(mid, 1920, 40, mid, 1920, 900); glow.addColorStop(0, 'rgba(179,23,16,.75)'); glow.addColorStop(1, 'rgba(179,23,16,0)'); g.fillStyle = glow; g.fillRect(0, 900, W, H);
        var gold = function (y, z) { var q = g.createLinearGradient(0, y - z, 0, y + z * .1); q.addColorStop(0, '#fff3c4'); q.addColorStop(.45, '#ecc56a'); q.addColorStop(.7, '#c08a35'); q.addColorStop(1, '#f6dc93'); return q; };
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        function line(t, y, font, z, fill, max) { do { g.font = font.replace('#', z); z -= 4; } while (g.measureText(t).width > (max || 940) && z > 24); g.fillStyle = fill; g.fillText(t, mid, y); return z; }
        var F = 'italic 900 #px Archivo, sans-serif', K = '700 #px Kantumruy, Archivo, sans-serif';
        if (me.name) { g.save(); g.translate(mid, 985); g.rotate(-.045); g.font = '74px Brush, Moul, sans-serif'; var z = 74; while (g.measureText(me.name).width > 700) { z -= 4; g.font = z + 'px Brush, Moul, sans-serif'; } var w = g.measureText(me.name).width / 2 + 44; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w, -58); g.lineTo(w - 8, -62); g.lineTo(w, 44); g.lineTo(-w + 10, 48); g.closePath(); g.fill(); g.fillStyle = '#0b0304'; g.fillText(me.name, 0, 20); g.restore(); }
        var long = me.pick === 'varantak'; line(long ? 'VARANTAK' : 'BAM BAM', 1225, F, 190, gold(1225, 150));
        line(T.en.wins('', me.how).trim().toUpperCase(), 1312, F, 72, '#fff'); line(T.km.wins(man(me.pick), me.how), 1396, K, 54, '#ffd682');
        var y = 1500; if (me.line) { var L = me.line === 'first' ? 'first1' : me.line; line('“' + T.en[L] + '”', y, 'italic 700 #px Archivo, sans-serif', 50, '#fff'); if (T.km[L] !== T.en[L]) line('“' + T.km[L] + '”', y + 68, K, 42, '#e9cfc4'); y += 150; } else y += 30;
        line(T.en.whos + '  ' + T.km.whos, y, '800 #px Archivo, Kantumruy, sans-serif', 50, '#fff'); line('zaccrush.com/vortex', y + 74, '800 #px Archivo, sans-serif', 56, '#ffd682');
        line('Road to Vortex, December 28, Phnom Penh', 90, '800 #px Archivo, sans-serif', 38, '#fff');
        c.toBlob(function (b) { if (!b || want !== posterFor) return; poster = b; var i = $('.pk-poster img'), was = i.src; i.src = URL.createObjectURL(b); i.alt = txt('wins', man(me.pick), me.how)[0]; if (was) URL.revokeObjectURL(was); box.classList.add('postered'); }, 'image/jpeg', .9);
      }).catch(function () {});
    }

    /* ---------- the wall ---------- */
    $('.pk-lines').addEventListener('click', function (e) { var b = e.target.closest('[data-line]'); if (!b) return; me.line = me.line === b.dataset.line ? '' : b.dataset.line; draw(); var again = $('[data-line="' + b.dataset.line + '"]'); if (again) again.focus(); });
    join.addEventListener('input', function () { bad(); });
    join.elements.name.addEventListener('change', function () { me.name = join.elements.name.value.trim(); paint(); });
    join.addEventListener('submit', function (e) {
      e.preventDefault(); if (busy) return; bad(); me.name = join.elements.name.value.trim(); me.place = join.elements.place.value.trim(); if (!me.name) { bad('name'); return; }
      if (document.activeElement) document.activeElement.blur();
      send({ how: me.how || '', wall: { name: me.name, place: me.place, line: me.line || '' }, website: join.elements.website.value }, 'joined', function () { only = ''; drawWall(); var c = wall.querySelector('.mine'); if (c) { c.classList.add('hit'); c.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); } });
    });
    function drawWall() {
      var all = (last && last.wall) || [], key = JSON.stringify([all, me.pub, me.pick, me.how, only, room, desk, last.open, last.result, last.counts]); if (key === drawn) return; drawn = key;
      var cnt = { bambam: 0, varantak: 0 }, res = last.result; all.forEach(function (w) { cnt[w.pick]++; });
      var list = all.filter(function (w) { return !only || w.pick === only; }).sort(function (x, y) { return (y.pub === me.pub) - (x.pub === me.pub); }), was = seen; seen = {}; all.forEach(function (w) { seen[w.pub] = 1; });
      // Every pick is a face in the crowd, with a name or without one.
      var c = last.counts, crowd = [], i, a = c.bambam.total, b = c.varantak.total, sum = a + b, show = Math.min(sum, 60); for (i = 0; i < show; i++) crowd.push(Math.floor((i + 1) * b / sum) > Math.floor(i * b / sum) ? 'b' : 'a');
      wall.className = 'pw' + (mode.length > 1 ? ' bi' : '');
      wall.innerHTML = (sum ? '<div class="pw-crowd" aria-hidden="true">' + crowd.map(function (x) { return '<i class="' + x + '" style="background-image:url(' + img + (x === 'a' ? 'cut-bam-bam' : 'cut-varantak') + '.webp)"></i>'; }).join('') + '</div><p class="pw-n">' + h('n', sum) + '</p>' : '') +
        (cnt.bambam && cnt.varantak ? '<div class="pw-tabs">' + [['', h('all'), all.length], ['bambam', A, cnt.bambam], ['varantak', B, cnt.varantak]].map(function (t) { return '<button type="button" data-only="' + t[0] + '" aria-pressed="' + (only === t[0]) + '"><span>' + t[1] + '</span><b>' + t[2] + '</b></button>'; }).join('') + '</div>' : '') +
        (list.length ? '<ul class="pw-list">' + list.slice(0, room).map(function (w) {
          var mine = w.pub === me.pub, L = w.line === 'first' ? 'first1' : w.line, hit = res && w.pick === res.winner;
          return '<li class="pw-card ' + (w.pick === 'varantak' ? 'b' : 'a') + (mine ? ' mine' : '') + (was && !was[w.pub] ? ' new' : '') + (res && !hit ? ' miss' : '') + '"><img src="' + img + (w.pick === 'varantak' ? 'cut-varantak' : 'cut-bam-bam') + '.webp" alt="" width="289" height="420" loading="lazy">' +
            '<div>' + theirs('pw-name', w.name) + (w.place || mine ? theirs('pw-from', w.place, mine ? '<b>' + h('you') + '</b>' : '') : '') + '<p class="pw-say">' + h('wins', man(w.pick), w.how) + '</p>' + (T.en[L] && w.line ? '<p class="pw-line">' + h(L) + '</p>' : '') +
            (hit ? '<span class="pw-hit">' + h('called') + '</span>' : '') +
            (mine ? '<button type="button" class="pw-same" data-off>' + h('off') + '</button>' : last.open && !(me.pick === w.pick && (me.how || '') === w.how) ? '<button type="button" class="pw-same" data-same="' + w.pick + ' ' + w.how + '">' + h('same') + '</button>' : '') +
            (desk ? '<button type="button" class="pw-same down" data-down="' + esc(w.pub) + '">' + h('down') + '</button>' : '') + '</div></li>'; }).join('') + '</ul>' + (list.length > room ? '<div class="pk-acts">' + btn('pk-go', 'type="button" data-more', 'more') + '</div>' : '')
        : last.open ? '<div class="pw-empty"><p>' + h('empty') + '</p><a class="pk-go main" href="#predict">' + h(me.pick ? 'join' : 'emptyBtn') + '</a></div>' : '');
    }
    wall.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || busy) return; var d = b.dataset;
      if ('only' in d) { only = d.only; drawWall(); var t = wall.querySelector('[data-only="' + only + '"]'); if (t) t.focus({ preventScroll: true }); }
      else if ('more' in d) { room += 30; drawWall(); }
      else if ('same' in d) { var s = d.same.split(' '); me.pick = s[0]; me.how = s[1] || ''; if (LINES[me.pick].indexOf(me.line) < 0) me.line = ''; draw(); send({ how: me.how }, 'counted'); say.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
      else if ('off' in d) ask({ id: me.id, wall: false }, function () { delete me.pub; keep(me); draw(); tell('gone'); });
      else if ('down' in d) ask({ down: d.down, key: desk });
    });
    function ask(body, then) { busy = true; fetch(API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) { busy = false; last = d; if (then) then(); else draw(); }).catch(function () { busy = false; tell('err'); }); }
    function look() { return fetch(API + '?wall=1').then(function (r) { return r.json(); }).then(function (d) { if (!d.counts || busy) return; last = d; if (me.pub && !d.wall.some(function (w) { return w.pub === me.pub; })) { delete me.pub; keep(me); } draw(); }).catch(function () {}); }
    // Zac's private link (#desk=…) puts "Take down" on every card on that phone.
    var m = location.hash.match(/^#desk=([\w-]{20,})$/); if (m) { try { localStorage.setItem(DESK, m[1]); } catch (e) {} desk = m[1]; history.replaceState(null, '', '#picks'); wall.scrollIntoView(); } else try { desk = localStorage.getItem(DESK) || ''; } catch (e) {}
    draw(); look();
    // New picks come in by themselves while somebody is looking at the wall.
    var near = false; if ('IntersectionObserver' in window) new IntersectionObserver(function (x) { near = x[0].isIntersecting; }, { rootMargin: '300px' }).observe(wall);
    setInterval(function () { if (near && !document.hidden && !busy && (!last || last.open || !last.result)) look(); }, 20000);
  });
})();
