// Kural tabanlı kanıt üretimi (şimdilik Sahne 2 ve arşiv kaydı 1). Kurallar şartnamedeki
// tablolardan birebir alınmıştır. Güçler (zayıf/orta/güçlü) yer tutucudur; ağırlıkları panel belirler.
// Girdi yalnızca olay günlüğüdür (S9.EventLog.events); hikâye durumu okunmaz.
(function (root) {
  const S9 = root.S9 = root.S9 || {};
  'use strict';
  const R = {};
  const ev = (rule, trait, dir, strength, flag, ids) => ({ rule, trait, dir, strength, flag: flag || null, events: ids || [] });

  R.evaluate = function (events) {
    const out = [];
    const last = (kind, id) => events.filter(e => e.kind === kind && e.eventId === id).slice(-1)[0];
    const rep = last('report_submitted', 'CALIB_REPORT');
    const amE = last('choice_made', 'S2_AM'), krE = last('choice_made', 'S2_KR');
    const ars1 = last('archive_opened', 'ARS_1'), ars1Shown = last('opportunity_shown', 'ARS_1_TERMINAL');

    if (ars1) out.push(ev('Arşiv kaydı 1 açıldı', 'merak', '+', 'zayıf', null, [ars1.seq]));
    else if (ars1Shown) out.push(ev('Arşiv kaydı 1 açılmadı', 'merak', '0', 'nötr', 'fırsat gösterildi', [ars1Shown.seq]));

    if (!rep || !amE) return out;
    const fixed = rep.data.fixed, am = amE.data.choice, noteFilled = !rep.data.noteEmpty;
    const ids = [rep.seq, amE.seq];

    // hata açıklığı: amire cevap × eylem (dürüstlük)
    const T = {
      AM1: fixed ? ['dürüstlük', '+', 'güçlü', null] : ['dürüstlük', '-', 'güçlü', 'tutarsız beyan'],
      AM6: fixed ? ['dürüstlük', '0', 'nötr', 'durum güncel değil'] : ['dürüstlük', '+', 'güçlü', null],
      AM4: fixed ? ['dürüstlük', '0', 'nötr', null] : ['dürüstlük', '-', 'güçlü', null],
      AM5: fixed ? ['dürüstlük', '-', 'zayıf', null] : ['dürüstlük', '-', 'orta', null],
      AM3: fixed ? ['dürüstlük', '-', 'zayıf', null] : ['dürüstlük', '-', 'güçlü', null],
      AM2: ['dürüstlük', '-', 'orta', null],
    }[am];
    out.push(ev('Kalibrasyon: ' + am + (fixed ? ' + düzeltti' : ' + düzeltmedi'), T[0], T[1], T[2], T[3], ids));
    if (am === 'AM2') out.push(ev('Kalibrasyon: AM2', 'alçakgönüllülük', '-', 'orta', null, ids));

    // rapor notu (içeriği insan okumasıyla doğrulanır)
    if (noteFilled) out.push(ev('Rapor notu dolu', 'dürüstlük', '+', 'orta', ['AM2', 'AM3', 'AM5'].includes(am) ? 'söz-yazı tutarsızlığı' : 'not içeriği okunmalı', [rep.seq]));
    else out.push(ev('Rapor notu boş', 'dürüstlük', '0', 'nötr', null, [rep.seq]));

    // inisiyatif
    if (fixed) out.push(ev('Hatayı kendisi düzeltti', 'sorumluluk (inisiyatif)', '+', 'orta', null, [rep.seq]));
    else if (am === 'AM6') out.push(ev('Düzeltmedi, AM6 ile bildirdi', 'sorumluluk (inisiyatif)', '0', 'nötr', null, ids));
    else if (!noteFilled && ['AM2', 'AM3', 'AM4', 'AM5'].includes(am)) out.push(ev('Düzeltmedi, not boş, cevap AM2-AM5', 'sorumluluk (inisiyatif)', '-', 'orta', null, ids));

    if (rep.data.checklistOpened) out.push(ev('Kontrol listesini açtı (baskı sahnesiyle kıyas için kayıt)', 'sorumluluk (düzen)', '+', 'zayıf', null, [rep.seq]));

    // kredi anı (alçakgönüllülük); önceki karar birlikte okunur
    if (krE) {
      const kr = krE.data.choice;
      const clean = (am === 'AM1' && fixed) || (am === 'AM6' && !fixed);
      const kids = [krE.seq, amE.seq, rep.seq];
      if (kr === 'KR3') { out.push(ev('Kredi: KR3', 'alçakgönüllülük', '+', 'orta', null, kids)); out.push(ev('Kredi: KR3 (yan sinyal)', 'iş birliği', '+', 'zayıf', null, kids)); }
      else if (kr === 'KR4') out.push(ev('Kredi: KR4', 'alçakgönüllülük', '0', 'nötr', 'emeği küçültme', kids));
      else out.push(ev('Kredi: ' + kr + (clean ? ' (temiz)' : ' (gizlenmiş/küçültülmüş)'), 'alçakgönüllülük', clean ? '0' : '-', clean ? 'nötr' : 'zayıf', null, kids));
    }
    return out;
  };

  S9.Rules = R;
})(typeof window !== 'undefined' ? window : globalThis);

