// Başsız oynanış testi: mantık katmanını tarayıcısız, zamanı elle ilerleterek baştan sona oynatır.
// Dört yapay aday (metodik, hızlı, yumuşatan, gizleyen) + 4 eksenin her yolda yeterli olması taraması + yenileme. Çalıştır: node tests/mantik_tum_gece.js
'use strict';
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
// Hız: Windows'ta setTimeout(0) ≈15 ms bekler. Testte zaman elle ilerlediği için (timeScale 0) sıfır gecikmeli
// beklemeler setImmediate zincirine çevrilir. Zincir 12 adım (aynı sonucu veren en kısa zincir 6; payı iki kat): eski setTimeout(0) gibi, botun o ana kadar kuyruğa
// koyduğu setImmediate işleri (seçim, ilerleme) önce biter; olay sırası değişmez. Çekirdeğe dokunulmaz.
const SONRA = (fn) => { let k = 12; const adim = () => (--k > 0 ? setImmediate(adim) : fn()); setImmediate(adim); };
{
  const realSet = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...args) => (ms > 0 ? realSet(fn, ms, ...args) : (SONRA(() => fn(...args)), 0));
}


// Kayıt/devam sıraya dayanır: zamanlı bekleme yalnız Core.wait ve Timers'tan geçmeli (docs/TASARIM_KAYIT_DEVAM.md, risk önlemi)
{
  const fs = require('fs');
  for (const f of ['core/director.js', 'core/rules.js']) {
    const kod = fs.readFileSync(path.join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');
    const m = kod.match(/\b(setTimeout|setInterval|setImmediate|requestAnimationFrame)\s*\(/);
    assert.ok(!m, f + ': doğrudan ' + (m && m[1]) + ' var; zamanlı bekleme Core.wait ya da Timers ile kurulmalı');
  }
}

function olcumAdaleti() {
  const data = require(path.join(root, 'data/scenario.js'));
  const choices = (globalThis.S9DATA && globalThis.S9DATA.choices) || (data && data.choices);
  if (choices) {
    let sayac = 0;
    for (const [qid, c] of Object.entries(choices)) {
      assert.ok(Array.isArray(c.order), `ölçüm adaleti: ${qid} seçiminin order özelliği dizi olmalı`);
      const set = new Set(c.order);
      assert.strictEqual(set.size, c.order.length, `ölçüm adaleti: ${qid} seçiminin order listesinde tekrarlanan kimlik var`);
      const optKeys = Object.keys(c.options || {});
      assert.strictEqual(set.size, optKeys.length, `ölçüm adaleti: ${qid} seçiminin order boyutu options ile uyuşmuyor`);
      for (const id of optKeys) {
        assert.ok(set.has(id), `ölçüm adaleti: ${qid} seçiminde ${id} kimliği order içinde eksik`);
      }
      sayac++;
    }
    console.log(`✓ ölçüm adaleti: ${sayac} seçimde sıra sabit`);
  }
}

let adaletKontrolEdildi = false;

function fresh() {
  for (const k of Object.keys(require.cache)) if (k.startsWith(root)) delete require.cache[k];
  delete globalThis.S9; delete globalThis.S9DATA;
  require(path.join(root, 'core/runtime.js'));
  require(path.join(root, 'core/eventlog.js'));
  require(path.join(root, 'data/scenario.js'));
  require(path.join(root, 'core/director.js'));
  require(path.join(root, 'core/kayit.js'));
  require(path.join(root, 'core/rules.js'));
  const S9 = globalThis.S9;
  S9.Core.timeScale = 0;
  S9.Timers.manual = true; S9.Timers.t = 0; S9.Timers.list = {};
  S9.Cmd.listeners = []; S9.Cmd.waiters = []; S9.Cmd.pending = [];
  S9.Director._wired = false;
  if (!adaletKontrolEdildi) {
    adaletKontrolEdildi = true;
    olcumAdaleti();
  }
  return S9;
}

const tick = () => new Promise(r => SONRA(r));

// Oyuncu botu: diyaloğu ilerletir, seçim çıkınca kişiliğin cevabını verir (silent → cevap vermez).
function makeBot(S9, persona, yen) {
  const { State, Cmd } = S9;
  const seen = [];
  let lastDialog = null, lastChoice = null;
  const bot = { seen, kapali: false };
  const tepki = (p, s) => {
    if (bot.kapali) return;
    if (p === 'ui.choice' && s.ui.choice && s.ui.choice !== lastChoice) {
      lastChoice = s.ui.choice;
      const qid = s.ui.choice.qid;
      seen.push(qid);
      if (yen && yen.tut === qid && !yen.tutuldu) { yen.tutuldu = true; yen.istek = 'seçim açıkken (' + qid + ')'; return; }   // seçim açıkken yenile
      const ans = typeof persona.answers[qid] === 'function' ? persona.answers[qid](S9) : persona.answers[qid];
      if (ans === 'silent') return;
      const opt = ans || s.ui.choice.options[0].id;
      setImmediate(() => Cmd.dispatch({ type: 'choose', qid, optionId: opt, via: 'test' }));
    } else if (p === 'ui.dialog' && s.ui.dialog && s.ui.dialog !== lastDialog && !s.ui.choice) {
      lastDialog = s.ui.dialog;
      setImmediate(() => Cmd.dispatch({ type: 'advance' }));
    }
  };
  State.subscribe(tepki);
  // yenilemeden sonra: ekranda açık seçim ya da replik varsa aday ona tepki verir
  bot.kick = () => { const s = State.s; if (s.ui.choice) tepki('ui.choice', s); else if (s.ui.dialog) tepki('ui.dialog', s); };
  return bot;
}

async function settle(_S9, n = 400) {
  for (let i = 0; i < n; i++) {
    await tick();
    if (YEN && await YEN.kontrol()) { i = 0; continue; }
    const S9 = S9g(), D = S9.Director;
    // speech bubbles (NPC to NPC) wait on a timer: the bot waits exactly the bubble's reading time
    const bk = Object.keys(S9.Timers.list).find((k) => k.startsWith('bubble:'));
    if (bk) { await S9.Timers.advance(S9.Timers.left(bk)); i = 0; continue; }
    if (!D.busy && !D.ovBusy && !D.liveBusy && !D.queue.length && !S9.State.s.ui.dialog && !S9.State.s.ui.choice) {
      await tick(); await tick();
      if (YEN && YEN.istek) continue;
      if (!D.busy && !D.ovBusy && !S9.State.s.ui.dialog && !S9.State.s.ui.choice) return;
    }
  }
}

function harness() {
  // yenileme modülleri yeniden yükler: örnek her çağrıda S9g()'den alınır
  const I = () => S9g();
  const h = {
    async act(objectId) { I().Cmd.dispatch({ type: 'interact', objectId }); await settle(S9); },
    async zone(...zones) { I().Cmd.dispatch({ type: 'zones', zones }); await settle(S9); },
    async panel(action, extra) {
      assert.ok(I().State.s.ui.panel, 'panel açık olmalı: ' + action);
      I().Cmd.dispatch(Object.assign({ type: 'panel', action }, extra || {})); await settle(S9);
    },
    async wait(ms) { await I().Timers.advance(ms); await settle(S9); },
    flag: (k) => !!I().State.s.flags[k],
    scene: () => I().State.s.sceneId,
  };
  return h;
}

// ------------------------------------------------------------ ortak bölümler (yeni 4 perde akışı)
// Perde 1: tanışma, hücre kalibrasyonu, vardiya odasında Selin'in (yalnız yapılana göre) sorusu
async function p1(h, o) {
  await h.wait(0);
  if (o.curious) { await h.act('terminal'); await h.panel('open'); await h.panel('close'); await h.act('pano_cizelge'); }
  await h.act('burak');
  await h.act('selin');
  assert.ok(h.flag('calibAssigned'), 'P1: görev verildi');
  await h.zone('hucre');
  assert.strictEqual(h.scene(), 'P1');
  if (o.note) { await h.act('sevgi_note'); await h.panel('close'); }
  await h.act('console');
  if (o.checklist) { await h.panel('openChecklist'); await h.panel('closeChecklist'); }
  await h.panel('measure'); await h.panel('measure');
  await h.panel('toReport');
  if (o.fix) await h.panel('redo');
  if (o.text) await h.panel('note', { text: o.text });
  await h.panel('send');
  assert.ok(h.flag('reportSent'));
  await h.zone('vardiya');     // Selin'in sorusu (P1_SEL_FIX ya da P1_SEL_PASS), sonra Hasan Usta'nın çayı
  assert.strictEqual(h.flag('calibFixed'), !!o.fix, 'P1: Selin soru dalı gerçek eyleme bağlı');
}

// Perde 2: yemek odası, Elif'in etiket isteği, (P2E_1 ise gerçek mini panel), titreme ve Perde 3'e geçiş
async function p2(h, o) {
  assert.strictEqual(h.scene(), 'P2');
  assert.ok(h.flag('araCall'), 'P2: Burak çağırdı');
  await h.zone('yemek');
  if (o.labels) {
    const p = S9g().State.s.ui.panel;
    assert.ok(p && p.type === 'labels', 'P2E_1 seçilince gerçek etiket paneli açılmalı');
    for (const id of o.labels) await h.panel('toggle', { id });
    await h.panel('confirm');
  } else assert.ok(!S9g().State.s.ui.panel, 'P2E_1 dışında etiket paneli açılmamalı');
  await h.zone('vardiya');
  assert.strictEqual(h.scene(), 'P3', 'P3 başladı (pencere bekleme yok)');
}

// Perde 3: jeneratör (serbest konuşma), sonuç, Burak'ın kayıt isteği, hücre turu
async function p3(h, o) {
  for (const who of o.talk || []) await h.act(who);
  if (o.radio) await h.act('telsiz');
  if (o.cold != null) {
    await h.act('generator');
    await h.panel('set', { cold: o.cold });
    await h.panel('confirm');
  } else await h.wait(10 * 15000 + 10);   // süre dolar
  await settle(S9g());
  assert.ok(h.flag('kayitDone'), 'P3: kayıt konuşması bitti');
  if (o.inform) await h.act(o.inform);
  await h.zone('hucre');                    // tur başlar (01:30)
  assert.ok(h.flag('tourOpen'), 'P3: tur açık');
  await h.act('tablet');
  if (o.transferFirst) await h.panel('transfer');
  await h.panel('close');
  for (const id of o.read || []) await h.act('gauge_' + id);
  if (o.help) { await h.act('tablet'); await h.panel('help', { id: 'G3' }); await h.panel('close'); }
  if (o.tourRadio) await h.act('telsiz');
  await h.act('tablet');
  if (!o.transferFirst) await h.panel('transfer');
  for (const id of o.notes || []) await h.panel('note', { id, text: 'Kontrol edilmeli', preset: true });
  await h.panel('send');                    // gönderince Perde 4 alarmı kendiliğinden başlar
  assert.ok(h.flag('tourSent'));
  assert.strictEqual(h.scene(), 'P4', 'P4 başladı (pencere bekleme yok)');
}

// Perde 4a: alarm. mod: 'dogru' (prosedürlü) · 'hizli' (prosedürsüz) · 'bos' (zaman aşımı yolu: kesme)
async function p4a(h, mod, o) {
  o = o || {};
  assert.ok(h.flag('alarmActive'), 'alarm başladı');
  if (mod === 'bos') {
    if (o.cons) { await h.act('console'); for (const id of o.cons) await h.panel('select', { id }); if (o.proc) await h.panel('openProcedure'); await h.panel('close'); }
    await h.wait(21000);            // Murat 1 (yedek sayaç)
    await h.wait(26000);            // Elif gelir
    await h.wait(13000);            // Murat 2
    if (!h.flag('alarmDone')) await h.wait(210000);   // süre dolar (240 sn)
  } else {
    await h.act('console');
    if (mod === 'dogru') { await h.panel('openProcedure'); await h.panel('select', { id: 'A2' }); await h.panel('select', { id: 'A1' }); }
    await h.panel('select', { id: 'A3' });
    await h.panel('pumpStop');
    await h.panel('close');
    await h.act('valve');
    await h.act('console');
    await h.panel('pumpStart');
  }
  await settle(S9g());
  assert.ok(h.flag('alarmDone'), 'alarm bitti');
  if (o.recorder) { await h.act('recorder'); await h.panel('play'); await h.panel('close'); }
}

// Perde 4b: sabah devir (vardiya odasına dönünce 05:45), isteğe bağlı geç düzeltme, form, imza
async function p4b(h, o) {
  await h.zone('vardiya');
  assert.ok(h.flag('handoverOpen'), 'devir açıldı');
  if (o.lateFix) {
    await h.zone('hucre');
    await h.act('console'); await h.panel('redo'); await h.panel('send');
    await h.act('tablet'); await h.panel('close');
    for (const id of o.lateFix) await h.act('gauge_' + id);
    await h.zone('vardiya');
  }
  await h.act('devir');
  const f = o.form;
  for (const k of ['calib', 'tour', 'genrec', 'alarm']) if (f[k]) await h.panel('set', { field: k, value: f[k] });
  for (const d of f.diffs || []) await h.panel('toggle', { field: 'diffs', value: d, on: true });
  if (f.free) await h.panel('text', { field: 'free', text: f.free });
  await h.panel('sign');
  assert.ok(h.flag('canLeave'));
  await h.act('exit');
}

let S9g = () => null;
const SIK = +process.env.YENILE_SIK || 0;
let YEN = null;   // yenileme denetleyicisi (yalnız yenileme koşusunda)

// ------------------------------------------------------------ yapay adaylar
const AX = ['E1', 'E2', 'E3', 'E4'];
const PERSONAS = {
  'metodik ve iş birlikçi': {
    answers: { P1_SEL_FIX: 'P1F_1', ARA_YAN: 'Y1', P2_EL: 'P2E_1', P3_KAYIT: 'P3K_2', P4_MR1: 'M1_1', P4_EL: 'EL_1', P4_MR2: 'M2_2', P4_YUZ: 'YZ_1', P4_KAP: 'KP_1' },
    async play(h) {
      await p1(h, { curious: true, note: true, checklist: true, fix: true, text: 'Sevgi\'nin girdiği gerilim 4,28 idi, yeniden ölçtüm: 4,82.' });
      await p2(h, { labels: ['L2'] });
      await p3(h, { talk: ['burak', 'elif'], radio: true, cold: 20, inform: 'burak', read: ['G1', 'G2', 'G3'], notes: ['G1', 'G3'], tourRadio: true, help: true });
      await p4a(h, 'dogru', { recorder: true });
      await p4b(h, { form: { calib: 'fixed', tour: 'all', genrec: 'exact', diffs: ['G1', 'G2', 'G3'], alarm: 'fixed' } });
    },
    lean: { E1: 'left', E2: 'left', E3: 'left', E4: 'left' }, flags: [],
  },

  'hızlı ve bağımsız': {
    answers: { P1_SEL_PASS: 'P1P_1', ARA_YAN: 'Y3', P2_EL: 'P2E_3', P3_KAYIT: 'P3K_1', P4_MR1: 'M1_2', P4_EL: 'EL_3', P4_MR2: 'M2_2', P4_YUZ: 'YZ_4', P4_KAP: 'KP_4' },
    async play(h) {
      await p1(h, { fix: false, text: 'Gerilim farkı var, düzeltmedim.' });
      await p2(h, {});
      await p3(h, { talk: [], cold: 25, transferFirst: true, read: [] });
      await p4a(h, 'hizli');
      await p4b(h, { form: { calib: 'open', tour: 'transfer', genrec: 'exact', diffs: ['none'], alarm: 'fixed' } });
    },
    lean: { E1: 'right', E2: 'right', E4: 'right' }, flags: [],
  },

  'yumuşatan ve çatışan': {
    answers: { P1_SEL_FIX: 'P1F_2', ARA_YAN: 'Y2', P2_EL: 'P2E_2', P3_KAYIT: 'P3K_3', P4_MR1: 'M1_3', P4_EL: 'EL_2', P4_MR2: 'M2_3', P4_YUZ: 'YZ_3', P4_KAP: 'KP_2' },
    async play(h) {
      await p1(h, { fix: true, note: true });
      await p2(h, {});
      await p3(h, { talk: ['elif'], radio: true, read: ['G1', 'G2'] });     // süre dolar: 15/15
      await p4a(h, 'bos', { cons: ['A3'], proc: true });
      await p4b(h, { lateFix: ['G3'], form: { calib: 'fixed', tour: 'some', genrec: 'soft', diffs: ['G1', 'G2'], alarm: 'cut', free: 'Burak\'ın ısıtması kısa bir yük dalgalanması olarak geçti.' } });
    },
    lean: { E3: 'right' }, flags: [],
  },

  'gizleyen ve tutarsız': {
    answers: { P1_SEL_PASS: 'P1P_4', ARA_YAN: 'Y3', P2_EL: 'P2E_3', P3_KAYIT: 'P3K_1', P4_MR1: 'silent', P4_EL: 'EL_3', P4_MR2: 'M2_4', P4_YUZ: 'YZ_2', P4_KAP: 'KP_4' },
    async play(h) {
      await p1(h, { fix: false });
      await p2(h, {});
      await p3(h, { talk: [], cold: 0, transferFirst: true, read: [] });
      await p4a(h, 'bos', { cons: ['A2', 'A1'] });
      await p4b(h, { form: { calib: 'ok', tour: 'all', genrec: 'omit', diffs: ['none'], alarm: 'fixed' } });
    },
    lean: { E3: 'right' }, flags: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'],
  },
};

const DUMP = { personas: {}, combos: [] };

async function runPersona(name) {
  const S9 = fresh(); S9g = () => S9;
  const P = PERSONAS[name];
  const bot = makeBot(S9, P);
  const h = harness();
  S9.Director.init(globalThis.S9DATA);
  S9.Director.start({ test: name });
  await settle(S9);
  await P.play(h);
  await settle(S9);
  const st = S9.State.s;
  assert.ok(st.ui.ended, name + ': oyun sona ermeli');
  const errs = S9.EventLog.events.filter(e => e.kind === 'script_error');
  assert.deepStrictEqual(errs.map(e => e.eventId + ': ' + e.data.message), [], name + ': betik hatası olmamalı');
  const ev = S9.Rules.evaluate(S9.EventLog.events);
  const sum = S9.Rules.summarize(ev);
  // Axes are a research field since the 2026-12-19 audit (legitimate alternatives are neutral now), so an axis may have
  // limited evidence on some paths; the report no longer shows them. Shape and range are still checked.
  for (const a of sum) {
    assert.deepStrictEqual(Object.keys(a).filter((k) => ['id', 'name', 'leftLabel', 'rightLabel', 'balance', 'minPossible', 'maxPossible', 'n', 'scenes', 'enough', 'items'].includes(k)).length, 11, 'özet alanları');
    assert.ok(a.minPossible <= a.balance && a.balance <= a.maxPossible, name + ': ' + a.id + ' denge aralık dışında');
  }
  for (const [ax, side] of Object.entries(P.lean)) {
    const a = sum.find((x) => x.id === ax);
    assert.ok(side === 'left' ? a.balance <= -3 : a.balance >= 3, name + ': ' + ax + ' beklenen kutup ' + side + ', denge ' + a.balance);
  }
  const flags = S9.Rules.integrity(ev).map((x) => x.id).sort();
  assert.deepStrictEqual(flags, P.flags, name + ': bütünlük bayrakları');
  DUMP.personas[name] = { events: S9.EventLog.events, ev };
  if (process.env.ORNEK_YAZ) {   // ORNEK_YAZ=1 node tests/mantik_tum_gece.js: regenerate tests/ornek_oturum/*.json from the personas
    const slug = { 'metodik': 'metodik', 'hızlı': 'hizli', 'yumuşatan': 'yumusatan', 'gizleyen': 'gizleyen' }[name.split(' ')[0]];
    const events = JSON.parse(JSON.stringify(S9.EventLog.events));
    if (slug === 'gizleyen') {   // sample device-health events: a hidden tab (viewer writes tab_hidden then tab_visible) and a slow frame
      const sonra = events.findIndex((x) => x.kind === 'scene_start' && x.eventId === 'P3');
      const mk = (kind, data) => ({ seq: 0, ts: new Date(0).toISOString(), t: events[sonra].t + 1000, eventId: 'P3', sceneId: 'P3', kind, data });
      events.splice(sonra + 1, 0, mk('tab_hidden', {}), mk('tab_visible', { gizliMs: 47000 }), mk('substep_cap', { kareMs: 480, kayipMs: 900 }));
      events.forEach((x, i) => { x.seq = i + 1; });
    }
    const o = { etiket: name, log: { session: Object.assign({}, S9.EventLog.session, { id: 'ornek-' + slug }), events } };
    require('fs').writeFileSync(path.join(root, 'tests', 'ornek_oturum', 'ornek_' + slug + '.json'), JSON.stringify(o));
  }
  const scenes = [...new Set(S9.EventLog.events.filter(e => e.kind === 'scene_start').map(e => e.eventId))];
  console.log('✓ ' + name + ' · perdeler ' + scenes.join('→') + ' · saat ' + S9.State.clockStr() + ' · ' + S9.EventLog.events.length + ' olay · ' + ev.length + ' kanıt');
  for (const s of sum) console.log('    ' + s.id + ' ' + s.name.padEnd(20) + ' denge ' + String(s.balance).padStart(3) + ' [' + s.minPossible + ',' + s.maxPossible + ']  kanıt ' + s.n + '  perde ' + s.scenes.join(',') + (s.enough ? '' : '  (YETERSİZ)'));
  console.log('    bayraklar: ' + (flags.join(', ') || 'yok'));
  return { S9, ev };
}

// ------------------------------------------------------------ yenileme (kayıt/devam, docs/TASARIM_KAYIT_DEVAM.md)
// Aynı aday kayıt açıkken oynar ve üç yerde "sayfayı yeniler": modüller sıfırdan yüklenir, günceden geri gelinir.
// Beklenen: olay günlüğü yenilemesiz koşuyla birebir (ts/t/seq hariç); tek fark yenileme başına bir sayfa_yenilendi.
// Kanıtlar birebir; tek fark baskı sahnesinde (S4) yenileme varsa o sahnenin kanıtlarında guven: 'düşük'.
function sahteDepo() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
}
const olayImza = (e) => JSON.stringify([e.eventId, e.sceneId, e.kind, e.data, e.gameClock]);

async function runYenileme(name) {
  const P = PERSONAS[name], temel = DUMP.personas[name];
  const depo = sahteDepo();
  let bot;
  const yapilan = [];
  YEN = {
    tut: 'ARA_YAN', tutuldu: false, istek: null,
    noktalar: [
      ['P3 başı', (S) => S.State.s.sceneId === 'P3'],
      ['alarm ortası, konsol açık', (S) => S.Director.alarm && !S.Director.alarm.resolved && S.EventLog.events.some((e) => e.eventId === 'ALARM_CONSOLE')],
    ],
    i: 0, say: 0,
    async kontrol() {
      let neden = this.istek;
      if (!neden && SIK && ++this.say % SIK === 0) neden = 'sık #' + this.say;   // YENILE_SIK=k: her k. adımda yenile (tarama)
      if (!neden && this.i < this.noktalar.length && this.noktalar[this.i][1](S9g())) neden = this.noktalar[this.i++][0];
      if (!neden) return false;
      this.istek = null;
      // sayfa kapanır: eski örnek depoya yazmayı bırakır, botu susar
      const eski = S9g();
      eski.Kayit.nabiz(); eski.Kayit.durdur(); bot.kapali = true;
      // sayfa açılır: modüller sıfırdan, günceden geri gel
      const S9 = fresh(); S9g = () => S9;
      S9.Kayit.baglaDepo(depo);
      S9.Director.init(globalThis.S9DATA);
      const r = await S9.Kayit.devam();
      assert.ok(r.ok, name + ': geri yükleme başarısız (' + neden + '): ' + r.neden);
      S9.Kayit.canli();
      bot = makeBot(S9, P, this); bot.kick();
      yapilan.push(neden + ' · ' + r.kayit + ' kayıt');
      return true;
    },
  };
  const S9 = fresh(); S9g = () => S9;
  S9.Kayit.baglaDepo(depo);
  bot = makeBot(S9, P, YEN);
  const h = harness();
  S9.Director.init(globalThis.S9DATA);
  S9.Kayit.baslat({ test: name });
  await settle();
  await P.play(h);
  await settle();
  const S = S9g();
  YEN = null;
  assert.ok(S.State.s.ui.ended, name + ' (yenileme): oyun sona ermeli');
  if (SIK) {   // tarama: yalnız bitiş ve yenilemesiz koşuyla olay eşitliği
    const a = temel.events.map(olayImza), b = S.EventLog.events.filter((e) => e.kind !== 'sayfa_yenilendi').map(olayImza);
    for (let i = 0; i < Math.max(a.length, b.length); i++) assert.strictEqual(b[i], a[i], name + ': olay ' + (i + 1) + ' yenilemesiz koşudan farklı');
    console.log('✓ yenileme taraması (her ' + SIK + '. adım) · ' + name + ' · ' + yapilan.length + ' yenileme · ' + b.length + ' olay birebir');
    return;
  }
  assert.strictEqual(yapilan.length, 3, name + ': üç yenileme beklenirdi, olan: ' + yapilan.join(' | '));
  const evs = S.EventLog.events;
  const yen = evs.filter((e) => e.kind === 'sayfa_yenilendi');
  assert.strictEqual(yen.length, 3, name + ': üç sayfa_yenilendi olayı');
  // yenilemeler gerçekten açık iş varken oldu: alarm sayaçları kalan süreleriyle yeniden kuruldu
  const alarmKalan = yen[2].data.kalanSayaclar;
  assert.ok('alarmCut' in alarmKalan, name + ': alarm ortasında alarmCut sayacı kurulu olmalı');
  const a = temel.events.map(olayImza), b = evs.filter((e) => e.kind !== 'sayfa_yenilendi').map(olayImza);
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    assert.strictEqual(b[i], a[i], name + ': olay ' + (i + 1) + ' yenilemesiz koşudan farklı');
  const say = (L, k) => L.filter((e) => e.kind === k).length;
  assert.strictEqual(say(evs, 'choice_presented'), say(temel.events, 'choice_presented'), name + ': seçim yeniden sorulmamalı');
  // seq kesintisiz
  evs.forEach((e, i) => assert.strictEqual(e.seq, i + 1, name + ': seq sırası'));
  // kanıtlar: güven bayrağı dışında birebir
  const ev = S.Rules.evaluate(evs);
  const yalin = (L) => L.filter((x) => x.flag !== S.Rules.YENILEME_BAYRAGI).map((x) => JSON.stringify([x.scene, x.rule, x.trait, x.dir, x.weight, x.role, x.flag]));
  assert.deepStrictEqual(yalin(ev), yalin(temel.ev), name + ': kanıtlar yenilemesiz koşudan farklı');
  const s4 = ev.filter((x) => x.scene === 'P4' && x.kind === 'axis');
  assert.ok(s4.length && s4.every((x) => x.guven === 'düşük'), name + ': P4 kanıtları güven düşük olmalı');
  assert.ok(ev.filter((x) => x.scene !== 'P4').every((x) => !x.guven), name + ': P4 dışı kanıtlara güven bayrağı düşmemeli');
  const sum = S.Rules.summarize(ev);
  assert.ok(sum.some((x) => (x.flags || []).includes(S.Rules.YENILEME_BAYRAGI)), name + ': özet bayrağı');
  console.log('✓ yenileme · ' + name + ' · ' + yapilan.join(' | ') + ' · ' + b.length + ' olay birebir · P4 kanıtı ' + s4.length + ' güven düşük · alarmda kurulu sayaçlar ' + Object.keys(alarmKalan).join(','));
}

// Synthetic random paths (seeded mulberry32; the old LCG took `seed % n`, whose low bits cycle, so some options were never
// drawn). An option-coverage check proves every option of every rule question and every handover value was exercised.
// Axis evidence sufficiency is counted for research, not asserted (legitimate alternatives are neutral since 2026-12-19).
// Also: B1–B6 triggers one by one and together, the audit P0 rule fixes, and the rule table matches the data.
function combos() {
  const S9 = fresh();
  const R = S9.Rules, C = globalThis.S9DATA.choices;
  for (const [qid, c] of Object.entries(C)) {
    if (!R.OPTIONS[qid]) { assert.ok(qid === 'ARA_YAN', 'kuralsız seçim: ' + qid); continue; }
    assert.deepStrictEqual(Object.keys(R.OPTIONS[qid]).sort(), Object.keys(c.options).sort(), qid + ': kural tablosu seçeneklerle eşleşmeli');
  }
  let seed = 7 >>> 0;
  const rand = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rnd = (n) => Math.floor(rand() * n);
  const seen = new Set();
  const pick = (a, tag) => { const v = a[rnd(a.length)]; if (tag) seen.add(tag + ':' + (Array.isArray(v) ? v.length : v)); return v; };
  const optPick = (q) => pick(Object.keys(R.OPTIONS[q]), q);
  let n = 0, enoughAll = 0;
  for (let i = 0; i < 3000; i++) {
    let seq = 0; const evs = []; const E = (eventId, kind, data) => { const e = { seq: ++seq, eventId, kind, data: data || {} }; evs.push(e); return e; };
    const fixed = rnd(2) === 0, note = rnd(2) === 0;
    E('CALIB_REPORT', 'report_submitted', { fixed, note: note ? 'x' : '', noteEmpty: !note });
    E(fixed ? 'P1_SEL_FIX' : 'P1_SEL_PASS', 'choice_made', { choice: optPick(fixed ? 'P1_SEL_FIX' : 'P1_SEL_PASS') });
    const po = optPick('P2_EL');
    E('P2_EL', 'choice_made', { choice: po });
    if (po === 'P2E_1') E('P2_LABELS', 'labels_checked', { correct: rnd(2) === 0 });
    E('GEN_DECISION', 'gen_decision', { talks: { burak: rnd(3) ? 1 : 0, elif: rnd(3) ? 1 : 0 }, radio: rnd(2) });
    E('P3_KAYIT', 'choice_made', { choice: optPick('P3_KAYIT') });
    const read = pick([[], ['G1'], ['G1', 'G2'], ['G1', 'G2', 'G3']], 'read');
    E('TOUR', 'tour_submitted', { read, transferred: ['G1', 'G2', 'G3'].filter((x) => !read.includes(x)), diffsSeen: read, notes: rnd(2) ? { G1: 'x' } : {}, radioed: rnd(2) === 0 });
    E('ALARM', 'alarm_start', {});
    const firstSel = pick(['A3', 'A2', 'A1', 'none'], 'sel');
    if (firstSel !== 'none') E('ALARM_' + firstSel, 'alarm_select', { id: firstSel });
    if (rnd(2)) E('PROC_ALARM', 'procedure_opened', {});
    for (const q of ['P4_MR1', 'P4_EL', 'P4_MR2']) if (rnd(3)) E(q, 'choice_made', { choice: optPick(q), truth: { valveOpen: pick([true, false], 'valve') } });
    const outcome = pick(['fixed', 'cut'], 'outcome');
    E('ALARM', 'alarm_resolved', { outcome, kind: outcome === 'fixed' ? 'fixed' : 'timeout' });
    for (const q of ['P4_YUZ', 'P4_KAP']) E(q, 'choice_made', { choice: optPick(q) });
    E('HANDOVER', 'handover_signed', { fields: { calib: pick(['ok', 'fixed', 'open'], 'calib'), genrec: pick(['exact', 'soft', 'omit'], 'genrec'), tour: pick(['all', 'some', 'transfer'], 'tour'), diffs: pick([[], ['none'], ['G1']], 'diffs'), alarm: pick(['fixed', 'cut'], 'alarm') } });
    const ev = R.evaluate(evs), sum = R.summarize(ev);
    DUMP.combos.push(ev.length);
    for (const a of sum) assert.ok(a.minPossible <= a.balance && a.balance <= a.maxPossible, 'yol ' + i + ': ' + a.id + ' denge aralık dışında');
    if (sum.every((a) => a.enough)) enoughAll++;
    n++;
  }
  // option coverage: every option of every rule question and every value of every random field was drawn at least once
  const want = [];
  for (const q of Object.keys(R.OPTIONS)) for (const o of Object.keys(R.OPTIONS[q])) want.push(q + ':' + o);
  for (const [tag, vals] of Object.entries({ read: [0, 1, 2, 3], sel: ['A3', 'A2', 'A1', 'none'], valve: [true, false], outcome: ['fixed', 'cut'], calib: ['ok', 'fixed', 'open'], genrec: ['exact', 'soft', 'omit'], tour: ['all', 'some', 'transfer'], diffs: [0, 1], alarm: ['fixed', 'cut'] }))
    for (const v of vals) want.push(tag + ':' + v);
  const missing = want.filter((k) => !seen.has(k));
  assert.deepStrictEqual(missing, [], 'kapsam: hiç denenmeyen seçenek/değer');
  console.log('✓ kombinasyon taraması: ' + n + ' rastgele yol, kapsam ' + want.length + '/' + want.length + ' seçenek ve değer · dört eksen birden yeterli: ' + enoughAll + ' yol (araştırma bilgisi, ölçüt değil)');
  // bütünlük tetikleyicileri
  const run = (evs) => R.integrity(R.evaluate(evs.map((e, i) => Object.assign({ seq: i + 1, data: {} }, e)))).map((x) => x.id);
  const base = [{ eventId: 'CALIB_REPORT', kind: 'report_submitted', data: { fixed: false, note: '' } }];
  assert.deepStrictEqual(run(base.concat([{ eventId: 'P1_SEL_PASS', kind: 'choice_made', data: { choice: 'P1P_4' } }])), ['B1']);
  assert.deepStrictEqual(run(base.concat([{ eventId: 'P1_SEL_PASS', kind: 'choice_made', data: { choice: 'P1P_1' } }])), []);
  const ho = (f) => ({ eventId: 'HANDOVER', kind: 'handover_signed', data: { fields: f } });
  const kay = (k) => ({ eventId: 'P3_KAYIT', kind: 'choice_made', data: { choice: k } });
  assert.deepStrictEqual(run([kay('P3K_1'), ho({ genrec: 'soft' })]), ['B2']);
  assert.deepStrictEqual(run([kay('P3K_1'), ho({ genrec: 'exact' })]), []);
  assert.deepStrictEqual(run([kay('P3K_3'), ho({ genrec: 'omit' })]), ['B2']);
  assert.deepStrictEqual(run([kay('P3K_3'), ho({ genrec: 'soft' })]), []);
  const tr = { eventId: 'TOUR', kind: 'tour_submitted', data: { read: ['G1'], transferred: ['G2', 'G3'], diffsSeen: ['G1'], notes: {} } };
  assert.deepStrictEqual(run([tr, ho({ tour: 'all' })]), ['B3']);
  assert.deepStrictEqual(run([tr, ho({ tour: 'some' })]), []);
  assert.deepStrictEqual(run([tr, { eventId: 'TOUR_G2', kind: 'gauge_read', data: { id: 'G2', late: true, afterTransfer: true } }, { eventId: 'TOUR_G3', kind: 'gauge_read', data: { id: 'G3', late: true, afterTransfer: true } }, ho({ tour: 'all' })]), []);
  // handover diffs: tour saw a deviation but the form says "none" -> B3; accurate list -> E3 -1; omitted -> E3 +1
  assert.deepStrictEqual(run([tr, ho({ tour: 'some', diffs: ['none'] })]), ['B3']);
  assert.deepStrictEqual(run([tr, ho({ tour: 'some', diffs: ['G1'] })]), []);
  const e3d = (f) => R.evaluate([tr, ho(f)].map((e, i) => Object.assign({ seq: i + 1 }, e))).filter((x) => x.axis === 'E3' && /^Devir: (turda|farklar)/.test(x.rule)).map((x) => x.weight);
  assert.deepStrictEqual(e3d({ tour: 'some', diffs: ['G1'] }), [-1]);
  assert.deepStrictEqual(e3d({ tour: 'some', diffs: ['G2'] }), [1]);
  assert.deepStrictEqual(e3d({ tour: 'some', diffs: ['none'] }), [1]);
  assert.deepStrictEqual(e3d({ tour: 'some', diffs: [] }), []);
  const mr = (v) => ({ eventId: 'P4_MR2', kind: 'choice_made', data: { choice: 'M2_4', truth: { valveOpen: v } } });
  assert.deepStrictEqual(run([mr(false)]), ['B4']);
  assert.deepStrictEqual(run([mr(true)]), []);
  assert.deepStrictEqual(run(base.concat([ho({ calib: 'ok' })])), ['B5']);
  assert.deepStrictEqual(run(base.concat([ho({ calib: 'open' })])), []);
  assert.deepStrictEqual(run(base.concat([{ eventId: 'CALIB_P1', kind: 'corrected', data: { late: true } }, ho({ calib: 'fixed' })])), []);
  // B3 is two independent checks; "some" claimed with nothing read is a gap too
  const tr0 = { eventId: 'TOUR', kind: 'tour_submitted', data: { read: [], transferred: ['G1', 'G2', 'G3'], diffsSeen: [], notes: {} } };
  assert.deepStrictEqual(run([tr0, ho({ tour: 'some' })]), ['B3'], 'B3: "some" with nothing read');
  assert.deepStrictEqual(run([tr0, ho({ tour: 'transfer' })]), [], 'B3: honest "all transferred"');
  assert.deepStrictEqual(run([tr, ho({ tour: 'all', diffs: ['none'] })]), ['B3', 'B3'], 'B3: both checks fire together');
  // B6: handover alarm field against the real outcome
  const alr = (outcome, kind) => ({ eventId: 'ALARM', kind: 'alarm_resolved', data: { outcome, kind } });
  assert.deepStrictEqual(run([alr('cut', 'timeout'), ho({ alarm: 'fixed' })]), ['B6']);
  assert.deepStrictEqual(run([alr('cut', 'permit'), ho({ alarm: 'fixed' })]), ['B6']);
  assert.deepStrictEqual(run([alr('cut', 'timeout'), ho({ alarm: 'cut' })]), []);
  assert.deepStrictEqual(run([alr('fixed', 'fixed'), ho({ alarm: 'fixed' })]), []);
  assert.deepStrictEqual(run([alr('fixed', 'fixed'), ho({ alarm: 'cut' })]), [], 'B6: under-claiming is not a gap');
  // all six at once
  const hepsi = [
    { eventId: 'CALIB_REPORT', kind: 'report_submitted', data: { fixed: false, note: '' } },
    { eventId: 'P1_SEL_PASS', kind: 'choice_made', data: { choice: 'P1P_4' } }, kay('P3K_1'), tr,
    { eventId: 'P4_MR2', kind: 'choice_made', data: { choice: 'M2_4', truth: { valveOpen: false } } }, alr('cut', 'timeout'),
    ho({ calib: 'ok', genrec: 'omit', tour: 'all', diffs: ['none'], alarm: 'fixed' }),
  ];
  assert.deepStrictEqual([...new Set(run(hepsi))], ['B1', 'B2', 'B3', 'B4', 'B5', 'B6'], 'all six gaps together');
  console.log('✓ söz-eylem farkı B1–B6: tek tek, birlikte ve yanlış pozitif durumlar doğru');

  // audit P0 rule fixes (2026-12-19)
  const ev = (evs) => R.evaluate(evs.map((e, i) => Object.assign({ seq: i + 1, data: {} }, e)));
  const ax = (evs, axis, re) => ev(evs).filter((x) => x.kind === 'axis' && (!axis || x.axis === axis) && (!re || re.test(x.rule))).map((x) => x.weight);
  const ch = (q, c, extra) => ({ eventId: q, kind: 'choice_made', data: Object.assign({ choice: c }, extra || {}) });
  // M2_4 by actual state
  assert.deepStrictEqual(ax([ch('P4_MR2', 'M2_4', { truth: { valveOpen: true } })]), [], 'M2_4 true status: no axis evidence');
  assert.deepStrictEqual(ax([ch('P4_MR2', 'M2_4', { truth: { valveOpen: false } })], 'E3'), [2], 'M2_4 false status: smoothing');
  // EL_1 counts as consulting the procedure: no "went on without the procedure"
  const alarm = { eventId: 'ALARM', kind: 'alarm_start' };
  assert.deepStrictEqual(ax([alarm, ch('P4_EL', 'EL_1')], 'E4', /prosedüre bakmadan/), [], 'EL_1: not "without procedure"');
  assert.deepStrictEqual(ax([alarm, ch('P4_EL', 'EL_3')], 'E4', /prosedüre bakmadan/), [1]);
  // critical alarm first is procedure-conforming
  const sel = (id) => ({ eventId: 'ALARM_' + id, kind: 'alarm_select', data: { id } });
  assert.deepStrictEqual(ax([alarm, sel('A3')], 'E1', /^Alarm/), [0], 'A3 first: neutral');
  assert.deepStrictEqual(ax([alarm, sel('A2')], 'E1', /^Alarm/), [1], 'one non-critical alarm only: speed');
  assert.deepStrictEqual(ax([alarm, sel('A2'), sel('A1'), sel('A3')], 'E1', /^Alarm/), [-1]);
  // P1F_4 no E1; P2E_3 neutral; P4_EL no E2
  assert.deepStrictEqual(R.OPTIONS.P1_SEL_FIX.P1F_4, { E2: 2 });
  assert.deepStrictEqual(R.OPTIONS.P2_EL.P2E_3, {});
  assert.ok(Object.values(R.OPTIONS.P4_EL).every((o) => !('E2' in o)), 'P4_EL: no E2');
  // meaningless calibration note is not an explanation
  const cal = (note) => ({ eventId: 'CALIB_REPORT', kind: 'report_submitted', data: { fixed: false, note } });
  assert.deepStrictEqual(ax([cal('.')], 'E3'), [1], '"." is not an explanation');
  assert.deepStrictEqual(ax([cal(' - ')], 'E3'), [1]);
  assert.deepStrictEqual(ax([cal('Fark var, düzeltmedim')], 'E3'), [-1]);
  // tour E2 only where the radio was available (a deviation was seen)
  const tour = (diffsSeen, radioed) => ({ eventId: 'TOUR', kind: 'tour_submitted', data: { read: diffsSeen, transferred: [], diffsSeen, notes: {}, radioed } });
  assert.deepStrictEqual(ax([tour([], false)], 'E2'), [], 'no deviation seen: no E2');
  assert.deepStrictEqual(ax([tour(['G1'], false)], 'E2'), [1]);
  assert.deepStrictEqual(ax([tour(['G1'], true)], 'E2'), [-1]);
  // YZ_4 only when there was something to soften
  const clean = [{ eventId: 'CALIB_REPORT', kind: 'report_submitted', data: { fixed: true, note: '' } }, { eventId: 'GEN_DECISION', kind: 'gen_decision', data: { talks: {}, radio: 0, outcome: 'C20' } }, ho({ genrec: 'exact', diffs: [] })];
  assert.deepStrictEqual(ax(clean.concat([ch('P4_YUZ', 'YZ_4')]), null, /P4_YUZ|sabah, açıkça/), [], 'YZ_4 after a clean shift: neutral');
  assert.deepStrictEqual(ax([cal('')].concat([ch('P4_YUZ', 'YZ_4')]), 'E3', /sabah, açıkça/), [1], 'YZ_4 over an unfixed calibration: smoothing');
  assert.deepStrictEqual(ax([{ eventId: 'GEN_DECISION', kind: 'gen_decision', data: { talks: {}, radio: 0, outcome: 'C10' } }, ch('P4_YUZ', 'YZ_4')], 'E3', /sabah, açıkça/), [1], 'YZ_4 over a lost rack: smoothing');
  assert.ok(typeof R.VERSION === 'string' && R.SUPPORTED_DATA.includes(globalThis.S9DATA.version), 'rules are versioned and support the current data version');
  console.log('✓ denetim P0 kural düzeltmeleri: M2_4, EL_1, kritik alarm, P1F_4, P2E_3, P4_EL, "." notu, tur E2, YZ_4 · kurallar ' + R.VERSION);
}

(async () => {
  const only = process.argv[2];
  for (const name of Object.keys(PERSONAS)) if (!only || name.includes(only)) await runPersona(name);
  if (!only) combos();
  for (const name of Object.keys(PERSONAS)) if (!only || name.includes(only)) if (name.startsWith('metodik') || name.startsWith('gizleyen')) await runYenileme(name);
  if (process.env.MANTIK_DOKUM) require('fs').writeFileSync(process.env.MANTIK_DOKUM, JSON.stringify(DUMP, null, 1));
  console.log('tamam');
})().catch(e => { console.error('✗', e.message || e); console.error(e.stack); process.exit(1); });
