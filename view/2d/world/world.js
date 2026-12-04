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
        let L;
        if (R.image) {
          // üretilmiş arka plan oyun ızgarasında (1 piksel = 1 birim): karakterlerle aynı piksel boyunda görünür
          L = S9.canvas(R.w, S9.H);
          const im = S9.IMG[R.image];
          if (im) { L.ctx.imageSmoothingEnabled = true; L.ctx.imageSmoothingQuality = 'high'; L.ctx.drawImage(im, 0, 0, R.w, S9.H); L.ctx.imageSmoothingEnabled = false; }
          R.props && R.props(L.ctx, S9.rng(seed++ * 977));
          R.windows = [];
        } else {
          L = S9.canvas(R.w, S9.H);
          R.paint(L.ctx, S9.rng(seed++ * 977), R.w);
        }
        R.layer = L;
        // Yön katmanlı ışık denemesi: şimdilik yalnızca vardiya odası. Adrese ?isik=eski eklenirse kapalı.
        R.normals = (S9.NORMAL_ROOMS.includes(id) && S9.normalLightOn()) ? S9.buildNormals(L.c, R.w, S9.H) : null;
        R.baked = S9.bakeLights(R.w, S9.H, R.lights, R.ambient, R.windows, R.normals);
        // düz ışık: karakterler ve öndeki yan duvarlar bununla aydınlanır (oda kabartması üzerlerine basılmasın)
        R.bakedFlat = R.normals ? S9.bakeLights(R.w, S9.H, R.lights, S9.rgb(S9.hex(R.ambient).map(c => c * S9.NM.flatAmb)), R.windows) : R.baked;
        // karşılaştırma için (L tuşu): oda yüzeyinde bugünkü ışık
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
    // kapılar: iki oda arasındaki yan duvarda (S9.Depth çizer). x+22 = sınır, hareket ve açılma buna göre.
    // kapı kilidi mantıktan okunur (S9.Director.canPass); görüntü kendi karar vermez
    const NAMES = { vardiya: 'VARDİYA', lab: 'LAB', koridor: 'KORİDOR', altgecit: 'ALT GEÇİT', hucre: 'HÜCRE', kazan: 'KAZAN' };
    const mk = (fromId, toId) => {
      const R = this.rooms[fromId], X = R.x0 + R.w;
      this.doors.push({ strip: R.strip, X, x: X - 22, open: 0, from: fromId, to: toId, labelTo: NAMES[toId], labelFrom: NAMES[fromId],
        locked: () => !S9.Director.canPass(fromId, toId) });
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

  // Kapı: kilitliyken kırmızı lamba. Biri yaklaşınca amber yanıp söner, kilit açılır (kısa bekleme),
  // lamba yeşile döner ve ağır kanatlar yavaş başlayıp hızlanarak açılır; uzaklaşınca amber yanarak kapanır.
  // Yalnız görüntü: kilidin kendisi mantıktan okunur (d.locked).
  World.updateDoors = function (dt, player, st) {
    for (const d of this.doors) {
      if (d.strip !== this.strip) continue;
      const near = Math.abs(player.x - (d.x + 22)) < 44 && !d.locked(st);
      const npcNear = S9.View.npcs.some(e => e.visible && e.strip === this.strip && Math.abs(e.x - (d.x + 22)) < 34);
      const want = near || npcNear ? 1 : 0;
      if (want !== d.want) { d.want = want; d.wait = want ? 0.45 : 0; if (want) S9.audio && S9.audio.ui(); }
      if (d.wait > 0) { d.wait -= dt; d.state = 'unlock'; continue; }      // kilit açılıyor: amber yanıp söner
      const before = d.open;
      d.vel = S9.clamp((d.vel || 0) + (want ? 1 : -1) * dt * 3.2, -1.4, 1.1);  // ağır: yavaş başlar, hızlanır
      d.open = S9.clamp(d.open + d.vel * dt, 0, 1);
      if (d.open === 0 || d.open === 1) d.vel = 0;
      const moving = d.open !== before;
      if (moving && (before === 0 || before === 1)) { S9.audio && S9.audio.door(); if (before === 0) d.dust = 1; }
      if (!moving && d.wasMoving) S9.audio && S9.audio.thunk();
      d.wasMoving = moving; d.moving = moving;
      d.dust = Math.max(0, (d.dust || 0) - dt * 0.9);
      d.state = d.locked(st) ? 'locked' : moving ? (want ? 'opening' : 'closing') : d.open > 0.99 ? 'open' : 'idle';
    }
  };

  World.updateCamera = function (dt, focusX) {
    if (this.cinematic) return;
    const R = this.roomAt(focusX);
    const E = S9.Depth.CAM_EXTRA; // yan duvar ve kapısı görünsün diye oda kenarını biraz aşar
    const eL = R.camExtraL == null ? E : R.camExtraL, eR = R.camExtraR == null ? E : R.camExtraR;
    const want = S9.clamp(focusX - S9.W / 2, R.x0 - eL, R.x0 + R.w - S9.W + eR);
    this.camTarget = want;
    this.camX += (want - this.camX) * Math.min(1, dt * 4.2);
    if (Math.abs(want - this.camX) < 0.3) this.camX = want;
  };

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
    const L = this.list[this.strip], first = L[0], last = L[L.length - 1];
    // kat uçlarının ötesi: yan duvarın altında ve üstünde zemin/tavan devam etsin diye odanın kopyası
    g.drawImage(first.layer.c, first.x0 - first.w - camX, 0, first.w, S9.H);
    g.drawImage(last.layer.c, last.x0 + last.w - camX, 0, last.w, S9.H);
    for (const R of L) {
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
      g.drawImage(R.layer.c, ox, 0, R.w, S9.H);
      R.dyn && R.dyn(g, this.t, ox, st);
    }
    S9.Depth.drawFloorLines(g, L, camX);
    S9.Depth.drawUnderframe(g, L, camX);
    const e = this.elev[this.strip];
    if (e) drawElevatorDoors(g, e.x, e.open, camX);
  };

  // Işık üç geçişte uygulanır:
  //   'bg'   : oda yüzeyi (yön katmanlı pişirme), arka plan çizildikten sonra çarpılır,
  //   'front': karakterler ve yan duvarlar ayrı bir katmanda düz ışıkla çarpılır,
  //   'glow' : lamba parıltıları her şeyin üstüne eklenir.
  World.lightRooms = function (st, fn, only) {
    const camX = Math.round(this.camX), L = this.list[this.strip];
    if (only) { // tek bir odanın ışığı bütün ekrana
      const dyn = (only.dynLights ? only.dynLights(st, this.t) : []).map(Lt => Object.assign({}, Lt, { x: Lt.x + only.x0 }));
      fn(only, camX, dyn, 0, S9.W); return;
    }
    // iki odanın ışık sınırı ekranda düz bir çizgi değil, aradaki duvarın ön kesitidir:
    // geçiş duvarın arkasında kalır, duvarın üstünde ve altında ışık basamağı görünmez
    const edge = (X) => {
      const gm = S9.Depth.geom({ X }, camX);
      return gm.side === 'left' ? S9.Depth.front(gm.xR) : gm.side === 'right' ? S9.Depth.front(gm.xL) : X - camX;
    };
    L.forEach((R, i) => {
      // kat uçlarındaki odalar ekran kenarına kadar uzanır (ötesindeki kopya da aydınlansın)
      const x0 = i === 0 ? 0 : Math.max(0, Math.round(edge(R.x0))), x1 = i === L.length - 1 ? S9.W : Math.min(S9.W, Math.round(edge(R.x0 + R.w)));
      if (x1 <= x0) return;
      const dyn = (R.dynLights ? R.dynLights(st, this.t) : []).map(Lt => Object.assign({}, Lt, { x: Lt.x + R.x0 }));
      fn(R, camX, dyn, x0, x1);
    });
  };

  World.drawLighting = function (g, st, mode, only) {
    const lt = this.lighting;
    this.lightRooms(st, (R, camX, dyn, x0, x1) => {
      g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, S9.H); g.clip();
      if (R.image && mode === 'bg') {
        // üretilmiş görselin ışığı kendi içinde: yalnızca hikâyedeki karartma uygulanır
        const dk = st.roomDark && st.roomDark[R.id] || 0;
        if (dk > 0) { g.globalCompositeOperation = 'multiply'; g.fillStyle = S9.rgb([255 * (1 - dk), 255 * (1 - dk * 0.92), 255 * (1 - dk * 0.8)]); g.fillRect(x0, 0, x1 - x0, S9.H); }
      } else if (mode === 'glow') {
        g.globalCompositeOperation = 'lighter';
        g.drawImage(lt.glowBuf(R, camX, dyn), 0, 0);
      } else {
        g.globalCompositeOperation = 'multiply';
        g.drawImage(lt.mulBuf(R, camX, dyn, st.roomDark && st.roomDark[R.id] || 0, mode === 'front' ? R.bakedFlat : R.baked), 0, 0);
      }
      g.restore();
    }, only);
  };

  // Ön katman: verilen çizim fonksiyonu saydam bir katmana çizilir, düz ışıkla çarpılır ve
  // yalnızca çizilen pikseller ana tuvale aktarılır (karakterlerin arkası görünmez).
  World.drawFrontLit = function (g, st, draw, only) {
    if (!this.front) {
      this.front = S9.canvas(S9.W * S9.RES, S9.H * S9.RES); this.frontLit = S9.canvas(S9.W * S9.RES, S9.H * S9.RES);
      [this.front.ctx, this.frontLit.ctx].forEach(c => { c.setTransform(S9.RES, 0, 0, S9.RES, 0, 0); c.imageSmoothingEnabled = false; });
    }
    const A = this.front.ctx, B = this.frontLit.ctx;
    A.clearRect(0, 0, S9.W, S9.H);
    draw(A);
    B.globalCompositeOperation = 'source-over';
    B.clearRect(0, 0, S9.W, S9.H);
    B.drawImage(this.front.c, 0, 0, S9.W, S9.H);
    this.drawLighting(B, st, 'front', only);
    B.globalCompositeOperation = 'destination-in';
    B.drawImage(this.front.c, 0, 0, S9.W, S9.H);
    B.globalCompositeOperation = 'source-over';
    g.drawImage(this.frontLit.c, 0, 0, S9.W, S9.H);
  };

  World.STRIPS = STRIPS;
  S9.World = World;
})(window.S9);

