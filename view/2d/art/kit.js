// Mekân kiti: duvar, tavan, zemin ve tekrar kullanılabilir endüstriyel parçalar.
// Odalar bu parçaları farklı düzen ve renklerle birleştirerek kendi karakterini kazanır.
(function (S9) {
  'use strict';
  const P = S9.PAL, p = S9.paint;
  const K = {};

  // ---- yapı ----
  K.wall = function (g, r, w, o) {
    o = o || {};
    const base = o.base || P.steel2, pw = o.panelW || 52, ph = o.panelH || 41;
    p.rect(g, 0, 36, w, 164, base);
    for (let y = 36; y < 196; y += ph) for (let x = (o.offset || 0) - pw; x < w; x += pw) {
      const hh = Math.min(ph, 196 - y);
      const tint = S9.shade(base, 0.94 + r() * 0.12);
      p.panel(g, r, x + 1, y + 1, pw - 2, hh - 2, { base: tint, rust: r() < (o.rustChance || 0.25) ? 2 : 0, grain: 0.08 });
    }
    // dikey taşıyıcı kolonlar
    if (o.columns) o.columns.forEach(cx => {
      p.rect(g, cx, 34, 10, 166, S9.shade(base, 0.8));
      p.rect(g, cx + 1, 34, 1, 166, S9.shade(base, 1.15));
      p.rect(g, cx + 9, 34, 1, 166, S9.shade(base, 0.55));
      for (let y = 44; y < 196; y += 24) { p.px(g, cx + 3, y, P.steel7); p.px(g, cx + 6, y, P.steel7); }
    });
    // süpürgelik
    p.rect(g, 0, 192, w, 8, S9.shade(base, 0.62));
    p.rect(g, 0, 192, w, 1, S9.shade(base, 1.1));
    p.streaks(g, r, 0, 150, w, 44, P.rust1, Math.floor(w / 24));
  };

  K.ceiling = function (g, r, w, o) {
    o = o || {};
    p.rect(g, 0, 0, w, 36, P.night);
    p.grain(g, r, 0, 0, w, 36, P.night, 0.05);
    // kirişler
    for (let x = 8; x < w; x += 96) {
      p.rect(g, x, 0, 18, 36, P.steel1);
      p.rect(g, x, 0, 1, 36, P.steel3);
      p.rect(g, x + 17, 0, 1, 36, P.ink);
      for (let y = 4; y < 34; y += 8) p.px(g, x + 4, y, P.steel4);
    }
    p.rect(g, 0, 33, w, 3, P.steel1);
    p.rect(g, 0, 36, w, 1, P.ink);
    // boru demetleri
    const pipes = o.pipes || [
      { y: 8, th: 5, col: P.steel5 }, { y: 15, th: 4, col: P.rust2 }, { y: 21, th: 6, col: P.steel4 }, { y: 29, th: 3, col: P.copper },
    ];
    pipes.forEach(pp => p.hpipe(g, r, 0, pp.y, w, pp.th, pp.col, { clampEvery: pp.clamp || 58 }));
  };

  K.floor = function (g, r, w, o) {
    o = o || {};
    const base = o.base || '#2f3946';
    // yürüme yüzeyi
    for (let y = 200; y < 241; y++) {
      const t = (y - 200) / 40;
      p.rect(g, 0, y, w, 1, S9.shade(base, 0.78 + t * 0.32));
    }
    // levha ekleri ve perçinler
    for (let x = 0; x < w; x += 64) {
      p.rect(g, x, 200, 1, 41, S9.shade(base, 0.6));
      for (let y = 204; y < 240; y += 9) p.px(g, x + 3, y, S9.shade(base, 1.3));
    }
    p.rect(g, 0, 218, w, 1, S9.shade(base, 0.7));
    p.grain(g, r, 0, 200, w, 40, base, 0.09);
    // aşınma lekeleri (ıslak zemin)
    for (let i = 0; i < w / 40; i++) {
      const x = r() * w, y = 206 + r() * 30, ww = 10 + r() * 30;
      for (let k = 0; k < ww; k++) if (r() < 0.6) p.px(g, x + k, y + (r() < 0.2 ? 1 : 0), S9.shade(base, 1.12));
    }
    // ön kenar dudağı
    p.rect(g, 0, 240, w, 2, S9.shade(base, 1.45));
    p.rect(g, 0, 242, w, 5, S9.shade(base, 0.85));
    for (let x = 0; x < w; x += 6) p.px(g, x, 244, S9.shade(base, 1.2));
    // alttaki taşıyıcı yapı
    p.rect(g, 0, 247, w, 41, P.ink);
    p.rect(g, 0, 247, w, 5, P.steel1);
    p.rect(g, 0, 252, w, 1, P.deep);
    for (let x = 30; x < w; x += 120) {
      p.rect(g, x, 252, 14, 36, P.steel1);
      p.rect(g, x, 252, 1, 36, P.steel3);
      p.rect(g, x + 13, 252, 1, 36, P.ink);
      p.line(g, x + 14, 258, x + 60, 286, 2, P.night);
      p.line(g, x, 258, x - 46, 286, 2, P.night);
    }
    p.rect(g, 0, 266, w, 2, P.night);
  };

  K.edgeWall = function (g, r, x, side) { // oda sonu kalın duvar
    p.rect(g, x, 0, 14, 247, P.steel1);
    p.rect(g, side === 'L' ? x + 13 : x, 0, 1, 247, P.ink);
    p.rect(g, side === 'L' ? x + 11 : x + 2, 36, 1, 160, P.steel3);
    p.grain(g, r, x, 0, 14, 247, P.steel1, 0.1);
  };

  // Kapı çerçevesi: geçiş kapıları oda kenarındadır; kapı kanatları dinamik çizilir.
  K.doorFrame = function (g, r, x, label) {
    p.rect(g, x - 4, 92, 52, 108, P.steel1);
    p.rrect(g, x - 2, 94, 48, 106, 6, P.steel4);
    p.rrect(g, x + 2, 98, 40, 102, 5, P.ink);
    p.rect(g, x - 2, 94, 48, 1, P.steel6);
    for (let y = 104; y < 196; y += 14) { p.px(g, x, y, P.steel7); p.px(g, x + 43, y, P.steel7); }
    // tehlike şeridi
    for (let i = 0; i < 40; i += 4) { p.rect(g, x + 2 + i, 196, 2, 3, P.warm2); p.rect(g, x + 4 + i, 196, 2, 3, P.ink); }
    if (label) p.sign(g, x + 22 - (p.textWidth(label) + 6) / 2, 80, label, { bg: P.steel1, fg: P.frost });
  };

  // ---- pencere ----
  K.window = function (g, r, x, y, w, h, o) {
    o = o || {};
    const fr = P.steel3, panes = o.panes || 3;
    p.rrect(g, x - 6, y - 6, w + 12, h + 12, 8, P.steel1);
    p.rrect(g, x - 4, y - 4, w + 8, h + 8, 7, fr);
    p.rect(g, x - 3, y - 4, w + 6, 1, P.steel6);
    p.rect(g, x - 4, y + h + 3, w + 8, 1, P.ink);
    g.clearRect(x, y, w, h);
    // kayıtlar (mullion)
    for (let i = 1; i < panes; i++) {
      const mx = x + Math.round(w * i / panes) - 2;
      p.rect(g, mx, y, 5, h, fr); p.rect(g, mx, y, 1, h, P.steel6); p.rect(g, mx + 4, y, 1, h, P.steel1);
    }
    const my = y + Math.round(h * 0.42);
    p.rect(g, x, my, w, 4, fr); p.rect(g, x, my, w, 1, P.steel6); p.rect(g, x, my + 3, w, 1, P.steel1);
    // buz sarkıtları
    for (let ix = x; ix < x + w; ix += 1 + Math.floor(r() * 3)) {
      const len = r() < 0.3 ? 2 + Math.floor(r() * 9) : Math.floor(r() * 3);
      for (let k = 0; k < len; k++) {
        g.globalAlpha = 0.95 - k / len * 0.5;
        p.px(g, ix, y + k, k === 0 ? P.white : P.frost);
      }
    }
    g.globalAlpha = 1;
    // köşelerde buzlanma (yarı saydam)
    for (let i = 0; i < w * h * 0.06; i++) {
      const fx = r(), fy = r();
      const edge = Math.min(fx, 1 - fx) * w * 0.25 + Math.min(fy, 1 - fy) * h * 0.4;
      if (edge > 6 * r()) continue;
      g.globalAlpha = 0.25 + r() * 0.35;
      p.px(g, x + fx * w, y + fy * h, P.frost);
    }
    g.globalAlpha = 1;
    // pervaz
    p.rect(g, x - 8, y + h + 6, w + 16, 4, P.steel4);
    p.rect(g, x - 8, y + h + 6, w + 16, 1, P.steel7);
    p.rect(g, x - 8, y + h + 9, w + 16, 1, P.ink);
    return { x, y, w, h };
  };

  // ---- mobilya ve ekipman ----
  K.radiator = function (g, r, x, y, n) {
    for (let i = 0; i < n; i++) {
      const fx = x + i * 7;
      p.rect(g, fx, y, 6, 36, P.steel6);
      p.rect(g, fx, y, 1, 36, P.steel8);
      p.rect(g, fx + 5, y, 1, 36, P.steel3);
      p.rect(g, fx + 1, y, 4, 2, P.steel8);
    }
    p.rect(g, x - 3, y + 4, n * 7 + 6, 3, P.steel5);
    p.rect(g, x - 3, y + 30, n * 7 + 6, 3, P.steel5);
    p.vpipe(g, r, x - 6, y + 4, 196 - y - 4, 3, P.steel5, { clampEvery: 0 });
    p.rect(g, x - 6, y + 30, 4, 3, P.steel4);
  };

  K.desk = function (g, r, x, y, w, o) {
    o = o || {};
    const top = o.top || P.steel5, body = o.body || '#3d4a47';
    p.rect(g, x, y, w, 4, top);
    p.rect(g, x, y, w, 1, S9.shade(top, 1.3));
    p.rect(g, x, y + 4, w, 1, P.ink);
    const h = 196 - y - 5;
    p.panel(g, r, x + 4, y + 5, Math.min(44, w * 0.4), h, { base: body, rivets: false });
    const dh = Math.floor(h / 3);
    for (let i = 0; i < 3; i++) {
      p.rect(g, x + 6, y + 6 + i * dh, Math.min(40, w * 0.4) - 4, 1, S9.shade(body, 0.6));
      p.rect(g, x + 12, y + 9 + i * dh, 12, 2, S9.shade(body, 1.35));
    }
    p.panel(g, r, x + w - 34, y + 5, 30, h, { base: body, rivets: false });
    p.rect(g, x + w - 8, y + 18, 2, 6, S9.shade(body, 1.4));
    p.rect(g, x + Math.min(48, w * 0.4) + 4, y + 5, w - Math.min(48, w * 0.4) - 38, 6, S9.shade(body, 0.5));
  };

  K.lamp = function (g, x, y, len) { // asılı abajur, x merkez, y tavandan iniş noktası
    p.rect(g, x, 36, 1, y - 36, P.steel1);
    p.rect(g, x - 1, y - 2, 3, 3, P.steel4);
    for (let i = 0; i < 6; i++) p.rect(g, x - 2 - i * 2, y + i, 5 + i * 4, 1, i < 2 ? P.steel6 : P.steel5);
    p.rect(g, x - 12, y + 6, 25, 1, P.steel3);
    p.rect(g, x - 3, y + 7, 7, 2, P.warm4);
  };

  K.wallLamp = function (g, x, y) { // kafesli duvar lambası
    p.rect(g, x - 4, y - 2, 9, 3, P.steel4);
    p.rrect(g, x - 3, y + 1, 7, 8, 3, P.warm3);
    p.rect(g, x - 1, y + 3, 3, 4, P.warm5);
    p.rect(g, x - 3, y + 4, 7, 1, P.steel3); p.rect(g, x, y + 1, 1, 8, P.steel3);
  };

  K.strip = function (g, x, y, w) { // floresan
    p.rect(g, x, y, w, 5, P.steel4);
    p.rect(g, x + 2, y + 5, w - 4, 2, '#d8eef0');
    p.rect(g, x, y, w, 1, P.steel6);
    p.rect(g, x + 6, 36, 1, y - 36, P.steel1); p.rect(g, x + w - 7, 36, 1, y - 36, P.steel1);
  };

  K.elecBox = function (g, r, x, y, w, h, leds) {
    p.panel(g, r, x, y, w, h, { base: P.steel4, rust: 1 });
    p.rect(g, x + w - 8, y + 4, 4, h - 8, P.steel2);
    (leds || []).forEach((c, i) => p.rect(g, x + w - 7, y + 6 + i * 5, 2, 2, c));
    p.rect(g, x + 4, y + h - 6, w - 14, 2, P.steel2);
    p.cable(g, x + 6, y + h, x + 6, 196, 0, P.ink, 2);
  };

  K.locker = function (g, r, x, y, w, h, col) {
    col = col || P.green2;
    p.panel(g, r, x, y, w, h, { base: col, rivets: false, rust: 2, rustCol: P.rust1 });
    p.rect(g, x + 4, y + 6, w - 8, 1, S9.shade(col, 0.55));
    for (let i = 0; i < 3; i++) p.rect(g, x + 6, y + 9 + i * 3, w - 12, 1, S9.shade(col, 0.5));
    for (let i = 0; i < 3; i++) p.rect(g, x + 6, y + h - 22 + i * 3, w - 12, 1, S9.shade(col, 0.5));
    p.rect(g, x + w - 7, y + h * 0.45, 2, 8, S9.shade(col, 1.4));
    p.rect(g, x + 2, y + h * 0.5, w - 4, 1, S9.shade(col, 0.7));
  };

  K.shelf = function (g, r, x, y, w, items) {
    p.rect(g, x, y, w, 3, P.steel5); p.rect(g, x, y, w, 1, P.steel7); p.rect(g, x, y + 3, w, 1, P.ink);
    p.rect(g, x + 3, y + 3, 2, 5, P.steel3); p.rect(g, x + w - 5, y + 3, 2, 5, P.steel3);
    let cx = x + 3;
    while (cx < x + w - 6) {
      const kind = r.pick(items || ['box', 'jar', 'book', 'can']);
      if (kind === 'box') { const bw = 8 + r.int(0, 6), bh = 6 + r.int(0, 5); p.panel(g, r, cx, y - bh, bw, bh, { base: r.pick(['#6b5a43', '#59503f', '#4a5560']), rivets: false, grain: 0.05 }); cx += bw + 1; }
      else if (kind === 'jar') { const c = r.pick(['#5f8a8c', '#8a7a4a', '#6a7f5a']); p.rect(g, cx, y - 7, 4, 7, c); p.rect(g, cx, y - 8, 4, 1, P.steel6); p.px(g, cx + 1, y - 5, S9.shade(c, 1.5)); cx += 5; }
      else if (kind === 'book') { for (let i = 0; i < r.int(2, 5); i++) { const bh = 7 + r.int(0, 3); p.rect(g, cx, y - bh, 2, bh, r.pick(['#7d3a2c', '#3d5a6b', '#6b6a3a', '#4a3a5a'])); cx += 2; } cx += 2; }
      else { p.rect(g, cx, y - 6, 5, 6, P.steel6); p.rect(g, cx, y - 6, 5, 1, P.steel8); cx += 6; }
    }
  };

  K.crate = function (g, r, x, y, w, h, col) {
    col = col || '#5d4b36';
    p.rect(g, x, y, w, h, col);
    p.grain(g, r, x, y, w, h, col, 0.15);
    p.rect(g, x, y, w, 1, S9.shade(col, 1.3)); p.rect(g, x, y + h - 1, w, 1, S9.shade(col, 0.5));
    p.rect(g, x, y, 1, h, S9.shade(col, 0.7)); p.rect(g, x + w - 1, y, 1, h, S9.shade(col, 0.6));
    p.line(g, x + 1, y + 1, x + w - 2, y + h - 2, 1, S9.shade(col, 0.75));
    p.rect(g, x + 2, y + (h >> 1), w - 4, 1, S9.shade(col, 0.8));
  };

  K.clockFace = function (g, x, y) { // akrep/yelkovan dinamik çizilir
    p.rrect(g, x - 9, y - 9, 19, 19, 8, P.steel1);
    p.rrect(g, x - 8, y - 8, 17, 17, 7, '#c9c4b4');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; p.px(g, Math.round(x + Math.sin(a) * 6.5), Math.round(y - Math.cos(a) * 6.5), P.steel2); }
  };
  K.clockHands = function (g, x, y, minutes) {
    const h = (minutes / 60) % 12, m = minutes % 60;
    p.line(g, x, y, x + Math.sin(h / 12 * Math.PI * 2) * 3.5, y - Math.cos(h / 12 * Math.PI * 2) * 3.5, 1, P.ink);
    p.line(g, x, y, x + Math.sin(m / 60 * Math.PI * 2) * 5.5, y - Math.cos(m / 60 * Math.PI * 2) * 5.5, 1, P.steel2);
    p.px(g, x, y, P.red2);
  };

  K.noticeBoard = function (g, r, x, y, w, h) {
    p.rect(g, x - 2, y - 2, w + 4, h + 4, P.wood1);
    p.rect(g, x - 2, y - 2, w + 4, 1, P.wood3);
    p.rect(g, x, y, w, h, '#7a6248');
    p.grain(g, r, x, y, w, h, '#7a6248', 0.2);
    for (let i = 0; i < 7; i++) {
      const pw = 8 + r.int(0, 8), ph = 9 + r.int(0, 8), px = x + 2 + r.int(0, w - pw - 4), py = y + 2 + r.int(0, h - ph - 4);
      const c = r.pick(['#e8e2d0', '#d9d2b8', '#efe6c4', '#cfd8de']);
      p.rect(g, px, py, pw, ph, c);
      for (let ly = py + 2; ly < py + ph - 1; ly += 2) p.rect(g, px + 1, ly, pw - 2 - r.int(0, 3), 1, S9.shade(c, 0.7));
      p.px(g, px + (pw >> 1), py, P.red2);
    }
  };

  K.cylinderCell = function (g, r, x, y, w, h, o) { // enerji hücresi gövdesi
    o = o || {};
    p.rect(g, x - 3, y + h, w + 6, 196 - y - h, P.steel2);
    p.rect(g, x - 3, y + h, w + 6, 1, P.steel6);
    for (let i = 0; i < w; i++) {
      const t = i / (w - 1);
      const k = t < 0.15 ? 1.25 : t < 0.35 ? 1.05 : t < 0.75 ? 0.85 : 0.62;
      p.rect(g, x + i, y, 1, h, S9.shade(o.col || P.steel4, k));
    }
    p.rrect(g, x - 2, y - 6, w + 4, 8, 3, P.steel5);
    p.rect(g, x - 2, y - 6, w + 4, 1, P.steel7);
    for (let yy = y + 8; yy < y + h; yy += 18) { p.rect(g, x, yy, w, 2, P.steel3); p.rect(g, x, yy, w, 1, P.steel6); }
    // cam pencere (çekirdek dinamik çizilir)
    const gx = x + 4, gy = y + 14, gw = w - 8, gh = h - 30;
    p.rect(g, gx - 1, gy - 1, gw + 2, gh + 2, P.ink);
    p.rect(g, gx, gy, gw, gh, '#14242a');
    return { gx, gy, gw, gh };
  };

  S9.KIT = K;
})(window.S9);

