// Plays a YouTube Short in a window on the page: any link with data-yt="VIDEO_ID". Without JavaScript the link opens YouTube.
// Inside [data-inline] (BAM BAM's page) it plays where the card is, with no window: one video at a time, and the photo comes back when it ends. data-src is a video file of ours.
// .bb-stage is Facebook's own player for the full fight; its [data-t] buttons start it at that second.
// Also runs the countdown (.bb-count with data-at and data-w).
(function () {
  var box, cur = null, shy = matchMedia('(hover: none)').matches;
  function tell(f, name) { if (f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: name, args: [] }), '*'); }
  function stop() { if (!cur) return; var c = cur; cur = null; clearInterval(c.timer); c.host.remove(); c.card.hidden = false; }
  function make(tag, cls, title) { var x = document.createElement(tag); if (cls) x.className = cls; if (title) x.title = title; return x; }
  function frame(src, title) {
    var f = make('iframe', '', title); f.src = src; f.allow = 'autoplay; encrypted-media; picture-in-picture; web-share; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; return f;
  }
  function here(a) {
    stop();
    var t = a.querySelector('strong').textContent, host = make('div', a.className + ' is-playing'), pic = make('div', 'cover'), x = make('button', 'bb-x'), m;
    if (a.dataset.src) {
      m = make('video', '', t); m.controls = m.playsInline = true; m.setAttribute('playsinline', ''); m.src = a.dataset.src; m.addEventListener('ended', stop);
    } else m = frame('https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1', t);
    x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.addEventListener('click', function () { stop(); a.focus({ preventScroll: true }); });
    pic.append(m); host.append(pic, a.querySelector('.meta').cloneNode(true), x); a.after(host); a.hidden = true;
    cur = { card: a, host: host, m: m, n: 0, state: null };
    if (m.play) { var p = m.play(); if (p) p.catch(function () {}); }
    else cur.timer = setInterval(function () {                                  // some phones ignore autoplay in a frame: ask again, then start without sound
      var c = cur; if (!c || c.state === 1 || c.state === 3 || ++c.n > 12) return c && clearInterval(c.timer);
      c.m.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*');
      if (c.state !== null) { if (shy && c.n > 5) tell(c.m, 'mute'); tell(c.m, 'playVideo'); }
    }, 400);
    host.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  addEventListener('message', function (e) {
    if (!cur || cur.m.contentWindow !== e.source || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    var s = d.event === 'onStateChange' ? d.info : d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null;
    if (s === 0 && cur.state === 1) return stop();
    if (s !== null) cur.state = s; else if (cur.state === null) cur.state = -1;
  });
  document.querySelectorAll('.bb-stage').forEach(function (g) {
    var b = g.querySelector('button'), wrap = g.parentNode;
    wrap.addEventListener('click', function (e) {
      var k = e.target.closest('[data-t]'); if (!k || k === g) return;
      stop();
      var w = Math.min(1280, Math.round(g.clientWidth)), f = frame('https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(g.dataset.fb) + '&show_text=false&autoplay=true&width=' + w + '&height=' + Math.round(w * 9 / 16) + '&t=' + k.dataset.t, g.dataset.title);
      g.querySelectorAll('iframe').forEach(function (o) { o.remove(); }); b.hidden = true; g.append(f);
      if (k !== b) g.scrollIntoView({ block: 'center' });
    });
  });
  function shut() { var f = box.querySelector('iframe'); if (f) f.remove(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-yt], a[data-src]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (a.closest('[data-inline]')) {
      e.preventDefault(); document.querySelectorAll('.bb-stage iframe').forEach(function (o) { o.parentNode.querySelector('button').hidden = false; o.remove(); });
      return here(a);
    }
    if (!window.HTMLDialogElement) return;
    e.preventDefault();
    if (!box) {
      box = document.createElement('dialog'); box.className = 'yt-box';
      box.innerHTML = '<button type="button" class="yt-x" aria-label="Close">×</button><div class="yt-frame"></div><a class="btn btn-primary" target="_blank" rel="noopener">YouTube</a>';
      document.body.appendChild(box); box.addEventListener('close', shut);
      box.addEventListener('click', function (ev) { if (ev.target === box || ev.target.closest('.yt-x')) box.close(); });
    }
    var f = document.createElement('iframe'), t = a.querySelector('strong'); f.src = 'https://www.youtube-nocookie.com/embed/' + a.dataset.yt + '?autoplay=1&playsinline=1&rel=0'; f.title = t ? t.textContent : 'Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; web-share; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.querySelector('.yt-frame').replaceChildren(f); box.querySelector('.btn').href = a.href; box.showModal();
  });
  document.querySelectorAll('.bb-count').forEach(function (c) {
    var at = Date.parse(c.dataset.at), w = c.dataset.w.split(',');
    (function tick() {
      var s = Math.floor((at - Date.now()) / 1000); if (s <= 0) { c.hidden = true; return; }
      var v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
      c.innerHTML = v.map(function (n, i) { return i || n ? '<li><b>' + n + '</b><span>' + w[i] + '</span></li>' : ''; }).join(''); c.hidden = false; setTimeout(tick, 1000);
    })();
  });
})();
