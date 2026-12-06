/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  const o = t.PAL,
    n = t.paint,
    e = (t.Depth = {
      VPX: 256,
      VPY: 120,
      KF: 1.5,
      CEIL: 37,
      FLOOR: 200,
      T: 16,
      U0: 0.3,
      U1: 0.9,
      DTOP: 104,
      CAM_EXTRA: 100,
    }),
    a = { CEIL: 37, FLOOR: 200, KF: 1.5 };
  function r(n) {
    return t.shade(o.steel2, 0.78 + 0.42 * n);
  }
  ((e.use = function (t) {
    Object.assign(e, a, (t && t.depth) || {});
  }),
    (e.actorScale = function (o, n) {
      const a = n;
      (o && o.inner && o.inner.flatY && (n = Math.max(n, o.inner.flatY)), e.use(o));
      const r = e.VPY + (e.FLOOR - e.VPY) * e.KF,
        s = t.clamp((n - e.FLOOR) / (r - e.FLOOR), 0, 1),
        h = ((t.FLOOR_BACK + t.FLOOR_FRONT) / 2 - e.FLOOR) / (r - e.FLOOR),
        l = (e.k(s) / e.k(h)) * ((o && o.actorBase) || 1),
        c = o && o.inner && a < e.FLOOR ? Math.max(0.6, (a - o.inner.vpY) / (e.FLOOR - o.inner.vpY)) : 1;
      return (e.use(null), l * c);
    }),
    (e.front = (t) => e.VPX + (t - e.VPX) * e.KF),
    (e.k = (t) => 1 + (e.KF - 1) * t),
    (e.y = (t, o) => e.VPY + (t - e.VPY) * e.k(o)),
    (e.drawFloorLines = function (a, r, s) {
      for (const h of r) {
        const r = h.x0 - s;
        if (!(h.image || r > t.W + 200 || r + h.w < -200))
          for (let s = 0; s <= h.w; s += 64) {
            const h = r + s,
              l = e.front(h);
            if (!(Math.max(h, l) < -2 || Math.min(h, l) > t.W + 2)) {
              ((a.globalAlpha = 0.55), n.line(a, h, e.FLOOR, l, 240, 1, o.ink), (a.globalAlpha = 1));
              for (const t of [0.12, 0.36, 0.6, 0.84]) {
                const o = h + (l - h) * t + 3 * e.k(t),
                  r = e.y(e.FLOOR, t);
                n.px(a, Math.round(o), Math.round(r), "#4a5668");
              }
            }
          }
      }
    }),
    (e.drawUnderframe = function (a, r, s) {
      const h = r[0],
        l = r[r.length - 1];
      for (let r = h.x0 - 240 + 30; r < l.x0 + l.w + 240; r += 120) {
        const h = Math.round(e.front(r - s));
        if (h < -120 || h > t.W + 120) continue;
        const l = 21;
        (n.rect(a, h, 252, l, 36, o.steel1),
          n.rect(a, h, 252, 1, 36, o.steel3),
          n.rect(a, h + l - 1, 252, 1, 36, o.ink),
          n.line(a, h + l, 258, h + l + 69, 300, 2, o.night),
          n.line(a, h, 258, h - 69, 300, 2, o.night));
      }
    }),
    (e.walls = function (t) {
      const o = [];
      for (const n of t.doors) n.strip === t.strip && o.push({ X: n.X, door: n });
      const n = t.list[t.strip],
        e = n[0],
        a = n[n.length - 1];
      return (o.push({ X: e.x0, end: "L" }), o.push({ X: a.x0 + a.w, end: "R" }), o);
    }));
  const s = "#d6a53a",
    h = "#17161a";
  function l(n, a, r, l) {
    const c = e.DTOP;
    if (n > 0.965) return "#0b0d12";
    if (n > 0.84) return Math.floor(0.5 * a + 18 * n) % 4 < 2 ? s : h;
    if (n < 0.05) return t.shade(o.steel2, 0.8 * l);
    if (a > e.FLOOR - 12)
      return a > e.FLOOR - 12 && a < e.FLOOR - 11
        ? t.shade(o.steel6, l)
        : Math.abs(n - 0.15) < 0.03 || Math.abs(n - 0.7) < 0.03
          ? Math.round(a) % 6 == 0
            ? t.shade(o.steel6, l)
            : t.shade(o.steel2, l)
          : t.shade(o.steel2, 0.95 * l);
    if (n > 0.28 && n < 0.74 && a > c + 15 && a < c + 33) {
      if (a < c + 16.5 || a > c + 31.5 || n < 0.3 || n > 0.72) return t.shade(o.steel1, l);
      return (0.06 * (a - c) + n) % 0.5 < 0.05 ? "#5d7a94" : t.shade("#1d2b3a", 0.9 + 0.2 * (n - 0.28));
    }
    for (const n of [c + 9, c + 44, c + 66]) {
      if (a >= n && a < n + 1.2) return t.shade(o.steel5, 1.05 * l);
      if (a >= n + 1.2 && a < n + 2.6) return t.shade(o.steel1, l);
    }
    return Math.abs(n - 0.1) < 0.025 && Math.round(a) % 11 == 0
      ? t.shade(o.steel6, l)
      : t.shade(o.steel4, l * (0.9 + 0.12 * Math.sin(3.1 * n)));
  }
  function c(o, a, r, s, h, c) {
    const d = t.World.t || 0,
      i = e.k(r),
      f = t.smooth(c.open || 0),
      u = (e.U0 + e.U1) / 2,
      M = (e.U1 - e.U0) / 2,
      O = 0.55 * f;
    for (let r = s; r < h; r++) {
      const s = e.VPY + (r - e.VPY) / i,
        h = s > e.FLOOR - 14 ? (s - (e.FLOOR - 14)) / 14 : 0;
      n.px(o, a, r, t.mix("#080b10", "#6fa9bd", t.clamp(O * (0.35 + 0.65 * h) + 0.18 * O, 0, 0.75)));
    }
    let m = -1;
    if (
      (r < u && r < e.U0 + M * (1 - f)
        ? (m = (r - (e.U0 - M * f)) / M)
        : r >= u && r > e.U1 - M * (1 - f) && (m = (e.U1 + M * f - r) / M),
      m < 0)
    )
      return;
    const x = c.moving && Math.floor(26 * d) % 2 ? 1 : 0,
      p = 1.05 + 0.4 * r;
    for (let r = s; r < h; r++) {
      const s = e.VPY + (r - e.VPY) / i + 0.6 * x;
      n.px(o, a, r, l(t.clamp(m, 0, 1), s, 0, p));
    }
  }
  function d(a, r, l, c, d, f) {
    const u = t.World.t || 0,
      M = (t) => r + l * t;
    for (const [s, h] of [
      [e.U0 - 0.045, e.U0],
      [e.U1, e.U1 + 0.045],
    ]) {
      const c = Math.round(Math.min(M(s), M(h))),
        d = Math.round(Math.max(M(s), M(h)));
      for (let h = c; h <= d; h++) {
        const i = l ? t.clamp((h - r) / l, 0, 1) : s,
          f = Math.round(e.y(e.DTOP - 5, i)),
          u = Math.round(e.y(e.FLOOR, i)),
          M = s < e.U0 ? h === (l > 0 ? d : c) : h === (l > 0 ? c : d);
        (n.rect(a, h, f, 1, u - f, M ? o.ink : t.shade(o.steel5, 0.85 + 0.3 * i)), n.px(a, h, f, o.steel6));
      }
    }
    const O = Math.round(M(e.U0 - 0.045)),
      m = Math.round(M(e.U1 + 0.045));
    for (let c = Math.min(O, m); c <= Math.max(O, m); c++) {
      const d = l ? t.clamp((c - r) / l, 0, 1) : 0.5,
        i = Math.round(e.y(e.DTOP - 6, d)),
        f = Math.round(e.y(e.DTOP, d));
      for (let t = i; t < f; t++) n.px(a, c, t, t === i ? o.steel6 : Math.floor(0.5 * c + t) % 4 < 2 ? s : h);
      n.px(a, c, f, o.ink);
    }
    const x = (e.U0 + e.U1) / 2,
      p = c.state || "idle",
      L = Math.floor(6 * u) % 2 == 0,
      g =
        "locked" === p
          ? "#d8483a"
          : "unlock" === p || "closing" === p
            ? L
              ? "#ffb347"
              : "#8a5a1c"
            : "opening" === p || "open" === p
              ? "#56e08f"
              : "#c48a2e",
      R = "idle" !== p && !(!1 === L && ("unlock" === p || "closing" === p)),
      F = Math.min(0.22, 6.6 / Math.max(1, Math.abs(l))),
      U = x - F,
      b = x + F,
      P = Math.round(Math.min(M(U), M(b))),
      y = Math.round(Math.max(M(U), M(b)));
    for (let s = P; s < y; s++) {
      const h = (s + 0.5 - r) / l,
        c = (h - U) / (b - U),
        d = Math.round(e.y(e.DTOP - 13, h)),
        i = Math.round(e.y(e.DTOP - 6, h)),
        f = i - d;
      if (
        (R &&
          ((a.globalAlpha = 0.16),
          n.rect(a, s, d - 3, 1, f + 6, g),
          (a.globalAlpha = 0.22),
          n.rect(a, s, d - 1, 1, f + 2, g),
          (a.globalAlpha = 1)),
        n.rect(a, s, d, 1, f, o.steel1),
        n.px(a, s, d, o.steel5),
        n.px(a, s, i - 1, o.ink),
        c > 0.18 && c < 0.82 && f >= 4)
      ) {
        const o = d + Math.round(0.3 * f),
          e = d + Math.round(0.72 * f);
        (n.rect(a, s, o, 1, Math.max(1, e - o), g), c < 0.36 && n.px(a, s, o, t.mix(g, "#ffffff", 0.6)));
      }
    }
    if (R) {
      const o = Math.round(M(b + 1.6 * F)),
        s = Math.round(M(b));
      for (let h = Math.min(s, o); h < Math.max(s, o); h++) {
        const o = (h + 0.5 - r) / l,
          s = 1 - Math.abs((o - b) / (1.6 * F));
        ((a.globalAlpha = 0.12 * t.clamp(s, 0, 1)),
          n.rect(
            a,
            h,
            Math.round(e.y(e.DTOP - 14, o)),
            1,
            Math.round(e.y(e.DTOP - 5, o) - e.y(e.DTOP - 14, o)),
            g,
          ));
      }
      a.globalAlpha = 1;
    }
    const T = t.smooth(c.open || 0);
    if (T > 0.02) {
      const t = M(e.U0),
        o = M(e.U1),
        n = e.y(e.FLOOR, e.U0),
        r = e.y(e.FLOOR, e.U1),
        s = Math.sign(l || 1);
      for (let e = 0; e < 4; e++) {
        const h = (e + 1) / 4;
        ((a.globalAlpha = 0.13 * T * (1 - 0.6 * h)),
          (a.fillStyle = "#8fd0e6"),
          a.beginPath(),
          a.moveTo(t, n),
          a.lineTo(o, r),
          a.lineTo(o - 28 * s * h, r + 14 * h),
          a.lineTo(t - 18 * s * h, n + 12 * h),
          a.closePath(),
          a.fill());
      }
      a.globalAlpha = 1;
    }
    for (
      let s = Math.min(Math.round(M(e.U0)), Math.round(M(e.U1)));
      s <= Math.max(Math.round(M(e.U0)), Math.round(M(e.U1)));
      s++
    ) {
      const h = l ? t.clamp((s - r) / l, 0, 1) : 0.5;
      n.px(a, s, Math.round(e.y(e.FLOOR, h)) - 1, o.steel6);
    }
    if (c.dust > 0)
      for (let t = 0; t < 14; t++) {
        const o = (0.618 * t) % 1,
          r = 1 - c.dust,
          s = e.U0 + (e.U1 - e.U0) * o,
          h = Math.round(M(s) + 10 * (o - 0.5) * r * Math.sign(l || 1)),
          d = Math.round(e.y(e.FLOOR - 2 - r * (6 + ((0.37 * t) % 1) * 8), s));
        ((a.globalAlpha = 0.55 * c.dust), n.px(a, h, d, "#b9c3cf"), (a.globalAlpha = 1));
      }
    f &&
      (function (a, r, s, h, l) {
        let c = i[h];
        if (!c) {
          const e = n.textWidth(h) + 6,
            a = t.canvas(e, 11);
          ((a.ctx.imageSmoothingEnabled = !1),
            n.sign(a.ctx, 0, 0, h, { bg: o.steel1, fg: o.frost }),
            (c = i[h] = { c: a.c, w: e }));
        }
        const d = Math.min(0.85, (1.2 * c.w) / Math.max(1, Math.abs(s))),
          f = l - d / 2,
          u = l + d / 2,
          M = r + s * f,
          O = r + s * u,
          m = Math.round(Math.min(M, O)),
          x = Math.round(Math.max(M, O));
        if (x < 0 || m > t.W || x === m) return;
        for (let o = m; o < x; o++) {
          const n = (o + 0.5 - r) / s;
          let h = (n - f) / (u - f);
          s < 0 && (h = 1 - h);
          const l = t.clamp(Math.floor(h * c.w), 0, c.w - 1),
            d = Math.round(e.y(e.DTOP - 27, n)),
            i = Math.round(e.y(e.DTOP - 16, n));
          a.drawImage(c.c, l, 0, 1, 11, o, d, 1, Math.max(1, i - d));
        }
      })(a, r, l, f, x);
  }
  const i = {};
  function f(a, s, h, l, i) {
    const f = e.front(s),
      u = f - s;
    if (Math.abs(u) < 1) return;
    const M = u > 0 ? 1 : -1,
      O = Math.round(s),
      m = Math.round(f);
    let x = -1;
    for (let l = O; M > 0 ? l <= m : l >= m; l += M) {
      if (l < 0 || l >= t.W) {
        x = (l - s) / u;
        continue;
      }
      const d = t.clamp((l - s) / u, 0, 1),
        i = Math.floor(e.y(e.CEIL, d)),
        f = Math.ceil(e.y(e.FLOOR, d)),
        M = h && d >= e.U0 && d <= e.U1,
        O = Math.round(e.y(e.DTOP, d)),
        m = r(d);
      if (M) (n.rect(a, l, i, 1, O - i, m), c(a, l, d, O, f, h));
      else {
        n.rect(a, l, i, 1, f - i, m);
        const r = Math.round(120 * d);
        for (let o = i + ((7 * r) & 7); o < f; o += 9 + ((13 * r + o) % 5))
          n.px(a, l, o, (r + o) & 1 ? t.shade(m, 0.86) : t.shade(m, 1.08));
        const s = Math.round(e.y(e.FLOOR - 8, d));
        (n.rect(a, l, s, 1, f - s, t.shade(o.steel1, 0.9 + 0.2 * d)),
          n.px(a, l, Math.round(e.y(150, d)), t.shade(o.steel4, 0.9 + 0.2 * d)),
          n.px(a, l, Math.round(e.y(70, d)), t.shade(o.steel1, 1)));
      }
      n.px(a, l, i, o.ink);
      for (const e of [0.12, 0.95])
        x >= 0 && (x - e) * (d - e) <= 0 && n.rect(a, l, i, 1, (M ? O : f) - i, t.shade(o.steel1, 0.8));
      x = d;
    }
    h && d(a, s, u, h, 0, i);
  }
  ((e.geom = function (o, n) {
    const a = e.T,
      r = ("L" === o.end ? o.X - 3 * a : "R" === o.end ? o.X : o.X - a / 2) - n,
      s = ("L" === o.end ? o.X : "R" === o.end ? o.X + 3 * a : o.X + a / 2) - n;
    return {
      xL: r,
      xR: s,
      side: r > e.VPX ? "left" : s < e.VPX ? "right" : "none",
      onScreen: !(Math.max(e.front(s), s) < -4 || Math.min(e.front(r), r) > t.W + 4),
    };
  }),
    (e.facingRoom = function (t, o, n) {
      const a = o.list[o.strip];
      if ("L" === t.end) return a[0];
      if ("R" === t.end) return a[a.length - 1];
      const r = e.geom(t, n);
      return o.rooms["right" === r.side ? t.door.to : t.door.from];
    }),
    (e.beyond = function (o, n, a) {
      const r = [];
      e.use(a);
      for (const s of e.walls(o)) {
        if (!s.door) continue;
        const { xL: o, xR: h } = e.geom(s, n);
        a.id === s.door.from
          ? r.push({ x0: Math.round(Math.min(e.front(o), o)), x1: t.W, room: s.door.to })
          : a.id === s.door.to &&
            r.push({ x0: 0, x1: Math.round(Math.max(e.front(h), h)), room: s.door.from });
      }
      return (e.use(null), r.filter((o) => o.x1 > o.x0 && o.x1 > 0 && o.x0 < t.W));
    }),
    (e.drawWall = function (a, r, s, h, l) {
      const { xL: c, xR: d, side: i, onScreen: u } = e.geom(r, s);
      if (u) {
        if (
          (e.use(l),
          "left" === i
            ? f(a, c, r.door, 0, r.door && r.door.labelTo)
            : "right" === i
              ? f(a, d, r.door, 0, r.door && r.door.labelFrom)
              : (n.rect(a, Math.round(c), e.CEIL, Math.round(d - c), e.FLOOR - e.CEIL, o.steel1),
                r.door && n.rect(a, Math.round(c), e.DTOP, Math.round(d - c), e.FLOOR - e.DTOP, "#0b0f15")),
          (function (e, a, r) {
            const s = Math.round(Math.min(a, r)),
              h = Math.round(Math.max(a, r));
            if (!(h < 0 || s > t.W)) {
              n.rect(e, s, 0, h - s, 247, o.steel0);
              for (let t = -40; t < 247; t += 5) n.line(e, s, t, h, t + (h - s), 1, o.deep);
              (n.rect(e, s, 0, 1, 247, o.steel3), n.rect(e, h - 1, 0, 1, 247, o.ink));
            }
          })(a, e.front(c), e.front(d)),
          "L" === r.end)
        ) {
          const r = Math.round(Math.min(e.front(c), c));
          r > 0 && n.rect(a, 0, 0, r, t.H, o.ink);
        }
        if ("R" === r.end) {
          const r = Math.round(Math.max(e.front(d), d));
          r < t.W && n.rect(a, r, 0, t.W - r, t.H, o.ink);
        }
        e.use(null);
      }
    }));
})(window.S9);
