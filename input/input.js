/* KURTARMA: yayındaki 30cfac9 sürümünden geri açıldı (yerel adlar sıkıştırıcıdan kalma); okunur adlar b465681 sürümüne bakılarak geri verilecek */
!(function (e) {
  "use strict";
  const { Cmd: t, State: o } = e,
    i = {};
  ((i.keyboard = {
    keys: {},
    attach(i) {
      const c = {
          ArrowLeft: "left",
          KeyA: "left",
          ArrowRight: "right",
          KeyD: "right",
          ArrowUp: "up",
          KeyW: "up",
          ArrowDown: "down",
          KeyS: "down",
        },
        d = () => {
          const e = this.keys;
          t.dispatch({
            type: "moveDir",
            dx: (e.right ? 1 : 0) - (e.left ? 1 : 0),
            dy: (e.down ? 1 : 0) - (e.up ? 1 : 0),
          });
        },
        n = (n, r) => {
          const s = n.target && n.target.tagName;
          if (("TEXTAREA" === s || "INPUT" === s) && "Escape" !== n.code) return;
          const a = c[n.code];
          if (a)
            return (
              n.preventDefault(),
              o.s.ui.choice && r && ("up" === a || "down" === a)
                ? void e.UI.choiceKey(a)
                : void (this.keys[a] !== r && ((this.keys[a] = r), d()))
            );
          if (r) {
            if ("F9" === n.code) return (i.toggleDev(), void n.preventDefault());
            if (o.s.ui.choice)
              return (
                /^Digit[1-9]$/.test(n.code)
                  ? e.UI.choiceKey(+n.code.slice(5))
                  : ("Enter" !== n.code && "Space" !== n.code && "KeyE" !== n.code) || e.UI.choiceKey("ok"),
                void n.preventDefault()
              );
            if ("Escape" !== n.code)
              if ("KeyH" !== n.code || o.s.ui.panel) {
                if ("Space" === n.code || "KeyE" === n.code || "Enter" === n.code) {
                  if ((n.preventDefault(), o.s.ui.dialog)) return void e.UI.advance();
                  if (o.s.ui.panel) return;
                  i.focus && t.dispatch({ type: "interact", objectId: i.focus.id });
                }
              } else e.UI.toggleHistory();
            else e.UI.closeOverlay() || e.UI.closePanel();
          }
        };
      (window.addEventListener("keydown", (e) => n(e, !0)),
        window.addEventListener("keyup", (e) => n(e, !1)),
        window.addEventListener("blur", () => {
          ((this.keys = {}), d());
        }));
    },
  }),
    (i.pointer = {
      attach(i) {
        i.cv.addEventListener("pointerdown", (c) => {
          if (o.s.ui.dialog && !o.s.ui.choice) return void e.UI.advance();
          if (i.locked()) return;
          const d = i.screenToWorld(c.clientX, c.clientY),
            n = i.objectAt(d.x, d.y);
          if (n) {
            const e = Math.abs(n.x - i.player.x) < n.range,
              o = { type: "interact", objectId: n.id };
            e
              ? t.dispatch(o)
              : t.dispatch({ type: "moveTo", x: n.x + (i.player.x < n.x ? -8 : 8), y: i.player.y, then: o });
          } else d.y > 150 && t.dispatch({ type: "moveTo", x: d.x, y: e.World.clampWalk(d.x, d.y) });
        });
      },
    }),
    (e.Input = i));
})(window.S9);
