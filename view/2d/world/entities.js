/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  function i(i, s, e, h) {
    const r = t.SPRITE_META[i],
      n = (t.LOOK && t.LOOK[i]) || {};
    ((this.id = i),
      (this.sprite = new t.ImageSprites(t.IMG[i], r, n.h || r.heightU, n)),
      (this.x = s),
      (this.y = e),
      (this.strip = h),
      (this.face = 1),
      (this.anim = "idle"),
      (this.t = 3 * Math.random()),
      (this.speed = 44),
      (this.tasks = []),
      (this.loop = null),
      (this.busy = !1),
      (this.talking = !1),
      (this.visible = !0),
      (this.lookAt = null),
      (this.label = i),
      (this.view = "side"),
      (this.zoom = 1));
  }
  ((i.prototype.spr = function () {
    return "back" === this.view
      ? this._back || (this._back = new t.BackSprite(this.id, !1))
      : "front" === this.view
        ? this._front || (this._front = new t.BackSprite(this.id, !0))
        : this.sprite;
  }),
    (i.prototype.resetView = function () {
      ((this.view = "side"), (this.zoom = 1), (this.sink = 0));
    }),
    (i.prototype.fps = function () {
      return "walk" === this.anim ? 10 : "work" === this.anim ? 6 : "talk" === this.anim ? 7 : 2.2;
    }),
    (i.prototype.draw = function (i, s, e) {
      if (!this.visible) return;
      const h = t.Depth.actorScale(t.World.roomAt(this.x, this.strip), this.y) * (this.zoom || 1);
      (i.save(),
        this.sink && (i.beginPath(), i.rect(-1, -1, t.W + 2, this.clipY + 1), i.clip()),
        i.translate(this.x - s, this.y + (this.sink || 0)),
        i.scale(h, e ? -h : h),
        this.spr().draw(i, this.anim, this.t, 0, 0, this.face < 0, this.fps()),
        i.restore());
    }),
    (i.prototype.drawMirrored = function (t, i) {
      this.draw(t, i, !0);
    }),
    (i.prototype.drawRim = function (i, s, e, h, r) {
      if (!this.visible || "side" !== this.view || !this.sprite.drawRim) return;
      const n = t.Depth.actorScale(t.World.roomAt(this.x, this.strip), this.y);
      (i.save(),
        i.translate(this.x - s, this.y),
        i.scale(n, n),
        this.sprite.drawRim(i, this.anim, this.t, this.face < 0, this.fps(), e, h, r),
        i.restore());
    }),
    (t.Player = function (t, s) {
      (i.call(this, "player", t, s, "A"),
        (this.speed = 54),
        (this.dir = { dx: 0, dy: 0 }),
        (this.target = null));
    }),
    (t.Player.prototype = Object.create(i.prototype)),
    (t.Player.prototype.command = function (i) {
      "moveDir" === i.type
        ? ((this.dir = { dx: i.dx, dy: i.dy }), (i.dx || i.dy) && (this.target = null))
        : "moveTo" === i.type
          ? (this.target = {
              x: i.x,
              y: null == i.y ? this.y : t.World.clampWalk(i.x, i.y),
              then: i.then || null,
            })
          : "stop" === i.type && ((this.dir = { dx: 0, dy: 0 }), (this.target = null));
    }),
    (t.Player.prototype.script = function (t, i) {
      return new Promise((s) => {
        this.tw = { dur: t / 1e3, el: 0, fn: i, resolve: s };
      });
    }),
    (t.Player.prototype.update = function (i, s) {
      if (((this.t += i), this.tw)) {
        const t = this.tw;
        t.el += i;
        const s = Math.min(1, t.el / t.dur);
        return (t.fn(s), void (s >= 1 && ((this.tw = null), t.resolve())));
      }
      if (this.auto) {
        const t = this.auto,
          s = t.x - this.x,
          e = (null == t.y ? this.y : t.y) - this.y;
        if (Math.abs(s) < 1 && Math.abs(e) < 1) {
          this.anim = "idle";
          const i = t.resolve;
          ((this.auto = null), t.face && (this.face = t.face), i());
        } else {
          const t = Math.hypot(s, e),
            h = Math.min(t, this.speed * i);
          ((this.x += (s / t) * h),
            (this.y += (e / t) * h),
            (this.anim = "walk"),
            Math.abs(s) > 0.5 && (this.face = s > 0 ? 1 : -1));
        }
        return;
      }
      if (s) {
        const i = t.State && t.State.s && t.State.s.ui;
        return (
          (this.anim = this.speaking ? "talk" : i && i.panel ? "work" : "idle"),
          void (this.target = null)
        );
      }
      let e = this.dir.dx,
        h = this.dir.dy;
      if (this.target) {
        const i = this.target.x - this.x,
          s = this.target.y - this.y;
        if (Math.abs(i) < 2 && Math.abs(s) < 2) {
          const i = this.target;
          return ((this.target = null), (this.anim = "idle"), void (i.then && t.Cmd.dispatch(i.then)));
        }
        ((e = Math.abs(i) < 2 ? 0 : Math.sign(i)), (h = Math.abs(s) < 2 ? 0 : Math.sign(s)));
      }
      if (e || h) {
        const s = this.x + e * this.speed * i,
          r = t.World.blockX(this.x, s);
        this.target && r !== s && (this.target = null);
        const n = t.World.floorBack(r);
        (this.y >= n - 0.01 ? (this.x = r) : e && (this.target = null),
          (this.y = t.World.clampWalk(this.x, this.y + h * this.speed * 0.55 * i)),
          e && (this.face = e),
          (this.anim = "walk"),
          (this.stepT = (this.stepT || 0) + i),
          this.stepT > 0.3 && ((this.stepT = 0), t.audio && t.audio.step()));
      } else this.anim = "idle";
    }),
    (t.Player.prototype.walkTo = function (t, i, s) {
      return new Promise((e) => {
        this.auto = { x: t, y: i, face: s, resolve: e };
      });
    }),
    (t.NPC = function (t, s, e, h, r) {
      (i.call(this, t, s, e, h), (this.name = r), (this.restAnim = "idle"));
    }),
    (t.NPC.prototype = Object.create(i.prototype)),
    (t.NPC.prototype.setRoutine = function (t) {
      ((this.loop = t), (this.tasks = t.slice()), (this.cur = null));
    }),
    (t.NPC.prototype.goTo = function (t, i, s) {
      return new Promise((e) => {
        (this.tasks.unshift({ type: "walk", x: t, y: i, face: s, resolve: e }), (this.cur = null));
      });
    }),
    (t.NPC.prototype.script = function (t, i) {
      return new Promise((s) => {
        (this.tasks.unshift({ type: "tween", dur: t / 1e3, fn: i, resolve: s }), (this.cur = null));
      });
    }),
    (t.NPC.prototype.update = function (t, i) {
      if (((this.t += t), !this.visible)) return;
      if (this.talking) {
        ("back" === this.view && (this.view = "side"),
          i && Math.abs(i.x - this.x) > 2 && (this.face = i.x > this.x ? 1 : -1));
        const t = this.restAnim;
        return void (this.anim = this.speaking
          ? "point" === t
            ? "point"
            : "talk"
          : "cross" === t || "hold" === t
            ? t
            : "idle");
      }
      this.cur ||
        (!this.tasks.length && this.loop && (this.tasks = this.loop.slice()),
        (this.cur = this.tasks.shift() || { type: "idle", dur: 1e9 }),
        (this.cur.left = this.cur.dur));
      const s = this.cur;
      if ("hide" === s.type) return ((this.visible = !1), void (this.cur = null));
      if ("tween" === s.type) {
        s.el = (s.el || 0) + t;
        const i = Math.min(1, s.el / s.dur);
        return (s.fn(i), void (i >= 1 && ((this.cur = null), s.resolve && s.resolve())));
      }
      if (("front" !== this.view && (this.view = "work" === s.type ? "back" : "side"), "walk" === s.type)) {
        const i = null == s.y ? this.y : s.y,
          e = s.x - this.x,
          h = i - this.y,
          r = Math.hypot(e, h);
        if (r < 1)
          ((this.x = s.x),
            (this.y = i),
            s.face && (this.face = s.face),
            (this.cur = null),
            s.resolve && s.resolve(),
            (this.anim = "idle"));
        else {
          const i = Math.min(r, this.speed * t);
          ((this.x += (e / r) * i),
            (this.y += (h / r) * i),
            (this.anim = "walk"),
            Math.abs(e) > 0.3 && (this.face = e > 0 ? 1 : -1));
        }
      } else
        ((this.anim = "work" === s.type ? "work" : s.anim || this.restAnim),
          s.face && (this.face = s.face),
          (s.left -= t),
          i &&
            "work" !== s.type &&
            Math.abs(i.x - this.x) < 60 &&
            i.strip === this.strip &&
            (this.face = i.x > this.x ? 1 : -1),
          s.left <= 0 && ((this.cur = null), s.resolve && s.resolve()));
    }),
    (t.NPC.prototype.engage = function () {
      ((this.talking = !0), (this.anim = "idle"));
    }),
    (t.NPC.prototype.release = function () {
      ((this.talking = !1), (this.speaking = !1));
    }),
    (t.Actor = i));
})(window.S9);
