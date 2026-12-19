// SİNYAL 09 — Esc menu (view only): settings, watch the opening again, start over.
// Opens with Esc when no history/panel is open (input/input.js). The night keeps running while it is open
// (pressure timers run on real time), and the menu says so. Settings are accessibility settings: not logged.
// "Baştan başla" is for the team only (Oğuzkan 2026-12-19: candidates must not start over): it shows when the
// developer tools are loaded (repo index.html, HR build), never in the pilot/site packages.
// It clears this browser's saved run and reloads; the restart count survives the wipe and the next session
// records it once (KAYIT/yeniden_basladi).
(function (S9) {
  'use strict';
  const SAYAC = 'sinyal09.yenidenBaslatma';
  const M = {};
  let el = null, onay = false;

  const depo = () => { try { return window.localStorage; } catch (e) { return null; } };

  function ciz() {
    const V = S9.View, s = V.settings;
    el.querySelector('.t-card').innerHTML =
      '<h2>Ayarlar</h2>' +
      '<div class="t-opts">' +
      '<label><input type="checkbox" id="m-sound"' + (s.sound ? ' checked' : '') + '> Ses</label>' +
      '<label><input type="checkbox" id="m-tts"' + (s.tts ? ' checked' : '') + '> Konuşmaları sesli oku</label>' +
      '<label><input type="checkbox" id="m-reduced"' + (s.reduced ? ' checked' : '') + '> Görsel efektleri azalt</label>' +
      '</div>' +
      (onay
        ? '<p>Bu gecedeki bütün ilerlemen silinir ve oyun en baştan başlar. Emin misin?</p>' +
          '<div class="m-btns"><button id="m-evet" type="button">Evet, baştan başla</button><button id="m-vazgec" type="button">Vazgeç</button></div>'
        : '<div class="m-btns"><button id="m-kapat" type="button">Devam et</button><button id="m-acilis" type="button">Açılışı yeniden izle</button>' + (M.bastanVar() ? '<button id="m-bastan" type="button">Baştan başla</button>' : '') + '</div>') +
      '<p class="t-keys">Menü açıkken oyun durmaz. Esc: kapat</p>';
    const V2 = S9.View;
    const bag = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
    const ayar = (id, k, sonra) => {
      const c = document.getElementById(id);
      c.onchange = () => { V2.settings[k] = c.checked; sonra && sonra(c.checked); S9.Devam && S9.Devam.ayarYaz && S9.Devam.ayarYaz(); };
    };
    ayar('m-sound', 'sound', (v) => { S9.audio.on = v; S9.audio._apply && S9.audio._apply(); });
    ayar('m-tts', 'tts', (v) => { S9.audio.tts = v; if (!v) S9.audio.stopSpeak(); });
    ayar('m-reduced', 'reduced');
    bag('m-kapat', M.kapat);
    bag('m-acilis', async () => { M.kapat(); if (S9.Sinematik) await S9.Sinematik.oynat(V2.settings, { tekrar: true }); });
    bag('m-bastan', () => { onay = true; ciz(); document.getElementById('m-vazgec').focus(); });
    bag('m-vazgec', () => { onay = false; ciz(); document.getElementById('m-bastan').focus(); });
    bag('m-evet', M.bastan);
  }

  M.bastanVar = () => !!S9.EkipAraclari;   // set by view/2d/gelistirici.js (dev entry, HR build only)
  M.acik = () => !!el && !el.classList.contains('hidden');
  M.ac = function () {
    const V = S9.View;
    if (!V || !V.started || (S9.Sinematik && S9.Sinematik.aktif())) return;
    if (S9.State.s.ui.ended) return;
    el = el || document.getElementById('menu');
    onay = false; ciz();
    el.classList.remove('hidden');
    document.getElementById('m-kapat').focus();
  };
  M.kapat = function () { if (el) el.classList.add('hidden'); onay = false; };
  M.degistir = () => (M.acik() ? M.kapat() : M.ac());

  // start over: wipe this browser's saved run (the restart counter stays), then reload without the leave prompt
  M.bastan = function () {
    if (!M.bastanVar()) return;
    const d = depo();
    if (d) {
      const n = (+d.getItem(SAYAC) || 0) + 1;
      Object.keys(d).filter((k) => /^sinyal09\./.test(k) && k !== SAYAC).forEach((k) => d.removeItem(k));
      d.setItem(SAYAC, String(n));
    }
    if (S9.Devam) S9.Devam.sifirlaniyor = true;
    location.reload();
  };
  // called once after a new session starts (view/2d/devam.js)
  M.yenidenBaslamaYaz = function () {
    const d = depo(), n = d ? +d.getItem(SAYAC) || 0 : 0;
    if (n > 0) S9.EventLog.recordExternal('KAYIT', 'yeniden_basladi', { kez: n });
  };

  // the on-screen menu button, shown once the night is running
  M.goster = function () {
    const b = document.getElementById('btn-menu'); if (!b) return;
    b.classList.remove('hidden'); b.onclick = (e) => { e.stopPropagation(); M.degistir(); };
  };

  S9.Menu = M;
})(window.S9);
