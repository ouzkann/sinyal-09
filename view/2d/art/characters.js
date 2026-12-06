/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  ((t.ImageSprites = function (t, e, a, s) {
    ((this.img = t),
      (this.meta = e),
      (this.heightU = a),
      (this.cache = {}),
      (this.look = s || {}),
      (this.anims = e.anims || { walk: [...Array(e.frames).keys()], idle: [0] }));
  }),
    (t.ImageSprites.prototype.src = function () {
      if (this._src) return this._src;
      const e = t.canvas(this.img.width, this.img.height);
      return (e.ctx.drawImage(this.img, 0, 0), (this._src = e.ctx.getImageData(0, 0, e.w, e.h)));
    }));
  ((t.LOOK = {
    player: { h: 52, xs: 1 },
    burak: { h: 54, xs: 0.9 },
    selin: { h: 51, xs: 0.94, hair: [150, 72, 40] },
    elif: { h: 48, xs: 0.96, soft: !0, hair: [34, 28, 40] },
    hasan: {
      h: 48,
      xs: 1.18,
      soft: !0,
      head: (t, e, a, s) => {
        const i = (t) => {
          for (let s = 0; s < a; s++) if (e[t * a + s]) return !0;
          return !1;
        };
        let o = 0;
        for (; o < s && !i(o);) o++;
        let n = 0;
        for (let t = o + 6; t <= o + 8; t++) for (let s = 0; s < a; s++) e[t * a + s] && s > n && (n = s);
        const r = (s, i, o) => {
            const n = i * a + s;
            e[n] && ((t[4 * n] = o[0]), (t[4 * n + 1] = o[1]), (t[4 * n + 2] = o[2]), (t[4 * n + 3] = 255));
          },
          h = [170, 64, 58],
          c = [124, 42, 46],
          l = [204, 96, 84];
        for (let t = o; t <= o + 12; t++)
          for (let s = 0; s < a; s++) {
            if (!e[t * a + s]) continue;
            const i = t - o,
              f = n - s;
            i <= 3
              ? r(s, t, 0 === i ? l : (s + i) % 3 == 0 ? c : h)
              : 4 === i
                ? r(s, t, [200, 88, 78])
                : i <= 7
                  ? f <= 3
                    ? r(
                        s,
                        t,
                        6 === i && 1 === f
                          ? [36, 28, 32]
                          : 5 === i && f >= 1
                            ? [150, 152, 160]
                            : 0 === f
                              ? [214, 160, 126]
                              : [188, 138, 106],
                      )
                    : f <= 9 && r(s, t, 5 === i ? c : [150, 152, 162])
                  : i <= 11 &&
                    (f <= 5
                      ? r(s, t, i >= 10 ? [168, 170, 182] : f <= 1 ? [238, 238, 242] : [216, 218, 226])
                      : f <= 9 && i <= 9 && r(s, t, [140, 142, 152]));
          }
      },
    },
  }),
    (t.ImageSprites.prototype.frame = function (e, a) {
      const s = e + ":" + a;
      if (this.cache[s]) return this.cache[s];
      const i = this.meta,
        o = a / i.h,
        n = this.src(),
        r = n.width,
        h = n.data,
        c = this.look,
        l = o * (c.xs || 1),
        f = c.hair,
        m = Math.max(1, Math.round(i.w * l)),
        g = Math.round(i.pivotX * l),
        p = m + 2,
        u = a + 2,
        d = t.canvas(p, u),
        x = d.ctx,
        M = x.createImageData(p, u),
        w = M.data,
        S = new Uint8Array(p * u),
        I = (t) => 0.299 * h[t] + 0.587 * h[t + 1] + 0.114 * h[t + 2];
      for (let t = 0; t < a; t++) {
        const s = Math.floor(t / o),
          n = Math.max(s + 1, Math.floor((t + 1) / o));
        for (let o = 0; o < m; o++) {
          const m = e * i.w + Math.floor(o / l),
            g = Math.max(m + 1, e * i.w + Math.floor((o + 1) / l)),
            u = [],
            d = [];
          let x = 0;
          for (let t = s; t < n && t < i.h; t++)
            for (let e = m; e < g; e++) {
              x++;
              const a = 4 * (t * r + e);
              h[a + 3] > 110 && (u.push(I(a)), d.push(a));
            }
          if (2 * u.length < x || !u.length) continue;
          let M = 0,
            R = 1e9,
            y = -1,
            b = 0,
            v = 0;
          for (let t = 0; t < u.length; t++)
            ((M += u[t]), u[t] < R && ((R = u[t]), (b = t)), u[t] > y && ((y = u[t]), (v = t)));
          M /= u.length;
          const E = u.slice().sort((t, e) => t - e),
            k = E[E.length >> 1];
          let D;
          if (c.soft) {
            let t = 1e9;
            for (let e = 0; e < u.length; e++) {
              const a = Math.abs(u[e] - k);
              a < t && ((t = a), (D = e));
            }
          } else if (k < M && y - k > k - R) D = b;
          else if (k > M && y - k < k - R) D = v;
          else {
            let t = 1e9;
            for (let e = 0; e < u.length; e++) {
              const a = Math.abs(u[e] - k);
              a < t && ((t = a), (D = e));
            }
          }
          const Y = d[D],
            L = 4 * ((t + 1) * p + o + 1);
          let X = h[Y],
            A = h[Y + 1],
            O = h[Y + 2];
          if (f && t < 0.27 * a && X - O > 14 && X >= A && u[D] < 105) {
            const t = u[D] / 62;
            ((X = Math.min(255, f[0] * t)), (A = Math.min(255, f[1] * t)), (O = Math.min(255, f[2] * t)));
          }
          ((w[L] = X), (w[L + 1] = A), (w[L + 2] = O), (w[L + 3] = 255), (S[(t + 1) * p + o + 1] = 1));
        }
      }
      c.head && c.head(w, S, p, u);
      for (let t = 0; t < u; t++)
        for (let e = 0; e < p; e++) {
          const a = t * p + e;
          if (S[a]) continue;
          let s = 0,
            i = 0,
            o = 0,
            n = 0;
          for (const [a, r] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const h = e + a,
              c = t + r;
            if (h < 0 || c < 0 || h >= p || c >= u || !S[c * p + h]) continue;
            const l = 4 * (c * p + h);
            ((s += w[l]), (i += w[l + 1]), (o += w[l + 2]), n++);
          }
          if (!n) continue;
          const r = 4 * a;
          ((w[r] = (s / n) * 0.42 * 0.85 + 4),
            (w[r + 1] = (i / n) * 0.42 * 0.9 + 5),
            (w[r + 2] = Math.min(255, (o / n) * 0.42 * 1.15 + 10)),
            (w[r + 3] = 235));
        }
      x.putImageData(M, 0, 0);
      const R = (e) => {
        const a = t.canvas(p, u),
          s = a.ctx.createImageData(p, u);
        for (let t = 0; t < u; t++)
          for (let a = 0; a < p; a++) {
            const i = t * p + a;
            if (!S[i]) continue;
            const o = a + e;
            if (o < 0 || o >= p || !S[i + e] || (o + e >= 0 && o + e < p && !S[i + 2 * e])) {
              const t = 4 * i;
              ((s.data[t] = s.data[t + 1] = s.data[t + 2] = 255),
                (s.data[t + 3] = o < 0 || o >= p || !S[i + e] ? 255 : 50));
            }
          }
        return (a.ctx.putImageData(s, 0, 0), a.c);
      };
      return (this.cache[s] = { c: d.c, px: g + 1, h: a + 1, rimR: R(1), rimL: R(-1), tint: {} });
    }),
    (t.ImageSprites.prototype.place = function (e, a, s, i) {
      const o = this.anims[a] || this.anims.idle,
        n = o[Math.floor(s * ("walk" === a ? this.meta.fps || 9 : i || 8)) % o.length],
        r = e.getTransform(),
        h = Math.hypot(r.a, r.b) / t.RES;
      return {
        f: this.frame(n, Math.max(8, Math.round(this.heightU * h))),
        X: Math.round(r.e / t.RES),
        Y: Math.round(r.f / t.RES),
        flipY: r.d < 0,
      };
    }),
    (t.ImageSprites.prototype.draw = function (e, a, s, i, o, n, r) {
      const { f: h, X: c, Y: l, flipY: f } = this.place(e, a, s, r);
      (e.save(),
        e.setTransform(t.RES, 0, 0, t.RES, 0, 0),
        f ||
          ((e.fillStyle = "rgba(5,8,14,0.4)"),
          e.fillRect(c - Math.round(0.55 * h.px), l - 1, Math.round(1.1 * h.px), 2)),
        e.translate(c, l),
        e.scale(n ? -1 : 1, f ? -1 : 1),
        e.drawImage(h.c, -h.px, -h.h),
        e.restore());
    }),
    (t.ImageSprites.prototype.drawRim = function (e, a, s, i, o, n, r, h) {
      const { f: c, X: l, Y: f } = this.place(e, a, s, o),
        m = n > 0 !== i,
        g = (m ? "R" : "L") + r;
      if (!c.tint[g]) {
        const e = m ? c.rimR : c.rimL,
          a = t.canvas(e.width, e.height);
        (a.ctx.drawImage(e, 0, 0),
          (a.ctx.globalCompositeOperation = "source-in"),
          (a.ctx.fillStyle = r),
          a.ctx.fillRect(0, 0, e.width, e.height),
          (c.tint[g] = a.c));
      }
      (e.save(),
        e.setTransform(t.RES, 0, 0, t.RES, 0, 0),
        (e.globalAlpha = h),
        e.translate(l, f),
        e.scale(i ? -1 : 1, 1),
        e.drawImage(c.tint[g], -c.px, -c.h),
        e.restore());
    }));
})(window.S9);
