---
name: piksel-oyun-yapimi
description: Tarayıcıda açılan, yandan bakışlı piksel sanat oyunu (özellikle ölçme/değerlendirme amaçlı oyun) yaparken ya da değiştirirken kullan. Mimari, görsel üretim hattı, ışık/derinlik, test ve sürüm dersleri. SİNYAL 09'da öğrenildi.
---

# Piksel sanat tarayıcı oyunu yapım teknikleri

Bu teknikler SİNYAL 09'un (staj adayı değerlendirme oyunu) dikey kesitten "ilk gece"ye kadarki sürümlerinde denendi. Ayrıntılı görsel tarifler: `docs/GORSEL_TEKNIKLER.md`. Bu dosya özet ve kurallar.

## 1. Mimari: mantık görüntüyü bilmez

- `data/` yalnız veri (replikler, seçimler, nesneler, tetikleyiciler, koşul dili). Kod yok; JSON'a birebir çevrilebilir.
- `core/`: durum (`State`), komut veri yolu (`Cmd`), sahne yönergeleri (`Stage`), yönetmen (`Director`), puanlama (`rules`), olay günlüğü (`EventLog`).
- `view/`: çizim, ışık, ses, arayüz. Durumu **okur, hiç yazmaz**. Mantığa yalnız komut gönderir (`interact`, `zones`, `advance`, `choose`, `panel`).
- Mantık "ne olacağını" yönergeyle söyler (`goto`, `engage`, `pose`, `travel`, `timeskip`); görüntü "nasıl"ı yapar ve bitince Promise çözer. Görüntü yoksa yönerge anında biter: mantık tarayıcısız test edilebilir.
- Görüntü katmanı tümden değiştirilebilir (2B → izometrik) ve mantık aynı kalır. Bu ayrımı bozan değişiklik yapma.

## 2. Ölçme oyunu kuralları (değerlendirme oyunuysa)

- Tek seçimden hüküm çıkmaz: aynı özellik farklı sahnelerde, farklı yollarla tartılır. Her özellik için en az 3 bağımsız kanıt, 2 sahne.
- Seçenekler eşit görsel ağırlıkta. Sıra veride sabittir (`order`): ekranda karışık ama **herkese aynı**. Puan seçenek kimliğine bağlanır, ekran sırasına değil.
- Hikâye dalı ölçüm fırsatını ortadan kaldıramaz. Veri eksikliği yalnız yarıda bırakma ya da teknik hatadan doğar.
- İsteğe bağlı fırsatlar (merak) herkese eşit görünürlükte sunulur ve "fırsat gösterildi" diye günlüğe yazılır.
- Zaman bedeli yalnız karar/diyalog eylemlerine bağlanır, yürüme hızına değil.
- Her kural bir olay kimliğine bağlıdır. Puanlama günlüğü okur; mantık günlükten okumaz.
- Erişilebilirlik ayarları ("görsel efektleri azalt") günlüğe yazılmaz. Renk tek başına bilgi taşımaz: ikon + kelime. Yanıp sönme yok: nabız periyodu ≥ 3 sn, saniyede 3 tepe sınırının çok altında.
- Replik metni okunur yazı tipinde. Piksel yazı tipi yalnız başlık ve isim etiketinde.

## 3. Görsel hat (özet)

- **Tek Izgara:** her şey 1 piksel = 1 oyun birimi (512×288), büyütme en yakın komşuyla. Ortak olan ızgaradır, palet değil.
- **Oda:** referans görselden kişileri sildir (tek üretim) ya da Figma/Seedream ile üret → PixelOE ile 512×288 → geometriyi ölç (`depth FLOOR/CEIL/KF`, `actorBase`) → ışıkları görseldeki lambalara koy → durumlu parçaları ayrı katmanda elle çiz.
- **Karakter:** yeşil perde sayfası (8 kare) → `kareler.py` → boy eşitleme → seçici kontur. Yeni NPC'yi üretme, **bölge boyamayla türet** (`turet.py`, 0 maliyet).
- **Elle çizim:** malzeme başına 6–7 tonluk rampa; koyular maviye, açıklar sarıya kayar; üst-sol açık, alt-sağ koyu; 2 piksel temas gölgesi.
- **Kontur:** düz siyah değil, komşu renklerin ~%40'ı, hafif maviye kaydırılmış (sel-out).
- **Canlılık:** kar yalnız cam maskesinde, lamba konisinde toz, seyrek göz kırpma, ıslak zemin yansıması, kenar ışığı (alfa ≤ 0,42).
- **Arkadan/önden görünüm** kodla elle çizilir; merdiven modellenmez, karakter arkası dönük batar.

## 3b. Karakter hattı dersleri (görsel tur, 2026-12-07)

Komutlar ve ayrıntı burada değil: `docs/GORSEL_TEKNIKLER.md` §15 ve `CLAUDE.md` komut tablosu. Burada yalnız ne öğrenildiği.

- **Perde rengi saf değildir.** Model #00FF00 istense de #13FC04, #3BD61A gibi verir; JPEG/jfif çıktıda renk alt örneklemesi perdeyi koyu konturun 3–4 piksel içine sızdırır. Perde rengini sayfanın kenarından ölç, sabit yazma.
- **Oran kuralı sarı-yeşil giysiyi siler.** "Yeşil kanal baskınsa perdedir" kuralı limon ceketin %89'unu sildi. Perde rengine uzaklık kullan; yeşil giysili karakterde perdeyi eflatun seç.
- **Delikleri kapama (closing) ile doldurma.** Kol-gövde, bacak arası, kayış altı gibi 2–4 piksellik gerçek açıklıkları da kapatır. Yalnız dış perdeye bağlı olmayan delikleri doldur; içinden temiz perde görünen kapalı delik gerçek açıklıktır. Dış siluet önce/sonra aynı kalmalı.
- **Kare sayısını doğrula.** Model istenenden farklı sayıda kare verebilir (8 yerine 10). Sayı tutmazsa hat durmalı, sessizce devam etmemeli.
- **Bozuk kareyi gözle ayıkla.** Görülen kusurlar: yarı saydam "hayalet" kare (boyu ötekilerin yarısı), el çevresinde perde çerçevesi, panele pişmiş çalışma pozu (panel sprite'ın parçası olmuş), durma pozu yerine yürüme adımında kalan bacaklar. Doldurulan piksel kare alanının %1'ini aşıyorsa kare büyük ihtimalle bozuk.
- **Yürüme döngüsü ile yürüme hızı birbirine bağlı.** Adım uzunluğu × döngü frekansı oyundaki hıza eşit olmalı, yoksa ayak zeminde kayar. Kare sayısı ya da kare/sn değişince ayak kaymasını ölç (10 kare @ 15 kare/sn: 0,14 birim/kare; eski 6 kare @ 9: 0,25).
- **Önce tezgah, sonra oda.** Yeni şerit oyuna girmeden karakter tezgahında her animasyon, üç ışıkta, 1× ve 3× denetlenir.
- **Renkleri ve hızları veride tut** (`sprite_meta.json`): karakter görünümü ve animasyon hızı kod değişmeden ayarlanır.

## 4. Çalışma döngüsü (kullanıcının beklentisi)

1. Odayı bir görsel değil oyunun parçası gibi düşün. Eklenen her parça odayla uyumlu olmalı, yapıştırılmış durmamalı.
2. **Bak → düzelt → tekrar bak:** her görsel değişiklikten sonra oyunu gerçek tarayıcıda aç, ekran görüntüsü al, bütün sahneye bak. Uyumlu olana kadar tekrarla.
3. **Ölçek kontrolü:** her yeni görselde karakter boyunu mobilya/kapı boyuyla karşılaştır. Kullanıcı bunu hemen fark eder.
4. Ücretli üretimden (görsel modeli) önce fiyatı göster, açık onay al. Mümkünse elle çiz ya da `assets/kaynak/` içinden türet.
5. Beğenilen bir şeyi (örn. yemek odası, kapı ardı kesiti) bozacak değişiklikte önce sor.

## 5. Test

- Mantık testi tarayıcısız (Node): yapay adaylar baştan sona oynar + kombinasyon taraması (her kombinasyonda kanıt var mı).
- Tarayıcı testi (Playwright): gerçek klavye/tıklama ile tüm gece, her ekranda görüntü, sayfa hatası sıfır.
- Senaryo akışı değişince (yeni sahne, oda) iki testi aynı committe güncelle. Test geçmeden "bitti" deme.

## 6. Sürüm dersleri (pahalıya öğrenildi)

- **Her oturum sonunda push et.** 7 commit yalnız geçici bir çalışma alanında kaldı ve kayboldu; okunur kod, yayındaki sıkıştırılmış dosyadan geri açılmak zorunda kalındı.
- **Yayına sıkıştırılmış dosya koyuyorsan kaynak da depoda olmalı.** Sıkıştırıcı yerel adları siler; geri dönüş zahmetli.
- Görselleri ayrı dosyada tut (`assets/gorseller/`), gömülü `images.js`'i betikle üret. Base64'ü elle düzenleme.
- Teslim web sitesi (görseller ayrı webp, içerik özetli dosya adları); tek dosya base64'lü sürüm yalnız çevrimdışı yedek. Base64 görseli ~%33 büyütür ve önbelleğe alınmaz.
- Eski sürümleri silmekten çekinme: git geçmişi ve arşiv dalı onları saklar. Çalışma ağacında yalnız kullanılan şey kalsın.
