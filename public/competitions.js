// Competition lists: once an event's date has passed (Cambodia/Vietnam time), move it to
// "Past events" on /competitions, or drop it from the short lists on / and /mma.
(function () {
  var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Phnom_Penh' }).format(new Date());
  var past = document.getElementById('past-events');
  document.querySelectorAll('#comp-list > .comp').forEach(function (e) {
    if (e.dataset.date >= today) return;
    past.querySelector('ol').prepend(e);
    past.hidden = false;
  });
  var feature = document.querySelector('[data-feature-date]');
  if (feature && feature.dataset.featureDate < today) {
    feature.querySelector('.feature-tag').textContent = 'Last fight night';
    document.getElementById('upcoming').after(feature);
  }
  var list = document.getElementById('comp-list');
  if (list && !list.children.length) document.querySelector('.comps-empty').hidden = false;
  document.querySelectorAll('.next-comps').forEach(function (box) {
    box.querySelectorAll('li').forEach(function (e) { if (e.dataset.date < today) e.remove(); });
    if (!box.querySelector('li')) box.hidden = true;
  });
})();
