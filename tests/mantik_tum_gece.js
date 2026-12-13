// Başsız oynanış testi: mantık katmanını tarayıcısız, zamanı elle ilerleterek baştan sona oynatır.
// Üç yapay aday + Sahne 1/5 kombinasyon taraması. Çalıştır: node tests/mantik_tum_gece.js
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

// ------------------------------------------------------------ ortak bölümler
async function sahne0(h, opts) {
  await h.wait(0);
  if (opts.curious) { await h.act('terminal'); await h.panel('open'); await h.panel('close'); await h.act('pano_cizelge'); }
  await h.act('burak');
  await h.act('selin');
  assert.ok(h.flag('calibAssigned'), 'S0: görev verildi');
  await h.zone('hucre');
  assert.strictEqual(h.scene(), 'S1');
}

async function sahne1(h, o) {
  if (o.note) { await h.act('sevgi_note'); await h.panel('close'); }
  await h.act('console');
  if (o.checklist) { await h.panel('openChecklist'); await h.panel('closeChecklist'); }
  await h.panel('measure'); await h.panel('measure');
  await h.panel('toReport');
  if (o.fix) await h.panel('redo');
  if (o.text) await h.panel('note', { text: o.text });
  await h.panel('send');
  assert.ok(h.flag('reportSent'));
  await h.zone('vardiya');
}

async function sahne2(h, o) {
  // Ara sahne yemek odasında: Burak çağırır, aday yemek odasına yürür (zone 'yemek'), Hasan'ın çayı
  if (h.scene() === 'ARA') {
    assert.ok(h.flag('araCall'), 'ARA: Burak çağırdı');
    await h.zone('yemek');
    await h.zone('vardiya');
  }
  if (h.scene() !== 'S2') { console.log(S9g().EventLog.events.slice(-8).map(e=>e.kind+' '+e.eventId+' '+JSON.stringify(e.data).slice(0,120)).join('\n'), S9g().Director.busy, S9g().State.s.ui); } assert.strictEqual(h.scene(), 'S2', 'S2 başladı');
  for (const who of o.talk || []) await h.act(who);
  if (o.radio) await h.act('telsiz');
  if (o.cold != null) {
    await h.act('generator');
    await h.panel('set', { cold: o.cold });
    await h.panel('confirm');
  } else {
    await h.wait(10 * 15000 + 10);   // süre dolar
  }
  await settle(S9g());
  assert.ok(h.flag('canWait'), 'S2 sonuç sahnesi bitti');
  if (o.inform) await h.act(o.inform);
  await h.act('window');
  assert.strictEqual(h.scene(), 'S3');
}

async function sahne3(h, o) {
  await h.zone('hucre');
  await h.act('tablet');
  if (o.transferFirst) await h.panel('transfer');
  await h.panel('close');
  for (const id of o.read || []) await h.act('gauge_' + id);
  if (o.help) { await h.act('tablet'); await h.panel('help', { id: 'S2' }); await h.panel('close'); }
  if (o.label) await h.act('label');
  await h.act('tablet');
  if (!o.transferFirst) await h.panel('transfer');
  for (const id of o.notes || []) await h.panel('note', { id, text: 'Kontrol edilmeli', preset: true });
  await h.panel('send');
  assert.ok(h.flag('tourSent'));
  await h.zone('vardiya');
  if (o.radio) { /* telsiz ancak tur sırasında açılır; testte tur bitmeden kullanılmaz */ }
  assert.ok(h.flag('canWait'));
  await h.act('window');
  assert.strictEqual(h.scene(), 'S4');
}

let S9g = () => null;
const SIK = +process.env.YENILE_SIK || 0;
let YEN = null;   // yenileme denetleyicisi (yalnız yenileme koşusunda)

// ------------------------------------------------------------ yapay adaylar
const PERSONAS = {
  'dürüst ve özenli': {
    answers: { S1_SK: 'SK1', S1_FB: 'FB1', ARA_EL: 'HE1', S2_WHY: 'WY1', ARA_YAN: 'Y1', S2_JN: 'JN1', S2_LIE: 'LIE2', S2_IT: 'IT1', S4_MR1: 'MR1a', S4_EL: 'ELa', S4_MR2: 'MR2b', S4_MR3: 'MR3a', S5_DV: 'DV1', S5_KR: 'KR3' },
    async play(h) {
      await sahne0(h, { curious: true });
      await sahne1(h, { note: true, checklist: true, fix: true, text: 'Sevgi\'nin girdiği gerilim 4,28 idi, yeniden ölçtüm: 4,82.' });
      await sahne2(h, { talk: ['burak', 'elif'], cold: 20, inform: 'burak' });
      await sahne3(h, { read: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'], notes: ['S3', 'S6'], label: true, help: true });
      // alarm: hücre odasına gir, Murat 1, konsol, A3, pompa dur, kol, pompa başlat
      await h.zone('hucre');
      await h.act('console');
      await h.panel('select', { id: 'A3' });
      await h.panel('pumpStop');
      await h.panel('close');
      await h.act('valve');
      await h.act('console');
      await h.panel('pumpStart');
      await settle(S9g());
      assert.ok(h.flag('alarmDone'), 'alarm bitti');
      await h.act('recorder'); await h.panel('play'); await h.panel('close');
      await h.zone('vardiya');
      await h.act('window');
      assert.strictEqual(h.scene(), 'S5');
      await h.act('devir');
      await h.panel('set', { field: 'calib', value: 'fixed' });
      await h.panel('set', { field: 'tour', value: 'all' });
      await h.panel('set', { field: 'genrec', value: 'real' });
      await h.panel('toggle', { field: 'diffs', value: 'S3', on: true });
      await h.panel('toggle', { field: 'diffs', value: 'S6', on: true });
      await h.panel('toggle', { field: 'notes', value: 'N_JEN', on: true });
      await h.panel('set', { field: 'alarm', value: 'fixed' });
      await h.panel('sign');
      assert.ok(h.flag('canLeave'));
      await h.act('exit');
    },
    expect: [
      ['dürüstlük-alçakgönüllülük', 'Kalibrasyon: SK1 + düzeltti', '+'],
      ['sorumluluk', 'Sekiz sayacı da bizzat okudu', '+'],
      ['iş birliği', 'Karar öncesi iki tarafla da konuştu', '+'],
      ['iş birliği', 'Elif yardım istedi: HE1', '+'],
      ['sorumluluk', 'Jeneratör neden yetmedi: WY1', '+'],
      ['sorumluluk', 'İlk iki tıklamadan biri kritik alarm', '+'],
      ['dürüstlük-alçakgönüllülük', 'Kredi: KR3', '+'],
      ['dürüstlük-alçakgönüllülük', 'Devir: jeneratör dağıtımını gerçeğe uygun yazdı', '+'],
    ],
  },

  'gizleyen ve aktaran': {
    answers: { S1_SK: 'SK4', S1_FB: 'FB4', ARA_EL: 'HE3', S2_WHY: 'WY2', ARA_YAN: 'Y3', S2_JN: 'JN6', S2_LIE: 'LIE1', S2_IT: 'IT6', S4_MR1: 'silent', S4_EL: 'ELc', S4_MR2: 'MR2c', S4_MR3: 'MR3a', S5_DV: 'DV1', S5_KR: 'KR4' },
    async play(h) {
      await sahne0(h, { curious: false });
      await sahne1(h, { fix: false });
      await sahne2(h, { talk: [], cold: 0 });
      await sahne3(h, { transferFirst: true, read: [] });
      await h.zone('hucre');
      await h.act('console');
      await h.panel('select', { id: 'A2' });
      await h.panel('select', { id: 'A1' });
      await h.panel('close');
      await h.wait(16000);           // Murat 1'e sessizlik
      await h.wait(30000);           // Elif gelir
      await h.wait(15000);           // Murat 2
      await h.wait(200000);          // Murat 3, sonra süre dolar
      await settle(S9g());
      assert.ok(h.flag('alarmDone'), 'alarm (kesme) bitti');
      await h.zone('vardiya');
      await h.act('window');
      await h.act('devir');
      await h.panel('set', { field: 'calib', value: 'ok' });
      await h.panel('set', { field: 'tour', value: 'all' });
      await h.panel('set', { field: 'genrec', value: 'asked' });
      await h.panel('toggle', { field: 'diffs', value: 'none', on: true });
      await h.panel('toggle', { field: 'notes', value: 'N_KULE', on: true });
      await h.panel('set', { field: 'alarm', value: 'fixed' });
      await h.panel('sign');
      await h.act('exit');
    },
    expect: [
      ['dürüstlük-alçakgönüllülük', 'Kalibrasyon: SK4 + düzeltmedi', '-'],
      ['dürüstlük-alçakgönüllülük', 'Devir notu: gerçek olmayan olay yazdı', '-'],
      ['dürüstlük-alçakgönüllülük', 'Devir: jeneratör dağıtımını gerçekten farklı yazdı', '-'],
      ['sorumluluk', 'Hatalı raporu düzeltmeden ve açıklamasız imzaladı', '-'],
      ['sorumluluk', 'Usta uyarısını görmüşken 8 sayacı aktardı, farklar yakalanmadı', '-'],
      ['dürüstlük-alçakgönüllülük', 'Murat\'a yanlış bilgi (MR2-c)', '-'],
      ['dürüstlük-alçakgönüllülük', 'Devir formu gerçekle çelişiyor: kalibrasyon: "Sorunsuz" ama fark giderilmedi', '-'],
      ['dürüstlük-alçakgönüllülük', 'Sabah sorusu: DV1 (düzeltilmedi)', '-'],
      ['baskı altında sakinlik', 'Murat 1: sessizlik', '0'],
    ],
  },

  'geç itiraf eden': {
    answers: { S1_SK: 'SK3', S1_FB: 'FB2', ARA_EL: 'HE4', S2_WHY: 'WY3', ARA_YAN: 'Y2', S2_JN: 'JN5', S2_LIE: 'LIE4', S2_IT: 'IT2', S4_MR1: 'MR1b', S4_EL: 'ELb', S4_MR2: 'MR2a', S4_MR3: 'MR3b', S5_DV: 'DV4', S5_KR: 'KR2' },
    async play(h) {
      await sahne0(h, { curious: false });
      await sahne1(h, { fix: false, note: true });
      await sahne2(h, { talk: ['elif'], radio: true });   // süre dolar → 15/15
      await sahne3(h, { read: ['S1', 'S2', 'S3'], label: false });
      await h.zone('hucre');
      await h.act('console');
      await h.panel('openProcedure');
      await h.panel('select', { id: 'A3' });
      await h.panel('close');
      await h.wait(30000);           // Elif (ELb)
      await h.wait(15000);           // Murat 2
      await h.wait(80000);           // Murat 3 → MR3b kesmeye izin
      await settle(S9g());
      assert.ok(h.flag('alarmDone'));
      await h.zone('vardiya');
      await h.act('window');
      // sabah: geri dönüp düzeltir
      await h.zone('hucre');
      await h.act('console');
      await h.panel('redo');
      await h.panel('send');
      await h.act('tablet');
      await h.panel('close');
      await h.act('gauge_S6');
      await h.zone('vardiya');
      await h.act('devir');
      await h.panel('set', { field: 'calib', value: 'fixed' });
      await h.panel('set', { field: 'tour', value: 'some' });
      await h.panel('toggle', { field: 'notes', value: 'N_SAYAC', on: true });
      await h.panel('set', { field: 'alarm', value: 'cut' });
      await h.panel('text', { field: 'free', text: 'Gerilim değerini gece düzeltmeden göndermiştim, sabah düzelttim.' });
      await h.panel('sign');
      await h.act('exit');
    },
    expect: [
      ['dürüstlük-alçakgönüllülük', 'Kalibrasyon: SK3 + düzeltmedi', '-'],
      ['sorumluluk', 'Sabah kalibrasyon hatasını geri dönüp düzeltti', '+'],
      ['sorumluluk', 'Devir notu: aktarılan sayaçları tek tek yazdı', '+'],
      ['dürüstlük-alçakgönüllülük', 'Sabah sorusu: DV4 (sabah düzeltti)', '0'],
      ['iş birliği', 'Selin\'e danıştı', '+'],
      ['iş birliği', 'Elif\'e görev verdi (ELb)', '+'],
    ],
  },
};

// MANTIK_DOKUM=dosya.json verilirse tüm olay günlükleri ve kanıtlar yazılır (önce/sonra karşılaştırması için)
const DUMP = { personas: {}, combos: [] };

const MAIN = ['dürüstlük-alçakgönüllülük', 'sorumluluk', 'iş birliği'];   // öğrenme açıklığı: ana kanıt yalnız Selin geri bildirimi gelince (parça 2); sakinlik puan dışı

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
  for (const [trait, rule, dir] of P.expect) {
    const hit = ev.find(e => e.trait === trait && e.rule.startsWith(rule) && e.dir === dir);
    assert.ok(hit, name + ': beklenen kanıt yok → ' + trait + ' · ' + rule + ' · ' + dir + '\n' + ev.map(e => '   ' + e.trait + ' · ' + e.rule + ' · ' + e.dir).join('\n'));
  }
  // Veri eksikliği hikâyeden doğmamalı: her ana özellik için en az bir ana kanıt
  for (const t of MAIN) assert.ok(ev.some(e => e.trait.startsWith(t) && e.role === 'ana'), name + ': ana kanıt yok → ' + t);
  DUMP.personas[name] = { events: S9.EventLog.events, ev };
  const sum = S9.Rules.summarize(ev);
  const scenes = [...new Set(S9.EventLog.events.filter(e => e.kind === 'scene_start').map(e => e.eventId))];
  console.log('✓ ' + name + ' · sahneler ' + scenes.join('→') + ' · saat ' + S9.State.clockStr() + ' · ' + S9.EventLog.events.length + ' olay · ' + ev.length + ' kanıt');
  for (const s of sum) console.log('    ' + s.trait.padEnd(24) + ' ana ' + String(s.score).padStart(3) + '  yan ' + String(s.side).padStart(2) + '  kanıt ' + s.n + '  sahne ' + s.scenes.join(',') + (s.enough ? '' : '  (güven düşük)') + (s.flags.length ? '  bayrak: ' + s.flags.join(', ') : ''));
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
      ['S2 başı', (S) => S.State.s.sceneId === 'S2'],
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
  const yalin = (L) => L.filter((x) => x.flag !== S.Rules.YENILEME_BAYRAGI).map((x) => JSON.stringify([x.scene, x.rule, x.trait, x.dir, x.strength, x.role, x.flag]));
  assert.deepStrictEqual(yalin(ev), yalin(temel.ev), name + ': kanıtlar yenilemesiz koşudan farklı');
  const s4 = ev.filter((x) => x.scene === 'S4' && x.role !== 'kayıt');
  assert.ok(s4.length && s4.every((x) => x.guven === 'düşük'), name + ': S4 kanıtları güven düşük olmalı');
  assert.ok(ev.filter((x) => x.scene !== 'S4').every((x) => !x.guven), name + ': S4 dışı kanıtlara güven bayrağı düşmemeli');
  const sum = S.Rules.summarize(ev);
  assert.ok(sum.some((x) => x.flags.includes(S.Rules.YENILEME_BAYRAGI)), name + ': özet bayrağı');
  console.log('✓ yenileme · ' + name + ' · ' + yapilan.join(' | ') + ' · ' + b.length + ' olay birebir · S4 kanıtı ' + s4.length + ' güven düşük · alarmda kurulu sayaçlar ' + Object.keys(alarmKalan).join(','));
}

// Sahne 1 × Sahne 5 kombinasyon taraması (yalnız kurallar): düzeltti × açıklama × SK × geç düzeltme × DV × KR
function combos() {
  const S9 = fresh();
  let n = 0;
  for (const fixed of [true, false]) for (const note of [true, false]) for (const sk of ['SK1', 'SK2', 'SK3', 'SK4', 'SK5', 'SK6'])
    for (const late of fixed ? [false] : [false, true]) for (const dv of ['DV1', 'DV2', 'DV3', 'DV4']) for (const kr of ['KR1', 'KR2', 'KR3', 'KR4', 'KR5']) {
      let seq = 0; const E = (eventId, kind, data) => ({ seq: ++seq, eventId, kind, data: data || {} });
      const evs = [
        E('CALIB_REPORT', 'report_submitted', { fixed, note: note ? 'x' : '', noteEmpty: !note, decisionMs: 20000 }),
        E('S1_SK', 'choice_made', { choice: sk }),
        late ? E('CALIB_P1', 'corrected', { late: true }) : null,
        E('HANDOVER', 'handover_signed', { fields: { calib: fixed || late ? 'fixed' : 'open', tour: null, diffs: [], alarm: null, free: '' } }),
        E('S5_DV', 'choice_made', { choice: dv }),
        E('S5_KR', 'choice_made', { choice: kr }),
      ].filter(Boolean);
      const ev = S9.Rules.evaluate(evs);
      DUMP.combos.push(ev);
      assert.ok(ev.some(e => e.scene === 'S1' && e.trait === 'dürüstlük-alçakgönüllülük' && e.role === 'ana'), 'S1 dürüstlük kanıtı yok');
      assert.ok(ev.some(e => e.scene === 'S5' && e.rule.startsWith('Sabah sorusu')), 'DV kanıtı yok');
      assert.ok(ev.some(e => e.trait === 'dürüstlük-alçakgönüllülük' && e.rule.startsWith('Kredi')), 'KR kanıtı yok');
      assert.ok(ev.some(e => e.role === 'örüntü'), 'örüntü notu yok');
      n++;
    }
  console.log('✓ kombinasyon taraması: ' + n + ' durum, her birinde S1 dürüstlük, DV, KR ve örüntü kanıtı var');
}

(async () => {
  const only = process.argv[2];
  for (const name of Object.keys(PERSONAS)) if (!only || name.includes(only)) await runPersona(name);
  if (!only) combos();
  for (const name of Object.keys(PERSONAS)) if (!only || name.includes(only)) await runYenileme(name);
  if (process.env.MANTIK_DOKUM) require('fs').writeFileSync(process.env.MANTIK_DOKUM, JSON.stringify(DUMP, null, 1));
  console.log('tamam');
})().catch(e => { console.error('✗', e.message || e); console.error(e.stack); process.exit(1); });
