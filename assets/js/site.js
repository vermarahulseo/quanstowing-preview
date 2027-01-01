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

  // The call bar at the bottom shows once the first call button on the page has scrolled away.
  // the bar at the bottom steps aside while the page's own call button, or the "open text message" button, is on screen
  var dock = document.querySelector('[data-dock]'), main = document.querySelector('[data-main-call], main .btn-primary[href^="tel:"]');
  if (dock && main && 'IntersectionObserver' in window) {
    var seen = new Set(), watch = new IntersectionObserver(function (e) { e.forEach(function (x) { seen[x.isIntersecting ? 'add' : 'delete'](x.target); }); dock.hidden = seen.size > 0; }, { rootMargin: '-64px 0px 0px 0px' });
    watch.observe(main); var send = document.querySelector('.loc-send'); if (send) watch.observe(send);
  }

  // Cold start guide: tonight's low -> what to do about the car.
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

})();
