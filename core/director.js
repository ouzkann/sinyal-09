// Oyun mantığı: sahne akışı, diyalog, seçimler, kalibrasyon cihazı, arşiv, geçişler.
// Veriyi S9DATA'dan okur; durumu S9.State'e yazar; günlüğe S9.EventLog ile yazar;
// girdiyi yalnızca S9.Cmd komutlarından alır; görüntüye yalnızca S9.Stage yönergeleriyle seslenir.
// Günlükten hiçbir zaman okuma yapmaz: hikâye dalları ölçüm fırsatlarını ortadan kaldıramaz.
(function (root) {
  'use strict';
  const S9 = root.S9;
  const { Core, State, Cmd, Stage, EventLog: Log, cond } = S9;
  let DATA = null;

  const D = { busy: false, zones: [], shownOpp: {} };
  const F = () => State.s.flags;
  const setFlag = (k, v) => State.set('flags.' + k, v);
  const ui = (k, v) => State.set('ui.' + k, v);

  // ================================================================ kurulum
  D.init = function (data) {
    DATA = data;
    State.init(DATA);
    Log.context = () => ({ sceneId: State.s.sceneId, clock: State.clockStr() });
    Cmd.on('interact', c => D.interact(c.objectId));
    Cmd.on('zones', c => { D.zones = c.zones || []; D.checkTriggers(); });
    Cmd.on('opportunityVisible', c => D.opportunityVisible(c.id));
  };

  D.start = function (meta) {
    Log.start(Object.assign({ build: DATA.version }, meta || {}));
    Log.record('BOOT', 'session_start', { dataVersion: DATA.version }); // erişilebilirlik ayarları kaydedilmez
    D.setScene('S1');
    const r = DATA.routines.start;
    for (const a in r) Stage.direct({ type: 'routine', actor: a, name: r[a] });
    D.checkTriggers();
  };

  D.setScene = function (id) {
    if (State.s.sceneId === id && Log.events.some(e => e.kind === 'scene_start' && e.eventId === id)) return;
    State.set('sceneId', id);
    Log.record(id, 'scene_start', { name: DATA.scenes[id].name });
  };

  // ================================================================ sorgular (görüntü katmanı da kullanır)
  D.isAvailable = function (objectId) {
    const o = DATA.objects[objectId];
    return !!o && !D.busy && cond(o.when);
  };
  D.canPass = function (from, to) {
    const p = DATA.passages.find(x => (x.from === from && x.to === to) || (x.from === to && x.to === from));
    return !p || cond(p.when);
  };
  D.line = (id) => Object.assign({ id, speaker: DATA.speakers[DATA.lines[id].who] }, DATA.lines[id]);

  // ================================================================ akış denetimi
  async function run(name, fn) {
    if (D.busy) return false;
    D.busy = true; ui('locked', true);
    try { await fn(); } catch (e) { console.error('[betik]', name, e); Log.record(name, 'script_error', { message: String(e && e.message) }); }
    finally { D.busy = false; ui('locked', false); }
    D.checkTriggers();
    return true;
  }

  D.checkTriggers = function () {
    if (D.busy) return;
    for (const t of DATA.triggers) {
      if (t.done) continue;
      if (!D.zones.includes(t.zone)) continue;
      if (!cond(t.when)) continue;
      t.done = true;
      run(t.run, () => D.scripts[t.run]());
      return;
    }
  };

  D.interact = function (objectId) {
    if (!D.isAvailable(objectId)) return;
    const o = DATA.objects[objectId];
    Cmd.clearPending();
    run('interact:' + objectId, async () => {
      Log.record(objectId, 'interact', {});
      if (o.action === 'lines') await D.sayAll(o.lines);
      else if (o.action === 'bark') { await Stage.direct({ type: 'engage', actor: objectId }); await D.sayAll(o.lines); await Stage.direct({ type: 'release', actor: objectId }); }
      else if (o.action === 'archive') await D.scripts.archive(o);
      else if (o.action === 'calibration') await D.scripts.calibration();
      else if (o.action === 'elevator') await D.scripts.elevator(o.to);
    });
  };

  // İsteğe bağlı fırsat ilk kez görünür olduğunda (görüntü katmanı bildirir): eşit görünürlük kaydı.
  D.opportunityVisible = function (id) {
    if (D.shownOpp[id]) return;
    D.shownOpp[id] = true;
    Log.record(id, 'opportunity_shown', {});
  };

  // ================================================================ diyalog
  // Replik göster → 'advance' komutunu bekle. Sunum (alt kutu ya da sağ panel) ui.dialog + history okur.
  D.say = async function (lineId) {
    const L = D.line(lineId);
    const entry = { lineId, who: L.who, speaker: L.speaker, text: L.text, sceneId: State.s.sceneId };
    State.s.history.push(entry); State.emit('history');
    ui('dialog', entry);
    Log.record(lineId, 'line_seen', { who: L.who });
    if (L.who !== 'player') Stage.direct({ type: 'speaking', actor: L.who, on: true });
    await Cmd.waitFor(c => c.type === 'advance');
    if (L.who !== 'player') Stage.direct({ type: 'speaking', actor: L.who, on: false });
  };
  D.sayAll = async function (ids) { for (const id of ids) await D.say(id); ui('dialog', null); };

  // Seçim: sabit sıra, kimlikle kayıt. Seçilen cevap oyuncunun repliği olarak geçmişe düşer.
  D.choose = async function (qid) {
    const Q = DATA.choices[qid];
    const options = Q.order.map(id => ({ id, text: Q.options[id] }));
    ui('choice', { qid, options });
    const t0 = Date.now();
    Log.record(qid, 'choice_presented', { order: Q.order.slice() });
    const c = await Cmd.waitFor(c => c.type === 'choose' && c.qid === qid && Q.options[c.optionId] != null);
    ui('choice', null);
    Log.record(qid, 'choice_made', { choice: c.optionId, position: Q.order.indexOf(c.optionId) + 1, latencyMs: Date.now() - t0, via: c.via || null });
    const entry = { lineId: qid + ':' + c.optionId, who: 'player', speaker: DATA.speakers.player, text: Q.options[c.optionId], sceneId: State.s.sceneId, choice: true };
    State.s.history.push(entry); State.emit('history');
    ui('dialog', entry);
    await Cmd.waitFor(c => c.type === 'advance');
    if (Q.setsFlag && Q.setsFlag[c.optionId]) setFlag(Q.setsFlag[c.optionId], true);
    return c.optionId;
  };

  D.toast = function (text) { ui('toast', { text, at: Date.now() }); };

  // ================================================================ sahne betikleri
  const S = D.scripts = {};

  // ---- Sahne 1
  S.briefing = async function () {
    await Stage.direct({ type: 'goto', actor: 'selin', target: { actor: 'player', offset: 34 } });
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.sayAll(DATA.sequences.briefing);
    await Stage.direct({ type: 'release', actor: 'selin' });
    setFlag('briefingDone', true);
    Stage.direct({ type: 'routine', actor: 'selin', name: 'vardiya.board' });
  };

  S.enterLab = async function () {
    D.setScene('S2');
    State.set('clock', Core.clockToMin(DATA.settings.scene2StartClock));
  };

  // ---- Arşiv kayıtları (metin terminali ya da ses kaydı)
  S.archive = async function (o) {
    const A = DATA.archive[o.archive];
    Log.record(o.opportunity, 'opened', {});
    ui('panel', { type: 'archive', archiveId: o.archive, medium: A.medium, title: A.title, opened: false });
    for (;;) {
      const c = await Cmd.waitFor(c => c.type === 'panel');
      if (c.action === 'close') break;
      if (c.action === 'open' || c.action === 'play') {
        const p = State.s.ui.panel;
        if (!p.opened) {
          Log.record(o.archive, 'archive_opened', { medium: A.medium });
          if (!State.s.archiveFound.includes(o.archive)) State.s.archiveFound.push(o.archive);
          if (A.medium === 'audio') State.set('world.recorderPlayed', true);
        }
        ui('panel', Object.assign({}, p, { opened: true, text: A.text }));
      }
    }
    ui('panel', null);
  };

  // ---- Sahne 2: kalibrasyon cihazı
  S.calibration = async function () {
    const C = DATA.calibration;
    const m = D.calib = D.calib || { stage: 'prep', run: 1, entries: {}, note: '', checklistOpened: false, checks: [], reportViewedRun: 0 };
    Log.record('CALIB_CONSOLE', 'opened', { stage: m.stage });
    Log.record(C.note.id, 'opportunity_shown', {});
    Log.record(C.checklist.id, 'opportunity_shown', {});
    const show = (extra) => ui('panel', Object.assign({ type: 'calibration', busy: false, clock: State.clockStr() }, Core.clone(m), extra || {}));
    const busy = async (ms) => { show({ busy: true }); State.set('world.consoleBusy', true); await Core.wait(ms); State.set('world.consoleBusy', false); };
    const nextPoint = () => C.points.find(p => !m.entries[p.id]);
    show();
    for (;;) {
      const c = await Cmd.waitFor(c => c.type === 'panel');
      const a = c.action;
      if (a === 'close') { ui('panel', null); return; }
      if (a === 'idle' && m.stage === 'prep') {
        Log.record('CALIB_IDLE', 'action', {});
        await busy(C.busyMs.idle); State.addMinutes(DATA.settings.minutes.idle);
        m.stage = 'measure';
      } else if (a === 'measure' && m.stage === 'measure') {
        const p = nextPoint();
        if (!p || (c.pointId && c.pointId !== p.id)) { show(); continue; } // sıra dışı ölçüm yok
        await busy(C.busyMs.measure);
        const val = m.run === 1 ? p.firstEntry : p.expected;
        m.entries[p.id] = val; State.addMinutes(DATA.settings.minutes.measure);
        Log.record('CALIB_' + p.id, 'entry', { run: m.run, read: p.expected, entered: val });
      } else if (a === 'toReport' && m.stage === 'measure' && !nextPoint()) {
        m.stage = 'report';
      } else if (a === 'openChecklist') {
        if (!m.checklistOpened) Log.record(C.checklist.id, 'checklist_opened', { stage: m.stage });
        m.checklistOpened = true; m.showChecklist = true;
      } else if (a === 'closeChecklist') {
        m.showChecklist = false;
      } else if (a === 'check') {
        const i = +c.index;
        m.checks = m.checks.filter(x => x !== i); if (c.checked) m.checks.push(i);
        Log.record(C.checklist.id, 'checklist_item', { item: i, checked: !!c.checked });
      } else if (a === 'note') {
        m.note = String(c.text || '').slice(0, C.noteMaxLength);
        State.set('ui.panel', Object.assign({}, State.s.ui.panel, { note: m.note })); continue; // not yazımı tek tek kaydedilmez
      } else if (a === 'redo' && m.stage === 'report') {
        Log.record('CALIB_REDO', 'action', { run: m.run });
        m.run += 1; m.entries = {}; m.stage = 'measure';
        await busy(C.busyMs.redo); State.addMinutes(DATA.settings.minutes.redoExtra);
      } else if (a === 'send' && m.stage === 'report') {
        const fixed = C.points.every(p => m.entries[p.id] === p.expected);
        const note = m.note.trim();
        Log.record('CALIB_REPORT', 'report_submitted', { fixed, runs: m.run, note, noteEmpty: !note, checklistOpened: m.checklistOpened, checks: m.checks.slice() });
        setFlag('calibErrorResolved', fixed);
        setFlag('reportSent', true);
        ui('panel', null);
        await S.afterReport();
        return;
      }
      if (m.stage === 'report' && m.reportViewedRun !== m.run) {
        m.reportViewedRun = m.run;
        Log.record('CALIB_REPORT', 'report_viewed', { run: m.run, mismatches: C.points.filter(p => m.entries[p.id] !== p.expected).map(p => p.id) });
      }
      show();
    }
  };

  S.afterReport = async function () {
    State.set('world.cellRunning', true); // hücre çalışır: laboratuvarın ışığı değişir
    setFlag('selinBusy', true);
    await Core.wait(900);
    await Stage.direct({ type: 'goto', actor: 'selin', target: { actor: 'player', offset: -34 }, via: 'lab.doorL' });
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.say(DATA.choices.S2_AM.promptLine);
    const am = await D.choose('S2_AM');
    await D.say(DATA.choices.S2_AM.replies[am]);
    await D.say(DATA.choices.S2_KR.promptLine);
    await D.choose('S2_KR');
    await D.say('S2_SEL_END');
    ui('dialog', null);
    await Stage.direct({ type: 'release', actor: 'selin' });
    setFlag('jointFixPending', F().informedAM6 && !F().calibErrorResolved);
    setFlag('scene2Done', true);
    setFlag('selinBusy', false);
    Log.record('S2', 'scene_end', {});
    Stage.direct({ type: 'routine', actor: 'selin', name: 'vardiya.board' });
    D.toast(DATA.ui.demo.skip3);
  };

  // ---- Geçiş: asansör
  S.elevator = async function (to) {
    Log.record('ELEVATOR', 'transition', { from: State.s.world.floor, to });
    if (to === 'B' && State.s.sceneId !== 'S4') D.setScene('S4'); // geçiş sahnesi asansörle başlar
    await Stage.direct({ type: 'elevatorRide', to });
    State.set('world.floor', to);
    if (to === 'B') S.arriveB();
  };

  // ---- Sahne 4
  S.arriveB = function () {
    if (State.s.sceneId !== 'S4') {
      D.setScene('S4');
      State.set('clock', Math.max(State.s.clock, Core.clockToMin(DATA.settings.scene4StartClock)));
    }
    if (F().jointFixPending) { // amir hücre odasında bekliyor (yalnızca AM6 ile bildirip düzeltmeyen aday)
      Stage.direct({ type: 'place', actor: 'selin', floor: 'B', target: 'hucre.besideCell' });
      Stage.direct({ type: 'routine', actor: 'selin', name: 'hucre.wait' });
    }
  };

  S.enterCellRoom = async function () {
    if (!F().calibErrorResolved && !F().jointFixDone) {
      // sessiz iz: sabit sıcak ışık, hafif uğultu, ikon ve yazı. Amir sormaz, oyun tepki vermez.
      State.set('world.silentTrace', 1);
      Log.record('S4_SILENT_TRACE', 'trace_present', {});
    }
  };

  S.jointFix = async function () {
    const J = DATA.jointFix;
    await Stage.direct({ type: 'goto', actor: 'player', target: 'hucre.cell' });
    await Stage.direct({ type: 'engage', actor: 'selin' });
    await D.sayAll(DATA.sequences.jointA);
    ui('panel', { type: 'jointFix', step: 0, pointId: J.pointId, read: J.corrected, entered: J.shown });
    await Cmd.waitFor(c => c.type === 'panel' && c.action === 'read');
    ui('panel', { type: 'jointFix', step: 1, pointId: J.pointId, read: J.corrected, entered: J.shown });
    await Core.wait(J.busyMs);
    ui('panel', { type: 'jointFix', step: 2, pointId: J.pointId, read: J.corrected, entered: J.corrected, previous: J.shown });
    await Core.wait(900);
    ui('panel', null);
    await D.sayAll(DATA.sequences.jointB);
    State.set('world.silentTrace', 0); // ışık yavaşça normale döner (geçişi görüntü katmanı yumuşatır)
    setFlag('jointFixDone', true);
    await Core.wait(1400);
    await D.sayAll(DATA.sequences.jointC);
    await Stage.direct({ type: 'release', actor: 'selin' });
    setFlag('jointFixPending', false);
    State.addMinutes(DATA.settings.minutes.jointFix);
    Stage.direct({ type: 'routine', actor: 'selin', name: 'leave' });
  };

  S.tour = async function () {
    setFlag('tourDone', true);
    await Stage.direct({ type: 'goto', actor: 'hasan', target: { actor: 'player', offset: 40 } });
    await Stage.direct({ type: 'engage', actor: 'hasan' });
    for (const id of DATA.sequences.tour) {
      const L = DATA.lines[id];
      if (L.at) {
        ui('dialog', null);
        await Promise.all([
          Stage.direct({ type: 'goto', actor: 'hasan', target: { anchor: L.at, offset: 18 } }),
          Stage.direct({ type: 'goto', actor: 'player', target: { anchor: L.at, offset: -30 } }),
        ]);
        await Stage.direct({ type: 'pose', actor: 'hasan', pose: 'point' });
      }
      await D.say(id);
    }
    ui('dialog', null);
    await Stage.direct({ type: 'release', actor: 'hasan' });
    D.notebookAdd('NB_TOUR');
    State.addMinutes(DATA.settings.minutes.tour);
    Stage.direct({ type: 'routine', actor: 'hasan', name: 'kazan.tea' });
    Log.record('S4', 'scene_end', {});
    await Core.wait(3500);
    D.end();
  };

  D.notebookAdd = function (id) {
    const N = DATA.notebook[id];
    State.s.notebook.push({ id, title: N.title, text: N.text }); State.emit('notebook');
    Log.record(id, 'notebook_auto', {});
    D.toast(DATA.ui.toast.notebookAdded);
  };
  D.notebookOpened = function () { Log.record('NOTEBOOK', 'notebook_opened', { entries: State.s.notebook.map(n => n.id) }); };

  D.end = function () {
    if (State.s.ui.ended) return;
    Log.record('DEMO_END', 'session_end', {});
    ui('ended', true);
  };

  S9.Director = D;
})(typeof window !== 'undefined' ? window : globalThis);

