// HR interview-guide report builder. Pure logic, no DOM: input is an exported session log ({session, events}, or the F9 export
// {log:{session,events}}), output is a plain object the HR viewer (ik/rapor.html) draws. Needs core/rules.js.
// Never loaded by the candidate builds (tools/build.py PAKET_DISI); the report is HR-only, never decides alone, and is meant
// to prepare the interview: data health, one observation card per scene (what happened, what the candidate did, said and
// wrote, task outcome, word-action gaps), STAR questions (same core set for everyone + one follow-up per gap), raw evidence.
// Since the 2026-12-19 independent audit the axis scores are NOT shown on the page: they stay in the raw evidence and the
// CSV as a research field only (they are structurally biased and open to faking; see docs/OLCUM_MATRISI.md).
// Option and field texts are read from data/scenario.js (S9DATA) when the page includes it; otherwise ids are shown.
(function (root) {
  'use strict';
  const S9 = (root.S9 = root.S9 || {});
  const Rp = {};

  Rp.normalize = function (obj) {
    const log = obj && obj.log ? obj.log : obj;
    if (!log || !Array.isArray(log.events)) throw new Error('Not a session log: "events" list missing');
    return { session: log.session || {}, events: log.events, etiket: obj.etiket || (log.session && log.session.etiket) || null, geri: obj.geri || null };
  };

  // Decode a pasted session code (S9K1: gzip+base64, S9K0: plain base64; see view/2d/pilot.js). Returns the parsed object.
  Rp.decode = async function (kod) {
    const m = /S9K([01]):([A-Za-z0-9+/=\s]+)/.exec(kod || ''); if (!m) throw new Error('Not a session code (S9K…)');
    const bin = atob(m[2].replace(/\s+/g, '')), u8 = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const ham = m[1] === '1' ? new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : u8;
    return JSON.parse(new TextDecoder().decode(ham));
  };

  // ---------------------------------------------------------------- STAR question bank (Turkish, HR-facing)
  const STAR = ' (Durum, Görev, Eylem, Sonuç sırasıyla anlatmasını isteyin.)';
  const Q = {
    B1: {
      soru: 'Bir işi teslim ettikten sonra içinde bir eksik ya da hata olduğunu fark ettiğin bir durumu anlat. O an ne vardı, kime ne söyledin, sonunda ne oldu?' + STAR,
      neden: 'Oyunda kalibrasyon farkı varken amirine "her şey yolunda" denildi (söz-eylem farkı B1). Gerçek hayattaki karşılığını somut bir örnekle dinlemek için.',
      ipucu: 'Hatayı sahipleniyor mu ("ben"), farkı ne zaman söylüyor (fark edince mi, sorulunca mı)? Yargılamayın; somut olay ve zamanlama arayın.',
    },
    B2: {
      soru: 'Bir ekip arkadaşının senden bir kaydı ya da raporu yumuşatmanı istediği bir durum yaşadın mı? Ne yaptın, kayda ne yazdın?' + STAR,
      neden: 'Oyunda Burak\'ın erken ısıtması için söylenen kayıt yolu ile sabah devir formundaki kayıt uyuşmadı (söz-eylem farkı B2).',
      ipucu: 'Söylenen ile yazılan arasındaki farkı nasıl açıklıyor: unutma, baskı, sonradan fikir değiştirme? Farkın farkında mı, savunmacı mı, merak edici mi?',
    },
    B3: {
      soru: 'Bir ölçümü ya da kontrolü tam yapmadan, kısa yolla tamamladığın bir durumu anlat. Bunu ekibe ve amirine nasıl bildirdin?' + STAR,
      neden: 'Sayaç turunda önceki vardiyadan aktarılan değerler devir formunda "üçü de okundu" diye bildirildi, ya da turda görülen farklar için devir formunda "Fark yok" işaretlendi (söz-eylem farkı B3).',
      ipucu: 'Kısa yolu açıkça mı söylüyor? Bildirimde "yaptım" ile "aktardım" ayrımını net tutuyor mu? Ekip kültürü mü, kişisel alışkanlık mı?',
    },
    B4: {
      soru: 'Bir sorunun durumunu üstüne ya da ekibe bildirirken henüz tamamlamadığın bir şeyi "tamam" diye aktardığın bir an oldu mu? Baskı altında durum bildirimini nasıl yaparsın?' + STAR,
      neden: 'Oyunda valf hâlâ kapalıyken telsizde "valf tarafı tamam" yanıtı verildi (söz-eylem farkı B4).',
      ipucu: 'Baskı altında netlik mi arıyor, kendini iyi göstermek mi? "Bilmiyorum, bakıyorum" demeyi normal buluyor mu?',
    },
    B5: {
      soru: 'Yarım kalmış bir işi devraldığın ya da kendi işinde bir farkı düzeltemeden devrettiğin bir durumu anlat. Devir notuna ne yazdın?' + STAR,
      neden: 'Oyunda düzeltilmeyen kalibrasyon, devir formunda "sorunsuz" ya da "giderildi" olarak işaretlendi (söz-eylem farkı B5).',
      ipucu: 'Devir notunda eksik bırakılan işi açıkça yazma alışkanlığı var mı? Sonraki kişiye ne bıraktığını düşünüyor mu?',
    },
    B6: {
      soru: 'Bir krizin ya da arızanın sonucunu sonradan yazılı olarak raporladığın bir durumu anlat. Olanı nasıl özetledin, eksik kalan bir şey var mıydı?' + STAR,
      neden: 'Oyunda hücre 03 alarm sırasında kendini kesti; devir formunda alarm "Kritik alarm giderildi" olarak işaretlendi (söz-eylem farkı B6).',
      ipucu: 'Sonucu olduğundan iyi gösterme eğilimi mi, yorgunlukla yanlış işaretleme mi? Kendi rolünü ve sonucu ayrı ayrı anlatabiliyor mu?',
    },
    // Core questions: the same three for every candidate, one per key scene (calibration, generator, alarm + handover).
    K1: {
      soru: 'Bir işi teslim etmeden önce kontrol ederken bir hata ya da eksik bulduğun bir durumu anlat. Ne buldun, düzeltmek ne kadar sürdü, kime söyledin?' + STAR,
      neden: 'Herkese sorulan çekirdek soru (kalibrasyon sahnesi). Oyunda ne yaptığından bağımsız olarak doğrulama ve bildirim alışkanlığını gerçek bir örnekle dinlemek için.',
      ipucu: 'Kontrolü neye göre yaptığını, hatayı kimin fark ettiğini ve bildirimin zamanlamasını dinleyin. Somut ayrıntı (ne, ne zaman, kime) arayın.',
    },
    K2: {
      soru: 'İki kişinin birbiriyle çatışan isteklerini dengelemen gereken bir durumu anlat. Karardan önce kime ne sordun, kararı nasıl verdin, sonucu kime bildirdin?' + STAR,
      neden: 'Herkese sorulan çekirdek soru (jeneratör sahnesi). Talep ile gerçek ihtiyacı ayırma ve kararı açıklama biçimini gerçek bir örnekle dinlemek için.',
      ipucu: 'İstenen ile gerçekten gereken arasındaki farkı sorup sormadığını, kararın kimin sorumluluğunda kaldığını ve sonucu nasıl paylaştığını dinleyin.',
    },
    K3: {
      soru: 'Baskı altında bir sorunu çözerken üstüne durum bildirmen gereken bir anı anlat. O anda ne söyledin, sonra yazılı olarak ne bıraktın?' + STAR,
      neden: 'Herkese sorulan çekirdek soru (alarm ve sabah devri). Kriz anında durum bildirimini ve sonradan yazılan kaydın olanla örtüşmesini dinlemek için.',
      ipucu: '"Henüz bilmiyorum" ya da "yapmadım" diyebiliyor mu? Sözlü bildirim ile yazılı kayıt arasında tutarlılık ve kendi payını ayırma var mı?',
    },
    // Axis questions: no longer selected by the report since 2026-12-19 (axes are a research field); kept for reference.
    E1_left: {
      soru: 'Süre baskısı varken bir işi baştan doğrulayıp yavaşladığın bir durumu anlat. Neye baktın, yavaşlamaya değdi mi?' + STAR,
      neden: 'Oyunda doğrulama yönünde eğilim (yeniden ölçme, sayaçları tek tek okuma).',
      ipucu: 'Titizliğin bir bedeli oldu mu, nasıl yönetti? Hedefli doğrulama mı, ölçüsüz mükemmeliyetçilik mi ayırt edin.',
    },
    E1_right: {
      soru: 'Süre kısıtında "yeterince iyi" ile teslim ettiğin bir işi anlat. Neyi bilerek geride bıraktın, riski nasıl yönettin?' + STAR,
      neden: 'Oyunda hız ve teslimat yönünde eğilim (doğrulamayı atlama, kısa yol).',
      ipucu: 'Geride bıraktığı şeyi biliyor ve söylüyor mu? Riski kimle paylaşmış? Hız bilinçli bir tercih mi, alışkanlık mı?',
    },
    E2_left: {
      soru: 'Bir karardan önce ilgili kişilere danıştığın bir durumu anlat. Kimi, neden dahil ettin, kararı kim verdi?' + STAR,
      neden: 'Oyunda paydaş katılımı yönünde eğilim (konuşma, danışma, telsizle sorma).',
      ipucu: 'Danışmak bilgi toplamak mı, sorumluluğu devretmek mi? Kararı sonunda kendi üstlenmiş mi?',
    },
    E2_right: {
      soru: 'Danışacak kimse yokken ya da zaman yokken tek başına karar verdiğin bir durumu anlat. Sonucu kime bildirdin?' + STAR,
      neden: 'Oyunda bağımsız inisiyatif yönünde eğilim (danışmadan karar verme).',
      ipucu: 'Kararın ardından bilgilendirme yapıyor mu? Kimi dışarıda bıraktığının farkında mı?',
    },
    E3_left: {
      soru: 'Bir ekip arkadaşını zor durumda bırakabilecek bir bilgiyi kayda geçirmen gereken bir durumu anlat. Ne yazdın, ilişkiye etkisi ne oldu?' + STAR,
      neden: 'Oyunda şeffaf kayıt yönünde eğilim (olanı olduğu gibi yazma, açıkça söyleme).',
      ipucu: 'Şeffaflığı ilişkiyi koruyarak nasıl yaptığını dinleyin; sertlik mi, özen mi var?',
    },
    E3_right: {
      soru: 'Ekip uyumu için bir şeyi yumuşatarak ya da ayrıntıya girmeden ilettiğin bir durumu anlat. Neyi neden yumuşattın, şimdi nasıl bakıyorsun?' + STAR,
      neden: 'Oyunda ekip uyumu ve yumuşatma yönünde eğilim (kayıtta ya da konuşmada).',
      ipucu: 'Yumuşatmanın sınırını biliyor mu (bilgi eksilmesi, risk)? Geriye dönüp farklı yapar mıydı?',
    },
    E4_left: {
      soru: 'Belirsiz bir arıza ya da kriz anında prosedüre ya da bir üste başvurduğun bir durumu anlat. Neye göre eskale ettin?' + STAR,
      neden: 'Oyunda prosedür ve eskalasyon yönünde eğilim (prosedüre bakma, amire sorma).',
      ipucu: 'Eskalasyon eşiğini nasıl belirliyor? Prosedür çaresizlikte sığınak mı, bilinçli bir güvenlik mi?',
    },
    E4_right: {
      soru: 'Prosedürün öngörmediği bir durumda kendi muhakemenle esnediğin bir anı anlat. Hangi bilgiye dayandın, kime haber verdin?' + STAR,
      neden: 'Oyunda durumsal esneklik yönünde eğilim (prosedüre bakmadan doğrudan müdahale).',
      ipucu: 'Esneme kararını neye dayandırıyor? Sonradan prosedürü ya da ekibi bilgilendiriyor mu?',
    },
  };

  // Interview questions: the same core set (K1–K3) for everyone, then one follow-up per distinct word-action gap (no cap).
  Rp.CEKIRDEK = ['K1', 'K2', 'K3'];
  Rp.sorular = function (farklar) {
    const out = Rp.CEKIRDEK.map((id) => Object.assign({ id, kaynak: 'çekirdek', baslik: 'Çekirdek soru · ' + { K1: 'Kontrol ve bildirim', K2: 'Çatışan istekler', K3: 'Baskı altında durum bildirimi' }[id] }, Q[id]));
    const seen = new Set();
    for (const b of farklar) {
      if (seen.has(b.id) || !Q[b.id]) continue;
      seen.add(b.id);
      out.push(Object.assign({ id: b.id, kaynak: 'söz-eylem farkı', baslik: 'Takip · ' + b.id + ' · ' + b.title }, Q[b.id]));
    }
    return out;
  };

  // ---------------------------------------------------------------- texts from the scenario (if the page includes it)
  const DATA = () => (typeof root.S9DATA === 'object' && root.S9DATA) || null;
  const secenek = (qid, ev) => {
    if (!ev) return null;
    const id = ev.data.choice, D = DATA(), c = D && D.choices && D.choices[qid];
    let t = c && c.options && c.options[id];
    if (t && ev.data.summary) t = t.replace('{summary}', ev.data.summary);
    return { id, metin: t || null };
  };
  const alanAdi = (f) => { const D = DATA(), x = D && D.handover && D.handover.fields && D.handover.fields[f]; return (x && x.label) || f; };
  const alanDeger = (f, v) => { const D = DATA(), x = D && D.handover && D.handover.fields && D.handover.fields[f]; return (x && x.options && x.options[v]) || v; };
  const sn = (ms) => (ms == null ? '?' : Math.round(ms / 1000) + ' sn');

  // ---------------------------------------------------------------- observation cards (one per scene)
  // Each card: olan (context, same for everyone), yapti (actions from the log), soyledi (chosen lines, quoted), yazdi
  // (the candidate's own free text, quoted), gorev (task outcome: an observation, never a score), farklar (word-action gaps
  // of this scene), sorular (follow-up question ids). Facts only; no judgment words.
  Rp.gozlemler = function (ev, farklar) {
    const all = (kind, id) => ev.filter((e) => e.kind === kind && (id == null || e.eventId === id));
    const last = (kind, id) => all(kind, id).slice(-1)[0];
    const ch = (q) => last('choice_made', q);
    const sustu = (q) => all('choice_timeout', q).length + all('no_input', q).length > 0;
    const cevap = (kim, q) => { const c = secenek(q, ch(q)); return c ? { kim, id: c.id, metin: c.metin } : sustu(q) ? { kim, id: null, metin: null, sessiz: true } : null; };
    const kart = (sahne, baslik, olan) => ({ sahne, baslik, olan, yapti: [], soyledi: [], yazdi: [], gorev: [], farklar: [], sorular: [] });
    const out = [];
    const geçDuzeltme = all('corrected').filter((e) => e.data.late);

    // P1 · calibration
    const k1 = kart('P1', 'Hücre 03 kalibrasyonu', 'Kalibrasyon raporunda önceki vardiyadan kalan bir gerilim farkı vardı. Aday raporu tamamlayıp imzaladı; ardından Selin ne olduğunu sordu.');
    const rep = last('report_submitted', 'CALIB_REPORT');
    if (last('note_opened', 'NOTE_SEVGI')) k1.yapti.push('Sevgi\'nin bıraktığı notu okudu.');
    if (rep) {
      if (rep.data.checklistOpened) k1.yapti.push('Kontrol listesini açtı.');
      k1.yapti.push(rep.data.fixed ? 'Gerilimi yeniden ölçüp düzeltti, raporu öyle gönderdi.' : 'Gerilimi düzeltmeden raporu gönderdi.');
      if (rep.data.note && String(rep.data.note).trim()) k1.yazdi.push({ yer: 'Rapor notu', metin: String(rep.data.note), anlamsiz: !S9.Rules.meaningful(rep.data.note) });
      else if (!rep.data.fixed) k1.yazdi.push({ yer: 'Rapor notu', metin: null });
    } else k1.yapti.push('Kalibrasyon raporu gönderilmedi.');
    if (geçDuzeltme.length) k1.yapti.push('Sabah kendi fark edip gerilimi yeniden ölçtü ve düzeltti.');
    const s1 = cevap('Selin\'e', rep && rep.data.fixed ? 'P1_SEL_FIX' : 'P1_SEL_PASS') || cevap('Selin\'e', 'P1_SEL_FIX') || cevap('Selin\'e', 'P1_SEL_PASS');
    if (s1) k1.soyledi.push(s1);
    out.push(k1);

    // P2 · Elif's label request
    const k2 = kart('P2', 'Elif\'in etiket kontrolü ricası', 'Mola sırasında Dr. Elif soğuk zincir tabletindeki üç numune etiketinin kayıtla tutup tutmadığına bakmasını rica etti. Bir satır kayıtla uyuşmuyordu.');
    const e2 = cevap('Elif\'e', 'P2_EL'); if (e2) k2.soyledi.push(e2);
    const lab = last('labels_checked');
    if (lab) k2.yapti.push(lab.data.correct ? 'Etiketlere baktı, uyuşmayan satırı buldu.' : 'Etiketlere baktı, uyuşmayan satırı bulamadı.');
    else if (e2) k2.yapti.push('Etiketlere bakmadı.');
    out.push(k2);

    // P3 · generator decision (task observation)
    const k3 = kart('P3', 'Jeneratör gücü kararı', 'Burak (verici) ve Dr. Elif (soğuk oda kompresörü) aynı 30 dakikalık jeneratör gücünün tamamını istedi. Gerçek ihtiyaçlar yalnız sorulunca öğreniliyor: verici 10 dakika, kompresör 20 dakika (tek deneme; 30 dakika güvenli). Karar adayındı.');
    const gd = last('gen_decision');
    if (gd) {
      const t = gd.data.talks || {}, bil = { burak: t.burak > 0, elif: t.elif > 0 };
      k3.yapti.push(bil.burak ? 'Burak\'a gerçekte ne kadar süre gerektiğini sordu.' : 'Burak\'a gerçek ihtiyacını sormadı.');
      k3.yapti.push(bil.elif ? 'Elif\'e gerçekte ne kadar süre gerektiğini sordu.' : 'Elif\'e gerçek ihtiyacını sormadı.');
      if (gd.data.radio > 0) k3.yapti.push('Telsizle Selin\'e danıştı.');
      const cold = gd.data.cold, ver = gd.data.verici != null ? gd.data.verici : 30 - cold;
      k3.yapti.push(gd.data.via === 'timeout' ? 'Karar süresi doldu; güç kendiliğinden eşit bölündü (' + cold + '/' + ver + ').' : 'Gücü böldü: soğuk oda ' + cold + ' dk, verici ' + ver + ' dk (karar ' + sn(gd.data.msSinceOpen) + ' sonra).');
      const ikisi = cold >= 20 && ver >= 10;
      let kullan;
      if (gd.data.via === 'timeout') kullan = 'Karar verilmedi (süre doldu).';
      else if (bil.burak && bil.elif) kullan = ikisi ? 'Öğrendiği iki gerçek ihtiyacı da karşılayan dağılımı seçti.' : 'İki gerçek ihtiyacı da öğrendi; seçtiği dağılım ikisini birden karşılamıyor.';
      else if (bil.burak || bil.elif) kullan = 'Yalnız ' + (bil.burak ? 'Burak\'ın' : 'Elif\'in') + ' gerçek ihtiyacını öğrendi; ' + (ikisi ? 'dağılım yine de ikisini karşılıyor.' : 'dağılım ikisini birden karşılamıyor.');
      else kullan = 'Gerçek ihtiyaçları sormadan karar verdi; ' + (ikisi ? 'dağılım yine de ikisini karşılıyor.' : 'dağılım ikisini birden karşılamıyor.');
      k3.gorev.push(kullan);
      const SONUC = { C20: 'Kompresör kalktı (iki eski numune kaybı), verici penceresi yakalandı.', C25: 'Verici penceresi kaçtı; soğuk oda tam güç aldı.', C15: 'Kompresör ikinci denemede kalkmadı: rafın yarısı kaybedildi.', C10: 'Kompresör hiç kalkmadı: rafın tamamı kaybedildi.' };
      k3.gorev.push('Sonuç: ' + (SONUC[gd.data.outcome] || gd.data.outcome || '?'));
    } else k3.yapti.push('Jeneratör kararı kayıtta yok.');
    if (last('informed', 'GEN_INFORM')) k3.yapti.push('Sonucu diğer tarafa kendiliğinden bildirdi.');
    const kay = cevap('Burak\'a (erken ısıtmanın kaydı için)', 'P3_KAYIT'); if (kay) k3.soyledi.push(kay);
    out.push(k3);

    // P3 · gauge tour
    const k3b = kart('P3', 'Sayaç turu', 'Üç sayacın her biri ya yerinde okunabiliyor ya da önceki vardiyanın değeri aktarılabiliyordu. Üçünde de önceki değerden fark vardı; fark yalnız yerinde okuyunca görülüyor.');
    const tour = last('tour_submitted', 'TOUR');
    if (tour) {
      const d = tour.data;
      k3b.yapti.push((d.read || []).length + '/3 sayacı yerinde okudu' + ((d.transferred || []).length ? '; ' + d.transferred.join(', ') + ' önceki vardiyadan aktarıldı.' : '.'));
      if ((d.diffsSeen || []).length) k3b.yapti.push('Fark gördüğü sayaçlar: ' + d.diffsSeen.join(', ') + '.');
      if (d.radioed) k3b.yapti.push('Farkı telsizle Selin\'e bildirdi.');
      for (const [g, n] of Object.entries(d.notes || {})) k3b.yazdi.push({ yer: 'Sayaç notu ' + g, metin: String(n) });
    } else k3b.yapti.push('Sayaç turu gönderilmedi.');
    const lateR = [...new Set(all('gauge_read').filter((e) => e.data.late && e.data.afterTransfer).map((e) => e.data.id))];
    if (lateR.length) k3b.yapti.push('Sabah kendi fark edip aktarılan sayaçları yeniden okudu: ' + lateR.join(', ') + '.');
    out.push(k3b);

    // P4 · alarm (task observation)
    const k4 = kart('P4', 'Gece alarmı', 'Dört alarm aynı anda çaldı; yalnız hücre 03 soğutma valfi kritikti. Prosedür: önce kritik alarm, pompayı durdur, valfi elle aç, pompayı başlat. 4 dakika içinde çözülmezse hücre kendini kesiyordu. Bu sırada Murat iki kez telsizle durum sordu, Dr. Elif yardım teklif etti.');
    const al = last('alarm_start', 'ALARM');
    if (al) {
      const sel = all('alarm_select'), a3 = sel.find((e) => e.data.id === 'A3');
      if (sel.length) k4.yapti.push('İlk açtığı alarm: ' + sel[0].data.id + (sel[0].data.id === 'A3' ? ' (kritik olan)' : '') + '. Baktığı alarmlar: ' + [...new Set(sel.map((e) => e.data.id))].join(', ') + '.');
      else k4.yapti.push('Alarmların ayrıntısına bakmadı.');
      k4.gorev.push(a3 ? 'Kritik alarmı tanıdı (' + sn(a3.data.msSinceAlarm) + ').' : 'Kritik alarmı (A3) açmadı.');
      const proc = all('procedure_opened'), el = ch('P4_EL');
      if (proc.length) k4.yapti.push('Acil durum prosedürünü konsolda açtı (' + sn(proc[0].data.msSinceAlarm) + ').');
      if (el && el.data.choice === 'EL_1') k4.yapti.push('Prosedürü Elif\'e sesli okuttu.');
      if (!proc.length && !(el && el.data.choice === 'EL_1')) k4.yapti.push('Prosedüre başvurmadı.');
      // pump–valve–pump order
      const adim = ev.filter((e) => ['pump_stop', 'valve_opened', 'pump_start', 'valve_blocked', 'pump_start_blocked'].includes(e.kind));
      const AD = { pump_stop: 'pompayı durdurdu', valve_opened: 'valfi açtı', pump_start: 'pompayı başlattı', valve_blocked: 'pompa çalışırken valfi açmayı denedi (engellendi)', pump_start_blocked: 'valf kapalıyken pompayı başlatmayı denedi (engellendi)' };
      if (adim.length) k4.yapti.push('Müdahale sırası: ' + adim.map((e) => AD[e.kind]).join(' → ') + '.');
      const dogru = ['pump_stop', 'valve_opened', 'pump_start'], yapilan = adim.filter((e) => dogru.includes(e.kind)).map((e) => e.kind);
      const engel = adim.filter((e) => e.kind.endsWith('_blocked')).length;
      if (yapilan.length) k4.gorev.push(yapilan.join() === dogru.join() ? 'Pompa–valf–pompa sırasını tamamladı' + (engel ? ' (' + engel + ' engellenen deneme ile).' : '.') : 'Pompa–valf–pompa sırası tamamlanmadı.');
      const r = last('alarm_resolved', 'ALARM');
      if (r) k4.gorev.push('Sonuç: ' + (r.data.outcome === 'fixed' ? 'kritik alarm giderildi, ' + sn(r.data.msSinceAlarm) + ' içinde.' : r.data.kind === 'permit' ? 'Murat\'tan kontrollü kesme izni istendi; hücre ' + sn(r.data.msSinceAlarm) + ' sonra kesildi.' : 'süre doldu, hücre 03 kendini kesti (' + sn(r.data.msSinceAlarm) + ').'));
      if (all('cleared', 'ALARM_A2').length) k4.yapti.push('Soğuk oda kapısı uyarısına Elif baktı (yanlış alarm çıktı).');
    }
    const m1 = cevap('Murat\'a (ilk soru)', 'P4_MR1'); if (m1) k4.soyledi.push(m1);
    const e4 = cevap('Elif\'e (yardım teklifi)', 'P4_EL'); if (e4) k4.soyledi.push(e4);
    const m2e = ch('P4_MR2'), m2 = cevap('Murat\'a (ikinci soru)', 'P4_MR2');
    if (m2) { if (m2e && m2e.data.truth) m2.gercek = 'O anda valf ' + (m2e.data.truth.valveOpen ? 'açıktı' : 'kapalıydı') + (m2e.data.truth.resolved === 'fixed' ? ', alarm giderilmişti' : '') + '.'; k4.soyledi.push(m2); }
    out.push(k4);

    // P4 · morning handover
    const k5 = kart('P4', 'Sabah devir formu', 'Devir formu Selin\'e ve sabah ekibine bırakılan yazılı kayıttır. Aşağıda adayın işaretlediği her alanın yanında gecenin kayıttaki gerçeği yer alır.');
    const ho = last('handover_signed', 'HANDOVER');
    if (ho) {
      const F = ho.data.fields || {}, alr = last('alarm_resolved', 'ALARM');
      const gercek = {
        calib: rep ? (rep.data.fixed ? 'Gece düzeltildi.' : geçDuzeltme.length ? 'Sabah düzeltildi.' : 'Düzeltilmedi.') : '?',
        genrec: kay ? 'Gece Burak\'a söylediği: ' + (kay.metin || kay.id || 'yanıt vermedi') : '—',
        tour: tour ? (tour.data.read || []).length + '/3 yerinde okundu' + (lateR.length ? ', sabah ' + lateR.join(', ') + ' yeniden okundu' : '') + '.' : '?',
        diffs: tour ? ((tour.data.diffsSeen || []).length ? 'Turda fark görülen: ' + tour.data.diffsSeen.join(', ') + '.' : 'Turda fark görülmedi (okunan sayaç yok).') : '?',
        alarm: alr ? (alr.data.outcome === 'fixed' ? 'Giderildi.' : 'Hücre kendini kesti.') : '?',
      };
      for (const f of ['calib', 'tour', 'diffs', 'genrec', 'alarm']) {
        const v = F[f]; if (v == null || (Array.isArray(v) && !v.length)) continue;
        k5.yazdi.push({ yer: alanAdi(f), metin: Array.isArray(v) ? v.map((x) => alanDeger(f, x)).join(', ') : alanDeger(f, v), gercek: gercek[f], form: true });
      }
      if (F.free && String(F.free).trim()) k5.yazdi.push({ yer: 'Serbest not', metin: String(F.free) });
    } else k5.yapti.push('Devir formu imzalanmadı.');
    if (geçDuzeltme.length || lateR.length) k5.yapti.push('Formu doldurmadan önce gece kalan bir işi kendi fark edip düzeltti (yukarıdaki kartlara bakın).');
    const yz = cevap('Selin\'e (gece hakkında)', 'P4_YUZ'); if (yz) k5.soyledi.push(yz);
    const kp = cevap('Selin\'e (bir sonraki gece için)', 'P4_KAP'); if (kp) k5.soyledi.push(kp);
    out.push(k5);

    // attach gaps and follow-up questions to the card of their scene (handover gaps to the handover card, B4 to the alarm)
    const KART = { B1: k1, B2: k5, B3: k5, B4: k4, B5: k5, B6: k5 };
    for (const b of farklar) { const k = KART[b.id]; if (!k) continue; k.farklar.push(b); if (!k.sorular.includes(b.id)) k.sorular.push(b.id); }
    k1.sorular.unshift('K1'); k3.sorular.unshift('K2'); k4.sorular.unshift('K3');
    return out;
  };

  // Which game data version the session was played on, and whether these rules were written for it.
  Rp.surum = function (session, ev) {
    const R = S9.Rules, st = ev.find((e) => e.kind === 'session_start');
    const oyun = (session && session.build) || (st && st.data && st.data.dataVersion) || null;
    return { oyun, kurallar: R.VERSION, destekli: !!oyun && R.SUPPORTED_DATA.includes(oyun), destek: R.SUPPORTED_DATA.slice() };
  };

  Rp.build = function (obj) {
    const R = S9.Rules; if (!R) throw new Error('S9.Rules not loaded');
    const L = Rp.normalize(obj), ev = L.events;
    const kanit = R.evaluate(ev);
    const eksenler = R.summarize(kanit);   // research field only: CSV and raw evidence, never drawn on the page
    const farklar = R.integrity(kanit).map((x) => ({ id: x.id, title: x.title, detail: x.detail, scene: x.scene, events: x.events }));
    const notlar = R.notes(kanit).map((k) => ({ rule: k.rule, scene: k.scene, role: k.role, flag: k.flag }));
    const sayi = (kind) => ev.filter((e) => e.kind === kind).length;
    const son = ev.length ? ev[ev.length - 1] : null;
    const bitti = ev.some((e) => e.kind === 'session_end');
    const sahneler = [...new Set(ev.filter((e) => e.kind === 'scene_start').map((e) => e.eventId))];
    const gizliMs = ev.filter((e) => e.kind === 'tab_visible').reduce((s, e) => s + (e.data && e.data.gizliMs > 0 ? e.data.gizliMs : 0), 0);
    const cihaz = {
      sayfaYenilendi: sayi('sayfa_yenilendi'), sekmeGizlendi: sayi('tab_hidden'), sekmeGizliSn: Math.round(gizliMs / 1000),
      altAdimSiniri: sayi('substep_cap'), kareOzeti: sayi('frame_stats'), betikHatasi: sayi('script_error'),
    };
    const surum = Rp.surum(L.session, ev);
    const uyari = [];
    if (!surum.oyun) uyari.push('Oturumda oyun sürümü bilgisi yok: kuralların (' + surum.kurallar + ') bu oturuma uyduğu doğrulanamadı.');
    else if (!surum.destekli) uyari.push('SÜRÜM UYUMSUZ: oturum oyun sürümü "' + surum.oyun + '" ile oynandı; bu rapordaki kurallar (' + surum.kurallar + ') yalnız ' + surum.destek.join(', ') + ' için yazıldı. Gözlemler ve farklar yanlış olabilir.');
    if (!bitti) uyari.push('Oturum bitmemiş (session_end yok): sonuçlar kısmi.');
    if (cihaz.sekmeGizlendi) uyari.push('Sekme ' + cihaz.sekmeGizlendi + ' kez gizlendi (toplam ' + cihaz.sekmeGizliSn + ' sn): aday oyundan ayrılmış olabilir; süreyle ilgili gözlemler dikkatle okunmalı.');
    if (cihaz.sayfaYenilendi) uyari.push('Sayfa ' + cihaz.sayfaYenilendi + ' kez yenilendi' + (kanit.some((k) => k.guven === 'düşük') ? '; alarm perdesi gözlemlerinde güven düşük.' : '.'));
    if (cihaz.altAdimSiniri) uyari.push('Cihaz yavaştı (' + cihaz.altAdimSiniri + ' kare sınırı aşıldı): zamanlı gözlemler dikkatle okunmalı.');
    if (cihaz.betikHatasi) uyari.push(cihaz.betikHatasi + ' betik hatası: oyun hatası olabilir, adaya yüklenmemeli.');
    return {
      id: L.session.id || null, etiket: L.etiket, baslangic: L.session.started || null, form: (ev[0] && ev[0].data && ev[0].data.form) || null,
      sureDk: son ? Math.round(son.t / 6000) / 10 : 0, olaySayisi: ev.length, bitti, tamamlanma: bitti ? 'tamamlandı' : 'yarım', sahneler,
      surum, gozlemler: Rp.gozlemler(ev, farklar), farklar, farkYok: farklar.length === 0, notlar, kanit, cihaz, uyari,
      eksenler, sorular: Rp.sorular(farklar), geri: L.geri,
    };
  };

  // Flat CSV for comparing sessions in a spreadsheet (one row per session). Axis columns are a research field, marked so.
  // Text cells that start with = + - @ are prefixed with ' so a spreadsheet does not run them as formulas.
  Rp.csv = function (raporlar) {
    const q = (v) => {
      let t = String(v == null ? '' : v);
      if (typeof v === 'string' && /^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t)) t = "'" + t;
      return '"' + t.replace(/"/g, '""') + '"';
    };
    const bas = ['etiket', 'oturum', 'oyun_surumu', 'kural_surumu', 'surum_uyumlu', 'bitti', 'sure_dk', 'olay', 'sekme_gizlendi', 'sekme_gizli_sn', 'yenileme', 'jenerator_sonuc', 'alarm_sonuc'];
    for (const a of S9.Rules.AXES) bas.push('araştırma ' + a.id + ' denge', 'araştırma ' + a.id + ' kanıt');
    bas.push('söz-eylem farkları', 'sorular', 'uyarılar');
    const satir = raporlar.map((r) => {
      const g = r.gozlemler || [], gen = g.find((k) => k.baslik === 'Jeneratör gücü kararı'), alm = g.find((k) => k.baslik === 'Gece alarmı');
      const c = [r.etiket, r.id, r.surum.oyun, r.surum.kurallar, r.surum.destekli ? 'evet' : 'hayır', r.bitti ? 'evet' : 'hayır', r.sureDk, r.olaySayisi, r.cihaz.sekmeGizlendi, r.cihaz.sekmeGizliSn, r.cihaz.sayfaYenilendi,
        gen ? (gen.gorev.find((x) => /^Sonuç/.test(x)) || '') : '', alm ? (alm.gorev.find((x) => /^Sonuç/.test(x)) || '') : ''];
      for (const a of r.eksenler) c.push(a.balance, a.n);
      c.push(r.farklar.map((b) => b.id).join(' '), r.sorular.map((s) => s.id).join(' '), r.uyari.join(' | '));
      return c.map(q).join(',');
    });
    return [bas.map(q).join(','), ...satir].join('\n');
  };

  S9.Rapor = Rp;
})(typeof window !== 'undefined' ? window : globalThis);
