// Sırttan ve önden karakter görünümleri (GORSEL_TEKNIKLER §13). Görsel şeritler yalnız yandan
// bakıyor; masada çalışan (sırtı dönük) ya da merdivenden çıkan (önden) karakter için kodla çizilir.
//   - Çizim ölçeği Q = 1,8: odada karakterler ≈1,7–1,9 kat göründüğü için 1:1 piksel kalsın diye
//     kare doğal boyunda (Q ölçeğinde) çizilir, sonra istenen boya en yakın komşuyla indirilir.
//   - Her karakter ayrı siluet: boy, omuz, saç/bere/kulaklık/at kuyruğu/topuz/sırt çantası.
//   - Kareler: idle (1), walk (4), work (2: kollar masada, sırayla).
// Yandan görünen karakterle aynı arayüz: draw(g, anim, t, x, y, faceLeft, fps). Sırt/ön simetrik
// olduğu için faceLeft yok sayılır.
(function (S9) {
  'use strict';
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const Q = 1.8; // çizim ölçeği
  const NW = Math.round(46 * Q), // doğal kare eni
    PIV = Math.round(23 * Q); // ayak ortası (kare içinde x)

  // Karakter tarifleri. H: ayaktan saça boy (birim), sw: omuz yarı eni. Renkler kıyafetin sırttan
  // görünen ana tonları; gölge ve ışık tonları bunlardan türetilir.
  //   bun: topuz · phones: kulaklık · tail: at kuyruğu · beanie: örgü bere · pack: sırt çantası
  const LOOKS = {
    player: {
      H: 56,
      sw: 8,
      hair: '#5a3a28',
      skin: '#c08a62',
      jacket: '#d29a2a',
      scarf: '#a8323a',
      pants: '#46362e',
      boots: '#7a5a3a',
      glove: '#2a2630',
      stripe: '#d8d4c8',
      bun: true,
      pack: '#5b6240',
    },
    burak: {
      H: 56,
      sw: 7,
      hair: '#17151a',
      skin: '#a8754f',
      jacket: '#7fc21c',
      scarf: '#27575f',
      pants: '#1f2024',
      boots: '#2c3340',
      glove: '#22222a',
      stripe: '#9aa0a8',
      phones: true,
      pack: '#5a6068',
    },
    selin: {
      H: 55,
      sw: 7,
      hair: '#5a3a2a',
      skin: '#c08a62',
      jacket: '#6a6d4f',
      scarf: '#5f7040',
      pants: '#4a4d58',
      boots: '#6a4630',
      glove: '#2a2a2a',
      stripe: '#a0522d',
    },
    elif: {
      H: 55,
      sw: 7,
      hair: '#4a3426',
      skin: '#cf9a74',
      jacket: '#d9dde6',
      scarf: '#a99bc2',
      pants: '#3a3d46',
      boots: '#1a1c22',
      glove: '#1e2230',
      stripe: '#8b8f98',
      bun: true,
    },
    hasan: {
      H: 56,
      sw: 10, // geniş omuz
      hair: '#9a9ca4',
      skin: '#b98a68',
      jacket: '#2f4268',
      scarf: '#8b8e96',
      pants: '#6a6e73',
      boots: '#5a3e28',
      glove: '#3a2a22',
      stripe: '#7a5030',
      beanie: '#9a2f2c',
    },
  };

  // front: önden görünüm (yüz, göğüs fermuarı, çanta askıları); değilse sırttan
  function BackSprite(id, front) {
    this.front = !!front;
    this.d = Object.assign({ id }, LOOKS[id]);
    this.heightU = this.d.H + 2;
    this.nat = {}; // doğal boy kareler
    this.cache = {}; // ekran boyuna indirilmiş kareler
    this.pal = {};
    for (const k of ['hair', 'skin', 'jacket', 'scarf', 'pants', 'boots', 'glove', 'stripe', 'beanie', 'pack'])
      if (this.d[k]) this.pal[k] = hex(this.d[k]);
  }

  const dark = (c, k) => mix(c, [8, 10, 18], k), // gölge: soğuk koyuya
    light = (c, k) => mix(c, [255, 244, 224], k); // ışık: sıcak açığa

  // piksel başına sabit küçük gürültü (kumaş dokusu): -0,5..0,5
  const grain = (x, y) => {
    let h = (x * 374761393 + y * 668265263 + 17) >>> 0;
    h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) & 255) / 255 - 0.5;
  };

  // Doğal boyda (Q ölçeğinde) bir kare: anim + kare no. Koordinatlar tasarım birimi; x ayak ortasından,
  // y tepeden (0) aşağı.
  BackSprite.prototype.native = function (anim, fi) {
    const key = anim + fi;
    if (this.nat[key]) return this.nat[key];
    const front = this.front,
      d = this.d,
      P = this.pal,
      H = d.H,
      sw = d.sw,
      W = NW,
      NH = Math.round(H * Q) + 2,
      buf = new Array(W * NH).fill(null),
      put = (x, y, c) => {
        x = Math.round(x);
        y = Math.round(y);
        if (x < 0 || y < 0 || x >= W || y >= NH || !c) return;
        const n = grain(x, y) * 9;
        buf[y * W + x] = [c[0] + n, c[1] + n, c[2] + n * 1.1];
      },
      q = (v) => Math.round(v * Q),
      // tasarım biriminde dikdörtgen → doğal ızgarada piksel dolgusu
      rect = (x, y, w, h, c) => {
        const x0 = q(x),
          x1 = q(x + w),
          y0 = q(y),
          y1 = q(y + h);
        for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) put(PIV + xx, 1 + yy, c);
      },
      walk = anim === 'walk',
      work = anim === 'work',
      step = walk ? fi % 4 : -1,
      bob = walk && (step === 1 || step === 3) ? -1 : 0, // adım arası gövde bir birim iner
      liftL = step === 0 ? 2 : 0, // kalkan ayak
      liftR = step === 2 ? 2 : 0,
      swing = step === 0 ? 1 : step === 2 ? -1 : 0, // kol salınımı
      headY = 2 + bob,
      PANTS = P.pants,
      JACKET = P.jacket,
      hipY = H - 19 + bob,
      // bacak: x sol kenar, lift kalkma, side -1 sol / +1 sağ (iç taraf gölgeli)
      leg = (x, lift, side) => {
        const len = H - 6 - hipY - lift;
        rect(x, hipY, 6, len, PANTS);
        rect(x + (side < 0 ? 4 : 0), hipY, 2, len, dark(PANTS, 0.3)); // iç kenar gölgesi
        rect(x + (side < 0 ? 0 : 5), hipY + 1, 1, len - 1, light(PANTS, 0.14)); // dış kenar ışığı
        rect(x + (side < 0 ? 0 : 1), hipY + 1, 5, 4, dark(PANTS, 0.1)); // ceket eteğinin gölgesi
        rect(x + (side < 0 ? 0 : 1), hipY + 1, 5, 1, light(PANTS, 0.16));
        rect(x + (side < 0 ? 0 : 1), hipY + 5, 5, 1, dark(PANTS, 0.4)); // kalça kıvrımı
        if (len > 9) {
          rect(x + 1, hipY + 8, 4, 3, dark(PANTS, 0.16)); // diz arkası
          rect(x + 1, hipY + 8, 4, 1, light(PANTS, 0.08));
        }
        rect(x, hipY + len - 2, 6, 2, dark(PANTS, 0.22)); // paça
        const by = H - 6 - lift,
          BOOT = P.boots;
        rect(x - 1, by, 8, 2, [150, 134, 104]); // bot konçu (kürk/kumaş)
        rect(x - 1, by + 1, 8, 1, dark([150, 134, 104], 0.25));
        rect(x - 1, by + 2, 8, 2, BOOT);
        rect(x, by + 2, 3, 1, light(BOOT, 0.3));
        rect(x + 4, by + 3, 2, 2, dark(BOOT, 0.25));
        rect(x - 1, H - 2 - lift, 8, 2, dark(BOOT, 0.6)); // taban
        rect(x + (side < 0 ? -1 : 5), H - 2 - lift, 2, 1, dark(BOOT, 0.75)); // topuk
      };
    leg(-8, liftL, -1);
    leg(2, liftR, 1);

    // ---- gövde (mont): omuzlar yuvarlak, bel hafif içeri, etek biraz açılır
    const top = headY + 12,
      len = hipY - top + 4;
    for (let r = 0; r < len; r++) {
      const v = r / len;
      let half =
        sw + (v < 0.08 ? -2 : v < 0.16 ? -1 : 0) - (v > 0.2 && v < 0.8 ? Math.round(v * 3.4) : 0) + (v > 0.84 ? 1 : 0);
      const x0 = -half,
        w = half * 2;
      let base = v > 0.55 ? dark(JACKET, 0.1) : JACKET;
      if (v > 0.5 && (r * 7) % 5 === 0) base = dark(base, 0.1); // alt yarıda kapitone dikiş izleri
      for (let i = 0; i < w; i++) {
        let c = base;
        if (i < 2) c = dark(base, 0.26);
        else if (i < 4) c = dark(base, 0.1);
        else if (i > w - 3) c = light(base, 0.14); // ışık sağdan
        rect(x0 + i, top + r, 1, 1, c);
      }
    }
    rect(3 - sw, top, sw * 2 - 6, 1, light(JACKET, 0.34)); // omuz üstü parıltısı
    rect(2 - sw, top + 4, sw * 2 - 4, 1, dark(JACKET, 0.3)); // omuz dikişi
    rect(0, top + 5, 1, len - 12, front ? light(JACKET, 0.28) : dark(JACKET, 0.32)); // önde fermuar, arkada dikiş
    rect(3 - sw, top + len - 8, sw * 2 - 6, 2, [26, 26, 34]); // kemer
    rect(-1, top + len - 8, 2, 2, [120, 120, 130]); // toka
    rect(1 - sw, top + len - 3, sw * 2 - 2, 1, dark(JACKET, 0.34)); // etek kenarı

    // ---- kollar
    const armY = top + 1,
      armLen = Math.round(len * 0.68),
      // side -1 sol / +1 sağ; dy: salınımda kolun yukarı/aşağı kayması; raise: çalışırken el yüksekliği
      arm = (side, dy, raise) => {
        const ax = side < 0 ? -sw - 3 : sw;
        if (work) {
          // masada çalışma: kol öne bükülü, yalnız üst kısım ve el görünür; eller sırayla kalkar
          const y = armY + 1,
            l = 9 + raise;
          rect(ax + (side < 0 ? 1 : -1), y, 3, l, dark(JACKET, 0.16));
          rect(ax + (side < 0 ? 1 : 0), y, 1, l, light(JACKET, 0.05));
          rect(ax, y + l - 2, 4, 3, dark(JACKET, 0.3)); // kol ağzı
          rect(ax + (side < 0 ? 1 : 0), y + l + 1, 3, 3, P.glove);
          rect(ax + 1, y + l + 1, 1, 1, [90, 90, 104]);
        } else {
          rect(ax, armY + dy, 3, armLen, dark(JACKET, side < 0 ? 0.26 : 0.1));
          rect(ax + (side < 0 ? 0 : 2), armY + dy, 1, armLen, side < 0 ? dark(JACKET, 0.4) : light(JACKET, 0.12));
          rect(ax, armY + dy + Math.round(armLen * 0.5), 3, 1, dark(JACKET, 0.35)); // dirsek kırışığı
          if (P.stripe) rect(ax, armY + dy + 5, 3, 2, P.stripe); // reflektör şerit
          rect(ax, armY + dy + armLen - 2, 3, 2, dark(JACKET, 0.4)); // kol ağzı
          rect(ax, armY + dy + armLen, 3, 4, P.glove);
          rect(ax + (side < 0 ? 0 : 2), armY + dy + armLen + 1, 1, 2, [96, 96, 110]);
        }
      };
    arm(-1, swing, work ? (fi % 2) * 2 : 0);
    arm(1, -swing, work ? ((fi + 1) % 2) * 2 : 0);

    // ---- sırt çantası: önden askıları, arkadan çantanın kendisi
    if (P.pack && front) {
      const STRAP = [44, 46, 36];
      rect(-5, top + 1, 2, 12, STRAP);
      rect(3, top + 1, 2, 12, STRAP);
      rect(-5, top + 10, 10, 1, STRAP); // göğüs kayışı
      rect(-5, top + 10, 2, 2, [140, 140, 130]);
    }
    if (P.pack && !front) {
      const C = P.pack,
        y = top + 1,
        h = len - 4;
      rect(-8, y, 16, h, C);
      rect(-8, y, 16, 3, light(C, 0.22)); // kapak
      rect(-8, y + 3, 16, 1, dark(C, 0.35));
      rect(-8, y, 1, h, dark(C, 0.34));
      rect(7, y, 1, h, dark(C, 0.28));
      rect(6, y + 1, 1, h - 2, light(C, 0.1));
      rect(-6, y + 9, 12, h - 11, dark(C, 0.22)); // ön cep
      rect(-6, y + 9, 12, 1, light(C, 0.2));
      rect(-6, y + h - 3, 12, 1, dark(C, 0.4));
      rect(-1, y + 3, 2, 6, [64, 62, 54]); // kapak kayışı
      rect(-1, y + 7, 2, 2, [150, 146, 130]); // toka
      rect(-4, y + 12, 3, 4, dark(C, 0.1)); // cep ağızları
      rect(1, y + 12, 3, 4, dark(C, 0.1));
      rect(-9, y + 4, 1, h - 6, [40, 44, 32]); // yan askılar
      rect(8, y + 4, 1, h - 6, [40, 44, 32]);
      rect(-8, y + h - 3, 16, 3, dark(C, 0.5)); // taban
    }

    // ---- atkı (boyun)
    const SCARF = P.scarf;
    rect(-7, headY + 10, 14, 5, SCARF);
    rect(-7, headY + 10, 14, 1, light(SCARF, 0.26));
    rect(-7, headY + 14, 14, 1, dark(SCARF, 0.34));
    rect(-6, headY + 12, 12, 1, dark(SCARF, 0.2));
    rect(-3, headY + 11, 1, 3, dark(SCARF, 0.25)); // kıvrımlar
    rect(2, headY + 10, 1, 4, light(SCARF, 0.16));
    rect(-7, headY + 11, 1, 3, dark(SCARF, 0.3));

    // ---- baş: saç kütlesi (satır satır en), parıltılar, tutamlar
    const HAIR = P.hair,
      hy = headY,
      ROWS = [6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 10, 8];
    for (let r = 0; r < ROWS.length; r++) rect(-ROWS[r] / 2, hy + r, ROWS[r], 1, HAIR);
    rect(-4, hy + 1, 3, 1, light(HAIR, 0.3));
    rect(0, hy + 2, 5, 1, light(HAIR, 0.2));
    rect(-5, hy + 3, 2, 1, light(HAIR, 0.12));
    for (const [x, y, h] of [
      [-3, 3, 5],
      [-1, 4, 6],
      [2, 3, 5],
      [4, 4, 4],
      [-5, 5, 3],
    ])
      rect(x, hy + y, 1, h, dark(HAIR, 0.22)); // tutam araları
    rect(-6, hy + 3, 1, 7, dark(HAIR, 0.34)); // yanlar
    rect(5, hy + 3, 1, 7, dark(HAIR, 0.14));
    rect(-4, hy + 9, 8, 1, dark(HAIR, 0.3)); // ense çizgisi
    rect(-2, hy + 11, 4, 2, dark(P.skin, 0.1)); // ense (boyun)

    // ---- önden: yüz (bere varsa yüz daha aşağıda başlar, altı sakal)
    if (front) {
      const fy = d.beanie ? hy + 7 : hy + 4;
      rect(-4, fy, 8, d.beanie ? 5 : 7, P.skin);
      rect(-4, fy, 8, 1, dark(P.skin, 0.16)); // saç/bere gölgesi
      rect(-4, fy + 3, 1, 3, dark(P.skin, 0.1));
      rect(3, fy + 2, 1, 3, light(P.skin, 0.1));
      const ey = fy + (d.beanie ? 1 : 2);
      rect(-3, ey, 2, 1, [34, 26, 30]); // gözler
      rect(1, ey, 2, 1, [34, 26, 30]);
      rect(-3, ey - 1, 2, 1, dark(P.hair, 0.15)); // kaşlar
      rect(1, ey - 1, 2, 1, dark(P.hair, 0.15));
      rect(-1, ey + 2, 2, 1, dark(P.skin, 0.28)); // burun
      rect(-1, ey + 4, 2, 1, mix(P.skin, [150, 70, 70], 0.4)); // ağız
      if (d.beanie) rect(-4, fy + 3, 8, 3, [196, 198, 206]); // ak sakal
      rect(-6, hy + 9, 12, 1, P.scarf); // atkının üst kenarı çeneyi örter
    }

    // ---- örgü bere (Hasan): dokulu satırlar, dikey örgü izleri, kıvrık kenar, ponpon; altında gri saç
    if (d.beanie) {
      const B = P.beanie;
      for (let r = 0; r < 6; r++) {
        const w = [8, 11, 12, 12, 12, 12][r];
        rect(-w / 2, hy + r - 1, w, 1, r % 2 ? dark(B, 0.18) : light(B, 0.04));
      }
      for (let x = -5; x < 6; x += 2) rect(x, hy, 1, 5, dark(B, 0.2));
      rect(-6, hy + 5, 12, 2, light(B, 0.14)); // kıvrık kenar
      rect(-6, hy + 6, 12, 1, dark(B, 0.34));
      rect(-2, hy - 2, 4, 1, B); // ponpon
      rect(-1, hy - 3, 2, 1, light(B, 0.2));
      rect(-6, hy + 7, 12, 1, P.hair);
      rect(-5, hy + 8, 2, 2, light(P.hair, 0.18));
      rect(3, hy + 8, 2, 2, dark(P.hair, 0.2));
    }
    // ---- topuz (oyuncu, Elif): kırmızı saç bağıyla
    if (d.bun) {
      rect(-3, hy - 2, 6, 5, HAIR);
      rect(-2, hy - 2, 2, 1, light(HAIR, 0.34));
      rect(-3, hy + 1, 1, 2, dark(HAIR, 0.3));
      rect(-3, hy + 2, 6, 1, dark(HAIR, 0.38));
      rect(-1, hy + 3, 2, 1, [160, 64, 64]);
    }
    // ---- at kuyruğu (Selin, yalnız sırttan): sarı toka, yürürken kolla birlikte sallanır
    if (d.tail && !front) {
      const sx = walk ? swing : 0;
      rect(-1, hy + 3, 3, 2, [200, 154, 62]);
      rect(-1 + sx, hy + 5, 3, 8, HAIR);
      rect(sx, hy + 12, 2, 5, dark(HAIR, 0.1));
      rect(sx, hy + 5, 1, 8, light(HAIR, 0.2));
      rect(1 + sx, hy + 6, 1, 7, dark(HAIR, 0.3));
    }
    // ---- kulaklık (Burak): iki kap ve baş bandı
    if (d.phones) {
      const C = [34, 36, 44];
      rect(-7, hy + 3, 2, 6, C);
      rect(5, hy + 3, 2, 6, C);
      rect(-6, hy + 4, 1, 4, [96, 102, 118]);
      rect(5, hy + 4, 1, 4, [96, 102, 118]);
      rect(-6, hy, 12, 1, C);
      rect(-5, hy - 1, 10, 1, C);
      rect(-6, hy + 1, 1, 3, C);
      rect(5, hy + 1, 1, 3, C);
    }
    if (d.id === 'hasan') rect(-6, hy + 9, 12, 1, dark(P.hair, 0.15)); // bere altı saçın ense çizgisi

    // ---- köşe yuvarlama: merdiven gibi duran dış köşe pikselleri silinir (siluet yumuşar)
    {
      const at = (x, y) => x >= 0 && y >= 0 && x < W && y < NH && !!buf[y * W + x],
        drop = [];
      for (let y = 0; y < NH; y++)
        for (let x = 0; x < W; x++)
          if (at(x, y))
            for (const [dx, dy] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ])
              if (
                !at(x + dx, y) &&
                !at(x, y + dy) &&
                at(x - dx, y) &&
                at(x - 2 * dx, y) &&
                at(x, y - dy) &&
                at(x, y - 2 * dy)
              ) {
                drop.push(y * W + x);
                break;
              }
      for (const i of drop) buf[i] = null;
    }

    // ---- tuvale aktar + seçici kontur (komşu rengin koyusu, hafif maviye kaymış)
    const c = S9.canvas(W, NH),
      g = c.ctx,
      im = g.createImageData(W, NH),
      px = im.data;
    for (let i = 0; i < W * NH; i++) {
      const v = buf[i];
      if (v) {
        px[i * 4] = v[0];
        px[i * 4 + 1] = v[1];
        px[i * 4 + 2] = v[2];
        px[i * 4 + 3] = 255;
      }
    }
    for (let y = 0; y < NH; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (buf[i]) continue;
        let r = 0,
          gg = 0,
          b = 0,
          n = 0;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const xx = x + dx,
            yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= W || yy >= NH || !buf[yy * W + xx]) continue;
          const v = buf[yy * W + xx];
          r += v[0];
          gg += v[1];
          b += v[2];
          n++;
        }
        if (n) {
          px[i * 4] = (r / n) * 0.36 + 4;
          px[i * 4 + 1] = (gg / n) * 0.38 + 5;
          px[i * 4 + 2] = Math.min(255, (b / n) * 0.46 + 10);
          px[i * 4 + 3] = 235;
        }
      }
    g.putImageData(im, 0, 0);
    return (this.nat[key] = { c: c.c, h: NH });
  };

  const FRAMES = { idle: 1, walk: 4, work: 2 };
  BackSprite.prototype.frameIndex = function (anim, t, fps) {
    const n = FRAMES[anim] || 1;
    return n === 1 ? 0 : Math.floor(t * (fps || 8)) % n;
  };
  BackSprite.prototype.draw = function (g, anim, t, x, y, faceLeft, fps) {
    const a = FRAMES[anim] ? anim : 'idle', // bilinmeyen animasyon (talk, point...) duruşa düşer
      fi = this.frameIndex(a, t, a === 'walk' ? 6 : a === 'work' ? 4.5 : 2),
      tr = g.getTransform(),
      sc = Math.hypot(tr.a, tr.b) / S9.RES,
      nat = this.native(a, fi),
      hpx = Math.max(8, Math.round(this.heightU * sc)),
      key = a + fi + ':' + hpx;
    let f = this.cache[key];
    if (!f) {
      // doğal kareden ekran boyuna, en yakın komşu (piksel keskin kalır)
      const k = hpx / nat.h,
        w = Math.max(1, Math.round(NW * k)),
        c = S9.canvas(w, hpx);
      c.ctx.imageSmoothingEnabled = false;
      c.ctx.drawImage(nat.c, 0, 0, NW, nat.h, 0, 0, w, hpx);
      f = this.cache[key] = { c: c.c, w, px: Math.round(PIV * k) + 1 };
    }
    const X = Math.round(tr.e / S9.RES),
      Y = Math.round(tr.f / S9.RES),
      flipY = tr.d < 0;
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    if (!flipY) {
      // temas gölgesi (yansımada çizilmez)
      g.fillStyle = 'rgba(5,8,14,0.4)';
      g.fillRect(X - Math.round(f.px * 0.5), Y - 1, Math.round(f.w * 0.55), 2);
    }
    g.translate(X, Y);
    g.scale(1, flipY ? -1 : 1);
    g.drawImage(f.c, -f.px, -hpx);
    g.restore();
  };

  S9.BackSprite = BackSprite;
})(window.S9);
