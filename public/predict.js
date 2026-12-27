// "Who wins?" One tap counts. Everything after that is optional. Draws itself into every <div data-predict>.
//   data-lang="km" for Khmer, data-img for the folder with cut-bam-bam.webp and cut-varantak.webp, data-share for the link people share.
// Votes: /api/predict (src/worker.js). Names and pages never come back from the API.
(function () {
  var API = 'https://thejunglegrind.com/api/predict';
  if (/^(www\.)?thejunglegrind\.com$|^localhost$/.test(location.hostname)) API = '/api/predict';
  var T = {
    en: { tap: 'I pick him', mine: 'My pick', a: 'BAM BAM', b: 'Varantak Chanreach', how: 'How does it end?', ko: 'Knockout', sub: 'Submission', dec: 'Decision',
      who: 'Put your name on it', opt: 'Only if you want to. Only Zac sees this.', name: 'Name', fb: 'Facebook', ig: 'Instagram', save: 'Save my name', share: 'Share my pick', change: 'Tap the other fighter to change your mind.',
      n: function (n) { return n === 1 ? '1 prediction so far' : n.toLocaleString('en') + ' predictions so far'; }, first: 'You’re the first one.', saved: 'Saved. See you on fight night.', counted: 'Your pick is in.', copied: 'Copied. Paste it anywhere.',
      err: 'That didn’t go through. Tap again.', closed: 'Predictions are closed.', done: function (w) { return w + ' won. This is what you all said.'; },
      msg: function (w, h) { return 'I’ve got ' + w + (h ? ' by ' + h.toLowerCase() : '') + '. Who’s yours?'; } },
    km: { tap: 'ខ្ញុំជ្រើសរើសគាត់', mine: 'ជម្រើសរបស់ខ្ញុំ', a: 'BAM BAM', b: 'Varantak Chanreach', how: 'ឈ្នះដោយរបៀបណា?', ko: 'វាយសន្លប់', sub: 'ចាប់ចងឱ្យចុះចាញ់', dec: 'ឈ្នះពិន្ទុ',
      who: 'ដាក់ឈ្មោះរបស់អ្នក', opt: 'ដាក់ក៏បាន មិនដាក់ក៏បាន។ មានតែ Zac ទេដែលឃើញ។', name: 'ឈ្មោះ', fb: 'Facebook', ig: 'Instagram', save: 'រក្សាទុកឈ្មោះខ្ញុំ', share: 'ចែករំលែកជម្រើសខ្ញុំ', change: 'ចង់ប្តូរចិត្ត? ចុចលើអ្នកប្រយុទ្ធម្នាក់ទៀត។',
      n: function (n) { return 'មានអ្នកទាយ ' + n.toLocaleString('en') + ' នាក់ហើយ'; }, first: 'អ្នកជាមនុស្សទីមួយ!', saved: 'រក្សាទុករួចហើយ។ ជួបគ្នាយប់ប្រកួត!', counted: 'បានទទួលជម្រើសរបស់អ្នកហើយ។', copied: 'ចម្លងរួចហើយ។ អាចដាក់នៅកន្លែងណាក៏បាន។',
      err: 'មិនទាន់បានទេ។ សូមចុចម្តងទៀត។', closed: 'ការទាយបានបិទហើយ។', done: function (w) { return w + ' ឈ្នះ។ នេះជាអ្វីដែលអ្នកទាំងអស់គ្នាបានទាយ។'; },
      msg: function (w, h) { return 'ខ្ញុំទាយថា ' + w + ' ឈ្នះ' + (h ? ' (' + h + ')' : '') + '។ ចុះអ្នកវិញ?'; } }
  };
  var KEY = 'predict:road-to-vortex', mem = null;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { return mem; } }
  function keep(v) { mem = v; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  function id() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }

  document.querySelectorAll('[data-predict]').forEach(function (box) {
    var lang = box.dataset.lang === 'km' ? 'km' : 'en', t = T[lang], img = box.dataset.img || '/img/bam-bam/', me = load() || { id: id() }, busy = false, last = null;
    box.className += ' pk';
    box.innerHTML =
      '<div class="pk-two">' + [['a', 'bambam', 'cut-bam-bam', 289], ['b', 'varantak', 'cut-varantak', 246]].map(function (f) {
        return '<button type="button" class="pk-man ' + f[0] + '" data-pick="' + f[1] + '" aria-pressed="false"><span class="n">' + t[f[0]] + '</span><img src="' + img + f[2] + '.webp" alt="" width="' + f[3] + '" height="420"><span class="tap">' + t.tap + '</span></button>'; }).join('') + '</div>' +
      '<p class="pk-say" role="status"></p>' +
      '<div class="pk-more"><div>' +
        '<div class="pk-bar" role="img"><span class="a"></span><span class="b"></span></div><p class="pk-count"></p>' +
        '<div class="pk-ask"><h3>' + t.how + '</h3><div class="pk-how">' + ['ko', 'sub', 'dec'].map(function (h) { return '<button type="button" data-how="' + h + '" aria-pressed="false">' + t[h] + '</button>'; }).join('') + '</div>' +
        '<h3>' + t.who + '</h3><p class="pk-small" style="margin:-6px 0 12px">' + t.opt + '</p>' +
        '<form novalidate><label class="w">' + t.name + '<input name="name" maxlength="60" autocomplete="name" enterkeyhint="done"></label><label>' + t.fb + '<input name="facebook" maxlength="120" autocapitalize="none" spellcheck="false"></label><label>' + t.ig + '<input name="instagram" maxlength="120" autocapitalize="none" spellcheck="false" placeholder="@"></label>' +
        '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="pk-acts"><button class="pk-go main" type="submit">' + t.save + '</button><button class="pk-go" type="button" data-share>' + t.share + '</button></div></form>' +
        '<p class="pk-small" style="margin-top:14px">' + t.change + '</p></div>' +
      '</div></div>';
    var $ = function (s) { return box.querySelector(s); }, men = box.querySelectorAll('.pk-man'), hows = box.querySelectorAll('[data-how]'), say = $('.pk-say'), form = $('form');
    ['name', 'facebook', 'instagram'].forEach(function (k) { if (me[k]) form.elements[k].value = me[k]; });

    function draw() {
      men.forEach(function (m) { var on = me.pick === m.dataset.pick; m.setAttribute('aria-pressed', on); m.querySelector('.tap').textContent = on ? t.mine : t.tap; });
      hows.forEach(function (h) { h.setAttribute('aria-pressed', me.how === h.dataset.how); });
      if (!last) return;
      var a = last.counts.bambam.total, b = last.counts.varantak.total, n = a + b, pa = n ? Math.round(a / n * 100) : 50, shut = !last.open;
      box.classList.toggle('done', !!me.pick || shut);
      $('.pk-ask').hidden = shut; if (shut) men.forEach(function (m) { m.disabled = true; m.querySelector('.tap').textContent = me.pick === m.dataset.pick ? t.mine : t[m.classList.contains('a') ? 'a' : 'b']; });
      var A = $('.pk-bar .a'), B = $('.pk-bar .b'); A.style.flexGrow = pa; B.style.flexGrow = 100 - pa; A.textContent = pa + '%'; B.textContent = 100 - pa + '%'; A.classList.toggle('zero', n > 0 && !a); B.classList.toggle('zero', n > 0 && !b);
      $('.pk-bar').setAttribute('aria-label', t.a + ' ' + pa + '%, ' + t.b + ' ' + (100 - pa) + '%');
      $('.pk-count').textContent = n === 1 && me.pick ? t.first : t.n(n);
      if (shut) say.textContent = last.result ? t.done(last.result.winner === 'bambam' ? t.a : t.b) : t.closed;
    }
    function send(extra, ok) {
      if (busy) return; busy = true;
      var body = Object.assign({ id: me.id, pick: me.pick, lang: lang }, extra);
      // text/plain keeps it one request from the other site (no preflight); the API reads JSON either way.
      fetch(API, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (d) {
        busy = false; if (d.counts) last = d; if (d.error && d.error !== 'closed') throw 0; keep(me); draw(); if (!d.error) say.textContent = ok;
      }).catch(function () { busy = false; say.textContent = t.err; });
    }
    men.forEach(function (m) { m.addEventListener('click', function () {
      if (busy) return; var again = me.pick === m.dataset.pick; if (!again) { me.pick = m.dataset.pick; me.how = ''; }
      box.classList.add('done'); draw(); send({}, t.counted);
    }); });
    hows.forEach(function (h) { h.addEventListener('click', function () { if (busy) return; me.how = h.dataset.how; draw(); send({ how: me.how }, t.counted); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var x = {}; ['name', 'facebook', 'instagram'].forEach(function (k) { me[k] = x[k] = form.elements[k].value.trim(); }); x.website = form.elements.website.value;
      if (me.how) x.how = me.how; if (document.activeElement) document.activeElement.blur(); send(x, t.saved); say.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    $('[data-share]').addEventListener('click', function () {
      var url = box.dataset.share || location.origin + location.pathname + '#predict', msg = t.msg(me.pick === 'varantak' ? t.b : t.a, me.how ? t[me.how] : '');
      if (navigator.share) navigator.share({ text: msg, url: url }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(msg + ' ' + url).then(function () { say.textContent = t.copied; say.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    });
    draw();
    fetch(API).then(function (r) { return r.json(); }).then(function (d) { if (d.counts) { last = d; draw(); } }).catch(function () {});
  });
})();
