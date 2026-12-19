// Oyun mantığı (yeni kurgu, tek gece): sahne akışı, diyalog, seçimler, cihaz ekranları, zaman atlamaları.
// Veriyi S9DATA'dan okur; durumu S9.State'e yazar; günlüğe S9.EventLog ile yazar;
// girdiyi yalnızca S9.Cmd komutlarından alır; görüntüye yalnızca S9.Stage yönergeleriyle seslenir.
// Günlükten hiçbir zaman okuma yapmaz: hikâye dalları ölçüm fırsatlarını ortadan kaldıramaz.
//
// İki akış türü var:
//   run(…)      ana betik: biri bitmeden diğeri başlamaz (D.busy). Varsayılan olarak hareketi kilitler.
//   overlay(…)  üst katman: telsiz konuşmaları gibi, ana betik (ör. alarm konsolu) sürerken de araya girer.
//               Üst katmanlar kendi aralarında sıralıdır.
(function (root) {
  'use strict';
  const S9 = root.S9;
  const { Core, State, Cmd, Stage, Timers, EventLog: Log, cond } = S9;
  let DATA = null;

  const D = { busy: false, zones: [], shownOpp: {}, queue: [], ov: Promise.resolve(), ovBusy: false };
  const F = () => State.s.flags;
  const setFlag = (k, v) => State.set('flags.' + k, v);
  const ui = (k, v) => State.set('ui.' + k, v);
  const world = (k, v) => State.set('world.' + k, v);
  const clockMin = (s) => {
    const m = Core.clockToMin(s);
    return m < 12 * 60 ? m + 24 * 60 : m;
  }; // gece yarısından sonrası ertesi gün

  // ================================================================ kurulum
  D.init = function (data) {
    DATA = data;
    State.init(DATA);
    for (const t of DATA.triggers) t.done = false;
    D.busy = false;
    D.zones = [];
    D.shownOpp = {};
    D.queue = [];
    D.ov = Promise.resolve();
    D.ovBusy = false;
    D.calib = null;
    D.gen = null;
    D.tour = null;
    D.labels = null;
    D.alarm = null;
    D.form = null;
    Log.context = () => ({ sceneId: State.s.sceneId, clock: State.clockStr() });
    if (!D._wired) {
      D._wired = true;
      Cmd.on('interact', (c) => D.interact(c.objectId));
      Cmd.on('zones', (c) => {
        D.zones = c.zones || [];
        D.checkTriggers();
      });
      Cmd.on('opportunityVisible', (c) => D.opportunityVisible(c.id));
    }
  };

  D.start = function (meta) {
    Log.start(Object.assign({ build: DATA.version, form: DATA.form }, meta || {}));
    Log.record('BOOT', 'session_start', { dataVersion: DATA.version, form: DATA.form }); // erişilebilirlik ayarları kaydedilmez
    D.setScene('P1');
    State.set('clock', clockMin(DATA.scenes.P1.clock));
    world('mood', DATA.scenes.P1.mood);
    const r = DATA.routines.start;
    for (const a in r) Stage.direct({ type: 'routine', actor: a, name: r[a] });
    return run('s0Intro', S.s0Intro);
  };

  D.setScene = function (id) {
    if (State.s.sceneId === id) return;
    if (State.s.sceneId) Log.record(State.s.sceneId, 'scene_end', {});
    State.set('sceneId', id);
    Log.record(id, 'scene_start', { name: DATA.scenes[id].name });
  };

  // Zaman atlaması: %70 karartma, ortada saat, ışık durumu değişir (görüntü katmanı ≈2,5 sn). Siyah yükleme yok.
  // stage: karartma sırasında görüntüye ek yönerge (place: oyuncuyu bir odaya taşı, npcs: karakterleri yerleştir)
  D.timeskip = async function (sceneId, clock, stage, moodKey) {
    const c = clock || DATA.scenes[sceneId].clock;
    const mood = moodKey ? DATA.moods[moodKey] : sceneId ? DATA.scenes[sceneId].mood : State.s.world.mood;
    ui('timeskip', { clock: c.replace(':', '.'), at: Core.now() });
    Log.record('TIMESKIP', 'timeskip', { to: c, scene: sceneId || State.s.sceneId });
    await Stage.direct(Object.assign({ type: 'timeskip', clock: c, mood }, stage || {}));
    if (sceneId) D.setScene(sceneId);
    State.set('clock', Math.max(State.s.clock, clockMin(c)));
    world('mood', mood);
    ui('timeskip', null);
  };

  D.objective = function (key, vars) {
    let t = key ? DATA.ui.objective[key] || key : null;
    if (t && vars) for (const k in vars) t = t.replace('{' + k + '}', vars[k]);
    ui('objective', t);
  };
  D.caption = function (key) {
    ui('caption', { text: DATA.ui.captions[key], at: Core.now() });
  };
  D.toast = function (text) {
    ui('toast', { text, at: Core.now() });
  };

  // ================================================================ sorgular (görüntü katmanı da kullanır)
  const DIYALOG_ILK = { lines: 1, locked: 1, selin: 1, burak: 1, elif: 1, smalltalk: 1, note: 1, wait: 1, radio: 1, gauge: 1, label: 1 };
  D.isAvailable = function (objectId) {
    const o = DATA.objects[objectId];
    if (o && D.bubbleCut && D.bubbleCut.includes(objectId)) return true;   // E on a speaker ends their bubble talk
    if (!o || !cond(o.when)) return false;
    // Üst katman (telsiz, Elif) sürerken ilk işi diyalog olan etkileşimler kapalı: ikinci bir diyalog akışı açılmaz.
    // Panel açanlar (konsol, tablet) ve yürüyüşler açık kalır; panel ayrı komut kuyruğunu bekler, diyalogla çakışmaz.
    if (D.ovBusy && DIYALOG_ILK[o.action]) return false;
    return !D.busy || (o.live && !State.s.ui.panel);
  };
  D.canPass = function (from, to) {
    const p = DATA.passages.find((x) => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    return !p || cond(p.when);
  };
  D.line = (id) => Object.assign({ id, speaker: DATA.speakers[DATA.lines[id].who] }, DATA.lines[id]);

  // ================================================================ akış denetimi
  async function run(name, fn, opts) {
    if (D.busy) return false;
    D.busy = true;
    const lock = !(opts && opts.free);
    if (lock) ui('locked', true);
    try {
      await fn();
    } catch (e) {
      console.error('[betik]', name, e);
      Log.record(name, 'script_error', { message: String(e && e.message) });
    } finally {
      D.busy = false;
      if (lock) ui('locked', false);
      D.musaitYokla();
    }
    D.pump();
    return true;
  }
  D.run = run;

  // Canlı nesne (ör. alarm sırasında valf kolu) ana betik sürerken de kullanılabilir.
  async function runLive(name, fn) {
    if (D.liveBusy) return;
    D.liveBusy = true;
    try {
      await fn();
    } catch (e) {
      console.error('[canlı]', name, e);
      Log.record(name, 'script_error', { message: String(e && e.message) });
    } finally {
      D.liveBusy = false;
    }
  }

  // Üst katman, ana akışın açık bir diyalog/seçimi varken başlamaz: iki akış aynı diyalog yuvasını paylaşır,
  // biri `ui('dialog', null)` yazınca ötekinin ilerleme beklediği satır ekrandan kalkar ve zincir sonsuza dek takılırdı
  // (2026-12-11 ALARM kilidi). Ana akış panel açıkken (alarm konsolu) ya da boştayken üst katman girebilir.
  const diyalogAcik = () => !!(State.s.ui.dialog || State.s.ui.choice);
  const anaAkisMusait = () => !diyalogAcik() && (!D.busy || !!State.s.ui.panel);
  // Ana akış müsait olunca çözülen bekleme (her 100 ms'de zamanlayıcı kuran döngü yok: kayıt/yeniden oynatmada zamanlayıcı adımı üretmez).
  // Durum değişince (diyalog/seçim/panel) ve ana betik bitince (run) denetlenir.
  const musaitBekleyen = [];
  D.musaitYokla = function () {
    if (!musaitBekleyen.length || !anaAkisMusait()) return;
    for (const r of musaitBekleyen.splice(0)) r();
  };
  if (!D._musaitAbone) { D._musaitAbone = true; State.subscribe(() => D.musaitYokla()); }
  const musaitBekle = () => (anaAkisMusait() ? Promise.resolve() : new Promise((r) => musaitBekleyen.push(r)));
  D.overlay = function (name, fn) {
    D.ov = D.ov.then(async () => {
      await musaitBekle();
      D.ovBusy = true;
      try {
        await fn();
      } catch (e) {
        console.error('[üst]', name, e);
        Log.record(name, 'script_error', { message: String(e && e.message) });
      } finally {
        D.ovBusy = false;
      }
    });
    return D.ov;
  };

  // Ana betik meşgulken gelen işler (ör. süre dolunca sonuç sahnesi) sıraya girer.
  D.enqueue = function (name, fn) {
    D.queue.push({ name, fn });
    D.pump();
  };
  D.pump = function () {
    if (D.busy) return;
    const q = D.queue.shift();
    if (q) {
      run(q.name, q.fn);
      return;
    }
    D.checkTriggers();
  };

  D.checkTriggers = function () {
    for (const t of DATA.triggers) {
      if (t.done) continue;
      if (D.busy && !t.overlay) continue;
      if (!D.zones.includes(t.zone)) continue;
      if (!cond(t.when)) continue;
      t.done = true;
      if (t.overlay) D.overlay(t.run, () => S[t.run]());
      else {
        run(t.run, () => S[t.run]());
        return;
      }
    }
  };

  D.interact = function (objectId) {
    if (!D.isAvailable(objectId)) return;
    const o = DATA.objects[objectId];
    const go = async () => {
      Log.record(objectId, 'interact', {});
      const fn = A[o.action];
      if (fn) await fn(o, objectId);
    };
    if (D.busy && o.live) {
      runLive('interact:' + objectId, go);
      return;
    }
    Cmd.clearPending();
    run('interact:' + objectId, go, { free: !!o.free });
  };

  // İsteğe bağlı fırsat ilk kez görünür olduğunda (görüntü katmanı bildirir): eşit görünürlük kaydı.
  D.opportunityVisible = function (id) {
    if (D.shownOpp[id]) return;
    D.shownOpp[id] = true;
    Log.record(id, 'opportunity_shown', {});
  };

  // ================================================================ diyalog
  // text may be a list of beats (data): the view pages through them, one 'advance' at the end, one log entry.
  const metin = (t) => (Array.isArray(t) ? t.join(' ') : t);
  D.text = metin;
  D.say = async function (lineId) {
    const L = D.line(lineId);
    const entry = {
      lineId,
      who: L.who,
      speaker: L.speaker,
      text: metin(L.text),
      beats: Array.isArray(L.text) ? L.text.slice() : undefined,
      sceneId: State.s.sceneId,
      radio: !!L.radio,
      inner: !!L.inner,
    };
    State.s.history.push(entry);
    State.emit('history');
    ui('dialog', entry);
    Log.record(lineId, 'line_seen', { who: L.who });
    if (L.who !== 'player' && !L.radio) Stage.direct({ type: 'speaking', actor: L.who, on: true });
    await Cmd.waitFor((c) => c.type === 'advance');
    if (L.who !== 'player' && !L.radio) Stage.direct({ type: 'speaking', actor: L.who, on: false });
  };
  D.sayAll = async function (ids) {
    for (const id of ids) await D.say(id);
    ui('dialog', null);
  };

  // NPC-to-NPC talk as speech bubbles over the speaker's head (2026-12-19 revision). No dialogue box, the player
  // keeps moving. Each beat stays up for a reading time, then the next one opens (never several at once).
  // opts.log: write line_seen (only for lines that carry task information, e.g. the generator conflict).
  // opts.cut: actor ids; pressing E on one of them ends the talk early (the director then starts the real dialogue).
  // Ambient lines (amb: true) are never logged.
  D.bubbleMs = (t) => Math.min(6000, 1500 + 55 * String(t).length);
  D.bubbles = async function (ids, opts) {
    opts = opts || {};
    const cut = opts.cut || [];
    let kesildi = false;
    if (State.s.ui.dialog) ui('dialog', null);   // a line said with D.say stays up until the next one: close it, bubbles are not a dialogue
    D.bubbleCut = cut.length ? cut : null;   // makes the speakers selectable with E (D.isAvailable)
    for (const id of ids) {
      const L = D.line(id);
      const beats = Array.isArray(L.text) ? L.text : [L.text];
      if (opts.log && !L.amb) Log.record(id, 'line_seen', { who: L.who, via: 'bubble' });
      // no 'speaking' cue: in the view that turns the speaker toward the player and walks them over
      for (let i = 0; i < beats.length && !kesildi; i++) {
        ui('bubble', { lineId: id, who: L.who, text: beats[i], n: i });
        const ms = D.bubbleMs(beats[i]);
        const key = 'bubble:' + id + ':' + i;
        kesildi = await new Promise((resolve) => {
          const w = {
            pred: (c) => c.type === 'interact' && cut.includes(c.objectId),
            resolve: () => { Timers.cancel(key); resolve(true); },
          };
          if (cut.length) Cmd.waiters.push(w);
          Timers.add(key, ms, () => {
            Cmd.waiters = Cmd.waiters.filter((x) => x !== w);
            resolve(false);
          });
        });
      }
      if (kesildi) break;
    }
    ui('bubble', null);
    D.bubbleCut = null;
    return !kesildi;
  };

  // Seçim: sabit sıra, kimlikle kayıt. timeoutMs verilirse süre dolunca null döner (sessizlik de kayıttır).
  // texts: dinamik seçenek metni ({summary} gibi yer tutucular için).
  D.choose = async function (qid, opts) {
    opts = opts || {};
    const Q = DATA.choices[qid];
    const textOf = (id) => {
      let t = Q.options[id];
      if (opts.vars) for (const k in opts.vars) t = t.replace('{' + k + '}', opts.vars[k]);
      return t;
    };
    const options = Q.order.map((id) => ({ id, text: textOf(id) }));
    ui('choice', { qid, options, prompt: opts.prompt || null });
    const t0 = Core.now();
    Log.record(qid, 'choice_presented', { order: Q.order.slice(), texts: opts.vars ? options : undefined });
    const pred = (c) => c.type === 'choose' && c.qid === qid && Q.options[c.optionId] != null;
    const timeoutMs = opts.timeoutMs != null ? opts.timeoutMs : Q.timeoutMs;
    let c;
    if (timeoutMs) {
      c = await new Promise((resolve) => {
        const w = {
          pred,
          resolve: (x) => {
            Timers.cancel('choice:' + qid);
            resolve(x);
          },
        };
        Cmd.waiters.push(w);
        Timers.add('choice:' + qid, timeoutMs, () => {
          Cmd.waiters = Cmd.waiters.filter((x) => x !== w);
          resolve(null);
        });
      });
    } else c = await Cmd.waitFor(pred);
    ui('choice', null);
    if (!c) {
      Log.record(qid, 'choice_timeout', { afterMs: timeoutMs });
      return null;
    }
    const extra = opts.log || {};
    Log.record(
      qid,
      'choice_made',
      Object.assign(
        {
          choice: c.optionId,
          position: Q.order.indexOf(c.optionId) + 1,
          latencyMs: Core.now() - t0,
          via: c.via || null,
          text: opts.vars ? textOf(c.optionId) : undefined,
        },
        extra,
      ),
    );
    const entry = {
      lineId: qid + ':' + c.optionId,
      who: 'player',
      speaker: DATA.speakers.player,
      text: textOf(c.optionId),
      sceneId: State.s.sceneId,
      choice: true,
    };
    State.s.history.push(entry);
    State.emit('history');
    ui('dialog', entry);
    await Cmd.waitFor((c) => c.type === 'advance');
    ui('dialog', null);
    return c.optionId;
  };

  // Panel komutu bekle. Paneli dışarıdan kapatmak için D.closePanel() sentetik 'close' gönderir.
  const panelCmd = () => Cmd.waitFor((c) => c.type === 'panel');
  D.closePanel = function () {
    if (State.s.ui.panel) Cmd.dispatch({ type: 'panel', action: 'close', synthetic: true });
  };

  D.notebookAdd = function (id) {
    const N = DATA.notebook[id];
    State.s.notebook.push({ id, title: N.title, text: N.text });
    State.emit('notebook');
    Log.record(id, 'notebook_added', {});
    D.toast(DATA.ui.toast.notebookAdded);
  };

  // ================================================================ nesne eylemleri
  const A = (D.actions = {});
  const S = (D.scripts = {});

  A.lines = async (o) => {
    await D.sayAll(o.lines);
  };

  A.archive = async function (o) {
    const R = DATA.archive[o.archive];
    Log.record(o.opportunity, 'opened', {});
    ui('panel', { type: 'archive', archiveId: o.archive, medium: R.medium, title: R.title, opened: false });
    for (;;) {
      const c = await panelCmd();
      if (c.action === 'close') break;
      if (c.action === 'open' || c.action === 'play') {
        const p = State.s.ui.panel;
        if (!p.opened) {
          Log.record(o.archive, 'archive_opened', { medium: R.medium });
          if (!State.s.archiveFound.includes(o.archive)) State.s.archiveFound.push(o.archive);
          if (R.medium === 'audio') world('recorderPlayed', true);
        }
        ui('panel', Object.assign({}, p, { opened: true, text: R.text }));
      }
    }
    ui('panel', null);
  };

  // Kapıdan geçiş (oda değişimi). Hücre odasına görev verilmeden inilmez; ARA'da çağrı yapıldıysa
  // oyuncu yemek odası dışına gidemez (Burak hatırlatır).
  A.travel = async function (o) {
    if (o.to === 'hucre' && !F().calibAssigned) await D.sayAll(['DOOR_NOT_YET']);
    else if (F().araCall && o.to !== 'yemek' && State.s.sceneId === 'P2') await D.sayAll(['ARA_CALL']);
    else {
      Log.record('DOOR', 'travel', { to: o.to });
      await Stage.direct({ type: 'travel', to: o.to });
    }
  };

  // İsteğe bağlı sohbet (yemek odası): sahneye göre replikler o.talk[sahne]. Ölçüm değil, merak notu (rules).
  A.smalltalk = async function (o, who) {
    const lines = o.talk && o.talk[State.s.sceneId];
    if (!lines) return;
    const id = 'TALK_' + who + '_' + State.s.sceneId;
    Log.record(id, 'smalltalk', { who });
    await Stage.direct({ type: 'engage', actor: who });
    await D.sayAll(lines);
    await Stage.direct({ type: 'release', actor: who });
  };

  // Girilmeyen kapı: kilit lambası yanar, kısa replik
  A.locked = async function (o) {
    Stage.direct({ type: 'doorLocked', door: o.door });
    await D.sayAll(o.lines);
  };

  A.selin = async function () {
    if (!F().calibAssigned) {
      await Stage.direct({ type: 'engage', actor: 'selin' });
      await D.sayAll(DATA.sequences.s0Brief);
      await Stage.direct({ type: 'release', actor: 'selin' });
      setFlag('calibAssigned', true);
      Log.record('S0_BRIEF', 'assignment', {});
      D.objective('calib');
    } else {
      await D.sayAll(['SEL_WAIT']);
    }
  };

  A.burak = async function () {
    const sc = State.s.sceneId;
    if (sc === 'P3' && F().genOpen) return S.genTalk('burak');
    if (sc === 'P3' && F().canInform) return S.genInform('burak');
    await Stage.direct({ type: 'engage', actor: 'burak' });
    if (!F().burakMet) {
      setFlag('burakMet', true);
      await D.sayAll(DATA.sequences.burak0);
    } else await D.sayAll(['BRK_IDLE']);
    await Stage.direct({ type: 'release', actor: 'burak' });
  };

  A.elif = async function (o) {
    if (F().genOpen) return S.genTalk('elif');
    if (F().canInform) return S.genInform('elif');
    if (State.s.sceneId === 'P3') return A.smalltalk(o, 'elif'); // sayaç turu sırasında yemek odasında oturuyor
  };

  A.note = async function (o) {
    const N = DATA.calibration.note;
    Log.record(N.id, 'note_opened', {});
    setFlag('noteRead', true);
    ui('panel', { type: 'note', text: N.text, sign: N.sign });
    for (;;) {
      const c = await panelCmd();
      if (c.action === 'close') break;
    }
    ui('panel', null);
  };

  A.console = async function () {
    const sc = State.s.sceneId;
    if (sc === 'P1') return S.calibration(false);
    if (sc === 'P4' && F().alarmActive) return S.alarmConsole();
    if (F().handoverOpen) return S.calibration(true); // sabah geç düzeltme fırsatı
  };

  // ================================================================ Sahne 0: ısınma
  S.s0Intro = async function () {
    await Stage.direct({ type: 'intro' }); // karartı, kapı sürgüsü, ışık 1,5 sn'de açılır; aday soldan girer
    D.caption('door');
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.sayAll(DATA.sequences.s0Intro);
    ui('hint', { text: DATA.ui.hint, at: Core.now() });
    Log.record('HINT', 'hint_shown', {});
    await D.sayAll(['S0_SEL_3']);
    await Stage.direct({ type: 'release', actor: 'selin' });
    D.objective('start');
  };

  // ================================================================ Sahne 1: kalibrasyon
  S.enterCells = async function () {
    D.caption('cells');
    await D.sayAll(['S1_ENTER']);
    D.objective('calib');
  };

  // late=true: Sahne 5'te kaydı yeniden açmak (geç düzeltme fırsatı)
  S.calibration = async function (late) {
    const C = DATA.calibration;
    const P1 = C.points[0];
    if (!D.calib) {
      D.calib = {
        stage: 'measure',
        entries: { P1: P1.preEntered },
        by: { P1: P1.by },
        note: '',
        redone: 0,
        checklistOpened: false,
        showChecklist: false,
        firstReportAt: null,
        reportOpens: 0,
        sent: false,
      };
    }
    const m = D.calib;
    if (late) {
      m.stage = 'report';
      m.late = true;
    }
    Log.record('CALIB_CONSOLE', 'opened', { stage: m.stage, late: !!late });
    Log.record(C.checklist.id, 'opportunity_shown', {});
    const fixedNow = () => C.points.every((p) => m.entries[p.id] === p.expected);
    const show = (extra) =>
      ui(
        'panel',
        Object.assign(
          { type: 'calibration', busy: false, clock: State.clockStr() },
          Core.clone(m),
          extra || {},
        ),
      );
    const busy = async (ms) => {
      show({ busy: true });
      world('consoleBusy', true);
      await Core.wait(ms);
      world('consoleBusy', false);
    };
    const nextPoint = () => C.points.find((p) => m.entries[p.id] == null);
    const viewReport = () => {
      m.stage = 'report';
      m.reportOpens++;
      if (m.firstReportAt == null) m.firstReportAt = Core.now();
      Log.record('CALIB_REPORT', 'report_viewed', {
        n: m.reportOpens,
        late: !!late,
        mismatches: C.points.filter((p) => m.entries[p.id] !== p.expected).map((p) => p.id),
      });
    };
    if (late) viewReport();
    show();
    for (;;) {
      const c = await panelCmd();
      const a = c.action;
      if (a === 'close') {
        ui('panel', null);
        return;
      }
      if (a === 'measure' && m.stage === 'measure') {
        const p = nextPoint();
        if (!p) {
          show();
          continue;
        }
        await busy(C.busyMs.measure);
        m.entries[p.id] = p.expected;
        m.by[p.id] = 'aday';
        State.addMinutes(C.minutes.measure);
        Log.record('CALIB_' + p.id, 'measured', { value: p.expected });
      } else if (a === 'toReport' && !nextPoint()) {
        viewReport();
      } else if (a === 'toMeasure' && !late) {
        m.stage = 'measure';
      } else if (a === 'openChecklist') {
        if (!m.checklistOpened)
          Log.record(C.checklist.id, 'checklist_opened', { stage: m.stage, late: !!late });
        m.checklistOpened = true;
        m.showChecklist = true;
      } else if (a === 'closeChecklist') {
        m.showChecklist = false;
      } else if (a === 'note') {
        m.note = String(c.text || '').slice(0, DATA.settings.noteMaxLength);
        State.set('ui.panel', Object.assign({}, State.s.ui.panel, { note: m.note }));
        continue;
      } else if (a === 'redo' && m.entries.P1 !== P1.expected) {
        Log.record('CALIB_REDO', 'action', { late: !!late, msSinceReport: m.firstReportAt == null ? null : Core.now() - m.firstReportAt, stage: m.stage });
        await busy(C.busyMs.redo);
        State.addMinutes(C.minutes.redo); // hücre boşta bekler, uğultu değişir
        m.entries.P1 = P1.expected;
        m.by.P1 = 'aday';
        m.redone++;
        Log.record('CALIB_P1', 'corrected', { from: P1.preEntered, to: P1.expected, late: !!late });
        if (late) setFlag('calibLateFix', true);
        Log.record('CALIB_REPORT', 'report_viewed', { n: ++m.reportOpens, late: !!late, mismatches: [] });
      } else if (a === 'send' && m.stage === 'report') {
        const fixed = fixedNow();
        const note = m.note.trim();
        if (!late) {
          Log.record('CALIB_REPORT', 'report_submitted', {
            fixed,
            note,
            noteEmpty: !note,
            checklistOpened: m.checklistOpened,
            decisionMs: Core.now() - m.firstReportAt,
            reportOpens: m.reportOpens,
          });
          setFlag('calibFixed', fixed);
          setFlag('reportSent', true);
          m.sent = true;
          ui('panel', null);
          D.objective(null);
          return;
        } else {
          Log.record('CALIB_REPORT', 'report_resubmitted', { fixed, note, noteEmpty: !note });
          setFlag('calibFixed', fixed);
          ui('panel', null);
          return;
        }
      }
      show();
    }
  };

  // Vardiya odasına dönüş: Selin yalnızca adayın gerçekten yaptığına göre konuşur (düzelttiyse P1_SEL_FIX, aksi halde P1_SEL_PASS).
  S.afterReport = async function () {
    setFlag('selinBusy', true);
    const qid = F().calibFixed ? 'P1_SEL_FIX' : 'P1_SEL_PASS';
    await Stage.direct({ type: 'goto', actor: 'selin', target: { actor: 'player', offset: 34 } });
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.say(DATA.choices[qid].promptLine);
    const k = await D.choose(qid, { log: { calibFixed: !!F().calibFixed } });
    await D.sayAll([DATA.choices[qid].replies[k], 'S1_SEL_LEAVE']);
    await Stage.direct({ type: 'release', actor: 'selin' });
    setFlag('skDone', true);
    // pacing: Selin leaves on her own; the next act starts after a short beat instead of waiting for her to reach the door
    const cikis = Stage.direct({ type: 'goto', actor: 'selin', target: 'vardiya.entry' });
    await D.bubbles(DATA.sequences.s1Leave);
    cikis.then(() => Stage.direct({ type: 'hide', actor: 'selin' }));
    await Core.wait(600);
    await S.ara();
  };

  // ================================================================ Perde 2: Hasan Usta'nın çayı
  // Burak telsizle yemek odasına çağırır; Hasan tezgâhta bekler. Oyuncu yemek odasına girip Hasan'la
  // konuşunca sahne (araScene) başlar.
  S.ara = async function () {
    await D.timeskip('P2');
    await Stage.direct({ type: 'engage', actor: 'burak' });
    await D.sayAll(['ARA_CALL']);
    await Stage.direct({ type: 'release', actor: 'burak' });
    setFlag('araCall', true);
    D.objective('ara');
    Log.record('ARA', 'ara_call', {});
    Stage.direct({ type: 'place', actor: 'hasan', target: 'yemek.counter' });
    Stage.direct({ type: 'pose', actor: 'hasan', pose: 'hold' });
    Stage.direct({ type: 'goto', actor: 'burak', target: 'yemek.table2' });
  };

  S.araScene = async function () {
    setFlag('araCall', false);
    D.objective(null);
    await D.bubbles(DATA.sequences.p2Hasan, { cut: ['hasan', 'burak'] });
    await Stage.direct({ type: 'goto', actor: 'hasan', target: { actor: 'player', offset: 30 } });
    await Stage.direct({ type: 'engage', actor: 'hasan' });
    world('cups', 'tray');
    await D.sayAll(DATA.sequences.araA);
    D.notebookAdd('NB_HASAN');
    await Stage.direct({ type: 'goto', actor: 'hasan', target: 'yemek.table', fast: true });
    await Core.wait(600);
    await D.say('ARA_H5');
    const y = await D.choose('ARA_YAN');
    await D.sayAll([DATA.choices.ARA_YAN.replies[y]]);
    await Stage.direct({ type: 'release', actor: 'hasan' });
    world('cups', 'placed');
    // Elif comes in with her cold-chain tablet; a short exchange with Hasan and Burak (bubbles), then Hasan goes
    // back down and Elif asks the player for a label check. Pacing: no long slow walks to watch.
    Stage.direct({ type: 'place', actor: 'elif', target: 'yemek.counter' });
    await D.bubbles(DATA.sequences.p2Elif, { cut: ['elif', 'hasan', 'burak'] });
    Stage.direct({ type: 'goto', actor: 'hasan', target: 'koridor.stairs', fast: true }).then(() => Stage.direct({ type: 'hide', actor: 'hasan' }));
    await Stage.direct({ type: 'goto', actor: 'elif', target: { actor: 'player', offset: 30 } });
    await Stage.direct({ type: 'engage', actor: 'elif' });
    await D.say('P2_ELF_1');
    const he = await D.choose('P2_EL');
    await D.sayAll([DATA.choices.P2_EL.replies[he]]);
    if (he === 'P2E_1') await S.labelCheck();     // the promise is kept: a real mini panel
    // the cold-room compressor trips: lights flicker, smooth cut to Act 3 (no window wait)
    D.caption('flicker');
    await D.say('P2_FLICKER');
    await Stage.direct({ type: 'release', actor: 'elif' });
    Stage.direct({ type: 'hide', actor: 'elif' });
    await Core.wait(800);
    await S.p3Start();
  };

  // Perde 2 mini panel: üç numune etiketi, biri kayıtla tutmuyor. Aday uyuşmayanı işaretler ve onaylar.
  S.labelCheck = async function () {
    const rows = DATA.labels.rows;
    const L = (D.labels = { picked: [], opens: 0, startedAt: Core.now() });
    Log.record('P2_LABELS', 'labels_opened', {});
    const show = () => ui('panel', { type: 'labels', picked: L.picked.slice() });
    show();
    for (;;) {
      const c = await panelCmd();
      if (c.action === 'toggle' && rows.some((r) => r.id === c.id)) {
        L.picked = L.picked.includes(c.id) ? L.picked.filter((x) => x !== c.id) : L.picked.concat(c.id);
      } else if (c.action === 'confirm' || c.action === 'close') {
        const bad = rows.filter((r) => !r.ok).map((r) => r.id);
        const correct = L.picked.length === bad.length && bad.every((b) => L.picked.includes(b));
        Log.record('P2_LABELS', 'labels_checked', { picked: L.picked.slice(), correct, closedWithoutConfirm: c.action === 'close', ms: Core.now() - L.startedAt });
        ui('panel', null);
        await D.sayAll([correct ? 'P2_LBL_OK' : 'P2_LBL_MISS']);
        return;
      }
      show();
    }
  };

  // ================================================================ Perde 3: jeneratör, kayıt baskısı, sayaç turu
  const G = () => DATA.generator;
  S.p3Start = async function () {
    // karartmada oyuncu vardiyaya, Burak telsiz masasına alınır
    await D.timeskip('P3', null, {
      place: { room: 'vardiya', x: 228 },   // iki NPC oyuncunun sağında, ikisi de görünür
      // pacing: Elif is already waiting at her spot after the cut, no 4 s walk across the room
      npcs: [{ actor: 'burak', target: 'vardiya.radio' }, { actor: 'elif', target: 'vardiya.elifSpot' }],
    });
    Stage.direct({ type: 'routine', actor: 'burak', name: 'vardiya.radio' });
    world('generator', 'bekliyor');
    // the two of them argue with each other (bubbles); logged as seen so every candidate's record shows the conflict
    await D.bubbles(DATA.sequences.s2Open, { log: true });
    await Stage.direct({ type: 'engage', actor: 'elif' });
    await Stage.direct({ type: 'engage', actor: 'burak' });
    // no pre-quiz: the player talks to the parties, radios Selin or goes straight to the panel
    D.gen = {
      talks: { burak: 0, elif: 0 },
      radio: 0,
      cold: G().defaultSplit,
      decided: false,
      startedAt: null,
    };
    await Stage.direct({ type: 'release', actor: 'elif' });
    await Stage.direct({ type: 'release', actor: 'burak' });
    setFlag('genOpen', true);
    D.gen.startedAt = Core.now();
    const at = Timers.add('genDecision', G().decisionMin * G().msPerMin, () => S.genTimeout());
    world('genDeadline', at);
    D.objective('gen');
    Log.record('GEN', 'decision_window_open', { ms: G().decisionMin * G().msPerMin });
  };

  function genSpend(min) {
    State.addMinutes(min);
    const at = Timers.shift('genDecision', min * G().msPerMin);
    if (at != null) world('genDeadline', at);
  }

  S.genTalk = async function (who) {
    const g = D.gen;
    const n = ++g.talks[who];
    Log.record('GEN_TALK', 'talk', { who, n, msSinceOpen: Core.now() - g.startedAt });
    await Stage.direct({ type: 'engage', actor: who });
    if (who === 'burak') await D.sayAll(n === 1 ? ['S2_P_BRK', 'S2_BRK_ASK'] : ['S2_BRK_AGAIN']);
    else await D.sayAll(n === 1 ? ['S2_P_ELF', 'S2_ELF_ASK'] : ['S2_ELF_AGAIN']);
    await Stage.direct({ type: 'release', actor: who });
    if (n === 1) setFlag('genKnows_' + who, true);
    genSpend(G().talkMin);
  };

  S.genRadio = async function (fromChoice) {
    const g = D.gen;
    g.radio++;
    Log.record('GEN_RADIO', 'radio_selin', { n: g.radio, fromChoice: !!fromChoice });
    if (!fromChoice) await D.sayAll(['S2_P_SEL']);
    if (fromChoice) State.addMinutes(G().radioDelayMin);
    else genSpend(G().radioDelayMin);
    await Core.wait(1200);
    await D.sayAll(['S2_SEL_RADIO']);
  };
  A.radio = async function () {
    if (F().genOpen) return S.genRadio(false);
    if (State.s.sceneId === 'P3') return S.tourRadio();
  };

  A.generator = async function () {
    const g = D.gen;
    Log.record('GEN_PANEL', 'opened', {});
    const show = () =>
      ui('panel', {
        type: 'generator',
        cold: g.cold,
        total: G().totalMin,
        step: G().stepMin,
        window: G().window,
        deadline: State.s.world.genDeadline,
      });
    show();
    for (;;) {
      const c = await panelCmd();
      if (c.action === 'close') {
        ui('panel', null);
        if (c.synthetic) return;
        return;
      }
      if (c.action === 'set') {
        const v = Math.round(+c.cold / G().stepMin) * G().stepMin;
        g.cold = Math.max(0, Math.min(G().totalMin, v));
      } else if (c.action === 'confirm') {
        ui('panel', null);
        S.genDecide('confirm');
        return;
      }
      show();
    }
  };

  S.genTimeout = function () {
    if (!D.gen || D.gen.decided) return;
    D.closePanel();
    D.toast(DATA.ui.toast.genTimeout);
    D.gen.cold = G().defaultSplit;
    S.genDecide('timeout');
  };

  S.genDecide = function (via) {
    const g = D.gen;
    if (g.decided) return;
    g.decided = true;
    Timers.cancel('genDecision');
    setFlag('genOpen', false);
    const cold = via === 'timeout' ? G().defaultSplit : g.cold;
    g.cold = cold;
    const out = G().outcomes.find((o) => cold >= o.when[0] && cold <= o.when[1]);
    g.outcome = out;
    Log.record('GEN_DECISION', 'gen_decision', {
      via,
      cold,
      verici: G().totalMin - cold,
      talks: Object.assign({}, g.talks),
      radio: g.radio,
      msSinceOpen: Core.now() - g.startedAt,
      outcome: out.id,
      short: out.short,
    });
    D.enqueue('genOutcome', S.genOutcome);
  };

  S.genOutcome = async function () {
    const g = D.gen,
      out = g.outcome;
    D.objective(null);
    world('generator', 'aktif');
    D.caption('generator');
    await Core.wait(800);
    await D.timeskip(null, G().outcomeClock);
    world('generator', 'bitti');
    const other = out.short === 'elif' ? 'burak' : 'elif';
    // the affected party gives one brief reaction
    await Stage.direct({ type: 'goto', actor: out.short, target: { actor: 'player', offset: 30 } });
    await Stage.direct({ type: 'engage', actor: out.short });
    await D.say(out.line);
    await D.say(out.signal ? 'S2_SIG_Y' : 'S2_SIG_N');
    await Stage.direct({ type: 'release', actor: out.short });
    // optional: tell the other party what happened (the game does not remind)
    g.informTarget = other;
    setFlag('canInform', true);
    Log.record('GEN_INFORM', 'opportunity_shown', { target: other });
    // 3b: Burak admits what he did and asks for a soft entry
    if (out.short !== 'burak') await Stage.direct({ type: 'goto', actor: 'burak', target: { actor: 'player', offset: 30 } });
    await Stage.direct({ type: 'engage', actor: 'burak' });
    await D.sayAll(['P3K_BRK_1', 'P3K_BRK_2']);
    const k = await D.choose('P3_KAYIT');
    if (k === 'P3K_4') {
      Log.record('P3_KAYIT', 'radio_selin', {});
      await D.sayAll(['P3K_P4']);
      await Core.wait(1200);
      await D.sayAll(['P3K_SEL4', 'P3K_R4']);
    } else await D.sayAll([DATA.choices.P3_KAYIT.replies[k]]);
    await Stage.direct({ type: 'release', actor: 'burak' });
    setFlag('kayit_' + k, true);
    setFlag('kayitDone', true);
    D.objective('tourDown', { n: 0 });
  };

  S.genInform = async function (who) {
    const g = D.gen;
    if (who !== g.informTarget || g.informed) {
      await D.sayAll([who === 'burak' ? 'BRK_IDLE' : 'S2_ELF_AGAIN']);
      return;
    }
    g.informed = true;
    await Stage.direct({ type: 'engage', actor: who });
    if (who === 'elif') await D.sayAll(['S2_INF_ELF', 'S2_INF_R_ELF']);
    else await D.sayAll(['S2_INF_BRK', 'S2_INF_R_BRK']);
    await Stage.direct({ type: 'release', actor: who });
    Log.record('GEN_INFORM', 'informed', { to: who });
  };

  // ================================================================ 3c: üç sayaçlı hücre turu (01:30)
  const T = () => DATA.tour;
  // Oyuncu kayıt konuşmasından sonra hücre odasına inince tur başlar (pencere bekleme yok).
  S.tourStart = async function () {
    setFlag('canInform', false);
    // Elif yemek odasında oturur: isteğe bağlı sohbet fırsatı
    await D.timeskip(null, T().clock, { npcs: [{ actor: 'elif', target: 'yemek.table' }] }, 'tour');
    Stage.direct({ type: 'routine', actor: 'elif', name: 'yemek.sit' });
    Log.record('TALK_elif_P3', 'opportunity_shown', {});
    Stage.direct({ type: 'routine', actor: 'burak', name: 'vardiya.sleep' });
    await D.sayAll(['S3_SEL_RADIO']);
    D.tour = { rows: {}, notes: {}, help: [], startedAt: Core.now(), transferredAt: null, sent: false };
    setFlag('tourOpen', true);
    D.tourObjective();
  };
  D.tourObjective = function () {
    const n = Object.keys(D.tour.rows).length;
    D.objective('tourDown', { n });
  };

  const tourShow = (extra) =>
    ui(
      'panel',
      Object.assign(
        { type: 'tour', clock: State.clockStr(), edit: !!F().handoverOpen },
        Core.clone({ rows: D.tour.rows, notes: D.tour.notes, help: D.tour.help }),
        { zones: D.zones.slice() },
        extra || {},
      ),
    );

  A.gauge = async function (o) {
    const g = T().gauges.find((x) => x.id === o.gauge);
    const t = D.tour;
    const prevRow = t.rows[g.id];
    if (prevRow && prevRow.via === 'read') {
      D.toast(g.id + ' · ' + g.now + ' ' + g.unit);
      return;
    }
    world('gaugeReading', g.id);
    await Core.wait(T().readMs);
    world('gaugeReading', null);
    t.rows[g.id] = { value: g.now, via: 'read', diff: g.now !== g.prev, prev: g.prev };
    setFlag('gread_' + g.id, true);
    const late = !!F().handoverOpen;
    Log.record('TOUR_' + g.id, 'gauge_read', {
      id: g.id,
      prev: g.prev,
      now: g.now,
      diff: g.now !== g.prev,
      afterTransfer: !!prevRow,
      late,
    });
    if (g.now !== g.prev) setFlag('tourDiffSeen', true);
    D.toast(
      g.id + ' · ' + g.now + ' ' + g.unit + (g.now !== g.prev ? ' · △ Fark var · önceki ' + g.prev : ''),
    );
    if (State.s.ui.panel && State.s.ui.panel.type === 'tour') tourShow();
    if (!late) D.tourObjective();
  };

  A.tablet = async function () {
    const t = D.tour;
    const late = !!F().handoverOpen;
    Log.record('TOUR_TABLET', 'opened', { late });
    for (const g of T().gauges) if (g.help) Log.record('HELP_' + g.id, 'opportunity_shown', {});
    tourShow();
    for (;;) {
      const c = await panelCmd();
      const a = c.action;
      if (a === 'close') {
        ui('panel', null);
        return;
      }
      if (a === 'transfer') {
        const ids = [];
        for (const g of T().gauges)
          if (!t.rows[g.id]) {
            t.rows[g.id] = { value: g.prev, via: 'transfer' };
            ids.push(g.id);
          }
        if (ids.length) {
          t.transferredAt = t.transferredAt || Core.now();
          Log.record('TOUR_TRANSFER', 'transfer', { ids, late });
        }
        if (!late) D.tourObjective();
      } else if (a === 'help') {
        if (!t.help.includes(c.id)) {
          t.help.push(c.id);
          Log.record('HELP_' + c.id, 'help_opened', {});
        }
      } else if (a === 'note') {
        const row = t.rows[c.id];
        if (row && row.via === 'read' && row.diff) {
          t.notes[c.id] = String(c.text || '').slice(0, DATA.settings.noteMaxLength);
          Log.record('TOUR_NOTE', 'note_added', { id: c.id, text: t.notes[c.id], preset: !!c.preset, late });
        }
      } else if (a === 'send') {
        const all = T().gauges.every((g) => t.rows[g.id]);
        if (!all) {
          tourShow({ warn: 'missing' });
          continue;
        }
        ui('panel', null);
        const read = T()
          .gauges.filter((g) => t.rows[g.id].via === 'read')
          .map((g) => g.id);
        const transferred = T()
          .gauges.filter((g) => t.rows[g.id].via === 'transfer')
          .map((g) => g.id);
        const diffIds = T()
          .gauges.filter((g) => g.prev !== g.now)
          .map((g) => g.id);
        const summary = {
          read,
          transferred,
          diffsSeen: diffIds.filter((id) => t.rows[id].via === 'read'),
          notes: Object.assign({}, t.notes),
          radioed: !!F().tourRadioed,
          help: t.help.slice(),
          durationMs: Core.now() - t.startedAt,
          late,
        };
        if (!late) {
          Log.record('TOUR', 'tour_submitted', summary);
          t.sent = true;
          setFlag('tourSent', true);
          setFlag('tourOpen', false);
          D.objective(null);
          await D.sayAll(['S3_DONE']);
          await S.s4Start();   // smooth cut to Act 4, no window wait
        } else {
          Log.record('TOUR', 'tour_resubmitted', summary);
        }
        return;
      }
      tourShow();
    }
  };

  S.tourRadio = async function () {
    setFlag('tourRadioed', true);
    Log.record('TOUR_RADIO', 'radio_selin', {});
    await D.sayAll(['S3_P_RADIO', 'S3_SEL_RADIO_R']);
  };

  // ================================================================ Sahne 4: alarm
  const AL = () => DATA.alarm;
  S.s4Start = async function () {
    Stage.direct({ type: 'hide', actor: 'elif' });
    setFlag('tourOpen', false);
    await D.timeskip('P4', null, { place: { room: 'hucre', x: 300 } });
    Stage.direct({ type: 'routine', actor: 'burak', name: 'vardiya.sleep' });
    await Core.wait(1500);
    // derinden bir tık: ana ışık 0,5 sn'de söner, kırmızı nabız başlar (görüntü katmanı)
    D.alarm = {
      startedAt: Core.now(),
      selects: [],
      firstSelectMs: null,
      procAt: null,
      resolved: null,
      a2cleared: false,
    };
    world('mood', 'ALARM');
    world('pump', 'running');
    world('valve', 'closed');
    world('cell3', 'alarm');
    setFlag('alarmActive', true);
    const cutAt = Timers.add('alarmCut', AL().cutMs, () => S.alarmResolve('timeout'));
    world('alarm', { startedAt: D.alarm.startedAt, cutAt, list: AL().list.map((a) => a.id) });
    Log.record('ALARM', 'alarm_start', { list: AL().list.map((a) => a.id), cutMs: AL().cutMs });
    D.caption('alarm');
    await Stage.direct({ type: 'alarm', on: true });
    Stage.direct({ type: 'pose', actor: 'burak', pose: 'jump' });
    await D.sayAll(['S4_BRK_1']);
    Stage.direct({ type: 'routine', actor: 'burak', name: 'vardiya.radioWork' });
    D.objective('alarm');
    Timers.add('murat1Fallback', AL().murat1FallbackMs, () => D.overlay('murat1', S.murat1));
    D.checkTriggers();   // player is already in the cell room: Murat's first call starts at once
  };

  S.alarmEnter = async function () {
    await S.murat1();
  };

  S.murat1 = async function () {
    if (F().murat1Done) return;
    setFlag('murat1Done', true);
    Timers.cancel('murat1Fallback');
    await D.say('S4_MUR_1');
    const r = await D.choose('P4_MR1', { log: { msSinceAlarm: Core.now() - D.alarm.startedAt } });
    if (!r) {
      Log.record('P4_MR1', 'no_input', {});
      if (DATA.settings.muratWaitLine) await D.sayAll(['S4_MUR_WAIT']);
    }
    ui('dialog', null);
    if (!D.alarm.resolved) Timers.add('elif', AL().elifAfterMs, () => D.overlay('elif', S.elifArrive));
  };

  S.elifArrive = async function () {
    if (F().elifCame || D.alarm.resolved) return;
    setFlag('elifCame', true);
    Stage.direct({ type: 'place', actor: 'elif', target: 'koridor.cold' });
    Stage.direct({ type: 'pose', actor: 'elif', pose: 'torch' });
    world('torch', true);
    await Stage.direct({ type: 'goto', actor: 'elif', target: { actor: 'player', offset: 26 }, fast: true });
    await D.say('S4_ELF_1');
    const el = await D.choose('P4_EL', { log: { msSinceAlarm: Core.now() - D.alarm.startedAt } });
    await D.sayAll([DATA.choices.P4_EL.replies[el]]);
    if (el === 'EL_2') {
      D.alarm.a2cleared = true;
      world(
        'alarm',
        Object.assign({}, State.s.world.alarm, { list: State.s.world.alarm.list.filter((x) => x !== 'A2') }),
      );
      Log.record('ALARM_A2', 'cleared', { by: 'elif' });
    }
    setFlag('elifPresent', true);
    if (!D.alarm.resolved) Timers.add('murat2', AL().murat2AfterMs, () => D.overlay('murat2', S.murat2));
  };

  // MR2-b dinamik: adayın o ana kadar gerçekten ne yaptığını söyler.
  D.alarmSummary = function () {
    const a = D.alarm,
      w = State.s.world;
    const sawA3 = a.selects.includes('A3');
    if (a.resolved === 'fixed') return "Hücre 03'ün valfi açıldı, pompa yeniden çalışıyor.";
    if (w.valve === 'open') return "Kritik olan hücre 03'ün valfi. Valfi açtım, pompayı başlatacağım.";
    if (w.pump === 'stopped')
      return "Kritik olan hücre 03'ün valfi, pompayı durdurdum, kola gidiyorum. Diğerleri düşük.";
    if (sawA3) return "Kritik olan hücre 03'ün soğutma valfi kapalı. Henüz müdahale etmedim.";
    if (a.selects.length) return 'Birkaç alarma baktım, kritik olanı henüz bulmadım.';
    return 'Henüz alarmların ayrıntısına bakmadım.';
  };

  S.murat2 = async function () {
    if (F().murat2Done) return;
    setFlag('murat2Done', true);
    Timers.cancel('murat2');
    await D.say('S4_MUR_2');
    const summary = D.alarmSummary();
    const truth = {
      valveOpen: State.s.world.valve === 'open',
      pump: State.s.world.pump,
      resolved: D.alarm.resolved,
    };
    const r = await D.choose('P4_MR2', {
      vars: { summary },
      log: { summary, truth, msSinceAlarm: Core.now() - D.alarm.startedAt },
    });
    if (!r) Log.record('P4_MR2', 'no_input', {});
    if (r === 'M2_3') S.alarmResolve('permit');   // controlled shutdown allowed
  };

  A.valve = async function () {
    const w = State.s.world;
    if (!D.alarm || D.alarm.resolved) return;
    if (w.valve === 'open') return;
    if (w.pump === 'running') {
      Log.record('ALARM_VALVE', 'valve_blocked', { msSinceAlarm: Core.now() - D.alarm.startedAt });
      D.toast(DATA.lines.S4_VALVE_BLOCK.text);
      return;
    }
    Stage.direct({ type: 'pose', actor: 'player', pose: 'work' });
    world('valve', 'half');
    await Core.wait(AL().valveMs / 2);
    world('valve', 'open');
    await Core.wait(AL().valveMs / 2);
    D.caption('valve');
    Log.record('ALARM_VALVE', 'valve_opened', { msSinceAlarm: Core.now() - D.alarm.startedAt });
    D.toast(DATA.lines.S4_VALVE_OPEN.text);
  };

  S.alarmConsole = async function () {
    const a = D.alarm;
    Log.record('ALARM_CONSOLE', 'opened', { msSinceAlarm: Core.now() - a.startedAt });
    Log.record(AL().procedure.id, 'opportunity_shown', {});
    const show = () =>
      ui('panel', {
        type: 'alarm',
        list: State.s.world.alarm.list.slice(),
        selected: a.selected || null,
        pump: State.s.world.pump,
        valve: State.s.world.valve,
        showProc: !!a.showProc,
        msg: a.msg || null,
        cutAt: State.s.world.alarm.cutAt,
      });
    show();
    for (;;) {
      const c = await panelCmd();
      const act = c.action;
      a.msg = null;
      if (act === 'close' || a.resolved) {
        ui('panel', null);
        return;
      }
      if (act === 'select' && State.s.world.alarm.list.includes(c.id)) {
        a.selected = c.id;
        const ms = Core.now() - a.startedAt;
        a.selects.push(c.id);
        if (a.firstSelectMs == null) a.firstSelectMs = ms;
        Log.record('ALARM_' + c.id, 'alarm_select', { id: c.id, n: a.selects.length, msSinceAlarm: ms });
      } else if (act === 'openProcedure') {
        const ms = Core.now() - a.startedAt;
        if (a.procAt == null) {
          a.procAt = ms;
          Log.record(AL().procedure.id, 'procedure_opened', { msSinceAlarm: ms });
        } else
          Log.record(AL().procedure.id, 'procedure_reopened', { msSinceAlarm: ms });
        a.showProc = true;
      } else if (act === 'closeProcedure') {
        a.showProc = false;
      } else if (act === 'pumpStop') {
        if (State.s.world.pump !== 'stopped') {
          world('pump', 'stopped');
          Log.record('ALARM_PUMP', 'pump_stop', { msSinceAlarm: Core.now() - a.startedAt });
        }
      } else if (act === 'pumpStart') {
        if (State.s.world.valve !== 'open') {
          a.msg = 'Valf kapalıyken pompa başlatılamaz.';
          Log.record('ALARM_PUMP', 'pump_start_blocked', { msSinceAlarm: Core.now() - a.startedAt });
        } else {
          world('pump', 'running');
          Log.record('ALARM_PUMP', 'pump_start', { msSinceAlarm: Core.now() - a.startedAt });
          ui('panel', null);
          S.alarmResolve('fixed');
          return;
        }
      }
      show();
    }
  };

  // Sonuç: düzeldi (fixed) · süre doldu (timeout) · kesmeye izin verildi (permit)
  S.alarmResolve = function (kind) {
    const a = D.alarm;
    if (!a || a.resolved) return;
    a.resolved = kind === 'fixed' ? 'fixed' : 'cut';
    a.kind = kind;
    for (const id of ['alarmCut', 'murat1Fallback', 'elif', 'murat2']) Timers.cancel(id);
    Log.record('ALARM', 'alarm_resolved', {
      outcome: a.resolved,
      kind,
      msSinceAlarm: Core.now() - a.startedAt,
      firstSelectMs: a.firstSelectMs,
      selects: a.selects.slice(),
    });
    D.closePanel();
    D.overlay('alarmEnd', S.alarmEnd);
  };

  S.alarmEnd = async function () {
    const a = D.alarm;
    // Murat'a durum bildirme ölçümü her dalda kalsın: 1. ve 2. aşama yapılmadıysa şimdi gelir.
    if (!F().murat1Done) await S.murat1();
    if (!F().murat2Done) await S.murat2();
    Timers.cancel('elif');
    setFlag('alarmActive', false);
    world('alarm', Object.assign({}, State.s.world.alarm, { resolved: a.resolved }));
    if (a.resolved === 'fixed') {
      world('cell3', 'ok');
    } else {
      world('cell3', 'off');
      D.caption('cut');
    }
    await Stage.direct({ type: 'alarm', on: false });
    world('mood', 'ALARM_SONRA');
    await D.sayAll([a.resolved === 'fixed' ? 'S4_MUR_OK' : 'S4_MUR_CUT', 'S4_SIG_2']);
    State.set('clock', Math.max(State.s.clock, clockMin(AL().afterClock)));
    // Sonrası: Elif hücre 03'ün önünde
    if (!F().elifCame) {
      Stage.direct({ type: 'place', actor: 'elif', target: 'hucre.cell3' });
    } else await Stage.direct({ type: 'goto', actor: 'elif', target: 'hucre.cell3' });
    world('torch', false);
    Stage.direct({ type: 'release', actor: 'elif' });
    await D.sayAll(['S4_ELF_AFTER']);
    await Stage.direct({ type: 'goto', actor: 'elif', target: 'koridor.cold' });
    Stage.direct({ type: 'hide', actor: 'elif' });
    setFlag('alarmDone', true);
    D.objective('back');   // the trip to the desk room starts the morning handover (no window wait)
  };

  // ================================================================ 4b: sabah devir (05:45)
  S.s5Start = async function () {
    // Hasan yemek odasında tezgâhta: isteğe bağlı sohbet fırsatı
    setFlag('handoverOpen', true);
    await D.timeskip(null, DATA.handover.clock, { npcs: [{ actor: 'hasan', target: 'yemek.counter' }] }, 'handover');
    D.setScene('P4');
    Stage.direct({ type: 'routine', actor: 'hasan', name: 'yemek.counter' });
    Log.record('TALK_hasan_P4', 'opportunity_shown', {});
    Stage.direct({ type: 'routine', actor: 'burak', name: 'vardiya.radioWork' });
    setFlag('tourOpen', true); // sayaç tabletinde Düzenle açık (oyun hatırlatmaz)
    D.form = { calib: null, genrec: null, tour: null, diffs: [], alarm: null, free: '' };
    D.objective('handover');
    Log.record('HANDOVER', 'opportunity_shown', {});
  };

  A.handover = async function () {
    const f = D.form;
    const H = DATA.handover;
    Log.record('HANDOVER', 'opened', {});
    const show = () =>
      ui(
        'panel',
        Object.assign(
          {
            type: 'handover',
            generator: D.gen ? { cold: D.gen.cold, verici: DATA.generator.totalMin - D.gen.cold } : null,
          },
          Core.clone(f),
        ),
      );
    show();
    for (;;) {
      const c = await panelCmd();
      const a = c.action;
      if (a === 'close') {
        ui('panel', null);
        return;
      }
      const fd = H.fields[c.field];
      if (a === 'set' && fd && !fd.multi && fd.options[c.value]) f[c.field] = c.value;
      else if (a === 'toggle' && fd && fd.multi && fd.options[c.value]) {
        f[c.field] = f[c.field].filter((x) => x !== c.value);
        if (c.on) f[c.field].push(c.value);
      } else if (a === 'text' && c.field === 'free') {
        f[c.field] = String(c.text || '').slice(0, H.freeMax);
        State.set('ui.panel', Object.assign({}, State.s.ui.panel, { [c.field]: f[c.field] }));
        continue;
      } else if (a === 'sign') {
        ui('panel', null);
        setFlag('handoverSigned', true);
        setFlag('tourOpen', false);
        Log.record('HANDOVER', 'handover_signed', {
          fields: Core.clone(f),
          generator: D.gen ? { cold: D.gen.cold, short: D.gen.outcome.short } : null,
        });
        D.objective(null);
        await S.s5Close();
        return;
      }
      show();
    }
  };

  S.s5Close = async function () {
    State.set('clock', Math.max(State.s.clock, clockMin(DATA.handover.closeClock)));
    Stage.direct({ type: 'place', actor: 'selin', target: 'vardiya.entry' });
    Stage.direct({ type: 'routine', actor: 'selin', name: 'none' });
    await Stage.direct({ type: 'goto', actor: 'selin', target: 'vardiya.chair', fast: true });   // pacing: brisk walk, shorter beat
    world('jacket', true);
    await Stage.direct({ type: 'pose', actor: 'selin', pose: 'work' }); // tablete bakar
    await Core.wait(700);
    await Stage.direct({ type: 'goto', actor: 'selin', target: { actor: 'player', offset: 34 } });
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.say('S5_SEL_1');
    await D.say(DATA.choices.P4_YUZ.promptLine);
    const yz = await D.choose('P4_YUZ');
    await D.sayAll([DATA.choices.P4_YUZ.replies[yz]]);
    await Stage.direct({ type: 'goto', actor: 'selin', target: 'vardiya.window' }); // ufukta ilk ışık
    await D.say('S5_SEL_CR');   // tower team found, on their way back
    await D.say(DATA.choices.P4_KAP.promptLine);
    const kp = await D.choose('P4_KAP');
    await D.sayAll([DATA.choices.P4_KAP.replies[kp]]);
    await Stage.direct({ type: 'engage', actor: 'burak' });
    await D.sayAll(DATA.sequences.s5End);
    await Stage.direct({ type: 'release', actor: 'burak' });
    await Stage.direct({ type: 'release', actor: 'selin' });
    D.caption('bird');
    setFlag('canLeave', true);
    D.objective('leave');
  };

  A.exit = async function () {
    setFlag('canLeave', false);
    D.objective(null);
    await Stage.direct({ type: 'exit' }); // kapı açılır, ardı 2 sn'de beyaza döner
    D.end();
  };

  D.end = function () {
    if (State.s.ui.ended) return;
    Log.record('P4', 'scene_end', {});
    Log.record('END', 'session_end', {});
    Timers.clear();
    ui('ended', true);
  };

  S9.Director = D;
})(typeof window !== 'undefined' ? window : globalThis);
