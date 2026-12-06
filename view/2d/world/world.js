/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  const i = { A: ["vardiya"], B: ["hucre"], C: ["koridor"], D: ["yemek"] },
    o = {
      strip: "A",
      camX: 0,
      camTarget: 0,
      rooms: {},
      list: { A: [], B: [], C: [], D: [] },
      doors: [],
      entities: [],
      lighting: null,
      t: 0,
      init: function (o) {
        let n = 11;
        for (const s in i) {
          let a = 0;
          i[s].forEach((i) => {
            const r = t.ROOMS[i];
            let e;
            if (((r.id = i), (r.strip = s), (r.x0 = a), r.image)) {
              e = t.canvas(r.w, t.H);
              const i = t.IMG[r.image];
              (i &&
                ((e.ctx.imageSmoothingEnabled = !0),
                (e.ctx.imageSmoothingQuality = "high"),
                e.ctx.drawImage(i, 0, 0, r.w, t.H),
                (e.ctx.imageSmoothingEnabled = !1)),
                r.props && r.props(e.ctx, t.rng(977 * n++)));
            } else ((e = t.canvas(r.w, t.H)), r.paint(e.ctx, t.rng(977 * n++), r.w));
            ((r.layer = e),
              (r.baked = t.bakeLights(r.w, t.H, r.lights, r.ambient)),
              (a += r.w),
              this.list[s].push(r),
              (this.rooms[i] = r),
              o && o(i));
          });
        }
        this.lighting = new t.Lighting();
      },
      img: function (i) {
        const o = this._imgs || (this._imgs = {});
        if (!o[i] && t.IMAGES[i]) {
          const n = new Image();
          ((n.src = t.IMAGES[i]), (o[i] = n));
        }
        return o[i] && o[i].complete ? o[i] : null;
      },
      goRoom: function (t) {
        const i = this.rooms[t];
        ((this.strip = i.strip), (this.camX = this.camTarget = i.x0 - (i.camExtraL || 0)));
      },
      stripWidth: function (t) {
        const i = this.list[t || this.strip],
          o = i[i.length - 1];
        return o.x0 + o.w;
      },
      roomAt: function (t, i) {
        const o = this.list[i || this.strip];
        for (const i of o) if (t >= i.x0 && t < i.x0 + i.w) return i;
        return o[o.length - 1];
      },
      floorBack: function (i, o) {
        const n = this.roomAt(i, o ?? this.strip);
        if (!n || !n.inner) return t.FLOOR_BACK;
        const s = i - n.x0,
          a = n.inner;
        for (const [t, i, o] of a.zones) if (s >= t && s <= i) return o;
        return t.FLOOR_BACK;
      },
      clampWalk: function (i, o) {
        return t.clamp(o, this.floorBack(i), t.FLOOR_FRONT);
      },
      blockX: function (i, o, n) {
        const s = this.list[this.strip],
          a = s[0],
          r = s[s.length - 1];
        let e = a.x0 + (a.walk ? a.walk[0] : 24),
          c = r.x0 + (r.walk ? r.walk[1] : r.w - 24);
        for (const t of this.doors) {
          if (t.strip !== this.strip) continue;
          const o = t.x + 22;
          (t.open > 0.8 && !t.locked(n)) || (i <= o ? (c = Math.min(c, o - 12)) : (e = Math.max(e, o + 12)));
        }
        return t.clamp(o, e, c);
      },
      updateDoors: function (i, o, n) {
        for (const s of this.doors) {
          if (s.strip !== this.strip) continue;
          const a = Math.abs(o.x - (s.x + 22)) < 44 && !s.locked(n),
            r = t.View.npcs.some(
              (t) => t.visible && t.strip === this.strip && Math.abs(t.x - (s.x + 22)) < 34,
            ),
            e = a || r ? 1 : 0;
          if (
            (e !== s.want && ((s.want = e), (s.wait = e ? 0.45 : 0), e && t.audio && t.audio.ui()),
            s.wait > 0)
          ) {
            ((s.wait -= i), (s.state = "unlock"));
            continue;
          }
          const c = s.open;
          ((s.vel = t.clamp((s.vel || 0) + (e ? 1 : -1) * i * 3.2, -1.4, 1.1)),
            (s.open = t.clamp(s.open + s.vel * i, 0, 1)),
            (0 !== s.open && 1 !== s.open) || (s.vel = 0));
          const h = s.open !== c;
          (!h || (0 !== c && 1 !== c) || (t.audio && t.audio.door(), 0 === c && (s.dust = 1)),
            !h && s.wasMoving && t.audio && t.audio.thunk(),
            (s.wasMoving = h),
            (s.moving = h),
            (s.dust = Math.max(0, (s.dust || 0) - 0.9 * i)),
            (s.state = s.locked(n)
              ? "locked"
              : h
                ? e
                  ? "opening"
                  : "closing"
                : s.open > 0.99
                  ? "open"
                  : "idle"));
        }
      },
      updateCamera: function (i, o) {
        const n = this.roomAt(o),
          s = t.Depth.CAM_EXTRA,
          a = null == n.camExtraL ? s : n.camExtraL,
          r = null == n.camExtraR ? s : n.camExtraR,
          e = t.clamp(o - t.W / 2, n.x0 - a, n.x0 + n.w - t.W + r);
        ((this.camTarget = e),
          (this.camX += (e - this.camX) * Math.min(1, 4.2 * i)),
          Math.abs(e - this.camX) < 0.3 && (this.camX = e));
      },
      drawRoomsBack: function (i, o) {
        const n = Math.round(this.camX),
          s = this.list[this.strip],
          a = s[0],
          r = s[s.length - 1];
        (i.drawImage(a.layer.c, a.x0 - a.w - n, 0, a.w, t.H),
          i.drawImage(r.layer.c, r.x0 + r.w - n, 0, r.w, t.H));
        for (const a of s) {
          const s = a.x0 - n;
          s > t.W || s + a.w < 0 || (i.drawImage(a.layer.c, s, 0, a.w, t.H), a.dyn && a.dyn(i, this.t, s, o));
        }
        (t.Depth.drawFloorLines(i, s, n), t.Depth.drawUnderframe(i, s, n));
      },
      drawRoomsOver: function (t) {
        const i = Math.round(this.camX);
        for (const o of this.list[this.strip]) o.over && o.over(t, o.x0 - i);
      },
      overY: function () {
        const t = this.list[this.strip].find((t) => t.over);
        return t ? t.overY : null;
      },
      lightRooms: function (i, o, n) {
        const s = Math.round(this.camX),
          a = this.list[this.strip];
        if (n) {
          const a = (n.dynLights ? n.dynLights(i, this.t) : []).map((t) =>
            Object.assign({}, t, { x: t.x + n.x0 }),
          );
          return void o(n, s, a, 0, t.W);
        }
        const r = (i) => {
          const o = t.Depth.geom({ X: i }, s);
          return "left" === o.side ? t.Depth.front(o.xR) : "right" === o.side ? t.Depth.front(o.xL) : i - s;
        };
        a.forEach((n, e) => {
          const c = 0 === e ? 0 : Math.max(0, Math.round(r(n.x0))),
            h = e === a.length - 1 ? t.W : Math.min(t.W, Math.round(r(n.x0 + n.w)));
          if (h <= c) return;
          const l = (n.dynLights ? n.dynLights(i, this.t) : []).map((t) =>
            Object.assign({}, t, { x: t.x + n.x0 }),
          );
          o(n, s, l, c, h);
        });
      },
      drawLighting: function (i, o, n, s) {
        const a = this.lighting;
        this.lightRooms(
          o,
          (o, s, r, e, c) => {
            (i.save(),
              i.beginPath(),
              i.rect(e, 0, c - e, t.H),
              i.clip(),
              (o.image && "bg" === n) ||
                ("glow" === n
                  ? ((i.globalCompositeOperation = "lighter"), i.drawImage(a.glowBuf(o, s, r), 0, 0))
                  : ((i.globalCompositeOperation = "multiply"), i.drawImage(a.mulBuf(o, s, r), 0, 0))),
              i.restore());
          },
          s,
        );
      },
      drawFrontLit: function (i, o, n, s) {
        this.front ||
          ((this.front = t.canvas(t.W * t.RES, t.H * t.RES)),
          (this.frontLit = t.canvas(t.W * t.RES, t.H * t.RES)),
          [this.front.ctx, this.frontLit.ctx].forEach((i) => {
            (i.setTransform(t.RES, 0, 0, t.RES, 0, 0), (i.imageSmoothingEnabled = !1));
          }));
        const a = this.front.ctx,
          r = this.frontLit.ctx;
        (a.clearRect(0, 0, t.W, t.H),
          n(a),
          (r.globalCompositeOperation = "source-over"),
          r.clearRect(0, 0, t.W, t.H),
          r.drawImage(this.front.c, 0, 0, t.W, t.H),
          this.drawLighting(r, o, "front", s),
          (r.globalCompositeOperation = "destination-in"),
          r.drawImage(this.front.c, 0, 0, t.W, t.H),
          (r.globalCompositeOperation = "source-over"),
          i.drawImage(this.frontLit.c, 0, 0, t.W, t.H));
      },
    };
  ((o.STRIPS = i), (t.World = o));
})(window.S9);
