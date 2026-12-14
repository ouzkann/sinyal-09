// Dünya: oda şeritleri, kapılar, kamera, ışık geçişleri. Çizim sırası presenter.js render'da.
// Her oda kendi şeridinde durur; odalar arası geçiş kapı yürüyüşü değil, şerit değişimidir
// (World.goRoom). Bağlantılar layout.js → graph.
(function (S9) {
  'use strict';

  const STRIPS = { A: ['vardiya'], B: ['hucre'], C: ['koridor'], D: ['yemek'] };

  const World = {
    strip: 'A',
    camX: 0,
    camTarget: 0,
    rooms: {},
    list: { A: [], B: [], C: [], D: [] },
    doors: [],
    entities: [],
    lighting: null,
    t: 0,

    init: function (progress) {
      let seed = 11;
      for (const s in STRIPS) {
        let x = 0;
        STRIPS[s].forEach((id) => {
          const R = S9.ROOMS[id];
          let L;
          R.id = id;
          R.strip = s;
          R.x0 = x;
          if (R.image) {
            // üretilmiş arka plan oyun ızgarasında (1 piksel = 1 birim): karakterlerle aynı piksel boyunda görünür
            L = S9.canvas(R.w, S9.H);
            const im = S9.IMG[R.image];
            if (im) {
              L.ctx.imageSmoothingEnabled = true;
              L.ctx.imageSmoothingQuality = 'high';
              L.ctx.drawImage(im, 0, 0, R.w, S9.H);
              L.ctx.imageSmoothingEnabled = false;
            }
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
    },

    // gömülü görseli (S9.IMAGES, data URL) ilk istekte yükler; yüklenene kadar null
    img: function (name) {
      const cache = this._imgs || (this._imgs = {});
      if (!cache[name] && S9.IMAGES[name]) {
        const im = new Image();
        im.src = S9.IMAGES[name];
        cache[name] = im;
      }
      return cache[name] && cache[name].complete ? cache[name] : null;
    },

    // odaya geçiş: şeridi değiştirir, kamerayı odanın soluna oturtur (kayma yok)
    goRoom: function (id) {
      const R = this.rooms[id];
      this.strip = R.strip;
      this.camX = this.camTarget = R.x0 - (R.camExtraL || 0);
    },

    stripWidth: function (s) {
      const L = this.list[s || this.strip],
        last = L[L.length - 1];
      return last.x0 + last.w;
    },

    roomAt: function (x, s) {
      const L = this.list[s || this.strip];
      for (const R of L) if (x >= R.x0 && x < R.x0 + R.w) return R;
      return L[L.length - 1];
    },

    // zeminin arka sınırı x'e göre değişebilir (R.inner.zones: [x0, x1, arka y]); yoksa genel sınır
    floorBack: function (x, s) {
      const R = this.roomAt(x, s ?? this.strip);
      if (!R || !R.inner) return S9.FLOOR_BACK;
      const lx = x - R.x0,
        inner = R.inner;
      for (const [a, b, y] of inner.zones) if (lx >= a && lx <= b) return y;
      return S9.FLOOR_BACK;
    },

    // yürünebilir y: o x'teki arka sınır ile ön sınır arası
    clampWalk: function (x, y) {
      return S9.clamp(y, this.floorBack(x), S9.FLOOR_FRONT);
    },

    // Hareket sınırı: kapalı kapılar ve şerit sonu duvarları geçilmez. Oda kendi yürüme aralığını
    // (R.walk: [sol, sağ]) verebilir; vermezse kenarlardan 24 birim içeride durulur.
    blockX: function (fromX, toX, st) {
      const L = this.list[this.strip],
        first = L[0],
        last = L[L.length - 1];
      let minX = first.x0 + (first.walk ? first.walk[0] : 24),
        maxX = last.x0 + (last.walk ? last.walk[1] : last.w - 24);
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
    },

    // Kapı: kilitliyken kırmızı lamba. Biri yaklaşınca amber yanıp söner, kilit açılır (kısa bekleme),
    // lamba yeşile döner ve ağır kanatlar yavaş başlayıp hızlanarak açılır; uzaklaşınca amber yanarak kapanır.
    // Yalnız görüntü: kilidin kendisi mantıktan okunur (d.locked).
    updateDoors: function (dt, player, st) {
      for (const d of this.doors) {
        if (d.strip !== this.strip) continue;
        const near = Math.abs(player.x - (d.x + 22)) < 44 && !d.locked(st),
          npcNear = S9.View.npcs.some(
            (e) => e.visible && e.strip === this.strip && Math.abs(e.x - (d.x + 22)) < 34,
          ),
          want = near || npcNear ? 1 : 0;
        if (want !== d.want) {
          d.want = want;
          d.wait = want ? 0.45 : 0;
          if (want) S9.audio && S9.audio.ui();
        }
        if (d.wait > 0) {
          d.wait -= dt; // kilit açılıyor: amber yanıp söner
          d.state = 'unlock';
          continue;
        }
        const before = d.open;
        d.vel = S9.clamp((d.vel || 0) + (want ? 1 : -1) * dt * 3.2, -1.4, 1.1); // ağır: yavaş başlar, hızlanır
        d.open = S9.clamp(d.open + d.vel * dt, 0, 1);
        if (d.open === 0 || d.open === 1) d.vel = 0;
        const moving = d.open !== before;
        if (moving && (before === 0 || before === 1)) {
          S9.audio && S9.audio.door();
          if (before === 0) d.dust = 1;
        }
        if (!moving && d.wasMoving) S9.audio && S9.audio.thunk();
        d.wasMoving = moving;
        d.moving = moving;
        d.dust = Math.max(0, (d.dust || 0) - dt * 0.9);
        d.state = d.locked(st) ? 'locked' : moving ? (want ? 'opening' : 'closing') : d.open > 0.99 ? 'open' : 'idle';
      }
    },

    updateCamera: function (dt, focusX) {
      const R = this.roomAt(focusX),
        E = S9.Depth.CAM_EXTRA, // yan duvar ve kapısı görünsün diye oda kenarını biraz aşar
        eL = R.camExtraL == null ? E : R.camExtraL,
        eR = R.camExtraR == null ? E : R.camExtraR,
        want = S9.clamp(focusX - S9.W / 2, R.x0 - eL, R.x0 + R.w - S9.W + eR);
      this.camTarget = want;
      this.camX += (want - this.camX) * Math.min(1, dt * 4.2);
      if (Math.abs(want - this.camX) < 0.3) this.camX = want;
    },

    drawRoomsBack: function (g, st) {
      const camX = Math.round(this.camX),
        L = this.list[this.strip],
        first = L[0],
        last = L[L.length - 1];
      // şerit uçlarının ötesi: yan duvarın altında ve üstünde zemin/tavan devam etsin diye odanın kopyası
      // Kamera oyuncuyu izlerken oda kenarını aşar: taşan yer odanın kenarının aynası (dikiş görünmez). Sol ve sağ uç ayrı aynalanır.
      g.save(); g.translate(first.x0 - camX, 0); g.scale(-1, 1); g.drawImage(first.layer.c, 0, 0, first.w, S9.H); g.restore();
      g.save(); g.translate(last.x0 + last.w - camX, 0); g.scale(-1, 1); g.drawImage(last.layer.c, -last.w, 0, last.w, S9.H); g.restore();
      for (const R of L) {
        const ox = R.x0 - camX;
        if (ox > S9.W || ox + R.w < 0) continue;
        g.drawImage(R.layer.c, ox, 0, R.w, S9.H);
        R.dyn && R.dyn(g, this.t, ox, st);
      }
      S9.Depth.drawFloorLines(g, L, camX);
      S9.Depth.drawUnderframe(g, L, camX);
      // Yemek odasında alt çelik kafes sıcak tonla yumuşatılır (ahşap oda, soğuk çelik bastırılır). Yalnız görüntü.
      const Y = this.rooms.yemek;
      if (Y && L.includes(Y)) {
        const yx = Y.x0 - camX;
        if (yx < S9.W && yx + Y.w > 0) {
          g.save(); g.globalAlpha = 0.4; g.fillStyle = '#4a2f1c';
          g.beginPath(); g.rect(Math.max(0, yx), 248, Math.min(S9.W, yx + Y.w) - Math.max(0, yx), 44); g.clip();
          g.fillRect(0, 248, S9.W, 44); g.restore();
        }
      }
    },

    // Ön plan: kameraya en yakın tavan boruları ve sarkan kablolar. Kamera kayınca arka plandan 1,35 kat hızlı kayar
    // (paralaks); karakterlerin önünde, tavan bandında (y<24) kalır, oynanış alanına girmez. Yalnız görüntü.
    drawForeground: function (g, camX, actors) {
      const PER = 118, K = 0.35;
      const ROWS = ['#101822', '#2a3a4b', '#1a2634', '#121b27', '#0c131c', '#070b11', '#04070b']; // boru: üstte ışık, altta gölge
      g.save();
      for (const R of this.list[this.strip]) {
        if (R === this.rooms.yemek) continue; // sıcak ahşap tavan: endüstriyel boru ve kablo çizilmez
        const ox = R.x0 - camX;
        if (ox > S9.W || ox + R.w < 0) continue;
        const sh = Math.round(ox * (1 + K)), lo = this.list[this.strip].length === 1 ? 0 : Math.max(0, ox), hi = this.list[this.strip].length === 1 ? S9.W : Math.min(S9.W, ox + R.w);
        g.beginPath(); g.rect(lo, 0, hi - lo, 24); g.clip();
        for (let r = 0; r < ROWS.length; r++) { g.fillStyle = ROWS[r]; g.fillRect(lo, r, hi - lo, 1); }
        const i0 = Math.floor((lo - sh) / PER) - 1, i1 = Math.ceil((hi - sh) / PER) + 1;
        for (let i = i0; i <= i1; i++) {
          const bx = sh + i * PER + ((i * 37) % 13);
          // kelepçe: boruyu saran koyu halka, sol kenarı ışıklı
          g.fillStyle = '#0a1018'; g.fillRect(bx, 0, 7, 9);
          g.fillStyle = '#2f4256'; g.fillRect(bx, 0, 1, 8); g.fillRect(bx, 8, 7, 1);
          g.fillStyle = '#04070b'; g.fillRect(bx + 6, 1, 1, 8);
          // sarkan kablo: iki kelepçe arası, 2 piksel kalın, üst kenarı ışıklı
          const bx2 = sh + (i + 1) * PER + (((i + 1) * 37) % 13), sag = 6 + (i & 1) * 4;
          for (let x = bx + 7; x < bx2; x++) {
            if (x < lo || x >= hi) continue;
            const f = (x - bx - 7) / (bx2 - bx - 7), y = 8 + Math.round(Math.sin(f * Math.PI) * sag);
            g.fillStyle = '#05080c'; g.fillRect(x, y + 1, 1, 2);
            g.fillStyle = '#334a60'; g.fillRect(x, y, 1, 1);
          }
        }
      }
      g.restore();
      this.drawFgPipes(g, camX, actors || []);
      this.drawStairBeam(g, camX, actors || []);
    },

    // Merdiven ağzının ön kirişi: inen/çıkan karakterin kesim çizgisi bu kirişin arkasında kalır (iniş sırasında belirir)
    drawStairBeam: function (g, camX, actors) {
      const K = this.rooms.koridor, S = K && K.stairs;
      if (!S) return;
      let sink = 0;
      for (const a of actors) if (a.sink > 0 && this.roomAt(a.x, a.strip) === K) sink = Math.max(sink, a.sink);
      if (sink <= 0) return;
      const a = Math.min(1, sink / 6), x = Math.round(K.x0 + S.x0 - camX) - 2, w = S.x1 - S.x0 + 4, y = S.lip - 2;
      g.save(); g.globalAlpha = a;
      g.fillStyle = '#0b121a'; g.fillRect(x, y, w, 4);
      g.fillStyle = '#2c3d50'; g.fillRect(x, y, w, 1);
      g.fillStyle = '#04070b'; g.fillRect(x, y + 3, w, 1);
      g.restore();
    },

    // Ön plan dikey borular: kameraya çok yakın, odanın iki kenarında; kamera kayınca arka plandan 1,35 kat hızlı kayar.
    // Önünden bir karakter geçerken (karakter borunun arkasında kalır) yumuşakça solar, geçince geri gelir. Yalnız görüntü.
    PIPES: [{ x: 11, w: 13, clamp: [60, 188, 244] }, { x: 489, w: 11, clamp: [30, 150, 222] }],
    drawFgPipes: function (g, camX, actors) {
      const K = 0.35, now = this.t, R = this.list[this.strip][0];
      if (!R || !actors) return;
      const ox = R.x0 - camX, sh = ox * K;
      const SHADE = ['#04070b', '#0d1520', '#1d2c3b', '#33475c', '#24364a', '#142030', '#0a111a', '#04070b'];
      R._fg = R._fg || this.PIPES.map(() => ({ a: 1, t: now }));
      this.PIPES.forEach((P, i) => {
        const st = R._fg[i];
        const hw = P.w / 2, cx = P.x + ox + sh + hw;
        let hedef = 1;
        for (const a of actors) {
          if (!a.visible || a.strip !== this.strip) continue;
          const d = Math.abs(a.x - camX - cx);
          // karakter boru genişliği + 10 birim içinde: tamamen solar; 22 birime kadar yumuşak geçiş
          const k = Math.min(1, Math.max(0, (d - (hw + 10)) / 12));
          hedef = Math.min(hedef, 0.16 + 0.84 * k * k * (3 - 2 * k));
        }
        const dt = Math.min(0.1, Math.max(0, now - st.t)); st.t = now;
        st.a += (hedef - st.a) * Math.min(1, dt * 7);
        const x0 = Math.round(P.x + ox + sh);
        if (x0 > S9.W || x0 + P.w < 0) return;
        g.save(); g.globalAlpha = 0.97 * st.a;
        for (let c = 0; c < P.w; c++) { g.fillStyle = SHADE[Math.min(SHADE.length - 1, Math.floor(c * SHADE.length / P.w))]; g.fillRect(x0 + c, 0, 1, S9.H); }
        for (const y of P.clamp) {                                      // kelepçe halkaları
          g.fillStyle = '#070c13'; g.fillRect(x0 - 2, y, P.w + 4, 9);
          g.fillStyle = '#3b5068'; g.fillRect(x0 - 2, y, 1, 8); g.fillRect(x0 - 2, y, P.w + 4, 1);
          g.fillStyle = '#04070b'; g.fillRect(x0 - 2, y + 8, P.w + 4, 1);
        }
        g.restore();
      });
    },

    // karakterlerin önüne çizilen oda parçaları (R.over). Şu an hiçbir oda tanımlamıyor; altyapı hazır.
    drawRoomsOver: function (g) {
      const camX = Math.round(this.camX);
      for (const R of this.list[this.strip]) R.over && R.over(g, R.x0 - camX);
    },

    // ön parçanın ayak hizası (R.overY): presenter bu hizanın önündeki karakterleri parçadan sonra çizer
    overY: function () {
      const R = this.list[this.strip].find((R) => R.over);
      return R ? R.overY : null;
    },

    // Işık üç geçişte uygulanır:
    //   'bg'   : oda yüzeyi (yön katmanlı pişirme), arka plan çizildikten sonra çarpılır,
    //   'front': karakterler ve yan duvarlar ayrı bir katmanda düz ışıkla çarpılır,
    //   'glow' : lamba parıltıları her şeyin üstüne eklenir.
    lightRooms: function (st, fn, only) {
      const camX = Math.round(this.camX),
        L = this.list[this.strip];
      if (only) {
        // tek bir odanın ışığı bütün ekrana
        const dyn = (only.dynLights ? only.dynLights(st, this.t) : []).map((Lt) =>
          Object.assign({}, Lt, { x: Lt.x + only.x0 }),
        );
        fn(only, camX, dyn, 0, S9.W);
        return;
      }
      // iki odanın ışık sınırı ekranda düz bir çizgi değil, aradaki duvarın ön kesitidir:
      // geçiş duvarın arkasında kalır, duvarın üstünde ve altında ışık basamağı görünmez
      const edge = (X) => {
        const gm = S9.Depth.geom({ X }, camX);
        return gm.side === 'left' ? S9.Depth.front(gm.xR) : gm.side === 'right' ? S9.Depth.front(gm.xL) : X - camX;
      };
      L.forEach((R, i) => {
        // şerit uçlarındaki odalar ekran kenarına kadar uzanır (ötesindeki kopya da aydınlansın)
        const x0 = i === 0 ? 0 : Math.max(0, Math.round(edge(R.x0))),
          x1 = i === L.length - 1 ? S9.W : Math.min(S9.W, Math.round(edge(R.x0 + R.w)));
        if (x1 <= x0) return;
        const dyn = (R.dynLights ? R.dynLights(st, this.t) : []).map((Lt) =>
          Object.assign({}, Lt, { x: Lt.x + R.x0 }),
        );
        fn(R, camX, dyn, x0, x1);
      });
    },

    drawLighting: function (g, st, mode, only) {
      const lt = this.lighting;
      this.lightRooms(
        st,
        (R, camX, dyn, x0, x1) => {
          g.save();
          g.beginPath();
          g.rect(x0, 0, x1 - x0, S9.H);
          g.clip();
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
        },
        only,
      );
    },

    // Ön katman: verilen çizim fonksiyonu saydam bir katmana çizilir, düz ışıkla çarpılır ve
    // yalnızca çizilen pikseller ana tuvale aktarılır (karakterlerin arkası görünmez).
    drawFrontLit: function (g, st, draw, only) {
      if (!this.front) {
        this.front = S9.canvas(S9.W * S9.RES, S9.H * S9.RES);
        this.frontLit = S9.canvas(S9.W * S9.RES, S9.H * S9.RES);
        [this.front.ctx, this.frontLit.ctx].forEach((c) => {
          c.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
          c.imageSmoothingEnabled = false;
        });
      }
      const A = this.front.ctx,
        B = this.frontLit.ctx;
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
    },
  };

  World.STRIPS = STRIPS;
  S9.World = World;
})(window.S9);
