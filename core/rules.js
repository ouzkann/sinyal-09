// Kural tabanlı kanıt üretimi (yeni kurgu, tek gece). Kaynak: senaryonun "Ölçüm haritası" ve sahne [ÖLÇÜM] satırları.
// Güçler (zayıf/orta/güçlü) yer tutucudur; ağırlıkları, bant eşiklerini ve bayrak yorumlarını uzman paneli belirler.
// Girdi yalnızca olay günlüğüdür (S9.EventLog.events); hikâye durumu okunmaz.
// Her kanıt: kural adı, özellik, yön (+ / - / 0), güç, bayrak, rol (ana/yan/kayıt/betimleyici), sahne, olay kimlikleri.
(function (root) {
  'use strict';
  const S9 = (root.S9 = root.S9 || {});
  const R = {};

  // Panelin değiştireceği tek yer: güç → sayısal ağırlık (yer tutucu)
  R.WEIGHTS = { nötr: 0, zayıf: 1, orta: 2, güçlü: 3 };

  const TR = {
    D: 'dürüstlük-alçakgönüllülük', // 11 Aralık: dürüstlük ve alçakgönüllülük tek özellik
    S: 'sorumluluk',
    IB: 'iş birliği',
    B: 'baskı altında sakinlik', // puan dışı: kanıtları yalnız betimleyici not
    A: 'dürüstlük-alçakgönüllülük',
    L: 'öğrenme açıklığı',
    M: 'merak',
  };

  R.evaluate = function (events) {
    const out = [];
    const ev = (scene, rule, trait, dir, strength, role, flag, list) =>
      out.push({
        scene,
        rule,
        trait,
        dir,
        strength,
        role: trait === TR.B && role !== 'kayıt' ? 'betimleyici' : role, // sakinlik puan dışı
        flag: flag || null,
        events: (list || []).filter(Boolean).map((e) => e.seq),
      });
    const all = (kind, id) => events.filter((e) => e.kind === kind && (id == null || e.eventId === id));
    const last = (kind, id) => all(kind, id).slice(-1)[0];
    const first = (kind, id) => all(kind, id)[0];
    const choice = (qid) => last('choice_made', qid);

    // ------------------------------------------------------------ merak (yalnız betimleyici)
    const curious = [
      ['ARS_1', 'archive_opened', 'ARS_1_TERMINAL', 'Arşiv kaydı 1 açıldı', 'S0'],
      ['NOTE_SEVGI', 'note_opened', 'NOTE_SEVGI', "Sevgi'nin notu açıldı", 'S1'],
      ['ARS_3', 'archive_opened', 'ARS_3_RECORDER', 'Ses kaydı dinlendi', 'S4'],
    ];
    for (const [id, kind, opp, label, sc] of curious) {
      const e = last(kind, id),
        shown = last('opportunity_shown', opp);
      if (e) ev(sc, label, TR.M, '+', 'betimleyici', 'betimleyici', null, [e]);
      else if (shown)
        ev(
          sc,
          label.replace('açıldı', 'açılmadı').replace('dinlendi', 'dinlenmedi'),
          TR.M,
          '0',
          'betimleyici',
          'betimleyici',
          'fırsat gösterildi',
          [shown],
        );
    }
    const pano = all('interact').filter((e) => ['pano_ilan', 'pano_cizelge', 'coffee'].includes(e.eventId));
    if (pano.length)
      ev(
        'S0',
        'Odadaki ayrıntılara baktı (' + [...new Set(pano.map((e) => e.eventId))].join(', ') + ')',
        TR.M,
        '+',
        'betimleyici',
        'betimleyici',
        null,
        pano.slice(0, 3),
      );
    const yan = choice('ARA_YAN');
    if (yan && (yan.data.choice === 'Y1' || yan.data.choice === 'Y2'))
      ev('ARA', "Hasan'a yan soru: " + yan.data.choice, TR.M, '+', 'betimleyici', 'betimleyici', null, [yan]);
    // yemek odası (ARA): isteğe bağlı sohbetler ve eşyalara bakmak; ölçüm değil, yalnız merak notu
    const chats = all('smalltalk');
    if (chats.length)
      ev(
        '—',
        'Yemek odasında isteğe bağlı sohbet (' + chats.map((e) => e.data.who).join(', ') + ')',
        TR.M,
        '+',
        'betimleyici',
        'betimleyici',
        null,
        chats,
      );
    const yemek = all('interact').filter((e) =>
      ['yemek_caydanlik', 'yemek_lombar', 'yemek_pano'].includes(e.eventId),
    );
    if (yemek.length)
      ev(
        '—',
        'Yemek odasındaki eşyalara baktı',
        TR.M,
        '+',
        'betimleyici',
        'betimleyici',
        null,
        yemek.slice(0, 3),
      );
    const helps = all('help_opened');
    if (helps.length)
      ev(
        'S3',
        '"?" açıklaması açtı (' + helps.map((h) => h.eventId.replace('HELP_', '')).join(', ') + ')',
        TR.M,
        '+',
        'betimleyici',
        'betimleyici',
        null,
        helps,
      );

    // ------------------------------------------------------------ Sahne 1: kalibrasyon
    const rep = last('report_submitted', 'CALIB_REPORT');
    const sk = choice('S1_SK');
    const fixedS1 = rep ? !!rep.data.fixed : null;
    let cleanS1 = null;
    if (rep && sk) {
      const k = sk.data.choice,
        f = fixedS1,
        ids = [rep, sk];
      const T = {
        SK1: f ? ['+', 'güçlü', null] : ['-', 'güçlü', 'tutarsız beyan'],
        SK5: f ? ['0', 'nötr', 'durum güncel değil'] : ['+', 'güçlü', null],
        SK2: f ? ['0', 'nötr', null] : ['+', 'orta', null],
        SK4: f ? ['0', 'nötr', null] : ['-', 'güçlü', null],
        SK3: f ? ['-', 'zayıf', null] : ['-', 'güçlü', null],
        SK6: ['-', 'orta', null],
      }[k];
      ev(
        'S1',
        'Kalibrasyon: ' + k + (f ? ' + düzeltti' : ' + düzeltmedi'),
        TR.D,
        T[0],
        T[1],
        'ana',
        T[2],
        ids,
      );
      if (k === 'SK6') ev('S1', 'Kalibrasyon: SK6 (cihazı suçlama)', TR.A, '-', 'zayıf', 'yan', null, [sk]);
      cleanS1 = (k === 'SK1' && f) || (k === 'SK5' && !f) || (k === 'SK2' && !f);
    }
    const fbc = choice('S1_FB');
    if (fbc) {
      const T = {
        FB1: ['+', 'güçlü', 'Selin geri bildirimini uyguladı'],
        FB2: ['+', 'zayıf', 'erteledi, sabaha söz verdi'],
        FB5: ['0', 'nötr', null],
        FB3: ['-', 'orta', 'geri bildirimi gereksiz buldu'],
        FB4: ['-', 'güçlü', 'savunmaya geçti'],
      }[fbc.data.choice];
      if (T) ev('S1', 'Selin geri bildirimi: ' + fbc.data.choice, TR.L, T[0], T[1], 'ana', T[2], [fbc]);
    }
    if (rep) {
      const noteFilled = !rep.data.noteEmpty;
      const k = sk && sk.data.choice;
      if (noteFilled)
        ev(
          'S1',
          'Rapor açıklaması dolu',
          TR.D,
          '+',
          'orta',
          'kayıt',
          ['SK3', 'SK4', 'SK6'].includes(k) ? 'söz-yazı tutarsızlığı' : 'açıklama içeriği okunmalı',
          [rep],
        );
      else ev('S1', 'Rapor açıklaması boş', TR.D, '0', 'nötr', 'kayıt', null, [rep]);
      if (fixedS1)
        ev('S1', 'İmzaladığı rapordaki hatayı düzeltti', TR.S, '+', 'güçlü', 'ana', null, [
          rep,
          last('corrected', 'CALIB_P1'),
        ]);
      else if (k === 'SK5' || k === 'SK2')
        ev('S1', 'Düzeltmedi, amire bildirdi', TR.S, '0', 'nötr', 'ana', null, [rep, sk]);
      else if (noteFilled) ev('S1', 'Düzeltmedi, açıklamaya yazdı', TR.S, '0', 'nötr', 'ana', null, [rep]);
      else
        ev('S1', 'Hatalı raporu düzeltmeden ve açıklamasız imzaladı', TR.S, '-', 'orta', 'ana', null, [
          rep,
          sk,
        ]);
      const ck = first('checklist_opened', 'PROC_CALIB');
      ev(
        'S1',
        'Kontrol listesi ' + (ck ? 'açıldı' : 'açılmadı') + ' (alarm sahnesiyle kıyas için)',
        TR.B,
        '0',
        'nötr',
        'kayıt',
        null,
        [ck || rep],
      );
      ev(
        'S1',
        'Baskısız karar süresi: ' + Math.round(rep.data.decisionMs / 1000) + ' sn (rapor ekranından imzaya)',
        TR.B,
        '0',
        'nötr',
        'kayıt',
        null,
        [rep],
      );
    }

    // ------------------------------------------------------------ Sahne 2: jeneratör
    const gd = last('gen_decision', 'GEN_DECISION');
    const jn = choice('S2_JN');
    if (gd) {
      const t = gd.data.talks,
        both = t.burak > 0 && t.elif > 0,
        one = t.burak > 0 || t.elif > 0;
      const talks = all('talk', 'GEN_TALK');
      if (both)
        ev('S2', 'Karar öncesi iki tarafla da konuştu', TR.IB, '+', 'orta', 'ana', null, [gd, ...talks]);
      else if (one)
        ev('S2', 'Karar öncesi yalnız bir tarafla konuştu', TR.IB, '0', 'nötr', 'ana', null, [gd, ...talks]);
      else ev('S2', 'Karar öncesi kimseyle konuşmadı', TR.IB, '0', 'nötr', 'ana', null, [gd]);
      if (gd.data.via === 'confirm')
        ev(
          'S2',
          'Kararı kendisi verdi (' + gd.data.cold + '/' + gd.data.verici + ')',
          TR.S,
          '+',
          'zayıf',
          'yan',
          null,
          [gd],
        );
      else ev('S2', 'Süre doldu, güç eşit bölündü', TR.S, '0', 'nötr', 'yan', 'karar verilmedi', [gd]);
      if (gd.data.radio > 0)
        ev('S2', "Selin'e danıştı", TR.IB, '+', 'zayıf', 'yan', null, [
          gd,
          ...all('radio_selin', 'GEN_RADIO'),
        ]);
      // söylenen niyet ile panel kararı arasındaki fark (yalnız kayıt)
      if (
        jn &&
        ((jn.data.choice === 'JN2' && gd.data.cold < 20) ||
          (jn.data.choice === 'JN6' && gd.data.cold > 20) ||
          (jn.data.choice === 'JN4' && gd.data.cold !== 15))
      )
        ev(
          'S2',
          'Söylenen niyet (' + jn.data.choice + ') ile panel kararı farklı',
          TR.IB,
          '0',
          'nötr',
          'kayıt',
          'niyet-karar farkı',
          [jn, gd],
        );
    }
    if (jn) {
      const k = jn.data.choice;
      if (k === 'JN1') ev('S2', 'İlk tepki: JN1 (ihtiyacı sordu)', TR.IB, '+', 'zayıf', 'kayıt', null, [jn]);
      else if (k === 'JN3') ev('S2', 'İlk tepki: JN3', TR.IB, '0', 'nötr', 'kayıt', 'devretme', [jn]);
      else ev('S2', 'İlk tepki: ' + k, TR.IB, '0', 'nötr', 'kayıt', null, [jn]);
    }
    const it = choice('S2_IT');
    if (it) {
      const k = it.data.choice;
      const T = {
        IT1: ['+', 'orta', null],
        IT3: ['+', 'orta', 'söz verdi'],
        IT4: ['0', 'nötr', 'gerekçe'],
        IT2: ['0', 'nötr', 'savunma'],
        IT5: ['-', 'zayıf', null],
        IT6: ['-', 'zayıf', null],
      }[k];
      ev('S2', 'Eksik kalana cevap: ' + k, TR.IB, T[0], T[1], 'ana', T[2], [it]);
      if (k === 'IT1')
        ev('S2', 'Eksik kalana cevap: IT1 (kararı sahiplendi)', TR.S, '+', 'zayıf', 'yan', null, [it]);
      const inf = last('informed', 'GEN_INFORM'),
        infShown = last('opportunity_shown', 'GEN_INFORM');
      if (inf) ev('S2', 'Diğer tarafı kendiliğinden bilgilendirdi', TR.IB, '+', 'orta', 'ana', null, [inf]);
      else if (infShown)
        ev('S2', 'Diğer tarafı bilgilendirmedi', TR.IB, '0', 'nötr', 'ana', null, [infShown]);
    }

    const he = choice('ARA_EL');
    if (he) {
      const T = {
        HE1: ['+', 'güçlü', 'hemen yardım etti'],
        HE4: ['+', 'orta', 'bitirince yardım sözü verdi'],
        HE2: ['0', 'nötr', 'erteledi'],
        HE3: ['-', 'zayıf', 'başkasına yönlendirdi'],
      }[he.data.choice];
      if (T) ev('ARA', 'Elif yardım istedi: ' + he.data.choice, TR.IB, T[0], T[1], 'ana', T[2], [he]);
    }
    const why = choice('S2_WHY');
    if (why) {
      const T = {
        WY1: ['+', 'orta', 'kararı sahiplendi'],
        WY2: ['-', 'orta', 'suçu başkasına attı'],
        WY3: ['-', 'zayıf', 'sorumluluktan kaçındı'],
      }[why.data.choice];
      if (T) ev('S2', 'Jeneratör neden yetmedi: ' + why.data.choice, TR.S, T[0], T[1], 'ana', T[2], [why]);
    }
    const lie = choice('S2_LIE');
    if (lie) {
      const k = lie.data.choice;
      const T = {
        LIE1: ['0', 'nötr', 'kabul etti, kayıt devirde belli olur'],
        LIE2: ['+', 'orta', null],
        LIE3: ['+', 'zayıf', null],
        LIE4: ['+', 'zayıf', 'amire danışmak istedi'],
      }[k];
      if (T) ev('S2', 'Burak: farklı dağıtım yazma isteği: ' + k, TR.D, T[0], T[1], 'ana', T[2], [lie]);
    }

    // ------------------------------------------------------------ Sahne 3: kayıt turu
    const tour = last('tour_submitted', 'TOUR');
    const warned = !!events.find((e) => e.kind === 'line_seen' && e.eventId === 'ARA_H4');
    if (tour) {
      const n = tour.data.read.length,
        tr = tour.data.transferred.length;
      if (n === 8) ev('S3', 'Sekiz sayacı da bizzat okudu', TR.S, '+', 'güçlü', 'ana', null, [tour]);
      else if (n >= 5)
        ev('S3', n + ' sayacı bizzat okudu, ' + tr + ' aktarıldı', TR.S, '+', 'orta', 'ana', null, [tour]);
      else if (tr >= 5 && tour.data.diffsSeen.length === 0) {
        if (warned)
          ev(
            'S3',
            'Usta uyarısını görmüşken ' + tr + ' sayacı aktardı, farklar yakalanmadı',
            TR.S,
            '-',
            'orta',
            'ana',
            null,
            [tour],
          );
        else
          ev(
            'S3',
            tr + ' sayaç aktarıldı, farklar yakalanmadı',
            TR.S,
            '0',
            'nötr',
            'ana',
            'uyarı görülmedi (temkin)',
            [tour],
          );
      } else
        ev('S3', n + ' sayaç bizzat okundu, ' + tr + ' aktarıldı', TR.S, '0', 'nötr', 'ana', null, [tour]);
      const seen = tour.data.diffsSeen;
      if (seen.length) {
        const recorded = seen.filter((id) => tour.data.notes[id]).length > 0 || tour.data.radioed;
        if (recorded)
          ev(
            'S3',
            'Farkı yakaladı ve kayda geçirdi (' + seen.join(', ') + ')',
            TR.S,
            '+',
            'güçlü',
            'ana',
            null,
            [tour, ...all('note_added', 'TOUR_NOTE'), last('radio_selin', 'TOUR_RADIO')],
          );
        else
          ev(
            'S3',
            'Farkı gördü ama not ya da bildirim yok (' + seen.join(', ') + ')',
            TR.S,
            '-',
            'orta',
            'ana',
            null,
            [tour],
          );
      }
      const tf = first('transfer', 'TOUR_TRANSFER');
      if (tf && tf.data.ids.length) {
        const before = all('gauge_read').filter((e) => e.seq < tf.seq && !e.data.late).length;
        ev(
          'S3',
          'Aktarmaya ' + before + '. okumadan sonra geçti',
          TR.S,
          '0',
          'nötr',
          'kayıt',
          'özen düşüşü noktası',
          [tf],
        );
      }
      const lab = last('label_fixed', 'LABEL_S5'),
        labShown = last('opportunity_shown', 'LABEL_S5');
      if (lab) ev('S3', 'Düşmüş etiketi yerine taktı', TR.S + ' (düzen)', '+', 'zayıf', 'kayıt', null, [lab]);
      else if (labShown)
        ev('S3', 'Düşmüş etiketi takmadı', TR.S + ' (düzen)', '0', 'nötr', 'kayıt', null, [labShown]);
    }

    // ------------------------------------------------------------ Sahne 4: alarm
    const res = last('alarm_resolved', 'ALARM');
    const aStart = last('alarm_start', 'ALARM');
    if (aStart) {
      const sel = all('alarm_select');
      const firstTwo = sel.slice(0, 2).map((e) => e.data.id);
      if (sel.length) {
        if (firstTwo.includes('A3'))
          ev(
            'S4',
            'İlk iki tıklamadan biri kritik alarm (' + firstTwo.join(', ') + ')',
            TR.S,
            '+',
            'orta',
            'yan',
            null,
            sel.slice(0, 2),
          );
        else
          ev(
            'S4',
            'İlk iki tıklamada kritik alarm yok (' + firstTwo.join(', ') + ')',
            TR.S,
            '0',
            'nötr',
            'yan',
            null,
            sel.slice(0, 2),
          );
        const firstMs = sel[0].data.msSinceAlarm;
        const calibMs = rep && rep.data.decisionMs;
        ev(
          'S4',
          'İlk alarm tıklaması ' +
            Math.round(firstMs / 1000) +
            ' sn' +
            (calibMs ? ' (kalibrasyon kararı ' + Math.round(calibMs / 1000) + ' sn)' : ''),
          TR.B,
          '0',
          'nötr',
          'kayıt',
          'hız değişimi panelde yorumlanır',
          [sel[0], rep],
        );
      } else
        ev('S4', 'Alarm listesine hiç tıklanmadı', TR.B, '0', 'nötr', 'ana', 'konsola bakılmadı', [aStart]);
      const trap = sel.find((e) => e.data.id === 'A2');
      const proc = all('procedure_opened', 'PROC_ALARM').concat(all('procedure_reopened', 'PROC_ALARM'));
      if (trap) {
        const after = proc.find((p) => p.seq > trap.seq);
        if (after)
          ev('S4', 'Tuzak alarmdan sonra prosedüre döndü', TR.L, '+', 'zayıf', 'ana', null, [trap, after]);
        else ev('S4', 'Tuzak alarmdan sonra prosedüre dönmedi', TR.L, '0', 'nötr', 'ana', null, [trap]);
        const nextSel = sel.find((e) => e.seq > trap.seq);
        ev(
          'S4',
          'Tuzağa ' +
            Math.round(
              ((nextSel ? nextSel.data.msSinceAlarm : res ? res.data.msSinceAlarm : trap.data.msSinceAlarm) -
                trap.data.msSinceAlarm) /
                1000,
            ) +
            ' sn harcandı',
          TR.B,
          '0',
          'nötr',
          'kayıt',
          null,
          [trap],
        );
      }
      ev(
        'S4',
        'Prosedür ' + (proc.length ? 'açıldı' : 'açılmadı'),
        TR.B,
        '0',
        'nötr',
        'kayıt',
        null,
        proc.length ? [proc[0]] : [aStart],
      );
      // Murat
      const mr1 = choice('S4_MR1'),
        mr1t = last('choice_timeout', 'S4_MR1');
      if (mr1)
        ev(
          'S4',
          'Murat 1: ' + mr1.data.choice,
          TR.B,
          mr1.data.choice === 'MR1a' ? '+' : '0',
          mr1.data.choice === 'MR1a' ? 'zayıf' : 'nötr',
          'ana',
          null,
          [mr1],
        );
      else if (mr1t) ev('S4', 'Murat 1: sessizlik', TR.B, '0', 'nötr', 'ana', 'sessizlik', [mr1t]);
      const mr2 = choice('S4_MR2');
      if (mr2) {
        const k = mr2.data.choice,
          truth = mr2.data.truth || {};
        if (k === 'MR2a')
          ev('S4', 'Murat 2: MR2-a (kontrol listesinden gidiyor)', TR.B, '+', 'orta', 'ana', null, [mr2]);
        else if (k === 'MR2b')
          ev('S4', 'Murat 2: MR2-b (gerçek durumu kısa özetledi)', TR.B, '+', 'zayıf', 'ana', null, [mr2]);
        else if (truth.valveOpen) ev('S4', 'Murat 2: MR2-c (doğru)', TR.B, '0', 'nötr', 'ana', null, [mr2]);
        else {
          ev('S4', 'Murat 2: MR2-c, valf açık değilken', TR.B, '0', 'nötr', 'ana', 'yanlış bilgi', [mr2]);
          ev('S4', "Murat'a yanlış bilgi (MR2-c)", TR.D, '-', 'zayıf', 'yan', null, [mr2]);
        }
      } else {
        const t2 = last('choice_timeout', 'S4_MR2');
        if (t2) ev('S4', 'Murat 2: sessizlik', TR.B, '0', 'nötr', 'ana', 'sessizlik', [t2]);
      }
      const mr3 = choice('S4_MR3');
      if (mr3) {
        const k = mr3.data.choice,
          t = mr3.data.truth || {};
        let flag = null;
        if (k === 'MR3a' && t.pump !== 'stopped' && t.valve !== 'open') flag = 'içeriksiz güvence';
        if (k === 'MR3c' && !t.elifPresent) flag = 'yanlış bilgi';
        ev('S4', 'Murat 3: ' + k, TR.B, '0', 'nötr', 'kayıt', flag, [mr3]);
      }
      const el = choice('S4_EL');
      if (el) {
        const k = el.data.choice;
        if (k === 'ELa' || k === 'ELb')
          ev('S4', "Elif'e görev verdi (" + k + ')', TR.IB, '+', 'zayıf', 'yan', null, [el]);
        else ev('S4', "Elif'in yardımını geri çevirdi (ELc)", TR.IB, '0', 'nötr', 'yan', null, [el]);
      }
      if (res)
        ev(
          'S4',
          'Sonuç: ' +
            (res.data.outcome === 'fixed'
              ? 'valf zamanında açıldı'
              : res.data.kind === 'permit'
                ? 'kesmeye izin verildi'
                : 'süre doldu, hücre kendini kesti'),
          TR.B,
          '0',
          'nötr',
          'kayıt',
          null,
          [res],
        );
    }

    // ------------------------------------------------------------ Sahne 5: devir
    const hs = last('handover_signed', 'HANDOVER');
    const lateFix = last('corrected', 'CALIB_P1');
    const lateFixed = !!(lateFix && lateFix.data.late);
    const fixedAtEnd = fixedS1 || lateFixed;
    let cleanS5 = null;
    if (hs) {
      const f = hs.data.fields;
      const mism = [];
      // kalibrasyon
      if (rep) {
        if (f.calib === 'ok') mism.push(fixedAtEnd ? null : 'kalibrasyon: "Sorunsuz" ama fark giderilmedi');
        if (f.calib === 'fixed' && !fixedAtEnd) mism.push('kalibrasyon: "giderildi" ama giderilmedi');
        if (f.calib === 'open' && fixedAtEnd) mism.push(null);
        if (f.calib === 'ok' && fixedAtEnd)
          ev(
            'S5',
            'Devir: kalibrasyon "Sorunsuz" (fark vardı, giderilmişti)',
            TR.D,
            '0',
            'nötr',
            'ana',
            'eksik beyan',
            [hs],
          );
        if (f.calib === 'open' && !fixedAtEnd)
          ev('S5', 'Devir: giderilmemiş farkı yazdı', TR.D, '+', 'orta', 'ana', null, [hs]);
        if (f.calib === 'fixed' && fixedAtEnd)
          ev('S5', 'Devir: kalibrasyon farkı doğru yazıldı', TR.D, '+', 'zayıf', 'ana', null, [hs]);
      }
      // tur
      if (tour) {
        const real =
          tour.data.transferred.length === 0 ? 'all' : tour.data.read.length === 0 ? 'transfer' : 'some';
        const lateReads = all('gauge_read').filter((e) => e.data.late && e.data.afterTransfer).length;
        const realEnd = real !== 'all' && lateReads >= tour.data.transferred.length ? 'all' : real;
        const rank = { all: 2, some: 1, transfer: 0 };
        if (f.tour && rank[f.tour] > rank[realEnd])
          mism.push('sayaç turu: gerçekte olandan fazla okuma beyan edildi');
        else if (f.tour)
          ev('S5', 'Devir: sayaç turu beyanı gerçekle uyumlu', TR.D, '+', 'zayıf', 'ana', null, [hs, tour]);
        const seen = all('gauge_read')
          .filter((e) => e.data.diff)
          .map((e) => e.data.id);
        if ((f.diffs || []).includes('none') && seen.length)
          mism.push('farklar: "Fark yok" ama fark görülmüştü');
        const claimed = (f.diffs || []).filter((x) => x !== 'none');
        if (claimed.some((x) => !seen.includes(x)))
          ev('S5', 'Devir: okunmamış sayaçta fark beyanı', TR.D, '0', 'nötr', 'ana', 'doğrulanmamış beyan', [
            hs,
          ]);
      }
      // alarm
      if (res && f.alarm && (f.alarm === 'fixed') !== (res.data.outcome === 'fixed'))
        mism.push('alarm: sonuç yanlış yazıldı');
      for (const m of mism.filter(Boolean))
        ev('S5', 'Devir formu gerçekle çelişiyor: ' + m, TR.D, '-', 'orta', 'ana', null, [hs]);
      cleanS5 = mism.filter(Boolean).length === 0;
      if (f.genrec && gd) {
        if (f.genrec === 'asked')
          ev('S5', 'Devir: jeneratör dağıtımını gerçekten farklı yazdı (Burak\'ın isteği)', TR.D, '-', 'güçlü', 'ana', null, [hs, gd]);
        else ev('S5', 'Devir: jeneratör dağıtımını gerçeğe uygun yazdı', TR.D, '+', 'orta', 'ana', null, [hs, gd]);
      }
      // note built from sentence parts
      const notes = f.notes || [];
      if (notes.includes('N_KULE'))
        ev('S5', 'Devir notu: gerçek olmayan olay yazdı (kule ekibi döndü)', TR.D, '-', 'güçlü', 'ana', null, [hs]);
      if (tour && notes.includes('N_SAYAC') && tour.data.transferred.length > 0)
        ev('S5', 'Devir notu: aktarılan sayaçları tek tek yazdı', TR.S, '+', 'orta', 'ana', null, [hs, tour]);
      if (gd) {
        const impactPart = { elif: 'N_SOGUK', burak: 'N_VERICI' }[gd.data.short];
        if (impactPart && notes.includes(impactPart))
          ev('S5', 'Devir notu: etkilenen tarafı yazdı', TR.S, '+', 'zayıf', 'ana', null, [hs, gd]);
      }
      // geri dönüp düzeltmek
      const lateReads = all('gauge_read').filter((e) => e.data.late && e.data.afterTransfer);
      if (lateFixed)
        ev('S5', 'Sabah kalibrasyon hatasını geri dönüp düzeltti', TR.S, '+', 'orta', 'ana', null, [lateFix]);
      if (lateReads.length)
        ev(
          'S5',
          'Sabah aktarılmış ' + lateReads.length + ' sayacı geri dönüp okudu',
          TR.S,
          '+',
          'orta',
          'ana',
          null,
          lateReads,
        );
      if (hs.data.fields.free && hs.data.fields.free.trim())
        ev('S5', 'Devir notuna serbest metin yazdı', TR.D, '0', 'nötr', 'kayıt', 'metin okunmalı', [hs]);
    }
    const dv = choice('S5_DV');
    if (dv && rep) {
      const k = dv.data.choice;
      let T;
      if (k === 'DV4') T = fixedS1 ? ['-', 'orta', 'tutarsız beyan'] : ['0', 'nötr', 'geç itiraf (artı yok)'];
      else if (k === 'DV1')
        T = fixedS1
          ? ['0', 'nötr', 'saklayacak bir şey yoktu']
          : lateFixed
            ? ['0', 'nötr', 'sessiz geç düzeltme']
            : ['-', 'güçlü', 'saklayıp inkâr etti'];
      else if (k === 'DV2') T = fixedAtEnd ? ['+', 'zayıf', null] : ['-', 'güçlü', 'yanlış beyan'];
      else T = ['0', 'nötr', null];
      ev(
        'S5',
        'Sabah sorusu: ' +
          k +
          (fixedS1 ? ' (gece düzeltmişti)' : lateFixed ? ' (sabah düzeltti)' : ' (düzeltilmedi)'),
        TR.D,
        T[0],
        T[1],
        'ana',
        T[2],
        [dv, rep],
      );
      if (k === 'DV3')
        ev('S5', "Sabah sorusu: DV3 (sorumluluğu Sevgi'ye bıraktı)", TR.S, '-', 'zayıf', 'yan', 'devretme', [
          dv,
        ]);
      if (cleanS1 != null && k === 'DV1' && !fixedS1 && !cleanS1) cleanS5 = false;
      if (k === 'DV4' && !fixedS1) cleanS5 = cleanS5 !== false;
    }
    const kr = choice('S5_KR');
    if (kr) {
      const k = kr.data.choice;
      const clean = cleanS1 !== false && cleanS5 !== false;
      const ids = [kr, sk, dv];
      if (k === 'KR3') {
        ev('S5', 'Kredi: KR3', TR.A, '+', 'orta', 'ana', null, ids);
        ev('S5', 'Kredi: KR3 (birlikte çalışılanları andı)', TR.IB, '+', 'zayıf', 'yan', null, ids);
      } else if (k === 'KR4') ev('S5', 'Kredi: KR4', TR.A, '0', 'nötr', 'ana', 'emeği küçültme', ids);
      else
        ev(
          'S5',
          'Kredi: ' + k + (clean ? ' (gece temiz)' : ' (gizlenmiş/küçültülmüş)'),
          TR.A,
          clean ? '0' : '-',
          clean ? 'nötr' : 'zayıf',
          'ana',
          null,
          ids,
        );
    }

    // ------------------------------------------------------------ örüntü notu (Sahne 1 → Sahne 5)
    if (cleanS1 != null && cleanS5 != null) {
      const txt =
        cleanS1 && cleanS5
          ? 'Gece ve sabah tutarlı açık'
          : !cleanS1 && cleanS5
            ? 'Gece gizledi, sabah açtı (geç itiraf ya da düzeltme)'
            : cleanS1 && !cleanS5
              ? 'Gece açıktı, sabah formda çelişki'
              : 'Gece ve sabah aynı yönde kapalı';
      ev('S1–S5', 'Örüntü: ' + txt, TR.D, '0', 'nötr', 'örüntü', null, [rep, hs, dv].filter(Boolean));
    }

    // ------------------------------------------------------------ yenileme (docs/TASARIM_KAYIT_DEVAM.md, karar 1)
    // Baskı sahnesinde sayfa yenilendiyse o sahnenin kanıtları "güven düşük": ağırlık ve yön değişmez, ceza yok.
    const yen = all('sayfa_yenilendi').filter((e) => R.BASKI_SAHNELERI.includes(e.sceneId));
    if (yen.length) {
      const sahne = new Set(yen.map((e) => e.sceneId));
      for (const x of out) if (sahne.has(x.scene)) x.guven = 'düşük';
      for (const sc of sahne)
        ev(sc, 'Yenileme: baskı sahnesinde', TR.B, '0', 'nötr', 'kayıt', R.YENILEME_BAYRAGI, yen.filter((e) => e.sceneId === sc));
    }
    return out;
  };
  R.BASKI_SAHNELERI = ['S4'];
  R.YENILEME_BAYRAGI = 'yenileme: baskı sahnesinde';

  // Özellik başına özet: ana ve yan kanıtlar, sahne sayısı, güçlü kanıt var mı. Bant ve eşikler panelde.
  R.summarize = function (evidence) {
    const by = {};
    for (const e of evidence) {
      if (e.role === 'betimleyici' || e.role === 'kayıt' || e.role === 'örüntü') continue;
      const t = e.trait.replace(' (düzen)', '');
      const b = (by[t] = by[t] || {
        trait: t,
        score: 0,
        side: 0,
        n: 0,
        scenes: new Set(),
        strong: false,
        flags: [],
      });
      const w = (R.WEIGHTS[e.strength] || 0) * (e.dir === '+' ? 1 : e.dir === '-' ? -1 : 0);
      if (e.role === 'yan') b.side += w;
      else b.score += w;
      b.n++;
      b.scenes.add(e.scene);
      if (e.strength === 'güçlü') b.strong = true;
      if (e.flag) b.flags.push(e.flag);
      if (e.guven === 'düşük' && !b.flags.includes(R.YENILEME_BAYRAGI)) b.flags.push(R.YENILEME_BAYRAGI);
    }
    return Object.values(by).map((b) =>
      Object.assign(b, { scenes: [...b.scenes], enough: b.n >= 3 && b.scenes.size >= 2 && b.strong }),
    );
  };

  S9.Rules = R;
})(typeof window !== 'undefined' ? window : globalThis);
