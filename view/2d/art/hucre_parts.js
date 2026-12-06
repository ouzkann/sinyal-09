/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (a) {
  "use strict";
  const e = (a.HucreParts = {}),
    t = (a, e, t, n) => {
      ((a.fillStyle = n), a.fillRect(e, t, 1, 1));
    },
    n = (a, e, t, n, o, c) => {
      ((a.fillStyle = c), a.fillRect(e, t, n, o));
    },
    o = {
      S1: [98, 102],
      S2: [118, 102],
      S3: [135, 102],
      S4: [152, 102],
      S5: [98, 124],
      S6: [118, 124],
      S7: [135, 124],
      S8: [152, 124],
    },
    c = { "01": 206, "02": 256, "03": 306 };
  function r(e, t) {
    const n = (window.S9DATA.tour.gauges || []).find((a) => a.id === e),
      o = parseFloat(String(t).replace(",", ".")),
      c = parseFloat(String(n.prev).replace(",", "."));
    return a.clamp(0.45 + (o - c) / (0.6 * Math.abs(c) + 1), 0.08, 0.92);
  }
  ((e.GAUGES = o),
    (e.draw = function (e, l, f, s) {
      const i = a.State.s;
      if (!i) return;
      const d = i.world,
        h = i.flags,
        u = a.Director,
        M = s && s.reduced;
      for (const a in c) {
        let t = "#5fd08f";
        "03" === a &&
          (t =
            "off" === d.cell3
              ? "#2a2f33"
              : "alarm" === d.cell3
                ? "#d9473f"
                : "ok" === d.cell3
                  ? "#5fd08f"
                  : "#e3a443");
        const o = f + c[a] - 2;
        (n(e, o - 1, 70, 6, 4, "#11161c"),
          n(e, o, 71, 4, 2, t),
          "#2a2f33" !== t && n(e, o, 71, 1, 1, "rgba(255,255,255,0.35)"));
      }
      const S = u && u.tour,
        p = d.gaugeReading;
      for (const a in o) {
        const [c, s] = o[a],
          d = window.S9DATA.tour.gauges.find((e) => e.id === a),
          h = S && S.rows[a];
        let u = r(
          a,
          (h && "read" === h.via) || "S3" === i.sceneId || "S4" === i.sceneId || "S5" === i.sceneId
            ? d.now
            : d.prev,
        );
        p !== a || M || (u += 0.06 * Math.sin(18 * l));
        const g = Math.PI * (0.75 + 1.5 * u),
          I = f + c,
          b = s;
        for (let a = 1; a <= 4; a++)
          t(
            e,
            Math.round(I + Math.cos(g) * a),
            Math.round(b + Math.sin(g) * a),
            a < 2 ? "#2a2420" : "#8e2f28",
          );
        (t(e, I, b, "#1a1614"), h && n(e, I + 4, b + 4, 2, 2, "read" === h.via ? "#6fcf97" : "#8f9caf"));
      }
      h.labelFixed ||
        ("S3" !== i.sceneId && !h.tourOpen) ||
        (n(e, f + 95, 131, 10, 5, "#3a4450"),
        n(e, f + 95, 131, 10, 1, "#46515e"),
        n(e, f + 106, 204, 4, 3, "#d9c79c"),
        n(e, f + 106, 206, 4, 1, "#9e9682"),
        n(e, f + 105, 207, 6, 1, "rgba(0,0,0,0.45)"));
      {
        const a = d.valve,
          n = f + 370,
          o = 135,
          c = "open" === a ? -Math.PI / 2 : "half" === a ? -Math.PI / 4 : 0,
          r = "rgba(10,12,16,0.45)",
          l = "#6a1c1f",
          s = "#8e2f28",
          i = "#b8423a";
        for (let a = 3; a <= 7; a++) {
          const f = Math.round(n + Math.cos(c) * a),
            d = Math.round(o + Math.sin(c) * a);
          (t(e, f + 1, d + 1, r),
            t(e, f, d, a < 5 ? l : s),
            a > 4 && t(e, f, d - (0 === c ? 1 : 0), 7 === a ? i : s));
        }
        const h = Math.round(n + 8 * Math.cos(c)),
          u = Math.round(o + 8 * Math.sin(c));
        (t(e, h, u, i), t(e, h + 1, u + 1, r));
      }
      {
        const a = f + 309,
          o = 147,
          c = h.alarmActive,
          r = "S1" === i.sceneId && !h.reportSent;
        if ((n(e, a, o, 18, 10, c ? "#0d1410" : "#0b1a12"), c)) {
          ((d.alarm && d.alarm.list) || []).slice(0, 5).forEach((t, c) => {
            const r = "A3" === t,
              l = o + 1 + 2 * c;
            (n(e, a + 1, l, 1, 1, r ? "#e0565b" : "#e8c547"),
              n(e, a + 3, l, 6 + ((5 * c) % 7), 1, r ? "#c9787a" : "#7f8a6a"));
          });
        } else if (r || (i.ui.panel && "calibration" === i.ui.panel.type))
          for (let t = 0; t < 4; t++)
            n(
              e,
              a + 1,
              o + 1 + 2 * t,
              5 + ((7 * t + Math.floor(0.7 * l)) % 11),
              1,
              0 === t ? "#7fd0a4" : "#3f8f68",
            );
        else n(e, a + 1, o + 1, 6, 1, "#24563f");
        const s = f + 329,
          u = 145;
        (n(e, s, u, 3, 3, "#e8c547"),
          t(e, s, u + 2, "#c9a52e"),
          h.noteRead && (t(e, s + 2, u, "#f5e39a"), t(e, s + 3, u - 1, "#c9a52e")));
      }
      {
        const a = i.ui.panel && "ARS_3" === i.ui.panel.archiveId && i.ui.panel.opened;
        t(e, f + 425, 154, a ? "#ff4a3c" : "#3a1a18");
      }
      {
        const a = f + 416,
          n = 83,
          o = (i.clock + 1) % 720,
          c = (o, c, r, l) => {
            for (let f = l || 0; f <= c; f += 0.5)
              t(e, Math.round(a + Math.sin(o) * f), Math.round(n - Math.cos(o) * f), r);
          };
        (M || c(((Math.floor(l) % 60) / 60) * Math.PI * 2, 5, "rgba(120,48,36,0.75)", 1),
          c(((o % 60) / 60) * Math.PI * 2, 5, "#3e2f22"),
          c((o / 720) * Math.PI * 2, 3, "#2a2119"),
          t(e, a, n, "#1a140f"));
      }
    }));
})(window.S9);
