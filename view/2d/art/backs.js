/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  const a = (t) => [parseInt(t.slice(1, 3), 16), parseInt(t.slice(3, 5), 16), parseInt(t.slice(5, 7), 16)],
    n = (t, a, n) => t.map((t, s) => Math.round(t + (a[s] - t) * n)),
    s = 1.8,
    o = Math.round(82.8),
    e = Math.round(41.4),
    c = {
      player: {
        H: 50,
        sw: 8,
        hair: "#5a3a28",
        skin: "#c08a62",
        jacket: "#d29a2a",
        scarf: "#a8323a",
        pants: "#46362e",
        boots: "#7a5a3a",
        glove: "#2a2630",
        stripe: "#d8d4c8",
        bun: !0,
        pack: "#5b6240",
      },
      burak: {
        H: 52,
        sw: 7,
        hair: "#17151a",
        skin: "#a8754f",
        jacket: "#2f8a45",
        scarf: "#2c6a3c",
        pants: "#26304a",
        boots: "#7a5a3a",
        glove: "#22222a",
        stripe: "#c58a58",
        phones: !0,
      },
      selin: {
        H: 49,
        sw: 7,
        hair: "#6b3a24",
        skin: "#c08a62",
        jacket: "#c8452a",
        scarf: "#8ea4bc",
        pants: "#5a5c3c",
        boots: "#7a5a3a",
        glove: "#2a2a2a",
        stripe: "#d0a07a",
        tail: !0,
      },
      elif: {
        H: 46,
        sw: 7,
        hair: "#2a1d1c",
        skin: "#cf9a74",
        jacket: "#e6eaf0",
        scarf: "#f4f6f9",
        pants: "#2a3550",
        boots: "#7a5a3a",
        glove: "#1e2230",
        stripe: "#c8a080",
        bun: !0,
      },
      hasan: {
        H: 46,
        sw: 10,
        hair: "#9a9ca4",
        skin: "#b98a68",
        jacket: "#243a6a",
        scarf: "#46567e",
        pants: "#22305a",
        boots: "#6c5236",
        glove: "#1e2230",
        stripe: "#c08a60",
        beanie: "#a83e3a",
      },
    };
  function i(t, n) {
    ((this.front = !!n),
      (this.d = Object.assign({ id: t }, c[t])),
      (this.heightU = this.d.H + 2),
      (this.nat = {}),
      (this.cache = {}),
      (this.pal = {}));
    for (const t of [
      "hair",
      "skin",
      "jacket",
      "scarf",
      "pants",
      "boots",
      "glove",
      "stripe",
      "beanie",
      "pack",
    ])
      this.d[t] && (this.pal[t] = a(this.d[t]));
  }
  const r = (t, a) => n(t, [8, 10, 18], a),
    h = (t, a) => n(t, [255, 244, 224], a);
  i.prototype.native = function (a, c) {
    const i = a + c;
    if (this.nat[i]) return this.nat[i];
    const f = this.front,
      l = this.d,
      p = this.pal,
      d = l.H,
      u = l.sw,
      k = o,
      b = Math.round(d * s) + 2,
      M = new Array(k * b).fill(null),
      g = (t, a, n) => {
        if (((t = Math.round(t)), (a = Math.round(a)), t < 0 || a < 0 || t >= k || a >= b || !n)) return;
        const s =
          9 *
          ((t, a) => {
            let n = (374761393 * t + 668265263 * a + 17) >>> 0;
            return ((n = (1274126177 * (n ^ (n >>> 13))) >>> 0), (255 & (n ^ (n >>> 16))) / 255 - 0.5);
          })(t, a);
        M[a * k + t] = [n[0] + s, n[1] + s, n[2] + 1.1 * s];
      },
      w = (t) => Math.round(t * s),
      m = (t, a, n, s, o) => {
        const c = w(t),
          i = w(t + n),
          r = w(a),
          h = w(a + s);
        for (let t = r; t < h; t++) for (let a = c; a < i; a++) g(e + a, 1 + t, o);
      },
      v = "walk" === a,
      x = "work" === a,
      I = v ? c % 4 : -1,
      S = !v || (1 !== I && 3 !== I) ? 0 : -1,
      j = 0 === I ? 2 : 0,
      y = 2 === I ? 2 : 0,
      H = 0 === I ? 1 : 2 === I ? -1 : 0,
      E = 2 + S,
      R = p.pants,
      D = p.jacket,
      T = d - 19 + S,
      U = (t, a, n) => {
        const s = d - 6 - T - a;
        (m(t, T, 6, s, R),
          m(t + (n < 0 ? 4 : 0), T, 2, s, r(R, 0.3)),
          m(t + (n < 0 ? 0 : 5), T + 1, 1, s - 1, h(R, 0.14)),
          m(t + (n < 0 ? 0 : 1), T + 1, 5, 4, r(R, 0.1)),
          m(t + (n < 0 ? 0 : 1), T + 1, 5, 1, h(R, 0.16)),
          m(t + (n < 0 ? 0 : 1), T + 5, 5, 1, r(R, 0.4)),
          s > 9 && (m(t + 1, T + 8, 4, 3, r(R, 0.16)), m(t + 1, T + 8, 4, 1, h(R, 0.08))),
          m(t, T + s - 2, 6, 2, r(R, 0.22)));
        const o = d - 6 - a,
          e = p.boots;
        (m(t - 1, o, 8, 2, [150, 134, 104]),
          m(t - 1, o + 1, 8, 1, r([150, 134, 104], 0.25)),
          m(t - 1, o + 2, 8, 2, e),
          m(t, o + 2, 3, 1, h(e, 0.3)),
          m(t + 4, o + 3, 2, 2, r(e, 0.25)),
          m(t - 1, d - 2 - a, 8, 2, r(e, 0.6)),
          m(t + (n < 0 ? -1 : 5), d - 2 - a, 2, 1, r(e, 0.75)));
      };
    (U(-8, j, -1), U(2, y, 1));
    const A = E + 12,
      B = T - A + 4;
    for (let t = 0; t < B; t++) {
      const a = t / B;
      let n =
        u +
        (a < 0.08 ? -2 : a < 0.16 ? -1 : 0) -
        (a > 0.2 && a < 0.8 ? Math.round(3.4 * a) : 0) +
        (a > 0.84 ? 1 : 0);
      const s = -n,
        o = 2 * n;
      let e = a > 0.55 ? r(D, 0.1) : D;
      a > 0.5 && (7 * t) % 5 == 0 && (e = r(e, 0.1));
      for (let a = 0; a < o; a++) {
        let n = e;
        (a < 2 ? (n = r(e, 0.26)) : a < 4 ? (n = r(e, 0.1)) : a > o - 3 && (n = h(e, 0.14)),
          m(s + a, A + t, 1, 1, n));
      }
    }
    (m(3 - u, A, 2 * u - 6, 1, h(D, 0.34)),
      m(2 - u, A + 4, 2 * u - 4, 1, r(D, 0.3)),
      m(0, A + 5, 1, B - 12, f ? h(D, 0.28) : r(D, 0.32)),
      m(3 - u, A + B - 8, 2 * u - 6, 2, [26, 26, 34]),
      m(-1, A + B - 8, 2, 2, [120, 120, 130]),
      m(1 - u, A + B - 3, 2 * u - 2, 1, r(D, 0.34)));
    const O = A + 1,
      q = Math.round(0.68 * B),
      z = (t, a, n) => {
        const s = t < 0 ? -u - 3 : u;
        if (x) {
          const a = O + 1,
            o = 9 + n;
          (m(s + (t < 0 ? 1 : -1), a, 3, o, r(D, 0.16)),
            m(s + (t < 0 ? 1 : 0), a, 1, o, h(D, 0.05)),
            m(s, a + o - 2, 4, 3, r(D, 0.3)),
            m(s + (t < 0 ? 1 : 0), a + o + 1, 3, 3, p.glove),
            m(s + 1, a + o + 1, 1, 1, [90, 90, 104]));
        } else
          (m(s, O + a, 3, q, r(D, t < 0 ? 0.26 : 0.1)),
            m(s + (t < 0 ? 0 : 2), O + a, 1, q, t < 0 ? r(D, 0.4) : h(D, 0.12)),
            m(s, O + a + Math.round(0.5 * q), 3, 1, r(D, 0.35)),
            p.stripe && m(s, O + a + 5, 3, 2, p.stripe),
            m(s, O + a + q - 2, 3, 2, r(D, 0.4)),
            m(s, O + a + q, 3, 4, p.glove),
            m(s + (t < 0 ? 0 : 2), O + a + q + 1, 1, 2, [96, 96, 110]));
      };
    if ((z(-1, H, x ? (c % 2) * 2 : 0), z(1, -H, x ? ((c + 1) % 2) * 2 : 0), p.pack && f)) {
      const t = [44, 46, 36];
      (m(-5, A + 1, 2, 12, t),
        m(3, A + 1, 2, 12, t),
        m(-5, A + 10, 10, 1, t),
        m(-5, A + 10, 2, 2, [140, 140, 130]));
    }
    if (p.pack && !f) {
      const t = p.pack,
        a = A + 1,
        n = B - 4;
      (m(-8, a, 16, n, t),
        m(-8, a, 16, 3, h(t, 0.22)),
        m(-8, a + 3, 16, 1, r(t, 0.35)),
        m(-8, a, 1, n, r(t, 0.34)),
        m(7, a, 1, n, r(t, 0.28)),
        m(6, a + 1, 1, n - 2, h(t, 0.1)),
        m(-6, a + 9, 12, n - 11, r(t, 0.22)),
        m(-6, a + 9, 12, 1, h(t, 0.2)),
        m(-6, a + n - 3, 12, 1, r(t, 0.4)),
        m(-1, a + 3, 2, 6, [64, 62, 54]),
        m(-1, a + 7, 2, 2, [150, 146, 130]),
        m(-4, a + 12, 3, 4, r(t, 0.1)),
        m(1, a + 12, 3, 4, r(t, 0.1)),
        m(-9, a + 4, 1, n - 6, [40, 44, 32]),
        m(8, a + 4, 1, n - 6, [40, 44, 32]),
        m(-8, a + n - 3, 16, 3, r(t, 0.5)));
    }
    const C = p.scarf;
    (m(-7, E + 10, 14, 5, C),
      m(-7, E + 10, 14, 1, h(C, 0.26)),
      m(-7, E + 14, 14, 1, r(C, 0.34)),
      m(-6, E + 12, 12, 1, r(C, 0.2)),
      m(-3, E + 11, 1, 3, r(C, 0.25)),
      m(2, E + 10, 1, 4, h(C, 0.16)),
      m(-7, E + 11, 1, 3, r(C, 0.3)));
    const F = p.hair,
      G = E,
      J = [6, 9, 11, 12, 12, 12, 12, 12, 12, 11, 10, 8];
    for (let t = 0; t < J.length; t++) m(-J[t] / 2, G + t, J[t], 1, F);
    (m(-4, G + 1, 3, 1, h(F, 0.3)), m(0, G + 2, 5, 1, h(F, 0.2)), m(-5, G + 3, 2, 1, h(F, 0.12)));
    for (const [t, a, n] of [
      [-3, 3, 5],
      [-1, 4, 6],
      [2, 3, 5],
      [4, 4, 4],
      [-5, 5, 3],
    ])
      m(t, G + a, 1, n, r(F, 0.22));
    if (
      (m(-6, G + 3, 1, 7, r(F, 0.34)),
      m(5, G + 3, 1, 7, r(F, 0.14)),
      m(-4, G + 9, 8, 1, r(F, 0.3)),
      m(-2, G + 11, 4, 2, r(p.skin, 0.1)),
      f)
    ) {
      const t = l.beanie ? G + 7 : G + 4;
      (m(-4, t, 8, l.beanie ? 5 : 7, p.skin),
        m(-4, t, 8, 1, r(p.skin, 0.16)),
        m(-4, t + 3, 1, 3, r(p.skin, 0.1)),
        m(3, t + 2, 1, 3, h(p.skin, 0.1)));
      const a = t + (l.beanie ? 1 : 2);
      (m(-3, a, 2, 1, [34, 26, 30]),
        m(1, a, 2, 1, [34, 26, 30]),
        m(-3, a - 1, 2, 1, r(p.hair, 0.15)),
        m(1, a - 1, 2, 1, r(p.hair, 0.15)),
        m(-1, a + 2, 2, 1, r(p.skin, 0.28)),
        m(-1, a + 4, 2, 1, n(p.skin, [150, 70, 70], 0.4)),
        l.beanie && m(-4, t + 3, 8, 3, [196, 198, 206]),
        m(-6, G + 9, 12, 1, p.scarf));
    }
    if (l.beanie) {
      const t = p.beanie;
      for (let a = 0; a < 6; a++) {
        const n = [8, 11, 12, 12, 12, 12][a];
        m(-n / 2, G + a - 1, n, 1, a % 2 ? r(t, 0.18) : h(t, 0.04));
      }
      for (let a = -5; a < 6; a += 2) m(a, G, 1, 5, r(t, 0.2));
      (m(-6, G + 5, 12, 2, h(t, 0.14)),
        m(-6, G + 6, 12, 1, r(t, 0.34)),
        m(-2, G - 2, 4, 1, t),
        m(-1, G - 3, 2, 1, h(t, 0.2)),
        m(-6, G + 7, 12, 1, p.hair),
        m(-5, G + 8, 2, 2, h(p.hair, 0.18)),
        m(3, G + 8, 2, 2, r(p.hair, 0.2)));
    }
    if (
      (l.bun &&
        (m(-3, G - 2, 6, 5, F),
        m(-2, G - 2, 2, 1, h(F, 0.34)),
        m(-3, G + 1, 1, 2, r(F, 0.3)),
        m(-3, G + 2, 6, 1, r(F, 0.38)),
        m(-1, G + 3, 2, 1, [160, 64, 64])),
      l.tail && !f)
    ) {
      const t = v ? H : 0;
      (m(-1, G + 3, 3, 2, [200, 154, 62]),
        m(-1 + t, G + 5, 3, 8, F),
        m(t, G + 12, 2, 5, r(F, 0.1)),
        m(t, G + 5, 1, 8, h(F, 0.2)),
        m(1 + t, G + 6, 1, 7, r(F, 0.3)));
    }
    if (l.phones) {
      const t = [34, 36, 44];
      (m(-7, G + 3, 2, 6, t),
        m(5, G + 3, 2, 6, t),
        m(-6, G + 4, 1, 4, [96, 102, 118]),
        m(5, G + 4, 1, 4, [96, 102, 118]),
        m(-6, G, 12, 1, t),
        m(-5, G - 1, 10, 1, t),
        m(-6, G + 1, 1, 3, t),
        m(5, G + 1, 1, 3, t));
    }
    "hasan" === l.id && m(-6, G + 9, 12, 1, r(p.hair, 0.15));
    {
      const t = (t, a) => t >= 0 && a >= 0 && t < k && a < b && !!M[a * k + t],
        a = [];
      for (let n = 0; n < b; n++)
        for (let s = 0; s < k; s++)
          if (t(s, n))
            for (const [o, e] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ])
              if (
                !t(s + o, n) &&
                !t(s, n + e) &&
                t(s - o, n) &&
                t(s - 2 * o, n) &&
                t(s, n - e) &&
                t(s, n - 2 * e)
              ) {
                a.push(n * k + s);
                break;
              }
      for (const t of a) M[t] = null;
    }
    const K = t.canvas(k, b),
      L = K.ctx,
      N = L.createImageData(k, b),
      P = N.data;
    for (let t = 0; t < k * b; t++) {
      const a = M[t];
      a && ((P[4 * t] = a[0]), (P[4 * t + 1] = a[1]), (P[4 * t + 2] = a[2]), (P[4 * t + 3] = 255));
    }
    for (let t = 0; t < b; t++)
      for (let a = 0; a < k; a++) {
        const n = t * k + a;
        if (M[n]) continue;
        let s = 0,
          o = 0,
          e = 0,
          c = 0;
        for (const [n, i] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const r = a + n,
            h = t + i;
          if (r < 0 || h < 0 || r >= k || h >= b || !M[h * k + r]) continue;
          const f = M[h * k + r];
          ((s += f[0]), (o += f[1]), (e += f[2]), c++);
        }
        c &&
          ((P[4 * n] = (s / c) * 0.36 + 4),
          (P[4 * n + 1] = (o / c) * 0.38 + 5),
          (P[4 * n + 2] = Math.min(255, (e / c) * 0.46 + 10)),
          (P[4 * n + 3] = 235));
      }
    return (L.putImageData(N, 0, 0), (this.nat[i] = { c: K.c, h: b }));
  };
  const f = { idle: 1, walk: 4, work: 2 };
  ((i.prototype.frameIndex = function (t, a, n) {
    const s = f[t] || 1;
    return 1 === s ? 0 : Math.floor(a * (n || 8)) % s;
  }),
    (i.prototype.draw = function (a, n, s, c, i, r, h) {
      const l = f[n] ? n : "idle",
        p = this.frameIndex(l, s, "walk" === l ? 6 : "work" === l ? 4.5 : 2),
        d = a.getTransform(),
        u = Math.hypot(d.a, d.b) / t.RES,
        k = this.native(l, p),
        b = Math.max(8, Math.round(this.heightU * u)),
        M = l + p + ":" + b;
      let g = this.cache[M];
      if (!g) {
        const a = b / k.h,
          n = Math.max(1, Math.round(o * a)),
          s = t.canvas(n, b);
        ((s.ctx.imageSmoothingEnabled = !1),
          s.ctx.drawImage(k.c, 0, 0, o, k.h, 0, 0, n, b),
          (g = this.cache[M] = { c: s.c, w: n, px: Math.round(e * a) + 1 }));
      }
      const w = Math.round(d.e / t.RES),
        m = Math.round(d.f / t.RES),
        v = d.d < 0;
      (a.save(),
        a.setTransform(t.RES, 0, 0, t.RES, 0, 0),
        v ||
          ((a.fillStyle = "rgba(5,8,14,0.4)"),
          a.fillRect(w - Math.round(0.5 * g.px), m - 1, Math.round(0.55 * g.w), 2)),
        a.translate(w, m),
        a.scale(1, v ? -1 : 1),
        a.drawImage(g.c, -g.px, -b),
        a.restore());
    }),
    (t.BackSprite = i));
})(window.S9);
