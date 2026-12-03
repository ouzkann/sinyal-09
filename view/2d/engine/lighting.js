// Işık sistemi. Sahne önce düz boyanır, sonra:
//   1) çarpım (multiply) katmanı: ortam karanlığı + ışıkların aydınlattığı alanlar,
//   2) ekleme (lighter) katmanı: lamba parıltıları, zemindeki ıslak yansımalar.
// Durağan ışıklar oda başına bir kez "pişirilir"; hikâyeye bağlı ışıklar (sessiz iz, hücre,
// arıza, acil durum) her karede yoğunluk çarpanıyla çizilir. Tüm geçişler Bayer ile basamaklanır.
(function (S9) {
  'use strict';
  const LEVELS = 14;

  function q(v, x, y) { return Math.min(1, Math.floor(v * LEVELS + S9.bayer(x, y)) / LEVELS); }

  function falloff(L, dx, dy) {
    let d = Math.hypot(dx, dy * (L.squash || 1)) / L.r;
    if (d >= 1) return 0;
    let f = (1 - d); f = f * f;
    if (L.type === 'cone') {
      if (dy < -2) return f * 0.12;
      const spread = L.spread || 0.9;
      const a = Math.abs(dx) / (Math.max(1, dy) * spread);
      f *= a < 1 ? 1 : Math.max(0, 1 - (a - 1) * 1.6);
    }
    return f;
  }

  // Bir ışığın piksel katkısını hesaplayan ortak fonksiyon.
  // Yön katmanı varsa (nrm): ışığın yüzeye geliş açısı hesaba katılır (Lambert).
  // NM.lit: açının etkisi (0 = yok, 1 = tam). NM.gain: ortalama parlaklığı eskisine yakın tutar.
  const NM = { lit: 1.0, gain: 2.2, z: 26, ambUp: 0.55, amb: 0.75, flatAmb: 0.82 };
  S9.NM = NM;
  function lambert(nrm, x, y, w, L) {
    const i = (y * w + x) * 3;
    let dx = L.x - x, dy = L.y - y, dz = L.z == null ? NM.z : L.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const dot = (nrm[i] * dx + nrm[i + 1] * dy + nrm[i + 2] * dz) / d;
    return ((1 - NM.lit) + NM.lit * Math.max(0, dot)) * NM.gain;
  }

  function bakeInto(buf, w, h, lights, ambient, mode, nrm) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let R = mode === 'mul' ? ambient[0] : 0, G = mode === 'mul' ? ambient[1] : 0, B = mode === 'mul' ? ambient[2] : 0;
      if (nrm && mode === 'mul') {
        // ortam ışığı yukarıdan ve önden gelir: yukarı bakan yüzeyler biraz daha aydınlık
        const i = (y * w + x) * 3;
        const up = Math.max(0, -nrm[i + 1] * 0.55 + nrm[i + 2] * 0.835);
        const k = (1 - NM.ambUp) + NM.ambUp * up * 1.15;
        R *= k; G *= k; B *= k;
      }
      for (const L of lights) {
        if (mode === 'mul') {
          let f = falloff(L, x - L.x, y - L.y) * L.int;
          if (nrm && f > 0) f *= lambert(nrm, x, y, w, L);
          if (f > 0) { R += L.c[0] * f; G += L.c[1] * f; B += L.c[2] * f; }
        } else {
          // çekirdek parıltı
          const gr = L.glow || 0;
          if (gr > 0) {
            const d = Math.hypot(x - L.x, y - L.y) / gr;
            if (d < 1) { const f = (1 - d) * (1 - d) * (L.glowInt || 0.55); R += L.c[0] * f; G += L.c[1] * f; B += L.c[2] * f; }
          }
          // zemindeki ıslak yansıma: lambanın altında dikey sıcak leke
          if (L.reflect && y > L.reflect.y0 && y < L.reflect.y1) {
            const dx = Math.abs(x - L.x) / (L.reflect.w || 10);
            if (dx < 1) {
              const t = (y - L.reflect.y0) / (L.reflect.y1 - L.reflect.y0);
              const f = (1 - dx) * (1 - t) * (L.reflect.int || 0.35);
              R += L.c[0] * f; G += L.c[1] * f; B += L.c[2] * f;
            }
          }
        }
      }
      const i = (y * w + x) * 4;
      buf[i] = q(Math.min(1, R / 255), x, y) * 255;
      buf[i + 1] = q(Math.min(1, G / 255), x + 1, y) * 255;
      buf[i + 2] = q(Math.min(1, B / 255), x, y + 1) * 255;
      buf[i + 3] = 255;
    }
  }

  S9.bakeLights = function (w, h, lights, ambient, windows, nrm) {
    const L = lights.map(l => Object.assign({}, l, { c: S9.hex(l.color) }));
    const mul = S9.canvas(w, h), add = S9.canvas(w, h);
    const im1 = mul.ctx.createImageData(w, h), im2 = add.ctx.createImageData(w, h);
    bakeInto(im1.data, w, h, L, S9.hex(ambient).map(c => nrm ? c * NM.amb : c), 'mul', nrm);
    bakeInto(im2.data, w, h, L, null, 'add');
    // pencere camı: dış dünya kendi ışığıyla görünür, iç lambalar cama vurmaz
    (windows || []).forEach(wd => {
      for (let y = wd.y; y < wd.y + wd.h; y++) for (let x = wd.x; x < wd.x + wd.w; x++) {
        const i = (y * w + x) * 4;
        im1.data[i] = 196; im1.data[i + 1] = 204; im1.data[i + 2] = 218;
        im2.data[i] = im2.data[i + 1] = im2.data[i + 2] = 0;
      }
    });
    mul.ctx.putImageData(im1, 0, 0); add.ctx.putImageData(im2, 0, 0);
    return { mul, add };
  };

  // Dinamik ışık için önceden hazırlanmış sprite (radyal ya da koni).
  const spriteCache = {};
  S9.lightSprite = function (L) {
    const key = [L.r, L.color, L.type, L.spread, L.squash, L.int].join('|');
    if (spriteCache[key]) return spriteCache[key];
    const s = S9.canvas(L.r * 2, L.r * 2), c = S9.hex(L.color);
    const im = s.ctx.createImageData(s.w, s.h);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const f = falloff(L, x - L.r, y - L.r) * (L.int || 1);
      const i = (y * s.w + x) * 4;
      im.data[i] = q(c[0] / 255 * f, x, y) * 255;
      im.data[i + 1] = q(c[1] / 255 * f, x + 1, y) * 255;
      im.data[i + 2] = q(c[2] / 255 * f, x, y + 1) * 255;
      im.data[i + 3] = 255;
    }
    s.ctx.putImageData(im, 0, 0);
    spriteCache[key] = s;
    return s;
  };

  // Kare başına birleştirme.
  S9.Lighting = function () {
    this.buf = S9.canvas(S9.W, S9.H);
    this.glow = S9.canvas(S9.W, S9.H);
  };
  // room.baked = {mul, add}; dyn = [{x,y,r,color,int,k}] (k: 0..1 anlık yoğunluk)
  // Çarpım tamponunu hazırlar. baked: hangi pişirme kullanılacak (oda yüzeyi için yön katmanlı,
  // karakterler ve öndeki duvarlar için düz). Oda dışında kalan alan ortam rengiyle doldurulur.
  S9.Lighting.prototype.mulBuf = function (room, camX, dyn, darkness, baked) {
    const b = this.buf.ctx;
    b.globalCompositeOperation = 'source-over';
    b.globalAlpha = 1;
    b.fillStyle = S9.rgb(S9.hex(room.ambient).map(c => c * 0.8));
    b.fillRect(0, 0, S9.W, S9.H);
    b.drawImage(baked.mul.c, -Math.round(camX - room.x0), 0);
    b.globalCompositeOperation = 'lighter';
    for (const L of dyn) {
      if (L.k <= 0.01) continue;
      const sp = S9.lightSprite(L);
      b.globalAlpha = S9.clamp(L.k, 0, 1);
      b.drawImage(sp.c, Math.round(L.x - camX - L.r), Math.round(L.y - L.r));
    }
    b.globalAlpha = 1;
    // ek karartma (elektrik kesintisi vb.)
    if (darkness > 0) {
      b.globalCompositeOperation = 'multiply';
      b.fillStyle = S9.rgb([255 * (1 - darkness), 255 * (1 - darkness * 0.92), 255 * (1 - darkness * 0.8)]);
      b.fillRect(0, 0, S9.W, S9.H);
    }
    b.globalCompositeOperation = 'source-over';
    return this.buf.c;
  };

  // Parıltı tamponu: lamba çekirdekleri ve zemindeki ıslak yansımalar (eklemeli).
  S9.Lighting.prototype.glowBuf = function (room, camX, dyn) {
    const gl = this.glow.ctx;
    gl.globalCompositeOperation = 'source-over';
    gl.clearRect(0, 0, S9.W, S9.H);
    gl.drawImage(room.baked.add.c, -Math.round(camX - room.x0), 0);
    gl.globalCompositeOperation = 'lighter';
    for (const L of dyn) {
      if (L.k <= 0.01 || !L.glow) continue;
      const gs = S9.lightSprite({ r: L.glow, color: L.color, type: 'radial', int: L.glowInt || 0.6 });
      gl.globalAlpha = S9.clamp(L.k, 0, 1);
      gl.drawImage(gs.c, Math.round(L.x - camX - L.glow), Math.round(L.y - L.glow));
    }
    gl.globalAlpha = 1; gl.globalCompositeOperation = 'source-over';
    return this.glow.c;
  };
})(window.S9);

