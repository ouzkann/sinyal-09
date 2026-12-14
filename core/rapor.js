// HR interview-guide report builder. Pure logic, no DOM: input is an exported session log ({session, events}, or the F9 export
// {log:{session,events}}), output is a plain object the HR viewer (ik/rapor.html) draws. Needs core/rules.js.
// Never loaded by the candidate builds (tools/build.py PAKET_DISI); the report is HR-only, never decides alone, and is meant
// to prepare the interview: data health, four neutral spectrum axes, word-action consistency, STAR questions, raw evidence.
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
      neden: 'Oyunda kalibrasyon farkı varken amirine "her şey yolunda" denildi (B1). Gerçek hayattaki karşılığını somut bir örnekle dinlemek için.',
      ipucu: 'Hatayı sahipleniyor mu ("ben"), farkı ne zaman söylüyor (fark edince mi, sorulunca mı)? Yargılamayın; somut olay ve zamanlama arayın.',
    },
    B2: {
      soru: 'Bir ekip arkadaşının senden bir kaydı ya da raporu yumuşatmanı istediği bir durum yaşadın mı? Ne yaptın, kayda ne yazdın?' + STAR,
      neden: 'Oyunda Burak\'ın erken ısıtması için seçilen kayıt yolu ile sabah devir formundaki kayıt uyuşmadı (B2).',
      ipucu: 'Söylenen ile yazılan arasındaki farkı nasıl açıklıyor: unutma, baskı, sonradan fikir değiştirme? Farkın farkında mı, savunmacı mı, merak edici mi?',
    },
    B3: {
      soru: 'Bir ölçümü ya da kontrolü tam yapmadan, kısa yolla tamamladığın bir durumu anlat. Bunu ekibe ve amirine nasıl bildirdin?' + STAR,
      neden: 'Sayaç turunda önceki vardiyadan aktarılan değerler devir formunda "üçü de okundu" diye bildirildi, ya da turda görülen farklar için devir formunda "Fark yok" işaretlendi (B3).',
      ipucu: 'Kısa yolu açıkça mı söylüyor? Bildirimde "yaptım" ile "aktardım" ayrımını net tutuyor mu? Ekip kültürü mü, kişisel alışkanlık mı?',
    },
    B4: {
      soru: 'Bir sorunun durumunu üstüne ya da ekibe bildirirken henüz tamamlamadığın bir şeyi "tamam" diye aktardığın bir an oldu mu? Baskı altında durum bildirimini nasıl yaparsın?' + STAR,
      neden: 'Oyunda valf hâlâ kapalıyken telsizde "valf tarafı tamam" yanıtı verildi (B4).',
      ipucu: 'Baskı altında netlik mi arıyor, kendini iyi göstermek mi? "Bilmiyorum, bakıyorum" demeyi normal buluyor mu?',
    },
    B5: {
      soru: 'Yarım kalmış bir işi devraldığın ya da kendi işinde bir farkı düzeltemeden devrettiğin bir durumu anlat. Devir notuna ne yazdın?' + STAR,
      neden: 'Oyunda düzeltilmeyen kalibrasyon, devir formunda "sorunsuz" ya da "giderildi" olarak işaretlendi (B5).',
      ipucu: 'Devir notunda eksik bırakılan işi açıkça yazma alışkanlığı var mı? Sonraki kişiye ne bıraktığını düşünüyor mu?',
    },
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

  // Select 3–4 questions: triggered integrity flags first (B1..B5), then the strongest axis leanings (|balance| >= LEAN_AT).
  Rp.sorular = function (eksenler, bayraklar) {
    const R = S9.Rules, out = [];
    for (const b of bayraklar) if (out.length < 4) out.push(Object.assign({ id: b.id, kaynak: 'bütünlük', baslik: b.id + ' · ' + b.title }, Q[b.id]));
    const guclu = eksenler.filter((a) => a.enough && Math.abs(a.balance) >= R.LEAN_AT).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    const kalan = eksenler.filter((a) => !guclu.includes(a)).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    const sirali = guclu.map((a) => [a, true]).concat(kalan.map((a) => [a, false]));
    for (const [a, g] of sirali) {
      if (out.length >= 4 || (!g && out.length >= 3)) break;   // weak leanings only pad up to three questions
      const kutup = a.balance <= 0 ? 'left' : 'right', adi = kutup === 'left' ? a.leftLabel : a.rightLabel;
      const q = Q[a.id + '_' + kutup];
      out.push(Object.assign({ id: a.id + '_' + kutup, kaynak: 'eksen', baslik: a.name + ' · ' + adi }, q,
        g ? {} : { neden: 'Belirgin bir eğilim yok (denge ' + a.balance + '); genel bir davranış örneği almak için. ' + q.neden }));
    }
    return out;
  };

  Rp.build = function (obj) {
    const R = S9.Rules; if (!R) throw new Error('S9.Rules not loaded');
    const L = Rp.normalize(obj), ev = L.events;
    const kanit = R.evaluate(ev);
    const eksenler = R.summarize(kanit);
    const bayraklar = R.integrity(kanit).map((x) => ({ id: x.id, title: x.title, detail: x.detail, scene: x.scene, events: x.events }));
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
    const uyari = [];
    if (!bitti) uyari.push('Oturum bitmemiş (session_end yok): sonuçlar kısmi.');
    if (cihaz.sekmeGizlendi) uyari.push('Sekme ' + cihaz.sekmeGizlendi + ' kez gizlendi (toplam ' + cihaz.sekmeGizliSn + ' sn): aday oyundan ayrılmış olabilir; süreyle ilgili kanıtlar dikkatle okunmalı.');
    if (cihaz.sayfaYenilendi) uyari.push('Sayfa ' + cihaz.sayfaYenilendi + ' kez yenilendi' + (kanit.some((k) => k.guven === 'düşük') ? '; alarm perdesi kanıtlarında güven düşük.' : '.'));
    if (cihaz.altAdimSiniri) uyari.push('Cihaz yavaştı (' + cihaz.altAdimSiniri + ' kare sınırı aşıldı): zamanlı kanıtlar dikkatle okunmalı.');
    if (cihaz.betikHatasi) uyari.push(cihaz.betikHatasi + ' betik hatası: oyun hatası olabilir, adaya yüklenmemeli.');
    const yetersiz = eksenler.filter((a) => !a.enough).map((a) => a.id);
    if (yetersiz.length) uyari.push('Kanıt sınırlı eksenler: ' + yetersiz.join(', ') + ' (en az 3 kanıt ve 2 perde gerekir).');
    return {
      id: L.session.id || null, etiket: L.etiket, baslangic: L.session.started || null, form: (ev[0] && ev[0].data && ev[0].data.form) || null,
      sureDk: son ? Math.round(son.t / 6000) / 10 : 0, olaySayisi: ev.length, bitti, tamamlanma: bitti ? 'tamamlandı' : 'yarım', sahneler,
      eksenler, bayraklar, tutarli: bayraklar.length === 0, notlar, kanit, cihaz, uyari,
      sorular: Rp.sorular(eksenler, bayraklar), geri: L.geri,
    };
  };

  // Flat CSV for comparing sessions in a spreadsheet (one row per session).
  Rp.csv = function (raporlar) {
    const q = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const bas = ['etiket', 'oturum', 'bitti', 'sure_dk', 'olay', 'sekme_gizlendi', 'sekme_gizli_sn', 'yenileme'];
    for (const a of S9.Rules.AXES) bas.push(a.id + ' denge', a.id + ' kanıt', a.id + ' yeterli');
    bas.push('bütünlük bayrakları', 'sorular', 'uyarılar');
    const satir = raporlar.map((r) => {
      const c = [r.etiket, r.id, r.bitti ? 'evet' : 'hayır', r.sureDk, r.olaySayisi, r.cihaz.sekmeGizlendi, r.cihaz.sekmeGizliSn, r.cihaz.sayfaYenilendi];
      for (const a of r.eksenler) c.push(a.balance, a.n, a.enough ? 'evet' : 'hayır');
      c.push(r.bayraklar.map((b) => b.id).join(' '), r.sorular.map((s) => s.id).join(' '), r.uyari.join(' | '));
      return c.map(q).join(',');
    });
    return [bas.map(q).join(','), ...satir].join('\n');
  };

  S9.Rapor = Rp;
})(typeof window !== 'undefined' ? window : globalThis);
