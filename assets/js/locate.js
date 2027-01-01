// "Text us your location": finds the phone, says the place in words, fills in a text message.
// Everything happens on the phone. The roads and places are read out of the map drawing in the page, so it works without a map service.
(function () {
  var box = document.querySelector('[data-loc]'); if (!box) return;
  var $ = function (s) { return box.querySelector('[data-loc-' + s + ']'); };
  var map = document.getElementById('map'), live = document.getElementById('m-live'), panel = $('panel'), form = $('form'), status = $('status'), TEL = '+13069612231';
  var geo = map.dataset.geo.split(' ').map(Number), yard = map.dataset.yard.split(' ').map(Number), full = [map.viewBox.baseVal.width, map.viewBox.baseVal.height];
  var X = function (lon) { return (lon - geo[1]) * geo[3]; }, Y = function (lat) { return (geo[0] - lat) * geo[2]; };
  var still = window.matchMedia('(prefers-reduced-motion:reduce)'), NS = 'http://www.w3.org/2000/svg';
  var ask = 0, spot = null, view = null, job = 0, HINT = $('hint').textContent;

  // ---- what the drawing knows (1 unit = 100 m) ----
  var roads = [].map.call(map.querySelectorAll('[data-r]'), function (p) {
    var lines = [], cur, x = 0, y = 0;
    p.getAttribute('d').split('M').slice(1).forEach(function (part) {
      var q = part.split('l'), a = q[0].match(/-?[\d.]+/g).map(Number), n = (q[1] || '').match(/-?\d*\.?\d+/g) || [];
      x = a[0]; y = a[1]; cur = [[x, y]]; lines.push(cur);
      for (var i = 0; i + 1 < n.length; i += 2) { x += +n[i]; y += +n[i + 1]; cur.push([x, y]); }
    });
    return { r: p.dataset.r, l: lines };
  });
  var places = [].map.call(map.querySelectorAll('[data-p]'), function (g) { var t = g.transform.baseVal[0].matrix; return { n: g.dataset.p, x: t.e, y: t.f }; });
  var city = places.filter(function (p) { return p.n === 'Prince Albert'; })[0];
  var DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  function dir(a, b) { return DIR[Math.round(Math.atan2(b[0] - a.x, a.y - b[1]) / Math.PI * 4 + 8) % 8]; }
  function dist(a, b) { return Math.hypot(a.x - b[0], a.y - b[1]) / 10; }
  function km(d) { return d < 1 ? 'less than 1 km' : 'about ' + Math.round(d) + ' km'; }
  function toRoad(q) {
    var best = { d: 1e9 };
    roads.forEach(function (r) { r.l.forEach(function (l) { for (var i = 1; i < l.length; i++) {
      var a = l[i - 1], dx = l[i][0] - a[0], dy = l[i][1] - a[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / n)) : 0, d = Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy) / 10;
      if (d < best.d) best = { d: d, r: r.r };
    } }); });
    return best;
  }
  function words(q, acc) {
    var d = dist(city, q), road = toRoad(q), near = null, big, more = [];
    if (acc > 1000) return { rough: true, far: d > 85, big: 'Approximate location', more: 'Your phone is not sure where you are. Please add a street, highway or landmark.' };
    if (d > 85) return { far: true, big: 'That is ' + Math.round(d).toLocaleString('en-CA') + ' km from Prince Albert', more: 'Too far away for our map. Your pin is in the message. Please call and ask.' };
    places.forEach(function (p) { if (p !== city && (!near || dist(p, q) < near.d)) near = { p: p, d: dist(p, q) }; });
    big = d < 5 ? 'In or close to Prince Albert' : 'About ' + Math.round(d) + ' km ' + dir(city, q) + ' of Prince Albert';
    if (road.d <= Math.max(.3, acc / 1000)) more.push('on or near Highway ' + road.r); else if (d >= 5 && road.d < 20) more.push('Highway ' + road.r + ' is ' + km(road.d) + ' away');
    if (d >= 5 && near.d < 25) more.push(near.d < 1 ? 'at ' + near.p.n : km(near.d) + ' ' + dir(near.p, q) + ' of ' + near.p.n);
    if (d < 5) more.push('give us the street or a landmark too');
    return { big: big, more: more.map(function (s) { return s.charAt(0).toUpperCase() + s.slice(1) + '.'; }).join(' ') };
  }

  // "south-west" stays on one line
  function keep(e, t) { e.textContent = ''; t.split(/(\w+-\w+)/).forEach(function (s, i) { if (i % 2) { var n = document.createElement('span'); n.className = 'nb'; n.textContent = s; e.appendChild(n); } else e.appendChild(document.createTextNode(s)); }); }

  // ---- drawing ----
  // road signs and town names lie on top of the line
  var sign = map.querySelector('.m-sh'); if (sign) sign.parentNode.insertBefore(live, sign);
  var names = [].filter.call(map.querySelectorAll('.m-town [data-p]'), function (g) { return g.querySelector('text'); }).map(function (g) { var t = g.querySelector('text'), m = g.transform.baseVal[0].matrix, w = t.textContent.length * 7.8, x = +t.getAttribute('x'), k = t.getAttribute('text-anchor'); var a = k === 'end' ? x - w : k === 'middle' ? x - w / 2 : x; return { g: g, x: m.e, y: m.f, a: a, b: a + w }; });
  function frame(x, y, w) { var r = map.getBoundingClientRect(), a = r.width ? r.height / r.width : .8, h = w * a; return [Math.max(-60, Math.min(full[0] + 60 - w, x - w / 2)), Math.max(-60, Math.min(full[1] + 60 - h, y - h / 2)), w, h]; }
  function show(v) { view = v; map.setAttribute('viewBox', v.map(function (n) { return n.toFixed(1); }).join(' ')); var u = v[2] / (map.getBoundingClientRect().width || 600); map.style.setProperty('--u', u);
    // a name that would be cut off at the edge is left out
    names.forEach(function (n) { var l = n.x + n.a * u, r = n.x + n.b * u; n.g.style.visibility = l < v[0] + 4 * u || r > v[0] + v[2] - 4 * u || n.y < v[1] + 16 * u || n.y > v[1] + v[3] - 24 * u ? 'hidden' : ''; }); }
  function home() { var w = map.getBoundingClientRect().width; return frame(yard[0] - 20, yard[1] + 20, w < 500 ? 820 : 1040); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function glide(to, ms) {
    var from = view, id = ++job, t0;
    if (still.matches || document.hidden) { show(to); return; }
    requestAnimationFrame(function step(t) { if (id !== job) return; t0 = t0 || t; var k = Math.min(1, (t - t0) / ms), e = ease(k); show(from.map(function (n, i) { return n + (to[i] - n) * e; })); if (k < 1) requestAnimationFrame(step); });
  }
  function el(n, a, p) { var e = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); (p || live).appendChild(e); return e; }
  // the winch line, slightly slack, from the yard to the spot
  function line(q, run) {
    live.textContent = '';
    if (q) {
      if (q.acc > 30) el('circle', { 'class': 'm-acc', cx: q[0], cy: q[1], r: q.acc / 100 });
      var mx = (yard[0] + q[0]) / 2, my = (yard[1] + q[1]) / 2 + Math.hypot(q[0] - yard[0], q[1] - yard[1]) * .1, d = 'M' + yard[0] + ' ' + yard[1] + 'Q' + mx + ' ' + my + ' ' + q[0] + ' ' + q[1];
      el('path', { 'class': 'm-case', d: d }); el('path', { 'class': 'm-line' + (run && !still.matches ? ' run' : ''), d: d, pathLength: 1 });
      var g = el('g', { transform: 'translate(' + q[0] + ' ' + q[1] + ')' }), i = el('g', { 'class': 'm-spot' + (run && !still.matches ? ' run' : '') }, g);
      el('circle', { r: 13 }, i); el('path', { d: 'M0-11V-4M0-4a4.4 4.4 0 1 1-4.4 4.4' }, i);
    }
    var y = el('g', { transform: 'translate(' + yard.join(' ') + ')' }), yi = el('g', { 'class': 'm-yard' }, y); el('circle', { r: 8 }, yi); el('circle', { r: 3 }, yi);
    if (!q) { var t = el('text', { x: 14, y: 5 }, yi); t.textContent = '251 13 St E'; }
  }
  function zoomTo(q) { var w = Math.abs(q[0] - yard[0]), h = Math.abs(q[1] - yard[1]), r = map.getBoundingClientRect(), a = r.height / r.width || .8; return frame((q[0] + yard[0]) / 2, (q[1] + yard[1]) / 2, Math.max(150, w * 1.55, h * 1.6 / a)); }

  // ---- message ----
  var NEED = { boost: 'My vehicle won’t start.', winch: 'I’m stuck or in a ditch.', gas: 'I’m out of gas.', tow: 'I broke down or had a crash.', move: 'I need a vehicle moved.' };
  function message() {
    var n = box.querySelector('[name=need]:checked'), note = $('note').value.trim(), L = ['Hi Quan’s Towing, I need help.' + (n ? ' ' + NEED[n.value] : '')];
    if (spot) { L.push((spot.gps ? 'GPS: ' : 'Roughly here, picked on a map, not GPS: ') + spot.w.big + '. ' + (spot.w.far || spot.w.rough ? '' : spot.w.more)); L.push('https://maps.google.com/?q=' + spot.ll); if (spot.gps) L.push('Accurate to about ' + Math.round(spot.acc) + ' m.'); }
    if (note) L.push(note);
    return L.join('\n').replace(/ +\n/g, '\n');
  }
  function paint() {
    var m = message(), sep = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) ? '&' : '?';
    $('msg').textContent = m; $('sms').href = 'sms:' + TEL + sep + 'body=' + encodeURIComponent(m);
  }
  function open() { stop(); panel.hidden = form.hidden = false; box.classList.add('is-open'); paint(); }
  function say(t) { status.textContent = t; status.hidden = !t; if (t) $('live').textContent = t; }
  function place(lat, lon, acc, gps) {
    ask++; // an older GPS answer may not replace this place any more
    var q = [X(lon), Y(lat)], w = words(q, acc); q.acc = gps ? acc : 0;
    spot = { ll: lat.toFixed(5) + ',' + lon.toFixed(5), w: w, acc: acc, gps: gps };
    open(); say(''); $('place').hidden = false; keep($('words'), w.big); keep($('more'), w.more);
    $('live').textContent = w.big + '. ' + w.more;
    $('fine').textContent = gps && acc > 500 ? 'Your phone is only sure to about ' + (acc / 1000).toFixed(1) + ' km. ' + spot.ll : gps ? 'GPS accurate to about ' + Math.round(acc) + ' m. Distances are straight lines. ' + spot.ll : 'Picked on the map, so only roughly right. ' + spot.ll;
    $('hint').textContent = w.far ? 'Your position is outside this map.' : 'The line is a straight line from our yard, not a route.'; paint();
    if (w.far) { line(null); glide(home(), 500); } else { line(q, true); glide(zoomTo(q), 900); }
  }
  function locate() {
    open(); say('Finding you. Tap Allow if your phone asks.'); $('place').hidden = true;
    if (panel.getBoundingClientRect().top > innerHeight * .6 || panel.getBoundingClientRect().top < 0) panel.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' });
    var mine = ++ask, no = function (e) { if (mine !== ask) return; say((e && e.code === 1 ? 'Your phone did not share its location.' : 'We could not get your position.') + ' Type a street or landmark below, tap the map, or just call 306-961-2231.'); };
    spot = null; paint(); line(null); glide(home(), 300); $('hint').textContent = HINT;
    if (!navigator.geolocation) return no();
    navigator.geolocation.getCurrentPosition(function (p) { if (mine === ask) place(p.coords.latitude, p.coords.longitude, p.coords.accuracy || 50, true); }, no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }
  document.querySelectorAll('[data-locate],a[href$="/contact/#location"]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); locate(); }); });
  $('drop').addEventListener('click', function () { ask++; spot = null; $('place').hidden = true; line(null); glide(home(), 400); $('hint').textContent = HINT; paint(); say('Removed. Type a street or landmark, or tap the map.'); });
  // a text without any place does not help anybody
  $('sms').addEventListener('click', function (e) { if (spot || $('note').value.trim()) return; e.preventDefault(); e.stopPropagation(); say('Please type a street or landmark first, or tap the map. Or just call 306-961-2231.'); $('note').focus(); });
  box.addEventListener('input', paint); box.addEventListener('change', paint);
  $('copy').addEventListener('click', function () {
    var b = this, ok = function () { say('Copied. Send it to 306-961-2231.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(message()).then(ok, pick); else pick();
    function pick() { var r = document.createRange(); r.selectNodeContents($('msg')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); say('Press and hold the message to copy it.'); }
  });
  function at(e) { var m = map.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; }
  map.addEventListener('click', function (e) { var q = at(e); if (q[0] < 0 || q[1] < 0 || q[0] > full[0] || q[1] > full[1]) return; place(geo[0] - q[1] / geo[2], geo[1] + q[0] / geo[3], 300, false); });
  // One example stays on the map, so people see what it is for. It goes at the first touch.
  var demo = null;
  function stop() { clearTimeout(demo); demo = null; }
  function example() {
    if (spot || !panel.hidden) return;
    var q = [X(-105.3935), Y(53.3650)], w = words(q, 300); line(q, !still.matches); $('hint').textContent = 'Example: ' + w.big.charAt(0).toLowerCase() + w.big.slice(1) + '. ' + w.more + ' Your turn: tap the button or the map.';
  }
  // with a mouse the line follows the pointer and names the place
  map.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || spot) return; stop(); var q = at(e), w = words(q, 300); line(q); $('hint').textContent = w.far ? '' : w.big + '. ' + w.more; });
  map.addEventListener('pointerleave', function () { if (!spot) { if (panel.hidden) example(); else { line(null); $('hint').textContent = HINT; } } });

  var want = new URLSearchParams(location.search).get('need'), r = want && box.querySelector('[name=need][value="' + want.replace(/[^a-z]/g, '') + '"]'); if (r) r.checked = true;
  show(home()); line(null); if (r) open();
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; io.disconnect(); if (panel.hidden) demo = setTimeout(example, still.matches ? 0 : 500); }, { threshold: .3 }); io.observe(map); }
  if ('ResizeObserver' in window) { var w0 = map.clientWidth; new ResizeObserver(function () { var w = map.getBoundingClientRect().width; if (Math.abs(w - w0) < 2) return; w0 = w; show(spot && !spot.w.far ? zoomTo([X(+spot.ll.split(',')[1]), Y(+spot.ll.split(',')[0])]) : home()); }).observe(map); }
})();
