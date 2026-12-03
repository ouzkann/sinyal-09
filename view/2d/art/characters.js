// Karakter sprite üreteci. Her karakter bir tarif (kıyafet, saç, aksesuar) ve bir duruştan
// kare kare çizilir: iki kemikli bacak/kol (basit ters kinematik), profil baş, kıyafet katmanları,
// en sonda koyu kontur. Kareler önbelleğe alınır; çalışma anında yalnızca drawImage yapılır.
(function (S9) {
  'use strict';
  const P = S9.PAL, paint = S9.paint;
  const FW = 40, FH = 68, OX = 20, GY = 65; // kare boyutu, ayak noktası

  function ik(H, F, a, b, forward) {
    const dx = F.x - H.x, dy = F.y - H.y;
    let d = Math.hypot(dx, dy);
    d = Math.min(d, a + b - 0.01);
    const base = Math.atan2(dy, dx);
    const alpha = Math.acos(S9.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
    const ang = forward ? base - alpha : base + alpha;
    return { x: H.x + Math.cos(ang) * a, y: H.y + Math.sin(ang) * a };
  }

  function limb(g, A, B, C, w, col, hiCol) {
    paint.line(g, A.x, A.y, B.x, B.y, w, col);
    paint.line(g, B.x, B.y, C.x, C.y, w - 1, col);
    if (hiCol) { // üstten gelen ışık: ince açık çizgi
      paint.line(g, A.x, A.y - 1, B.x, B.y - 1, 1, hiCol);
    }
  }

  function boot(g, ax, ay, col, cuff) {
    const x = Math.round(ax) - 2, y = Math.round(ay) - 4;
    paint.rect(g, x, y, 6, 5, col);
    paint.rect(g, x + 5, y + 2, 2, 3, col);           // burun (sağa bakar)
    paint.rect(g, x, y + 4, 7, 1, S9.shade(col, 0.45)); // taban
    paint.rect(g, x, y, 6, 1, cuff || S9.shade(col, 1.35));
    paint.px(g, x + 3, y + 2, S9.shade(col, 1.25));
  }

  // Duruş: ad + zaman (0..1 döngü) → eklem hedefleri
  function pose(name, p, spec) {
    const hx = OX, ground = GY;
    const o = { hip: { x: hx, y: ground - 26 }, footF: { x: hx + 2, y: ground }, footB: { x: hx - 2, y: ground },
      handF: null, handB: null, bob: 0, talk: false };
    const ph = p * Math.PI * 2;
    if (name === 'walk') {
      const s = Math.sin(ph), c = Math.cos(ph);
      o.footF = { x: hx + s * 6.5, y: ground - Math.max(0, c) * 3 };
      o.footB = { x: hx - s * 6.5, y: ground - Math.max(0, -c) * 3 };
      o.hip.y += Math.round(Math.abs(s) * 1.2);
      o.bob = Math.round(Math.abs(s) * 1.2);
      o.handF = { x: hx + 1 - s * 5, y: ground - 29 + Math.abs(s) };
      o.handB = { x: hx - 1 + s * 5, y: ground - 29 + Math.abs(s) };
    } else {
      const breath = Math.round((Math.sin(ph) + 1) * 0.5);
      o.hip.y += 0; o.bob = breath;
      o.handF = { x: hx + 2, y: ground - 28 + breath };
      o.handB = { x: hx - 1, y: ground - 28 + breath };
      if (name === 'work') {
        o.handF = { x: hx + 11, y: ground - 36 + Math.round(Math.sin(ph * 2) * 1.2) };
        o.handB = { x: hx + 9, y: ground - 34 + Math.round(Math.cos(ph * 2)) };
        o.lean = 1;
      } else if (name === 'talk') {
        o.handF = { x: hx + 7, y: ground - 33 + Math.round(Math.sin(ph * 2) * 1.5) };
        o.talk = Math.sin(ph * 4) > 0;
      } else if (name === 'point') {
        o.handF = { x: hx + 13, y: ground - 41 };
        o.talk = Math.sin(ph * 4) > 0;
      } else if (name === 'cross') {
        o.handF = { x: hx + 4, y: ground - 33 + breath };
        o.handB = { x: hx + 3, y: ground - 32 + breath };
        o.cross = true;
      } else if (name === 'hold') { // tablet/pano tutar
        o.handF = { x: hx + 7, y: ground - 34 + breath };
        o.handB = { x: hx + 5, y: ground - 33 + breath };
        o.holding = true;
      }
    }
    return o;
  }

  function drawFrame(spec, name, p) {
    const S = S9.canvas(FW, FH), g = S.ctx;
    const o = pose(name, p, spec);
    const hx = OX + (o.lean || 0), top = GY - 58 + o.bob + (spec.short || 0);
    const hip = { x: OX, y: o.hip.y };
    const sh = { x: hx, y: top + 15 }; // omuz
    const skin = spec.skin, skinD = S9.shade(skin, 0.8);
    const pantsD = S9.shade(spec.pants, 0.72), jackD = S9.shade(spec.jacket, 0.7);
    const sleeve = spec.sleeve || spec.jacket;

    // arka kol
    const eB = ik({ x: sh.x - 1, y: sh.y + 1 }, o.handB, 8, 8, false);
    limb(g, { x: sh.x - 1, y: sh.y + 1 }, eB, o.handB, 4, S9.shade(sleeve, 0.66));
    paint.rect(g, o.handB.x - 1, o.handB.y - 1, 3, 3, spec.gloves ? S9.shade(spec.gloves, 0.7) : skinD);

    // bacaklar
    const ankleB = { x: o.footB.x, y: o.footB.y - 3 }, ankleF = { x: o.footF.x, y: o.footF.y - 3 };
    const kB = ik({ x: hip.x - 1, y: hip.y }, ankleB, 12, 12, true);
    limb(g, { x: hip.x - 1, y: hip.y }, kB, ankleB, 5, pantsD);
    boot(g, ankleB.x, ankleB.y + 3, S9.shade(spec.boots, 0.72), spec.cuff ? S9.shade(spec.cuff, 0.75) : null);
    const kF = ik({ x: hip.x + 1, y: hip.y }, ankleF, 12, 12, true);
    limb(g, { x: hip.x + 1, y: hip.y }, kF, ankleF, 5, spec.pants, S9.shade(spec.pants, 1.2));
    paint.px(g, kF.x + 1, kF.y, S9.shade(spec.pants, 1.3)); // diz parlaması
    if (spec.kneepad) paint.rect(g, kF.x - 1, kF.y - 1, 3, 3, spec.kneepad);
    boot(g, ankleF.x, ankleF.y + 3, spec.boots, spec.cuff);

    // sırt çantası
    if (spec.backpack) {
      const bp = spec.backpack;
      paint.rect(g, hx - 11, top + 15, 7, 15, bp);
      paint.rect(g, hx - 11, top + 15, 7, 1, S9.shade(bp, 1.3));
      paint.rect(g, hx - 11, top + 15, 1, 15, S9.shade(bp, 1.15));
      paint.rect(g, hx - 11, top + 20, 7, 1, S9.shade(bp, 0.7));
      paint.rect(g, hx - 12, top + 22, 2, 6, S9.shade(bp, 0.85)); // yan cep
      paint.rect(g, hx - 10, top + 29, 5, 1, S9.shade(bp, 0.6));
      paint.rect(g, hx - 10, top + 13, 3, 2, S9.shade(bp, 0.8)); // tutamak
    }

    // gövde: omuzdan kalçaya hafif daralan
    const t0 = top + 14, t1 = hip.y + 2;
    for (let y = t0; y <= t1; y++) {
      const k = (y - t0) / (t1 - t0);
      const half = y === t0 ? 4 : Math.round(5.5 - k * 0.8);
      const x0 = hx - half, x1 = hx + half;
      paint.rect(g, x0, y, x1 - x0 + 1, 1, spec.jacket);
      paint.rect(g, x0, y, 2, 1, jackD);                     // sırt gölgesi
      paint.px(g, x1, y, S9.shade(spec.jacket, 1.22));        // ön kenar ışığı
      if (y === t0 + 1) paint.rect(g, x0 + 1, y, x1 - x0 - 1, 1, S9.shade(spec.jacket, 1.18));
    }
    if (spec.shirtFront) paint.rect(g, hx + 2, t0 + 1, 3, t1 - t0 - 3, spec.shirtFront);
    if (spec.vest) { // yelek: gövdenin üst kısmı, kol renkleri gömlek
      for (let y = t0 + 1; y <= t1 - 3; y++) {
        const k = (y - t0) / (t1 - t0);
        const half = Math.round(5.5 - k * 0.8);
        paint.rect(g, hx - half, y, half * 2, 1, spec.vest);
        paint.px(g, hx - half, y, S9.shade(spec.vest, 0.7));
      }
      paint.rect(g, hx + 2, t0 + 1, 1, t1 - t0 - 4, S9.shade(spec.vest, 0.6));
      paint.rect(g, hx - 3, t0 + 8, 4, 3, S9.shade(spec.vest, 0.78)); // cep
      paint.rect(g, hx - 4, t0 + 5, 9, 1, S9.shade(spec.vest, 1.25));
    }
    if (spec.stripe) paint.rect(g, hx - 5, t0 + 4, 11, 2, spec.stripe);
    if (spec.zip) paint.rect(g, hx + 3, t0 + 2, 1, t1 - t0 - 3, S9.shade(spec.jacket, 0.62));
    if (spec.belt) paint.rect(g, hx - 5, t1 - 2, 10, 2, spec.belt);
    if (spec.pocket) paint.rect(g, hx - 1, t0 + 10, 3, 3, S9.shade(spec.jacket, 0.8));
    if (spec.backpack) paint.rect(g, hx + 1, t0, 1, 10, S9.shade(spec.backpack, 0.6));

    // boyun
    paint.rect(g, hx - 1, top + 11, 3, 3, skinD);
    // atkı
    if (spec.scarf) {
      paint.rect(g, hx - 4, top + 12, 8, 3, spec.scarf);
      paint.rect(g, hx - 4, top + 12, 8, 1, S9.shade(spec.scarf, 1.25));
      paint.rect(g, hx - 6, top + 14, 3, 6, S9.shade(spec.scarf, 0.8));
      paint.px(g, hx - 7, top + 19 + (name === 'walk' ? Math.round(p * 2) % 2 : 0), S9.shade(spec.scarf, 0.7));
    }
    if (spec.collar) paint.rect(g, hx - 3, top + 13, 7, 2, spec.collar);

    // baş (profil, sağa bakar)
    const by = top;
    paint.rect(g, hx - 3, by + 2, 7, 9, skin);
    paint.rect(g, hx - 2, by + 1, 5, 1, skin);
    paint.rect(g, hx + 4, by + 4, 1, 5, skin);            // yüz önü
    paint.px(g, hx + 5, by + 6, skin);                     // burun
    paint.px(g, hx + 5, by + 7, skinD);
    paint.rect(g, hx - 2, by + 11, 5, 1, skinD);          // çene altı
    paint.rect(g, hx - 3, by + 7, 2, 4, skinD);           // yanak gölgesi
    paint.rect(g, hx - 1, by + 6, 2, 2, S9.shade(skin, 0.72)); // kulak
    paint.px(g, hx + 3, by + 5, P.ink);                    // göz
    paint.px(g, hx + 2, by + 5, S9.shade(skin, 1.15));
    paint.rect(g, hx + 2, by + 4, 2, 1, S9.shade(spec.hair, 0.9)); // kaş
    paint.px(g, hx + 4, by + 9, o.talk ? P.ink : S9.shade(skin, 0.7)); // ağız
    if (spec.beard) {
      paint.rect(g, hx - 1, by + 8, 6, 4, spec.beard);
      paint.rect(g, hx + 3, by + 8, 2, 1, S9.shade(spec.beard, 1.2));
      paint.px(g, hx + 4, by + 9, o.talk ? P.ink : S9.shade(spec.beard, 0.7));
    }
    // saç
    const hc = spec.hair, hd = S9.shade(hc, 0.7), hl = S9.shade(hc, 1.3);
    if (spec.hat) {
      paint.rect(g, hx - 4, by - 1, 8, 5, spec.hat);
      paint.rect(g, hx - 3, by - 2, 6, 1, spec.hat);
      paint.rect(g, hx - 4, by + 3, 9, 2, S9.shade(spec.hat, 1.25)); // katlama bandı
      paint.rect(g, hx - 4, by - 1, 1, 6, S9.shade(spec.hat, 0.72));
      paint.px(g, hx - 1, by - 3, S9.shade(spec.hat, 1.1));
      paint.rect(g, hx - 4, by + 5, 2, 4, hd); // ense saçı
    } else if (spec.hairStyle === 'bun') {
      paint.rect(g, hx - 4, by, 8, 4, hc); paint.rect(g, hx - 4, by + 4, 3, 5, hc);
      paint.rect(g, hx - 7, by - 1, 4, 4, hd); paint.px(g, hx - 6, by - 1, hl);
      paint.rect(g, hx - 2, by, 5, 1, hl); paint.px(g, hx + 3, by + 2, hc);
    } else if (spec.hairStyle === 'curly') {
      paint.rect(g, hx - 4, by - 1, 8, 5, hc); paint.rect(g, hx - 5, by + 1, 3, 9, hc);
      for (let i = -5; i < 4; i += 2) paint.px(g, hx + i, by - 2, hc);
      paint.rect(g, hx - 7, by + 2, 3, 6, hd); paint.px(g, hx - 7, by + 8, hd);
      paint.rect(g, hx - 2, by - 1, 3, 1, hl); paint.px(g, hx + 3, by + 3, hc);
    } else if (spec.hairStyle === 'short') {
      paint.rect(g, hx - 4, by, 8, 3, hc); paint.rect(g, hx - 4, by + 3, 3, 4, hc);
      paint.rect(g, hx - 1, by - 1, 4, 1, hl); paint.px(g, hx + 3, by + 3, hc);
    } else if (spec.hairStyle === 'grey') {
      paint.rect(g, hx - 4, by + 1, 6, 3, hc); paint.rect(g, hx - 4, by + 3, 3, 5, hc);
      paint.rect(g, hx - 3, by, 4, 1, hl);
    }
    if (spec.glasses) {
      paint.rect(g, hx + 1, by + 5, 4, 1, P.ink); paint.rect(g, hx + 2, by + 6, 2, 1, '#5a6a80');
      paint.rect(g, hx - 1, by + 5, 2, 1, P.ink);
    }

    // ön kol
    const eF = ik({ x: sh.x + 1, y: sh.y + 1 }, o.handF, 8, 8, o.cross ? true : false);
    limb(g, { x: sh.x + 1, y: sh.y + 1 }, eF, o.handF, 4, sleeve, S9.shade(sleeve, 1.25));
    paint.rect(g, o.handF.x - 1, o.handF.y - 1, 3, 3, spec.gloves || skin);
    if (o.holding) { // tablet
      paint.rect(g, o.handF.x - 2, o.handF.y - 7, 5, 8, '#1f2732');
      paint.rect(g, o.handF.x - 1, o.handF.y - 6, 3, 5, '#6fb0b8');
    }

    // kontur
    const im = g.getImageData(0, 0, FW, FH), d = im.data, out = new Uint8ClampedArray(d);
    const ink = S9.hex('#0b0f16');
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const i = (y * FW + x) * 4;
      if (d[i + 3] > 0) continue;
      const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < FW && yy < FH && d[(yy * FW + xx) * 4 + 3] > 0;
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) {
        out[i] = ink[0]; out[i + 1] = ink[1]; out[i + 2] = ink[2]; out[i + 3] = 235;
      }
    }
    im.data.set(out);
    g.putImageData(im, 0, 0);
    return S;
  }

  const ANIMS = { idle: 4, walk: 8, work: 6, talk: 4, point: 4, cross: 4, hold: 4 };

  S9.CharSprites = function (spec) {
    this.spec = spec;
    this.frames = {};
    for (const a in ANIMS) {
      this.frames[a] = [];
      for (let i = 0; i < ANIMS[a]; i++) this.frames[a].push(drawFrame(spec, a, i / ANIMS[a]));
    }
  };
  S9.CharSprites.prototype.draw = function (g, anim, t, x, y, faceLeft, fps) {
    const fr = this.frames[anim] || this.frames.idle;
    const i = Math.floor(t * (fps || 8)) % fr.length;
    const c = fr[i].c;
    // yumuşak gölge
    g.fillStyle = 'rgba(5,8,14,0.45)';
    g.fillRect(Math.round(x) - 8, Math.round(y) - 1, 17, 2);
    g.fillRect(Math.round(x) - 6, Math.round(y), 13, 1);
    if (faceLeft) {
      g.save(); g.translate(Math.round(x), 0); g.scale(-1, 1);
      g.drawImage(c, -OX, Math.round(y) - GY);
      g.restore();
    } else g.drawImage(c, Math.round(x) - OX, Math.round(y) - GY);
  };
  S9.CharSprites.FW = FW; S9.CharSprites.FH = FH;

  // Üretilmiş görselden karakter (şerit hâlinde kareler). Aynı arayüz: draw(g, anim, t, x, y, faceLeft, fps).
  // meta: { frames, w, h, pivotX, fps, anims: { walk: [..], idle: [..] } }, heightU: ayaktan saça oyun birimi boyu.
  // Kareler çizilirken oyun ızgarasına indirilir (1 piksel = 1 birim) ve ince koyu kontur alır: oda ve kodla
  // çizilen karakterlerle aynı piksel boyunda durur. Her boy için bir kez hazırlanıp saklanır.
  S9.ImageSprites = function (img, meta, heightU) {
    this.img = img; this.meta = meta; this.heightU = heightU; this.cache = {};
    this.anims = meta.anims || { walk: [...Array(meta.frames).keys()], idle: [0] };
  };
  // Kaynak şeridin pikselleri (bir kez okunur)
  S9.ImageSprites.prototype.src = function () {
    if (this._src) return this._src;
    const c = S9.canvas(this.img.width, this.img.height); c.ctx.drawImage(this.img, 0, 0);
    return (this._src = c.ctx.getImageData(0, 0, c.w, c.h));
  };
  // Kare, istenen boyda oyun ızgarasına hazırlanır:
  //  - ayrıntı koruyan küçültme (PixelOE'nin kontrast duyarlı seçimi): her yeni piksel, kaynaktaki bölgenin
  //    ortalaması değil gerçek bir pikselidir; bölge koyuya yatkınsa en koyu, açığa yatkınsa en açık seçilir,
  //    böylece ince çizgiler ve parlak noktalar kaybolmaz
  //  - seçici kontur: dış çizgi düz siyah değil, komşu rengin koyusu (hafif maviye kaydırılmış)
  S9.ImageSprites.prototype.frame = function (fi, hpx) {
    const key = fi + ':' + hpx;
    if (this.cache[key]) return this.cache[key];
    const m = this.meta, k = hpx / m.h, S = this.src(), sw = S.width, sd = S.data;
    const w = Math.max(1, Math.round(m.w * k)), px = Math.round(m.pivotX * k);
    const W = w + 2, H = hpx + 2; // kontur için 1 piksel pay
    const c = S9.canvas(W, H), g = c.ctx;
    const im = g.createImageData(W, H), d = im.data, op = new Uint8Array(W * H);
    const lum = (o) => sd[o] * 0.299 + sd[o + 1] * 0.587 + sd[o + 2] * 0.114;
    for (let j = 0; j < hpx; j++) {
      const y0 = Math.floor(j / k), y1 = Math.max(y0 + 1, Math.floor((j + 1) / k));
      for (let i = 0; i < w; i++) {
        const x0 = fi * m.w + Math.floor(i / k), x1 = Math.max(x0 + 1, fi * m.w + Math.floor((i + 1) / k));
        const L = [], O = [];
        let tot = 0;
        for (let y = y0; y < y1 && y < m.h; y++) for (let x = x0; x < x1; x++) {
          tot++; const o = (y * sw + x) * 4;
          if (sd[o + 3] > 110) { L.push(lum(o)); O.push(o); }
        }
        if (L.length * 2 < tot || !L.length) continue;
        let mu = 0, mn = 1e9, mx = -1, imn = 0, imx = 0;
        for (let q = 0; q < L.length; q++) { mu += L[q]; if (L[q] < mn) { mn = L[q]; imn = q; } if (L[q] > mx) { mx = L[q]; imx = q; } }
        mu /= L.length;
        const sorted = L.slice().sort((a, b) => a - b), med = sorted[sorted.length >> 1];
        let pick;
        if (med < mu && (mx - med) > (med - mn)) pick = imn;
        else if (med > mu && (mx - med) < (med - mn)) pick = imx;
        else { let best = 1e9; for (let q = 0; q < L.length; q++) { const e = Math.abs(L[q] - med); if (e < best) { best = e; pick = q; } } }
        const o = O[pick], t = ((j + 1) * W + i + 1) * 4;
        d[t] = sd[o]; d[t + 1] = sd[o + 1]; d[t + 2] = sd[o + 2]; d[t + 3] = 255; op[(j + 1) * W + i + 1] = 1;
      }
    }
    // seçici kontur
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (op[i]) continue;
      let r = 0, gg = 0, b = 0, n = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H || !op[yy * W + xx]) continue;
        const o = (yy * W + xx) * 4; r += d[o]; gg += d[o + 1]; b += d[o + 2]; n++;
      }
      if (!n) continue;
      const o = i * 4;
      d[o] = r / n * 0.42 * 0.85 + 4; d[o + 1] = gg / n * 0.42 * 0.9 + 5; d[o + 2] = Math.min(255, b / n * 0.42 * 1.15 + 10); d[o + 3] = 235;
    }
    g.putImageData(im, 0, 0);
    // kenar ışığı maskeleri: dışa bakan sağ ve sol kenar pikselleri (beyaz; çizerken renklendirilir)
    const rim = (dir) => {
      const r = S9.canvas(W, H), rd = r.ctx.createImageData(W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (!op[i]) continue;
        const nx = x + dir;
        if (nx < 0 || nx >= W || !op[i + dir] || (nx + dir >= 0 && nx + dir < W && !op[i + 2 * dir])) {
          const o = i * 4; rd.data[o] = rd.data[o + 1] = rd.data[o + 2] = 255;
          rd.data[o + 3] = (nx < 0 || nx >= W || !op[i + dir]) ? 255 : 50; // 2. sıra çok soluk
        }
      }
      r.ctx.putImageData(rd, 0, 0); return r.c;
    };
    return (this.cache[key] = { c: c.c, px: px + 1, h: hpx + 1, rimR: rim(1), rimL: rim(-1), tint: {} });
  };
  // o anki kare ve dönüşümden ekran yerleşimi (ölçek g'nin dönüşümünden okunur: derinlik + oda ölçeği)
  S9.ImageSprites.prototype.place = function (g, anim, t, fps) {
    const A = this.anims[anim] || this.anims.idle;
    const fi = A[Math.floor(t * (anim === 'walk' ? (this.meta.fps || 9) : (fps || 8))) % A.length];
    const tr = g.getTransform(), sc = Math.hypot(tr.a, tr.b) / S9.RES;
    const f = this.frame(fi, Math.max(8, Math.round(this.heightU * sc)));
    return { f, X: Math.round(tr.e / S9.RES), Y: Math.round(tr.f / S9.RES), flipY: tr.d < 0 };
  };
  S9.ImageSprites.prototype.draw = function (g, anim, t, x, y, faceLeft, fps) {
    const { f, X, Y, flipY } = this.place(g, anim, t, fps);
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    if (!flipY) { g.fillStyle = 'rgba(5,8,14,0.4)'; g.fillRect(X - Math.round(f.px * 0.55), Y - 1, Math.round(f.px * 1.1), 2); }
    g.translate(X, Y); g.scale(faceLeft ? -1 : 1, flipY ? -1 : 1);
    g.drawImage(f.c, -f.px, -f.h);
    g.restore();
  };
  S9.ImageSprites.prototype.drawRim = function (g, anim, t, faceLeft, fps, side, color, alpha) {
    const { f, X, Y } = this.place(g, anim, t, fps);
    // dünyada sağ kenar = karakter sola bakıyorsa şeridin sol kenarı
    const useR = (side > 0) !== faceLeft, key = (useR ? 'R' : 'L') + color;
    if (!f.tint[key]) {
      const src = useR ? f.rimR : f.rimL, c = S9.canvas(src.width, src.height);
      c.ctx.drawImage(src, 0, 0); c.ctx.globalCompositeOperation = 'source-in';
      c.ctx.fillStyle = color; c.ctx.fillRect(0, 0, src.width, src.height);
      f.tint[key] = c.c;
    }
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    g.globalAlpha = alpha;
    g.translate(X, Y); g.scale(faceLeft ? -1 : 1, 1);
    g.drawImage(f.tint[key], -f.px, -f.h);
    g.restore();
  };

  // Kadro tarifleri (senaryodaki karakterler; görünüşleri bu demo için önerilmiştir).
  S9.CAST = {
    player: { skin: '#d9a47e', hair: '#4a2f22', hat: '#3d4b5a', jacket: '#c99a2e', sleeve: '#c99a2e', zip: true, pocket: true,
      scarf: '#9c3328', pants: '#3a332f', boots: '#5c4330', cuff: '#a9a39a', backpack: '#56603f', gloves: '#2c2622', kneepad: '#4a4440' },
    selin: { skin: '#c48d68', hair: '#2e1d16', hairStyle: 'curly', jacket: '#5d6670', vest: '#b04a2e', pants: '#4b4a40',
      boots: '#4b3a2c', belt: '#2a2420', collar: '#6c7580' },
    hasan: { skin: '#c99272', hair: '#9aa1a8', hairStyle: 'grey', beard: '#a3a7ab', glasses: true, jacket: '#3c4a66', sleeve: '#3c4a66',
      stripe: '#b8c0c8', pants: '#3c4a66', boots: '#6b5236', belt: '#2a2420', pocket: true },
    burak: { skin: '#b98262', hair: '#1f1814', hairStyle: 'short', jacket: '#4a5a4a', sleeve: '#4a5a4a', zip: true,
      pants: '#2f343b', boots: '#3a3029', collar: '#2f3a30' },
    elif: { skin: '#e0b494', hair: '#6a4532', hairStyle: 'bun', jacket: '#d6dde3', sleeve: '#d6dde3', pocket: true,
      shirtFront: '#7d8f9c', pants: '#46505c', boots: '#2f3238' },
  };
})(window.S9);

