// Yön katmanı (normal map). Odanın boyanmış hâlinden her pikselin hangi yöne baktığını çıkarır.
// İki kaynağı birleştirir:
//   1) düzlem: tavan aşağı, duvar kameraya, zemin yukarı bakar (odanın derinliği buradan gelir),
//   2) ayrıntı: boyamanın kendi açık/koyu kenarlarından kabartma (panel kenarı, boru, dolap kapağı).
// Işık hesabı bu katmanı yalnızca pişirme sırasında bir kez okur; kare başına maliyeti yoktur.
(function (S9) {
  'use strict';

  // Düzlem normalleri (x sağ, y aşağı, z kameraya doğru).
  const CEIL = [0, 0.62, 0.78], WALL = [0, 0, 1], FLOOR = [0, -0.8, 0.6];

  function planeAt(y, o) {
    if (y < o.ceil) return CEIL;
    if (y >= o.floor0 && y < o.floor1) return FLOOR;
    return WALL;
  }

  // canvas: odanın boyanmış katmanı. Dönen dizi: piksel başına [nx, ny, nz].
  S9.buildNormals = function (canvas, w, h, opts) {
    const o = Object.assign({ ceil: 37, floor0: 200, floor1: 241, strength: 2.2 }, opts || {});
    const src = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    // yükseklik = parlaklık, 3x3 kutu ortalamasıyla yumuşatılır (doku kumlanması kabartma sayılmasın)
    const lum = new Float32Array(w * h);
    for (let i = 0, j = 0; i < lum.length; i++, j += 4) lum[i] = (src[j] * 0.3 + src[j + 1] * 0.59 + src[j + 2] * 0.11) / 255;
    const hgt = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        s += lum[yy * w + xx]; n++;
      }
      hgt[y * w + x] = s / n;
    }
    const H = (x, y) => hgt[S9.clamp(y, 0, h - 1) * w + S9.clamp(x, 0, w - 1)];
    const out = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // Sobel eğimi
      const gx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x - 1, y) + H(x - 1, y + 1));
      const gy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1)) - (H(x - 1, y - 1) + 2 * H(x, y - 1) + H(x + 1, y - 1));
      const P = planeAt(y, o);
      let nx = P[0] - gx * o.strength, ny = P[1] - gy * o.strength, nz = P[2];
      const l = Math.hypot(nx, ny, nz) || 1;
      const i = (y * w + x) * 3;
      out[i] = nx / l; out[i + 1] = ny / l; out[i + 2] = nz / l;
    }
    return out;
  };

  S9.NORMAL_ROOMS = ['lab', 'koridor', 'altgecit', 'hucre', 'kazan']; // üretilmiş görselli odalar hariç
  S9.normalLightOn = function () {
    try { return new URLSearchParams(location.search).get('isik') !== 'eski'; } catch (e) { return true; }
  };

  // Deneme sürümü: L tuşu yön katmanlı ışık ile bugünkü ışık arasında geçiş yapar.
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyL' || !S9.World || !S9.World.rooms) return;
    S9.NORMAL_ROOMS.forEach(id => {
      const R = S9.World.rooms[id];
      if (!R || !R.bakedAlt) return;
      const t = R.baked; R.baked = R.bakedAlt; R.bakedAlt = t; R.oldLight = !R.oldLight;
    });
    const R = S9.World.rooms[S9.NORMAL_ROOMS[0]];
    if (!R || !R.bakedAlt) return;
    let tag = document.getElementById('nm-tag');
    if (!tag) { tag = document.createElement('div'); tag.id = 'nm-tag'; tag.style.cssText = 'position:fixed;top:8px;left:8px;padding:3px 8px;background:rgba(14,18,26,.9);color:#f2b049;font:12px system-ui;border:1px solid #3b4656;z-index:99'; document.body.appendChild(tag); }
    tag.textContent = R.oldLight ? 'Işık: bugünkü (L)' : 'Işık: yön katmanlı (L)';
  });

  // Hata ayıklama: yön katmanını klasik mor-mavi normal map görüntüsü olarak çizer.
  S9.normalsToCanvas = function (nrm, w, h) {
    const c = S9.canvas(w, h), im = c.ctx.createImageData(w, h);
    for (let p = 0; p < w * h; p++) {
      im.data[p * 4] = (nrm[p * 3] * 0.5 + 0.5) * 255;
      im.data[p * 4 + 1] = (-nrm[p * 3 + 1] * 0.5 + 0.5) * 255;
      im.data[p * 4 + 2] = (nrm[p * 3 + 2] * 0.5 + 0.5) * 255;
      im.data[p * 4 + 3] = 255;
    }
    c.ctx.putImageData(im, 0, 0);
    return c;
  };
})(window.S9);
