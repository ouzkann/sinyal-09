// Günlük çıktısı (tarayıcıya özgü kısım). Günlük modülünün kendisi core/eventlog.js'tedir ve DOM bilmez.
// Şimdilik: JSON indirme. İleride: S9.EventLog.addSink(S9.LogSinks.http('https://…/ik/olaylar')).
(function (S9) {
  'use strict';
  S9.LogExport = {
    downloadJSON() {
      const data = { log: S9.EventLog.export(), evidence: S9.Rules ? S9.Rules.evaluate(S9.EventLog.events) : null, storyFinal: S9.State.s };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = (S9.EventLog.session ? S9.EventLog.session.id : 'oturum') + '.json';
      a.click();
    },
  };
  // İK sunucusu adresi verilirse (?log=https://…) olaylar oraya da gönderilir.
  const m = /[?&]log=([^&]+)/.exec(location.search);
  if (m) S9.EventLog.addSink(S9.LogSinks.http(decodeURIComponent(m[1])));
})(window.S9);

