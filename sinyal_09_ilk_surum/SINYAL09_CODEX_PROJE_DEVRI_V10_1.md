# SİNYAL 09 | CODEX PROJE DEVRİ VE YENİDEN GELİŞTİRME TALİMATI

## Görev tanımı

Bu klasördeki **SİNYAL 09** projesini devral. Mevcut V10.0 aday oyunu, ayrı İK değerlendirme paneli, kullanım/test belgeleri, örnek sentetik oturum ve V9.8/V9.9 arşivlerini incele. Amacın yalnızca var olan HTML'i güzelleştirmek değil, **oynanışı güçlü, hikâyesi tutarlı, davranışsal kanıt toplama yöntemi denetlenebilir bir aday değerlendirme oyunu** üretmektir.

**Sana mimari özgürlük veriyorum.** Mevcut kodu koruyup modülerleştirebilir veya teknik olarak daha iyi sonuç verecekse oyunu sıfırdan inşa edebilirsin. Phaser, PixiJS, Canvas 2D, TypeScript, Vite, Godot Web, özel bir oyun motoru veya başka uygun teknolojiler arasında performans, erişilebilirlik, bakım, çevrimdışı dağıtım ve mobil kullanım açısından karşılaştırma yap. En iyi yolu seç ve nedenini kısaca belgele. Mevcut kodu mekanik olarak taşımak zorunda değilsin; **oyunun kimliğini, değerlendirme esaslarını ve doğrulanmış davranışlarını kaybetmemelisin.**

**Yalnızca analiz, öneri veya plan üretip durma.** Kaynakları incele, karar ver, çalışan oyunu ve paneli gerçekleştir, test et, gerçek tarayıcıda görsel olarak incele, bulunan hataları gider ve teslim et. Yapamadıklarını açıkça belirt; test çalıştırılmadıysa geçmiş gibi raporlama.

## Kaynaklar ve güvenli çalışma

- `SINYAL09_V100_DAVRANISSAL_DEGERLENDIRME_TAM_PAKET.zip` temel kaynak paketidir. Önce içeriği incele.
- `SINYAL09_V100_ADAY_OYUNU.html` mevcut aday oyunu.
- `SINYAL09_V100_IK_DAVRANIS_PANELI.html` mevcut İK arayüzü.
- `SINYAL09_V100_KULLANIM_VE_OLCME_NOTLARI.md` oynanış, ölçme sınırları ve teknik testlerin özeti.
- `SINYAL09_V100_ORNEK_SENTETIK_OTURUM.json` ve test sonuçları başlangıç doğrulama verileri.
- `ESKI_SURUMLER/` içindeki V9.8 ve V9.9 dosyaları tasarım geçmişi ve geri dönüş kaynaklarıdır.
- Bir yerel Git deposu varsa önce durumunu kontrol et. Kullanıcının commitlenmemiş değişikliklerini ve başka çalışan işlemleri koru. **`git reset --hard`, `git clean -fd`, `push --force` kullanma.** Başka projelere dokunma. Yeni bir dal/klasörde çalış; V9.8, V9.9 ve V10.0 özgün kaynaklarını asla üzerine yazarak değiştirme.
- Mevcut kaynakta gerçekçi olmayan veya sorunlu bir özellik varsa onu körü körüne koruma; davranışı ve değişiklik gerekçesini belgele.

## Ürün kimliği ve temel amaç

**SİNYAL 09 bir stajyer aday değerlendirme sürecinin yalnızca bir aşamasıdır.** Adayı tek başına kabul/ret eden bir araç değildir. Oyun, adayın kararları ve ekip ilişkili tercihleri üzerinden **iş davranışına dair sınırlı, bağlama özgü kanıtlar** toplar. Kalıcı kişilik teşhisi, klinik yorum, otomatik işe alım kararı veya güvenilirliği kanıtlanmamış kesin karakter etiketleri üretmez.

Başlıca amaç, adayı uzun bir anket doldurmaya zorlamadan, anlamlı bir oyun içinde aşağıdaki beş alana ilişkin gözlenebilir karar örnekleri elde etmektir:

1. Güvenlik ve risk yaklaşımı
2. Ekip çalışması ve iletişim
3. Belirsizlik altında karar verme
4. Kaynak yönetimi ve önceliklendirme
5. Liderlik, sorumluluk ve koordinasyon

Bu alanlar **ölçüm hipotezidir**. İş analizi, uzman değerlendirmesi, gerçek kullanıcı pilotu ve psikometrik çalışmalar olmadan bilimsel geçerlik iddia etme. Gerçek adayların seçimi/elenmesi için bu prototipin puanını tek başına kullanma.

## Oyun dünyası ve karakterler

**Hikâye:** Uzak bir araştırma istasyonunda fırtına, enerji kesintileri, haberleşme arızaları ve yaşam destek sorunları yaşanıyor. Küçük mürettebat kurtarma sinyalini iletmeye ve istasyonu emniyete almaya çalışıyor. Oyuncu **K-09 isimli üstten görülen yardımcı rover robotu** kontrol ediyor; robotun işlevi ekip adına alanı dolaşmak, bilgi toplamak, sistemlerle etkileşmek ve kritik tercihleri koordine etmek. Açılışta, neden orada olduğumuzu ve son olarak ne yaşandığını anlatan kısa, atlanabilir sinematik olmalı.

**Dört ana mürettebat üyesinin kimliklerini koru:**

- **Ece:** güvenlik, yaşam desteği, insan sağlığı ve risk bilgisi. Güvenlik/yaşam desteği çalışma istasyonunda bulunur.
- **Mert:** teknik altyapı, enerji, mekanik ve onarım. Enerji/teknik konsolunda çalışır.
- **Deniz:** operasyon, koordinasyon, saha hareketi ve lojistik. Operasyon masasında çalışır.
- **Ada:** analiz, veri, haberleşme ve eldeki kanıtların değerlendirilmesi. Analiz terminalinde çalışır.

Mürettebat görsel olarak **pixel-art / stilize piksel karakterlerden** oluşmalı. Herkes kendi istasyonunda çok basit, döngüsel iş animasyonu yapmalı. Oyuncu biriyle konuştuğunda **yalnızca o kişinin** çalışması durmalı; konuşma bitince devam etmeli. Diğer ekip üyeleri kendi işlerini sürdürmeli. NPC'lerin kişilikleri ve görüş ayrılıkları hikâyeyi etkileyebilir, ancak oyuncunun onlardan aldığı sempati veya itaat puanı bir işe alım ölçütü değildir.

K-09'un üstten okunaklı bir robot silüeti, hareketli ayakları/aktüatörleri, yürürken ritmik animasyonu ve yön değişimi korunmalı. Masaüstünde güçlü deneyim sun; sırf telefon uyumu için PC deneyimini gereksiz basitleştirme.

## Görsel ve etkileşim kuralları

- Görünüşte mevcut **V9.9/V10 top-down yardımcı robot + piksel ekip** yaklaşımını başlangıç referansı kabul et; daha iyi görsel sanat yönetimi geliştirebilirsin.
- **Görev hedefi oku, dönen işaretçi, yerde hedef halkası, nesnelerin üstündeki etiketler ve ekran ortasında beliren “E ile etkileşim” yazısı olmayacak.** Bunları geri getirme.
- Kullanılabilir bir nesneye yaklaşınca yalnızca sağdaki **Etkileş** düğmesinin çevresinde hafif, belirgin olmayan bir ışık/glow görünsün. Kilitli, kullanılamaz veya menzil dışı nesnelerde sahte bir kullanılabilirlik sinyali verme.
- Masaüstü: WASD/yön tuşları, E/boşluk ile etkileşim, isteğe bağlı koşu. Telefon: konforlu joystick ve Etkileş düğmesi. Dokunmatik/klavye davranışlarını test et.
- Karar açıklamalarının anlaşılır, diyalogların okunur ve görev günlüğünün erişilebilir olması önemli; dünyayı arayüzle kaplama. 320 px dar telefon ve yatay telefon öncelikli kritik test senaryolarıdır.
- Atlanabilir/tekrar izlenebilir kısa sinematik, okunabilir diyaloglar, ses/animasyon azaltma ve uygun altyazılar olmalı. Okuma hızı veya kontrol alışkanlığı puanlanmamalı.
- Görsel anlatım canlı hissettirsin: ekranlarla çalışan ekip, arızalara çevresel tepkiler, alarmlar, kapıların durumu, güç dönüşü ve karar sonuçları; fakat aşırı efektle okunabilirlik ve performans kaybolmasın.

## Mevcut oynanış ve senaryo omurgası

V10.0, **dört sektör/bölüm, 15 kritik karar, birden fazla bulmaca ve dallanabilen finaller** içeriyor. Aday oyunu ile İK paneli ayrı dosyalarda tutuluyor. Yaklaşık **20–25 dakika**, bir *pilot medyanı hedefidir*; zorunlu süre sınırı veya puanlanan hız testi değildir.

Mevcut bulmacalar arasında anten hafızası/kalibrasyonu, devre bağlantısı, güvenlik kodu ve basınç sıralaması bulunuyor. Bunları olduğu gibi korumak zorunda değilsin. Yüzeysel, tekrar eden veya kontrol becerisini ölçen görevleri daha güçlü alternatiflerle değiştirebilirsin. Ancak kritik kararlar birbirine bağlı, sonuçları görünür ve hikâye içinde doğal olmalı.

V10.0'da 12 eski kararın yanına üç yeni **kaynak ikilemi** eklendi:

- Sektör A: **İki taşınabilir batarya** arasında acil işaret ile çevresel taramanın önceliklendirilmesi.
- Sektör B: **Sınırlı soğutucu rezervi** için Ece'nin personel koridoru ve Mert'in enerji panosu endişelerinin uzlaştırılması.
- Sektör D: **12 birimlik iletim bant genişliğinin** acil kurtarma koordinatları, yaşam desteği özeti ve bilimsel arşiv arasında dağıtılması.

Bu üç olay, sınırlı kaynağın farklı zamanlarda ve farklı ekip görüşleriyle yönetilmesini gözlemlemek için tasarlandı. Yeni bir karar eklemek veya sahneyi değiştirmek istiyorsan değerlendirme katkısını açıkla. Oyun uzun bir anket gibi hissettirmesin. Gerekiyorsa bölüm, sahne, görev, karakter etkileşimi ve karar sayısını yeniden tasarlayabilirsin; **fırsat eşdeğerliğini ve izlenebilir kanıt toplamayı koru**.

Aday daha önce bir yayın planı yaptıysa finalde bununla çelişen seçime gitmesi mümkündür. Plan revizyonu açıkça onaylanmalı, ilk karar ve revizyon saklanmalı; fikir değiştirmek otomatik olumsuz davranış kabul edilmemeli. Kararın neden değiştiğine ve yeni bilgiye verilen tepkiye bakılmalı.

## Eşit fırsat ve adil ölçüm tasarımı

- Her adayın kritik kararı verebilmek için gerekli **temel bilgiye erişimi eşdeğer** olmalı. Ekipten alınan veya keşifle bulunan ikincil ipuçları değişebilir; *hangi bilginin sunulduğu, ne zaman ve hangi bağlamda görüldüğü* kayıt altına alınmalı.
- Seçenekleri bariz “iyi/doğru” ve “kötü/aptalca” olarak yazma. Makul ama farklı takasları olan alternatifler üret; bağlama dayalı güçlü/zayıf yönlerini davranışa dayalı rubrikle açıklamayı mümkün kıl.
- Adayın robotu ne kadar hızlı sürdüğü, el-göz koordinasyonu, oynama süresi, okuma hızı, gizli kayıt sayısı, görsel kalite ayarı, cihazı, diyalog uzunluğu, ekiple popülerliği veya oyunun tek başına mutlu bitmesi kişilik/iş performansı puanına girmemeli.
- Ücretsiz puanlanmayan alıştırma ve ayrı değerlendirme oturumu olsun. Oturum kesintisinden devam edilebilsin; tekrar denemeler ayrı etiketlensin. Çevrimdışı dosyalarda tek deneme güvencesi verilemeyeceğini açıkça belirt.
- İsteğe bağlı yazılı karar gerekçeleri değerlendiriciye gösterilsin, ancak metin uzunluğu veya anlatım becerisi otomatik puan avantajı sağlamasın.
- Adaya puanlama anahtarını göstermeden, *hangi tür davranışsal durumlarla karşılaşacağını* şeffaf biçimde açıkla.

## Mevcut ölçüm modeli ve değiştirme kuralları

V10.0 raporu `schema: 's09-candidate-evidence-2'`, `version: '10.0-behavior-evidence-pilot'` içeriyor. İK paneli `pilot-r2` rubriğini kullanıyor. **15 karar, beş boyut** ve deneysel başlangıç ağırlıkları **%20/%20/%20/%20/%20**. V10.0 raporundaki kanıt kapsamı: güvenlik/risk 8, ekip/iletişim 7, belirsizlikte karar 7, kaynak/öncelik 5, liderlik/koordinasyon 7. Aynı karar birden fazla boyuta temas edebilir; bu sayıları 34 bağımsız ölçüm gibi raporlama.

**Ölçüm modelini iyileştirmen serbest, fakat gerekçesiz değiştirme.** Hedefler:

1. Her senaryo için açık *olay bağlamı, gözlenen davranış, alternatiflerin makul gerekçeleri, sınırlılık ve olası iş ilişkisi* bulunması.
2. Kaynak yönetiminde artık beş kanıt fırsatı var; bunların birbirinin kopyası olup olmadığını ve gerçekte farklı davranışları gözleyip gözlemediğini inceleme.
3. Birden fazla farklı kararda ortaya çıkan tutarlı/çelişkili örüntüler ile tekil seçimi ayrıştırma.
4. Eksik kanıtı otomatik sıfır veya olumsuz karakter sonucu yapmama. Düşük kanıtlı çıkarımları uyarı ile sunma.
5. Değerlendiricinin neden böyle bir sonuca ulaşıldığını karar izi üzerinden geri görebilmesi.
6. Pilot rubriği, ağırlıklar ve karar/senaryo sürümünün saklanması ve karşılaştırma grubu başladıktan sonra geriye dönük sessiz değiştirilememesi.

Mevcut `pilot-r2` ile yeni bir rubrik aynı sürüm değilse **yeni bir rubrik ID** üret. V9.x/V10.0 eski puanlarını yeni puanlarla doğrudan kıyaslama. Mevcut V10.0 JSON'unu mümkünse *legacy importer* ile yalnız eski sürüm olarak içeri al; eşdeğer değilse “karşılaştırılamaz” uyarısı ver. Ayrı bir değişiklik günlüğü ve şema göç stratejisi oluştur.

## İK paneli

Adayın oyun ekranı ile İK paneli ayrı tutulmalı. İK panelinde yalnız puanlar değil şu unsurlar olmalı:

- Oturum ve rubrik sürümü, oturum türü, tamlık/tekrar/bozulmuş kayıt kontrolleri.
- Beş davranış boyutunun **kanıt sayısı, sınırlılığı, gözlenen karar örnekleri ve karşıt örnekleri**.
- Kararların bağlamı ve adayın görebildiği bilgiler; gerekiyorsa zaman sıralı olay geçmişi.
- Tutarsız görünen kararlar, fakat doğrudan olumsuz etiket yerine olası açıklamalar.
- İK uzmanının yazabileceği değerlendirme notları ve **mülakatta doğrulanabilecek somut sorular**.
- Pilot için deneysel ağırlık/karşılaştırma araçları; ancak otomatik eleme, kesin kişilik hükmü, sahte norm yüzdelikleri veya psikometrik geçerlik iddiası yok.
- Sadece sentetik veriyle gösterim ve test olanağı.

İK dışındaki kullanıcılar ağırlıkları, rubriği veya puanları oyun içinden değiştirememeli. Çevrimdışı demoda gerçek erişim güvenliği sağlanmadığını belgele.

## Teknik mimari için serbestlik ve dağıtım kriterleri

Önce kodu incele; mevcut tek HTML yaklaşımının kazanımlarını ve zayıflıklarını değerlendir. İstersen yeni sürümü modüler bir projede yaz. Tercihen:

- Oyun durumu, hikâye/senaryo verisi, NPC davranışı, dünya etkileşimi, UI, kayıt/şema ve analiz rubriği birbirinden ayrılır.
- Senaryo test edilebilir veri yapısına dönüştürülür (karar ID'leri, önkoşul, bölüm, sunulan bilgi, seçilen seçenek, sonuçlar ve sürüm).
- İK puanlama mantığı aday tarafındaki görünür HTML'e gömülmez; ayrı bir değerlendirme modülü/paneli olur.
- PC'de akıcı ve okunabilir, telefonda dikey/yatay sağlam oynanır. Erişilebilirlik ve düşük performans modu düşünülür.
- **İlk pilot dağıtımında internet olmadan açılabilen aday oyunu ve ayrı İK çıktısı** hazırlanır. Bu ister tek HTML ister tüm bağımlılıkları yerel olan statik bir paket olsun; CDN zorunluluğu olmasın. Nasıl açılacağını açıkça belirt.
- Sonraki üretim sistemi için sunucu/oturum doğrulama mimarisi önerebilirsin, fakat bunu prototipte varmış gibi gösterme.

Olası sıfırdan yazım yolunun teknik avantajları açık olmalı. Görsel motoru değiştirmek davranışsal envanterin sessizce değişmesine yol açmamalı. Eğer yeniden yazım sırasında tamamen farklı, daha iyi bir deneyim tasarlarsan mevcut hikâye ve ekibin işlevlerine *eşdeğer* biçimde bağla; kayıpları ve değişiklikleri tablolaştır.

## Test gereksinimleri: yalnız simülasyon değil gerçek oynanış

Testlerden geçen bir projenin başlıca şartları:

1. **Oynanış E2E:** İlk menü, puansız öğretici, sinematik, dört ana bölüm (yeniden tasarlandıysa eşdeğer akış), bulmacalar, NPC görüşmeleri, 15 karar/eşdeğer yeni senaryo seti, tüm geçitler, final, JSON dışa aktarma ve İK içe aktarma gerçek tarayıcı etkileşimleriyle çalışır.
2. **Dallanan yol testleri:** Sadece tek doğru rotayı değil; farklı seçenekleri, plan revizyonlarını, karşıt NPC görüşlerini, başarısız/gereksiz etkileşimleri ve bulmacaya yeniden girişi test et.
3. **Kayıt:** Kapanıp açmada kaldığı yerden devam, yarım kalan modal/karar, yeniden indirme, tekrar deneme, bozuk yerel depolama ve bozuk JSON davranışları doğrulansın.
4. **Görsel/erişilebilirlik:** 1440×900, 1024×768, 844×390, 390×844, 360×740, 320×640; ayrıca mümkünse gerçek Android/iOS tarayıcıları. Çakışan HUD, taşma, küçük dokunma hedefi, odak kaybı, tab/klavye erişimi ve azaltılmış hareket gözden geçirilsin.
5. **Etkileşim ayrıntısı:** Merkezde yazı/ok/halkaların bulunmadığı; Etkileş düğmesinin yalnız uygun durumda parladığı; NPC çalışırken animasyonun devam ettiği, konuşurken yalnız ilgili NPC'nin durduğu, konuşma sonrasında devam ettiği doğrulansın.
6. **Değerlendirme verisi:** Şema, 15 benzersiz kararın sırası, bölüm/kontekst, tekrar, eksik bilgi, değiştirilmiş kayıt, sentetik A/B/C profilleri, sürüm uyumluluğu, rubrik kilidi, aynı final raporunun yeniden indirildiğinde tutarlılığı test edilsin.
7. **Ölçüm testi:** Senaryo bazında hangi davranışın gözlendiği izlenebilir mi? Bariz istenen cevaplar var mı? Farklı cihazlar/oyun becerileri ve isteğe bağlı ipuçları karşılaştırmayı bozuyor mu? Sorunlar açıkça raporlansın.
8. Otomatik testler, ekran görüntüleri ve gerekirse kısa oyun kaydı tutulabilir. Testin nasıl çalıştırıldığı, geçti/kaldı durumu, bilinen sorunlar gerçek kanıtla raporlansın. Tarayıcı/emülasyon testini gerçek insan/gerçek cihaz testi diye sunma.

## Pilot araştırma taslağı

Pilot aday verisi toplamadan önce uygun açıklama/izin, veri minimizasyonu ve mahremiyet planı hazırla. Gerçek kişilik teşhisi iddiası kurma. Gönüllü küçük bir grupla ilk kullanılabilirlik testi planla: anlaşılmayan görevler, gereksiz dolaşma, seçim seçeneklerinin anlaşılırlığı, istemeden yanlış düğmeye basma, farklı cihazlarda eşdeğer içerik, hikâye akışında kopukluk, oyunun gerçekten bitirilme süresi ve deneyim kalitesi. Daha sonra ilgili iş analizi, uzman rubrik incelemesi, puanlayıcı tutarlılığı, test-tekrar test/madde davranışı ve iş ile ilişkili geçerlik çalışmaları için ayrı tasarım sun. Bunların sonucunu henüz varmış gibi gösterme.

## İş sırası ve özerklik

1. Mevcut ZIP'i aç, oyun/İK paneli/dokümantasyon ve sürüm geçmişini oku; sahneleri ve kayıt şemasını haritala.
2. Uygulamayı çalıştır ve gerçek oynanış denemesi yap. Hata ve fırsatları önemine göre sırala.
3. **Mimari kararı ver:** kontrollü refaktör mü, kısmi yeniden kurulum mu, tam yeniden yazım mı? Seçimi gerekçelendir. Kullanıcının verdiği yeniden yazma yetkisini gerektiğinde kullan.
4. Ölçme modelini analiz et; önce riskleri ve hangi kanıtların korunacağını tanımla.
5. Daha güçlü oyun, anlatı, mürettebat etkileşimi ve İK inceleme deneyimini uygula. Gerektiğinde yeni bölüm, karar veya etkileşim yaz; faydası olmayan özellik şişirmesinden kaçın.
6. Gerçek tarayıcı testlerini, dallanan yol ve veri bütünlüğü testlerini yürüt; sorunları gider.
7. Çalışan çıktıları paketle, ekran görüntülerini ve test raporunu üret.

Yalnızca yapılacaklar listesiyle işi bitirme. Uygulama aşamasına geç, testleri çalıştır, başarısız testler için düzeltme yap. Başlıca tasarım kararlarını kendi takdirinle alabilirsin. Kullanıcı zaten V9.8, V9.9 ve V10.0 geçmişini korumak şartıyla **daha iyi olması hâlinde sıfırdan yazmana ve hikâyeyi değiştirmene izin veriyor**.

## Beklenen teslimatlar

- Açılabilen ve oynanabilen **yeni aday oyunu**.
- Uyumlu, kanıt odaklı **İK inceleme paneli**.
- Kaynak kodu, bağımlılık kurulum talimatı, bir komutla geliştirme/test çalıştırma (uygunsa), çevrimdışı dağıtım çıktısı.
- Otomatik ve manuel testlerin kodu, sonuçları ve ekran görüntüleri.
- Davranış boyutu × senaryo × kanıt × rubrik matrisi; şema ve sürüm dokümantasyonu.
- Mevcut V10.0'a göre **neler korundu, neler değişti, neden** değişiklik özeti; eksikler ve bilinen sınırlılıklar.
- Gerekirse ayrıca gönüllü pilot için kullanılabilirlik ve ölçüm geçerliği protokolü.

## Başarı ölçütü

**Başarı, daha fazla animasyon veya daha yüksek toplam puan değildir.** Başarı; adayın keyifle bitirebildiği, olay örgüsü ve ekip davranışı doğal ilerleyen, kritik kararların makul tercihler arasında yapıldığı, değerlendirme verisinin denetlenebilir toplandığı, teknik olarak güvenilir çalışan ve İK'nın diğer görüşme/teknik değerlendirme aşamalarıyla birlikte kullanabileceği bir pilot üretmektir.

Bu talimatla **şimdi kaynakları inceleyip geliştirmeye başla**. Sıfırdan yazmak gerçekten daha iyi sonuç verecekse cesurca dene; fakat karşılaştırılabilir değerlendirme kanıtlarını, geçmiş sürümleri ve güvenli geri dönüş yolunu koru.
