// Dünya: kat şeritleri (A: laboratuvar katı, B: kazan katı), odalar, kapılar, asansör,
// kamera ve katmanlı çizim sırası.
//   dış dünya (paralaks) + kar → oda statik katmanı → oda hareketli ayrıntıları → kapılar
//   → karakterler (derinliğe göre sıralı) → ışık (çarpım + parıltı) → etkileşim işaretleri
(function (S9) {
  'use strict';
  const P = S9.PAL, p = S9.paint;

  const STRIPS = { A: ['vardiya', 'lab', 'koridor'], B: ['altgecit', 'hucre', 'kazan'] };

  const World = {
    strip: 'A', camX: 0, camTarget: 0, rooms: {}, list: { A: [], B: [] }, doors: [], entities: [],
    lighting: null, snow: null, outside: null, t: 0, cinematic: null,
  };

  World.init = function (progress) {
    let seed = 11;
    for (const s in STRIPS) {
      let x = 0;
      STRIPS[s].forEach(id => {
        const R = S9.ROOMS[id];
        R.id = id; R.strip = s; R.x0 = x;
        const L = S9.canvas(R.w, S9.H);
        R.paint(L.ctx, S9.rng(seed++ * 977), R.w);
        R.layer = L;
        // Yön katmanlı ışık denemesi: şimdilik yalnızca vardiya odası. Adrese ?isik=eski eklenirse kapalı.
        R.normals = (S9.NORMAL_ROOMS.includes(id) && S9.normalLightOn()) ? S9.buildNormals(L.c, R.w, S9.H) : null;
        R.baked = S9.bakeLights(R.w, S9.H, R.lights, R.ambient, R.windows, R.normals);
        // karşılaştırma için bugünkü ışık da hazırda tutulur (L tuşu)
        if (R.normals) R.bakedAlt = S9.bakeLights(R.w, S9.H, R.lights, R.ambient, R.windows);
        x += R.w;
        this.list[s].push(R);
        this.rooms[id] = R;
        progress && progress(id);
      });
    }
    this.outside = S9.paintOutside(1100, 120, 31);
    this.snow = new S9.Snow(140, 9);
    this.lighting = new S9.Lighting();
    // kapılar: sol odanın sağ kenarındaki çerçevede
    // kapı kilidi mantıktan okunur (S9.Director.canPass); görüntü kendi karar vermez
    const mk = (fromId, toId) => {
      const R = this.rooms[fromId];
      this.doors.push({ strip: R.strip, x: R.x0 + R.w - 48, open: 0, from: fromId, to: toId, locked: () => !S9.Director.canPass(fromId, toId) });
    };
    mk('vardiya', 'lab'); mk('lab', 'koridor'); mk('altgecit', 'hucre'); mk('hucre', 'kazan');
    this.elev = { A: { x: this.rooms.koridor.x0 + 530, open: 0 }, B: { x: this.rooms.altgecit.x0 + 30, open: 0 } };
  };

  World.stripWidth = function (s) { const L = this.list[s || this.strip]; const last = L[L.length - 1]; return last.x0 + last.w; };
  World.roomAt = function (x, s) {
    const L = this.list[s || this.strip];
    for (const R of L) if (x >= R.x0 && x < R.x0 + R.w) return R;
    return L[L.length - 1];
  };

  // Hareket sınırı: kapalı kapılar ve kat sonu duvarları geçilmez.
  World.blockX = function (fromX, toX, st) {
    const L = this.list[this.strip];
    let minX = L[0].x0 + 24, maxX = this.stripWidth() - 24;
    for (const d of this.doors) {
      if (d.strip !== this.strip) continue;
      const bx = d.x + 22; // kapı ortası
      const passable = d.open > 0.8 && !d.locked(st);
      if (!passable) {
        if (fromX <= bx) maxX = Math.min(maxX, bx - 12);
        else minX = Math.max(minX, bx + 12);
      }
    }
    return S9.clamp(toX, minX, maxX);
  };

  World.updateDoors = function (dt, player, st) {
    for (const d of this.doors) {
      if (d.strip !== this.strip) continue;
      const near = Math.abs(player.x - (d.x + 22)) < 44 && !d.locked(st);
      const npcNear = S9.View.npcs.some(e => e.visible && e.strip === this.strip && Math.abs(e.x - (d.x + 22)) < 34);
      const want = near || npcNear ? 1 : 0;
      if (want !== d.want) { d.want = want; S9.audio && S9.audio.door(); }
      d.open = S9.clamp(d.open + (want ? 2.6 : -2.2) * dt, 0, 1);
    }
  };

  World.updateCamera = function (dt, focusX) {
    if (this.cinematic) return;
    const R = this.roomAt(focusX);
    const want = S9.clamp(focusX - S9.W / 2, R.x0, R.x0 + R.w - S9.W);
    this.camTarget = want;
    this.camX += (want - this.camX) * Math.min(1, dt * 4.2);
    if (Math.abs(want - this.camX) < 0.3) this.camX = want;
  };

  function drawDoor(g, d, camX, st) {
    const x = Math.round(d.x - camX) + 2, y = 98, w = 40, h = 98;
    const o = S9.smooth(d.open);
    const half = w / 2, slide = Math.round(half * o * 0.95);
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#0b0f15'; g.fillRect(x, y, w, h);
    const leaf = (lx) => {
      p.rect(g, lx, y, half, h, P.steel4);
      p.rect(g, lx, y, half, 1, P.steel7);
      p.rect(g, lx, y, 1, h, P.steel6);
      p.rect(g, lx + half - 1, y, 1, h, P.steel1);
      p.rect(g, lx + 3, y + 20, half - 6, 18, P.steel2); // pencere
      p.rect(g, lx + 4, y + 21, half - 8, 16, '#24313f');
      p.px(g, lx + 5, y + 22, P.steel8);
      p.rect(g, lx + 3, y + 60, half - 6, 2, P.steel3);
      for (let i = 0; i < half; i += 4) p.rect(g, lx + i, y + h - 6, 2, 6, i % 8 ? P.ink : P.warm1);
    };
    leaf(x - slide); leaf(x + half + slide);
    g.restore();
    // durum lambası: kilitli kırmızı + yazı, açık yeşil
    const locked = d.locked(st);
    p.rect(g, x + w + 4, 120, 6, 10, P.steel2);
    p.rect(g, x + w + 5, 121, 4, 4, locked ? P.red2 : '#3fbf7f');
    p.rect(g, x + w + 5, 126, 4, 3, locked ? P.red1 : '#2a7a52');
  }

  function drawElevatorDoors(g, x, open, camX) {
    const X = Math.round(x - camX) + 6, y = 92, w = 68, h = 108, half = w / 2;
    const s = Math.round(half * S9.smooth(open) * 0.96);
    g.save(); g.beginPath(); g.rect(X, y, w, h); g.clip();
    // kabin içi
    p.rect(g, X, y, w, h, '#2b2620'); p.rect(g, X + 4, y + 6, w - 8, 2, P.warm3);
    p.rect(g, X, y + h - 8, w, 8, '#3a332a');
    for (let i = 0; i < 2; i++) {
      const lx = i === 0 ? X - s : X + half + s;
      p.rect(g, lx, y, half, h, P.steel5); p.rect(g, lx, y, half, 1, P.steel8);
      p.rect(g, lx + (i ? 0 : half - 1), y, 1, h, P.steel2);
      for (let yy = y + 8; yy < y + h; yy += 16) p.rect(g, lx + 3, yy, half - 6, 1, P.steel4);
    }
    g.restore();
  }

  World.drawRoomsBack = function (g, st) {
    const camX = Math.round(this.camX);
    for (const R of this.list[this.strip]) {
      const ox = R.x0 - camX;
      if (ox > S9.W || ox + R.w < 0) continue;
      if (R.windows) for (const w of R.windows) {
        const wx = ox + w.x;
        if (wx > S9.W || wx + w.w < 0) continue;
        g.save(); g.beginPath(); g.rect(wx, w.y, w.w, w.h); g.clip();
        const par = Math.round(-(R.x0 + w.x) * 0.25 - camX * 0.08) % 600;
        g.drawImage(this.outside.c, par - 20, w.y - 8);
        this.snow.draw(g, this.t, wx, w.y, w.w, w.h, camX, st.reduced);
        g.restore();
      }
      g.drawImage(R.layer.c, ox, 0);
      R.dyn && R.dyn(g, this.t, ox, st);
    }
    for (const d of this.doors) if (d.strip === this.strip) drawDoor(g, d, camX, st);
    const e = this.elev[this.strip];
    if (e) drawElevatorDoors(g, e.x, e.open, camX);
  };

  World.drawLighting = function (g, st) {
    const camX = Math.round(this.camX);
    // görünen her odanın ışığı ayrı birleştirilir (oda geçişinde iki oda birlikte görünür)
    for (const R of this.list[this.strip]) {
      const ox = R.x0 - camX;
      if (ox > S9.W || ox + R.w < 0) continue;
      g.save(); g.beginPath(); g.rect(Math.max(0, ox), 0, Math.min(S9.W, ox + R.w) - Math.max(0, ox), S9.H); g.clip();
      const dyn = (R.dynLights ? R.dynLights(st, this.t) : []).map(L => Object.assign({}, L, { x: L.x + R.x0 }));
      this.lighting.apply(g, R, camX, dyn, st.roomDark && st.roomDark[R.id] || 0);
      g.restore();
    }
  };

  World.STRIPS = STRIPS;
  S9.World = World;
})(window.S9);

