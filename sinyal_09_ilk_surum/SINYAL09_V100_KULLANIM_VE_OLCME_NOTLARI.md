# SİNYAL 09 · V10.0 Davranışsal Ölçüm Pilotu

**Tarih:** 22 Kasım 2026  
**Temel sürüm:** V9.9 (K-09 yardım robotu + piksel mürettebat)  
**Önceki güvenli sürümler:** V9.8 ve V9.9 ayrı dosyalarda korunmuştur.  
**Statü:** Çevrimdışı, oynanabilir, teknik testleri yapılmış **aday değerlendirme pilot prototipi**. Gerçek işe alımda otomatik karar aracı değildir.

## Başlatma

1. `SINYAL09_V100_ADAY_OYUNU.html` dosyasını güncel masaüstü veya mobil tarayıcıda açın. Başlangıçta aday kodu girin; alıştırma puanlanmaz.
2. **Masaüstünde** WASD/yön tuşlarıyla ilerleyin, E/boşluk ile etkileşime girin, Shift ile koşun. **Telefonda** solda joystick, sağda Etkileş ve Koş düğmeleri vardır.
3. Dört sektörü bitirin, Ece/Mert/Deniz/Ada ile gerekirse konuşun. Kritik kararlar ortak durum bilgisine dayanır; ek diyalog ipuçlarının erişim kaydı tutulur.
4. Finalde **15 kararlık JSON** indirin. Son tamamlanan kayıt, cihazda kaldığı sürece menüden yeniden indirilebilir.
5. `SINYAL09_V100_IK_DAVRANIS_PANELI.html` dosyasını açıp yeni JSON'u içe aktarın. Yeni İK paneli rubrik **pilot-r2** kullanır.

**Eski sürüm raporları:** V9.8/V9.9'un raporları V10 rubriğiyle karşılaştırılmaz. Eski raporları arşivdeki kendi İK paneliyle inceleyin. Yeni pilotun farklı oyun sürümü ve kanıt şeması vardır.

## Oyun ve hikâye değişiklikleri

- Bölüm sayısı 4 olarak kaldı. Önceden bulunan **12 karar** korunurken **3 yeni kaynak ikilemi** eklendi, toplam **15 karar** oldu.
- **Sektör A, Batarya rezervi:** İki taşınabilir bataryanın acil işaret ve çevresel tarama görevlerine tahsisi. Sonraki anten kalibrasyonundan önce yapılır.
- **Sektör B, Soğutucu rezervi:** Mert'in enerji panosu kaygısı ile Ece'nin personel koridoru kaygısı arasındaki sınırlı tank paylaşımı. Fan dengelemeden önce yapılır.
- **Sektör D, Bant genişliği:** 12 birimlik veri kanalında acil yardım koordinatları, yaşam desteği özeti ve bilimsel arşiv arasında önceliklendirme. Final vericisinden önce yapılır.
- **Tutarlılık:** Finalde seçilen yayın, önceki bant genişliği kuyruğuyla çelişirse açık plan revizyonu istenir. İlk tercih saklanır ve revizyon **otomatik olumsuz puan** değildir; gerekçesi mülakatta ele alınabilir.
- Mevcut K-09 hareket animasyonları, piksel ekip istasyonları, çalışma sırasında hareket/konuşmada durma davranışı, harita, hafif Etkileş ışığı ve isteğe bağlı gizli kayıtlar korunmuştur.

## Davranışsal kanıt kapsamı

Bir karar birden fazla davranış alanına *örtüşen* kanıt sunabilir. Karar sayıları birbirinden bağımsız 34 ölçüm anlamına gelmez.

| Davranış alanı | V9.9 | V10.0 |
|---|---:|---:|
| Güvenlik / risk | 7 | 8 |
| Ekip / iletişim | 6 | 7 |
| Belirsizlikte karar | 5 | 7 |
| Kaynak / öncelik | **2** | **5** |
| Liderlik / koordinasyon | 5 | 7 |

Rubrik puanlaması ayrı İK dosyasındadır. Beş alanın deneysel varsayılan ağırlığı **%20 + %20 + %20 + %20 + %20**; ilk uygun pilot oturumu içe aktarıldığında panelde kilitlenir. Yeni rubrik `pilot-r2`, eski sürüm skorlarıyla **doğrudan kıyaslanmamalıdır**. Kaynak boyutunda beş senaryo bulunması tek başına geçerlik, güvenirlik veya adalet kanıtı değildir.

## Teknik testler: çalıştırılanlar

**Test koşulu:** Debian ortamında kurulu Chromium, Playwright; güvenli test ortamı yerel `file://` ve `localhost` sayfa gezinimini engellediği için HTML içeriği gerçek Chromium oturumlarına yüklenerek test edildi. Tarayıcı depolaması için ayrıca kontrollü `localStorage` taklidi kullanıldı; gerçek farklı cihazlarda depolama davranışı pilotla doğrulanmalıdır.

- Gerçek oyun arayüzü kontrolleri üzerinden **4 bölüm, 15 karar, 3 sektör geçidi, anten hafızası, devre bağlantısı, şifre, basınç ve final** tamamlandı.
- Bütün 15 görevin ulaşılabilir kareleri, harita üzerinde başlangıç konumundan yürünebilir yol bulunarak kontrol edildi.
- Ece konuşurken iş animasyonu durdu, Mert'in çalışması devam etti; görüşme bitince Ece'nin animasyonu yeniden çalıştı.
- Klavyeyle hareket ve K-09 yürüyüş animasyonu; mobil emülasyonda joystick, yakınlık ışığı ve dokunmatik karar kaydı test edildi.
- Altı ekran ölçüsünde temel yerleşim taşmaları kontrol edildi: 1440×900, 1024×768, 844×390, 390×844, 360×740, 320×640.
- Yarım kalmış kararın kayıt üzerinden kurtarılması, tamamlanan kararın korunması ve son raporun tekrar indirilmesi **simüle edilmiş yerel depolama** ile test edildi.
- JSON biçim ve rubrik kontrolü: tam oturum geçti; eski şema, eksik kayıt, tekrar kayıt, yanlış sektör, metin değişikliği, ikinci deneme, alıştırma oturumu, ikincil kanıt biçim eksikliği olmak üzere **8 olumsuz örnek** koşullu puanlamaya uygun görülmedi.
- İK panelinde 15 satır, 5 kaynak kararı, yeni rubrik `pilot-r2` ve yeni kayıt şeması doğrulandı.
- A/B/C tüm cevapların kullanıldığı üç **sentetik** karşılaştırma profiliyle değerlendirme fonksiyonunun sonlu ve sınırlar içinde sonuç verdiği test edildi. Bu profiller gerçek kişileri temsil etmez.
- JavaScript sözdizimi ve çevrimdışı tek HTML yapısı kontrol edildi.

## Ölçme açısından sınırlar ve devam eden işler

1. **Bu tek başına bir karakter testi değildir.** Çıktılar, yalnızca bu olay örgüsündeki seçimlere ve gönüllü gerekçelere dayalı davranışsal hipotezlerdir; kalıcı kişilik teşhisi oluşturmaz. Genel değerlendirmede diğer araçların yanında *bir aşama* olarak kullanılabilir.
2. **Psikometrik geçerlik gösterilmiş değildir.** Senaryo ve puan anahtarının uzman değerlendirmesi, iş analiziyle ilişkilendirme, madde ayırt ediciliği, görevlerin sosyal beğenirlik etkisi, puanlayıcılar arası tutarlılık ve olası gruplar arası farklılıklar pilotta incelenmelidir.
3. **Seçim gerekçeleri opsiyoneldir** ve otomatik puanlanmaz; yazı uzunluğu, oyun süresi, koşma, gizli kayıt sayısı ve ekip sempatisi puanlanmaz.
4. **Offline kayıtlar değiştirilebilir.** Şema/kayıt tutarlılığı kontrolü sahteciliği önlemez. Gerçek adaylarla kullanımdan önce merkezi oturum kaydı, güvenli kimlik eşleşmesi, KVKK koşulları ve erişilebilirlik doğrulaması gerekir.
5. **Gerçek kullanıcı testi yapılmadı.** Özellikle görev açıklamalarının anlaşılırlığı, seçim süreleri, telefon farklılıkları ve destek ihtiyacı ayrı, gönüllü bir pilotla gözlenmelidir.

## Pakettekiler

- `SINYAL09_V100_ADAY_OYUNU.html`: yeni oynanabilir oyun.
- `SINYAL09_V100_IK_DAVRANIS_PANELI.html`: r2 değerlendirme ve kanıt inceleme.
- `SINYAL09_V100_ORNEK_SENTETIK_OTURUM.json`: **yalnızca test verisi**, gerçek aday sonucu değil.
- `SINYAL09_V100_KULLANIM_VE_OLCME_NOTLARI.md`: bu rapor.
- `SINYAL09_V100_TEST_SONUCLARI.txt`: başarılı testlerin kısaltılmış kaydı.
- `ONIZLEMELER/`: tarayıcı testlerinden ekran görüntüleri.
- `ESKI_SURUMLER/`: korunmuş V9.8/V9.9 oyunları ve panel kopyaları.
