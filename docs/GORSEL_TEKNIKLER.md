# SİNYAL 09 · Görsel üretim teknikleri

Vardiya odasından ilk geceye kadar denenmiş, işe yaramış ve yaramamış yöntemler. Yeni bir oda, karakter ya da benzer bir piksel sanat oyunu yaparken önce bunu oku.

Bütün betikler `tools/gorsel/` içinde. Üretim özgünleri `assets/kaynak/`, oyunda kullanılan son hâller `assets/gorseller/` içinde; `assets/images.js` bunlardan `tools/gorselleri_gom.py` ile üretilir.

---

## Temel ilke: Tek Izgara

Oyundaki her şey aynı piksel boyunda çizilir: **1 piksel = 1 oyun birimi** (ekranda 3×3 nokta). Oda, karakterler, eşyalar, yan duvarlar.

Neden bu kadar önemli: Üretilmiş arka plan ince (≈2 nokta), üretilmiş karakter iri (≈3,7 nokta), eski kodla çizilmiş karakterler daha da iri (≈5,7 nokta) olduğunda karakter odaya "yapıştırılmış" gibi durdu. Kodla çizilen eski sürümün odaya ait görünmesinin sırrı, her şeyin zaten aynı ızgarada olmasıydı.

- Arka planlar 512×288'e indirilir. Görsel odalarda `layer` 1× çözünürlükte tutulur.
- Karakter kareleri her çizimde o anki boyda (derinlik ölçeği dahil) ızgaraya indirilir ve boy başına önbelleğe alınır (`S9.ImageSprites.frame`).
- Çizim tuvali `S9.RES = 3`. Her şey oyun birimiyle çizilir, büyütme her zaman en yakın komşuyla (yumuşatmasız) yapılır.

**Yapma:** Odayı ve karakteri ortak bir renk paletine sıkıştırmak. Medyan kesimli 56 renklik ortak palette arka plan baskın geldi, karakterin sarı ceketi ve kırmızı atkısı kahverengiye döndü. Ortak olan ızgaradır, palet değil.

---

## 1. Referanstan Boş Oda (karakter silme)

Kullanıcının beğendiği bir sahne görseli varsa, sıfırdan oda üretmek yerine içindeki kişileri sildir. Hem referansa birebir sadık kalır, hem tek üretimle biter.

- Model: **Seedream 5.5** (ElevenLabs, ≈127 kredi). Düzenlemede görselin geri kalanını en iyi koruyan model.
- İstem kalıbı: "Change:" (silinecekleri tek tek tarif et, arkalarında kalan yerleri neyle dolduracağını söyle) ve "Keep:" (çerçeve, stil, piksel boyu, ışık, renkler, nesneler; "no new objects, no text, no people").
- Sonuç 2720×1536 geldi. Bir ekran genişliği = 512 oyun birimi.
- Odanın geometrisi görselden ölçülür: `depth: { FLOOR, CEIL, KF }` (zeminin arka çizgisi, ön kenarı) ve insan boyu `actorBase` (vardiyada 1,9, yani yaklaşık 100 birim boy).

## 2. Yeşil Perde Sayfası (karakter kareleri üretme)

Bir karakterin kareleri tek görselde, düz yeşil zeminde üretilir.

- Referans: sahne görselinin kendisi. İstemde "use only the [kişinin tarifi]; ignore the other people and the room" denir. Kıyafet parça parça tarif edilir.
- Yerleşim: 16:9 görselde **2 satır × 4 sütun = 8 kare**. Her hücre yaklaşık 0,9 en/boy oranında, bir insan rahat sığar.
- Yürüme istemi: "right foot contact, down, passing, up, left foot contact, down, passing, up", "same size, feet on the same baseline, clear empty space between frames".
- Poz istemi: durma ×2 (ikincisi "nefes verirken" omuzlar hafif aşağı), konuşma ×2, panelde çalışma ×2, pano tutma, işaret etme. "feet together or slightly apart (not walking)".
- Zemin: "one flat solid pure green (#00FF00) everywhere, no floor, no shadow, no text, no grid lines".
- Model ve fiyatlar (tek görsel, 2026-12): Seedream 5.5 ≈127, Gemini 3.1 Flash ≈609, Gemini 3 Pro ≈1.827 kredi. Seedream karakter tutarlılığında yeterli çıktı.
- **Ücretsiz planın günlük görsel sınırı var.** Paralel 5 üretim başlatınca yalnızca biri geçti, gerisi 429 döndü. Tekrar deneme, sınır ertesi gün sıfırlanır.
- Model bazen kareyi farklı açıdan çizer (pano karesi önden geldi). Yandan bakışlı oyunda kullanılabilir ama kontrol et.
- Üretilen dosya buraya ancak kullanıcı indirip yüklerse gelir. ElevenLabs çıktısını çalışma alanına doğrudan çekmenin yolu yok.

## 3. Kare Ayıklama (`kareler.py`)

`python3 kareler.py SAYFA.png ONEK 8`

- Yeşil zemin: `g > 120` ve `g > 1,35·r` ve `g > 1,35·b` saydam yapılır. Model saf #00FF00 vermez (#3BD61A gibi gelir), eşik buna göre ayarlı.
- Yeşil taşma: yeşil kanal `max(r, b)` ile sınırlanır. 3×3'te opak komşusu dörtten az olan gürültü atılır.
- Kareler ızgara varsayımı olmadan, boş satır ve sütunlardan ayrılır.
- Hizalama: yürüme karelerinde **gövdeye** (üst %45'in ağırlık merkezi), poz karelerinde **ayaklara** (alt %8'in merkezi). Kol uzatan poz gövdeye hizalanırsa karakter yerinde kayar.
- **Boy Eşitleme:** Model kareleri farklı boyda çizer (467–487 piksel arası). Yürüme kareleri tek tek aynı boya (480) getirilir. Poz kareleri ise ortak bir oranla küçültülür, böylece eğilen poz kısa kalır.
- **Döngü Seçimi:** Üretilen 8 kare çoğu zaman 8 ayrı adım değildir (üç benzer basış + bir geçiş). En iyi 6 kare seçilir: `[0, 2, 3, 4, 6, 7]`, 9 kare/sn.
- Yürüme ve poz şeritleri birleştirilir: `serit_birlestir.py YURUME POZ CIKTI 52` (16 kare + meta).

## 4. Ayrıntı Koruyan Küçültme (kontrast seçimi)

Fikir PixelOE'den. Kendi uygulamamız `ayrinti.py` (Python) ve `S9.ImageSprites.frame` (JS) içinde.

Her hedef piksel için kaynaktaki bölgenin parlaklık dağılımına bakılır:
- Dağılım koyuya yatkınsa (medyan < ortalama, uzun açık kuyruk) **en koyu** piksel seçilir. İnce koyu çizgiler kaybolmaz.
- Açığa yatkınsa **en açık** piksel seçilir. Parlak noktalar ve yansıtıcı bant kaybolmaz.
- Değilse medyana en yakın **gerçek** piksel seçilir. Ortalama alınmaz, bu yüzden bulanıklık olmaz.

Kullanım yeri:
- **Karakterler: kendi yöntemimiz.** PixelOE karakterde kenarda yeşil kırıntı bıraktı.
- **Odalar: PixelOE** (`pixelize(..., pixel_size=5, thickness=1, mode='contrast')`, girdi önce `hedef × 5` boyuta getirilir). Borular, telsiz ve çerçeveler belirgin keskinleşti. Bedeli duvarda hafif karıncalanma, kabul edildi.
- **Yapma:** Odaya kendi yöntemimizi uygulamak. Zemini tuz-biber gibi karıncalandırdı.
- LANCZOS yalnızca geçici küçültme için kullanılır, son çıktı için değil, bulanık kalır.

## 5. Seçici Kontur (sel-out)

Dış çizgi düz siyah değil: her kontur pikseli, komşu karakter piksellerinin ortalamasının yaklaşık %40'ı. Hafif maviye kaydırılır: `×(0,85, 0,9, 1,15) + (4, 5, 10)`, alfa 235.

Düz siyah kontur karakteri odadan koparır. Seçici kontur hem ayırır hem odaya oturtur.

## 6. Renk Rampası ve Ton Kayması

Elle çizimde her malzeme için 6–7 tonluk rampa kullanılır. Koyu tonlar maviye, açık tonlar sarıya kayar. Örnek rampalar `esyalar.py` içinde (çelik, bej CRT, kırmızı emaye, krom, ekran yeşili).

Gölgeleme odanın ışığına göre yapılır:
- Üst ve sol kenar açık (pencere).
- Alt ve sağ kenar koyu.
- Lambaya bakan kenara az miktar sıcak ton. Yalnız üst kısma: ayaklara verilince pas gibi duruyor.
- Zemine 2 piksellik temas gölgesi.

Örnek: arşiv terminali ve kahve makinesi (`esyalar.py`, 96×80 piksel).

## 7. Bölge Boyama ile Karakter Türetme (`bolge.py`, `turet.py`)

Bir karakterin bütün karelerinden (yürüme + pozlar) yeni karakterler türetilir. Yeni üretim gerekmez, animasyon tutarlılığı bedava gelir.

1. **Kümeleme:** Bütün opak piksellerde renk + kare içindeki yükseklik özelliğiyle k-ortalama (K = 18), sonra kümelere elle isim verilir (saç, atkı, ten, çanta, ceket, koyu, pantolon, bot). Saç ile pantolon aynı kahverengi ama yükseklik ayırır. Kurala dayalı renk eşikleri başarısız oldu (saç atkı sanıldı).
2. **Yeniden boyama:** Bölgenin medyanı hedef renge taşınır. Her pikselin medyana göre açıklık farkı korunur, açıklar sıcağa, koyular soğuğa kayar.
   - Yansıtıcı bant gibi düşük doygunluklu açık pikseller boyanmaz.
   - Baş hizasında yalnız gerçekten atkı ya da ceket renginde olanlar boyanır (kırmızı: H < 12° veya > 340°, S > 0,5). Konuma göre kesmek kırmızı atkıyı geri getirdi.
3. **Parça kaldırma (sırt çantası):** Çanta kümeleri ve gövdenin arkasında kalan koyu kenarlar silinir. Gövdeye bağlı olmayan kırıntılar **en büyük bağlı bileşen** dışında atılır (`scipy.ndimage.label`). Açığa çıkan sırt, satırlar boyunca yumuşatılmış arka çizgiye kadar ceketin gölge tonuyla doldurulur. Yüzdelik değerle doldurmak şeritli, köşeli bir levha bıraktı.
4. **Yüz ayrıştırma:** Kulak = yüz medyanının 22 piksel gerisindeki ten. Göz kulakla aynı hizada kabul edilir.
   - Sakal: çenenin alt %38'inde kumlu (dama + derinleştikçe sık) koyulaştırma. Düz şerit çirkin.
   - Kulaklık: kulağa oturan yastık + başın üstünden bant.
   - Küpe: kulak memesinin altında 3 piksellik altın nokta.
   - Kıvırcık: düzensiz (hash) dağılmış küçük açık yay + gölge. Düzenli aralık ızgara gibi görünür.
5. **Bilinen sınır:** Yüz hatları aynı kaynaktan gelir. Oyun boyunda saç, kıyafet ve aksesuar ayırır, yakında kardeş gibi durur.

## 8. Konuşma Portresi

Duruş karesinden baş ve omuz kesilir (`pivot − 95 … pivot + 75`, tepeden 150 piksel), ayrıntı koruyan küçültme ile 51×45'e indirilir, seçici kontur alır. Diyalog kutusunda solda, piksel çerçevede gösterilir (`S9.IMAGES['portre_' + kim]`).

**Okunurluk kuralı:** Bu bir değerlendirme aracı. Replik metni okunur yazı tipinde kalır. Piksel yazı tipi (Pixelify Sans) yalnız isim etiketi ve başlıkta kullanılır.

---

## Işık ve derinlik

## 9. Yön Katmanlı Işık (normal map)

*(Tarihçe: kodla çizilen odalar 060775b'de kaldırıldı, `normals.js` artık yok. Yöntem yeni kodla çizim gerekirse diye duruyor.)* Kodla çizilen odalarda yön katmanı boyamadan çıkarılır (`normals.js`):
- Düzlem: tavan aşağı, duvar kameraya, zemin yukarı bakar.
- Ayrıntı: parlaklığın 3×3 ortalamasından Sobel eğimi.

Işık pişirilirken Lambert terimi eklenir (`lighting.js`, `S9.NM`). Odadaki ışıklar sabit olduğu için hesap yükleme sırasında bir kez yapılır (CPU). WebGL'e gerek kalmadı, hareketli ışık gerekirse shader'a geçilir.

**Ders (saydamlık hatası):** Kabartmalı ışık katmanı bütün ekrana çarpılınca arkadaki nesnelerin hatları karakterlerin üstüne basıldı, karakterler saydam göründü. Çözüm üç geçiş:
1. Oda yüzeyi kabartmalı ışıkla.
2. Karakterler ve yan duvarlar ayrı katmanda düz ışıkla (`drawFrontLit`, alfa maskeli).
3. En üstte parıltı.

Görselli odalarda yüzeye ek ışık uygulanmaz, görselin ışığı kendi içinde. Işıklar yalnızca karakterleri aydınlatır ve görseldeki lambaların yerine konur.

## 10. Perspektif Yan Duvar ve Derinlik Ölçeği (`depth.js`)

- Tek kaçış noktası ekran ortasında. Ön düzlem arka duvarın `KF` katı.
- Odalar arası kalın duvarın görünen yüzü her karede kameraya göre seçilir. Duvar kesiti (ön kapak) taralı çizilir. Duvar, baktığı odanın ışığıyla aydınlatılır.
- İki odanın ışık sınırı dikey bir çizgi değil, aradaki duvarın ön kesitidir. Aksi hâlde duvarın üstünde ve altında ışık basamağı görünür.
- Zemin ek yerleri kaçış noktasına açılır, zemin altı taşıyıcılar ön düzlemde 1,5 kat hızlı kayar.
- Karakter boyu derinliğe göre değişir (`actorScale`). Yürüme bandının ortası 1, görselli odada `actorBase` ile çarpılır.
- Duvarların yüz dokusu sütun kimliğine (`u × 120`) bağlanır, ekran sütununa değil. Yoksa kamera kayınca doku yüzer.

## 11. Canlılık Katmanı (`life.js`)

Durağan üretilmiş arka planı yaşayan bir yere çevirir:
- **Kar:** Yalnızca pencere camının parlak, mavimsi piksellerine düşer (cam maskesi görselden çıkarılır).
- **Toz:** Lamba konisinde yavaş süzülen zerreler.
- **Titreme:** Lamba ve fenerde sinüs toplamı + ara sıra kısa düşüş. Karakter ışığını da etkiler.
- **Islak zemin yansıması:** Karakter ayak çizgisinde ters çevrilir, %20 alfa, zemin bandına kırpılır.
- **Kenar ışığı:** En güçlü yakın ışığa bakan dış kenar, ışığın renginde. Abartılırsa sarı bir hat olur: alfa en fazla 0,42, ikinci sıra çok soluk.
- "Görsel efektleri azalt" açıksa titreme ve toz durur, kar yavaşlar.

## 12. Katmanlı Odalar ve Kapı Ardı Kesiti (üçüncü tur, 2026-12-05)

- Oda = arka plan görseli + ayrı nesne katmanları (`rooms.js` `R.<oda>`). Tamamen kodla çizim yok; durumlu parçalar (kapı kanadı, saat, ibre) ayrı katmanda.
- Odalar ayrı şeritlerdedir; bağlantılar `layout.js` `graph` içinde (`vardiya ↔ koridor ↔ hucre`, `vardiya ↔ yemek`). Geçiş: kapıya yürü, kanat açılır (`animDoor`), karartma, `World.goRoom`, öbür kapıdan çık.
- Kapı açılırken ardında gidilen odanın **gerçek kesiti** görünür. Kullanıcı bunu özellikle beğendi.
- Yemek odası Figma ile üretildi (Seedream değil). Farklı araçtan gelen oda, aynı ızgaraya (512×288) ve aynı `actorBase`'e oturtulunca uyumlu durdu.

## 13. Merdivensiz İniş ve Arkadan/Önden Görünüm

- Merdiven modellenmez: çukurun ortasında 2-3 basamak ipucu çizilir. `V.stairWalk(aktör, inerMi)`: inerken karakter **arkası dönük** (`view='back'`), ön kenarın altına batar (`sink`, `clipY`) ve küçülür (`zoom`); çıkarken **önden** yükselir.
- Batan karakterde kenar ışığı ve yansıma kapatılır. Kapatılmazsa "iz ayrılıyor" hatası çıkar (eski bir hata buydu).
- Arka/ön sprite'lar elle, kodla çizilir (`view/2d/art/backs.js`, `S9.BackSprite(id, front)`). Çizim ölçeği `Q=1.8`: odada karakter ≈1,7–1,9 kat göründüğü için 1:1 piksel kalsın diye. Kareler: idle, walk(4), work(2).
- Her karakter ayrı siluet: boy, omuz, saç/bere/kulaklık/at kuyruğu/topuz/sırt çantası. Aynı kaynaktan türetilen yüzlerin "kardeş" görünmesini siluet ve renk farkı kapatır.
- NPC cihaz başında çalışırken **sırtı dönük** durur (`work` görevi otomatik `back`).

## 14. Işık Canlılığı (`life.js`)

- `Life.blink(t, tohum, aralık, st)`: floresanın göz kırpması (çift sönüp yanma). `Life.blinkDim`: oda bir an loşlaşır. Seyrek olmalı; sık olursa rahatsız eder ve ışığa duyarlı oyuncu için risk olur. "Görsel efektleri azalt"ta kapalı.
- `Life.dust(..., tohum, renk)`, `Life.steam` (çaydanlık buharı). Tohum her lambada farklı olmalı ki hepsi aynı anda kırpmasın.
- Silindir/hücre canlılığı: sık küçük + seyrek iri baloncuk, süzülen parçacık, kayan ışık şeridi, yavaş "nefes alan" parlama.
- Kullanıcı gözlemi: cihazlar odanın geri kalanından "bir tık daha canlı" durunca ayrışıyor. Tüm odaya yaymak açık karar (önce/sonra karşılaştırmasıyla karar verilecek).

---

## 15. Karakter Hattı ve Karakter Canlılığı (2026-12-07)
- **Veri:** karakterin her şeyi `assets/sprite_meta.json`'da: şerit ölçüsü, `anims` (animasyon → kare sırası; kare tekrar edilebilir), `animFps` (animasyon başına hız), `gorunum` (`h` boy, `xs` en, `yumusak`, `sac` saç rengi, `bas` baş onarımı adı, `ton` renk ayarı, `ikincil` atkı/saç maskesi). Kod yalnız baş onarımlarını (`characters.js` `S9.BAS_ONARIM`) tutar. JSON değişince `npm run gom`.
- **Yeni sayfadan yenileme:** `npm run karakter -- <ad> <yurume.png> <poz.png> [--anahtar #FF00FF] [--deneme]`. Alttaki adımlar: `kareler.py` (perde anahtarı seçilebilir: yeşil varsayılan, Burak gibi yeşil giysilide eflatun), yürüme 480 px boya, `serit_birlestir.py`, meta (kare sayısı aynıysa eski anims korunur; eski şeritteki ek kareler, ör. Burak'ın uyku karesi, sona taşınır), kayıpsız webp, `gom`. `--deneme` oyuna dokunmaz, yalnız tezgaha koyar. Kare sayısı beklenenden (`--yurume-kare`, `--poz-kare`; varsayılan 8) farklıysa hat durur; `--deneme` ya da `--zorla` ile geçilir.
- **Karakter tezgahı:** `tools/karakter_tezgahi.html` (dosyadan açılır). Oyundaki çizim kodunun aynısı: her animasyon döngüde, 1× ve 3×, oda ışığı açık/kapalı/alarm, zemin türü, soğuk (buhar), canlılık ve "efektleri azalt" düğmeleri, kaynak şerit. Gemini çıktısı odaya girmeden burada denetlenir.
- **Canlılık (`view/2d/world/canli.js`):** nefes (durma pozlarında bel üstü 3,6 sn'de bir 1 piksel iner; kare bel çizgisinden ikiye bölünerek çizilir), ikincil hareket (atkı ucu ve saç topuzu maskesi 1 piksel geride kalır: yürürken, durunca 0,45 sn, dönünce 0,3 sn, ara sıra esinti), adım zerresi ve iz (oda verisinde `zemin`: islak/kar/toz/ahsap), nefes buharı (oda verisinde `soguk` olasılığı; 4,5–6 sn'de bir), katmanlı temas gölgesi (ayak genişliğinde), karşı kenar ışığı (ikinci ışıktan, ≤0,22), alarmda nabızla sıfıra inmeyen kırmızı kenar (≥0,3) ve karakter ayrım katmanı (ışıklı karakter katmanı kırmızıya boyanıp %46 üstüne). Hepsi `S9.Canli.ayar` ile tek tek kapanır, `?canli=0` hepsini kapatır, F9'da düğmeler. "Efektleri azalt": hareketli olanlar durur; gölge ve kenar ışığı durağan kalır.
- **Oda canlılığı (`life.js`):** `L.ekran` (ekranda 5 sn'lik soluyan parıltı + 6 sn'lik tarama çizgisi), `L.huzme` (pencere/lombar hüzmesinde ağır toz), yemek masasındaki kupada ince buhar. Kapı lambası ve terminal imleci artık yanıp sönmüyor: yumuşak dalga (1,2 sn ve 2,2 sn), yanan lamba halesi 4 sn'lik yavaş dalga.
- **Maliyet ölçümü:** `python tools/canli_olc.py` (efektler açık/kapalı, normal ve 4×/6× yavaş CPU, alarm dahil).
- **Perde ayıklama, iki savunma hattı (`npm run karakter` varsayılanı):**
  1. *Anahtar renge uzaklık* (`kareler.py --yontem uzaklik`): perde rengi sayfanın kenar piksellerinin ortancası (Gemini jfif'te #13FC04 civarı, saf #00FF00 değil); RGB uzaklığı < 80 olan perde. Eski oran kuralı (`g > 1,35·r` ve `g > 1,35·b`) Burak'ın limon ceketinin %89'unu siliyordu; uzaklıkta ceketin %99'u 126'dan uzak, perdenin %99,9'u 37'den yakın. Yeşil kalıntı: Gemini jfif'lerinde JPEG renk alt örneklemesi perdeyi koyu konturun 3–4 piksel içine sızdırıyor; perdeye 4 piksel yakın bantta bir pikselin yeşil fazlası (`g − max(r,b)`) 9×9 komşuluğundaki opak piksellerin en düşük fazlasını (+8) aşamaz. Limon ceketin kendi yeşili korunur, pantolon/bot konturundan yeşil gider (gerçek Burak yürüme sayfasında kenardaki koyu yeşil piksel 4329 → 542).
  2. *Kapalı delik dolgusu* (`dolgu.py`): dış perdeye 8-komşulukla bağlı olmayan saydam bölge, kenarından içe doğru komşu opak piksellerin ortalamasıyla doldurulur. Kapama (closing) yok: eski 3×3×2 kapama 2–4 piksellik gerçek açıklıkları (kol-gövde, bacak arası, kayış altı) kapatıyordu. İçinden temiz perde görünen kapalı delik (5. yüzdeliği perdeye < 35) gerçek açıklıktır, doldurulmaz: Burak'ın gerçek karelerinde bulunan bütün kapalı delikler botlar değince kapanan bacak arasıydı. Dış siluet önce/sonra piksel piksel aynı olmalı, değilse durur. Kare alanının %1'inden fazlası dolarsa uyarı: kare büyük ihtimalle bozuk.
  Kanıt: `npm run test:dolgu`, `docs/karar/gorsel_tur/10_perde_burak_oran_uzaklik.webp`.

- **Karakter çizim ayrıntısı (2026-12-08):** karakter karesi artık oyun ızgarasının `S9.KARAKTER_COZ` katı çözünürlükte hazırlanır (varsayılan `S9.RES` = 3, yani ekran pikseliyle bire bir) ve 1/Q ölçekle çizilir (`view/2d/art/characters.js` `frame`, `govde`). Oda hâlâ 512×288 ızgarasında; karakterin pikseli oda pikselinin üçte biri (Gemini sayfasındaki ince çizim korunur, eskiden 52 piksel boya küçülüp kayboluyordu). Dışarıya verilen ölçüler (`px`, `h`, `ayak`, `agiz`) oyun biriminde kalır. `?coz=1` eski ızgara çözünürlüğüne döner (karşılaştırma). Boyu birim cinsinden `gorunum.h` belirler: Gemini karakterleri aynı boyda çizilir (hat'tan ayağa ±%2), hepsi 57,5–58; kapı/dolap oranı insan boyuna (dolabın %87'si) göre. Eski `sac`, `bas`, `ton` ayarları eski düşük çözünürlüklü çizimin telafisiydi, yeni karakterlerde yok.
- **Poz seçimi:** `npm run karakter -- ... --poz-kare 10 --poz-sec 0,2,2,3,5,4,4,8` 10 karelik duruş sayfasından hatta girecek 8 kareyi seçer (idle 2, konuşma 2, iş 2, tutma, gösterme). Yürüme 10 kare ise tüm kareler döngüde; `animFps.walk` ayak kaymasını sıfırlayacak biçimde ayarlanır (`npm run test:ayak -- <ad> [--hiz 44]`, oyuncu 54, NPC 44 birim/sn). Kenarda ve canlı perde yeşili kalıntısı `kenar_arindir` ile temizlenir (`--yesil-koru` Burak gibi limon giysi için).

- **360° dönüş kareleri (2026-12-08):** Oğuzkan'ın yüklediği sekiz yönlü dönüş sayfalarından (`assets/kaynak/donus/`) her karakter için beş kare şeride eklenir: `on`, `on34`, `yan`, `arka34`, `arka` (`anims`'ta tek kare; sola dönüş aynalama). `python tools/gorsel/kareler.py <sayfa> <önek> 24 --anahtar #00FF00 --yontem uzaklik` ardından `python tools/gorsel/donus_ekle.py <ad> <önek> <ön,34,yan,arka34,arka> [--yesil-koru]` (Burak: B sayfası 0–4, Elif 8–12, Hasan 16–20; Aday: A sayfası 0,2,4,6,8; Selin: A sayfası 16–20). Ölçek: şeritteki duruş karesinin silüet boyuna göre. Oyun: `Actor.poz()` (`view/2d/world/entities.js`) önden/arkadan görünümü bu karelerden seçer (merdiven, `presenter.js stairWalk`: inerken `arka`, çıkarken `on`, adım sekmesiyle) ve dururken yön değişince yan → ön 3/4 → ön → ön 3/4 → yan geçişini 0,28 sn'de oynatır (yürürken geçiş yok). `view/2d/art/backs.js` yalnız dönüş karesi olmayan karakter için yedek. Aday'ın dönüş sayfası 16 kareli (22,5° adım): her ikinci kare alındı, profil kare tam profil değil (3/4'e yakın).

## Yeni bir oda için reçete

1. Referans ya da sahne görselini al, kişileri sildir (Seedream 5.5, 1 üretim).
2. PixelOE ile 512×288'e indir. Geometriyi ölç (`depth`, `actorBase`, `glass`, `wetFloor`), ışıkları görseldeki lambalara koy.
3. Hikâyenin istediği ama görselde olmayan etkileşim nesnelerini elle çiz (rampa, sel-out, temas gölgesi).
4. Karakter gerekiyorsa: ya yeşil perde sayfası (yürüme + poz, 2 üretim), ya da var olan şeritten bölge boyamayla türetme (0 kredi).
5. Canlılık: cam maskesi, lamba titremesi, gerekiyorsa ıslak zemin.
6. Gerçek klavye girdisiyle uçtan uca oynat (`tests/tarayici_tum_gece.py`), ekran görüntülerine bak.
7. Mantık, günlük ve puanlama dosyalarına dokunma. Görsel iş yalnız `view/` ve `assets/` içinde kalır.

## Tuzaklar

- `assets/images.js` elle düzenlenmez. Görseli `assets/gorseller/` içine koy, `python3 tools/gorselleri_gom.py` çalıştır.
- Ücretli adımlardan (görsel üretimi) önce açık onay al. Önce `estimate_only` ile fiyatı göster.
- Dış paket kurmak kullanıcı izni ister (2026-12-03'te verildi, yalnız çalışma alanına).
- Piksel yazı tipi Google Fonts'tan gelir. Çevrimdışıyken normal yazı tipine düşer, oyun bozulmaz.

## İnce dönüş (Aday, 16 görünüm)
`python tools/gorsel/donus_ekle.py player /tmp/donus/A --ince 0,1,2,3,4,12m` dönüş sayfasından 6 kare ekler (`anims.d0..d5`, `12m` = aynalı sol profil). `Actor.poz()` d0 varsa yan→ön→öbür yan dönüşünü 11 karede ≈0,4 sn oynar; yoksa 5 karelik dönüşe düşer. Diğer dört karakterde optik akışla ara görünüm denendi: dönüş kollarda/sırt çantasında hayalet izi bıraktı, kullanılmadı (güzel olmayacaksa zorlama kararı).

## Su/sıvı için 6 ucuz katman (SpriteCook videosu, yalnız 12 kareye dayanarak; ses/anlatım yok)
Sıkıcı su karosu yerine katmanlı: (1) derinlik: kıyıdan uzaklaştıkça koyu; (2) gökyüzü ışığı: yakında açık, gökyüzünü yansıtır; (3) ağaç/nesne yansıması: çevir, ez, satırları tam piksel kaydır; (4) kıyı: sığ kenar, nemli zemin, yalayan kısa çizgiler; (5) arka kıyı koyu kalır, su çizgisi hafifçe kayar; (6) damlalar ve yapraklar: halkalar, parıltılar, sallanan nilüferler.
SİNYAL 09'da uyum: ıslak zemin yansımaları (3), hücre tüplerindeki sıvı (1, 2, 6), tüp dibinde nemli leke ve kar erimesi (4). Uygulanmadı, öneri.

## Boru damlası (fx_damla)
`assets/gorseller/fx_damla.webp`: pixelfx (patch-gg/pixelfx, MIT, Copyright (c) 2026 Patch) `water/drip` efektinden pişirilmiş 48 karelik şerit (8×6 ızgara, 72×88). Pişirme: `node tools/render.mjs water/drip --sheet --no-actor --bg none --opts '{"source":false,"height":59,"seed":3,"palette":[...]}'`, ardından lossless webp. Efektteki damla başlangıcı Sprite Fusion'ın açık kaynak kanından uyarlanmıştır (MIT, Hugo Duprez). Koridorda `S9.Life.damla` ile çizilir (view/2d/world/life.js); hücre odasında zemin ızgara olduğu için kullanılmadı.


## Oyun sonrası turu (2026-12-09)
- **Poz geçişi yumuşatma** (`characters.js` `ImageSprites.draw`): kare değişince eski kare 0,16 sn (en çok karenin %90'ı) erir; yürüme döngüsü, dönüş kareleri ve yön değişiminde yok. Konuşma `[12,12,12,13,…]` 4,5 fps (eskiden iki kare 7 fps titriyordu).
- **Ön plan** (`world.js` `drawForeground`): tavan borusu + kelepçe + sarkan kablo, arka plandan 1,35× hızlı kayar (yalnız kamera kayan odalarda hareket eder; koridor kamerası sabit). Tavan bandında (y<24) kalır, oynanış alanına girmez. Not: önceki "paralaks denemesi" ayrı bir demoydu, oyuna hiç girmemişti.
- **Etiket**: 3×5 piksel yazı yerine arayüz fontlu DOM etiketi (`presenter.js` `etiket`, `#etiket`).
- **Tablet**: `.panel.dev` gövde, cam ekran, kamera ve ana çubuk (`index.html`); tarama çizgisi yok. Yan not (`.side-paper`) panelin dışında kaydırma istemeden görünür (`:has(.side-paper) { overflow: visible }`).
- **NPC rengi**: `sprite_meta.json` `gorunum.ton` artık okunuyor (`S9.lookOf` `ton` geçiriyordu; önceden yoktu). Burak doy 0,8, Selin 0,93, Hasan 0,95.
- **Birikinti** (`life.js` `damla`): sprite'taki düz elips yerine yassı, soğuk/sıcak lambayı yansıtan leke ve halka.
- **Pencere manzarası** (`life.js` `manzara`, `assets/gorseller/manzara_1..4.webp`): gök, uzak, orta ve yakın katman kamera kaydıkça 0,04/0,1/0,22/0,4 hızla kayar; yalnız camın pano piksellerine (parlaklık 92–184, mavi ağırlıklı) basılır, çerçeve ve buz saçağı boyadaki gibi kalır. Katmanlar Magnific'ten, perdesi ayıklanmış, ayna ile döşenmiş.

## GIF'ten karakter şeridi (2026-12-11)
Oğuzkan'ın hazır animasyonları (mor/pembe perdeli GIF: yürüme + konuşma) `python3 tools/gif_karakter.py <ad> <yurume.gif> <konusma.gif>` ile şeride çevrilir.
- Perde rengi GIF'e göre değişir: kenar ortancasına uzaklık ya da aynı renk yönündeki koyu ton (mor ayak gölgesi de gider; gölgeyi oyun çizer). `tools/gorsel/gif_sayfa.py`.
- Yürüme GIF'i videodan kesildiği için döngüsü kapalı değil: başlangıç + uzunluk (12–20) siluet farkına bakarak bulunur (15–17 kare). Konuşma: her 2. kare (15), çift yönlü oynar; boşta karesi en az değişen ardışık çift.
- Şeritte GIF'te olmayan kareler (dönme, sırt, ön, uyku) eski şeritten ayak noktasına hizalı alınır. İş/tutma/gösterme duruşları GIF'te yok: boşta karesi kullanılır.
- Eski şerit `<ad>_eski.webp` + `karakterler.<ad>_eski` olarak saklanır; oyunda `?eski=1` ya da F8 ile eski set (`S9.karakterSetiSec`, view/2d/art/base.js).
- Yürüme hızı: `npm run test:ayak -- <ad>` "döngüye uyan hız" 44'e eşitlenene kadar animFps.walk ayarlanır.

### Arkadan yürüme / merdiven inme (2026-12-12)
`python3 tools/gif_karakter.py player <yurume.gif> <konusma.gif> --merdiven <merdiven_inme.gif> --konusma-adim 3`: GIF'in döngüsü `anims.arka_yuru` olur; sırt görünümünde yürüyen karakter (`Actor.poz`, view 'back') bu kareleri oynatır. Merdiven boşluğu kodla çizilmez, koridor.webp'teki özgün oyuk kalır; karakter oyuğa batar (presenter `stairWalk`). Şerit WebP sınırı 16383 px: Aday'da konuşma her 3. kare (10) alındı.
### Tek cihaz dili (2026-12-12)
Bütün görev panelleri (`.panel.dev`) ve arşiv/kayıt terminali (`.panel.crt`) aynı tablet kabuğunu kullanır (index.html); yazı tabanı `max(14px, 1em)`, panel içindeki küçük yazı kuralları tabana iner.
