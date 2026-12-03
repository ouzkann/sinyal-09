// Dış dünya: tipi altında karlı dağlar ve uzaktaki kule. Pencerelerin arkasında paralaksla kayar.
(function (S9) {
  'use strict';
  const P = S9.PAL, paint = S9.paint;

  function ridge(r, w, base, amp, rough) {
    const pts = new Array(w + 1);
    let seg = 128;
    const n = Math.ceil(w / seg) + 1;
    const ctrl = [];
    for (let i = 0; i <= n; i++) ctrl.push(base - r() * amp);
    for (let x = 0; x <= w; x++) {
      const i = Math.floor(x / seg), t = S9.smooth((x % seg) / seg);
      pts[x] = S9.lerp(ctrl[i], ctrl[i + 1], t);
    }
    // ince kırılımlar
    for (let o = 32, a = amp * rough; o >= 2; o >>= 1, a *= 0.55) {
      let prev = (r() - 0.5) * a;
      for (let x = 0; x <= w; x += o) {
        const nx = (r() - 0.5) * a;
        for (let k = 0; k < o && x + k <= w; k++) pts[x + k] += S9.lerp(prev, nx, k / o);
        prev = nx;
      }
    }
    return pts;
  }

  S9.paintOutside = function (w, h, seed) {
    const r = S9.rng(seed || 77);
    const L = S9.canvas(w, h), g = L.ctx;
    // gökyüzü: tepeden aşağı soğuk, ufukta sise karışan
    const sky = [S9.hex('#2b3546'), S9.hex('#46556b'), S9.hex('#6f7f95'), S9.hex('#93a2b5')];
    for (let y = 0; y < h; y++) {
      const t = y / h * (sky.length - 1);
      for (let x = 0; x < w; x++) {
        const tt = t + (S9.bayer(x, y) - 0.5) * 0.5;
        const i = S9.clamp(Math.floor(tt), 0, sky.length - 2);
        const f = S9.clamp(tt - i, 0, 1) > 0.5 ? 1 : 0;
        g.fillStyle = S9.rgb(sky[i + f]);
        g.fillRect(x, y, 1, 1);
      }
    }
    // sıradağlar: tepe tepe çizilir; her tepenin ışık alan sol yüzü ve gölgede kalan sağ yüzü
    const layers = [
      { n: 9, base: h * 0.70, hMin: h * 0.22, hMax: h * 0.48, snow: '#c6d0dc', snowSh: '#8f9db1', rock: '#7d8a9e', rockSh: '#5f6c82', fog: '#a3b0c1' },
      { n: 6, base: h * 0.86, hMin: h * 0.25, hMax: h * 0.5, snow: '#dbe3ec', snowSh: '#9aa8bb', rock: '#68758b', rockSh: '#4c586e', fog: '#b3bfcd' },
    ];
    layers.forEach((Ly, li) => {
      const peaks = [];
      for (let i = 0; i < Ly.n; i++) peaks.push({ x: (i + 0.3 + r() * 0.5) * w / Ly.n, hh: Ly.hMin + r() * (Ly.hMax - Ly.hMin),
        sl: 0.9 + r() * 0.7, sr: 0.8 + r() * 0.7, drift: (r() - 0.5) * 0.5, ph: r() * 9 });
      peaks.sort((a, b) => a.hh - b.hh);
      for (const pk of peaks) {
        const py = Math.round(Ly.base - pk.hh);
        for (let y = py; y < h; y++) {
          const dy = y - py;
          const jag = Math.sin(dy * 0.5 + pk.ph) * 1.5 + Math.sin(dy * 0.17 + pk.ph * 2) * 3;
          const xl = Math.round(pk.x - dy * pk.sl + jag), xr = Math.round(pk.x + dy * pk.sr - jag * 0.7);
          const ridge = pk.x + dy * pk.drift + Math.sin(dy * 0.12 + pk.ph) * 3;
          const snowLine = pk.hh * 0.42 + Math.sin(pk.ph) * 6;
          for (let x = Math.max(0, xl); x <= Math.min(w - 1, xr); x++) {
            const lit = x < ridge;
            const gul = ((x - pk.x) * (lit ? 0.55 : -0.55) + dy * 0.8 + pk.ph * 10);
            const streak = ((gul % 11) + 11) % 11 < 3.2;
            const snowy = dy < snowLine + Math.sin(x * 0.3) * 3 || (streak && dy < pk.hh * 0.85);
            let c = snowy ? (lit ? Ly.snow : Ly.snowSh) : (lit ? Ly.rock : Ly.rockSh);
            if (x === xl || (x === Math.round(ridge) && dy > 3)) c = lit ? Ly.snowSh : Ly.rockSh;
            if (dy < 2) c = Ly.snow;
            g.fillStyle = c; g.fillRect(x, y, 1, 1);
          }
        }
      }
      // tepe eteklerinde sis
      for (let y = Math.round(Ly.base - 14); y < Ly.base + 16 && y < h; y++)
        for (let x = 0; x < w; x++) if (S9.bayer(x, y) < 0.5 - Math.abs(y - Ly.base) * 0.03) paint.px(g, x, y, Ly.fog);
    });
    // yakın tepe + kule
    const hill = ridge(r, w, h * 0.9, h * 0.18, 0.3);
    for (let x = 0; x < w; x++) for (let y = Math.round(hill[x]); y < h; y++)
      paint.px(g, x, y, y - hill[x] < 2 ? P.white : (S9.bayer(x, y) < 0.15 ? '#b4c1d1' : P.snow));
    const tx = Math.round(w * 0.18), ty = Math.round(hill[tx]);
    // kafes kule
    for (let y = ty - 46; y < ty; y++) {
      const half = Math.round(1 + (y - (ty - 46)) * 0.09);
      paint.px(g, tx - half, y, '#2a3342'); paint.px(g, tx + half, y, '#2a3342');
      if ((y - ty) % 6 === 0) paint.rect(g, tx - half, y, half * 2 + 1, 1, '#3a4556');
      if ((y - ty) % 6 === 3) paint.px(g, tx, y, '#3a4556');
    }
    paint.rect(g, tx - 4, ty - 49, 9, 3, '#2a3342');
    paint.rect(g, tx, ty - 58, 1, 9, '#2a3342');
    paint.rect(g, tx - 6, ty - 4, 13, 4, '#3b4555'); // küçük kulübe
    paint.rect(g, tx - 6, ty - 5, 13, 1, P.white);
    S9.towerTop = { x: tx, y: ty - 58 };
    return L;
  };

  // Kar taneleri: üç derinlik katmanı, rüzgârla çapraz. Yalnızca pencere bölgelerinde çizilir.
  S9.Snow = function (count, seed) {
    const r = S9.rng(seed || 5);
    this.p = [];
    for (let i = 0; i < count; i++) this.p.push({ x: r() * 900, y: r() * 300, z: r(), s: r() });
  };
  S9.Snow.prototype.draw = function (g, t, x0, y0, w, h, camX, reduced) {
    const speed = reduced ? 0.5 : 1;
    for (const q of this.p) {
      const vx = (28 + q.z * 60) * speed, vy = (24 + q.z * 40) * speed;
      const X = x0 + ((((q.x + vx * t - camX * (0.25 + q.z * 0.5)) % w) + w) % w);
      const Y = y0 + ((((q.y + vy * t + Math.sin(t * 1.3 + q.s * 9) * 3) % h) + h) % h);
      g.globalAlpha = 0.45 + q.z * 0.55;
      g.fillStyle = q.z > 0.7 ? '#f4f8fc' : '#c9d4e2';
      g.fillRect(X | 0, Y | 0, q.z > 0.85 ? 2 : 1, q.z > 0.92 ? 2 : 1);
    }
    g.globalAlpha = 1;
  };
})(window.S9);

