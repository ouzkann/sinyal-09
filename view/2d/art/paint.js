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
  paint.line = function (g, x0, y0, x1, y1, w, col) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      const x = S9.lerp(x0, x1, i / n), y = S9.lerp(y0, y1, i / n);
      paint.rect(g, Math.round(x - w / 2), Math.round(y - w / 2), w, w, col);
    }
  };

  // Yuvarlatılmış köşeli dikdörtgen (kapı çerçeveleri, pencereler için).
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

