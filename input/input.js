// Girdi bağdaştırıcıları: cihaz olaylarını komutlara çevirir. Mantık hangi cihazdan geldiğini bilmez.
//   klavye  → moveDir · interact(odaktaki nesne) · advance · choose · panel close
//   işaretçi → moveTo (tıklayıp yürüme) · moveTo + then:interact (nesneye tıklama) · advance · choose
// İzometrik sürümde işaretçi bağdaştırıcısı zemin ışın testiyle değişir; komutlar aynı kalır.
(function (S9) {
  'use strict';
  const { Cmd, State } = S9;
  const Input = {};

  Input.keyboard = {
    keys: {},
    attach(view) {
      const map = {
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
        ArrowUp: 'up',
        KeyW: 'up',
        ArrowDown: 'down',
        KeyS: 'down',
      };
      const sendDir = () => {
        const k = this.keys;
        Cmd.dispatch({
          type: 'moveDir',
          dx: (k.right ? 1 : 0) - (k.left ? 1 : 0),
          dy: (k.down ? 1 : 0) - (k.up ? 1 : 0),
        });
      };
      const on = (e, down) => {
        // Esc menu (view/2d/menu.js) and the opening cinematic take the keyboard while they are open
        if (S9.Sinematik && S9.Sinematik.aktif()) return;
        if (S9.Menu && S9.Menu.acik()) {
          if (down && e.code === 'Escape') S9.Menu.kapat();
          if (this.keys) for (const k in this.keys) if (this.keys[k]) { this.keys[k] = false; sendDir(); }
          return;
        }
        const tag = e.target && e.target.tagName;
        if ((tag === 'TEXTAREA' || tag === 'INPUT') && e.code !== 'Escape') return;
        const k = map[e.code];
        if (k) {
          e.preventDefault();
          if (State.s.ui.choice && down && (k === 'up' || k === 'down')) {
            S9.UI.choiceKey(k);
            return;
          }
          if (this.keys[k] !== down) {
            this.keys[k] = down;
            sendDir();
          }
          return;
        }
        if (!down) return;
        if (e.code === 'F9') return;   // geliştirici paneli kendi dinleyicisinde (view/2d/gelistirici.js)
        if (State.s.ui.choice) {
          if (/^Digit[1-9]$/.test(e.code)) S9.UI.choiceKey(+e.code.slice(5));
          else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') S9.UI.choiceKey('ok');
          e.preventDefault();
          return;
        }
        if (e.code === 'Escape') {
          if (S9.UI.closeOverlay()) return;
          if (State.s.ui.panel) S9.UI.closePanel();
          else if (S9.Menu) S9.Menu.ac();
          return;
        }
        if (e.code === 'KeyH' && !State.s.ui.panel) {
          S9.UI.toggleHistory();
          return;
        }
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') {
          e.preventDefault();
          if (State.s.ui.dialog) {
            S9.UI.advance(); // telsiz repliği panel açıkken de ilerler
            return;
          }
          if (State.s.ui.panel) return;
          if (view.focus) Cmd.dispatch({ type: 'interact', objectId: view.focus.id });
        }
      };
      window.addEventListener('keydown', (e) => on(e, true));
      window.addEventListener('keyup', (e) => on(e, false));
      window.addEventListener('blur', () => {
        this.keys = {};
        sendDir();
      });
    },
  };

  Input.pointer = {
    attach(view) {
      view.cv.addEventListener('pointerdown', (e) => {
        if (State.s.ui.dialog && !State.s.ui.choice) {
          S9.UI.advance();
          return;
        }
        if (view.locked()) return;
        const w = view.screenToWorld(e.clientX, e.clientY);
        const obj = view.objectAt(w.x, w.y);
        if (obj) {
          const near = Math.abs(obj.x - view.player.x) < obj.range;
          const act = { type: 'interact', objectId: obj.id };
          if (near) Cmd.dispatch(act);
          else Cmd.dispatch({ type: 'moveTo', x: obj.x + (view.player.x < obj.x ? -8 : 8), y: view.player.y, then: act });
        } else if (w.y > 150) {
          // yürünebilir zemin odaya göre değişir (merdiven, yemek odası): sınırı dünya verir
          Cmd.dispatch({ type: 'moveTo', x: w.x, y: S9.World.clampWalk(w.x, w.y) });
        }
      });
    },
  };

  S9.Input = Input;
})(window.S9);
