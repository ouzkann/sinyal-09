// Prosedürel piksel sanat fırçaları. Her şey 1 piksel çözünürlükte, kenar yumuşatma olmadan çizilir.
(function (S9) {
  'use strict';
  const P = S9.PAL;
  const paint = {};

  paint.rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  paint.px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };

  // Yüzey dokusu: taban rengin üstüne seyrek koyu/açık lekeler (kullanılmış metal hissi).
  paint.grain = function (g, r, x, y, w, h, base, amt) {
    amt = amt == null ? 0.12 : amt;
    const n = Math.floor(w * h * amt);
    for (let i = 0; i < n; i++) {
      const k = r() < 0.55 ? 0.86 + r() * 0.06 : 1.04 + r() * 0.05;
      paint.px(g, x + r() * w, y + r() * h, S9.shade(base, k));
    }
  };

  // Aşağı doğru akan pas / kir izleri.
  paint.streaks = function (g, r, x, y, w, h, col, count) {
    for (let i = 0; i < count; i++) {
      const sx = x + Math.floor(r() * w), len = 3 + Math.floor(r() * h * 0.6);
      const sy = y + Math.floor(r() * h * 0.3);
      for (let j = 0; j < len; j++) {
        if (r() < 0.18) continue;
        g.globalAlpha = 0.55 * (1 - j / len);
        paint.px(g, sx + (r() < 0.08 ? 1 : 0), sy + j, col);
      }
    }
    g.globalAlpha = 1;
  };

  // Perçinli metal panel: üst-sol ışık, alt-sağ gölge, ek yeri, doku.
  paint.panel = function (g, r, x, y, w, h, o) {
    o = o || {};
    const base = o.base || P.steel3;
    paint.rect(g, x, y, w, h, base);
    paint.grain(g, r, x, y, w, h, base, o.grain == null ? 0.1 : o.grain);
    paint.rect(g, x, y, w, 1, S9.shade(base, 1.18));
    paint.rect(g, x, y, 1, h, S9.shade(base, 1.1));
    paint.rect(g, x, y + h - 1, w, 1, S9.shade(base, 0.62));
    paint.rect(g, x + w - 1, y, 1, h, S9.shade(base, 0.72));
    if (o.rivets !== false) {
      const rc = S9.shade(base, 1.3), rs = S9.shade(base, 0.6);
      const pts = [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]];
      pts.forEach(([a, b]) => { paint.px(g, x + a, y + b, rc); paint.px(g, x + a + 1, y + b + 1, rs); });
    }
    if (o.rust) paint.streaks(g, r, x + 1, y + 1, w - 2, h - 2, o.rustCol || P.rust2, o.rust);
  };

  // Yatay boru: üst parlak çizgi, gövde, alt gölge, düzenli kelepçeler.
  paint.hpipe = function (g, r, x, y, len, th, col, o) {
    o = o || {};
    const c = S9.hex(col);
    for (let i = 0; i < th; i++) {
      const t = i / (th - 1 || 1);
      const k = t < 0.2 ? 1.35 : t < 0.45 ? 1.08 : t < 0.8 ? 0.85 : 0.6;
      paint.rect(g, x, y + i, len, 1, S9.shade(c, k));
    }
    // ince parlama noktaları
    for (let i = 0; i < len; i += 6 + Math.floor(r() * 10)) paint.px(g, x + i, y + 1, S9.shade(c, 1.6));
    paint.grain(g, r, x, y + 1, len, th - 2, col, 0.06);
    const step = o.clampEvery || 46;
    if (step > 0) for (let cx = x + 10 + Math.floor(r() * 12); cx < x + len - 4; cx += step) {
      paint.rect(g, cx, y - 1, 4, th + 2, S9.shade(P.steel5, 1));
      paint.rect(g, cx, y - 1, 4, 1, S9.shade(P.steel6, 1.15));
      paint.rect(g, cx + 3, y - 1, 1, th + 2, P.steel2);
      paint.px(g, cx + 1, y + (th >> 1), P.steel8);
    }
  };

  paint.vpipe = function (g, r, x, y, len, th, col, o) {
    o = o || {};
    const c = S9.hex(col);
    for (let i = 0; i < th; i++) {
      const t = i / (th - 1 || 1);
      const k = t < 0.2 ? 1.3 : t < 0.45 ? 1.06 : t < 0.8 ? 0.84 : 0.58;
      paint.rect(g, x + i, y, 1, len, S9.shade(c, k));
    }
    paint.grain(g, r, x + 1, y, th - 2, len, col, 0.06);
    const step = o.clampEvery || 40;
    if (step > 0) for (let cy = y + 8 + Math.floor(r() * 10); cy < y + len - 4; cy += step) {
      paint.rect(g, x - 1, cy, th + 2, 3, P.steel5);
      paint.rect(g, x - 1, cy, th + 2, 1, P.steel7);
      paint.rect(g, x - 1, cy + 2, th + 2, 1, P.steel2);
    }
  };

  // Çeyrek dirsek: (x,y) köşe noktası, yön: 'dr' = sağdan gelip aşağı iner vb.
  paint.elbow = function (g, x, y, th, col, dir) {
    const c = S9.hex(col);
    const R = th + 3;
    for (let a = 0; a <= 90; a += 2) {
      const rad = a * Math.PI / 180;
      for (let i = 0; i < th; i++) {
        const rr = R - i;
        const t = i / (th - 1 || 1);
        const k = t < 0.2 ? 1.3 : t < 0.45 ? 1.06 : t < 0.8 ? 0.84 : 0.6;
        let px, py;
        if (dir === 'rd') { px = x - R + Math.sin(rad) * rr; py = y + R - Math.cos(rad) * rr; }
        else if (dir === 'ld') { px = x + R - Math.sin(rad) * rr; py = y + R - Math.cos(rad) * rr; }
        else if (dir === 'ru') { px = x - R + Math.sin(rad) * rr; py = y - R + Math.cos(rad) * rr; }
        else { px = x + R - Math.sin(rad) * rr; py = y - R + Math.cos(rad) * rr; }
        paint.px(g, Math.round(px), Math.round(py), S9.shade(c, k));
      }
    }
  };

  // Sarkık kablo (zincir eğrisi yaklaşık).
  paint.cable = function (g, x0, y0, x1, y1, sag, col, th) {
    th = th || 1;
    const n = Math.max(2, Math.abs(x1 - x0) + Math.abs(y1 - y0));
    let lx = null, ly = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = S9.lerp(x0, x1, t), y = S9.lerp(y0, y1, t) + Math.sin(t * Math.PI) * sag;
      const X = Math.round(x), Y = Math.round(y);
      if (X === lx && Y === ly) continue;
      paint.rect(g, X, Y, 1, th, col);
      if (th > 1) paint.px(g, X, Y, S9.shade(col, 1.4));
      lx = X; ly = Y;
    }
  };

  paint.line = function (g, x0, y0, x1, y1, w, col) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      const x = S9.lerp(x0, x1, i / n), y = S9.lerp(y0, y1, i / n);
      paint.rect(g, Math.round(x - w / 2), Math.round(y - w / 2), w, w, col);
    }
  };

  // Yuvarlatılmış köşeli dikdörtgen (kapı çerçeveleri, pencereler için).
  paint.rrect = function (g, x, y, w, h, rad, col) {
    for (let j = 0; j < h; j++) {
      let inset = 0;
      if (j < rad) inset = rad - Math.round(Math.sqrt(rad * rad - (rad - j) * (rad - j)));
      else if (j >= h - rad) { const d = j - (h - rad - 1); inset = rad - Math.round(Math.sqrt(Math.max(0, rad * rad - d * d))); }
      paint.rect(g, x + inset, y + j, w - inset * 2, 1, col);
    }
  };

  // 3x5 piksel yazı (tabelalar için). Türkçe harfler noktalı/çengelli.
  const F = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101',
    L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
    R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010',
    Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111',
    '3': '110001010001110', '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001110', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000',
    ' ': '000000000000000', '/': '001001010100100',
  };
  const accents = { 'İ': ['I', [[1, -2]]], 'Ü': ['U', [[0, -2], [2, -2]]], 'Ö': ['O', [[0, -2], [2, -2]]],
    'Ş': ['S', [[1, 5]]], 'Ç': ['C', [[1, 5]]], 'Ğ': ['G', [[0, -2], [1, -1], [2, -2]]] };
  paint.text = function (g, str, x, y, col) {
    let cx = x;
    for (const ch of str.toLocaleUpperCase('tr-TR')) {
      let key = ch, extra = [];
      if (accents[ch]) { key = accents[ch][0]; extra = accents[ch][1]; }
      const m = F[key] || F[' '];
      for (let i = 0; i < 15; i++) if (m[i] === '1') paint.px(g, cx + (i % 3), y + Math.floor(i / 3), col);
      extra.forEach(([a, b]) => paint.px(g, cx + a, y + b, col));
      cx += 4;
    }
    return cx - x;
  };
  paint.textWidth = (s) => s.length * 4 - 1;

  // Tabela: koyu zemin, açık çerçeve, ortalanmış yazı.
  paint.sign = function (g, x, y, str, o) {
    o = o || {};
    const w = paint.textWidth(str) + 6, h = 11;
    paint.rect(g, x, y, w, h, o.bg || P.steel1);
    paint.rect(g, x, y, w, 1, o.edge || P.steel6);
    paint.rect(g, x, y + h - 1, w, 1, P.ink);
    paint.text(g, str, x + 3, y + 3, o.fg || P.frost);
    return w;
  };

  S9.paint = paint;
})(window.S9);

