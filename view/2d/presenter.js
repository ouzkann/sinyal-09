/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (t) {
  "use strict";
  const { State: e, Cmd: o, Director: n } = t,
    r = () => t.LAYOUT,
    i = {
      npcs: [],
      player: null,
      focus: null,
      lastZones: "",
      doorOpen: {},
      lockFlash: null,
      settings: { reduced: !1, tts: !1, sound: !0 },
      dev: /[?&]dev=1/.test(location.search),
    },
    a = (e) => t.World.rooms[e];
  ((i.anchorPos = function (t) {
    const e = r().anchors[t];
    return e ? { x: a(e.room).x0 + e.x, y: e.y, floor: a(e.room).strip } : null;
  }),
    (i.resolve = function (e, o) {
      if ("string" == typeof e) return i.anchorPos(e);
      if ("player" === e.actor)
        return { x: i.player.x + (e.offset || 0), y: i.player.y - 4, floor: t.World.strip };
      if (e.anchor) {
        const t = i.anchorPos(e.anchor);
        return { x: t.x + (e.offset || 0), y: t.y, floor: t.floor };
      }
      return null;
    }),
    (i.actor = (t) => ("player" === t ? i.player : i.npcs.find((e) => e.id === t))),
    (i.objectPos = function (e) {
      const o = r().objects[e];
      if (!o) return null;
      if (o.npc) {
        const e = i.actor(o.npc);
        return e
          ? {
              x: e.x,
              my: Math.round(e.y - 70 * t.Depth.actorScale(t.World.roomAt(e.x, e.strip), e.y)),
              floor: e.strip,
              npc: e,
              range: o.range,
            }
          : null;
      }
      return { x: a(o.room).x0 + o.x, my: o.my, floor: a(o.room).strip, range: o.range };
    }));
  i.direct = async function (e) {
    const o = e.actor ? i.actor(e.actor) : null;
    if (!e.actor || o)
      switch (e.type) {
        case "routine":
          return (
            o.setRoutine(
              ((t, e) =>
                (r().routines[t] || r().routines.none)(e).map((t) => {
                  if (t.at) {
                    const e = i.anchorPos(t.at);
                    return Object.assign({}, t, { x: e.x, y: e.y, at: void 0 });
                  }
                  return t;
                }))(e.name, o),
            ),
            void (o.visible = !0)
          );
        case "place": {
          const t = i.resolve(e.target);
          return ((o.strip = t.floor), (o.x = t.x), (o.y = t.y), (o.visible = !0), void o.resetView());
        }
        case "goto": {
          const n = i.resolve(e.target);
          if (o === i.player) return i.player.walkTo(n.x, n.y, Math.sign(n.x - i.player.x) || 1);
          if (
            ((o.talking = !1),
            n.floor && o.strip !== n.floor && (await i.crossStrip(o, n.floor)),
            e.via && o.strip === t.World.strip && Math.abs(o.x - n.x) > 320)
          ) {
            const t = i.anchorPos(e.via);
            ((o.x = t.x), (o.y = t.y));
          }
          const r = o.baseSpeed || 44;
          return (
            (o.speed = e.fast ? 1.6 * r : Math.max(r, o.baseSpeed ? r : 58)),
            "koridor.stairs" === e.target
              ? (await o.goTo(n.x, a("koridor").stairs.entry[1], Math.sign(n.x - o.x) || 1),
                o.strip === t.World.strip && (await m(o, !0)),
                void (o.speed = r))
              : (await o.goTo(n.x, n.y, Math.sign(i.player.x - n.x) || -1), void (o.speed = r))
          );
        }
        case "engage":
          return (o.engage(), void (o.restAnim = "point" === o.restAnim ? "idle" : o.restAnim));
        case "release":
          return (o.release(), void ("point" === o.restAnim && (o.restAnim = "idle")));
        case "pose":
          return o === i.player
            ? void (o.poseT = 0.6)
            : (o.engage(),
              (o.restAnim = e.pose),
              void (o !== i.player && (o.face = i.player.x > o.x ? 1 : -1)));
        case "speaking":
          return void (o && (o.speaking = e.on));
        case "hide":
          return ((o.visible = !1), void o.resetView());
        case "timeskip":
          return i.timeskip(e);
        case "placePlayer": {
          t.World.goRoom(e.room);
          const o = i.player;
          return (
            (o.strip = t.World.strip),
            (o.x = a(e.room).x0 + e.x),
            (o.y = 224),
            (o.target = null),
            void o.resetView()
          );
        }
        case "travel":
          return i.travel(e.to);
        case "doorLocked":
          return (
            (i.lockFlash = { door: e.door, at: performance.now() }),
            void (t.audio.thunk && t.audio.thunk())
          );
        case "intro":
          return i.intro();
        case "exit":
          return i.exitDoor();
      }
  };
  const s = (t) => new Promise((e) => setTimeout(e, t));
  i.timeskip = async function (t) {
    const e = document.getElementById("timeskip");
    e.querySelector(".ts-clock").textContent = t.clock.replace(":", ".");
    const o = i.settings.reduced;
    if (
      ((e.style.transitionDuration = o ? ".4s" : "1s"),
      e.classList.remove("hidden"),
      e.offsetWidth,
      e.classList.add("on"),
      await s(o ? 400 : 1e3),
      (i.moodOverride = t.mood),
      t.place && i.direct({ type: "placePlayer", room: t.place.room, x: t.place.x }),
      t.npcs)
    )
      for (const e of t.npcs) i.direct(Object.assign({ type: "place" }, e));
    (await s(o ? 500 : 1200),
      (e.style.transitionDuration = o ? ".4s" : ".3s"),
      e.classList.remove("on"),
      await s(o ? 400 : 300),
      e.classList.add("hidden"),
      (i.moodOverride = null));
  };
  const c = (t) => t * t * (3 - 2 * t);
  i.animDoor = function (e, o, n) {
    const r = i.doorOpen[e] || 0,
      a = performance.now();
    return r === o
      ? Promise.resolve()
      : (o > r && t.audio.door && t.audio.door(),
        new Promise((s) => {
          const d = () => {
            const l = Math.min(1, (performance.now() - a) / n);
            ((i.doorOpen[e] = r + (o - r) * c(l)),
              l < 1 ? requestAnimationFrame(d) : (0 === o && t.audio.thunk && t.audio.thunk(), s()));
          };
          requestAnimationFrame(d);
        }));
  };
  const d = (t) => ({ "hucre.doorL": "hucre.L", "koridor.doorR": "koridor.R" })[t] || null,
    l = async (t, e) => {
      const o = document.getElementById("curtain");
      (o.classList.remove("hidden"),
        (o.style.transition = "opacity " + e + "ms ease"),
        o.offsetWidth,
        (o.style.opacity = t),
        await s(e),
        0 === t && o.classList.add("hidden"));
    },
    u = (e) => t.World.list[e][0].id;
  ((i.path = function (t, e) {
    const o = r().graph,
      n = { [t]: null },
      i = [t];
    for (; i.length;) {
      const t = i.shift();
      if (t === e) break;
      for (const e in o[t]) e in n || ((n[e] = t), i.push(e));
    }
    const a = [];
    for (let o = e; o && o !== t; o = n[o]) a.unshift(o);
    return a;
  }),
    (i.crossStrip = async function (e, o) {
      const n = r().graph;
      let s = u(e.strip);
      for (const r of i.path(s, u(o))) {
        const o = n[s][r],
          c = n[r][s],
          l = i.anchorPos(o),
          u = i.anchorPos(c),
          p = d(o),
          m = d(c);
        (e.visible &&
          e.strip === t.World.strip &&
          (p && i.animDoor(p, 1, 600),
          await e.goTo(l.x, l.y - 3, Math.sign(l.x - e.x) || -1),
          p && i.animDoor(p, 0, 600)),
          (e.strip = a(r).strip),
          (e.x = u.x),
          (e.y = u.y - 3),
          (e.visible = !0),
          e.resetView(),
          m &&
            e.strip === t.World.strip &&
            (await i.animDoor(m, 1, 600), setTimeout(() => i.animDoor(m, 0, 600), 1100)),
          (s = r));
      }
    }));
  const p = (t) => {
      const e = a("koridor").stairs;
      ((t.view = "front"),
        (t.face = 1),
        (t.clipY = e.lip),
        (t.sink = 58),
        (t.zoom = 0.84),
        (t.y = e.rim - 3),
        (t.x = a("koridor").x0 + e.entry[0]));
    },
    m = async (t, e) => {
      const o = a("koridor").stairs,
        n = a("koridor").x0 + o.entry[0];
      ((t.clipY = o.lip),
        e
          ? ((t.view = "back"),
            (t.face = 1),
            await t.script(2800, (e) => {
              const r = Math.min(1, e / 0.2),
                i = Math.max(0, (e - 0.2) / 0.8);
              ((t.anim = "walk"),
                (t.x = n),
                (t.y = o.entry[1] - (o.entry[1] - o.rim) * r - 3 * c(i)),
                (t.sink = i > 0 ? 58 * c(i) : 0),
                (t.zoom = 1 - 0.16 * c(i)));
            }),
            (t.anim = "idle"))
          : (p(t),
            await t.script(2600, (e) => {
              const n = Math.min(1, e / 0.7),
                r = Math.max(0, (e - 0.7) / 0.3);
              ((t.anim = "walk"),
                (t.sink = 58 * (1 - c(n))),
                (t.zoom = 0.84 + 0.16 * c(n)),
                (t.y = o.rim - 3 + 3 * c(n) + (o.entry[1] - o.rim + 3) * r));
            }),
            t.resetView(),
            (t.anim = "idle")));
    };
  function f(e, o, n) {
    if (n <= 0.001) return;
    const r = o.x1 - o.x0,
      a = o.x0 > 0 ? o.x0 : o.x1;
    (e.save(),
      (e.globalAlpha = n),
      e.beginPath(),
      e.rect(o.x0, 0, r, t.H),
      e.clip(),
      e.drawImage(i.fogBuf.c, 0, 0, t.W, t.H));
    const s = e.createLinearGradient(a, 0, o.x0 > 0 ? o.x1 : o.x0, 0);
    (s.addColorStop(0, "rgba(8,12,20,0.55)"),
      s.addColorStop(0.08, "rgba(8,12,20,0.78)"),
      s.addColorStop(0.4, "rgba(6,9,15,0.9)"),
      s.addColorStop(1, "rgba(4,6,10,0.97)"),
      (e.fillStyle = s),
      e.fillRect(o.x0, 0, r, t.H));
    const c = e.createLinearGradient(0, 0, 0, t.H);
    (c.addColorStop(0, "rgba(0,0,0,0)"),
      c.addColorStop(0.3, "rgba(3,5,9,0.35)"),
      c.addColorStop(0.62, "rgba(3,5,9,0.35)"),
      c.addColorStop(0.75, "rgba(0,0,0,0)"),
      (e.fillStyle = c),
      e.fillRect(o.x0, 0, r, t.H),
      e.restore());
  }
  ((i.stairWalk = m),
    (i.travel = async function (e) {
      const o = t.World,
        n = i.player,
        s = r().graph,
        c = u(o.strip),
        f = s[c][e],
        y = s[e][c],
        h = i.anchorPos(f),
        g = i.anchorPos(y),
        x = d(f),
        w = d(y),
        v = i.settings.reduced ? 0.5 : 1;
      if ("koridor.stairs" === f) {
        const t = a("koridor").stairs;
        (await n.walkTo(h.x, t.entry[1], Math.sign(h.x - n.x) || 1), await m(n, !0), await l(1, 380 * v));
      } else
        (await n.walkTo(h.x, "vardiya.doorL" === f ? 222 : 216, Math.sign(h.x - n.x) || 1),
          x && (await i.animDoor(x, 1, 700 * v)),
          "vardiya.doorL" === f ? await n.walkTo(h.x - 30, 222, -1) : await n.walkTo(h.x, h.y - 4, n.face),
          await l(1, 420 * v),
          x && (i.doorOpen[x] = 0));
      if ((n.resetView(), o.goRoom(e), (n.strip = o.strip), "koridor.stairs" === y))
        (p(n), await l(0, 380 * v), await m(n, !1), await n.walkTo(n.x - 14, 222, -1));
      else {
        ((n.x = g.x + ("vardiya.doorL" === y ? -24 : 0)),
          (n.y = g.y - 4),
          w && (i.doorOpen[w] = 1),
          await l(0, 420 * v));
        const t = g.x - a(e).x0 < 256 ? 1 : -1;
        (await n.walkTo(g.x + 28 * t, 224, t), w && (await i.animDoor(w, 0, 700 * v)));
      }
    }),
    (i.exitDoor = async function () {
      await i.player.walkTo(
        r().anchors["vardiya.entry"] ? i.anchorPos("vardiya.entry").x : 26,
        i.player.y,
        -1,
      );
      const t = document.getElementById("whiteout");
      (t.classList.remove("hidden"),
        (t.style.transition = "none"),
        (t.style.opacity = 0),
        t.offsetWidth,
        (t.style.transition = "opacity " + (i.settings.reduced ? ".6s" : "2s") + " ease-in"),
        (t.style.opacity = 1),
        await s(i.settings.reduced ? 600 : 2e3));
    }),
    (i.intro = async function () {
      const e = document.getElementById("curtain");
      ((e.style.transition = "none"),
        (e.style.opacity = 1),
        e.classList.remove("hidden"),
        t.audio.door && t.audio.door(),
        await s(500),
        (e.style.transition = "opacity 1.5s ease-out"),
        (e.style.opacity = 0),
        await s(1500),
        e.classList.add("hidden"));
    }),
    (i.boot = async function () {
      const s = document.getElementById("game");
      ((s.width = t.W * t.RES),
        (s.height = t.H * t.RES),
        (i.cv = s),
        (i.ctx = s.getContext("2d")),
        (i.ctx.imageSmoothingEnabled = !1),
        i.fit(),
        window.addEventListener("resize", i.fit),
        n.init(window.S9DATA));
      const c = document.getElementById("loading");
      (await new Promise((t) => setTimeout(t, 30)),
        await t.loadImages(),
        t.World.init((t) => {
          c.textContent = "Hazırlanıyor… " + t;
        }),
        (i.vignette = (function () {
          const e = t.canvas(t.W, t.H),
            o = e.ctx;
          for (let e = 0; e < t.H; e++)
            for (let n = 0; n < t.W; n++) {
              const r = (n - t.W / 2) / (t.W / 2),
                i = (e - t.H / 2) / (t.H / 2),
                a = Math.min(0.55, 0.9 * Math.max(0, Math.sqrt(r * r * 0.7 + i * i) - 0.75));
              a > 0.6 * t.bayer(n, e) &&
                ((o.fillStyle = "rgba(4,6,10," + (0.7 * a).toFixed(2) + ")"), o.fillRect(n, e, 1, 1));
            }
          return e;
        })()));
      const d = r().spawn,
        l = (t) => ({ x: a(t.room).x0 + t.x, y: t.y }),
        u = l(d.player);
      ((i.player = new t.Player(u.x, u.y)),
        (i.player.face = 1),
        Object.keys(d)
          .filter((t) => "player" !== t)
          .forEach((e) => {
            const o = l(d[e]),
              n = new t.NPC(e, o.x, o.y, d[e].floor, window.S9DATA.speakers[e]);
            ("selin" === e && ((n.face = -1), (n.restAnim = "hold")),
              d[e].hidden && (n.visible = !1),
              d[e].speed && (n.baseSpeed = d[e].speed),
              i.npcs.push(n));
          }),
        (t.Stage.presenter = i),
        o.on("*", (t) => {
          ("moveDir" !== t.type && "moveTo" !== t.type && "stop" !== t.type) || i.player.command(t);
        }),
        e.subscribe(i.onState),
        t.UI.init(i),
        t.Input.keyboard.attach(i),
        t.Input.pointer.attach(i),
        c.classList.add("hidden"),
        document.getElementById("title").classList.remove("hidden"),
        (i.running = !0),
        (i.started = !1),
        requestAnimationFrame(i.loop),
        (document.getElementById("btn-start").onclick = () => i.start()),
        i.dev && document.getElementById("dev").classList.remove("hidden"));
    }),
    (i.start = function () {
      ((i.settings.reduced = document.getElementById("opt-reduced").checked),
        (i.settings.tts = document.getElementById("opt-tts").checked),
        (i.settings.sound = document.getElementById("opt-sound").checked),
        t.audio.init(),
        (t.audio.on = i.settings.sound),
        (t.audio.tts = i.settings.tts),
        document.getElementById("title").classList.add("hidden"),
        (i.started = !0),
        n.start({ client: "web-2d" }));
    }),
    (i.onState = function (e, o) {
      t.UI.onState(e, o);
    }),
    (i.locked = () =>
      !i.started || i.sliceCard || e.s.ui.locked || !!e.s.ui.dialog || !!e.s.ui.choice || !!e.s.ui.panel),
    (i.loop = function (t) {
      const e = Math.min(0.05, (t - (i.last || t)) / 1e3);
      ((i.last = t), i.running && (i.update(e), i.render()), requestAnimationFrame(i.loop));
    }),
    (i.viewState = function () {
      return { clock: e.s.clock, reduced: i.settings.reduced };
    }),
    (i.update = function (a) {
      const s = t.World,
        c = i.player,
        d = e.s;
      ((s.t += a),
        (i.lastDt = a),
        c.update(a, i.locked()),
        (c.strip = s.strip),
        i.npcs.forEach((t) => t.update(a, c)),
        (i.vs = i.viewState()));
      const l = i.moodOverride
        ? Object.assign({}, d, { world: Object.assign({}, d.world, { mood: i.moodOverride }) })
        : d;
      if (
        (t.Mood.update(a, l, i.settings.reduced),
        s.updateDoors(a, c, i.vs),
        s.updateCamera(a, c.x),
        !i.started)
      )
        return;
      const u = s.roomAt(c.x),
        p = [u.id];
      for (const t in r().subzones) {
        const e = r().subzones[t];
        e.room === u.id && c.x > u.x0 + e.fromX && p.push(t);
      }
      const m = p.join("|");
      m !== i.lastZones && ((i.lastZones = m), o.dispatch({ type: "zones", zones: p }));
      for (const e in r().opportunities) {
        const n = i.objectPos(r().opportunities[e]);
        n &&
          n.floor === s.strip &&
          n.x > s.camX + 16 &&
          n.x < s.camX + t.W - 16 &&
          o.dispatch({ type: "opportunityVisible", id: e });
      }
      if (((i.focus = null), !i.locked())) {
        let t = 1e9;
        for (const e in r().objects) {
          if (!n.isAvailable(e)) continue;
          const o = i.objectPos(e);
          if (!o || o.floor !== s.strip || (o.npc && (!o.npc.visible || o.npc.talking))) continue;
          const r = Math.abs(o.x - c.x);
          r < o.range && r < t && ((t = r), (i.focus = Object.assign({ id: e }, o)));
        }
      }
      const f = t.audio;
      (f.setBed("hum", 0.55),
        f.setBed("wind", u.outside ? 0.22 : 0.06),
        f.setBed("radio", "vardiya" === u.id ? Math.max(0, 0.05 - Math.abs(c.x - (u.x0 + 276)) / 6e3) : 0),
        i.dev && s.t % 0.5 < a && i.renderDev());
    }),
    (i.render = function () {
      const e = i.ctx,
        o = t.World,
        n = i.vs || i.viewState();
      (e.setTransform(t.RES, 0, 0, t.RES, 0, 0),
        (e.imageSmoothingEnabled = !1),
        (e.fillStyle = "#05070b"),
        e.fillRect(0, 0, t.W, t.H),
        o.drawRoomsBack(e, n),
        o.drawLighting(e, n, "bg"));
      const r = Math.round(o.camX),
        a = o.roomAt(i.player.x, o.strip),
        s = i.reveal || (i.reveal = {});
      for (const e in o.rooms)
        s[e] = t.clamp(
          (null == s[e] ? (e === a.id ? 1 : 0) : s[e]) + (e === a.id ? 1 : -1) * (i.lastDt || 0.016) * 2.5,
          0,
          1,
        );
      const c = t.Depth.beyond(o, r, a),
        d = i.npcs
          .filter(
            (t) =>
              t.strip === o.strip &&
              t.visible &&
              ((t) => {
                const e = o.roomAt(t.x, t.strip);
                return !e || e === a || s[e.id] > 0.5;
              })(t),
          )
          .concat([i.player])
          .sort((t, e) => t.y - e.y);
      (c.length &&
        (function (e, o) {
          const n = t.RES;
          i.fogBuf || ((i.fogBuf = t.canvas(t.W * n, t.H * n)), (i.fogBuf.ctx.imageSmoothingEnabled = !1));
          const r = i.fogBuf.ctx;
          (r.setTransform(1, 0, 0, 1, 0, 0), r.clearRect(0, 0, t.W * n, t.H * n));
          for (const i of o) {
            const o = i.x1 - i.x0,
              a = i.x0 > 0 ? i.x0 - o : i.x1,
              s = Math.max(0, a),
              c = Math.min(t.W, a + o);
            if (c <= s) continue;
            const d = i.x0 > 0 ? i.x0 : i.x1;
            (r.save(),
              r.translate(2 * d * n, 0),
              r.scale(-1, 1),
              r.drawImage(e.canvas, s * n, 0, (c - s) * n, t.H * n, s * n, 0, (c - s) * n, t.H * n),
              r.restore());
          }
        })(e, c),
        t.Life.reflections(e, o, d, r));
      for (const t of c) f(e, t, 1 - s[t.room]);
      for (const i of t.Depth.walls(o)) {
        if (!t.Depth.geom(i, r).onScreen) continue;
        const a = t.Depth.facingRoom(i, o, r);
        o.drawFrontLit(e, n, (e) => t.Depth.drawWall(e, i, r, n, a), a);
      }
      const l = o.overY();
      if (
        (o.drawFrontLit(e, n, (t) => {
          let e = null == l;
          for (const n of d) (!e && n.y >= l && (o.drawRoomsOver(t), (e = !0)), n.draw(t, r));
          e || o.drawRoomsOver(t);
        }),
        o.lightRooms(n, (o, n, r, i, a) => {
          (t.Mood.grade(e, o, n, i, a), t.Mood.add(e, o, n, i, a));
        }),
        e.save(),
        c.length)
      ) {
        e.beginPath();
        let o = 0,
          n = t.W;
        for (const t of c) t.x0 <= 0 ? (o = Math.max(o, t.x1)) : (n = Math.min(n, t.x0));
        (e.rect(o, 0, n - o, t.H), e.clip());
      }
      (o.drawLighting(e, n, "glow"),
        e.restore(),
        t.Life.rims(e, o, d, r),
        i.focus &&
          (function (t, e, o, n) {
            const r = i.settings.reduced ? 0 : Math.round(Math.sin(3 * n));
            o += r;
            const a = (n, r) => {
              t.fillStyle = r;
              for (let r = -n; r <= n; r++) {
                const i = n - Math.abs(r);
                t.fillRect(e - i, o + r, 2 * i + 1, 1);
              }
            };
            (a(5, "rgba(11,15,22,0.42)"), a(4, "#ffd884"), (t.fillStyle = "#e3a64c"));
            for (let n = 1; n <= 4; n++) {
              const r = 4 - n;
              t.fillRect(e - r, o + n, 2 * r + 1, 1);
            }
            ((t.fillStyle = "#fff3cf"), t.fillRect(e - 1, o - 2, 1, 1), t.fillRect(e, o - 3, 1, 1));
          })(e, Math.round(i.focus.x - r), i.focus.my, o.t),
        (e.imageSmoothingEnabled = !0),
        e.drawImage(i.vignette.c, 0, 0),
        (e.imageSmoothingEnabled = !1));
    }),
    (i.screenToWorld = function (e, o) {
      const n = i.cv.getBoundingClientRect();
      return { x: t.World.camX + ((e - n.left) / n.width) * t.W, y: ((o - n.top) / n.height) * t.H };
    }),
    (i.objectAt = function (e, o) {
      let a = null,
        s = 1e9;
      for (const c in r().objects) {
        const d = i.objectPos(c);
        if (!d || d.floor !== t.World.strip || !n.isAvailable(c)) continue;
        const l = r().objects[c],
          u = d.npc
            ? d.npc.y - 62 * t.Depth.actorScale(t.World.roomAt(d.npc.x), d.npc.y)
            : d.my - (l.hit || 10),
          p = d.npc ? d.npc.y : l.hit ? d.my + l.hit : 200,
          m = Math.abs(d.x - e);
        m < (l.hit ? l.hit + 2 : 22) &&
          o > u &&
          o < p &&
          m < s &&
          ((s = m), (a = Object.assign({ id: c }, d)));
      }
      return a;
    }),
    (i.fit = function () {
      const e = document.getElementById("wrap"),
        o = Math.max(1, Math.min(window.innerWidth / t.W, window.innerHeight / t.H)),
        n = o >= 2 ? Math.floor(o) + (o - Math.floor(o) > 0.5 ? 0.5 : 0) : o;
      ((e.style.width = Math.round(t.W * n) + "px"),
        (e.style.height = Math.round(t.H * n) + "px"),
        document.documentElement.style.setProperty("--px", n));
    }),
    (i.toggleDev = function () {
      ((i.dev = !i.dev),
        document.getElementById("dev").classList.toggle("hidden", !i.dev),
        i.dev && i.renderDev());
    }),
    (i.renderDev = function () {
      const o = document.getElementById("dev-body");
      if (!o) return;
      const n = e.s,
        r = t.EventLog.events,
        i = t.Rules.evaluate(r);
      o.innerHTML =
        "<h4>Hikâye durumu</h4><pre>" +
        JSON.stringify(
          {
            sceneId: n.sceneId,
            clock: e.clockStr(),
            world: n.world,
            flags: n.flags,
            archive: n.archiveFound,
          },
          null,
          1,
        ) +
        "</pre><h4>Olay günlüğü (" +
        r.length +
        ')</h4><pre class="ev">' +
        r
          .slice(-14)
          .map((t) => t.seq + " " + t.sceneId + " " + t.kind + " " + t.eventId + " " + JSON.stringify(t.data))
          .join("\n") +
        "</pre><h4>Kanıtlar (Sahne 2 kuralları; güçler yer tutucu)</h4><pre>" +
        i
          .map(
            (t) =>
              t.trait + " " + t.dir + " " + t.strength + (t.flag ? " [" + t.flag + "]" : "") + " ← " + t.rule,
          )
          .join("\n") +
        "</pre>";
    }),
    (t.View = i),
    window.addEventListener("load", () => i.boot()));
})(window.S9);
