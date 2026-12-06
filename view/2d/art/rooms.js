/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (o) {
  "use strict";
  const e = o.paint,
    l = {};
  ((l.vardiya = {
    name: "Vardiya odası",
    w: 512,
    ambient: "#7c88a2",
    outside: !0,
    image: "vardiya",
    depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
    camExtraL: 0,
    camExtraR: 0,
    actorBase: 1.9,
    spots: { window: 100, radio: 300, alcove: 470, terminal: 117, coffee: 156, doorR: 500 },
    props(l, t) {
      const a = o.IMG.vardiya_esya;
      a && l.drawImage(a, 88, 128);
      const r = 226,
        i = 110;
      (e.rect(l, 225, 109, 34, 23, "#2a2119"),
        e.rect(l, 225, 109, 34, 1, "#5e4a36"),
        e.rect(l, r, i, 32, 21, "#6e5640"),
        e.grain(l, t, r, i, 32, 21, "#6e5640", 0.25),
        e.rect(l, 225, 132, 34, 1, "#14100c"));
      const n = (a, r, i, n, c, d, f) => {
        (e.rect(l, a + 1, r + 1, i, n, "rgba(0,0,0,0.35)"), e.rect(l, a, r, i, n, c));
        for (let f = r + 2; f < r + n - 1; f += 2)
          e.rect(l, a + 1, f, Math.max(1, i - 2 - t.int(0, Math.min(3, i - 3))), 1, o.shade(c, d));
        e.px(l, a + (i >> 1), r, f);
      };
      n(238, 117, 13, 13, "#9e9682", 0.82, "#5d6a72");
      for (let o = 0; o < 6; o++) e.px(l, 240 + 2 * o, 128, "#7d7462");
      (n(228, 112, 11, 9, "#e2cfa2", 0.7, "#c2402e"),
        e.rect(l, 229, 113, 9, 1, "#a8402c"),
        n(245, 112, 10, 8, "#d9c79c", 0.72, "#3f7aa0"),
        n(230, 123, 7, 6, "#e8d6a8", 0.75, "#c99a2e"),
        e.px(l, 247, 125, "#4a3c2c"),
        e.px(l, 248, 124, "#4a3c2c"));
      const c = 300,
        d = 90,
        f = 20,
        s = 27;
      (e.px(l, 310, 87, "#8a9096"),
        e.line(l, 310, 88, 304, d, 1, "#3a3e44"),
        e.line(l, 310, 88, 316, d, 1, "#3a3e44"),
        e.rect(l, 301, 91, f, s, "rgba(0,0,0,0.4)"),
        e.rect(l, c, d, f, s, "#4a3d30"),
        e.rect(l, c, d, f, 1, "#6a5844"),
        e.rect(l, 307, 89, 6, 3, "#6d737a"),
        e.px(l, 307, 89, "#9aa1a8"),
        e.rect(l, 302, 93, 16, 22, "#8f918a"));
      for (let o = 304; o < 318; o += 3) e.rect(l, o, 95, 1, 18, "#81847e");
      for (let o = 95; o < 114; o += 3) e.rect(l, 303, o, 14, 1, "#81847e");
      let y = 111;
      for (let o = 304; o < 316; o++) {
        const a = y - (0 === t.int(0, 2) ? 0 : 1);
        (e.px(l, o, a, "#8e2f28"), (y = a));
      }
      e.rect(l, 303, 113, 12, 1, "#5b5d58");
    },
    lights: [
      { x: 100, y: 96, r: 190, color: "#8aa0c4", int: 0.6, squash: 0.8, role: "window", dim: 0.35 },
      {
        x: 228,
        y: 99,
        r: 150,
        color: "#ffbd68",
        int: 1.25,
        type: "cone",
        spread: 1.2,
        role: "lamp",
        dim: 0.75,
      },
      { x: 456, y: 92, r: 110, color: "#ffa84e", int: 1.1, role: "alcove", dim: 0.7 },
      { x: 116, y: 151, r: 40, color: "#76d2ab", int: 0.5, role: "screen" },
    ],
    emergency: [
      { x: 150, y: 30, r: 280, int: 0.38 },
      { x: 400, y: 30, r: 260, int: 0.34 },
    ],
    glass: { x: 0, y: 49, w: 196, h: 89 },
    wetFloor: { y0: 208, y1: 237 },
    dyn(l, t, a, r) {
      for (let o = 0; o < 6; o++) {
        const r = 4 + ((7 * o + Math.floor(0.8 * t)) % 15);
        e.rect(l, a + 105, 145 + 2 * o, r, 1, 5 === o ? "#7fd0a4" : "#3f8f68");
      }
      (t % 1.1 < 0.55 && e.rect(l, a + 105 + 4 + (Math.floor(0.8 * t) % 15), 155, 2, 1, "#bff5d6"),
        o.Life.snow(l, this, t, a, r),
        o.Life.dust(l, t, a + 228, 106, r));
    },
    dynLights(e, l) {
      const t = o.Mood,
        a = t.flickerOn();
      return [
        {
          x: 228,
          y: 101,
          r: 46,
          color: "#ffc27a",
          int: 0.75,
          k: (a ? o.Life.flicker(l, 1.3, 0.1) : 0.95) * t.k("lamp") * o.Life.blink(l, 1, 17, e),
          glow: 14,
          glowInt: 0.55,
        },
        {
          x: 456,
          y: 94,
          r: 34,
          color: "#ff9a3c",
          int: 0.8,
          k: (a ? o.Life.flicker(2.4 * l, 7.1, 0.22) : 0.9) * t.k("alcove"),
          glow: 10,
          glowInt: 0.6,
        },
      ];
    },
  }),
    (o.drawBeyond = function (o, e, l, t, a, r) {
      const i = "cool" === r,
        n = e + Math.round(0.26 * t),
        c = e + t - Math.round(0.26 * t),
        d = l + Math.round(0.2 * a),
        f = l + a - Math.round(0.26 * a),
        s = i
          ? ["#111823", "#18212d", "#141c27", "#22303f", "#1d2531"]
          : ["#0c1016", "#121821", "#0f141c", "#1a212b", "#1b2028"];
      ((o.fillStyle = s[0]),
        o.fillRect(e, l, t, a),
        (o.fillStyle = s[1]),
        o.beginPath(),
        o.moveTo(e, l),
        o.lineTo(n, d),
        o.lineTo(n, f),
        o.lineTo(e, l + a),
        o.fill(),
        (o.fillStyle = s[2]),
        o.beginPath(),
        o.moveTo(e + t, l),
        o.lineTo(c, d),
        o.lineTo(c, f),
        o.lineTo(e + t, l + a),
        o.fill(),
        (o.fillStyle = s[3]),
        o.fillRect(n, d, c - n, f - d),
        (o.fillStyle = i ? "rgba(150,180,215,0.28)" : "rgba(190,210,225,0.22)"),
        o.fillRect(n + 1, d + 2, c - n - 2, 1),
        (o.fillStyle = s[4]),
        o.beginPath(),
        o.moveTo(e, l + a),
        o.lineTo(n, f),
        o.lineTo(c, f),
        o.lineTo(e + t, l + a),
        o.fill(),
        (o.fillStyle = "rgba(70,78,90,0.5)"));
      for (const r of [0.25, 0.5, 0.75]) {
        const i = Math.round(f + (l + a - f) * r),
          d = c - n + (t - (c - n)) * r;
        o.fillRect(Math.round(e + (t - d) / 2), i, Math.round(d), 1);
      }
      const y = (n + c) / 2,
        h = o.createRadialGradient(y, f, 0, y, f, 0.5 * t);
      (h.addColorStop(0, i ? "rgba(138,160,196,0.25)" : "rgba(255,190,110,0.22)"),
        h.addColorStop(1, "rgba(0,0,0,0)"),
        (o.fillStyle = h),
        o.fillRect(e, l, t, a),
        (o.fillStyle = "rgba(0,0,0,0.5)"),
        o.fillRect(e + t - 2, l, 2, a),
        o.fillRect(e, l, 1, a));
    }),
    (o.drawBeyondRoom = function (e, l, t, a, r, i, n, c) {
      const d = o.World && o.World.rooms && o.World.rooms[i];
      if (!d || !d.layer) return o.drawBeyond(e, l, t, a, r, c);
      const f = a / (r / (n.y1 - n.y0));
      (e.save(),
        (e.imageSmoothingEnabled = !1),
        e.drawImage(d.layer.c, n.x, n.y0, f, n.y1 - n.y0, l, t, a, r),
        (e.fillStyle = "rgba(6,9,14,0.38)"),
        e.fillRect(l, t, a, r));
      const s = e.createLinearGradient(l, 0, l + a, 0);
      (s.addColorStop(0, "rgba(0,0,0,0.55)"),
        s.addColorStop(0.12, "rgba(0,0,0,0)"),
        s.addColorStop(0.88, "rgba(0,0,0,0)"),
        s.addColorStop(1, "rgba(0,0,0,0.55)"),
        (e.fillStyle = s),
        e.fillRect(l, t, a, r));
      const y = e.createLinearGradient(0, t, 0, t + 0.25 * r);
      (y.addColorStop(0, "rgba(0,0,0,0.5)"),
        y.addColorStop(1, "rgba(0,0,0,0)"),
        (e.fillStyle = y),
        e.fillRect(l, t, a, 0.25 * r),
        e.restore());
    }),
    (l.hucre = {
      name: "Hücre odası",
      w: 512,
      ambient: "#7c88a2",
      image: "hucre",
      depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
      camExtraL: 0,
      camExtraR: 0,
      walk: [42, 468],
      actorBase: 1.9,
      doorL: { x: 36, y: 78, w: 18, h: 129 },
      props(e) {
        {
          const l = this.doorL,
            t = o.canvas(l.w, l.h);
          (t.ctx.drawImage(e.canvas, l.x, l.y, l.w, l.h, 0, 0, l.w, l.h), (this._slab = t));
        }
        for (const [o, l] of [
          [111, 28],
          [424, 28],
        ]) {
          (e.save(), (e.globalCompositeOperation = "multiply"));
          const t = e.createRadialGradient(o, l, 0, o, l, 24);
          (t.addColorStop(0, "rgb(46,44,52)"),
            t.addColorStop(0.3, "rgb(70,72,84)"),
            t.addColorStop(0.6, "rgb(150,160,175)"),
            t.addColorStop(1, "rgb(255,255,255)"),
            (e.fillStyle = t),
            e.fillRect(o - 25, l - 25, 50, 50),
            (e.globalCompositeOperation = "saturation"),
            (e.fillStyle = "rgba(128,128,128,0.6)"),
            e.beginPath(),
            e.arc(o, l, 22, 0, 2 * Math.PI),
            e.fill(),
            (e.globalCompositeOperation = "source-over"),
            (e.fillStyle = "rgba(90,30,34,0.55)"),
            e.fillRect(o - 2, l - 2, 5, 4),
            e.restore());
        }
      },
      lights: [
        {
          x: 256,
          y: 24,
          r: 240,
          color: "#dfe6ee",
          int: 1,
          type: "cone",
          spread: 1.6,
          role: "lamp",
          dim: 0.6,
        },
        { x: 256, y: 130, r: 170, color: "#7fc6c0", int: 0.6, role: "cells" },
        { x: 320, y: 150, r: 36, color: "#76d2ab", int: 0.6, role: "screen" },
        { x: 23, y: 140, r: 20, color: "#9fb8d0", int: 0.4, role: "screen" },
      ],
      emergency: [
        { x: 111, y: 28, r: 260, int: 0.42 },
        { x: 424, y: 28, r: 260, int: 0.42 },
      ],
      cells: [
        { id: "01", x: 189, w: 36, tint: [200, 250, 235] },
        { id: "02", x: 238, w: 36, tint: [200, 250, 235] },
        { id: "03", x: 288, w: 36, tint: [255, 222, 160] },
      ],
      dyn(e, l, t, a) {
        const r = o.Mood.cur,
          i = o.State.s.world,
          n = o.State.s.sceneId,
          c = a && a.reduced,
          d = o.Mood.k("lamp") > 0.3 ? o.Life.blink(l, 2, 11, a) : 1;
        (o.Life.blinkDim(e, t, 512, d, 0.28), o.Life.dust(e, l, t + 256, 30, a, 1, "200,240,235"));
        const f = r ? r.cellInt : 1,
          s = c ? 0 : 0.04 * Math.sin((2 * l * Math.PI) / 12),
          y = this._live || (this._live = {}),
          h = Math.min(0.05, l - (null == this._lt ? l : this._lt));
        this._lt = l;
        for (const a of this.cells) {
          const d = t + a.x,
            m = 95,
            g = 155,
            w = g - m,
            x = y[a.id] || (y[a.id] = { level: 0.92, b: [] });
          let b = 0.92,
            p = 1,
            M = 0;
          ("aktif" === i.generator && "03" !== a.id && (b = 0.78),
            "03" === a.id &&
              ((p = 1.2 + 1.6 * (r ? r.cell3 : 0.25)),
              "S1" === n && i.consoleBusy && ((b = 0.84 + 0.06 * Math.sin(5 * l)), (p = 1.2)),
              "alarm" === i.cell3 && ((p = 3.2), (M = 0.06), (b = 0.8)),
              "ok" === i.cell3 && ((p = 0.7), (b = 0.92)),
              "off" === i.cell3 && ((p = 0), (b = 0.12))),
            f < 0.5 && (p *= 0.5),
            (x.level += (b - x.level) * Math.min(1, h * ("off" === i.cell3 ? 0.5 : 1.2))));
          const k = x.level + (c ? 0 : M * Math.sin(3.1 * l + a.x)),
            u = Math.round(g - w * k);
          (u > m && ((e.fillStyle = "rgba(8,14,18,0.55)"), e.fillRect(d, m, a.w - 6, u - m)),
            (e.fillStyle = "rgba(" + a.tint.join(",") + ",0.35)"),
            e.fillRect(d + 1, u, a.w - 8, 1));
          let R = o.clamp(0.65 * (1 - f) - s, 0, 0.8);
          if (
            ("03" === a.id && "off" === i.cell3 && (R = 0.7),
            R > 0.01 &&
              ((e.fillStyle = "rgba(6,10,14," + R.toFixed(3) + ")"),
              e.fillRect(d, Math.max(m, u), a.w - 6, g - Math.max(m, u))),
            "03" === a.id && r && "off" !== i.cell3)
          ) {
            const l = o.clamp(0.55 - 0.7 * r.cell3, 0, 0.5);
            l > 0.01 &&
              (e.save(),
              (e.globalCompositeOperation = "color"),
              (e.fillStyle = "rgba(127,198,192," + l.toFixed(3) + ")"),
              e.fillRect(d, m, a.w, w),
              e.restore());
          } else
            s > 0 &&
              "03" !== a.id &&
              ((e.fillStyle = "rgba(127,198,192," + (0.6 * s).toFixed(3) + ")"),
              e.fillRect(d, m, a.w - 6, w));
          if (!c && k > 0.2) {
            const o = a.w - 8,
              t = Math.max(m, u + 1),
              r = g - t;
            (e.save(), (e.globalCompositeOperation = "lighter"));
            const n = 0.05 + 0.04 * Math.sin(1.3 * l + 0.7 * a.x);
            ((e.fillStyle =
              "rgba(" +
              ("03" === a.id && "ok" !== i.cell3 ? "255,190,110" : "70,200,176") +
              "," +
              n.toFixed(3) +
              ")"),
              e.fillRect(d + 1, t, o, r));
            for (let i = 0; i < 2; i++) {
              const n = ((l * (4 + 2.5 * i) + 3 * a.x + 17 * i) % (o + 6)) - 3;
              ((e.fillStyle = "rgba(190,255,240," + (0.1 + 0.05 * Math.sin(2 * l + i)).toFixed(3) + ")"),
                e.fillRect(Math.round(d + 1 + n), t, 2, r));
            }
            e.restore();
          }
          if (!c) {
            for (x.acc = (x.acc || 0) + h * p * 6; x.acc > 1;)
              ((x.acc -= 1),
                x.b.push({
                  x: 3 + Math.random() * (a.w - 12),
                  y: g - 1 - 3 * Math.random(),
                  v: 12 + 16 * Math.random() * (0.6 + 0.3 * p),
                  ph: 6 * Math.random(),
                  big: Math.random() < 0.28,
                }));
            const o = "03" === a.id && r && "ok" !== i.cell3 ? a.tint : [200, 250, 235],
              t = o.map((o) => Math.min(255, o + 45));
            for (
              x.b = x.b.filter((a) => {
                if (((a.y -= a.v * h), (a.x += 0.12 * Math.sin(4 * l + a.ph) * (1 + 0.5 * p)), a.y <= u + 1))
                  return !1;
                const r = (a.y - u) / Math.max(1, g - u),
                  i = Math.round(d + a.x),
                  n = Math.round(a.y);
                return (
                  (e.fillStyle = "rgba(" + o.join(",") + "," + (0.4 + 0.5 * r).toFixed(2) + ")"),
                  e.fillRect(i, n, 1, 1),
                  a.big &&
                    (e.fillRect(i + 1, n, 1, 1),
                    e.fillRect(i, n + 1, 2, 1),
                    (e.fillStyle = "rgba(" + t.join(",") + "," + (0.55 + 0.4 * r).toFixed(2) + ")"),
                    e.fillRect(i, n, 1, 1)),
                  !0
                );
              }),
                x.m = x.m || [];
              x.m.length < 9 && u < g - 6;
            )
              x.m.push({
                x: 2 + Math.random() * (a.w - 11),
                y: u + 3 + Math.random() * (g - u - 6),
                v: 2 + 3 * Math.random(),
                ph: 6 * Math.random(),
              });
            for (const o of x.m)
              ((o.y -= o.v * h),
                (o.x += 0.06 * Math.sin(0.9 * l + o.ph)),
                o.y < u + 2 && ((o.y = g - 3 - 6 * Math.random()), (o.x = 2 + Math.random() * (a.w - 11))),
                (e.fillStyle =
                  "rgba(" +
                  t.join(",") +
                  "," +
                  (0.25 + 0.4 * (0.5 + 0.5 * Math.sin(1.8 * l + o.ph))).toFixed(2) +
                  ")"),
                e.fillRect(Math.round(d + o.x), Math.round(o.y), 1, 1));
          }
        }
        const m = o.World.img && o.World.img("konsol");
        (m && e.drawImage(m, t + 294, 138), o.HucreParts && o.HucreParts.draw(e, l, t, a));
        const g = (o.View && o.View.doorOpen && o.View.doorOpen["hucre.L"]) || 0;
        if (g > 0.001 && this._slab) {
          const l = this.doorL,
            a = t + l.x;
          (e.save(), e.beginPath());
          const r = 6;
          (e.moveTo(a, l.y + l.h),
            e.lineTo(a, l.y + r),
            e.quadraticCurveTo(a, l.y, a + r, l.y),
            e.lineTo(a + l.w - r, l.y),
            e.quadraticCurveTo(a + l.w, l.y, a + l.w, l.y + r),
            e.lineTo(a + l.w, l.y + l.h),
            e.closePath(),
            e.clip(),
            o.drawBeyondRoom(e, a, l.y, l.w, l.h, "koridor", { x: 279, y0: 62, y1: 208 }, "warm"),
            e.drawImage(this._slab.c, Math.round(a - g * (l.w - 1)), l.y),
            (e.fillStyle = "rgba(0,0,0,0.35)"),
            e.fillRect(Math.round(a - g * (l.w - 1)) + l.w - 1, l.y, 1, l.h),
            e.restore());
        }
        const w = o.View && o.View.lockFlash;
        if (w && "hucre.R" === w.door) {
          const l = o.clamp(1 - (performance.now() - w.at) / 1400, 0, 1);
          l > 0 &&
            ((e.fillStyle = "rgba(242,176,73," + (0.85 * l).toFixed(2) + ")"),
            e.fillRect(t + 498, 128, 2, 3),
            (e.fillStyle = "rgba(242,176,73," + (0.25 * l).toFixed(2) + ")"),
            e.fillRect(t + 496, 126, 6, 7));
        }
      },
      dynLights(e, l) {
        const t = o.Mood;
        return [
          {
            x: 256,
            y: 26,
            r: 60,
            color: "#e6ecf2",
            int: 0.5,
            k:
              (t.flickerOn() ? o.Life.flicker(0.7 * l, 3.3, 0.04) : 1) *
              t.k("lamp") *
              o.Life.blink(l, 2, 11, e),
            glow: 18,
            glowInt: 0.35,
          },
        ];
      },
    }),
    (l.koridor = {
      name: "Koridor",
      w: 512,
      ambient: "#7c88a2",
      image: "koridor",
      depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
      camExtraL: 0,
      camExtraR: 0,
      walk: [24, 492],
      actorBase: 1.9,
      doorR: { x: 418, y: 73, w: 94, h: 116, seam: 57 },
      stairs: { x0: 208, x1: 331, top: 190, lip: 208, rim: 207, entry: [270, 211] },
      props(e) {
        const l = this.doorR,
          t = o.canvas(l.w, l.h);
        (t.ctx.drawImage(e.canvas, l.x, l.y, l.w, l.h, 0, 0, l.w, l.h), (this._slab = t));
      },
      lights: [
        { x: 359, y: 88, r: 150, color: "#ffbd68", int: 1, role: "lamp", dim: 0.7 },
        { x: 76, y: 64, r: 70, color: "#9dc4e8", int: 0.6, role: "alcove" },
        { x: 262, y: 200, r: 70, color: "#ffa84e", int: 0.4 },
      ],
      emergency: [
        { x: 150, y: 28, r: 260, int: 0.4 },
        { x: 400, y: 28, r: 260, int: 0.4 },
      ],
      dyn(e, l, t, a) {
        (o.Life.blinkDim(e, t, 512, o.Mood.k("lamp") > 0.3 ? o.Life.blink(l, 3, 13, a) : 1, 0.22),
          o.Life.dust(e, l, t + 359, 92, a, 2));
        const r = (o.View && o.View.doorOpen && o.View.doorOpen["koridor.R"]) || 0;
        if (r > 0.001 && this._slab) {
          const l = this.doorR,
            a = t + l.x,
            i = l.seam,
            n = l.w - l.seam;
          (e.save(),
            e.beginPath(),
            e.rect(a, l.y, l.w, l.h),
            e.clip(),
            o.drawBeyondRoom(e, a, l.y, l.w, l.h, "vardiya", { x: 2, y0: 58, y1: 214 }, "cool"));
          const c = Math.round(r * (i - 2));
          (e.drawImage(this._slab.c, 0, 0, i, l.h, a - c, l.y, i, l.h),
            e.drawImage(this._slab.c, i, 0, n, l.h, a + i + Math.round(r * (n - 1)), l.y, n, l.h),
            e.restore());
        }
      },
      dynLights(e, l) {
        const t = o.Mood,
          a = t.flickerOn(),
          r = o.Life;
        return [
          {
            x: 359,
            y: 90,
            r: 40,
            color: "#ffc27a",
            int: 0.6,
            k: (a ? r.flicker(l, 2.1, 0.08) : 0.95) * t.k("lamp") * r.blink(l, 3, 13, e),
            glow: 10,
            glowInt: 0.5,
          },
          {
            x: 76,
            y: 64,
            r: 46,
            color: "#9dc4e8",
            int: 0.5,
            k: (a ? r.flicker(1.3 * l, 5.2, 0.14) : 0.95) * t.k("alcove") * r.blink(l, 7, 9, e),
            glow: 9,
            glowInt: 0.5,
          },
          {
            x: 270,
            y: 202,
            r: 52,
            color: "#ffa84e",
            int: 0.38,
            k: (a ? r.flicker(0.6 * l, 8.8, 0.3) : 0.9) * t.k("alcove"),
            glow: 12,
            glowInt: 0.35,
          },
        ];
      },
    }),
    (l.yemek = {
      name: "Yemek odası",
      w: 512,
      ambient: "#7c88a2",
      image: "yemek",
      depth: { FLOOR: 207, CEIL: 40, KF: 1.34 },
      camExtraL: 0,
      camExtraR: 0,
      walk: [24, 496],
      actorBase: 1.9,
      inner: {
        vpY: -800,
        flatY: 215,
        zones: [
          [106, 180, 193],
          [180, 460, 181],
          [460, 500, 192],
        ],
      },
      lights: [
        { x: 300, y: 57, r: 160, color: "#ffbd68", int: 1.1, role: "lamp", dim: 0.7 },
        { x: 291, y: 120, r: 40, color: "#ffb35a", int: 0.6, role: "lamp", dim: 0.5 },
        { x: 395, y: 88, r: 45, color: "#8aa0c4", int: 0.5, role: "window", dim: 0.3 },
        { x: 45, y: 100, r: 70, color: "#8aa0c4", int: 0.5 },
      ],
      emergency: [
        { x: 120, y: 28, r: 260, int: 0.4 },
        { x: 400, y: 28, r: 260, int: 0.4 },
      ],
      dyn(e, l, t, a) {
        (o.Life.blinkDim(e, t, 512, o.Mood.k("lamp") > 0.3 ? o.Life.blink(l, 4, 15, a) : 1, 0.22),
          o.Life.dust(e, l, t + 300, 62, a, 3),
          o.Life.steam(e, l, t + 128, 109, a, 7));
      },
      dynLights(e, l) {
        const t = o.Mood,
          a = t.flickerOn();
        return [
          {
            x: 300,
            y: 60,
            r: 34,
            color: "#ffc27a",
            int: 0.7,
            k: (a ? o.Life.flicker(1.6 * l, 4.4, 0.12) : 0.95) * t.k("lamp") * o.Life.blink(l, 4, 15, e),
            glow: 10,
            glowInt: 0.6,
          },
          {
            x: 291,
            y: 120,
            r: 16,
            color: "#ffb35a",
            int: 0.6,
            k: (a ? o.Life.flicker(2.3 * l, 1.7, 0.15) : 0.95) * t.k("lamp"),
            glow: 6,
            glowInt: 0.5,
          },
        ];
      },
    }),
    (o.ROOMS = l));
})(window.S9);
