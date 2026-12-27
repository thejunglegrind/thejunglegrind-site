// Plays a YouTube Short in a window on the page: any link with data-yt="VIDEO_ID". Without JavaScript the link opens YouTube.
// Also runs the countdown (.bb-count with data-at and data-w).
(function () {
  var box;
  function shut() { var f = box.querySelector('iframe'); if (f) f.remove(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-yt]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || !window.HTMLDialogElement) return;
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
