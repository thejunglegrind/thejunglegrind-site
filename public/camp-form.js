// "Design your camp" on /competition-camp. Five short steps, and a plan that is written from the answers.
// Nothing is saved or sent from here: the last step opens WhatsApp or Telegram with the visitor's own message.
// The price never depends on where somebody is from or how many followers they have.
(function () {
  var root = document.getElementById('cf'), form = document.getElementById('cf-form');
  if (!root || !form) return;
  var PHONE = '15406180904', FIRST = '2027-01-15';
  var CAMPS = {
    3: { name: 'Three-Day Start', price: 99, last: '2027-01-28', get: 'Every group session, one private session with Zac, and one round filmed and reviewed.' },
    7: { name: 'Competition Week', price: 199, last: '2027-01-24', get: 'Every group session, one private session with Zac, and a sunrise swim.' },
    14: { name: 'Competition Camp', price: 269, last: '2027-01-17', get: 'Every group session and two private sessions with Zac.' }
  };
  var ADVENTURE = 49; // US dollars a day each, the "from" price. It is also written on the third card in competition-camp.html.
  var MATCHES = ['2027-01-20', '2027-01-27'], JUNGLE = ['2027-01-18', '2027-01-25'];
  var GOAL = {
    first: { say: 'my first tournament', days: 7, plan: 'You\'ll learn the rules, the clock and the nerves here first, so your first match doesn\'t feel like your first.' },
    next: { say: 'my next tournament', days: 14, plan: 'You\'ll build a game plan around what you already do well, then test it in live rounds.' },
    fight: { say: 'getting ready for an MMA fight', days: 14, plan: 'Tell Zac your date, weight and record, and he\'ll plan your rounds around them.' },
    learn: { say: 'learning to grapple', days: 7, plan: 'You\'ll start with the basics and go at your own speed.' },
    name: { say: 'building my name as a fighter', days: 14, plan: 'You\'ll train and get filmed. Ask Zac about Document Your Journey ($1,000, by application): your story on our channels, a fight and a podcast episode.' }
  };
  var STYLE = {
    none: 'Stance, one takedown and one escape come first. Everything else builds on those.',
    wrestling: 'You already wrestle, so you\'ll spend your time on what comes after the takedown: passing, holding and finishing.',
    bjj: 'You know the ground, so you\'ll work on getting it there: shots, sprawls and staying on top.',
    striking: 'You\'ll learn to stop the takedown, and to get back up when one lands.',
    mma: 'You\'ll put it together: takedowns, control on top, and getting back to your feet.'
  };
  var RIDE = {
    self: 'You\'ll ride. Zac will help you rent a bike. The roads are red dirt, so wear a helmet and check your insurance covers riding.',
    back: 'You\'ll ride on the back, with a helmet on.', driver: 'You\'ll have a local driver.',
    none: 'No motorbikes. Zac will plan it by car, on foot and on the water.'
  };
  var COMFORT = { simple: 'Simple and cheap', nice: 'Comfortable', lux: 'The best places in Banlung' }, SPACE = { own: 'Your own space', share: 'You\'re happy to share', either: 'Your own space or shared' };
  // Visa facts read December 28, 2026. ASK = sources disagree or say an embassy has to issue it.
  var FREE = ['BN', 'ID', 'LA', 'MM', 'MY', 'PH', 'SG', 'TH', 'VN'], ASK = ['AF', 'BD', 'DZ', 'IQ', 'IR', 'LK', 'NG', 'PK', 'SA', 'SD', 'XK'];
  var WAY = {
    US: 'You land in Phnom Penh, then take the bus north. <a href="/from-the-us">Our guide from the US</a> has the flights and the costs.',
    IN: 'Air Cambodia flies straight from Delhi to Phnom Penh, about three times a week. Then it\'s the bus north.',
    VN: 'You\'re next door. Fly to Phnom Penh or come overland, but ask Zac which border is open first.',
    LA: 'You\'re next door. Ask Zac which border is open before you set off.',
    TH: 'Ask Zac about the way in before you book anything, because the land border may be closed.'
  };
  var EVENT = {
    PH: 'The ASEAN International Open in Manila, February 27 and 28.', TH: 'Grappling Industries Bangkok, March 13.',
    SG: 'The ADCC Singapore Open, March 21.', MY: 'The ADCC Singapore Open, March 21.', ID: 'The ADCC Singapore Open, March 21.',
    VN: 'Da Lat Superfights on February 20, or Street Jiu Jitsu Saigon on February 27.'
  };
  var CODES = 'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI KH CM CA CV CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PS PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VA VE VN XK YE ZM ZW'.split(' ');

  var names = {}, sel = form.elements.country, dn = null;
  try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* old browser: a text box instead */ }
  if (dn) {
    CODES.map(function (c) { names[c] = dn.of(c); return c; })
      .sort(function (a, b) { return names[a].localeCompare(names[b], 'en'); })
      .forEach(function (c) { sel.add(new Option(names[c], c)); });
  } else {
    var box = document.createElement('input'); box.type = 'text'; box.name = 'country'; box.id = sel.id; sel.replaceWith(box);
  }

  var steps = [].slice.call(form.querySelectorAll('[data-step]')), at = 0;
  var plan = document.getElementById('cf-plan'), list = plan.querySelector('dl'), err = form.querySelector('.cf-err');
  var next = document.getElementById('cf-next'), back = document.getElementById('cf-back');
  function $(id) { return document.getElementById(id); }
  function v(n) { var e = form.elements[n]; return e ? String(e.value || '').trim() : ''; }
  function label(n) { var i = form.querySelector('input[name="' + n + '"]:checked'); return i ? i.nextElementSibling.textContent.trim() : ''; }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function day(iso) { return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }); }
  function plus(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function ticks(n) { return [].map.call(form.querySelectorAll('input[name=' + n + ']:checked'), function (i) { return i.nextElementSibling.textContent.trim().toLowerCase(); }); }
  function and(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  function read() {
    var g = GOAL[v('goal')], d = v('days'), later = v('when') === 'later';
    var trip = v('trip'), only = trip === 'adventure';
    if (only) g = null;
    var a = { trip: trip, only: only, name: v('name').split(/\s+/)[0] || '', full: v('name'), cc: v('country'), goal: g, later: later };
    a.country = names[a.cc] || a.cc; if (/^(AE|BS|CF|CG|CD|DO|GB|GM|KM|MH|MV|NL|PH|SB|SC|US)$/.test(a.cc)) a.country = 'the ' + a.country; a.home = a.cc === 'KH';
    a.days = d === 'long' ? 0 : Number(d) || (only ? 0 : g ? (trip === 'both' ? Math.max(7, g.days) : g.days) : 0); a.long = d === 'long'; a.picked = d && d !== 'unsure';
    a.start = !later && v('start') || '';
    a.count = v('who') === 'group' ? Math.max(3, Number(v('count')) || 3) : v('who') === 'two' ? 2 : 1;
    a.reach = v('reach'); a.big = a.reach === 'mid' || a.reach === 'big';
    return a;
  }
  // A start date that doesn't fit the camp they picked.
  function clash(a) {
    if (!a.start || a.only || a.long || !a.days) return '';
    var c = CAMPS[a.days];
    return a.start < FIRST || a.start > c.last ? 'The ' + a.days + '-day camp can start from ' + day(FIRST) + ' to ' + day(c.last) + '. Pick another day, or choose "Another time".' : '';
  }

  function draw() {
    var a = read(), out = [], n = a.name;
    function add(t, html) { if (html) out.push('<dt>' + t + '</dt><dd>' + html + '</dd>'); }
    $('cf-title').textContent = (n ? n + '\'s ' : 'Your ') + (a.only ? 'trip' : 'camp');
    form.querySelectorAll('[data-hi]').forEach(function (e) { e.textContent = n ? e.dataset.hi.replace('{n}', n) : e.dataset.no; });
    $('cf-start').hidden = a.later || v('when') !== 'jan'; $('cf-later').hidden = !a.later;
    $('cf-count').hidden = v('who') !== 'group'; $('cf-handle').hidden = !a.reach || a.reach === 'none';
    form.querySelectorAll('[data-for]').forEach(function (e) { e.hidden = e.dataset.for.split(' ').indexOf(a.trip) < 0; });
    form.querySelectorAll('input[name=days]').forEach(function (i) { var t = i.nextElementSibling; t.dataset.full = t.dataset.full || t.textContent; t.textContent = a.only ? t.dataset.full.split(',')[0] : t.dataset.full; });
    var see = ticks('see'), extra = a.trip === 'both' || a.only;
    if (a.goal) add('What you\'re here for', a.goal.plan);
    if (v('win')) add('Your own goal', '"' + esc(v('win')) + '"');
    if (v('style') && !a.only) add('On the mats', STYLE[v('style')]);
    var c = CAMPS[a.days], fits = a.start && !clash(a), end = fits ? plus(a.start, a.days - 1) : '';
    if (a.only) {
      add('Your adventure', '<span class="cf-price">From $' + ADVENTURE + ' a day' + (a.count > 1 ? ' each' : '') + '</span> No training. ' + (a.days ? a.days + ' days' + (a.start ? ', from ' + day(a.start) : '') + '. ' : '') + 'Zac plans the days around you and sends the exact price before you pay anything.');
      if (a.start) add('Days you can share', 'The camp goes out on January 18 and 25, and you can join. Zac will tell you what else he can run that week.');
    } else if (a.home) add('Your price', '<span class="cf-price">Free</span> Cambodian athletes train free at Jungle Grind MMA. Message Zac and come.');
    else if (a.later || a.long) add('Your price', 'Zac will put a plan and a price together for you. You see it before you pay anything.');
    else if (c && (a.goal || a.picked)) {
      add(a.picked ? 'Your camp' : 'The camp that fits', '<span class="cf-price">$' + c.price + (a.count > 1 ? ' each' : '') + '</span> ' + c.name + ', ' + a.days + ' days' +
        (fits ? ', ' + day(a.start) + ' to ' + day(end) : '') + '. ' + c.get + (a.count > 1 ? ' That\'s $' + c.price * a.count + ' if ' + (a.count === 2 ? 'you both' : 'all ' + a.count + ' of you') + ' train.' : ''));
      if (a.days > 3) {
        var inside = function (x) { return x >= a.start && x <= end; };
        var m = fits ? MATCHES.filter(inside) : [], j = fits ? JUNGLE.filter(inside) : [], two = a.days === 14;
        add(two ? 'Your practice matches' : 'Your practice match', (m.length ? and((two ? m : m.slice(0, 1)).map(day)) + '. ' : '') + 'A referee, a clock and a camera. Then you go through the film with Zac.');
        add(two ? 'Your jungle days' : 'Your jungle day', (j.length ? and((two ? j : j.slice(0, 1)).map(day)) + '. ' : '') + 'Waterfalls and lakes, with a driver if you don\'t ride.');
      }
    }
    if (extra && see.length) add('What you\'ll see', esc(cap(and(see))) + '.' + (a.only ? '' : ' Your camp\'s jungle days come first. Zac prices anything extra.'));
    if (extra && v('ride')) add('Getting around', RIDE[v('ride')]);
    if (a.cc && !a.home) {
      var visa = FREE.indexOf(a.cc) > -1 ? 'You can usually visit Cambodia without a visa for a short stay.' :
        ASK.indexOf(a.cc) > -1 ? 'Ask a Cambodian embassy about your visa before you book a flight.' :
        dn ? 'Most visitors get the $30 tourist visa on arrival or online.' : '';
      add('Getting here from ' + esc(a.country), (WAY[a.cc] || 'You land in Phnom Penh, then take the bus north to Banlung.') + ' ' + visa + ' Rules change, so check <a href="/plan-your-trip">Plan your trip</a> before you book.');
    }
    var food = ticks('food');
    var stay = { us: 'You\'d like to stay with us. Zac will tell you what\'s free on your dates.', town: 'You\'d like a place in town. Zac will point you to a good one.', booked: 'You\'ve got your own place.', unsure: 'Zac will help you pick. Places start from about $10 a night.' }[v('stay')] || '';
    if (!a.home) add('Your room', stay);
    if (v('comfort') || v('space')) add('Your style', [COMFORT[v('comfort')], SPACE[v('space')]].filter(Boolean).join('. ') + '.');
    if (food.length || v('allergy')) add('Your food', 'Zac will know before you arrive: ' + esc(and(food.concat(v('allergy') ? [v('allergy')] : []))) + '.');
    if (a.big) add('Your followers', 'Bring them along. Zac will talk with you about what to film together' + (a.cc && !a.home && !/^(AU|CA|GB|IE|NZ|US)$/.test(a.cc) ? ', and one clip in your own language for the people back home' : '') + '.');
    if ((v('goal') === 'first' || v('goal') === 'next')) add('Then go and compete', (EVENT[a.cc] || 'Da Lat Superfights in Vietnam, February 20. Any belt, or no belt.') + ' Zac helps you choose and enter.');
    list.innerHTML = out.join('') || '<dd>Answer the first question and it starts to fill in.</dd>';
    var msg = encodeURIComponent(words(a, food));
    $('cf-wa').href = 'https://wa.me/' + PHONE + '?text=' + msg;
  }

  function words(a, food) {
    var L = [];
    function add(k, x) { if (x) L.push(k + ': ' + x); }
    L.push('Hi Zac, I\'m ' + (a.full || '') + (a.country ? ' from ' + a.country : '') + '. I want to design my ' + (a.only ? 'trip' : 'camp') + '.');
    add('Trip', label('trip')); add('Here for', a.goal && a.goal.say); add('It\'s worth it if', v('win'));
    if (!a.only) { add('Experience', label('level')); add('Background', label('style')); }
    if (a.trip === 'both' || a.only) { add('I want to see', and(ticks('see'))); add('Motorbike', label('ride')); }
    add('Injuries', v('injury'));
    var c = CAMPS[a.days];
    add(a.only ? 'Length' : 'Camp', a.only ? label('days') : a.long ? 'Longer than two weeks' : a.picked && c ? c.name + ', ' + a.days + ' days' : c ? 'Not sure. The page suggested ' + a.days + ' days' : '');
    add('Start', a.later ? 'Another time' + (v('later') ? ', ' + v('later') : '') : a.start ? day(a.start) : v('when') ? 'January, day not picked yet' : '');
    add('How many of us', v('who') ? String(a.count) + (form.elements.plus.checked && !a.only ? ', and somebody who doesn\'t train' : '') : '');
    add('Room', label('stay')); add('Comfort', label('comfort')); add('Space', label('space')); add('Budget a night', v('budget')); add('Food', and(food.concat(v('allergy') ? [v('allergy')] : [])));
    add('Followers', a.reach && a.reach !== 'none' ? label('reach') + (v('handle') ? ', ' + v('handle') : '') : '');
    return L.join('\n');
  }

  function wrong() {
    if (at === 0) return !v('name') ? ['name', 'What should Zac call you?'] : !v('country') ? ['country', 'Pick your country.'] : null;
    if (at === 1) return !v('trip') ? ['trip', 'Pick your kind of trip.'] : v('trip') !== 'adventure' && !v('goal') ? ['goal', 'Pick the one that\'s closest.'] : null;
    if (at === 2) return v('trip') === 'adventure' ? null : !v('level') ? ['level', 'Pick your experience.'] : !v('style') ? ['style', 'Pick your background.'] : null;
    if (at === 3) {
      if (!v('when')) return ['when', 'Pick when you want to come.'];
      if (!v('days')) return ['days', 'Pick how long, or "Not sure".'];
      if (!v('who')) return ['who', 'Pick who\'s coming.'];
      var c = clash(read()); return c ? ['start', c] : null;
    }
    return null;
  }
  function show(i, move) {
    at = i;
    var done = i >= steps.length;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    err.hidden = true;
    $('cf-send').hidden = !done; next.hidden = done; back.hidden = i === 0;
    next.textContent = i === steps.length - 1 ? 'See my camp' : 'Next';
    back.textContent = done ? 'Change something' : 'Back';
    plan.classList.toggle('is-done', done);
    var n = Math.min(i, steps.length);
    form.querySelector('.cf-bar i').style.width = n / steps.length * 100 + '%';
    draw();
    if (move) {
      var h = done ? $('cf-ready') : steps[i].querySelector('h3');
      h.focus({ preventScroll: true });
      root.scrollIntoView({ block: 'start' });
    }
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (at >= steps.length) return;
    var w = wrong();
    if (w) {
      err.textContent = w[1]; err.hidden = false;
      var f = form.elements[w[0]]; (f.focus ? f : f[0]).focus(); return;
    }
    show(at + 1, true);
  });
  back.addEventListener('click', function () { show(at - 1, true); });
  form.addEventListener('input', draw); form.addEventListener('change', draw);

  function copy() { return navigator.clipboard ? navigator.clipboard.writeText(words(read(), ticks('food'))) : Promise.reject(); }
  function told(ok, yes) {
    var p = $('cf-told'); p.hidden = false; p.textContent = ok ? yes : 'Your browser didn\'t let us copy it. Copy it from here:';
    var t = $('cf-text'); t.hidden = ok; t.value = words(read(), ticks('food'));
  }
  $('cf-tg').addEventListener('click', function () { copy().then(function () { told(true, 'Your message is copied. Paste it to Zac in Telegram.'); }, function () { told(false); }); });
  $('cf-copy').addEventListener('click', function () { copy().then(function () { told(true, 'Copied. Paste it anywhere you talk to Zac.'); }, function () { told(false); }); });

  // The three package buttons open the form with that camp picked.
  document.querySelectorAll('[data-trip]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); form.elements.trip.value = b.dataset.trip; show(at >= steps.length ? 0 : at, true); });
  });
  document.querySelectorAll('[data-camp]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      form.elements.days.value = b.dataset.camp; form.elements.when.value = 'jan';
      show(at >= steps.length ? 0 : at, true);
    });
  });
  document.getElementById('cf-plain').hidden = true; root.hidden = false;
  show(0, false);
})();
