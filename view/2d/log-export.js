// Günlük çıktısı (tarayıcıya özgü kısım). Günlük modülünün kendisi core/eventlog.js'tedir ve DOM bilmez.
// İleride: S9.EventLog.addSink(S9.LogSinks.http('https://…/ik/olaylar')).
(function (S9) {
  'use strict';
  // JSON indirme (kanıtlarla) geliştirici panelinde: view/2d/gelistirici.js (site paketine girmez)
  // İK sunucusu adresi verilirse (?log=https://…) olaylar oraya da gönderilir.
  const m = /[?&]log=([^&]+)/.exec(location.search);
  if (m) S9.EventLog.addSink(S9.LogSinks.http(decodeURIComponent(m[1])));
})(window.S9);

