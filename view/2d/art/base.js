// SİNYAL 09 — çekirdek yardımcılar. Tüm modüller tek bir global ad alanını (S9) paylaşır;
// böylece oyun file:// üzerinden de, sunucu olmadan da açılır.
window.S9 = window.S9 || {};
(function (S9) {
  'use strict';

  S9.W = 512;           // iç çözünürlük (piksel sanat ızgarası)
  S9.H = 288;
  S9.FLOOR_BACK = 211;  // yürüme bandının arka sınırı (ayak y)
  S9.FLOOR_FRONT = 237; // yürüme bandının ön sınırı
  S9.RES = 3;           // ekran tuvali = oyun birimi x RES (üretilmiş arka planlar bu çözünürlükte çizilir)

  // Gömülü görselleri (S9.IMAGES, data: adresleri) yükler; oyun açılmadan önce beklenir.
  S9.IMG = {};
  S9.loadImages = function () {
    const src = S9.IMAGES || {};
    return Promise.all(Object.keys(src).map(k => new Promise(res => {
      const im = new Image();
      im.onload = () => { S9.IMG[k] = im; res(); };
      im.onerror = () => { console.warn('görsel yüklenemedi: ' + k); res(); };
      im.src = src[k];
    })));
  };

  // Tohumlu rastgele sayı üreteci: aynı tohum = aynı doku, her açılışta aynı dünya.
  S9.rng = function (seed) {
    let s = seed >>> 0 || 1;
    const f = function () {
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5; s >>>= 0;
      return (s >>> 0) / 4294967296;
    };
    f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  };

  // 4x4 Bayer matrisi: ışık ve gölge geçişlerini piksel sanata uygun basamaklara böler.
  S9.BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  S9.bayer = (x, y) => S9.BAYER[(y & 3) * 4 + (x & 3)];

  S9.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  S9.lerp = (a, b, t) => a + (b - a) * t;
  S9.smooth = (t) => t * t * (3 - 2 * t);

  S9.hex = function (h) {
    if (Array.isArray(h)) return h;
    if (h[0] === 'r') return h.slice(h.indexOf('(') + 1, -1).split(',').slice(0, 3).map(Number);
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  S9.rgb = (c) => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
  S9.shade = function (h, k) { // k<1 koyulaştırır, k>1 açar
    const c = typeof h === 'string' ? S9.hex(h) : h;
    return S9.rgb(c.map(v => S9.clamp(k >= 1 ? v + (255 - v) * (k - 1) : v * k, 0, 255)));
  };
  S9.mix = function (a, b, t) {
    const A = typeof a === 'string' ? S9.hex(a) : a, B = typeof b === 'string' ? S9.hex(b) : b;
    return S9.rgb([0, 1, 2].map(i => S9.lerp(A[i], B[i], t)));
  };

  S9.canvas = function (w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx, w, h };
  };

  // Ana palet: soğuk mavi-gri gövde, sıcak sarı-turuncu ışık.
  S9.PAL = {
    ink: '#0a0d13', deep: '#10151d', night: '#161c26', steel0: '#1b222d', steel1: '#222b37',
    steel2: '#2a3442', steel3: '#333f4f', steel4: '#3e4b5c', steel5: '#4b596b', steel6: '#5c6a7d',
    steel7: '#738193', steel8: '#8f9caf', frost: '#b9c6d6', snow: '#dde6f0', white: '#eef3f8',
    rust0: '#3d2419', rust1: '#5a3020', rust2: '#7a4428', rust3: '#9a5a32', copper: '#a8693a',
    warm0: '#6e3d16', warm1: '#a8601f', warm2: '#d98a2b', warm3: '#f2b049', warm4: '#ffd884', warm5: '#fff1c4',
    green0: '#26302d', green1: '#33403b', green2: '#43534c', green3: '#566a61',
    red0: '#4a1712', red1: '#7d2318', red2: '#b23a25', red3: '#e0573a',
    cyan0: '#1d3a44', cyan1: '#2d6170', cyan2: '#4fa3b3', cyan3: '#9fe3ea',
    wood0: '#3b2416', wood1: '#5a3820', wood2: '#7d5230', wood3: '#a06c40',
    fabric0: '#5d2a22', fabric1: '#8a3a2c', fabric2: '#b8574a',
  };

  // Basit olay yayıcı (sahne betikleri, kayıt sistemleri arası haberleşme).
  S9.bus = {
    h: {},
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); },
    emit(e, d) { (this.h[e] || []).forEach(f => f(d)); },
  };

  S9.wait = (ms) => new Promise(r => setTimeout(r, ms));
})(window.S9);

