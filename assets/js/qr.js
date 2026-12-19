// QR code generator (byte mode, error correction level M, versions 1-10, ISO/IEC 18004) and
// the crew "Ask for a review" page. No outside services: the code is drawn right here as SVG.
(function () {
  // version: [EC codewords per block, [[block count, data codewords per block], ...]] for level M
  var EC = {
    1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]], 4: [18, [[2, 32]]], 5: [24, [[2, 43]]],
    6: [16, [[4, 27]]], 7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]], 9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]]
  };
  var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z;
  }
  function rsDivisor(deg) {
    var r = [], root = 1, i, j;
    for (i = 0; i < deg - 1; i++) r.push(0);
    r.push(1);
    for (i = 0; i < deg; i++) {
      for (j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gfMul(root, 2);
    }
    return r;
  }
  function rsRemainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) {
      var f = b ^ r.shift(); r.push(0);
      div.forEach(function (c, i) { r[i] ^= gfMul(c, f); });
    });
    return r;
  }

  function encode(text) {
    var bytes = Array.from(new TextEncoder().encode(text)), ver, spec, cap, i, k;
    for (ver = 1; ver <= 10; ver++) {
      spec = EC[ver];
      cap = spec[1].reduce(function (s, g) { return s + g[0] * g[1]; }, 0);
      if (4 + (ver < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
    }
    if (ver > 10) throw new Error('Text too long for this QR generator');

    var bits = [];
    function put(val, len) { for (var b = len - 1; b >= 0; b--) bits.push((val >>> b) & 1); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < cap * 8; pad ^= 0xEC ^ 0x11) put(pad, 8);

    var data = [];
    for (i = 0; i < bits.length; i += 8) { var v = 0; for (k = 0; k < 8; k++) v = (v << 1) | bits[i + k]; data.push(v); }

    var ecLen = spec[0], div = rsDivisor(ecLen), blocks = [], off = 0;
    spec[1].forEach(function (g) {
      for (var n = 0; n < g[0]; n++) { var d = data.slice(off, off + g[1]); off += g[1]; blocks.push({ d: d, e: rsRemainder(d, div) }); }
    });
    var out = [], maxD = Math.max.apply(null, blocks.map(function (b) { return b.d.length; }));
    for (i = 0; i < maxD; i++) blocks.forEach(function (b) { if (i < b.d.length) out.push(b.d[i]); });
    for (i = 0; i < ecLen; i++) blocks.forEach(function (b) { out.push(b.e[i]); });
    return place(ver, out);
  }

  function place(ver, cw) {
    var size = ver * 4 + 17, m = [], fn = [], x, y, i, j, dx, dy;
    for (y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
    function set(px, py, dark) { m[py][px] = dark; fn[py][px] = true; }

    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var ddy = -4; ddy <= 4; ddy++) for (var ddx = -4; ddx <= 4; ddx++) {
        var xx = c[0] + ddx, yy = c[1] + ddy, d = Math.max(Math.abs(ddx), Math.abs(ddy));
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) set(xx, yy, d !== 2 && d !== 4);
      }
    });
    var al = ALIGN[ver], n = al.length;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
      for (dy = -2; dy <= 2; dy++) for (dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }

    function drawFormat(mask) {
      var data = mask, r = data, b; // level M = 00
      for (b = 0; b < 10; b++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var fb = ((data << 10) | r) ^ 0x5412;
      function g(k) { return ((fb >>> k) & 1) === 1; }
      for (b = 0; b <= 5; b++) set(8, b, g(b));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (b = 9; b < 15; b++) set(14 - b, 8, g(b));
      for (b = 0; b < 8; b++) set(size - 1 - b, 8, g(b));
      for (b = 8; b < 15; b++) set(8, size - 15 + b, g(b));
      set(8, size - 8, true);
    }
    drawFormat(0);
    if (ver >= 7) {
      var rem = ver;
      for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (ver << 12) | rem;
      for (i = 0; i < 18; i++) { var bit = ((vb >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, bit); set(c, a, bit); }
    }

    var bi = 0, total = cw.length * 8;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) {
        x = right - j; y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < total) { m[y][x] = ((cw[bi >>> 3] >>> (7 - (bi & 7))) & 1) === 1; bi++; }
      }
    }

    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
    ];
    function applyMask(k) {
      for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++) if (!fn[yy][xx] && MASKS[k](xx, yy)) m[yy][xx] = !m[yy][xx];
    }
    function penalty() {
      var s = 0, run, dark = 0, px, py, t, pat = [true, false, true, true, true, false, true];
      for (py = 0; py < size; py++) { run = 1; for (px = 1; px < size; px++) { if (m[py][px] === m[py][px - 1]) { run++; s += run === 5 ? 3 : run > 5 ? 1 : 0; } else run = 1; } }
      for (px = 0; px < size; px++) { run = 1; for (py = 1; py < size; py++) { if (m[py][px] === m[py - 1][px]) { run++; s += run === 5 ? 3 : run > 5 ? 1 : 0; } else run = 1; } }
      for (py = 0; py < size - 1; py++) for (px = 0; px < size - 1; px++) {
        var c0 = m[py][px]; if (c0 === m[py][px + 1] && c0 === m[py + 1][px] && c0 === m[py + 1][px + 1]) s += 3;
      }
      for (py = 0; py < size; py++) for (px = 0; px + 7 <= size; px++) {
        var h = true, v = true;
        for (t = 0; t < 7; t++) { if (m[py][px + t] !== pat[t]) h = false; if (m[px + t][py] !== pat[t]) v = false; }
        if (h) s += 40; if (v) s += 40;
      }
      for (py = 0; py < size; py++) for (px = 0; px < size; px++) if (m[py][px]) dark++;
      return s + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    }
    var best = 0, bestScore = Infinity;
    for (var k = 0; k < 8; k++) {
      applyMask(k); drawFormat(k);
      var sc = penalty(); if (sc < bestScore) { bestScore = sc; best = k; }
      applyMask(k);
    }
    applyMask(best); drawFormat(best);
    return m;
  }

  function svg(text) {
    var m = encode(text), n = m.length, q = 4, d = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var s = n + 2 * q;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + ' ' + s + '" shape-rendering="crispEdges"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#16181c"/></svg>';
  }
  window.QR = { matrix: encode, svg: svg };

  // ---- Crew page ----
  var tool = document.getElementById('share-tool');
  if (!tool) return;
  var pageUrl = tool.dataset.pageUrl, googleUrl = tool.dataset.googleUrl, target = 'page';
  var box = document.getElementById('qr'), urlEl = tool.querySelector('[data-qr-url]');
  var note = tool.querySelector('[data-seg-note]'), status = tool.querySelector('[data-share-status]');
  var form = document.getElementById('asker'), nameEl = document.getElementById('ask-name');
  var phoneEl = document.getElementById('ask-phone'), msgEl = document.getElementById('ask-msg'), edited = false;
  var notes = {
    page: 'Recommended. Opens a page with the Google review button and a private "tell the owner" option.',
    google: 'Opens the Google review box directly. One less tap, but no private feedback option.'
  };
  var isApple = /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent);

  function link(src) { return target === 'google' ? googleUrl : pageUrl + '?src=' + src; }
  function message(src) {
    var name = nameEl.value.trim();
    return 'Hi' + (name ? ' ' + name : '') + ', thanks for calling Quan’s Towing today. If you have a minute, a quick Google review really helps a small local business:\n' +
      link(src) + '\n\nIf anything wasn’t right, call us at 306-961-2231 and we’ll make it right. – Quan’s Towing';
  }
  function say(t, ok) { status.textContent = t; status.classList.toggle('ok', !!ok); }
  function render() {
    box.innerHTML = svg(link('qr'));
    urlEl.textContent = link('qr').replace(/^https?:\/\//, '');
    note.textContent = notes[target];
    if (!edited) msgEl.value = message('sms');
  }

  tool.querySelectorAll('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      target = b.dataset.target;
      tool.querySelectorAll('.seg button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      render();
    });
  });
  nameEl.addEventListener('input', function () { if (!edited) msgEl.value = message('sms'); });
  msgEl.addEventListener('input', function () { edited = true; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var phone = phoneEl.value.replace(/[^\d+]/g, '');
    window.location.href = 'sms:' + phone + (isApple ? '&' : '?') + 'body=' + encodeURIComponent(msgEl.value);
  });
  tool.querySelector('[data-email]').addEventListener('click', function () {
    var body = edited ? msgEl.value : message('email');
    window.location.href = 'mailto:?subject=' + encodeURIComponent('Thanks from Quan’s Towing') + '&body=' + encodeURIComponent(body);
  });

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); ta.remove(); return Promise.resolve();
  }
  tool.querySelector('[data-copy]').addEventListener('click', function () {
    copy(link('copy')).then(function () { say('✓ Link copied. Paste it into any message.', true); }, function () { say('Couldn’t copy. Press and hold the link above instead.'); });
  });
  tool.querySelector('[data-share-link]').addEventListener('click', function () {
    var data = { title: 'Review Quan’s Towing', text: message('share').split('\n')[0], url: link('share') };
    if (navigator.share) navigator.share(data).catch(function () {});
    else copy(data.url).then(function () { say('✓ Sharing isn’t available here, so the link was copied instead.', true); });
  });

  var sheet = document.querySelector('[data-print-sheet]');
  tool.querySelector('[data-print]').addEventListener('click', function () {
    var logo = document.querySelector('.brand img').getAttribute('src');
    var code = svg(link('card')), card = '<div class="pcard"><img src="' + logo + '" alt="" width="160" height="63">' +
      '<strong>How did we do?</strong>' + code + '<span>Scan to leave a Google review<br>or tell the owner directly</span><b>306-961-2231</b></div>';
    sheet.innerHTML = new Array(7).join(card);
    document.documentElement.classList.add('printing');
    setTimeout(function () { window.print(); }, 150);
  });
  window.addEventListener('afterprint', function () { document.documentElement.classList.remove('printing'); });

  render();
})();
