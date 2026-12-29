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
    var shut = function () { if (nav.classList.contains('open')) btn.click(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { shut(); btn.focus(); } });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target) && !btn.contains(e.target)) shut(); });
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

  // Anything already on screen shows straight away; only content below the fold animates.
  document.querySelectorAll('.reveal').forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) { el.style.transition = 'none'; el.classList.add('in'); }
  });
  // Everything at or above the bottom of the screen is shown, even after a fast flick or a jump, so text can't be missed.
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal:not(.in)'));
  var sweep = function () {
    items = items.filter(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight * .94) return true;
      el.classList.add('in');
      // Drop the stagger delay afterwards so hover effects respond instantly.
      setTimeout(function () { el.style.transitionDelay = ''; }, 1300);
      return false;
    });
    if (!items.length) { window.removeEventListener('scroll', sweep); window.removeEventListener('resize', sweep); }
  };
  window.addEventListener('scroll', sweep, { passive: true });
  window.addEventListener('resize', sweep);
  window.addEventListener('beforeprint', function () { items.forEach(function (el) { el.classList.add('in'); }); });

  var picker = document.querySelector('[data-picker]');
  if (picker) {
    var panel = picker.querySelector('.answer'), chips = picker.querySelector('.chips');
    // The white pane slides to the chosen problem.
    var slide = function () {
      var li = chips.querySelector('[aria-pressed="true"]').parentNode;
      chips.style.setProperty('--x', li.offsetLeft + 'px'); chips.style.setProperty('--y', li.offsetTop + 'px');
      chips.style.setProperty('--w', li.offsetWidth + 'px'); chips.style.setProperty('--h', li.offsetHeight + 'px');
    };
    slide(); chips.classList.add('slides');
    if ('ResizeObserver' in window) new ResizeObserver(slide).observe(chips);
    picker.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        picker.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
        chip.setAttribute('aria-pressed', 'true'); slide();
        panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap');
        panel.querySelector('[data-t]').textContent = chip.dataset.title;
        panel.querySelector('[data-d]').textContent = chip.dataset.text;
        panel.querySelector('[data-l]').href = chip.dataset.href;
        var tx = panel.querySelector('[data-text]');
        tx.href = tx.getAttribute('href').replace(/need=[a-z]+/, 'need=' + chip.dataset.need);
      });
    });
  }
  // Home page: tonight's low -> what to do about the car.
  var cold = document.querySelector('[data-cold]');
  if (cold) {
    var range = cold.querySelector('input');
    var bands = [
      [-14, 'You should be fine', 'Most healthy cars start without help. If the battery is more than 3 to 5 years old, get it tested before the deep cold.'],
      [-24, 'Time to plug in', 'Around −15°C or colder, run the block heater for 2 to 4 hours before you drive.'],
      [-34, 'Plug it in tonight', 'Run the block heater for 2 to 4 hours before you drive. A battery that was weak in the fall often quits on a morning like this.'],
      [-99, 'Plug in and plan ahead', 'Run the block heater for 2 to 4 hours, leave extra time, and pack warm clothes and a charged phone before you go.']
    ];
    var paint = function () {
      var v = +range.value, b = bands.filter(function (x) { return v >= x[0]; })[0];
      cold.querySelector('[data-n]').textContent = (v < 0 ? '−' + Math.abs(v) : v) + '°C';
      range.setAttribute('aria-valuetext', v + ' degrees Celsius');
      range.style.setProperty('--p', ((v + 45) / 45 * 100) + '%');
      var h = cold.querySelector('[data-h]');
      if (h.textContent !== b[1]) { h.textContent = b[1]; cold.querySelector('[data-p]').textContent = b[2]; }
    };
    range.addEventListener('input', paint); paint();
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

  // Maps load only when asked for.
  document.querySelectorAll('[data-map]').forEach(function (box) {
    var b = box.querySelector('button'); b.hidden = false;
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.className = 'map'; f.title = box.dataset.title; f.src = box.dataset.map; f.referrerPolicy = 'no-referrer-when-downgrade';
      box.replaceWith(f); f.focus();
    });
  });

  // FAQ search.
  var faq = document.querySelector('[data-faq]');
  if (faq) {
    var fs = faq.querySelector('.faq-search'), qs = faq.querySelectorAll('details'), fst = fs.querySelector('.status');
    fs.hidden = false;
    fs.querySelector('input').addEventListener('input', function () {
      var words = this.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      qs.forEach(function (d) {
        var t = d.textContent.toLowerCase(), hit = words.every(function (w) { return t.indexOf(w) > -1; });
        d.hidden = !hit; if (hit) n++;
      });
      faq.querySelectorAll('h2').forEach(function (h) {
        var any = false; for (var e = h.nextElementSibling; e && e.tagName === 'DETAILS'; e = e.nextElementSibling) if (!e.hidden) any = true;
        h.hidden = !any;
      });
      fst.textContent = !words.length ? '' : n ? n + (n === 1 ? ' answer' : ' answers') : 'Nothing matches. Call 306-961-2231 and ask us.';
    });
  }

  // Winter kit: remember what's packed, on this device only.
  var kit = document.querySelector('[data-kit]');
  if (kit) {
    var boxes = Array.prototype.slice.call(document.querySelectorAll('.article .checklist input')), KEY = 'quans-kit', saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {}
    var name = function (b) { return b.parentNode.textContent.trim(); };
    var draw = function () {
      var on = boxes.filter(function (b) { return b.checked; });
      kit.querySelector('[data-kit-n]').textContent = on.length === boxes.length ? 'All packed. Drive safe.' : on.length + ' of ' + boxes.length + ' packed';
      kit.querySelector('i').style.width = on.length / boxes.length * 100 + '%';
      try { localStorage.setItem(KEY, JSON.stringify(on.map(name))); } catch (e) {}
    };
    boxes.forEach(function (b) { b.checked = saved.indexOf(name(b)) > -1; b.addEventListener('change', draw); });
    kit.querySelector('[data-kit-clear]').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); draw(); });
    kit.querySelector('[data-kit-print]').addEventListener('click', function () { window.print(); });
    kit.hidden = false; draw();
  }

  // Offline copy, so the number still loads when the signal drops.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    var me = document.querySelector('script[src*="assets/js/site.js"]');
    if (me) window.addEventListener('load', function () { navigator.serviceWorker.register(new URL('../../sw.js', me.src).pathname).catch(function () {}); });
  }

  // Contact page helper: fills in a text message to us with the customer's details and map pin.
  var form = document.getElementById('locator');
  if (!form) return;
  var status = form.querySelector('.status');
  var coords = null;
  function say(msg, ok) { status.textContent = msg; status.classList.toggle('ok', !!ok); }

  function message() {
    var where = form.where.value.trim(), lines = ['Hi Quan’s Towing, I need ' + form.problem.value + '.'];
    if (form.vehicle.value.trim()) lines.push('Vehicle: ' + form.vehicle.value.trim());
    if (where) lines.push('Where: ' + where);
    if (coords) lines.push('Map: https://maps.google.com/?q=' + coords);
    return lines.join('\n');
  }
  var pv = form.querySelector('.msg-preview'), cp = form.querySelector('[data-copy-msg]');
  function preview() { pv.querySelector('[data-preview]').textContent = message(); }
  // Links like /contact/?need=boost pick the right option.
  var want = new URLSearchParams(location.search).get('need');
  Array.prototype.forEach.call(form.problem.options, function (o) { if (want && o.dataset.need === want) o.selected = true; });
  pv.hidden = false; preview();
  form.addEventListener('input', preview); form.addEventListener('change', preview);
  if (navigator.clipboard) {
    cp.hidden = false;
    cp.addEventListener('click', function () {
      navigator.clipboard.writeText(message()).then(function () { say('✓ Copied. Send it to 306-961-2231 from your phone.', true); }, function () { say('Couldn’t copy. Select the message above instead.'); });
    });
  }

  form.querySelector('[data-locate]').addEventListener('click', function () {
    if (!navigator.geolocation) { say('Your browser can’t share location. Type where you are below.'); return; }
    say('Finding you… tap Allow if your phone asks.');
    navigator.geolocation.getCurrentPosition(function (pos) {
      coords = pos.coords.latitude.toFixed(5) + ',' + pos.coords.longitude.toFixed(5);
      say('✓ Got your location (within about ' + Math.round(pos.coords.accuracy) + ' m).', true); preview();
    }, function () {
      say('Couldn’t get your location. Type a street, highway or landmark below.');
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var where = form.where.value.trim();
    if (!where && !coords) { say('Add where you are, or tap Use my location first.'); form.where.focus(); return; }
    var sep = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) ? '&' : '?';
    window.location.href = 'sms:+13069612231' + sep + 'body=' + encodeURIComponent(message());
    say('Opening your messages… if nothing happens, call 306-961-2231.');
  });
})();
