// Geliştirici paneli (F9 ya da ?dev=1): hikâye durumu, olay günlüğü, kanıtlar, kare süresi, günlük indirme.
// Puanlamayı (S9.Rules) tarayıcıda okuyan TEK dosya. Yalnız geliştirme girişinde (index.html) ve İK'nın
// tek dosya yedeğinde yüklenir; site paketine (adaya giden) girmez: tools/build.py PAKET_DISI.
// Presenter panel olmadan da çalışır: V.dev yalnız bu dosya yüklenince açılabilir.
(function (S9) {
  'use strict';
  const V = S9.View, State = S9.State;
  const yuzdelik = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

  V.dev = /[?&]dev=1/.test(location.search);
  S9.EkipAraclari = true;   // team-only tools in the Esc menu (Baştan başla); this file never ships to candidates
  // ?yeni=1: yarım oturumu silip baştan başla (yalnız geliştirme; site paketinde bu dosya yok)
  if (/[?&]yeni=1/.test(location.search)) try { ['sinyal09.kayit', 'sinyal09.gunce', 'sinyal09.olaylar', 'sinyal09.konum'].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* depo kapalı */ }

  // presenter her karede çağırır (yalnız panel açıkken): kare aralığı ve karenin iş süresi, son 120 kare
  V.devKare = function (ham, isMs) {
    const K = V.kare || (V.kare = { aralik: [], cizim: [], i: 0 });
    K.aralik[K.i] = ham; K.cizim[K.i] = isMs; K.i = (K.i + 1) % 120;
  };

  V.toggleDev = function () {
    const el = document.getElementById('dev'); if (!el) return;
    V.dev = !V.dev; el.classList.toggle('hidden', !V.dev); if (V.dev) V.renderDev();
  };

  // 50 ms üstü kareler alt adıma bölünür; ALT_SINIR × 50 ms üstü kareler (≈2,5 FPS altı) yine kırpılır (oyun saati yavaşlar)
  function karePanel() {
    const K = V.kare; if (!K || !K.aralik.length) return '<h4>Kare süresi</h4><pre>ölçülüyor…</pre>';
    const { ADIM, ALT_SINIR } = V.KARE_SINIR;
    const ort = K.aralik.reduce((s, v) => s + v, 0) / K.aralik.length;
    const bol = K.aralik.filter(v => v > ADIM * 1000).length / K.aralik.length, kirp = K.aralik.filter(v => v > ALT_SINIR * ADIM * 1000).length / K.aralik.length;
    return '<h4>Kare süresi (son ' + K.aralik.length + ')</h4><pre>' +
      'FPS ' + (1000 / ort).toFixed(0) + '   aralık p50 ' + yuzdelik(K.aralik, 0.5).toFixed(1) + ' / p95 ' + yuzdelik(K.aralik, 0.95).toFixed(1) + ' ms\n' +
      'çizim p50 ' + yuzdelik(K.cizim, 0.5).toFixed(1) + ' / p95 ' + yuzdelik(K.cizim, 0.95).toFixed(1) + ' ms\n' +
      'alt adıma bölünen %' + (bol * 100).toFixed(0) + '   sınırı aşan %' + (kirp * 100).toFixed(0) +
      (kirp > 0.1 ? '  ⚠ oyun saati yavaşlıyor' : '') + '</pre>';
  }

  V.renderDev = function () {
    const d = document.getElementById('dev-body'); if (!d) return;
    const s = State.s, ev = S9.EventLog.events, evid = S9.Rules ? S9.Rules.evaluate(ev) : [];
    d.innerHTML = karePanel() + '<h4>Hikâye durumu</h4><pre>' + JSON.stringify({ sceneId: s.sceneId, clock: State.clockStr(), world: s.world, flags: s.flags, archive: s.archiveFound }, null, 1) + '</pre>' +
      '<h4>Olay günlüğü (' + ev.length + ')</h4><pre class="ev">' + ev.slice(-14).map(e => e.seq + ' ' + e.sceneId + ' ' + e.kind + ' ' + e.eventId + ' ' + JSON.stringify(e.data)).join('\n') + '</pre>' +
      '<h4>Kanıtlar (Sahne 2 kuralları; güçler yer tutucu)</h4><pre>' + evid.map(x => x.trait + ' ' + x.dir + ' ' + x.strength + (x.flag ? ' [' + x.flag + ']' : '') + ' ← ' + x.rule).join('\n') + '</pre>';
  };

  // günlüğü kanıtlarla birlikte indir (paneldeki düğme)
  S9.LogExport = S9.LogExport || {};
  S9.LogExport.downloadJSON = function () {
    const data = { log: S9.EventLog.export(), evidence: S9.Rules ? S9.Rules.evaluate(S9.EventLog.events) : null, storyFinal: S9.State.s };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = (S9.EventLog.session ? S9.EventLog.session.id : 'oturum') + '.json';
    a.click();
  };

  // canlılık düğmeleri (view/2d/world/canli.js, life.js): efektleri tek tek aç/kapat, maliyeti kare süresinden izle
  window.addEventListener('load', () => {
    const kutu = document.querySelector('#dev .dev-btns'); if (!kutu || !S9.Canli) return;
    const d = document.createElement('div'); d.className = 'dev-canli';
    const ekle = (ad, al, yaz) => {
      const l = document.createElement('label'), c = document.createElement('input');
      c.type = 'checkbox'; c.checked = al(); c.onchange = () => yaz(c.checked);
      l.append(c, ' ' + ad); d.append(l, ' ');
    };
    for (const k of Object.keys(S9.Canli.ayar)) ekle(k, () => S9.Canli.ayar[k], (v) => { S9.Canli.ayar[k] = v; });
    ekle('oda (ekran, hüzme)', () => S9.Life.yeni, (v) => { S9.Life.yeni = v; });
    kutu.after(d);
  });

  // F9: paneli aç/kapat (girdi modülü bu tuşu bilmez)
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'F9' || e.repeat) return;
    V.toggleDev(); e.preventDefault();
  });
})(window.S9);
