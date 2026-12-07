// Çekirdek çalışma ortamı: durum yöneticisi, komut veri yolu, sahne yönergeleri, koşul değerlendirici.
// DOM, canvas ya da çizim koduna bağlı değildir; Node'da da çalışır.
(function (root) {
  'use strict';
  const S9 = root.S9 = root.S9 || {};

  // ---------------------------------------------------------------- yardımcılar
  const Core = {
    timeScale: 1, // başsız testte 0: bekleme süreleri anında geçer
    kanca: null,  // kayıt/devam (core/kayit.js) bağlanınca dolu; boşken davranış değişmez
    kayma: 0,     // canlıya geçişte yenileme boşluğu: Core.now() son nabızdan devam eder
    an: null,     // kayıt sırasında bir makro görev boyunca donmuş saat (core/kayit.js)
    wait(ms) {
      const gercek = () => new Promise(r => setTimeout(r, Math.max(0, ms * this.timeScale)));
      return this.kanca ? this.kanca.wait(ms, gercek) : gercek();
    },
    clockToMin(s) { const [h, m] = s.split(':').map(Number); return h * 60 + m; },
    minToClock(m) { return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
    clone: (o) => JSON.parse(JSON.stringify(o)),
    now() { return Timers.manual ? Timers.t : this.an != null ? this.an : Date.now() - this.kayma; },
  };

  // ---------------------------------------------------------------- zamanlayıcılar
  // Gerçek zamanlı olaylar (geri sayım, telsiz aşamaları) buradan kurulur.
  // Başsız testte manual=true: zaman yalnızca advance(ms) ile ilerler, sonuç her koşuda aynıdır.
  const Timers = {
    manual: false, t: 0, list: {},
    add(id, ms, fn) {
      this.cancel(id);
      const at = Core.now() + ms;
      const T = this.list[id] = { id, at, fn, h: null };
      if (!this.manual) this._kur(T);
      return at;
    },
    _kur(T) { T.h = setTimeout(() => { if (this.list[T.id] === T) { delete this.list[T.id]; this._ates(T); } }, Math.max(0, (T.at - Core.now()) * Core.timeScale)); },
    _ates(T) { if (Core.kanca) Core.kanca.timer(T.id); T.fn(); },
    atesle(id) { const T = this.list[id]; if (!T) return false; delete this.list[id]; this._ates(T); return true; },   // yalnız yeniden oynatma
    canlandir() { for (const id in this.list) { const T = this.list[id]; if (!T.h) this._kur(T); } },             // oynatmadan canlıya: kalan süreyle
    cancel(id) { const T = this.list[id]; if (T) { if (T.h) clearTimeout(T.h); delete this.list[id]; } },
    shift(id, ms) { const T = this.list[id]; if (!T) return null; this.add(id, Math.max(0, T.at - Core.now() - ms), T.fn); return this.list[id] && this.list[id].at; },
    left(id) { const T = this.list[id]; return T ? Math.max(0, T.at - Core.now()) : 0; },
    has(id) { return !!this.list[id]; },
    clear() { for (const id in this.list) this.cancel(id); },
    async advance(ms) {   // yalnızca manual
      const end = this.t + ms;
      for (;;) {
        const due = Object.values(this.list).filter(T => T.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        this.t = Math.max(this.t, due.at); delete this.list[due.id]; this._ates(due);
        await new Promise(r => setTimeout(r, 0));
      }
      this.t = end;
      await new Promise(r => setTimeout(r, 0));
    },
  };

  // ---------------------------------------------------------------- durum yöneticisi
  // Tek doğruluk kaynağı. Görüntü katmanı yalnızca okur (subscribe/get); yazmaz.
  const State = {
    s: null,
    changes: [],
    subs: [],
    init(DATA) {
      this.s = {
        sceneId: null,
        clock: Core.clockToMin(DATA.scenes.S0.clock),
        flags: {},
        world: { floor: 'A', mood: 'GECE', consoleBusy: false, recorderPlayed: false, generator: 'kapali', valve: 'closed', pump: 'running',
          alarm: null, cell3: 'normal', jacket: false, cups: false },
        actors: {}, // { selin: { routine | goto | pose | engaged | floor | visible } } — görüntüye yönerge geçmişi
        notebook: [],
        archiveFound: [],
        ui: { dialog: null, choice: null, panel: null, toast: null, locked: false, ended: false, objective: null, caption: null, hint: null, timeskip: null },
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
      if (Core.kanca && Core.kanca.cmd(cmd) === false) return;   // yeniden oynatma sürerken canlı girdi düşer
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
      const cagir = () => (p && p.direct ? p.direct(d) : undefined);
      return Core.kanca ? Core.kanca.direct(d, cagir) : Promise.resolve(cagir());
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
    if (c.sceneIn) return c.sceneIn.includes(State.s.sceneId);
    return true;
  }

  S9.Core = Core;
  S9.Timers = Timers;
  S9.State = State;
  S9.Cmd = Cmd;
  S9.Stage = Stage;
  S9.cond = cond;
})(typeof window !== 'undefined' ? window : globalThis);

