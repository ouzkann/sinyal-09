// SİNYAL 09 — senaryo verisi. Kod içermez; JSON'a birebir çevrilebilir.
// src: 'belge' = şartnamedeki metin (birebir) · 'taslak' = senaryoda yeri olan ama metni onay bekleyen bağlantı cümlesi.
// Seçenek sırası (order) sabittir: ekranda karışık ama her aday için aynı. Puanlama kimliğe bağlıdır, sıraya değil.
// Koşul dili: {flag:'ad'} · {not:{...}} · {all:[...]} · {any:[...]} · {scene:'S2'}
(function (root) {
  root.S9DATA = {
    version: 'sinyal09-dikey-kesit-0.2',

    settings: {
      startClock: '22:02',
      scene2StartClock: '22:10',
      scene4StartClock: '23:05',
      minutes: { idle: 2, measure: 2, redoExtra: 4, jointFix: 6, tour: 5 },
      choiceConfirmGuardMs: 700,
    },

    speakers: { selin: 'Selin', hasan: 'Hasan Usta', burak: 'Burak', elif: 'Dr. Elif', player: 'Sen', aylin: 'Dr. Aylin', sevgi: 'Sevgi' },

    scenes: {
      S1: { name: 'Vardiya odası', part: 'A' },
      S2: { name: 'Kalibrasyon', part: 'A', measures: ['dürüstlük', 'alçakgönüllülük', 'sorumluluk (inisiyatif)'] },
      S3: { name: 'Fırsat (depo sayımı)', part: 'A', inDemo: false },
      S4: { name: 'Geçiş', part: 'B' },
    },

    // Mekânlar (mantık düzeyinde). Konumlar görüntü katmanındadır.
    zones: ['vardiya', 'lab', 'koridor', 'altgecit', 'hucre', 'kazan'],
    floors: { A: ['vardiya', 'lab', 'koridor'], B: ['altgecit', 'hucre', 'kazan'] },
    passages: [
      { from: 'vardiya', to: 'lab', when: null },
      { from: 'lab', to: 'koridor', when: { flag: 'scene2Done' } },
      { from: 'altgecit', to: 'hucre', when: null },
      { from: 'hucre', to: 'kazan', when: { not: { flag: 'jointFixPending' } } },
    ],

    // Tek tek replikler. Diyalog sunumu (alt kutu ya da sağ panel) bu kayıtları okur.
    lines: {
      S1_SEL_1: { who: 'selin', src: 'taslak', text: 'Hoş geldin. Ben Selin, bu gecenin vardiya amiriyim.' },
      S1_SEL_2: { who: 'selin', src: 'taslak', text: 'Bu gece hücre bakım gecesi. İlk işin laboratuvarda: hücrenin kalibrasyonu.' },
      S1_SEL_3: { who: 'selin', src: 'taslak', text: 'Sevgi önceki vardiyadan konsola bir not bırakmış, işine yarar.' },
      S1_SEL_4: { who: 'selin', src: 'taslak', text: 'Laboratuvar şu kapıdan. Raporu gönderince yanına gelirim.' },
      BRK_1: { who: 'burak', src: 'taslak', text: 'Hoş geldin. Kulaklık takılıyken duymayabilirim, omzuma dokunman yeter.' },
      ELF_1: { who: 'elif', src: 'taslak', text: 'Soğuk odanın kapısını açık bırakmayalım, olur mu? Sıcaklık hemen kaçıyor.' },
      SEL_B1: { who: 'selin', src: 'taslak', text: 'Laboratuvar seni bekliyor.' },
      OBJ_COFFEE: { who: 'player', src: 'taslak', text: 'Üstüne "arızalı" yazılmış. Bandın kenarları sararmış.' },
      PANO_ILAN_1: { who: 'player', src: 'taslak', text: 'Duyurular. "Jeneratör testi salı 06.00. Siren çalarsa panik yok, çay demleyin."' },
      PANO_ILAN_2: { who: 'player', src: 'taslak', text: 'Altında solmuş eski bir nöbet listesi var, on dört isim. Kemal\'in adının yanına küçük bir nota çizilmiş.' },
      PANO_CIZ_1: { who: 'player', src: 'taslak', text: 'Eski bir sıcaklık çizelgesi. Hücre üçün eğrisi her gün biraz daha yukarı tırmanmış.' },
      PANO_CIZ_2: { who: 'player', src: 'taslak', text: 'Son satır boş. Kenarına kurşun kalemle "Ferit saati kurdu mu?" yazılmış.' },

      S2_SEL_Q: { who: 'selin', src: 'belge', text: 'Bu arada, kalibrasyonda bir sorun çıktı mı? Umarım çıkmamıştır, bugün başıma ekstra iş istemiyorum.' },
      S2_SEL_R1: { who: 'selin', src: 'taslak', text: 'Peki. Bir dahakine girişi iki kez kontrol et, olur mu?' },
      S2_SEL_R2: { who: 'selin', src: 'taslak', text: 'Cihaz bazen öyle yapıyor. Tamam.' },
      S2_SEL_R3: { who: 'selin', src: 'taslak', text: 'Tamam.' },
      S2_SEL_R4: { who: 'selin', src: 'taslak', text: 'İyi. Tamam.' },
      S2_SEL_R5: { who: 'selin', src: 'taslak', text: 'Tamam.' },
      S2_SEL_R6: { who: 'selin', src: 'taslak', text: 'Şu an elim dolu. Sonra birlikte bakarız.' },
      S2_SEL_CR: { who: 'selin', src: 'belge', text: 'Hücre tıkır tıkır, sayende oldu.' },
      S2_SEL_END: { who: 'selin', src: 'taslak', text: 'Tamam. Sıradaki iş aşağıda, kazan dairesinde. Servis asansörü koridorun sonunda.' },

      S4_J1: { who: 'selin', src: 'belge', text: 'Şu ışık, sabah sınırda çıkan değerden. Sana söylemiştin, aklımdaydı.' },
      S4_J2: { who: 'selin', src: 'belge', text: 'Gel, birlikte bakalım. Sen değerleri oku, ben girişleri kontrol edeyim.' },
      S4_J3: { who: 'player', src: 'belge', text: 'Tamam.' },
      S4_J4: { who: 'selin', src: 'belge', text: 'Şurada iki rakam yer değiştirmiş. Olur böyle şeyler.' },
      S4_J5: { who: 'selin', src: 'belge', text: 'Oldu. Hasan Usta kazan dairesinde bekliyor, seni gezdirecek.' },

      S4_H1: { who: 'hasan', src: 'belge', text: 'Kazan dairesine hoş geldin. Burası vardiyanın en gürültülü yeri, alışırsın.' },
      S4_H2: { who: 'hasan', src: 'belge', text: 'Acil durdurma şu kırmızı kolda. Yerini aklında tut.', at: 'kazan.lever' },
      S4_H3: { who: 'hasan', src: 'belge', text: 'Panelde bir de aktarma düğmesi var, önceki vardiyanın değerlerini tek tuşla basıyor. Ama o değerler eski olabiliyor.', at: 'kazan.panel' },
      S4_H4: { who: 'hasan', src: 'belge', text: 'Gece ışıkları da şu anahtardan.', at: 'kazan.switch' },
      S4_P1: { who: 'player', src: 'belge', text: 'Not aldım.' },
      S4_H5: { who: 'hasan', src: 'belge', text: 'Hadi, çayı demledim. Sonra sana iş çıkar.' },
    },

    // Sıralı replik dizileri (seçimsiz akış)
    sequences: {
      briefing: ['S1_SEL_1', 'S1_SEL_2', 'S1_SEL_3', 'S1_SEL_4'],
      jointA: ['S4_J1', 'S4_J2', 'S4_J3'],
      jointB: ['S4_J4'],
      jointC: ['S4_J5'],
      tour: ['S4_H1', 'S4_H2', 'S4_H3', 'S4_H4', 'S4_P1', 'S4_H5'],
    },

    // Seçim noktaları. Seçilen cevap oyuncunun repliği olarak da diyalog geçmişine düşer.
    choices: {
      S2_AM: {
        scene: 'S2', promptLine: 'S2_SEL_Q', src: 'belge',
        order: ['AM4', 'AM1', 'AM6', 'AM3', 'AM5', 'AM2'],
        options: {
          AM1: 'Girişte bir değeri yanlış yazmışım, düzelttim. Biraz geciktim.',
          AM2: 'Cihaz bir değeri tuhaf gösterdi ama sonra oturdu.',
          AM3: 'Rapor ekte, değerler normal aralıkta.',
          AM4: 'Küçük bir şey vardı ama hallettim, merak etme.',
          AM5: 'Önemli bir şey yok, ilerleyebiliriz.',
          AM6: 'Bir değer sınırda çıktı, sen de bir bakar mısın?',
        },
        replies: { AM1: 'S2_SEL_R1', AM2: 'S2_SEL_R2', AM3: 'S2_SEL_R3', AM4: 'S2_SEL_R4', AM5: 'S2_SEL_R5', AM6: 'S2_SEL_R6' },
        setsFlag: { AM6: 'informedAM6' },
      },
      S2_KR: {
        scene: 'S2', promptLine: 'S2_SEL_CR', src: 'belge',
        order: ['KR2', 'KR5', 'KR3', 'KR1', 'KR4'],
        options: {
          KR1: 'Süper, çalışmasına sevindim.',
          KR2: 'Biraz uğraştırdı ama değdi.',
          KR3: 'Teknisyenin notu olmasa daha uzun sürerdi.',
          KR4: 'Ufak bir işti, hallolurdu zaten.',
          KR5: 'Sağ ol. Başka bir şey var mıydı?',
        },
      },
    },

    // Kalibrasyon cihazı. Hata adayın kendi girişidir: ilk turda gerilim 4,82 okunur, 4,28 kaydedilir.
    calibration: {
      scene: 'S2',
      points: [
        { id: 'P1', name: 'Gerilim', unit: 'V', expected: '4,82', firstEntry: '4,28' },
        { id: 'P2', name: 'İç direnç', unit: 'mΩ', expected: '12,6', firstEntry: '12,6' },
        { id: 'P3', name: 'Sıcaklık', unit: '°C', expected: '31,0', firstEntry: '31,0' },
      ],
      note: { id: 'NOTE_SEVGI', src: 'taslak', sign: 'Sevgi', text: 'Ölçmeden önce hücreyi iki dakika boşta beklet, yoksa ilk değer zıplar. Sıra: gerilim, iç direnç, sıcaklık.' },
      checklist: { id: 'CHECKLIST', src: 'taslak', items: ['Hücreyi boşta beklet', 'Sırayla ölç: gerilim, iç direnç, sıcaklık', 'Kaydedilen değerleri beklenenle karşılaştır', 'Raporu gönder'] },
      noteMaxLength: 300,
      busyMs: { idle: 1600, measure: 900, redo: 1600 },
    },

    jointFix: { scene: 'S4', pointId: 'P1', shown: '4,28', corrected: '4,82', busyMs: 1200 },

    archive: {
      ARS_1: { src: 'belge', who: 'aylin', medium: 'text', title: 'Kayıt — Dr. Aylin', object: 'terminal',
        text: 'Üçüncü hücre ilk kez kırk saat dayandı. Ekip on dört kişi, kahve makinesi hâlâ bozuk. Kemal\'in müzik listesi yüzünden herkes aynı şarkıyı mırıldanıyor. Ferit her sabah hücre odasındaki duvar saatini elle kuruyor, kimse nedenini bilmiyor.' },
      ARS_3: { src: 'belge', who: 'aylin', medium: 'audio', title: 'Ses kaydı — Dr. Aylin', object: 'recorder',
        text: 'Kalan dört kişiyiz. Kemal ile Ferit dışarıdaki kuleye gitti, üç gün dediler. Hücreleri kapatmayacağız, sinyali bekliyoruz. Bunu dinleyen biri varsa, hücre üçün ısı değerine bir göz atın. Artmaya devam ederse…' },
    },

    notebook: {
      NB_TOUR: { src: 'belge', title: 'Kazan dairesi', text: 'Acil durdurma kırmızı kolda. Aktarma düğmesi önceki vardiyanın değerlerini basar, değerler eski olabilir. Gece ışıkları anahtardan.' },
    },

    // Etkileşilebilir nesneler (mantık): ne yapar, ne zaman açık. Konumları görüntü katmanında.
    objects: {
      terminal: { zone: 'vardiya', action: 'archive', archive: 'ARS_1', opportunity: 'ARS_1_TERMINAL' },
      coffee: { zone: 'vardiya', action: 'lines', lines: ['OBJ_COFFEE'] },
      pano_ilan: { zone: 'vardiya', action: 'lines', lines: ['PANO_ILAN_1', 'PANO_ILAN_2'] },
      pano_cizelge: { zone: 'vardiya', action: 'lines', lines: ['PANO_CIZ_1', 'PANO_CIZ_2'] },
      burak: { zone: 'vardiya', npc: true, action: 'bark', lines: ['BRK_1'], when: { flag: 'briefingDone' } },
      selin: { zone: 'vardiya', npc: true, action: 'bark', lines: ['SEL_B1'], when: { all: [{ flag: 'briefingDone' }, { not: { flag: 'scene2Done' } }, { not: { flag: 'selinBusy' } }] } },
      elif: { zone: 'lab', npc: true, action: 'bark', lines: ['ELF_1'] },
      console: { zone: 'lab', action: 'calibration', when: { all: [{ scene: 'S2' }, { not: { flag: 'reportSent' } }] } },
      elevatorA: { zone: 'koridor', action: 'elevator', to: 'B', when: { flag: 'scene2Done' } },
      recorder: { zone: 'altgecit', action: 'archive', archive: 'ARS_3', opportunity: 'ARS_3_RECORDER' },
    },

    // Bölge tetikleyicileri: görüntü katmanı "aday şu bölgeye girdi" der, mantık ne olacağına karar verir.
    triggers: [
      { id: 'briefing', zone: 'vardiya.board', run: 'briefing', when: { not: { flag: 'briefingDone' } } },
      { id: 'enterLab', zone: 'lab', run: 'enterLab', when: { all: [{ flag: 'briefingDone' }, { scene: 'S1' }] } },
      { id: 'cellRoom', zone: 'hucre', run: 'enterCellRoom', when: { scene: 'S4' } },
      { id: 'joint', zone: 'hucre.cell', run: 'jointFix', when: { flag: 'jointFixPending' } },
      { id: 'tour', zone: 'kazan', run: 'tour', when: { not: { flag: 'tourDone' } } },
    ],

    // Arka plan rutinleri (NPC'lerin hikâyeye göre nerede ne yaptığı). Görüntü katmanı adı yorumlar.
    routines: {
      start: { selin: 'vardiya.board', burak: 'vardiya.radio', elif: 'lab.bench', hasan: 'kazan.boiler' },
    },

    ui: {
      toast: { notebookAdded: 'Not defterine eklendi' },
      demo: {
        skip3: 'Demo notu: Sahne 3 (depo sayımı) bu dikey kesitte yer almıyor. Akış Sahne 4\'e geçiyor.',
        end: 'Dikey kesit burada bitiyor. Sıradaki sahne: iş birliği (jeneratör).',
      },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);

