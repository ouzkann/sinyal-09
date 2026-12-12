// SİNYAL 09 — çekirdek yardımcılar. Tüm modüller tek bir global ad alanını (S9) paylaşır;
// böylece oyun file:// üzerinden de, sunucu olmadan da açılır.
window.S9 = window.S9 || {};
(function (S9) {
  'use strict';

  S9.W = 512;           // iç çözünürlük (piksel sanat ızgarası)
  S9.H = 288;
  S9.FLOOR_BACK = 211;  // yürüme bandının arka sınırı (ayak y)
  S9.FLOOR_FRONT = 237; // yürüme bandının ön sınırı
  S9.RES = 2;           // ekran tuvali = oyun birimi x RES (üretilmiş arka planlar bu çözünürlükte çizilir)

  // Gömülü görselleri (S9.IMAGES, data: adresleri) yükler; oyun açılmadan önce beklenir.
  S9.IMG = {};
  S9.loadImages = function () {
    const src = S9.IMAGES || {};
    return Promise.all(Object.keys(src).map(k => new Promise(res => {
      const im = new Image();
      im.onload = () => { S9.IMG[k] = im; res(); };
      im.onerror = () => { console.warn('görsel yüklenemedi: ' + k); res(); };
      im.src = src[k];
    }))).then(S9.karakterSetiSec);
  };

  // Karakter seti: yeni animasyonlar (Oğuzkan'ın GIF'leri) varsayılan; ?eski=1, S9_ESKI ya da F8 ile eski set.
  // Eski şeritler assets/gorseller/<ad>_eski.webp + sprite_meta karakterler.<ad>_eski (tools/gif_karakter.py yedekler).
  S9.KARAKTER_ESKI = !!window.S9_ESKI || new URLSearchParams(location.search).get('eski') === '1' ||
    (function () { try { return localStorage.getItem('s9_eski') === '1'; } catch (e) { return false; } })();
  S9.karakterSetiSec = function () {
    if (!S9.KARAKTER_ESKI) return;
    ['player', 'selin', 'burak', 'elif', 'hasan'].forEach(function (id) {
      if (S9.IMG[id + '_eski'] && S9.SPRITE_META[id + '_eski']) { S9.IMG[id] = S9.IMG[id + '_eski']; S9.SPRITE_META[id] = S9.SPRITE_META[id + '_eski']; }
    });
  };
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'F8') return;
    e.preventDefault();
    try { localStorage.setItem('s9_eski', S9.KARAKTER_ESKI ? '0' : '1'); } catch (x) { /* depolama kapalı */ }
    const u = new URL(location.href); u.searchParams.delete('eski'); if (!S9.KARAKTER_ESKI) u.searchParams.set('eski', '1');
    location.href = u.href;
  });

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

  // Palet (yalnız kodla çizilen parçalar: yan duvar, kapı, tabela, panolar)
  S9.PAL = {
    ink: '#0a0d13', deep: '#10151d', night: '#161c26',
    steel0: '#1b222d', steel1: '#222b37', steel2: '#2a3442', steel3: '#333f4f', steel4: '#3e4b5c', steel5: '#4b596b', steel6: '#5c6a7d', frost: '#b9c6d6',
  };

})(window.S9);

