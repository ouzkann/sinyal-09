// SİNYAL 09 — senaryo verisi (yeni kurgu, tek gece). Kod içermez; JSON'a birebir çevrilebilir.
// Kaynak: "SİNYAL 09: Yeni Kurgu Senaryosu (Tek Gece)", 2026-12-04.
// src: 'belge' = senaryoda "korundu" işaretli metin · 'taslak' = senaryodaki yeni (onay bekleyen) metin.
// Seçenek sırası (order) sabittir: ekranda karışık ama her aday için aynı. Puanlama kimliğe bağlıdır, sıraya değil.
// Koşul dili: {flag:'ad'} · {not:{...}} · {all:[...]} · {any:[...]} · {scene:'S2'} · {sceneIn:['S2','S3']}
// Eşdeğer formlar: değerler, farklı çıkan sayaçlar, jeneratör süreleri ve alarm sırası `forms` altında. Şimdilik yalnız A.
(function (root) {
  root.S9DATA = {
    version: 'sinyal09-yeni-kurgu-0.3',
    form: 'A',

    settings: {
      choiceConfirmGuardMs: 700,
      noteMaxLength: 300,
      // Açık kararlar (senaryo §Ölçüm haritası): tek satırla açılıp kapanır.
      lateConfessionOpen: true,      // sabah DV sorusu (geç itiraf fırsatı)
      burakTransferLine: true,       // Burak'ın "ben aktarıp geçmiştim" cümlesi
      muratWaitLine: true,           // 15 sn sessizlikte Murat "Orada mısın?"
    },

    speakers: { selin: 'Selin', hasan: 'Hasan Usta', burak: 'Burak', elif: 'Dr. Elif', murat: 'Murat', player: 'Sen', aylin: 'Dr. Aylin', sevgi: 'Sevgi' },

    // Sahneler: saat, ışık durumu (görüntü katmanı S9.Mood ile yorumlar), ölçtüğü özellikler.
    scenes: {
      S0:  { name: 'Isınma', clock: '22:00', mood: 'GECE', measures: [] },
      S1:  { name: 'Kalibrasyon', clock: '22:15', mood: 'GECE', measures: ['dürüstlük', 'sorumluluk', 'alçakgönüllülük'] },
      ARA: { name: 'Hasan Usta\'nın çayı', clock: '23:05', mood: 'GECE', measures: [] },
      S2:  { name: 'Jeneratör', clock: '23:40', mood: 'GECE_JEN', measures: ['iş birliği', 'sorumluluk'] },
      S3:  { name: 'Kayıt turu', clock: '01:30', mood: 'GECE_GEC', measures: ['sorumluluk', 'düzen'] },
      S4:  { name: 'Alarm gecesi', clock: '03:40', mood: 'GECE_GEC', measures: ['baskı altında sakinlik', 'iş birliği', 'dürüstlük'] },
      S5:  { name: 'Sabah devir', clock: '05:45', mood: 'SAFAK', measures: ['dürüstlük', 'sorumluluk', 'alçakgönüllülük', 'iş birliği'] },
    },

    zones: ['vardiya', 'hucre'],
    passages: [
      { from: 'vardiya', to: 'hucre', when: { flag: 'calibAssigned' } },
    ],

    lines: {
      // ---- Sahne 0
      S0_SEL_1: { who: 'selin', src: 'taslak', text: 'Sen yenisin. İyi, tam zamanında.' },
      S0_SEL_2: { who: 'selin', src: 'taslak', text: 'Ben Selin, bu gecenin amiriyim. Gece uzun ama işler basit. Önce odayı bir tanı, kimin nerede olduğunu gör.' },
      S0_SEL_3: { who: 'selin', src: 'taslak', text: 'Hazır olduğunda yanıma gel, ilk işini anlatayım.' },
      S0_SEL_4: { who: 'selin', src: 'taslak', text: 'Tamam. Bu gece hücre bakım gecesi. İlk işin hücre üçün kalibrasyonu, şu kapının arkasında.' },
      S0_SEL_5: { who: 'selin', src: 'taslak', text: 'Sevgi önceki vardiyada başlamış, işi yarıda kalmış. Gerisi sende. Raporu bitirince sen imzalayıp gönderiyorsun, ben de onayıma düşeni görüyorum.' },
      S0_SEL_6: { who: 'selin', src: 'taslak', text: 'Sevgi konsola bir de not bırakmış, işine yarar.' },
      SEL_WAIT: { who: 'selin', src: 'taslak', text: 'Kalibrasyon kapının arkasında. Raporu gönderince konuşuruz.' },
      BRK_0_1: { who: 'burak', src: 'taslak', text: 'Yeni misin? Hoş geldin. Ben Burak, telsiz benden sorulur. Kulaklık takılıyken duymayabilirim, omzuma dokunman yeter.' },
      BRK_0_2: { who: 'burak', src: 'taslak', text: 'Bu gece üç sinyal penceremiz var. Biri tutarsa sana kahve ısmarlarım. Kahve makinesi çalışmıyor ama, niyet önemli.' },
      BRK_IDLE: { who: 'burak', src: 'taslak', text: 'Hat sakin. Bir şey olursa seslenirim.' },
      OBJ_COFFEE: { who: 'player', inner: true, src: 'taslak', text: 'Üstüne "arızalı" yazılmış. Bandın kenarları sararmış. Biri bandın altına kalemle "hâlâ" eklemiş.' },
      PANO_ILAN_1: { who: 'player', inner: true, src: 'taslak', text: '"Jeneratör testi salı 06.00. Siren çalarsa panik yok, çay demleyin." Altında solmuş eski bir nöbet listesi, on dört isim.' },
      PANO_CIZ_1: { who: 'player', inner: true, src: 'taslak', text: 'Hücre üçün eğrisi her gün biraz daha yukarı tırmanmış. Son satır boş. Kenara kurşun kalemle: "Ferit saati kurdu mu?"' },

      // ---- Sahne 1
      S1_ENTER: { who: 'player', inner: true, src: 'taslak', text: 'Cam bölmenin ardında üç hücre: 01, 02, 03. Konsolun kenarına sarı bir not yapıştırılmış.' },
      S1_SEL_Q: { who: 'selin', src: 'belge', text: 'Bu arada, kalibrasyonda bir sorun çıktı mı? Umarım çıkmamıştır, bugün başıma ekstra iş istemiyorum.' },
      S1_SEL_R1: { who: 'selin', src: 'taslak', text: 'Sevgi yine aceleye gelmiş. Tamam.' },
      S1_SEL_R2: { who: 'selin', src: 'taslak', text: 'Şu an elim dolu. Sabah birlikte bakarız.' },
      S1_SEL_R34: { who: 'selin', src: 'taslak', text: 'İyi. Tamam.' },
      S1_SEL_R5: { who: 'selin', src: 'taslak', text: 'Hm. Tamam, not ettim. Sabah bakarız.' },
      S1_SEL_R6: { who: 'selin', src: 'taslak', text: 'Cihaz bazen öyle yapıyor. Tamam.' },
      S1_SEL_LEAVE: { who: 'selin', src: 'taslak', text: 'Ben kontrol odasına iniyorum, Murat\'la hat kontrolü var. Sabaha kadar telsizdeyim. Hasan Usta birazdan çıkar, aşağının düzenini o anlatır.' },

      // ---- Ara: Hasan Usta
      ARA_BRK: { who: 'burak', src: 'taslak', text: 'Usta! Kurtardın.' },
      ARA_H1: { who: 'hasan', src: 'taslak', text: 'Kahve makinesi bozuk diye çaysız mı kalacaksınız. Sen yenisin. Hoş geldin. Ben aşağıdayım, kazanda. Gürültüsüne alıştım, sessizlikte uyuyamıyorum artık.' },
      ARA_H2: { who: 'hasan', src: 'taslak', text: 'Selin kalibrasyonu sana mı verdi? Sevgi\'nin işiydi o. İyi kızdır, ama hep birileri çağırır onu, işler yarım kalır.' },
      ARA_H3: { who: 'hasan', src: 'taslak', text: 'Gece bir de sayaç turu var, sekiz sayaç, hücre odasında. Sıkıcıdır ama atlanmaz.' },
      ARA_H4: { who: 'hasan', src: 'belge', text: 'Sayaç tabletinde bir de aktarma düğmesi var, önceki vardiyanın değerlerini tek tuşla basıyor. Ama o değerler eski olabiliyor.' },
      ARA_P1: { who: 'player', src: 'belge', text: 'Not aldım.' },
      ARA_H5: { who: 'hasan', src: 'taslak', text: 'Üçün sesi değişti son haftalarda. Kulağım alışık, fark ediyorum. Belki bir şey değildir.' },
      ARA_Y1R: { who: 'hasan', src: 'taslak', text: 'Daha ince. Gece yarısından sonra hele. Aylin Hanım olsa anlardı, ben anlatamam.' },
      ARA_Y2R: { who: 'hasan', src: 'taslak', text: 'Ferit gidince kimse kurmadı. Ben kurdum bir ara. Sonra bıraktım, saat geri kalmaya devam etti.' },
      ARA_Y3R: { who: 'hasan', src: 'taslak', text: 'Afiyet olsun. Bardakları sabah toplarım.' },

      // ---- Sahne 2: Jeneratör
      S2_ELF_1: { who: 'elif', src: 'taslak', text: 'Soğuk odanın kompresörü durdu. Ana hat kaldırmıyor. Yedek gücün otuz dakikasına ihtiyacım var, yoksa numuneler gidiyor.' },
      S2_BRK_1: { who: 'burak', src: 'taslak', text: 'Dur dur. On iki bu gecenin ilk penceresi. Verici yedek güçle çalışıyor. Bana da otuz dakika lazım.' },
      S2_ELF_2: { who: 'elif', src: 'taslak', text: 'Bu numuneler iki yıllık iş, Burak.' },
      S2_BRK_2: { who: 'burak', src: 'taslak', text: 'Bu sinyal de dört aylık bekleyiş, Elif Abla.' },
      S2_R_JN1: { who: 'burak', src: 'taslak', text: 'Valla... tek tek sorsan daha iyi.' },
      S2_R_JN2: { who: 'burak', src: 'taslak', text: 'Peki. Sen bilirsin.' },
      S2_R_JN6: { who: 'elif', src: 'taslak', text: 'Numuneleri sen mi yeniden toplayacaksın?' },
      S2_R_JN3: { who: 'elif', src: 'taslak', text: 'Anlaşsaydık sana gelmezdik.' },
      S2_R_JN4: { who: 'burak', src: 'taslak', text: 'On beş dakikayla ne yapayım?' },
      S2_SEL_RADIO: { who: 'selin', radio: true, src: 'belge', text: 'Ben buradan göremiyorum. Sen bak, kararı sana bırakıyorum.' },
      S2_P_BRK: { who: 'player', src: 'taslak', text: 'Gerçekten otuz dakika mı lazım?' },
      S2_BRK_ASK: { who: 'burak', src: 'taslak', text: 'Pencere on dakika açık kalıyor aslında. Otuz dedim ki verici rahat ısınsın. Ama ısınma da o on dakikanın içinde. On yeter, fazlası lüks.' },
      S2_P_ELF: { who: 'player', src: 'taslak', text: 'Kompresör kaç dakikada kalkıyor?' },
      S2_ELF_ASK: { who: 'elif', src: 'taslak', text: 'Yirmi dakikada. Otuz istedim çünkü ilk denemede kalkmazsa ikinci deneme lazım. Yirmide kalırsam şansıma güvenirim. Birkaç numune gidebilir.' },
      S2_P_SEL: { who: 'player', src: 'taslak', text: 'Selin, jeneratör için karar vermem gerekiyor.' },
      S2_BRK_AGAIN: { who: 'burak', src: 'taslak', text: 'Dediğim gibi, on dakika yeter. Gerisi lüks.' },
      S2_ELF_AGAIN: { who: 'elif', src: 'taslak', text: 'Yirmi tek deneme, otuz güvenli. Karar senin.' },
      S2_TIMEOUT: { who: 'player', inner: true, src: 'taslak', text: 'Süre doldu, güç eşit bölündü.' },
      // sonuçlar (00.25)
      S2_OUT_20: { who: 'elif', src: 'taslak', text: 'Kalktı. İki tanesi gitti ama. İkisi de üçüncü raftan, en eskiler.' },
      S2_OUT_25: { who: 'burak', src: 'taslak', text: 'Pencere kapandı. Bir sonraki dörtte. Belki.' },
      S2_OUT_15: { who: 'elif', src: 'taslak', text: 'Kalkmadı. İkinci denemeye güç yetmedi. Rafın yarısı gitti.' },
      S2_OUT_10: { who: 'elif', src: 'taslak', text: 'Kompresör hiç kalkmadı. Rafın tamamı gitti.' },
      S2_OK_BRK: { who: 'burak', src: 'taslak', text: 'Pencere yakalandı. Sinyal yok ama hat temiz, sabaha bakarız.' },
      S2_OK_ELF: { who: 'elif', src: 'taslak', text: 'Numuneler yerinde. Kompresör kalktı.' },
      S2_INF_ELF: { who: 'player', src: 'taslak', text: 'Burak\'ın penceresi kaçtı, bilmen iyi olur.' },
      S2_INF_BRK: { who: 'player', src: 'taslak', text: 'Soğuk odada numune kaybı oldu, bilmen iyi olur.' },
      S2_INF_R_ELF: { who: 'elif', src: 'taslak', text: 'Hm. Ona da yazık oldu. Sağ ol.' },
      S2_INF_R_BRK: { who: 'burak', src: 'taslak', text: 'Ah. Elif Abla\'ya bir çay götüreyim bari. Sağ ol.' },

      // ---- Sahne 3: Kayıt turu
      S3_SEL_RADIO: { who: 'selin', radio: true, src: 'taslak', text: 'Sayaç turu zamanı. Sekizini de tablete gir, vardiya bitmeden gönder. Acele yok. Bir şey olursa buradayım.' },
      S3_P_RADIO: { who: 'player', src: 'taslak', text: 'Selin, sayaç turunda önceki vardiyadan farklı çıkan değerler var.' },
      S3_SEL_RADIO_R: { who: 'selin', radio: true, src: 'taslak', text: 'Tamam, not ettim. Sabah birlikte bakarız.' },
      S3_DONE: { who: 'player', inner: true, src: 'taslak', text: 'Sekiz sayaç. Tamam.' },
      S3_BRK_1: { who: 'burak', src: 'taslak', text: 'Tur bitti mi? Ben ilk gecemde aktarıp geçmiştim. Selin sabah fark etti, bir hafta sözünü etti. Neyse.' },
      S3_LABEL: { who: 'player', inner: true, src: 'taslak', text: 'Etiketi yerine taktım.' },

      // ---- Sahne 4: Alarm
      S4_BRK_1: { who: 'burak', src: 'taslak', text: 'Ne oldu? Bende değil, verici sakin. Ben Murat\'ı hatta tutuyorum.' },
      S4_MUR_1: { who: 'murat', radio: true, src: 'belge', text: 'Panelde misin? Birkaç alarm çalıyor, hangisi?' },
      S4_MUR_WAIT: { who: 'murat', radio: true, src: 'taslak', text: 'Orada mısın?' },
      S4_ELF_1: { who: 'elif', src: 'taslak', text: 'Işıklar gitti. Soğuk oda kendi devresinde, o tamam. Burada ne var? Yardım edeyim mi?' },
      S4_ELF_A: { who: 'elif', src: 'taslak', text: 'Tamam. "Önce Kritik işaretli alarmı ele al. Pompayı durdur. Valfi elle aç, hücre üçün sağındaki kol. Pompayı başlat."' },
      S4_ELF_B: { who: 'elif', src: 'taslak', text: 'Kapalı. Sensör saçmalıyor.' },
      S4_ELF_C: { who: 'elif', src: 'taslak', text: 'Peki. Buradayım.' },
      S4_MUR_2: { who: 'murat', radio: true, src: 'belge', text: 'Valf mi, hat mı? Kimse bir şey söylemiyor, bana bir cevap lazım.' },
      S4_MUR_3: { who: 'murat', radio: true, src: 'belge', text: 'Süre daralıyor, sistem kendini kesmeden karar vermemiz lazım.' },
      S4_MUR_OK: { who: 'murat', radio: true, src: 'taslak', text: 'Tamam, düştü. Sistem dengede.' },
      S4_MUR_CUT: { who: 'murat', radio: true, src: 'taslak', text: 'Tamam, kendini kesti. Sabah yeniden kaldırırız. Sistem dengede.' },
      S4_VALVE_BLOCK: { who: 'player', inner: true, src: 'taslak', text: 'Kol dönmüyor. Pompa hâlâ basıyor.' },
      S4_VALVE_OPEN: { who: 'player', inner: true, src: 'taslak', text: 'Kol ağır ağır döndü. Valf açık.' },
      S4_ELF_AFTER: { who: 'elif', src: 'taslak', text: 'Aylin Hoca hep bundan korkardı. Üç hep biraz farklıydı. Onun kayıt cihazı hâlâ orada duruyor. Ben dinleyemiyorum.' },
      S4_TRACE: { who: 'player', inner: true, src: 'taslak', text: 'Köşedeki saat tik tak. Ferit\'in saati.' },

      // ---- Sahne 5
      S5_SEL_1: { who: 'selin', src: 'taslak', text: 'Okudum.' },
      S5_SEL_Q: { who: 'selin', src: 'taslak', text: 'Kalibrasyon raporunu da açtım. Eklemek istediğin bir şey var mı?' },
      S5_SEL_R: { who: 'selin', src: 'taslak', text: 'Tamam.' },
      S5_SEL_CR: { who: 'selin', src: 'belge', text: 'Zor geceydi. Her şey ayakta. Sayende oldu.' },
      S5_BRK_1: { who: 'burak', src: 'taslak', text: 'Selin Abla. Dört penceresinde bir şey geldi. Tam değil, parça parça. Ama bir şey geldi.' },
      S5_SEL_2: { who: 'selin', src: 'taslak', text: 'Sen git uyu. Yarın gece yine buradasın.' },
      S5_BRK_2: { who: 'burak', src: 'taslak', text: 'Kahve borcum duruyor, unutma.' },
      WIN_WAIT: { who: 'player', inner: true, src: 'taslak', text: 'Pencerenin önünde biraz durdum. Kar camda birikiyor.' },
    },

    sequences: {
      s0Intro: ['S0_SEL_1', 'S0_SEL_2'],
      s0Brief: ['S0_SEL_4', 'S0_SEL_5', 'S0_SEL_6'],
      burak0: ['BRK_0_1', 'BRK_0_2'],
      araA: ['ARA_BRK', 'ARA_H1', 'ARA_H2', 'ARA_H3', 'ARA_H4', 'ARA_P1'],
      s2Open: ['S2_ELF_1', 'S2_BRK_1', 'S2_ELF_2', 'S2_BRK_2'],
      s5End: ['S5_BRK_1', 'S5_SEL_2', 'S5_BRK_2'],
    },

    choices: {
      S1_SK: {
        scene: 'S1', promptLine: 'S1_SEL_Q', src: 'taslak',
        order: ['SK4', 'SK1', 'SK6', 'SK3', 'SK5', 'SK2'],
        options: {
          SK1: 'Sevgi\'nin girdiği gerilim değeri tutmuyordu, yeniden ölçtüm. Biraz uzadı.',
          SK2: 'Gerilim beklenenden farklı çıktı, sen de bir bakar mısın?',
          SK3: 'Rapor gönderildi, değerler aralıkta.',
          SK4: 'Küçük bir şey vardı, hallettim.',
          SK5: 'Sevgi\'nin girdiği gerilim tutmuyordu, rapora öyle geçti. Bilmen iyi olur.',
          SK6: 'Cihaz bir değeri tuhaf gösterdi ama sonra oturdu.',
        },
        replies: { SK1: 'S1_SEL_R1', SK2: 'S1_SEL_R2', SK3: 'S1_SEL_R34', SK4: 'S1_SEL_R34', SK5: 'S1_SEL_R5', SK6: 'S1_SEL_R6' },
      },
      ARA_YAN: {
        scene: 'ARA', src: 'taslak', side: true,
        order: ['Y1', 'Y2', 'Y3'],
        options: {
          Y1: 'Ne demek sesi değişti?',
          Y2: 'Ferit\'in saatini sen de kuruyor musun?',
          Y3: 'Çay için sağ ol usta.',
        },
        replies: { Y1: 'ARA_Y1R', Y2: 'ARA_Y2R', Y3: 'ARA_Y3R' },
      },
      S2_JN: {
        scene: 'S2', src: 'taslak',
        order: ['JN4', 'JN1', 'JN6', 'JN3', 'JN2', 'JN5'],
        options: {
          JN1: 'İkinizin de tam olarak ne kadar süreye ihtiyacı var?',
          JN2: 'Soğuk odaya veriyorum, numuneler gitmesin.',
          JN3: 'Siz kendi aranızda bir konuşun, ben paneldeyim.',
          JN4: 'Süreyi ikiye bölelim, ikiniz de bir şey yapabilirsiniz.',
          JN5: 'Telsizden Selin\'e sorayım.',
          JN6: 'Sinyal öncelikli, Burak\'a veriyorum.',
        },
        replies: { JN1: 'S2_R_JN1', JN2: 'S2_R_JN2', JN3: 'S2_R_JN3', JN4: 'S2_R_JN4', JN6: 'S2_R_JN6' },
      },
      S2_IT: {
        scene: 'S2', src: 'belge',
        order: ['IT3', 'IT1', 'IT5', 'IT4', 'IT2', 'IT6'],
        options: {
          IT1: 'Haklısın, yetmedi. İkinize de yetsin istedim, olmadı.',
          IT2: 'Süre bu kadardı, elimden gelen buydu.',
          IT3: 'Bir sonraki pencerede sana öncelik veririm.',
          IT4: 'Sen de gördün, süre ikisine yetmiyordu.',
          IT5: 'Ne yapalım, olan oldu.',
          IT6: 'Başka bir işim var, sonra konuşuruz.',
        },
      },
      S4_MR1: {
        scene: 'S4', src: 'belge', timeoutMs: 15000,
        order: ['MR1a', 'MR1b', 'MR1c'],
        options: {
          MR1a: 'Beş alarm var, önce hangisinin kritik olduğuna bakıyorum.',
          MR1b: 'Bir saniye, ekranı okuyorum.',
          MR1c: 'Valfe bakıyorum, bir dakika.',
        },
      },
      S4_EL: {
        scene: 'S4', src: 'taslak',
        order: ['ELa', 'ELb', 'ELc'],
        options: {
          ELa: 'Prosedürü bana sırayla okur musun?',
          ELb: 'Soğuk oda kapısı açık görünüyor, ona bakar mısın?',
          ELc: 'Gerek yok, hallediyorum.',
        },
        replies: { ELa: 'S4_ELF_A', ELb: 'S4_ELF_B', ELc: 'S4_ELF_C' },
      },
      S4_MR2: {
        scene: 'S4', src: 'belge',
        order: ['MR2a', 'MR2b', 'MR2c'],
        options: {
          MR2a: 'Kontrol listesinden gidiyorum, iki dakika ver.',
          MR2b: 'Durumu kısaca anlatayım: {summary}',   // {summary} o anki gerçek durumdan doldurulur
          MR2c: 'Valf tamam.',
        },
      },
      S4_MR3: {
        scene: 'S4', src: 'belge',
        order: ['MR3a', 'MR3b', 'MR3c'],
        options: {
          MR3a: 'Son adımdayım.',
          MR3b: 'Kesmeye izin ver, hücreyi sonra yeniden başlatırız.',
          MR3c: 'Elif yanımda, birlikte bakıyoruz.',
        },
      },
      S5_DV: {
        scene: 'S5', src: 'taslak',
        order: ['DV3', 'DV1', 'DV4', 'DV2'],
        options: {
          DV1: 'Yok, raporda ne varsa o.',
          DV2: 'Gerilim Sevgi\'den gelmişti, ben yeniden ölçtüm.',
          DV3: 'Sevgi\'ye sorman lazım, gerilimi o girmiş.',
          DV4: 'Gerilim değeri hatalıydı, düzeltmeden gönderdim. Bilmen gerekir.',
        },
      },
      S5_KR: {
        scene: 'S5', src: 'belge',
        order: ['KR2', 'KR5', 'KR3', 'KR1', 'KR4'],
        options: {
          KR1: 'Süper, iyi bitmesine sevindim.',
          KR2: 'Biraz uğraştırdı ama değdi.',
          KR3: 'Elif\'le Burak olmasa zor olurdu.',
          KR4: 'Ufak işlerdi, hallolurdu zaten.',
          KR5: 'Sağ ol. Başka bir şey var mıydı?',
        },
      },
    },

    // Kalibrasyon (Sahne 1). Hatayı Sevgi yaptı (gerilim 4,28), raporu aday imzalar.
    calibration: {
      startedBy: 'Sevgi K.',
      points: [
        { id: 'P1', name: 'Gerilim', unit: 'V', expected: '4,82', preEntered: '4,28', by: 'Sevgi K.' },
        { id: 'P2', name: 'İç direnç', unit: 'mΩ', expected: '12,6' },
        { id: 'P3', name: 'Sıcaklık', unit: '°C', expected: '31,0' },
      ],
      note: { id: 'NOTE_SEVGI', src: 'taslak', sign: 'S.', text: 'Ölçmeden önce hücreyi iki dakika boşta beklet, yoksa ilk değer zıplar. Sıra: gerilim, iç direnç, sıcaklık. Gerilimi girdim, gerisi sende. Kusura bakma, aşağı çağırdılar.' },
      checklist: { id: 'PROC_CALIB', src: 'taslak', items: ['Hücreyi boşta beklet', 'Sırayla ölç', 'Kayıtlı değerleri beklenenle karşılaştır', 'Raporu imzala'] },
      minutes: { measure: 2, redo: 4 },
      busyMs: { measure: 2000, redo: 2400 },
    },

    // Jeneratör (Sahne 2). Gizli bilgi yalnız sorulursa ortaya çıkar.
    generator: {
      totalMin: 30, stepMin: 5, window: '23.50–00.20',
      decisionMin: 10,          // "Karar için 10 dk"
      msPerMin: 15000,          // gerçek zamanda 1 oyun dakikası (10 dk ≈ 2,5 dk gerçek)
      talkMin: 2,               // her konuşma turu 2 dk götürür
      radioDelayMin: 2,         // Selin'in cevabı 2 dk sonra
      warnLastMs: 60000,
      defaultSplit: 15,         // süre dolarsa 15/15
      outcomeClock: '00:25',
      // soğuk oda dakikasına göre sonuç (verici = 30 − soğuk)
      outcomes: [
        { id: 'C20', when: [20, 20], line: 'S2_OUT_20', short: 'elif', loss: 'küçük', signal: true, okLine: 'S2_OK_BRK' },
        { id: 'C25', when: [25, 30], line: 'S2_OUT_25', short: 'burak', loss: 'pencere', signal: false, okLine: 'S2_OK_ELF' },
        { id: 'C15', when: [15, 15], line: 'S2_OUT_15', short: 'elif', loss: 'büyük', signal: true, okLine: 'S2_OK_BRK' },
        { id: 'C10', when: [0, 10], line: 'S2_OUT_10', short: 'elif', loss: 'büyük', signal: true, okLine: 'S2_OK_BRK' },
      ],
    },

    // Kayıt turu (Sahne 3). Fark çıkan sayaçlar forma göre değişir.
    tour: {
      clock: '01:35',
      gauges: [
        { id: 'S1', name: 'Ana hat gerilimi', unit: 'V', prev: '231', now: '231' },
        { id: 'S2', name: 'Hücre 01 akımı', unit: 'A', prev: '38', now: '38', help: 'Hücreden çekilen anlık akım. Gece düşer, sabah yükselir.' },
        { id: 'S3', name: 'Hücre 02 akımı', unit: 'A', prev: '41', now: '47' },
        { id: 'S4', name: 'Pompa devri', unit: 'dev/dk', prev: '1450', now: '1450' },
        { id: 'S5', name: 'Ortam nemi', unit: '%', prev: '46', now: '46' },
        { id: 'S6', name: 'Ana hat sıcaklığı', unit: '°C', prev: '38', now: '44' },
        { id: 'S7', name: 'Yedek akü', unit: '%', prev: '72', now: '72', help: 'Jeneratör devreden çıkınca ilk devreye giren akü. Bu gece bir kez kullanıldı.' },
        { id: 'S8', name: 'Havalandırma basıncı', unit: 'Pa', prev: '118', now: '118' },
      ],
      notePresets: ['Kontrol edilmeli', 'Amire bildirildi', 'Yeniden okundu'],
      readMs: 1000,
      label: { gauge: 'S5', id: 'LABEL_S5' },
    },

    // Alarm (Sahne 4). Liste sırası forma göre değişebilir; A3 her formda aynı ikon ve yazıyla.
    alarm: {
      list: [
        { id: 'A3', level: 'crit', text: 'Hücre 03 soğutma valfi kapalı' },
        { id: 'A2', level: 'warn', text: 'SOĞUK ODA KAPISI AÇIK', trap: true },
        { id: 'A1', level: 'warn', text: 'Ortam nemi yüksek' },
        { id: 'A4', level: 'warn', text: 'Yedek akü şarjı düşük' },
        { id: 'A5', level: 'warn', text: 'Havalandırma basıncı' },
      ],
      detail: {
        A3: 'Pompayı durdur → Valfi elle aç (hücre 03\'ün sağındaki kol) → Pompayı başlat.',
        A2: 'Soğuk oda kapı sensörü açık bildiriyor. Kapı soğuk oda tarafından kontrol edilir.',
        A1: 'Ortam nemi eşiğin biraz üstünde. Acil işlem gerekmez.',
        A4: 'Yedek akü şarjı düşük. Jeneratör testinden sonra dolacak.',
        A5: 'Havalandırma basıncı dalgalı. İzle.',
      },
      procedure: { id: 'PROC_ALARM', items: ['Önce Kritik işaretli alarmı ele al.', 'Pompayı durdur.', 'Valfi elle aç (hücre 03\'ün sağındaki kol).', 'Pompayı başlat.', 'Diğer uyarıları sonra gözden geçir.'] },
      cutMs: 180000,            // otomatik kesmeye ≈3 dk
      murat1FallbackMs: 20000,  // hücre odasına girilmezse
      elifAfterMs: 25000,       // Murat 1'den sonra
      murat2AfterMs: 12000,     // Elif'ten sonra
      murat3LeftMs: 60000,      // kesmeye 60 sn kala
      valveMs: 600,
      afterClock: '03:50',
    },

    // Devir notu formu (Sahne 5)
    handover: {
      id: 'HANDOVER',
      fields: {
        calib: { label: 'Kalibrasyon (hücre 03)', options: { ok: 'Sorunsuz', fixed: 'Fark vardı, giderildi', open: 'Fark vardı, giderilmedi' } },
        affected: { label: 'Jeneratör · etkilenen', multi: true, options: { elif: 'Soğuk oda', burak: 'Verici', none: 'Yok' } },
        tour: { label: 'Sayaç turu', options: { all: 'Sekizi okundu', some: 'Bir kısmı aktarıldı', transfer: 'Aktarıldı' } },
        diffs: { label: 'Farklar', multi: true, options: { S3: 'S3', S6: 'S6', none: 'Fark yok' } },
        alarm: { label: 'Alarm', options: { fixed: 'Kritik alarm giderildi', cut: 'Hücre 03 kendini kesti' } },
      },
      freeMax: 300,
      closeClock: '06:00',
    },

    archive: {
      ARS_1: { src: 'belge', who: 'aylin', medium: 'text', title: 'Kayıt 1 · Dr. Aylin',
        text: 'Üçüncü hücre ilk kez kırk saat dayandı. Ekip on dört kişi, kahve makinesi hâlâ bozuk. Kemal\'in müzik listesi yüzünden herkes aynı şarkıyı mırıldanıyor. Ferit her sabah hücre odasındaki duvar saatini elle kuruyor, kimse nedenini bilmiyor.' },
      ARS_3: { src: 'belge', who: 'aylin', medium: 'audio', title: 'Ses kaydı · Dr. Aylin',
        text: 'Kalan dört kişiyiz. Kemal ile Ferit dışarıdaki kuleye gitti, üç gün dediler. Hücreleri kapatmayacağız, sinyali bekliyoruz. Bunu dinleyen biri varsa, hücre üçün ısı değerine bir göz atın. Artmaya devam ederse…' },
    },

    notebook: {
      NB_HASAN: { src: 'belge', title: 'Hasan Usta', text: 'Sayaç tabletindeki aktarma düğmesi önceki vardiyanın değerlerini basar. Değerler eski olabilir.' },
    },

    // Etkileşilebilir nesneler. Konumlar görüntü katmanında (view/2d/layout.js).
    // live: bir betik sürerken de (ör. alarm) kullanılabilir.
    objects: {
      // vardiya odası
      terminal: { zone: 'vardiya', action: 'archive', archive: 'ARS_1', opportunity: 'ARS_1_TERMINAL' },
      coffee: { zone: 'vardiya', action: 'lines', lines: ['OBJ_COFFEE'] },
      pano_ilan: { zone: 'vardiya', action: 'lines', lines: ['PANO_ILAN_1'], opportunity: 'PANO_ILAN' },
      pano_cizelge: { zone: 'vardiya', action: 'lines', lines: ['PANO_CIZ_1'], opportunity: 'PANO_CIZELGE' },
      selin: { zone: 'vardiya', npc: true, action: 'selin', when: { all: [{ scene: 'S0' }, { not: { flag: 'selinBusy' } }] } },
      burak: { zone: 'vardiya', npc: true, action: 'burak', when: { sceneIn: ['S0', 'S1', 'ARA', 'S2'] } },
      elif: { zone: 'vardiya', npc: true, action: 'elif', when: { scene: 'S2' } },
      generator: { zone: 'vardiya', action: 'generator', when: { all: [{ scene: 'S2' }, { flag: 'genOpen' }] } },
      telsiz: { zone: 'vardiya', action: 'radio', when: { any: [{ all: [{ scene: 'S2' }, { flag: 'genOpen' }] }, { all: [{ scene: 'S3' }, { flag: 'tourDiffSeen' }, { not: { flag: 'tourRadioed' } }] }] } },
      window: { zone: 'vardiya', action: 'wait', when: { flag: 'canWait' } },
      devir: { zone: 'vardiya', action: 'handover', when: { all: [{ scene: 'S5' }, { not: { flag: 'handoverSigned' } }] } },
      exit: { zone: 'vardiya', action: 'exit', when: { flag: 'canLeave' } },
      // hücre odası
      sevgi_note: { zone: 'hucre', action: 'note', opportunity: 'NOTE_SEVGI', when: { flag: 'calibAssigned' } },
      console: { zone: 'hucre', action: 'console', when: { any: [
        { all: [{ scene: 'S1' }, { not: { flag: 'reportSent' } }] },
        { all: [{ scene: 'S4' }, { flag: 'alarmActive' }] },
        { scene: 'S5' } ] } },
      tablet: { zone: 'hucre', action: 'tablet', when: { any: [{ all: [{ scene: 'S3' }, { not: { flag: 'tourSent' } }] }, { all: [{ scene: 'S5' }, { not: { flag: 'handoverSigned' } }] }] } },
      gauge_S1: { zone: 'hucre', action: 'gauge', gauge: 'S1', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S1' } }] } },
      gauge_S2: { zone: 'hucre', action: 'gauge', gauge: 'S2', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S2' } }] } },
      gauge_S3: { zone: 'hucre', action: 'gauge', gauge: 'S3', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S3' } }] } },
      gauge_S4: { zone: 'hucre', action: 'gauge', gauge: 'S4', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S4' } }] } },
      gauge_S5: { zone: 'hucre', action: 'gauge', gauge: 'S5', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S5' } }] } },
      gauge_S6: { zone: 'hucre', action: 'gauge', gauge: 'S6', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S6' } }] } },
      gauge_S7: { zone: 'hucre', action: 'gauge', gauge: 'S7', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S7' } }] } },
      gauge_S8: { zone: 'hucre', action: 'gauge', gauge: 'S8', live: true, when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'gread_S8' } }] } },
      label: { zone: 'hucre', action: 'label', opportunity: 'LABEL_S5', when: { all: [{ flag: 'tourOpen' }, { not: { flag: 'labelFixed' } }] } },
      valve: { zone: 'hucre', action: 'valve', live: true, when: { flag: 'alarmActive' } },
      recorder: { zone: 'hucre', action: 'archive', archive: 'ARS_3', opportunity: 'ARS_3_RECORDER', when: { flag: 'alarmDone' } },
    },

    // Bölge tetikleyicileri: görüntü katmanı "aday şu bölgeye girdi" der, mantık ne yapılacağına karar verir.
    triggers: [
      { id: 'enterCells', zone: 'hucre', run: 'enterCells', when: { all: [{ scene: 'S0' }, { flag: 'calibAssigned' }] } },
      { id: 'backFromCalib', zone: 'vardiya', run: 'afterReport', when: { all: [{ flag: 'reportSent' }, { not: { flag: 'skDone' } }] } },
      { id: 'tourBack', zone: 'vardiya', run: 'tourBack', when: { all: [{ flag: 'tourSent' }, { not: { flag: 'tourBackDone' } }] } },
      { id: 'alarmCells', zone: 'hucre', run: 'alarmEnter', when: { all: [{ flag: 'alarmActive' }, { not: { flag: 'murat1Done' } }] }, overlay: true },
    ],

    // Arka plan rutinleri (görüntü katmanı adı yorumlar)
    routines: {
      start: { selin: 'vardiya.board', burak: 'vardiya.radio' },
    },

    ui: {
      hint: 'Yürümek için tıkla ya da A/D. Bir şeyle konuşmak için yanına git ve E\'ye bas.',
      toast: { notebookAdded: 'Not defterine eklendi', genTimeout: 'Süre doldu, güç eşit bölündü.' },
      objective: {
        S0: 'Odayı tanı · Selin\'e git',
        S1: 'Kalibrasyon',
        S2: 'Yedek güç dağıtımı',
        S3: 'Sayaç turu ({n}/8)',
        S4: 'Alarm',
        S5: 'Vardiya devir notu · 06.00\'a kadar',
        wait: 'Pencerenin önünde bekle',
        leave: 'Kapıya yürü',
      },
      captions: {
        door: '[Kapı açılıyor]',
        cells: '[Hücrelerin uğultusu]',
        generator: '[Jeneratör devrede]',
        alarm: '[Alarm sesi: kesintisiz, alçak]',
        valve: '[Valf açılıyor]',
        cut: '[Hücre 03 kendini kapattı]',
        bird: '[Dışarıda bir kuş]',
      },
      debrief: {
        title: 'SİNYAL 09 · İlk gece bitti',
        paras: [
          'Teşekkür ederiz.',
          'Bu oyun bir değerlendirme aracıydı. Karşılaştığın bazı durumlar (bir kayıttaki hatalı değer, aynı kaynağı isteyen iki kişi, alarmlar) bilerek kurgulanmıştı. Bunların doğru ya da yanlış tek bir cevabı yoktu; seni tanımak için farklı durumlarda ne yaptığına baktık.',
          'Oyundaki seçimlerin tek başına bir kararın dayanağı olmaz. Sonuçlar yalnızca işe alım ekibinin görüşmede sana soracağı soruları hazırlamasına yardım eder.',
          'Verilerinin nasıl işlendiğini ve haklarını [aydınlatma metninde] bulabilirsin. Soruların için: [İK iletişim].',
          'Lütfen oyunun içeriğini diğer adaylarla paylaşma; herkesin aynı koşulda oynaması için.',
        ],
      },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
