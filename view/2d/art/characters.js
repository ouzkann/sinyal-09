// Karakter çizimi: üretilmiş görsel şeridinden kareler (assets/gorseller → assets/images.js), oyun ızgarasına indirilmiş.
(function (S9) {
  'use strict';

  // draw(g, anim, t, x, y, faceLeft, fps)
  // meta: { frames, w, h, pivotX, fps, anims: { walk: [..], idle: [..] } }, heightU: ayaktan saça oyun birimi boyu.
  // look: karaktere özel ayar (S9.lookOf, veriden): h boy, xs yatay ölçek, soft yumuşak küçültme, hair saç rengi, head baş onarımı.
  // Kareler çizilirken oyun ızgarasına indirilir (1 piksel = 1 birim) ve ince koyu kontur alır: oda ve kodla
  // çizilen karakterlerle aynı piksel boyunda durur. Her boy için bir kez hazırlanıp saklanır.
  // Çizim ayrıntısı: karakter karesi oyun ızgarasının kaç katı çözünürlükte hazırlansın (varsayılan RES = ekran pikseli)
  S9.KARAKTER_COZ = (() => {
    const q = parseInt(new URLSearchParams(location.search).get('coz'), 10);
    return q >= 1 && q <= 6 ? q : 2;
  })();
  // Odaya yedirme: karakter odadan daha keskin ve temiz kalmasın (?yedir=0 kapatır, karşılaştırma için)
  S9.KARAKTER_YEDIR = new URLSearchParams(location.search).get('yedir') === '0' ? null : { doy: 0.9, kontrast: 0.95, parl: 1.03, mavi: 3, tane: 1.2, kontur: 0.5 };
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
  //   sac: saç rengi [r,g,b], bas: baş onarımının adı (aşağıdaki S9.BAS_ONARIM),
  //   ton: renk ayarı { doy: doygunluk çarpanı, parl: parlaklık çarpanı, kontrast, sicak: + kırmızı / − mavi },
  //   ikincil: { atki: [r,g,b], tol, sac: true } atkı ucu ve saç topuzu ikincil hareketi (canli.js).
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
      ton: G.ton,
    };
  };
  // Baş onarımları: küçültmeden sonra başı elle yeniden boyar. d: piksel verisi, op: dolu piksel maskesi,
  // W×H: kare boyu. Karakter şeritte sağa bakar: yüz sağ kenarda.
  S9.BAS_ONARIM = {
    // Hasan (yaşlı usta): kırmızı örgü bere, kalın ak kaş, göz, burun, kırmızımsı yanak, ak bıyık ve kısa sakal,
    // kulak ve gri favori. Diğer karakterler gibi gölgeli rampalarla (üst-ön açık, alt-arka koyu); önceki
    // sürümde yüz yalnız iki satır tendi, kaş ve sakal tek renk bloktu: yüz okunmuyordu.
    hasan_bere: (d, op, W, H) => {
      const rowHas = (y) => {
        for (let x = 0; x < W; x++) if (op[y * W + x]) return true;
        return false;
      };
      let top = 0; // başın tepesi: ilk dolu satır
      while (top < H && !rowHas(top)) top++;
      let face = 0; // yüzün ön kenarı: göz hizasındaki (tepeden 5-7 satır) en sağ dolu piksel
      for (let y = top + 5; y <= top + 7; y++)
        for (let x = 0; x < W; x++) if (op[y * W + x] && x > face) face = x;
      const paint = (x, y, c, ekle) => {
        if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1) return;
        const i = y * W + x;
        if (!op[i] && !ekle) return;
        op[i] = 1;
        d[i * 4] = c[0];
        d[i * 4 + 1] = c[1];
        d[i * 4 + 2] = c[2];
        d[i * 4 + 3] = 255;
      };
      // rampalar (koyu → açık)
      // renkler türetme tarifinden (tools/gorsel/turet.py: kahve-bordo yün bere #6b3a32, kumlu gri sakal #9a9690)
      const BERE = [
          [76, 34, 36],
          [104, 48, 44],
          [134, 64, 54],
          [166, 90, 70],
        ],
        TEN = [
          [124, 80, 64],
          [164, 112, 86],
          [196, 146, 110],
          [222, 178, 138],
        ],
        AK = [
          [104, 102, 106],
          [140, 138, 138],
          [174, 172, 166],
          [206, 204, 196],
        ],
        GOZ = [34, 26, 30],
        YANAK = [196, 118, 96];
      // önce baş bölgesinde kalan eski renkleri sil (yalnız dolu pikseller boyanır)
      for (let y = top; y <= top + 11; y++)
        for (let x = 0; x < W; x++) {
          if (!op[y * W + x]) continue;
          const r = y - top, // tepeden satır
            f = face - x; // yüz kenarından içeri uzaklık
          let c = null;
          if (r <= 2) {
            // örgü bere: tepe açık, örgü çizgileri (2 pikselde bir koyu), arka taraf gölgede
            const arka = f > 9 ? 1 : 0;
            c = r === 0 ? BERE[3 - arka] : (x + r * 2) % 3 === 0 ? BERE[1 - arka] : BERE[2 - arka];
          } else if (r === 3)
            c = f <= 1 ? BERE[3] : x % 2 ? BERE[2] : BERE[3]; // bere kıvrımı
          else if (r === 4) {
            // alın ve kaş: kaş yalnız gözün üstünde (iki piksel, kır); arkada gri saç
            c = f === 0 ? TEN[3] : f <= 2 ? AK[2] : f <= 6 ? TEN[2] : AK[1];
          } else if (r === 5) {
            // göz satırı
            c =
              f === 0
                ? TEN[3]
                : f === 1
                  ? TEN[2]
                  : f === 2
                    ? GOZ
                    : f <= 5
                      ? TEN[2]
                      : f === 6
                        ? TEN[1]
                        : AK[1];
          } else if (r === 6) {
            // burun ve yanak; kulak
            c =
              f <= 0
                ? TEN[3]
                : f === 1
                  ? TEN[2]
                  : f <= 3
                    ? YANAK
                    : f <= 5
                      ? TEN[1]
                      : f === 6
                        ? TEN[0]
                        : AK[0];
          } else if (r === 7) {
            // bıyık (önde) ve ağız köşesinde ten
            c = f <= 2 ? AK[f === 0 ? 2 : 3] : f <= 5 ? TEN[1] : AK[1];
          } else if (r <= 10) {
            // kısa kır sakal: önde açık, çene altına doğru koyulaşır; yanda gri favori
            const k = r === 10 ? 0 : r === 9 ? 1 : 2;
            c = f <= 4 ? AK[f <= 1 ? k + 1 : k] : f <= 7 && r <= 9 ? AK[0] : null;
          }
          if (c) paint(x, y, c);
        }
      // burun ucu: yüz kenarından bir piksel taşar
      paint(face + 1, top + 6, TEN[2], true);
    },
  };

  // Kare, istenen boyda oyun ızgarasına hazırlanır:
  //  - ayrıntı koruyan küçültme (PixelOE'nin kontrast duyarlı seçimi): her yeni piksel, kaynaktaki bölgenin
  //    ortalaması değil gerçek bir pikselidir; bölge koyuya yatkınsa en koyu, açığa yatkınsa en açık seçilir,
  //    böylece ince çizgiler ve parlak noktalar kaybolmaz. look.soft: her zaman ortancaya en yakın piksel
  //    (yüzü yumuşak karakterlerde sert noktalar oluşmasın)
  //  - saç rengi (look.hair): başın üst %27'sindeki koyu, kırmızımsı pikseller verilen renge boyanır
  //  - seçici kontur: dış çizgi düz siyah değil, komşu rengin koyusu (hafif maviye kaydırılmış)
  //  - çizim ayrıntısı (S9.KARAKTER_COZ = Q): kare oyun biriminin Q katı çözünürlükte hazırlanır ve 1/Q ölçekle çizilir
  //    (Q = RES ise ekran pikseliyle bire bir). Dışarıya verilen ölçüler (px, h, ayak, ağız) oyun birimindedir;
  //    görüntü ve bel çizgisi (bel) kare piksel birimindedir. ?coz=1 eski ızgara çözünürlüğüne döner.
  S9.ImageSprites.prototype.frame = function (fi, hpx0) {
    const Q = S9.KARAKTER_COZ || 1,
      Y = S9.KARAKTER_YEDIR,
      hpx = Math.round(hpx0 * Q),
      key = fi + ':' + hpx0 + ':' + Q;
    if (this.cache[key]) return this.cache[key];
    const m = this.meta,
      k = hpx / m.h,
      S = this.src(),
      sw = S.width,
      sd = S.data,
      look = this.look,
      kx = k * (look.xs || 1),
      hair = look.hair,
      ton = look.ton,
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
        if (ton) {
          // karaktere özel renk ayarı (oda paletine uydurmak için): doygunluk, kontrast, parlaklık, sıcaklık
          const L0 = r * 0.299 + gg * 0.587 + b * 0.114,
            L1 = (L0 - 96) * (ton.kontrast || 1) + 96,
            dy = ton.doy == null ? 1 : ton.doy,
            pl = ton.parl || 1,
            sc = ton.sicak || 0;
          r = Math.min(255, Math.max(0, (L1 + (r - L0) * dy) * pl + sc));
          gg = Math.min(255, Math.max(0, (L1 + (gg - L0) * dy) * pl));
          b = Math.min(255, Math.max(0, (L1 + (b - L0) * dy) * pl - sc));
        }
        if (Y) {
          // odaya yedirme: doygunluk ve kontrast biraz inip oda rengine (mavi gölge) yaklaşır, deterministik ince tane
          const L0 = r * 0.299 + gg * 0.587 + b * 0.114,
            L1 = (L0 - 96) * Y.kontrast + 96,
            tane = ((((i * 73856093) ^ (j * 19349663) ^ (fi * 83492791)) >>> 0) % 7) - 3;
          r = Math.min(255, Math.max(0, (L1 + (r - L0) * Y.doy) * Y.parl - Y.mavi + tane * Y.tane));
          gg = Math.min(255, Math.max(0, (L1 + (gg - L0) * Y.doy) * Y.parl + tane * Y.tane));
          b = Math.min(255, Math.max(0, (L1 + (b - L0) * Y.doy) * Y.parl + Y.mavi + tane * Y.tane));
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
        const kc = Y ? Y.kontur : 0.42; // kontur biraz daha açık: yapıştırılmış çıkartma gibi durmasın
        d[o] = (r / n) * kc * 0.85 + 4;
        d[o + 1] = (gg / n) * kc * 0.9 + 5;
        d[o + 2] = Math.min(255, (b / n) * kc * 1.15 + 10);
        d[o + 3] = Y ? 200 : 235;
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
    // canlılık için ölçüler (view/2d/world/canli.js): ayak genişliği (gölge), ağız noktası (nefes buharı),
    // bel çizgisi (nefeste bel üstü 1 piksel iner) ve ikincil hareket maskesi (atkı ucu, saç topuzu)
    let top = 0;
    while (top < H && !op.slice(top * W, top * W + W).some((v) => v)) top++;
    let ax0 = W,
      ax1 = -1;
    for (let y = H - 4; y < H; y++)
      for (let x = 0; x < W; x++)
        if (op[y * W + x]) {
          if (x < ax0) ax0 = x;
          if (x > ax1) ax1 = x;
        }
    const hb = H - top,
      my = top + Math.round(hb * 0.15); // ağız satırı: tepeden boyun %15'i
    let mx = -1;
    for (let x = 0; x < W; x++) if (op[my * W + x]) mx = x;
    const ik = this.ikincilMaske(d, op, W, H, top, px + 1);
    return (this.cache[key] = {
      c: c.c,
      q: Q,
      px: (px + 1) / Q,
      h: (hpx + 1) / Q,
      rimR: rim(1),
      rimL: rim(-1),
      tint: {},
      ayak: ax1 >= ax0 ? [(ax0 - px - 1) / Q, (ax1 - px - 1) / Q] : [-3, 3],
      agiz: { x: (mx - px - 1 + 1) / Q, y: (my - (hpx + 1)) / Q },
      bel: top + Math.round(hb * 0.46), // kare pikseli (govde bölerken Q'ya bölünür)
      ik,
    });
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
    const hh = Math.max(8, Math.round(this.heightU * sc));
    return {
      fi, h: hh,
      f: this.frame(fi, hh),
      X: Math.round(tr.e / S9.RES),
      Y: Math.round(tr.f / S9.RES),
      flipY: tr.d < 0,
    };
  };
  // İkincil hareket maskesi (sprite_meta.json gorunum.ikincil): { atki: [r,g,b], tol, sac: true }
  //  - atkı: rengi atkıya yakın, boyun ile bel arasındaki piksellerin alt yarısı (sarkan uç)
  //  - saç: başın üst %24'ünde, başın arka yarısındaki koyu pikseller (topuz, at kuyruğu)
  // Maske pikselleri ve onlara komşu kontur pikselleri ayrı tuvale kopyalanır; çizimde 1 piksel kaydırılır.
  S9.ImageSprites.prototype.ikincilMaske = function (d, op, W, H, top, pv) {
    const I = this.look.ikincil;
    if (!I) return null;
    const hb = H - top,
      m = new Uint8Array(W * H),
      lum = (o) => d[o] * 0.299 + d[o + 1] * 0.587 + d[o + 2] * 0.114;
    let n = 0;
    if (I.atki) {
      const tol = I.tol || 38,
        y0 = top + Math.round(hb * 0.14),
        y1 = top + Math.round(hb * 0.5);
      let a0 = H,
        a1 = -1;
      const hit = [];
      for (let y = y0; y < y1; y++)
        for (let x = 0; x < W; x++) {
          const i = y * W + x,
            o = i * 4;
          if (!op[i]) continue;
          const e = Math.hypot(d[o] - I.atki[0], d[o + 1] - I.atki[1], d[o + 2] - I.atki[2]);
          if (e < tol) {
            hit.push(i);
            if (y < a0) a0 = y;
            if (y > a1) a1 = y;
          }
        }
      const cut = a0 + (a1 - a0) * 0.45;
      for (const i of hit)
        if (Math.floor(i / W) >= cut) {
          m[i] = 1;
          n++;
        }
    }
    if (I.sac) {
      const y1 = top + Math.round(hb * 0.24);
      for (let y = top; y < y1; y++)
        for (let x = 0; x < pv - 1; x++) {
          const i = y * W + x;
          if (op[i] && lum(i * 4) < 92) {
            m[i] = 1;
            n++;
          }
        }
    }
    if (n < 2) return null;
    const c = S9.canvas(W, H),
      im = c.ctx.createImageData(W, H),
      q = im.data;
    for (let i = 0; i < W * H; i++) {
      let al = m[i];
      if (!al && !op[i] && d[i * 4 + 3]) {
        // kontur pikseli: maskeye komşuysa onunla birlikte kayar
        const x = i % W;
        al = (x > 0 && m[i - 1]) || (x < W - 1 && m[i + 1]) || m[i - W] || m[i + W] ? 1 : 0;
      }
      if (!al) continue;
      q[i * 4] = d[i * 4];
      q[i * 4 + 1] = d[i * 4 + 1];
      q[i * 4 + 2] = d[i * 4 + 2];
      q[i * 4 + 3] = d[i * 4 + 3];
    }
    c.ctx.putImageData(im, 0, 0);
    return c.c;
  };
  // son çizilen karenin ağız noktası (nefes buharı için; ayak noktasına göre, sağa bakan karede)
  S9.ImageSprites.prototype.agiz = function () {
    return this._son ? this._son.agiz : null;
  };
  // kareyi bel çizgisinden ikiye bölerek çizer: nefeste (cn.b) bel üstü 1 piksel iner; ikincil maske (cn.dx) kayar
  function govde(g, img, f, cn, ik) {
    const b = cn ? cn.b : 0,
      Q = f.q || 1,
      w = img.width,
      hh = img.height;
    if (!b) g.drawImage(img, -f.px, -f.h, w / Q, hh / Q);
    else {
      const y = f.bel;
      g.drawImage(img, 0, y, w, hh - y, -f.px, -f.h + y / Q, w / Q, (hh - y) / Q);
      g.drawImage(img, 0, 0, w, y, -f.px, -f.h + b, w / Q, y / Q);
    }
    if (ik && cn && cn.dx && f.ik) g.drawImage(f.ik, -f.px + cn.dx, -f.h + b + (cn.dy || 0), f.ik.width / Q, f.ik.height / Q);
  }
  S9.ImageSprites.prototype.draw = function (g, anim, t, x, y, faceLeft, fps, cn) {
    const { f, X, Y, flipY, fi, h } = this.place(g, anim, t, fps);
    this._son = f;
    // poz geçişi yumuşatma: kare değişince (boşta↔konuşma, el hareketi) eski kare 0,16 sn'de erir (kare kare atlama olmasın).
    // Yürüme döngüsü, dönüş kareleri ve yön değişimi hariç. Çağrı birden çok olabilir (yansıma): durum zamana bağlı.
    let eski = null, kx = 1;
    const donus = /^(d\d|on|on34|yan|arka|arka34)$/.test(anim);
    if (t !== this._xT) {
      if (this._xFi !== undefined && fi !== this._xFi && !donus && !(anim === 'walk' && this._xAnim === 'walk') && this._xLeft === faceLeft && !flipY)
        this._xPrev = { fi: this._xFi, h: this._xH, t0: t, d: Math.min(0.16, 0.9 / this.fpsOf(anim, fps)) };
      else if (this._xLeft !== faceLeft || donus) this._xPrev = null;
      this._xFi = fi; this._xH = h; this._xAnim = anim; this._xLeft = faceLeft; this._xT = t;
    }
    if (this._xPrev && !flipY) {
      kx = (t - this._xPrev.t0) / this._xPrev.d;
      if (kx >= 0 && kx < 1) eski = this.frame(this._xPrev.fi, this._xPrev.h);
      else this._xPrev = null;
    }
    g.save();
    g.setTransform(S9.RES, 0, 0, S9.RES, 0, 0);
    if (!flipY) {
      // temas gölgesi (yansımada çizilmez)
      const C = S9.Canli;
      if (C && C.ayar.golge) {
        // katmanlı: ayak genişliğinde koyu çekirdek, iki yanda açılan yumuşak kenar (yürürken biraz daralır)
        const a0 = faceLeft ? -f.ayak[1] : f.ayak[0],
          a1 = faceLeft ? -f.ayak[0] : f.ayak[1],
          w = a1 - a0 + 1,
          dar = anim === 'walk' ? 1 : 0;
        g.fillStyle = 'rgba(5,8,14,0.22)';
        g.fillRect(X + a0 - 3 + dar, Y - 1, w + 6 - 2 * dar, 2);
        g.fillStyle = 'rgba(5,8,14,0.3)';
        g.fillRect(X + a0 - 1, Y - 1, w + 2, 2);
        g.fillStyle = 'rgba(5,8,14,0.22)';
        g.fillRect(X + a0, Y - 1, w, 1);
      } else {
        g.fillStyle = 'rgba(5,8,14,0.4)';
        g.fillRect(X - Math.round(f.px * 0.55), Y - 1, Math.round(f.px * 1.1), 2);
      }
    }
    g.translate(X, Y);
    g.scale(faceLeft ? -1 : 1, flipY ? -1 : 1);
    if (eski) {
      govde(g, eski.c, eski, cn, true);
      g.globalAlpha = kx * kx * (3 - 2 * kx);
    }
    govde(g, f.c, f, cn, true);
    g.restore();
  };
  S9.ImageSprites.prototype.drawRim = function (g, anim, t, faceLeft, fps, side, color, alpha, cn) {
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
    govde(g, f.tint[key], f, cn, false);
    g.restore();
  };
})(window.S9);
