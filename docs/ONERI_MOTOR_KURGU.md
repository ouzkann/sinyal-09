# Öneri: motor önce, kurgu sonra (C)

Durum: **öneri, uygulanmadı.** Oğuzkan onaylarsa adım adım uygulanır; her adımda iki test ve görsel regresyon.

## 1. Bugünkü gerçek: kurgu tek dosyada değil

`data/scenario.js` yalnız metinleri, seçimleri, nesneleri ve tetikleyicileri tutuyor. Kurgunun geri kalanı kod içinde:

| Yer | Kurguya bağlı olan | Ölçü |
| --- | --- | --- |
| `core/director.js` (1018 satır) | sahne betikleri (`S.s0Intro … S.s5Start`, `S.ara`, `A.elif`, `A.travel`, cihaz akışları: kalibrasyon, jeneratör, sayaç turu, alarm) | kişi/oda/sahne kimliği geçen 189 satır |
| `core/rules.js` | kanıt kuralları seçim kimliklerine bağlı (`SK1…`, `DV…`, `KR…`, `MR…`) | 40 satır |
| `view/2d/layout.js` | odalar, çapalar, nesne konumları, rutinler, başlangıç yerleri | tümü |
| `view/2d/art/rooms.js`, `hucre_parts.js` | her odanın çizimi, kapılar, merdiven | tümü |

Bu yüzden yalnız `scenario.js`'i değiştirilebilir yapmak yeni bir kurgu için yetmez. Yeni senaryo (ör. kuzeydeki veri merkezi) için director'daki betiklerin, kuralların ve yerleşimin de değişmesi gerekir.

## 2. Önerilen yapı: kurgu paketi

Onaylanan biçim (Kural 1: kod `data/` altına girmez; paket içinde de veri / mantık / görüntü ayrı):

```
kurgu/
  secim.js                 ← TEK YER: hangi paket yüklenecek (S9.KURGU = 'ilk_gece'); ?kurgu=ad ile geçici değişir
  ilk_gece/
    data/veri.js           ← bugünkü data/scenario.js (S9DATA), olduğu gibi; yalnız veri
    core/betik.js          ← director'daki sahne betikleri (S.*, A.*): kaydolur, motor çağırır
    core/kurallar.js       ← kanıt kuralı TABLOSU (4. adım: hikâye kararını bekliyor, rules.js'e dokunulmuyor)
    view/yerlesim.js       ← bugünkü view/2d/layout.js
    view/odalar.js         ← bugünkü rooms.js + hucre_parts.js (oda çizimleri)
  motor_test/              ← bkz. §3 (data/ view/; betiksiz)
```

Çekirdekte kalanlar (taşınmaz, ölçüm adaleti burada korunur):
- `core/runtime.js`, `core/eventlog.js`: aynen.
- `core/director.js`: **genel akış motoru** kalır: `run/overlay` kuyruğu, diyalog (`say/sayAll`), seçim (`choose`: sıra veride sabit `order`, herkese aynı), tetikleyiciler, bölgeler, fırsat görünürlüğü, zaman atlaması, günlüğe yazma. Sahneye özgü fonksiyonlar paketten gelir.
- `core/rules.js`: **değerlendirme motoru ve adalet denetimleri** kalır (kanıt biçimi, ana/yan/örüntü rolleri, özet, "her ana özellik için en az bir ana kanıt" kontrolü). Kural tablosu paketten okunur.
  - Not: "rules.js yerinde kalsın" dedin. Dosya yerinde kalıyor; değişen, içindeki 40 satırlık kurguya özgü tablonun pakete taşınması. İstemezsen ilk aşamada tablo da rules.js'te kalır, paketler yalnız veri + betik + yerleşim + oda taşır (kurgu değişince rules.js'e yeni tablo eklenir).
- Ölçüm adaleti kuralları paket yükleyicide **denetlenir**: her seçimde `order` var mı, her ölçüm fırsatına her daldan ulaşılabiliyor mu (mantık testindeki kombinasyon taraması pakete göre çalışır), erişilebilirlik ayarları günlüğe yazılmıyor mu.

`index.html` ve `tools/build.py` paketi `secim.js`'ten okur; site derlemesi yalnız seçili paketi içerir.

## 3. Motor test sahnesi (`?kurgu=motor_test`)

Görsel çalışma için küçük, puanlamasız bir paket: tek oda (mevcut koridor görseli), bir NPC, kapı kanadı, merdiven, iki ışık, ıslak zemin, bir cihaz paneli. Diyalog ve seçim yok, günlük yazılmaz. Geliştirici panelinden (F9): karakter boyu çizgisi (kapı/mobilya ölçeği), derinlik bandı, ışık yarıçapları, `overY` çizgisi açılıp kapanır. Amaç: karakter ölçeği, ışık ve derinlik ayarını hikâyeyi baştan oynamadan denemek. Görsel regresyon testi bu sahneyi de çeker.

## 4. Uygulama sırası (onaylı sıra: 1, 2, motor_test, 3; her adım ayrı commit, davranış aynı)

1. `kurgu/secim.js` + `kurgu/ilk_gece/data/veri.js` (scenario.js taşınır; testler aynı).
2. `layout.js` → `ilk_gece/view/yerlesim.js`, oda çizimleri → `ilk_gece/view/odalar.js` (terser karşılaştırması + görsel regresyon).
3. `motor_test` paketi.
4. director'dan sahne betikleri → `ilk_gece/core/betik.js` (mantık testi döküm karşılaştırması: olaylar ve kanıtlar birebir).
5. **Bekliyor (hikâye kararı):** kural tablosu → `ilk_gece/core/kurallar.js`. O zamana dek `rules.js`'e dokunulmaz.

## 5. Çizim katmanının (view/2d) somut zayıflıkları

Ölçümler bu makinede (Windows, Chromium, Playwright). Ayrıntı raporda.

1. **Sayfa yenilenince oturum kaybolur.** Kayıt/devam yok (`localStorage` kullanılmıyor). Web'den oynatırken aday yanlışlıkla yenilerse baştan başlar ve ilk denemenin günlüğü kaybolur. Yayın öncesi en önemli eksik. Motor sorunu değil, kolay eklenir (olay günlüğünden yeniden oynatma ya da durum anlık görüntüsü).
2. **Sonuç İK'ya nasıl gidecek belirsiz.** `EventLog`'da `Sinks.http` hazır ama bağlı değil, sunucu yok. Şu an günlük yalnız geliştirici panelinden JSON indiriliyor. Web yayını için bir toplama ucu ve KVKK metni gerekiyor.
3. **Kurgu kodun içinde** (§1). Phaser'a geçmek bunu çözmez; paket yapısı çözer.
4. **Çizim maliyeti tarayıcıya göre çok değişiyor; yavaşta oyun zamanı da yavaşlıyor.** Her kare 1536×864 tuval tam yeniden çiziliyor, ışık için tam ekran çarpım/ekleme katmanları var. Ölçüm (vardiya, başlangıç, bir kare çizimi):

   | Tarayıcı (Playwright, bu makine) | Çizim ms/kare | FPS |
   | --- | --- | --- |
   | Chromium, GPU'lu pencere | 1,8 | 30 (ekranın verdiği kadar) |
   | Chromium, GPU'suz (başsız) | 52 | 13 |
   | Firefox (pencere) | 95 | 10 |
   | WebKit (pencere, Windows yapımı) | 98 | 8 |

   **2026-12-06 denemesi (uygulanmadı):** `tools/perf_olc.py --dokum` ile ölçüldü: karenin %60–75'i `World.drawFrontLit` (karakter ve yan duvar katmanı). Işık katmanları zaten oda başına pişmiş (`room.baked`), maliyet onlarda değil. Asıl sebep `drawImage(tuval)` kaynağın tamamını (1536×864) kopyalıyor, katman karede 2–3 kez kuruluyor. Dar tuvalli sürüm (yalnız çizilen şerit, 64 birimlik basamaklar):

   | ms/kare (4 oda ort.) | önce | dar tuval |
   | --- | --- | --- |
   | Chromium başsız | 25,7 | 11,7 |
   | Firefox başsız | 23,9 | 10,3 |
   | WebKit başsız | 73,3 | 33,9 |
   | Firefox pencere | 34,6 | 8,2 |
   | WebKit pencere | 119,3 | 59,5 |

   CPU yolunda 124 kamera konumunda piksel birebir aynıydı. Ama görsel regresyon (hızlandırılmış tuval, okuma yok) vardiyada karakter kenar ışığının kaybolduğunu gösterdi. Ancak iki şerit (duvar + karakter) birlikte dar olunca oluyor, tek başına olmuyor. Neden tam bulunamadı; geri alındı. Sıradaki deneme: tek ön katman tuvali, karede bir kez kurulsun.

   `dt` 0,05 sn'ye kırpıldığı için 20 FPS altında oyun saati de yavaşlıyor: WebKit'te tüm gece testi bu yüzden zaman aşımına düştü (sahne 2 başı, Hasan kapıya yürürken). Not: Playwright'ın Firefox ve WebKit yapımları gerçek Firefox/Safari'yi tam temsil etmez (GPU hızlandırması kapalı olabilir), ama risk gerçek: tuval 2B'nin GPU'suz çalıştığı her makinede oyun ağırlaşır. Çözüm yolları (motor değiştirmeden): ışık katmanlarını oda başına önbelleğe almak, tuvali 512×288'de çizip CSS ile büyütmek (9 kat daha az piksel), `dt` sınırını 0,1'e çıkarmak. Phaser (WebGL) bu maliyeti GPU'ya taşır; geçişi yeniden konuşmanın tek somut gerekçesi bu.
5. **Açılış hızlı.** Işık pişirme JS döngüsüyle yapılıyor ama site sürümünde oyun 0,5–2 sn'de hazır (üç tarayıcıda ölçüldü). Sorun değil.
6. **Dokunmatik:** tuvalde `pointerdown` ile tıklayıp yürüme var, ama klavye ile verilen kısayollar (seçim numaraları, boşluk) için ekran düğmesi yok. Telefon/tablet desteği hedefse ayrı iş.
7. **`file://` ile site açılmaz:** görseller ayrı dosya olunca tuval piksel okuması (`getImageData`) tarayıcı güvenliğine takılır. Site sunucudan açılmalı; tek dosya yedek bu sorunu yaşamaz.
8. **Görsel ölçek/derinlik sabitleri dağınık** (`depth.js`, `layout.js` y değerleri, `rooms.js` içindeki zemin bilgisi). Motor test sahnesi bunu toplu görmeyi sağlar.

**Phaser'a geçiş:** 4. madde dışındakiler çizim motorundan kaynaklanmıyor. Phaser (WebGL) çizim maliyetini GPU'ya taşır, yükleyici ve dokunmatik girdi verir. Ama ışık pişirme, derinlik, sırt sprite'ı ve "mantık görüntüyü bilmez" ayrımı yeniden yazılır (view/2d ≈3.900 satır). Önerim: önce 4. maddedeki ucuz düzeltmeleri dene (tuvali 512×288'de çizmek en büyük kazanç), Firefox'ta yeniden ölç. 20 FPS'in altında kalırsa Phaser'ı konuşalım. Kurgu paketi, kayıt/devam ve sonuç toplama her iki yolda da gerekli.
