// Dünya: oda şeridi, kapılar, kamera, ışık geçişleri. Çizim sırası presenter.js render'da.
(function (S9) {
  'use strict';

  const STRIPS = { A: ['vardiya', 'son'] };   // şimdilik tek oda; kapının ötesi bölüm sonu

  const World = {
    strip: 'A', camX: 0, camTarget: 0, rooms: {}, list: { A: [] }, doors: [], entities: [],
    lighting: null, t: 0,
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
        } else {
          L = S9.canvas(R.w, S9.H);
          R.paint(L.ctx, S9.rng(seed++ * 977), R.w);
        }
        R.layer = L;
        R.baked = S9.bakeLights(R.w, S9.H, R.lights, R.ambient);
        x += R.w;
        this.list[s].push(R);
        this.rooms[id] = R;
        progress && progress(id);
      });
    }
    this.lighting = new S9.Lighting();
    // kapılar: iki oda arasındaki yan duvarda (S9.Depth çizer). x+22 = sınır, hareket ve açılma buna göre.
    // kapı kilidi mantıktan okunur (S9.Director.canPass); görüntü kendi karar vermez
    const NAMES = { vardiya: 'VARDİYA', son: 'LAB' };   // tabela hikâyedeki adı gösterir
    const mk = (fromId, toId, logicTo) => {
      const R = this.rooms[fromId], X = R.x0 + R.w;
      this.doors.push({ strip: R.strip, X, x: X - 22, open: 0, from: fromId, to: toId, labelTo: NAMES[toId], labelFrom: NAMES[fromId],
        locked: () => !S9.Director.canPass(fromId, logicTo || toId) });
    };
    mk('vardiya', 'son', 'lab');   // kilit mantıktaki vardiya→lab geçişinden okunur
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
    const R = this.roomAt(focusX);
    const E = S9.Depth.CAM_EXTRA; // yan duvar ve kapısı görünsün diye oda kenarını biraz aşar
    const eL = R.camExtraL == null ? E : R.camExtraL, eR = R.camExtraR == null ? E : R.camExtraR;
    const want = S9.clamp(focusX - S9.W / 2, R.x0 - eL, R.x0 + R.w - S9.W + eR);
    this.camTarget = want;
    this.camX += (want - this.camX) * Math.min(1, dt * 4.2);
    if (Math.abs(want - this.camX) < 0.3) this.camX = want;
  };

  World.drawRoomsBack = function (g, st) {
    const camX = Math.round(this.camX);
    const L = this.list[this.strip], first = L[0], last = L[L.length - 1];
    // kat uçlarının ötesi: yan duvarın altında ve üstünde zemin/tavan devam etsin diye odanın kopyası
    g.drawImage(first.layer.c, first.x0 - first.w - camX, 0, first.w, S9.H);
    g.drawImage(last.layer.c, last.x0 + last.w - camX, 0, last.w, S9.H);
    for (const R of L) {
      const ox = R.x0 - camX;
      if (ox > S9.W || ox + R.w < 0) continue;
      g.drawImage(R.layer.c, ox, 0, R.w, S9.H);
      R.dyn && R.dyn(g, this.t, ox, st);
    }
    S9.Depth.drawFloorLines(g, L, camX);
    S9.Depth.drawUnderframe(g, L, camX);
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
      } else if (mode === 'glow') {
        g.globalCompositeOperation = 'lighter';
        g.drawImage(lt.glowBuf(R, camX, dyn), 0, 0);
      } else {
        g.globalCompositeOperation = 'multiply';
        g.drawImage(lt.mulBuf(R, camX, dyn), 0, 0);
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

