/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  const o = (t.Life = {});
  ((o.flicker = function (o, r, n) {
    if (t.View && t.View.vs && t.View.vs.reduced) return 0.92;
    const a =
        0.5 * Math.sin(2.1 * o + r) + 0.3 * Math.sin(5.3 * o + 2.7 * r) + 0.2 * Math.sin(11.7 * o + 0.3 * r),
      i = Math.sin(0.37 * o + 5 * r) > 0.985 ? 0.35 : 0;
    return t.clamp(1 - n * (0.5 + 0.5 * a) - i, 0.4, 1);
  }),
    (o.blink = function (o, r, n, a) {
      if ((a && a.reduced) || (t.View && t.View.vs && t.View.vs.reduced)) return 1;
      const i = Math.floor(o / n),
        e = o - i * n,
        s = 43758.5453 * Math.sin(12.9898 * (i + 1) + 78.233 * r),
        l = e - (s - Math.floor(s)) * (n - 0.7);
      return l < 0 || l > 0.36
        ? 1
        : l < 0.07
          ? 0.18
          : l < 0.15
            ? 0.92
            : l < 0.23
              ? 0.28
              : l < 0.3
                ? 0.8
                : 0.95;
    }),
    (o.blinkDim = function (o, r, n, a, i) {
      a >= 0.999 ||
        ((o.fillStyle = "rgba(4,8,16," + ((1 - a) * (i || 0.3)).toFixed(3) + ")"),
        o.fillRect(Math.max(0, r), 0, n, t.H));
    }));
  const r = [];
  for (let t = 0; t < 150; t++)
    r.push({
      x: Math.random(),
      y: Math.random(),
      s: 0.35 + 0.9 * Math.random(),
      ph: 6.28 * Math.random(),
      big: Math.random() < 0.18,
    });
  o.snow = function (o, n, a, i, e) {
    if (!n.glass || !n.layer) return;
    const s = n.glass,
      l = (function (t) {
        if (t._glass) return t._glass;
        const o = t.glass,
          r = t.layer.ctx.getImageData(o.x, o.y, o.w, o.h).data,
          n = new Uint8Array(o.w * o.h);
        for (let t = 0; t < n.length; t++) {
          const o = r[4 * t],
            a = r[4 * t + 1],
            i = r[4 * t + 2];
          n[t] = 0.3 * o + 0.59 * a + 0.11 * i > 92 && i >= o ? 1 : 0;
        }
        return (t._glass = n);
      })(n),
      c = e && e.reduced ? 0.4 : 1,
      f = Math.round(r.length * (t.Mood.cur ? t.Mood.cur.snow : 1));
    for (let t = 0; t < f; t++) {
      const n = r[t],
        e = ((n.y + 0.09 * a * n.s * c) % 1) * s.h,
        f = 0 | (((((n.x + 0.03 * a * c + 0.012 * Math.sin(0.9 * a * n.s + n.ph)) % 1) + 1) % 1) * s.w),
        h = 0 | e;
      l[h * s.w + f] &&
        ((o.fillStyle = n.big ? "rgba(240,246,255,0.9)" : "rgba(225,234,248,0.6)"),
        o.fillRect(i + s.x + f, s.y + h, n.big ? 2 : 1, 1));
    }
  };
  const n = [];
  for (let t = 0; t < 18; t++)
    n.push({
      x: 2 * Math.random() - 1,
      y: Math.random(),
      ph: 6.28 * Math.random(),
      s: 0.4 + 0.6 * Math.random(),
    });
  ((o.dust = function (o, r, a, i, e, s, l) {
    if (e && e.reduced) return;
    r += 37.1 * (s || 0);
    const c = t.Mood.cur ? t.Mood.cur.dust * t.Mood.cur.lamp : 1;
    if (!(c < 0.05)) {
      r *= 0.4 + 0.6 * c;
      for (const t of n) {
        const n = (t.y + 0.012 * r * t.s) % 1,
          e = i + 6 + 90 * n,
          f = a + t.x * (8 + 34 * n) + 3 * Math.sin(0.6 * r * t.s + t.ph),
          h = 0.35 * c * Math.sin(n * Math.PI) * (0.6 + 0.4 * Math.sin(1.7 * r + t.ph));
        h <= 0.02 ||
          ((o.fillStyle = "rgba(" + (l || "255,214,150") + "," + h.toFixed(3) + ")"),
          o.fillRect(Math.round(f + 3 * (s || 0)), Math.round(e), 1, 1));
      }
    }
  }),
    (o.steam = function (t, o, r, n, a, i) {
      if (!a || !a.reduced)
        for (let a = 0; a < (i || 7); a++) {
          const e = (0.28 * o + a / (i || 7)) % 1,
            s = n - 22 * e,
            l = r + Math.sin(1.1 * o + 2.3 * a + 5 * e) * (1.5 + 4 * e),
            c = 0.32 * Math.sin(e * Math.PI);
          c < 0.03 ||
            ((t.fillStyle = "rgba(226,236,246," + c.toFixed(3) + ")"),
            t.fillRect(Math.round(l), Math.round(s), e > 0.5 ? 2 : 1, 1));
        }
    }),
    (o.reflections = function (o, r, n, a) {
      const i = r.list[r.strip];
      for (const r of i) {
        if (!r.wetFloor) continue;
        const i = r.x0 - a;
        if (!(i > t.W || i + r.w < 0)) {
          (o.save(),
            o.beginPath(),
            o.rect(
              Math.max(0, i),
              r.wetFloor.y0,
              Math.min(t.W, i + r.w) - Math.max(0, i),
              r.wetFloor.y1 - r.wetFloor.y0,
            ),
            o.clip(),
            (o.globalAlpha = 0.2));
          for (const t of n) t.x < r.x0 - 40 || t.x > r.x0 + r.w + 40 || t.sink > 0 || t.drawMirrored(o, a);
          o.restore();
        }
      }
    }),
    (o.rims = function (r, n, a, i) {
      o.rimBuf ||
        ((o.rimBuf = t.canvas(t.W * t.RES, t.H * t.RES)),
        o.rimBuf.ctx.setTransform(t.RES, 0, 0, t.RES, 0, 0),
        (o.rimBuf.ctx.imageSmoothingEnabled = !1));
      const e = o.rimBuf.ctx;
      e.clearRect(0, 0, t.W, t.H);
      let s = !1;
      for (const o of a) {
        if (
          (s && ((e.globalCompositeOperation = "destination-out"), o.draw(e, i)),
          !o.sprite || !o.sprite.drawRim)
        )
          continue;
        const r = n.roomAt(o.x, o.strip);
        if (!r || !r.lights) continue;
        let a = null,
          l = 0;
        const c = o.y - 40;
        for (const n of t.Mood.rimLights(r)) {
          const t = r.x0 + n.x,
            i = Math.hypot(t - o.x, 0.6 * (n.y - c)),
            e = (n.int || 1) * Math.max(0, 1 - i / (0.9 * n.r));
          e > l && Math.abs(t - o.x) > 6 && ((l = e), (a = { x: t, color: n.color, max: n.rimMax || 0.42 }));
        }
        !a ||
          l < 0.08 ||
          ((e.globalCompositeOperation = "lighter"),
          o.drawRim(e, i, a.x > o.x ? 1 : -1, a.color, t.clamp(0.7 * l, 0, a.max)),
          (s = !0));
      }
      ((e.globalCompositeOperation = "source-over"),
        s &&
          (r.save(),
          (r.globalCompositeOperation = "lighter"),
          r.drawImage(o.rimBuf.c, 0, 0, t.W, t.H),
          r.restore()));
    }));
})(window.S9);
