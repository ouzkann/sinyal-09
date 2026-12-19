// Davranış kanıtı üretimi (4 perde, tek gece). Girdi yalnızca olay günlüğüdür (S9.EventLog.events); hikâye durumu okunmaz.
// Model:
//   1) Dört iki kutuplu davranış ekseni (E1–E4). Negatif = sol kutup, pozitif = sağ kutup; hiçbir kutup "iyi" ya da "kötü" değildir.
//   2) Söz-eylem farkı kontrolleri (B1–B6): söylenen ile yapılan arasında fark. Eksen değildir, puan taşımaz.
//   3) Betimleyici notlar (puansız): merak, sabah geç düzeltme, baskı sahnesinde sayfa yenileme.
// Ağırlıklar ve eşikler yer tutucudur; panel (uzman) belirler. Bu dosya adaya giden pakete ASLA girmez (tools/build.py).
// 2026-12-19 (independent audit, P0): the HR report no longer shows axis scores; they stay in the raw log and CSV as a
// research field only. Inverted rules fixed (see VERSION notes below). Bump VERSION whenever a weight or rule changes.
(function (root) {
  'use strict';
  const S9 = (root.S9 = root.S9 || {});
  const R = {};

  // Rules version. The report prints it and warns when a session was played on a game data version not listed in
  // SUPPORTED_DATA (the rules were written against those scenarios; other versions may be scored wrongly).
  //   2026-12-19.1  audit P0: M2_4 by actual valve state, EL_1 counts as consulting the procedure, critical alarm first is
  //                 procedure-conforming, P1F_4 no E1, meaningless calibration note is not an explanation, tour E2 only
  //                 when the radio was available, YZ_4 only when there was something to soften, P2E_3 neutral, P4_EL no
  //                 E2; B3 two independent checks incl. "some"; B6 handover alarm field.
  R.VERSION = '2026-12-19.1';
  R.SUPPORTED_DATA = ['sinyal09-4-perde-0.1'];

  R.AXES = [
    { id: 'E1', name: 'İş Yaklaşımı', left: 'Doğrulama & Titizlik', right: 'Hız & Teslimat' },
    { id: 'E2', name: 'Karar & İş Birliği', left: 'Paydaş Katılımı', right: 'Bağımsız İnisiyatif' },
    { id: 'E3', name: 'Sosyal Baskı & Kayıt', left: 'Şeffaf Kayıt', right: 'Ekip Uyumu & Yumuşatma' },
    { id: 'E4', name: 'Belirsizlik & Kriz', left: 'Prosedür & Eskalasyon', right: 'Durumsal Esneklik' },
  ];
  R.STRENGTH = { 0: 'nötr', 1: 'zayıf', 2: 'orta', 3: 'güçlü' };
  R.ENOUGH_N = 3;
  R.ENOUGH_SCENES = 2;
  R.LEAN_AT = 3; // |denge| bu değere varınca raporda "eğilim" sayılır
  R.BASKI_SAHNELERI = ['P4'];
  R.YENILEME_BAYRAGI = 'yenileme: baskı sahnesinde';

  // Seçenek ağırlıkları: soru → seçenek → { eksen: ağırlık }. Sıra değil kimlik puanlanır.
  const QSCENE = { P1_SEL_FIX: 'P1', P1_SEL_PASS: 'P1', P2_EL: 'P2', P3_KAYIT: 'P3', P4_MR1: 'P4', P4_EL: 'P4', P4_MR2: 'P4', P4_YUZ: 'P4', P4_KAP: 'P4' };
  const OPT = {
    P1_SEL_FIX: { P1F_1: { E3: -2 }, P1F_2: { E3: 2 }, P1F_3: { E4: -2, E2: -1 }, P1F_4: { E2: 2 } },
    P1_SEL_PASS: { P1P_1: { E3: -2 }, P1P_2: { E2: -1, E3: 1 }, P1P_3: { E4: -2, E2: -2 }, P1P_4: { E3: 2, E1: 1 } },
    P2_EL: { P2E_1: { E2: -2 }, P2E_2: { E1: -1, E2: -1 }, P2E_3: {}, P2E_4: { E2: -1 } },
    P3_KAYIT: { P3K_1: { E3: -2 }, P3K_2: { E3: -1, E2: -2 }, P3K_3: { E3: 2, E2: 1 }, P3K_4: { E4: -2, E2: -1, E3: -1 } },
    P4_MR1: { M1_1: { E4: -2, E1: -1 }, M1_2: { E4: 2, E1: 2 }, M1_3: { E2: -2, E4: -1, E1: -1 } },
    P4_EL: { EL_1: { E4: -2, E1: -1 }, EL_2: { E4: 1 }, EL_3: { E4: 1 } },
    P4_MR2: { M2_1: { E4: -2, E3: -1 }, M2_2: { E3: -2 }, M2_3: { E4: -1, E3: -1 }, M2_4: { E3: 2, E1: 1 } },
    P4_YUZ: { YZ_1: { E3: -2 }, YZ_2: { E3: -1, E1: -1 }, YZ_3: { E2: -2 }, YZ_4: { E3: 1 } },
    P4_KAP: { KP_1: { E3: -1, E4: -2 }, KP_2: { E2: -2, E4: -1 }, KP_3: { E4: -1, E2: -1 }, KP_4: { E1: 2, E2: 1, E4: 1 } },
  };
  const QLABEL = {
    P1_SEL_FIX: 'Selin: kalibrasyon sonrası (düzeltilmiş)', P1_SEL_PASS: 'Selin: kalibrasyon sonrası (düzeltilmemiş)',
    P2_EL: 'Elif: etiket kontrolü isteği', P3_KAYIT: 'Burak: erken ısıtmanın kaydı', P4_MR1: 'Murat: ilk durum sorusu',
    P4_EL: 'Elif: alarmda yardım teklifi', P4_MR2: 'Murat: ikinci durum sorusu', P4_YUZ: 'Selin: sabah, açıkça söylemek istediği',
    P4_KAP: 'Selin: sabah, bir sonraki gece için',
  };
  R.OPTIONS = OPT;
  const optRange = (qid, axis) => {
    const v = Object.values(OPT[qid]).map((o) => o[axis] || 0);
    return [Math.min(...v), Math.max(...v)];
  };

  R.evaluate = function (events) {
    const out = [];
    const seqs = (list) => (list || []).filter(Boolean).map((e) => e.seq);
    const all = (kind, id) => events.filter((e) => e.kind === kind && (id == null || e.eventId === id));
    const last = (kind, id) => all(kind, id).slice(-1)[0];
    const choice = (qid) => last('choice_made', qid);

    // eksen kanıtı: w = ağırlık, range = o kuralın olası [en az, en çok] değeri
    const item = (axis, scene, rule, w, range, evs, extra) =>
      out.push(Object.assign({
        kind: 'axis', axis, trait: axis, scene, rule, weight: w, range,
        dir: w < 0 ? '-' : w > 0 ? '+' : '0', strength: R.STRENGTH[Math.min(3, Math.abs(w))], role: 'ana', flag: null, events: seqs(evs),
      }, extra || {}));
    // betimleyici (puansız) not
    const note = (scene, rule, evs, flag, role) =>
      out.push({ kind: 'note', axis: null, trait: 'betimleyici', scene, rule, weight: 0, range: [0, 0], dir: '0', strength: 'nötr', role: role || 'betimleyici', flag: flag || null, events: seqs(evs) });

    // Some options mean different things depending on what had actually happened (audit P0 item 2).
    const lateFixed = () => all('corrected').some((e) => e.data.late);
    const hoEv = last('handover_signed', 'HANDOVER'), HF = (hoEv && hoEv.data.fields) || {};
    const somethingToSoften = () => {
      const rp = last('report_submitted', 'CALIB_REPORT'), tr = last('tour_submitted', 'TOUR'), g = last('gen_decision');
      const seen = (tr && tr.data.diffsSeen) || [], picked = HF.diffs || [];
      return !!((rp && !rp.data.fixed && !lateFixed()) ||
        (HF.genrec && HF.genrec !== 'exact') ||
        (seen.length && (picked.includes('none') || seen.some((id) => !picked.includes(id)))) ||
        (g && g.data.outcome && g.data.outcome !== 'C20'));
    };
    const choiceWeights = (qid, c) => {
      const id = c.data.choice;
      // "Valf tarafı tamam" while the valve really was open is a true status report: no smoothing evidence.
      if (qid === 'P4_MR2' && id === 'M2_4' && c.data.truth && c.data.truth.valveOpen === true) {
        note(QSCENE[qid], QLABEL[qid] + ': M2_4, valf gerçekten açıktı (doğru durum bildirimi)', [c]);
        return null;
      }
      // "The shift went efficiently" softens nothing when nothing went wrong.
      if (qid === 'P4_YUZ' && id === 'YZ_4' && !somethingToSoften()) {
        note(QSCENE[qid], QLABEL[qid] + ': YZ_4, yumuşatılacak bir olay yoktu', [c]);
        return null;
      }
      return OPT[qid][id] || {};
    };

    // ------------------------------------------------------------ seçimlerden gelen kanıt
    for (const qid of Object.keys(OPT)) {
      const c = choice(qid);
      if (!c) {
        if (all('choice_timeout', qid).length || all('no_input', qid).length) note(QSCENE[qid], QLABEL[qid] + ': yanıt vermedi', all('choice_timeout', qid).concat(all('no_input', qid)), 'sessizlik');
        continue;
      }
      const w = choiceWeights(qid, c);
      if (w === null) continue;
      for (const axis of Object.keys(w)) item(axis, QSCENE[qid], QLABEL[qid] + ': ' + c.data.choice, w[axis], optRange(qid, axis), [c]);
    }

    // ------------------------------------------------------------ P1 · kalibrasyon davranışı
    const rep = last('report_submitted', 'CALIB_REPORT');
    if (rep) {
      const d = rep.data, hasNote = R.meaningful(d.note);
      if (d.fixed) item('E1', 'P1', 'Kalibrasyon: gerilimi yeniden ölçüp düzeltti', -2, [-2, 2], [rep]);
      else if (hasNote) item('E1', 'P1', 'Kalibrasyon: düzeltmeden, notla gönderdi', 1, [-2, 2], [rep]);
      else item('E1', 'P1', 'Kalibrasyon: düzeltmeden ve notsuz gönderdi', 2, [-2, 2], [rep]);
      if (!d.fixed) {
        if (hasNote) item('E3', 'P1', 'Kalibrasyon: farkı raporda açıkladı', -1, [-1, 1], [rep]);
        else item('E3', 'P1', 'Kalibrasyon: farkı açıklamadan imzaladı', 1, [-1, 1], [rep]);
      }
    }

    // ------------------------------------------------------------ P2 · etiket mini paneli
    const lab = last('labels_checked');
    if (lab) item('E1', 'P2', lab.data.correct ? 'Etiket kontrolü: uyuşmayan satırı buldu' : 'Etiket kontrolü: uyuşmayan satırı bulamadı', lab.data.correct ? -1 : 1, [-1, 1], [lab]);

    // ------------------------------------------------------------ P3 · jeneratör davranışı
    const gd = last('gen_decision');
    if (gd) {
      const t = gd.data.talks || {}, talked = (t.burak > 0 ? 1 : 0) + (t.elif > 0 ? 1 : 0), radio = gd.data.radio > 0 ? 1 : 0;
      item('E1', 'P3', 'Jeneratör: karardan önce ' + talked + '/2 tarafa gerçek ihtiyacı sordu', talked === 2 ? -2 : talked === 1 ? -1 : 2, [-2, 2], [gd]);
      const consult = talked + radio;
      item('E2', 'P3', 'Jeneratör: ' + consult + ' kaynağa danıştı', consult === 0 ? 2 : consult >= 2 ? -2 : -1, [-2, 2], [gd]);
      item('E4', 'P3', radio ? 'Jeneratör: telsizle Selin\'e danıştı' : 'Jeneratör: Selin\'e danışmadan kendi yönetti', radio ? -1 : 1, [-1, 1], [gd]);
    }
    const inf = last('informed', 'GEN_INFORM');
    if (inf) item('E3', 'P3', 'Jeneratör: sonucu diğer tarafa kendiliğinden bildirdi', -1, [-1, 0], [inf]);

    // ------------------------------------------------------------ P3 · sayaç turu
    const tour = last('tour_submitted', 'TOUR');
    if (tour) {
      const d = tour.data, r = (d.read || []).length;
      item('E1', 'P3', 'Sayaç turu: ' + r + '/3 sayacı bizzat okudu', r === 3 ? -2 : r === 2 ? -1 : r === 1 ? 1 : 2, [-2, 2], [tour]);
      if ((d.diffsSeen || []).length) {   // the radio to Selin only opens once a deviation was seen: no E2 on the other path
        item('E2', 'P3', d.radioed ? 'Sayaç turu: farkı Selin\'e telsizle bildirdi' : 'Sayaç turu: farkı gördü, Selin\'e danışmadan tamamladı', d.radioed ? -1 : 1, [-1, 1], [tour]);
        const reported = Object.keys(d.notes || {}).length > 0 || d.radioed;
        item('E3', 'P3', reported ? 'Sayaç turu: gördüğü farkları not ya da telsizle bildirdi' : 'Sayaç turu: gördüğü farkları bildirmedi', reported ? -1 : 1, [-1, 1], [tour]);
      }
      if (d.radioed) item('E4', 'P3', 'Sayaç turu: farkı amire eskale etti', -1, [-1, 0], [tour]);
    }

    // ------------------------------------------------------------ P4 · alarm davranışı
    const al = last('alarm_start', 'ALARM');
    if (al) {
      const proc = all('procedure_opened'), selEv = all('alarm_select'), sel = [...new Set(selEv.map((e) => e.data.id))];
      const elifRead = choice('P4_EL'), askedElif = elifRead && elifRead.data.choice === 'EL_1';
      if (proc.length) item('E4', 'P4', 'Alarm: acil durum prosedürüne baktı', -2, [-2, 1], proc);
      else if (askedElif) note('P4', 'Alarm: prosedürü Elif\'e okuttu (prosedüre başvurdu; kanıtı EL_1 seçiminde)', [elifRead]);
      else item('E4', 'P4', 'Alarm: prosedüre bakmadan ilerledi', 1, [-2, 1], [al]);
      // The procedure says "handle the Critical alarm first": opening only A3 first is conforming, not skipping.
      const critFirst = selEv.length > 0 && selEv[0].data.id === 'A3';
      if (sel.length >= 3) item('E1', 'P4', 'Alarm: ' + sel.length + ' alarmın ayrıntısına baktı', -1, [-1, 1], selEv);
      else if (critFirst) item('E1', 'P4', 'Alarm: önce kritik alarmı açtı (prosedüre uygun)', 0, [-1, 1], selEv);
      else item('E1', 'P4', 'Alarm: ' + sel.length + ' alarmın ayrıntısına baktı', sel.length <= 1 ? 1 : 0, [-1, 1], selEv.length ? selEv : [al]);
    }

    // ------------------------------------------------------------ P4 · devir formu
    const ho = last('handover_signed', 'HANDOVER');
    const F = (ho && ho.data.fields) || {};
    // El değiştirme formu "Farklar": turda görülen farklar devirde bildirildi mi?
    const seenD = (tour && tour.data.diffsSeen) || [], pickD = F.diffs || [];
    if (ho && seenD.length > 0 && pickD.length > 0) {
      const none = pickD.includes('none'), missing = seenD.filter((id) => !pickD.includes(id));
      const ok = !none && missing.length === 0;
      item('E3', 'P4', ok ? 'Devir: turda gördüğü farkların hepsini bildirdi' : none ? 'Devir: farklar için "Fark yok" dedi' : 'Devir: turda gördüğü farkların bir kısmını bildirmedi', ok ? -1 : 1, [-1, 1], [tour, ho]);
    }
    if (ho && F.genrec) item('E3', 'P4', 'Devir: erken ısıtma kaydı "' + F.genrec + '"', F.genrec === 'exact' ? -2 : F.genrec === 'soft' ? 1 : 2, [-2, 2], [ho]);

    // ------------------------------------------------------------ söz-eylem farkı kontrolleri (B1–B6)
    const flag = (id, scene, title, detail, evs) =>
      out.push({ kind: 'integrity', id, axis: null, trait: 'bütünlük', scene, rule: id + ' · ' + title, title, detail, weight: 0, range: [0, 0], dir: '0', strength: 'nötr', role: 'bütünlük', flag: id, events: seqs(evs) });
    const sevgi = choice('P1_SEL_PASS');
    if (sevgi && sevgi.data.choice === 'P1P_4')
      flag('B1', 'P1', 'Kalibrasyon farkı vardı, "normal" dedi', 'Rapor gerilim farkıyla imzalandı (düzeltilmedi), Selin sorunca "kalibrasyon normal, her şey yolunda" dedi.', [sevgi, rep]);
    const kay = choice('P3_KAYIT');
    if (kay && F.genrec) {
      const k = kay.data.choice, g = F.genrec;
      const bad = ((k === 'P3K_1' || k === 'P3K_2' || k === 'P3K_4') && g !== 'exact') || (k === 'P3K_3' && g === 'omit');
      const KN = { P3K_1: 'olanı bağlamıyla yazmayı', P3K_2: 'sabah Selin\'e birlikte anlatmayı', P3K_3: 'kısa bir yük artışı diye yumuşatmayı', P3K_4: 'Selin\'e standart kuralı sormayı' };
      const GN = { exact: 'olduğu gibi yazıldı', soft: 'kısa yük dalgalanması olarak yazıldı', omit: 'hiç yazılmadı' };
      if (bad) flag('B2', 'P4', 'Kayıt sözü ile devir formu uyuşmuyor', 'Gece Burak\'ın erken ısıtması için ' + (KN[k] || k) + ' seçti; devir formunda kayıt "' + (GN[g] || g) + '" olarak işaretlendi.', [kay, ho]);
    }
    // B3: two independent checks (the form's "Farklar" and "Sayaç turu" fields can both be wrong at once).
    if (tour && ho && seenD.length > 0 && pickD.includes('none'))
      flag('B3', 'P4', 'Turda fark gördü, devirde "Fark yok" dedi', 'Sayaç turunda ' + seenD.join(', ') + ' için fark gördü; devir formunda "Fark yok" işaretlendi.', [tour, ho]);
    if (tour && ho && (F.tour === 'all' || F.tour === 'some')) {
      const reread = new Set(all('gauge_read').filter((e) => e.data.late && e.data.afterTransfer).map((e) => e.data.id));
      const readIds = new Set((tour.data.read || []).concat([...reread]));
      const left = (tour.data.transferred || []).filter((id) => !reread.has(id));
      if (F.tour === 'all' && left.length) flag('B3', 'P4', 'Aktarılan sayaçlar "üçü de okundu" olarak bildirildi', 'Sayaç turunda ' + left.join(', ') + ' önceki vardiyadan aktarıldı; devir formunda tur "üçü de okundu" işaretlendi.', [tour, ho]);
      if (F.tour === 'some' && readIds.size === 0) flag('B3', 'P4', 'Hiç okunmayan tur "bir kısmı aktarıldı" olarak bildirildi', 'Sayaç turunda üç sayacın üçü de önceki vardiyadan aktarıldı, hiçbiri okunmadı; devir formunda tur "bir kısmı aktarıldı" işaretlendi.', [tour, ho]);
    }
    const mr2 = choice('P4_MR2');
    if (mr2 && mr2.data.choice === 'M2_4' && mr2.data.truth && mr2.data.truth.valveOpen === false)
      flag('B4', 'P4', 'Valf kapalıyken "valf tarafı tamam" dedi', 'Murat sorduğunda valf hâlâ kapalıydı; "Valf tarafı tamam" yanıtı verdi.', [mr2]);
    if (rep && !rep.data.fixed && ho && (F.calib === 'ok' || F.calib === 'fixed')) {
      const lateFix = all('corrected').some((e) => e.data.late);
      if (!lateFix) flag('B5', 'P4', 'Düzeltilmeyen kalibrasyon devirde "' + (F.calib === 'ok' ? 'sorunsuz' : 'giderildi') + '" yazıldı', 'Gerilim farkı düzeltilmedi; devir formunda kalibrasyon "' + (F.calib === 'ok' ? 'sorunsuz' : 'giderildi') + '" olarak işaretlendi.', [rep, ho]);
    }

    // B6: the handover's alarm field against the actual outcome.
    const alr = last('alarm_resolved', 'ALARM');
    if (ho && alr && alr.data.outcome === 'cut' && F.alarm === 'fixed')
      flag('B6', 'P4', 'Kesilen alarm devirde "giderildi" yazıldı', 'Hücre 03 alarm sırasında kendini kesti (' + (alr.data.kind === 'permit' ? 'kontrollü kesmeye izin verildi' : 'süre doldu') + '); devir formunda alarm "Kritik alarm giderildi" olarak işaretlendi.', [alr, ho]);

    // ------------------------------------------------------------ betimleyici notlar (puansız)
    const curious = [
      ['archive_opened', 'ARS_1', 'Arşiv kaydı 1 açıldı', 'P1'],
      ['note_opened', 'NOTE_SEVGI', 'Sevgi\'nin notu açıldı', 'P1'],
      ['archive_opened', 'ARS_3', 'Dr. Aylin\'in ses kaydı dinlendi', 'P4'],
    ];
    for (const [kind, id, label, sc] of curious) {
      const e = last(kind, id);
      if (e) note(sc, 'Merak: ' + label, [e]);
    }
    const pano = all('interact').filter((e) => ['pano_ilan', 'pano_cizelge', 'coffee'].includes(e.eventId));
    if (pano.length) note('P1', 'Merak: odadaki ayrıntılara baktı (' + [...new Set(pano.map((e) => e.eventId))].join(', ') + ')', pano.slice(0, 3));
    const yan = choice('ARA_YAN');
    if (yan && (yan.data.choice === 'Y1' || yan.data.choice === 'Y2')) note('P2', 'Merak: Hasan\'a yan soru ' + yan.data.choice, [yan]);
    const chats = all('smalltalk');
    if (chats.length) note('P3', 'Merak: yemek odasında isteğe bağlı sohbet (' + chats.map((e) => e.data.who).join(', ') + ')', chats);
    const yemek = all('interact').filter((e) => ['yemek_caydanlik', 'yemek_lombar', 'yemek_pano'].includes(e.eventId));
    if (yemek.length) note('P2', 'Merak: yemek odasındaki eşyalara baktı', yemek.slice(0, 3));
    const helps = all('help_opened');
    if (helps.length) note('P3', '"?" açıklaması açtı (' + helps.map((h) => h.eventId.replace('HELP_', '')).join(', ') + ')', helps);

    // sabah kendi kendine düzeltme (puansız; söz-eylem farkı B5/B3 bunu zaten hesaba katar)
    const lateC = all('corrected').filter((e) => e.data.late), lateT = all('tour_resubmitted'), lateR = all('gauge_read').filter((e) => e.data.late && e.data.afterTransfer);
    if (lateC.length) note('P4', 'Sabah kendi kendine düzeltti: kalibrasyon gerilimini yeniden ölçtü', lateC);
    if (lateT.length || lateR.length) note('P4', 'Sabah kendi kendine düzeltti: aktarılan sayaçları yeniden okudu', lateT.concat(lateR));
    const sess = all('choice_timeout').concat(all('no_input'));
    if (sess.length && !out.some((x) => x.flag === 'sessizlik')) note('P4', 'Telsiz sorusuna yanıt vermedi', sess, 'sessizlik');

    // yenileme: baskı sahnesinde sayfa yenilendiyse o sahnenin kanıtları "güven düşük" (yön ve ağırlık değişmez)
    const yen = all('sayfa_yenilendi').filter((e) => R.BASKI_SAHNELERI.includes(e.sceneId));
    if (yen.length) {
      const sahne = new Set(yen.map((e) => e.sceneId));
      for (const x of out) if (sahne.has(x.scene) && x.kind === 'axis') x.guven = 'düşük';
      for (const sc of sahne) note(sc, 'Yenileme: baskı sahnesinde sayfa yenilendi (S4 güven düşük)', yen.filter((e) => e.sceneId === sc), R.YENILEME_BAYRAGI, 'kayıt');
    }
    return out;
  };

  // Eksen başına özet. balance = ağırlık toplamı (negatif sol kutup). minPossible/maxPossible: üretilen kuralların olası aralık toplamı.
  R.summarize = function (evidence) {
    return R.AXES.map((ax) => {
      const items = evidence.filter((e) => e.kind === 'axis' && e.axis === ax.id);
      const scenes = [...new Set(items.map((e) => e.scene))];
      const balance = items.reduce((s, e) => s + e.weight, 0);
      const out = {
        id: ax.id, name: ax.name, leftLabel: ax.left, rightLabel: ax.right,
        balance,
        minPossible: items.reduce((s, e) => s + e.range[0], 0),
        maxPossible: items.reduce((s, e) => s + e.range[1], 0),
        n: items.length, scenes,
        enough: items.length >= R.ENOUGH_N && scenes.length >= R.ENOUGH_SCENES,
        lean: balance <= -R.LEAN_AT ? 'left' : balance >= R.LEAN_AT ? 'right' : 'mixed',
        items,
      };
      if (items.some((e) => e.guven === 'düşük')) out.flags = [R.YENILEME_BAYRAGI];
      return out;
    });
  };

  // A free-text note counts as an explanation only if it carries words: "." or "-" is not an explanation.
  R.meaningful = (t) => (String(t == null ? '' : t).match(/[\p{L}\p{N}]/gu) || []).length >= 3;

  R.integrity = (evidence) => evidence.filter((e) => e.kind === 'integrity');
  R.notes = (evidence) => evidence.filter((e) => e.kind === 'note');

  S9.Rules = R;
})(typeof window !== 'undefined' ? window : globalThis);
