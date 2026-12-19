// Quan's Towing site script (no dependencies).
(function () {
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      btn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    });
  }

  var header = document.querySelector('.site-header');
  var onScroll = function () { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Stagger items that sit side by side, so a row arrives one after another, not all at once.
  document.querySelectorAll('.reveal').forEach(function (el) {
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
    var i = sibs.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i, 6) * 70 + 'ms';
  });

  // Soft light that follows the pointer across glass cards.
  document.querySelectorAll('.spot, .steps-glass li, .gcard').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; t.classList.add('in'); io.unobserve(t);
        // Drop the stagger delay afterwards so hover effects respond instantly.
        setTimeout(function () { t.style.transitionDelay = ''; }, 1300);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  var picker = document.querySelector('[data-picker]');
  if (picker) {
    var panel = picker.querySelector('.answer-panel');
    picker.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        picker.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
        chip.setAttribute('aria-pressed', 'true');
        panel.querySelector('[data-t]').textContent = chip.dataset.title;
        panel.querySelector('[data-d]').textContent = chip.dataset.text;
        panel.querySelector('[data-l]').href = chip.dataset.href;
        panel.querySelector('.badge-ico use').setAttribute('href', chip.dataset.icon);
      });
    });
  }
  var smsSep = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) ? '&' : '?';

  // Footer "share" button: native share sheet on phones, copy link elsewhere.
  document.querySelectorAll('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = document.documentElement.getAttribute('data-site') || location.origin + '/';
      var data = { title: 'Quan’s Towing, Prince Albert', text: 'Tow truck and roadside help in Prince Albert, SK. 306-961-2231', url: url };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () {
        b.classList.add('copied'); b.title = 'Link copied';
        setTimeout(function () { b.classList.remove('copied'); b.title = 'Share'; }, 2000);
      });
    });
  });

  // Review page: private feedback goes to the owner's phone as a text.
  var fb = document.getElementById('feedback');
  if (fb) fb.addEventListener('submit', function (e) {
    e.preventDefault();
    var st = fb.querySelector('.status'), msg = document.getElementById('fb-msg').value.trim(), name = document.getElementById('fb-name').value.trim();
    if (!msg) { st.textContent = 'Tell us a little about what happened first.'; return; }
    var body = 'Feedback for the owner of Quan’s Towing' + (name ? ' from ' + name : '') + ':\n' + msg;
    window.location.href = 'sms:+13069612231' + smsSep + 'body=' + encodeURIComponent(body);
    st.textContent = 'Opening your messages… if nothing happens, call 306-961-2231.';
  });

  // Contact page helper: fills in a text message to us with the customer's details and map pin.
  var form = document.getElementById('locator');
  if (!form) return;
  var status = form.querySelector('.status');
  var coords = null;
  function say(msg, ok) { status.textContent = msg; status.classList.toggle('ok', !!ok); }

  form.querySelector('[data-locate]').addEventListener('click', function () {
    if (!navigator.geolocation) { say('Your browser can’t share location. Type where you are below.'); return; }
    say('Finding you… tap Allow if your phone asks.');
    navigator.geolocation.getCurrentPosition(function (pos) {
      coords = pos.coords.latitude.toFixed(5) + ',' + pos.coords.longitude.toFixed(5);
      say('✓ Got your location (within about ' + Math.round(pos.coords.accuracy) + ' m).', true);
    }, function () {
      say('Couldn’t get your location. Type a street, highway or landmark below.');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var where = form.where.value.trim();
    if (!where && !coords) { say('Add where you are, or tap Use my location first.'); return; }
    var lines = ['Hi Quan’s Towing, I need ' + form.problem.value + '.'];
    if (form.vehicle.value.trim()) lines.push('Vehicle: ' + form.vehicle.value.trim());
    if (where) lines.push('Where: ' + where);
    if (coords) lines.push('Map: https://maps.google.com/?q=' + coords);
    var sep = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) ? '&' : '?';
    window.location.href = 'sms:+13069612231' + sep + 'body=' + encodeURIComponent(lines.join('\n'));
    say('Opening your messages… if nothing happens, call 306-961-2231.');
  });
})();
