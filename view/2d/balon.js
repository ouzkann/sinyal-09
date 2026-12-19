// Speech bubbles for NPC-to-NPC talk (2026-12-19 dialogue revision). View only: reads State and data, never writes
// state, never logs. Two sources:
//   1. State.ui.bubble, set by the director (D.bubbles) for scripted beats it waits for (generator argument, tea room).
//   2. Free ambient sets in data `ambient`, played here once each when the player is in the room, the condition
//      holds, every speaker is visible there and nobody is in a dialogue, panel or scripted beat. A set stops for good
//      when the player talks to someone, opens a device or leaves the room (nobody is made to wait or listen).
// One bubble at a time, over the speaker's head, never over the player.
(function (S9) {
  'use strict';
  const { State } = S9;
  const DATA = () => window.S9DATA;
  const B = (S9.Balon = { el: null, oynanan: {}, cal: null });

  const okumaMs = (t) => Math.min(6000, 1500 + 55 * String(t).length);   // same reading time as D.bubbleMs
  const ARA = 450;   // pause between two bubbles

  function eleman() {
    if (B.el) return B.el;
    B.el = document.createElement('div');
    B.el.id = 'balon';
    B.el.setAttribute('role', 'status');
    B.el.setAttribute('aria-live', 'polite');
    document.getElementById('wrap').appendChild(B.el);
    return B.el;
  }

  const npc = (V, who) => V.npcs.find((n) => n.id === who);
  const mesgul = (s) => !!(s.ui.dialog || s.ui.choice || s.ui.panel || s.ui.bubble || s.ui.locked || s.ui.ended);

  // a free set may play: right room, condition, all speakers visible in this room and not talking to the player
  function uygun(V, set) {
    const W = S9.World, pl = V.player;
    if (W.roomAt(pl.x).id !== set.zone) return false;
    if (!S9.cond(set.when)) return false;
    const kimler = [...new Set(set.lines.map((id) => DATA().lines[id].who))];
    return kimler.every((who) => {
      const n = npc(V, who);
      return n && n.visible && n.strip === pl.strip && !n.talking && W.roomAt(n.x).id === set.zone;
    });
  }

  function birak() {
    if (B.cal && B.cal.konusan) B.cal.konusan.speaking = false;
    B.cal = null;
  }

  B.update = function (dt, V) {
    const s = State.s, D = DATA();
    if (!V.started || !D.ambient) return;
    if (B.cal) {
      const set = D.ambient[B.cal.id];
      if (mesgul(s) || !uygun(V, set)) { birak(); return; }   // interrupted: closes for good
      B.cal.t += dt * 1000;
      if (B.cal.t >= B.cal.bitis) {
        B.cal.i++;
        if (B.cal.konusan) B.cal.konusan.speaking = false;
        if (B.cal.i >= set.lines.length) { birak(); return; }
        B.basla(V, set);
      }
      return;
    }
    if (mesgul(s)) return;
    for (const id in D.ambient) {
      if (B.oynanan[id]) continue;
      if (!uygun(V, D.ambient[id])) continue;
      B.oynanan[id] = true;
      B.cal = { id, i: 0, t: 0, bitis: 0, konusan: null };
      B.basla(V, D.ambient[id]);
      return;
    }
  };

  B.basla = function (V, set) {
    const L = DATA().lines[set.lines[B.cal.i]];
    const metin = Array.isArray(L.text) ? L.text.join(' ') : L.text;
    B.cal.who = L.who; B.cal.text = metin; B.cal.t = 0;
    B.cal.bitis = okumaMs(metin) + ARA;
    B.cal.gorunur = okumaMs(metin);
    B.cal.konusan = null;   // 'speaking' would turn the NPC toward the player and walk them over: not for NPC-to-NPC talk
  };

  // drawn every frame after the world (HTML over the canvas, same font as the UI)
  B.ciz = function (V, camX) {
    const s = State.s;
    let who = null, text = null;
    if (s.ui.bubble) { who = s.ui.bubble.who; text = s.ui.bubble.text; }
    else if (B.cal && B.cal.t < B.cal.gorunur) { who = B.cal.who; text = B.cal.text; }
    const e = eleman();
    const n = who && npc(V, who);
    if (!n || !n.visible || n.strip !== V.player.strip || n.view === 'back' || n.sink) { e.style.display = 'none'; return; }
    const x = n.x - camX;
    if (x < -20 || x > S9.W + 20) { e.style.display = 'none'; return; }
    const R = S9.World.roomAt(n.x);
    const bas = n.y - 62 * S9.Depth.actorScale(R, n.y);
    if (e.textContent !== text) e.textContent = text;
    e.dataset.who = who;
    e.style.display = 'block';
    const sol = Math.max(14, Math.min(86, (x / S9.W) * 100));
    e.style.left = sol + '%';
    e.style.top = Math.max(12, (bas / S9.H) * 100) + '%';
    e.style.setProperty('--kuyruk', (50 + ((x / S9.W) * 100 - sol) * 4) + '%');   // the tail still points at the speaker near the edges
  };
})(window.S9);
