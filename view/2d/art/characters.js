// Karakter çizimi: üretilmiş görsel şeridinden kareler (assets/gorseller → assets/images.js), oyun ızgarasına indirilmiş.
(function (S9) {
  'use strict';

  // draw(g, anim, t, x, y, faceLeft, fps)
  // meta: { frames, w, h, pivotX, fps, anims: { walk: [..], idle: [..] } }, heightU: ayaktan saça oyun birimi boyu.
  // look: karaktere özel ayar (S9.lookOf, veriden): h boy, xs yatay ölçek, soft yumuşak küçültme, hair saç rengi, head baş onarımı.
  // Kareler çizilirken oyun ızgarasına indirilir (1 piksel = 1 birim) ve ince koyu kontur alır: oda ve kodla
  // çizilen karakterlerle aynı piksel boyunda durur. Her boy için bir kez hazırlanıp saklanır.
  S9.ImageSprites = function (img, meta, heightU, look) {
    this.img = img;
    this.meta = meta;
    this.heightU = heightU;
    this.cache = {};
    this.look = look || {};
    this.anims = meta.anims || { walk: [...Array(meta.frames).keys()], idle: [0] };
  };
  // Kaynak şeridin pikselleri (bir kez okunur)
  S9.ImageSprites.prototype.src = function () {
    if (this._src) return this._src;
    const c = S9.canvas(this.img.width, this.img.height);
    c.ctx.drawImage(this.img, 0, 0);
    return (this._src = c.ctx.getImageData(0, 0, c.w, c.h));
  };

  // Karakter görünüm ayarları veridedir: assets/sprite_meta.json → karakterler.<ad>.gorunum
  //   h: ayaktan saça birim boy, xs: yatay ölçek (1 = şeritteki en), yumusak: ortanca piksel seçimi,
  //   sac: saç rengi [r,g,b], bas: baş onarımının adı (aşağıdaki S9.BAS_ONARIM).
  // Aynı kaynaktan türetilen karakterler "kardeş" görünmesin diye boy, en ve renkle ayrışır (GORSEL_TEKNIKLER §13).
  // S9.lookOf(id): eski LOOK biçimine çevirir (h, xs, soft, hair, head).
  S9.lookOf = function (id) {
    const M = S9.SPRITE_META[id] || {},
      G = M.gorunum || {};
    return {
      h: G.h,
      xs: G.xs,
      soft: !!G.yumusak,
      hair: G.sac,
      head: G.bas && S9.BAS_ONARIM[G.bas],
      ikincil: G.ikincil,
    };
  };
  // Baş onarımları: küçültmeden sonra başı elle yeniden boyar. d: piksel verisi, op: dolu piksel maskesi,
  // W×H: kare boyu. Karakter şeritte sağa bakar: yüz sağ kenarda.
  S9.BAS_ONARIM = {
    // Hasan (yaşlı usta): kırmızı örgü bere, gri saç, ak sakal
    hasan_bere: (d, op, W, H) => {
      const rowHas = (y) => {
        for (let x = 0; x < W; x++) if (op[y * W + x]) return true;
        return false;
      };
      let top = 0; // başın tepesi: ilk dolu satır
      while (top < H && !rowHas(top)) top++;
      let face = 0; // yüzün ön kenarı: göz hizasındaki (tepeden 6-8 satır) en sağ dolu piksel
      for (let y = top + 6; y <= top + 8; y++)
        for (let x = 0; x < W; x++) if (op[y * W + x] && x > face) face = x;
      const paint = (x, y, c) => {
        const i = y * W + x;
        if (!op[i]) return;
        d[i * 4] = c[0];
        d[i * 4 + 1] = c[1];
        d[i * 4 + 2] = c[2];
        d[i * 4 + 3] = 255;
      };
      const BERE = [170, 64, 58],
        BERE_KOYU = [124, 42, 46],
        BERE_ACIK = [204, 96, 84];
      for (let y = top; y <= top + 12; y++)
        for (let x = 0; x < W; x++) {
          if (!op[y * W + x]) continue;
          const r = y - top, // tepeden satır
            f = face - x; // yüz kenarından içeri uzaklık
          if (r <= 3)
            paint(x, y, r === 0 ? BERE_ACIK : (x + r) % 3 === 0 ? BERE_KOYU : BERE); // örgü bere
          else if (r === 4)
            paint(x, y, [200, 88, 78]); // bere kıvrımı
          else if (r <= 7) {
            // yüz: göz, kaş, burun ucu, ten · yanda bere gölgesi ve gri saç
            if (f <= 3)
              paint(
                x,
                y,
                r === 6 && f === 1
                  ? [36, 28, 32]
                  : r === 5 && f >= 1
                    ? [150, 152, 160]
                    : f === 0
                      ? [214, 160, 126]
                      : [188, 138, 106],
              );
            else if (f <= 9) paint(x, y, r === 5 ? BERE_KOYU : [150, 152, 162]);
          } else if (r <= 11) {
            // ak sakal (çene altı daha koyu) · yanda gri favori
            if (f <= 5) paint(x, y, r >= 10 ? [168, 170, 182] : f <= 1 ? [238, 238, 242] : [216, 218, 226]);
            else if (f <= 9 && r <= 9) paint(x, y, [140, 142, 152]);
          }
        }
    },
  };

  // Kare, istenen boyda oyun ızgarasına hazırlanır:
  //  - ayrıntı koruyan küçültme (PixelOE'nin kontrast duyarlı seçimi): her yeni piksel, kaynaktaki bölgenin
  //    ortalaması değil gerçek bir pikselidir; bölge koyuya yatkınsa en koyu, açığa yatkınsa en açık seçilir,
  //    böylece ince çizgiler ve parlak noktalar kaybolmaz. look.soft: her zaman ortancaya en yakın piksel
  //    (yüzü yumuşak karakterlerde sert noktalar oluşmasın)
  //  - saç rengi (look.hair): başın üst %27'sindeki koyu, kırmızımsı pikseller verilen renge boyanır
  //  - seçici kontur: dış çizgi düz siyah değil, komşu rengin koyusu (hafif maviye kaydırılmış)
  S9.ImageSprites.prototype.frame = function (fi, hpx) {
    const key = fi + ':' + hpx;
    if (this.cache[key]) return this.cache[key];
    const m = this.meta,
      k = hpx / m.h,
      S = this.src(),
      sw = S.width,
      sd = S.data,
      look = this.look,
      kx = k * (look.xs || 1),
      hair = look.hair,
      w = Math.max(1, Math.round(m.w * kx)),
      px = Math.round(m.pivotX * kx),
      W = w + 2, // kontur için 1 piksel pay
      H = hpx + 2,
      c = S9.canvas(W, H),
      g = c.ctx,
      im = g.createImageData(W, H),
      d = im.data,
      op = new Uint8Array(W * H),
      lum = (o) => sd[o] * 0.299 + sd[o + 1] * 0.587 + sd[o + 2] * 0.114;
    for (let j = 0; j < hpx; j++) {
      const y0 = Math.floor(j / k),
        y1 = Math.max(y0 + 1, Math.floor((j + 1) / k));
      for (let i = 0; i < w; i++) {
        const x0 = fi * m.w + Math.floor(i / kx),
          x1 = Math.max(x0 + 1, fi * m.w + Math.floor((i + 1) / kx)),
          L = [],
          O = [];
        let tot = 0;
        for (let y = y0; y < y1 && y < m.h; y++)
          for (let x = x0; x < x1; x++) {
            tot++;
            const o = (y * sw + x) * 4;
            if (sd[o + 3] > 110) {
              L.push(lum(o));
              O.push(o);
            }
          }
        if (L.length * 2 < tot || !L.length) continue;
        let mu = 0,
          mn = 1e9,
          mx = -1,
          imn = 0,
          imx = 0;
        for (let q = 0; q < L.length; q++) {
          mu += L[q];
          if (L[q] < mn) {
            mn = L[q];
            imn = q;
          }
          if (L[q] > mx) {
            mx = L[q];
            imx = q;
          }
        }
        mu /= L.length;
        const sorted = L.slice().sort((a, b) => a - b),
          med = sorted[sorted.length >> 1];
        let pick;
        if (look.soft) {
          let best = 1e9;
          for (let q = 0; q < L.length; q++) {
            const e = Math.abs(L[q] - med);
            if (e < best) {
              best = e;
              pick = q;
            }
          }
        } else if (med < mu && mx - med > med - mn) pick = imn;
        else if (med > mu && mx - med < med - mn) pick = imx;
        else {
          let best = 1e9;
          for (let q = 0; q < L.length; q++) {
            const e = Math.abs(L[q] - med);
            if (e < best) {
              best = e;
              pick = q;
            }
          }
        }
        const o = O[pick],
          t = ((j + 1) * W + i + 1) * 4;
        let r = sd[o],
          gg = sd[o + 1],
          b = sd[o + 2];
        if (hair && j < hpx * 0.27 && r - b > 14 && r >= gg && L[pick] < 105) {
          const s = L[pick] / 62; // parlaklık korunur, ton değişir
          r = Math.min(255, hair[0] * s);
          gg = Math.min(255, hair[1] * s);
          b = Math.min(255, hair[2] * s);
        }
        d[t] = r;
        d[t + 1] = gg;
        d[t + 2] = b;
        d[t + 3] = 255;
        op[(j + 1) * W + i + 1] = 1;
      }
    }
    look.head && look.head(d, op, W, H);
    // seçici kontur
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (op[i]) continue;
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
          if (xx < 0 || yy < 0 || xx >= W || yy >= H || !op[yy * W + xx]) continue;
          const o = (yy * W + xx) * 4;
          r += d[o];
          gg += d[o + 1];
          b += d[o + 2];
          n++;
        }
        if (!n) continue;
        const o = i * 4;
        d[o] = (r / n) * 0.42 * 0.85 + 4;
        d[o + 1] = (gg / n) * 0.42 * 0.9 + 5;
        d[o + 2] = Math.min(255, (b / n) * 0.42 * 1.15 + 10);
        d[o + 3] = 235;
      }
    g.putImageData(im, 0, 0);
    // kenar ışığı maskeleri: dışa bakan sağ ve sol kenar pikselleri (beyaz; çizerken renklendirilir)
    const rim = (dir) => {
      const r = S9.canvas(W, H),
        rd = r.ctx.createImageData(W, H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x;
          if (!op[i]) continue;
          const nx = x + dir;
          if (nx < 0 || nx >= W || !op[i + dir] || (nx + dir >= 0 && nx + dir < W && !op[i + 2 * dir])) {
            const o = i * 4;
            rd.data[o] = rd.data[o + 1] = rd.data[o + 2] = 255;
            rd.data[o + 3] = nx < 0 || nx >= W || !op[i + dir] ? 255 : 50; // 2. sıra çok soluk
          }
        }
      r.ctx.putImageData(rd, 0, 0);
      return r.c;
    };
    return (this.cache[key] = { c: c.c, px: px + 1, h: hpx + 1, rimR: rim(1), rimL: rim(-1), tint: {} });
  };
  // animasyon hızı: sprite_meta.json animFps; yoksa eski varsayılanlar (yürüme şeridin fps'i, iş 6, konuşma 7, duruş 2,2)
  S9.ImageSprites.prototype.fpsOf = function (anim, fps) {
    const F = this.meta.animFps;
    if (F && F[anim] != null) return F[anim];
    return anim === 'walk' ? this.meta.fps || 9 : fps || 8;
  };
  // o anki kare ve dönüşümden ekran yerleşimi (ölçek g'nin dönüşümünden okunur: derinlik + oda ölçeği)
  S9.ImageSprites.prototype.place = function (g, anim, t, fps) {
    const A = this.anims[anim] || this.anims.idle,
      fi = A[Math.floor(t * this.fpsOf(anim, fps)) % A.length],
      tr = g.getTransform(),
      sc = Math.hypot(tr.a, tr.b) / S9.RES;
    return {
      f: this.frame(fi, Math.max(8, Math.round(this.heightU * sc))),
      X: Math.round(tr.e / S9.RES),
      Y: Math.round(tr.f / S9.RES),
      flipY: tr.d < 0,
    };
  };
  S9.ImageSprites.prototype.draw = function (g, anim, t, x, y, faceLeft, fps) {
    const { f, X, Y, flipY } = this.place(g, anim, t, fps);
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    if (!flipY) {
      // temas gölgesi (yansımada çizilmez)
      g.fillStyle = 'rgba(5,8,14,0.4)';
      g.fillRect(X - Math.round(f.px * 0.55), Y - 1, Math.round(f.px * 1.1), 2);
    }
    g.translate(X, Y);
    g.scale(faceLeft ? -1 : 1, flipY ? -1 : 1);
    g.drawImage(f.c, -f.px, -f.h);
    g.restore();
  };
  S9.ImageSprites.prototype.drawRim = function (g, anim, t, faceLeft, fps, side, color, alpha) {
    const { f, X, Y } = this.place(g, anim, t, fps);
    // dünyada sağ kenar = karakter sola bakıyorsa şeridin sol kenarı
    const useR = side > 0 !== faceLeft,
      key = (useR ? 'R' : 'L') + color;
    if (!f.tint[key]) {
      const src = useR ? f.rimR : f.rimL,
        c = S9.canvas(src.width, src.height);
      c.ctx.drawImage(src, 0, 0);
      c.ctx.globalCompositeOperation = 'source-in';
      c.ctx.fillStyle = color;
      c.ctx.fillRect(0, 0, src.width, src.height);
      f.tint[key] = c.c;
    }
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    g.globalAlpha = alpha;
    g.translate(X, Y);
    g.scale(faceLeft ? -1 : 1, 1);
    g.drawImage(f.tint[key], -f.px, -f.h);
    g.restore();
  };
})(window.S9);
