// Çekirdek çalışma ortamı: durum yöneticisi, komut veri yolu, sahne yönergeleri, koşul değerlendirici.
// DOM, canvas ya da çizim koduna bağlı değildir; Node'da da çalışır.
(function (root) {
  'use strict';
  const S9 = root.S9 = root.S9 || {};

  // ---------------------------------------------------------------- yardımcılar
  const Core = {
    timeScale: 1, // başsız testte 0: bekleme süreleri anında geçer
    wait(ms) { return new Promise(r => setTimeout(r, Math.max(0, ms * this.timeScale))); },
    clockToMin(s) { const [h, m] = s.split(':').map(Number); return h * 60 + m; },
    minToClock(m) { return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    clone: (o) => JSON.parse(JSON.stringify(o)),
  };

  // ---------------------------------------------------------------- durum yöneticisi
  // Tek doğruluk kaynağı. Görüntü katmanı yalnızca okur (subscribe/get); yazmaz.
  const State = {
    s: null,
    changes: [],
    subs: [],
    init(DATA) {
      this.s = {
        sceneId: 'S1',
        clock: Core.clockToMin(DATA.settings.startClock),
        flags: {
          briefingDone: false, scene2Done: false, reportSent: false, calibErrorResolved: false,
          informedAM6: false, jointFixPending: false, jointFixDone: false, tourDone: false, selinBusy: false,
        },
        world: { floor: 'A', cellRunning: false, consoleBusy: false, silentTrace: 0, recorderPlayed: false },
        actors: {}, // { selin: { routine | goto | pose | engaged | floor | visible } } — görüntüye yönerge geçmişi
        notebook: [],
        archiveFound: [],
        ui: { dialog: null, choice: null, panel: null, toast: null, locked: false, ended: false },
        history: [], // okunan tüm replikler (sağ panel sunumu için)
      };
      this.changes = [];
    },
    get(path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), this.s); },
    set(path, val) {
      const parts = path.split('.'), last = parts.pop();
      const o = parts.reduce((x, k) => x[k], this.s);
      const prev = o[last];
      o[last] = val;
      if (prev !== val || typeof val === 'object') {
        this.changes.push({ t: Date.now(), path, to: (val && typeof val === 'object') ? '[obj]' : val });
        this.emit(path);
      }
    },
    patch(path, obj) { this.set(path, Object.assign({}, this.get(path) || {}, obj)); },
    addMinutes(m) { this.set('clock', this.s.clock + m); },
    subscribe(fn) { this.subs.push(fn); return () => { this.subs = this.subs.filter(f => f !== fn); }; },
    emit(path) { for (const f of this.subs) { try { f(path, this.s); } catch (e) { console.error(e); } } },
    clockStr() { return Core.minToClock(this.s.clock); },
  };

  // ---------------------------------------------------------------- komut veri yolu
  // Girdi kaynağı ne olursa olsun (klavye, tıklayıp yürüme, gamepad, test betiği) aynı komutlar.
  //   advance · choose{qid,optionId} · interact{objectId} · zones{zones[]} · panel{action,...}
  //   moveTo{x,y,then?} · moveDir{dx,dy} · stop   ← hareket komutlarını görüntü katmanındaki karakter denetleyicisi işler
  // Panel (cihaz ekranı) komutları mantık meşgulken gelirse sıraya alınır, kaybolmaz.
  // 'advance' ve 'choose' sıraya alınmaz: hızlı tıklamayla replik ya da seçim atlanamaz.
  const Cmd = {
    listeners: [],
    waiters: [],
    pending: [],
    on(type, fn) { this.listeners.push({ type, fn }); },
    dispatch(cmd) {
      let taken = false;
      for (const w of this.waiters.slice()) if (w.pred(cmd)) { this.waiters = this.waiters.filter(x => x !== w); w.resolve(cmd); taken = true; break; }
      if (!taken && cmd.type === 'panel') this.pending.push(cmd);
      for (const l of this.listeners) if (l.type === cmd.type || l.type === '*') l.fn(cmd);
    },
    waitFor(pred) {
      const i = this.pending.findIndex(pred);
      if (i >= 0) return Promise.resolve(this.pending.splice(i, 1)[0]);
      return new Promise(resolve => this.waiters.push({ pred, resolve }));
    },
    clearPending() { this.pending = []; },
  };

  // ---------------------------------------------------------------- sahne yönergeleri
  // Mantık "Selin oyuncunun yanına gelsin" der; nasıl yürüyeceğine görüntü katmanı karar verir.
  // Görüntü yoksa yönerge hemen tamamlanmış sayılır; mantık takılmaz.
  const Stage = {
    presenter: null,
    direct(d) {
      if (d.actor) {
        const a = Object.assign({}, State.s.actors[d.actor] || {});
        if (d.type === 'routine') { a.routine = d.name; a.goto = null; }
        if (d.type === 'goto') a.goto = d.target;
        if (d.type === 'place') { a.place = d.target; a.floor = d.floor || a.floor; a.visible = true; }
        if (d.type === 'engage') a.engaged = true;
        if (d.type === 'release') { a.engaged = false; a.pose = null; }
        if (d.type === 'pose') a.pose = d.pose;
        if (d.type === 'hide') a.visible = false;
        State.s.actors[d.actor] = a;
        State.emit('actors.' + d.actor);
      }
      const p = this.presenter;
      return p && p.direct ? Promise.resolve(p.direct(d)) : Promise.resolve();
    },
  };

  // ---------------------------------------------------------------- koşullar
  function cond(c) {
    if (!c) return true;
    if (c.flag) return !!State.s.flags[c.flag];
    if (c.not) return !cond(c.not);
    if (c.all) return c.all.every(cond);
    if (c.any) return c.any.some(cond);
    if (c.scene) return State.s.sceneId === c.scene;
    return true;
  }

  S9.Core = Core;
  S9.State = State;
  S9.Cmd = Cmd;
  S9.Stage = Stage;
  S9.cond = cond;
})(typeof window !== 'undefined' ? window : globalThis);

