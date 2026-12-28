// The team calendar (/team). The key from the team link (#key=...) stays on this device and goes to /api/team in a header.
// Everything people type is written with textContent, never as HTML.
(function () {
  'use strict';
  var KINDS = { comp: 'Competitions', camp: 'Camps and trips', task: 'Deadlines', merch: 'Merch', away: 'Travel and holidays' };
  var ONE = { comp: 'Competition', camp: 'Camp or trip', task: 'Deadline', merch: 'Merch', away: 'Travel or holiday' };
  var STATUS = { fixed: 'Fixed', plan: 'Our plan, can still move', tbc: 'Exact date to come' };
  var WHO = { zac: 'Zac', brett: 'Brett', staff: 'Staff' };
  var LISTS = { train: 'Training', camp: 'Camp packages, January 15 to 30', room: 'Rooms', extra: 'Extras' };
  var WRONG = {
    name: 'Say what it is.', price: 'Give it a price.', grp: 'Pick a list.',
    title: 'Give it a name.', first: 'Pick the first day.', last: 'The last day has to be on or after the first day, and within a year.',
    time: 'That time doesn’t look right.', link: 'A link has to start with https://', kind: 'Pick a kind.', status: 'Say how sure it is.'
  };
  var $ = function (id) { return document.getElementById(id); };
  var keep = {
    get: function (k) { try { return localStorage.getItem('tc-' + k) || ''; } catch (e) { return ''; } },
    set: function (k, v) { try { v ? localStorage.setItem('tc-' + k, v) : localStorage.removeItem('tc-' + k); } catch (e) { /* private mode */ } }
  };
  var state = { dates: [], gone: [], off: {}, who: '', prices: [], view: ['list', 'prices'].indexOf(keep.get('view')) > -1 ? keep.get('view') : 'month', month: '', day: '' };
  var key = keep.get('key'), editing = null, pricing = null, toastTimer, seen = '';

  // Days are plain "2027-01-15" text; sums are done in UTC so no time zone can move them.
  var ms = function (d) { return Date.parse(d + 'T00:00:00Z'); };
  var plus = function (d, n) { return new Date(ms(d) + n * 864e5).toISOString().slice(0, 10); };
  var gap = function (a, b) { return Math.round((ms(b) - ms(a)) / 864e5); };
  var today = function () { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); };
  var words = function (d, o) { o.timeZone = 'UTC'; return new Intl.DateTimeFormat('en-US', o).format(ms(d)); };
  var short = function (d) { return words(d, { month: 'short', day: 'numeric' }); };
  var span = function (e) {
    if (e.first === e.last) return words(e.first, { weekday: 'short', month: 'short', day: 'numeric' });
    return short(e.first) + ' to ' + (e.first.slice(0, 7) === e.last.slice(0, 7) ? +e.last.slice(8) : short(e.last));
  };
  var clock = function (t) { var h = +t.slice(0, 2); return (h % 12 || 12) + ':' + t.slice(3) + (h > 11 ? ' pm' : ' am'); };
  var when = function (e) {
    var n = gap(today(), e.first);
    if (n > 1) return 'In ' + n + ' days';
    if (n === 1) return 'Tomorrow';
    return n === 0 ? 'Today' : 'On now';
  };

  function el(tag, props, kids) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'class') n.className = props[k];
      else if (k === 'on') n.addEventListener('click', props[k]);
      else if (k in n) n[k] = props[k];
      else n.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  function toast(text, undo) {
    var t = $('toast'), b = t.querySelector('button');
    t.querySelector('span').textContent = text;
    b.hidden = !undo; b.onclick = function () { t.hidden = true; undo(); };
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, undo ? 9000 : 4500);
  }

  // ---- talking to the server
  function ask(body) {
    body.by = keep.get('me');
    return fetch('/api/team', {
      method: 'POST', cache: 'no-store',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (d) {
        if (r.status === 403) { lock('That link doesn’t open the calendar. Ask Zac for the newest one.'); throw new Error('locked'); }
        if (d.dates) {
          state.dates = d.dates; state.gone = d.gone; state.prices = d.prices;
          var now = JSON.stringify([d.dates, d.prices]) + today();
          if (now !== seen) { seen = now; draw(); }
        }
        return d;
      });
    });
  }
  function change(body, done, undo) {
    return ask(body).then(function (d) {
      if (d.error) toast(d.error === 'gone' ? 'Somebody already removed that.' : 'That didn’t save. Try again.');
      else toast(done, undo);
    }).catch(offline);
  }
  function offline(e) { if (e.message !== 'locked') toast('No connection, so nothing was saved. Try again.'); }

  function lock(why) {
    key = ''; keep.set('key', ''); state.dates = []; state.gone = []; state.prices = []; seen = '';
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    $('cal').hidden = $('add').hidden = true;
    ['next', 'weeks', 'day', 'list', 'prices'].forEach(function (id) { $(id).replaceChildren(); });
    $('lock').hidden = false;
    if (why) $('lock-why').textContent = why;
  }
  function open() {
    $('lock').hidden = true;
    return ask({ act: 'list' }).then(function () {
      keep.set('key', key);
      $('cal').hidden = $('add').hidden = false;
      whoami();
      if (!keep.get('me')) $('name').showModal();
    }).catch(function (e) {
      if (e.message === 'locked') return;
      $('lock').hidden = false;
      $('lock-why').textContent = 'The calendar didn’t load. Check your connection and try again.';
      $('lock-key').value = key;
    });
  }
  // Takes the whole link or only the key.
  function keyFrom(text) { var m = /key=([\w-]+)/.exec(text); return m ? m[1] : text.trim(); }
  function whoami() { $('me').textContent = 'You’re ' + (keep.get('me') || 'not named yet') + '. Change'; }

  // ---- drawing
  var shown = function (e) {
    return !state.off[e.kind] && (!state.who || !e.who || e.who.split(',').indexOf(state.who) > -1);
  };
  var isPast = function (e) { return e.last < today(); };
  function draw() {
    if (!state.month) { state.month = today().slice(0, 7); state.day = today(); }
    drawNext(); drawKinds(); drawMonth(); drawDay(); drawList(); drawBin(); drawPrices();
    $('month-view').hidden = state.view !== 'month';
    $('list-view').hidden = state.view !== 'list';
    $('prices-view').hidden = state.view !== 'prices';
    $('kinds').hidden = document.querySelector('.tc-who').hidden = document.querySelector('.tc-key').hidden = state.view === 'prices';
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === state.view)); });
  }
  function drawNext() {
    var list = state.dates.filter(function (e) { return shown(e) && !isPast(e) && !e.done; });
    // Something with no exact date yet can't be counted down to.
    list = list.filter(function (e) { return e.status !== 'tbc'; }).slice(0, 4);
    $('next').replaceChildren.apply($('next'), list.length ? list.map(function (e) {
      return el('li', { class: 'tc-' + e.kind }, [el('button', { type: 'button', on: function () { look(e.id); } }, [
        el('b', { textContent: when(e) }), el('strong', { textContent: e.title }), el('span', { textContent: span(e) + (e.time ? ', ' + clock(e.time) : '') })
      ])]);
    }) : [el('li', { textContent: 'Nothing coming up with these filters.' })]);
  }
  function drawKinds() {
    var had = document.activeElement && document.activeElement.dataset.kind;
    $('kinds').replaceChildren.apply($('kinds'), Object.keys(KINDS).map(function (k) {
      return el('button', { type: 'button', class: 'tc-' + k, 'data-kind': k, 'aria-pressed': String(!state.off[k]), textContent: KINDS[k], on: function () { state.off[k] = !state.off[k]; draw(); } });
    }));
    if (had) $('kinds').querySelector('[data-kind="' + had + '"]').focus();
  }
  function drawMonth() {
    var first = state.month + '-01', now = today();
    $('month-name').textContent = words(first, { month: 'long', year: 'numeric' });
    var monday = plus(first, -((new Date(ms(first)).getUTCDay() + 6) % 7)), weeks = [];
    var list = state.dates.filter(shown).sort(function (a, b) { return a.first < b.first ? -1 : a.first > b.first ? 1 : gap(b.first, b.last) - gap(a.first, a.last); });
    for (; monday.slice(0, 7) <= state.month; monday = plus(monday, 7)) {
      var sunday = plus(monday, 6), lanes = [], lines = [];
      list.forEach(function (e) {
        if (e.first > sunday || e.last < monday) return;
        var a = Math.max(0, gap(monday, e.first)), b = Math.min(6, gap(monday, e.last)), n = 0;
        while (lanes[n] !== undefined && lanes[n] >= a) n++;
        lanes[n] = b;
        var line = el('button', {
          type: 'button', title: e.title, textContent: e.title,
          class: 'tc-line tc-' + e.kind + ' is-' + e.status + (e.done ? ' is-done' : '') + (e.first < monday ? ' from-before' : '') + (e.last > sunday ? ' goes-on' : ''),
          on: function () { look(e.id); }
        });
        line.style.gridColumn = (a + 1) + ' / span ' + (b - a + 1);
        line.style.gridRow = n + 2;
        lines.push(line);
      });
      var week = el('div', { class: 'tc-week' });
      week.style.gridTemplateRows = '30px repeat(' + lanes.length + ', auto) 1fr';
      for (var i = 0; i < 7; i++) week.append(dayButton(plus(monday, i), i, now, list));
      lines.forEach(function (l) { week.append(l); });
      weeks.push(week);
    }
    $('weeks').replaceChildren.apply($('weeks'), weeks);
  }
  function dayButton(d, i, now, list) {
    var n = list.filter(function (e) { return e.first <= d && e.last >= d; }).length;
    var b = el('button', {
      type: 'button', class: 'tc-date' + (d.slice(0, 7) !== state.month ? ' is-out' : '') + (d === now ? ' is-today' : ''), 'data-day': d,
      'aria-pressed': String(d === state.day), 'aria-label': words(d, { weekday: 'long', month: 'long', day: 'numeric' }) + ', ' + (n === 1 ? '1 date' : n + ' dates'),
      on: function () {
        state.day = d; drawMonth(); drawDay();
        $('weeks').querySelector('[data-day="' + d + '"]').focus({ preventScroll: true });
      }
    }, [el('span', { textContent: +d.slice(8) })]);
    b.style.gridColumn = i + 1;
    return b;
  }
  function row(e) {
    var bits = [e.time && clock(e.time), e.place, e.who && e.who.split(',').map(function (w) { return WHO[w]; }).join(', '), e.status !== 'fixed' && STATUS[e.status]].filter(Boolean);
    var tick = (e.kind === 'task' || e.kind === 'merch') && el('label', { class: 'tc-check' }, [
      el('input', { type: 'checkbox', checked: !!e.done, 'aria-label': 'Done: ' + e.title, onchange: function () { setDone(e, this.checked); } }), 'Done'
    ]);
    return el('li', { class: 'tc-row tc-' + e.kind + (e.done ? ' is-done' : '') }, [
      el('b', { textContent: span(e) }),
      el('button', { type: 'button', on: function () { look(e.id); } }, [el('strong', { textContent: e.title }), bits.length && el('small', { textContent: bits.join('. ') })]),
      tick
    ]);
  }
  function drawDay() {
    var list = state.dates.filter(function (e) { return shown(e) && e.first <= state.day && e.last >= state.day; });
    $('day').replaceChildren(
      el('h3', { textContent: words(state.day, { weekday: 'long', month: 'long', day: 'numeric' }) }),
      list.length ? el('ul', { class: 'tc-rows' }, list.map(row)) : el('p', { textContent: 'Nothing on this day.' }),
      el('button', { type: 'button', class: 'tc-btn', textContent: 'Add a date here', on: function () { edit(null, state.day); } })
    );
  }
  function drawList() {
    var all = $('past').checked, months = {};
    state.dates.filter(function (e) { return shown(e) && (all || !(isPast(e) || e.done)); }).forEach(function (e) {
      // Already running: list it under this month, not the one it began in.
      var m = !all && e.first < today() ? today().slice(0, 7) : e.first.slice(0, 7);
      (months[m] = months[m] || []).push(e);
    });
    var out = [];
    Object.keys(months).sort().forEach(function (m) {
      out.push(el('h3', { textContent: words(m + '-01', { month: 'long', year: 'numeric' }) }), el('ul', { class: 'tc-rows' }, months[m].map(row)));
    });
    $('list').replaceChildren.apply($('list'), out.length ? out : [el('p', { textContent: 'Nothing to show with these filters.' })]);
  }
  function drawBin() {
    $('bin').hidden = !state.gone.length;
    var ul = $('bin').querySelector('ul');
    ul.replaceChildren.apply(ul, state.gone.map(function (e) {
      return el('li', {}, [el('span', { textContent: e.title + ', ' + span(e) }), el('button', { type: 'button', class: 'tc-btn', textContent: 'Put back', on: function () { putBack(e); } })]);
    }));
  }

  function drawPrices() {
    var out = [];
    Object.keys(LISTS).forEach(function (g) {
      var list = state.prices.filter(function (p) { return p.grp === g; });
      if (!list.length) return;
      out.push(el('h3', { textContent: LISTS[g] }), el('div', {}, list.map(function (p) {
        return el('button', { type: 'button', class: 'tc-price', on: function () { editPrice(p); } }, [
          el('strong', { textContent: p.name }), el('b', { textContent: p.price }),
          p.note ? el('small', { textContent: p.note }) : el('small'), !p.sure && el('i', { textContent: 'Not agreed yet' })
        ]);
      })));
    });
    $('prices').replaceChildren.apply($('prices'), out.length ? out : [el('p', { textContent: 'No prices yet.' })]);
  }
  function editPrice(p) {
    var f = $('price').querySelector('form');
    pricing = p; f.reset();
    $('price-title').textContent = p ? 'Change this price' : 'Add a price';
    ['name', 'price', 'note'].forEach(function (k) { f.elements[k].value = p ? p[k] : ''; });
    f.elements.grp.value = p ? p.grp : 'room'; f.elements.sure.checked = !!(p && p.sure);
    f.querySelector('.tc-wrong').hidden = true; f.querySelector('[data-remove]').hidden = !p;
    $('price').showModal();
  }
  function savePrice(ev) {
    ev.preventDefault();
    var f = ev.target, wrong = f.querySelector('.tc-wrong'), go = f.querySelector('[type=submit]'), x = f.elements;
    var say = function (text) { wrong.textContent = text; wrong.hidden = false; };
    if (go.disabled) return;
    go.disabled = true;
    ask({ act: 'price', id: pricing ? pricing.id : '', rev: pricing ? pricing.rev : 0, price: { grp: x.grp.value, name: x.name.value, price: x.price.value, sure: x.sure.checked, note: x.note.value } }).then(function (d) {
      if (d.box) { say(WRONG[d.box]); x[d.box].focus(); return; }
      if (d.error === 'changed') {
        pricing = state.prices.filter(function (p) { return p.id === pricing.id; })[0] || pricing;
        say((pricing.by || 'Somebody') + ' changed this price while you had it open. Save again to use yours, or cancel to keep theirs.');
        return;
      }
      if (d.error) { say(d.error === 'gone' ? 'Somebody removed this price.' : 'That didn’t save. Try again.'); return; }
      $('price').close(); toast('Saved.');
    }).catch(function (e) { if (e.message !== 'locked') say('No connection, so it isn’t saved yet. Try again.'); })
      .then(function () { go.disabled = false; });
  }

  // ---- one date
  function find(id) { return state.dates.filter(function (e) { return e.id === id; })[0]; }
  function setDone(e, on) { change({ act: 'done', id: e.id, on: on }, on ? 'Done: ' + e.title : 'Not done yet: ' + e.title); }
  function putBack(e) { change({ act: 'gone', id: e.id, on: false }, 'It’s back.'); }
  function look(id) {
    var e = find(id), d = $('look');
    if (!e) return;
    var safe = /^https?:\/\//i.test(e.link);
    d.className = 'tc-dialog tc-' + e.kind;
    d.replaceChildren(
      el('h2', { id: 'look-title', textContent: e.title }),
      el('div', { class: 'tc-facts' }, [
        el('b', { textContent: span(e) + (e.time ? ', ' + clock(e.time) : '') }),
        e.place && el('span', { textContent: e.place }),
        el('span', { textContent: ONE[e.kind] + '. ' + STATUS[e.status] + '.' }),
        e.who && el('span', { textContent: 'For ' + e.who.split(',').map(function (w) { return WHO[w]; }).join(', ') })
      ]),
      e.note ? el('p', { class: 'tc-note', textContent: e.note }) : '',
      safe ? el('p', {}, [el('a', { class: 'tc-link', href: e.link, target: '_blank', rel: 'noopener noreferrer', textContent: 'Open the link' })]) : '',
      el('p', { class: 'tc-small', textContent: 'Last changed ' + new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'Asia/Phnom_Penh' }).format(new Date(e.at)) + (e.by ? ' by ' + e.by : '') + '.' }),
      el('div', { class: 'tc-tools' }, [
        el('button', { type: 'button', class: 'tc-btn tc-main', textContent: 'Close', on: function () { d.close(); } }),
        el('button', { type: 'button', class: 'tc-btn', textContent: 'Edit', on: function () { d.close(); edit(e); } }),
        (e.kind === 'task' || e.kind === 'merch') && el('button', { type: 'button', class: 'tc-btn', textContent: e.done ? 'Not done yet' : 'Mark done', on: function () { d.close(); setDone(e, !e.done); } }),
        el('button', { type: 'button', class: 'tc-btn', textContent: 'Remove', on: function () { d.close(); change({ act: 'gone', id: e.id, on: true }, 'Removed: ' + e.title, function () { putBack(e); }); } })
      ])
    );
    d.showModal();
  }
  function edit(e, day) {
    var f = $('edit').querySelector('form');
    editing = e;
    f.reset();
    $('edit-title').textContent = e ? 'Change this date' : 'Add a date';
    var v = e || { first: day || '', last: '', kind: 'task', status: 'fixed', who: '' };
    ['title', 'first', 'last', 'time', 'kind', 'status', 'place', 'note', 'link'].forEach(function (k) { f.elements[k].value = v[k] || ''; });
    f.elements.who.forEach(function (c) { c.checked = v.who.split(',').indexOf(c.value) > -1; });
    f.querySelector('.tc-wrong').hidden = true;
    $('edit').showModal();
  }
  function save(ev) {
    ev.preventDefault();
    var f = ev.target, wrong = f.querySelector('.tc-wrong'), go = f.querySelector('[type=submit]'), date = {};
    var say = function (text) { wrong.textContent = text; wrong.hidden = false; };
    ['title', 'first', 'last', 'time', 'kind', 'status', 'place', 'note', 'link'].forEach(function (k) { date[k] = f.elements[k].value; });
    date.who = Array.from(f.elements.who).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (go.disabled) return;
    go.disabled = true;
    ask({ act: 'save', id: editing ? editing.id : '', rev: editing ? editing.rev : 0, date: date }).then(function (d) {
      if (d.box) { say(WRONG[d.box] || 'Check the boxes.'); f.elements[d.box].focus(); return; }
      if (d.error === 'changed') {
        // Their words stay in the form; saving again goes over the newer version, knowingly.
        editing = find(editing.id) || editing;
        say((editing.by || 'Somebody') + ' changed this date while you had it open. Save again to use your version, or cancel to keep theirs.');
        return;
      }
      if (d.error) { say(d.error === 'gone' ? 'Somebody removed this date. It’s under Removed dates.' : 'That didn’t save. Try again.'); return; }
      $('edit').close();
      state.month = date.first.slice(0, 7); state.day = date.first; draw();
      toast('Saved: ' + date.title.trim());
    }).catch(function (e) { if (e.message !== 'locked') say('No connection, so it isn’t saved yet. Try again.'); })
      .then(function () { go.disabled = false; });
  }

  // ---- a calendar file with what the filters show
  function ics() {
    var esc = function (s) { return s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n'); };
    // Lines longer than 75 bytes are folded, never inside a letter.
    var fold = function (s) {
      var out = '', n = 0;
      Array.from(s).forEach(function (c) { var b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; });
      return out;
    };
    var flat = function (s) { return s.replace(/-/g, ''); };
    var list = state.dates.filter(function (e) { return shown(e) && !isPast(e) && !e.done; });
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Jungle Grind//Team calendar//EN', 'X-WR-CALNAME:Jungle Grind team'];
    list.forEach(function (e) {
      lines.push('BEGIN:VEVENT', 'UID:' + e.id + '@thejunglegrind.com', 'SEQUENCE:' + e.rev, 'DTSTAMP:' + e.at.slice(0, 19).replace(/[-:]/g, '') + 'Z');
      if (e.time && e.first === e.last) {
        // Cambodia and Vietnam are both UTC+7, all year.
        lines.push('DTSTART:' + new Date(Date.parse(e.first + 'T' + e.time + ':00+07:00')).toISOString().slice(0, 19).replace(/[-:]/g, '') + 'Z', 'DURATION:PT1H');
      } else lines.push('DTSTART;VALUE=DATE:' + flat(e.first), 'DTEND;VALUE=DATE:' + flat(plus(e.last, 1)));
      lines.push('SUMMARY:' + esc((e.status === 'tbc' ? 'Date to come: ' : '') + e.title));
      if (e.place) lines.push('LOCATION:' + esc(e.place));
      if (e.note) lines.push('DESCRIPTION:' + esc(e.note));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var url = URL.createObjectURL(new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar' }));
    var a = el('a', { href: url, download: 'jungle-grind-team.ics' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    toast(list.length + ' dates in the file. It won’t change by itself, so save it again after big changes.');
  }

  // ---- buttons
  var move = function (n) {
    var d = new Date(ms(state.month + '-01')); d.setUTCMonth(d.getUTCMonth() + n);
    state.month = d.toISOString().slice(0, 7);
    state.day = state.month === today().slice(0, 7) ? today() : state.month + '-01';
    drawMonth(); drawDay();
  };
  $('prev').onclick = function () { move(-1); };
  $('following').onclick = function () { move(1); };
  $('today').onclick = function () { state.month = today().slice(0, 7); state.day = today(); drawMonth(); drawDay(); };
  $('who').onchange = function () { state.who = this.value; draw(); };
  $('past').onchange = drawList;
  document.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { state.view = b.dataset.view; keep.set('view', state.view); draw(); }; });
  $('add').onclick = function () { edit(null, state.view === 'month' ? state.day : ''); };
  $('ics').onclick = ics;
  $('out').onclick = function () { lock('Locked on this device. Open the team link again to get back in.'); };
  $('share').onclick = function () {
    var link = location.origin + '/team#key=' + key;
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast('Copied. Send it only to people on the team.'); })
      .catch(function () { prompt('Copy the team link:', link); });
  };
  $('me').onclick = function () { $('name').querySelector('input').value = keep.get('me'); $('name').showModal(); };
  $('name').querySelector('form').onsubmit = function () { keep.set('me', this.elements.me.value.trim()); whoami(); };
  $('edit').querySelector('form').onsubmit = save;
  $('edit').querySelector('[data-close]').onclick = function () { $('edit').close(); };
  $('add-price').onclick = function () { editPrice(null); };
  $('price').querySelector('form').onsubmit = savePrice;
  $('price').querySelector('[data-close]').onclick = function () { $('price').close(); };
  $('price').querySelector('[data-remove]').onclick = function () {
    var p = pricing; $('price').close();
    change({ act: 'price-gone', id: p.id, on: true }, 'Removed: ' + p.name, function () { change({ act: 'price-gone', id: p.id, on: false }, 'It’s back.'); });
  };
  Object.keys(LISTS).forEach(function (k) { $('price').querySelector('[name=grp]').append(new Option(LISTS[k], k)); });
  $('lock').onsubmit = function (e) { e.preventDefault(); key = keyFrom($('lock-key').value); $('lock-key').value = ''; open(); };
  Object.keys(ONE).forEach(function (k) { $('edit').querySelector('[name=kind]').append(new Option(ONE[k], k)); });
  Object.keys(STATUS).forEach(function (k) { $('edit').querySelector('[name=status]').append(new Option(STATUS[k], k)); });

  // Other people's changes: looked for when the page comes back into view and once a minute.
  var refresh = function () { if (key && !document.hidden && !$('cal').hidden && !document.querySelector('dialog[open]')) ask({ act: 'list' }).catch(function () { /* next time */ }); };
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 60000);

  function fromLink() {
    if (!/key=/.test(location.hash)) return false;
    key = keyFrom(location.hash);
    history.replaceState(null, '', location.pathname);
    return true;
  }
  addEventListener('hashchange', function () { if (fromLink()) open(); });
  fromLink();
  if (key) open(); else $('lock').hidden = false;
})();
