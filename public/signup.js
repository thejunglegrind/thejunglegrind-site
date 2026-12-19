// Newsletter signup: saves to /api/subscribe, then downloads the free Train in Cambodia guide.
(function () {
  document.querySelectorAll('form.lead-form').forEach(function (f) {
    var msg = f.querySelector('.form-msg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Please enter a valid email.'; f.email.focus(); return; }
      var btn = f.querySelector('button'); btn.disabled = true; msg.textContent = 'Signing you up...';
      fetch('/api/subscribe', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: f.name.value, email: email, level: f.level ? f.level.value : '', website: f.website.value, page: location.pathname })
      })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'error'); return j; }); })
        .then(function (j) {
          msg.textContent = '';
          var p = document.createElement('p'); p.textContent = "You're on the list. Your free guide is downloading now.";
          var a = document.createElement('a'); a.href = j.download; a.className = 'btn btn-sky'; a.textContent = 'Download the guide (PDF)'; a.setAttribute('download', '');
          msg.appendChild(p); msg.appendChild(a);
          f.querySelectorAll('input,select').forEach(function (i) { i.disabled = true; });
          btn.hidden = true;
          location.href = j.download;
        })
        .catch(function () { btn.disabled = false; msg.textContent = 'Something went wrong. Please try again, or message Zac on WhatsApp.'; });
    });
  });
})();
