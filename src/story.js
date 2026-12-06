// Scenario content only. No HR scores or interpretation key are shipped to candidates.
export const VERSION = '11.0.0';
export const SCHEMA = 's09-evidence-3';
export const SCENARIO_VERSION = 'last-signal-11.0';
export const RUBRIC_VERSION = 'pilot-r3-qualitative';
export const CREW = [
  {id:'ece', name:'Ece', role:'Güvenlik ve yaşam desteği', color:'#7ed9b4', hair:'#453227'},
  {id:'mert', name:'Mert', role:'Enerji ve onarım', color:'#efb773', hair:'#62412e'},
  {id:'deniz', name:'Deniz', role:'Operasyon ve koordinasyon', color:'#91b9dd', hair:'#242d32'},
  {id:'ada', name:'Ada', role:'Veri ve haberleşme', color:'#e5a8b0', hair:'#482a33'}
];
export const INTRO = [
  {time:'09.17',title:'Fırtına dışarıda kalmadı.',text:'Araştırma istasyonu 09’un antenine bir parça çarptı. Yedek güç devreye girdi; ana kapılar kapandı. Dört kişilik mürettebat içeride.'},
  {time:'09.31',title:'Dört ses. Tek bağlantı.',text:'Ece yaşam desteğini, Mert enerjiyi, Deniz saha operasyonunu, Ada haberleşmeyi ayakta tutuyor. Herkes kendi ekranının bir parçasını görebiliyor.'},
  {time:'09.42',title:'K-09, bizi duyuyor musun?',text:'Sen ekibin yardımcı rover robotusun. Konsollar arasında dolaşabilir, ekipten bilgi alabilir ve ortak kararları uygulayabilirsin. Ama her sistem aynı anda kurtarılamayacak.'},
  {time:'Şimdi',title:'Birlikte bir yol bulalım.',text:'Dört sektörü geç, sistemleri onar ve kurtarma sinyalini ulaştır. Acele etmen gerekmiyor. Gerekli bilgiler her karar ekranında bulunur; hareket ve bulmaca becerisi değerlendirilmez.'}
];
export const SECTORS = [
  {name:'Uyanış',area:'Giriş halkası',description:'Filtreleri dağıt, iki bataryayı planla ve kesik kaydın izini sür.',color:'#7ed9b4',debrief:'Anten artık bizi duyuyor. Kayıttaki sesin zamanını hâlâ bilmiyoruz; enerji katına geçip ikinci kaynağı açalım.'},
  {name:'Kırık devre',area:'Enerji katı',description:'Gücü geri getir. Soğutmayı ve çelişen sensörleri birlikte ele al.',color:'#efb773',debrief:'Ana hat kararlı. Enerji geri gelince güvenlik sistemi de uyandı; personel listesini doğrulamadan kapıları açmıyor.'},
  {name:'Sessiz koridor',area:'Güvenlik halkası',description:'Eski kodu sınayarak arşive ulaş ve geçişleri ekipçe güvenceye al.',color:'#91b9dd',debrief:'Arşiv kapısı açıldı. Kaydın, fırtınadan önceki bir tatbikata ait olduğunu öğrendik. Şimdiki mürettebatın dört üyesi de güvende; kendi çağrımızı gönderebiliriz.'},
  {name:'Son iletim',area:'Haberleşme güvertesi',description:'Yaşam desteğini dengele. Dar kanalda neyi göndereceğine karar ver.',color:'#e5a8b0',debrief:'Kanal açık. Son yayının, yaptığımız planın izini taşıyacak.'}
];
const option = (id,title,text,result) => ({id,title,text,result});
const scene = (id,stage,title,station,base,voices,options,puzzle=null) => ({id,stage,title,station,base,voices,options,puzzle});
export const SCENARIOS = [
  scene('suit',0,'İki filtre, dört kişi','Filtre dolabı',
    'İki yedek filtre var. Ece ve Deniz koridorda, Mert ve Ada kapalı kontrol odasında. Koridor sensörü dalgalı; onarım yapılırken kapının açılması gerekiyor. Her plan ekibe duyurulacak.',
    [['ece','Koridorda daha fazla maruziyet olabilir. Ölçüm düzelene kadar geçişi azaltabiliriz.'],['mert','Onarım ekibini korursak havalandırmayı daha erken açarım. Ama bu sırada koridordakiler bekleyecek.']],
    [option('A','Maruziyeti öncele','Filtreleri koridordaki Ece ve Deniz’e ver; onarımı kapalı kapının arkasından başlat.','Ece ve Deniz koridorda çalışabiliyor. Mert kapıyı açmadan hazırlık yapıyor; onarım daha sonra başlayacak.'),option('B','Onarımı öncele','Filtreleri onarım ekibine aktar; Ece ve Deniz’i kapalı bekleme alanına al.','Mert onarıma başladı. Ece ve Deniz güvenli alana geçti; koridor gözlemi uzaktan sürüyor.'),option('C','Ölçümü öncele','Geçişleri kısa süre durdur; Ece’nin taşınabilir ölçümüyle filtreleri dağıt.','Geçişler durdu. Ece ölçümü tamamlayana kadar hazırlıklar bekliyor; filtreler kullanım için hazır.')]),
  scene('reserve',0,'İki bataryanın işi','Batarya rafı',
    'İki bataryanın her biri bir sistemi 20 dakika besler. Bir batarya erken işaret vericisini, biri çevre taramasını çalıştırır. Henüz kurtarma gemisiyle bağlantı yok. Ana anten her planda onarılabilir.',
    [['deniz','İşaret şimdi çalışırsa bizi arayan ekip daha erken konum alabilir.'],['ada','Çevre taraması antene yaklaşan parçaları gösterecek. İkinci bataryayı yedekte tutmanın da değeri var.']],
    [option('A','İki sistemi aç','Bir bataryayı işarete, birini taramaya ayır; ikisinin de süresini izle.','Erken işaret ve çevre taraması başladı. Taşınabilir yedek kalmadı.'),option('B','Çağrı ve yedek','İşareti aç, ikinci bataryayı arıza ihtimaline sakla; çevreyi sabit kamerayla izle.','Erken işaret çalışıyor, bir batarya yedekte. Sabit kamera bazı bölgeleri göremiyor.'),option('C','Tarama ve yedek','Taramayı aç, ikinci bataryayı sakla; erken çağrıyı ana antene bırak.','Dış yaklaşım daha görünür oldu, bir batarya yedekte. Erken işaret gönderilmedi.')]),
  scene('memory',0,'İki farklı yankı','Anten konsolu',
    'Antenin iki kanalı aynı içeriği farklı zaman damgalarıyla alıyor. Bir kanal daha güçlü. İkinci doğrulama yapılabilir; bu sırada ilk çağrı gecikir. Hiçbir seçenek kesin bağlantı garantisi vermiyor.',
    [['mert','Güçlü kanaldan kısa bir deneme gönderebilirim.'],['ada','İki kanalın saatlerini eşleştirirsem yankıyı ayırabiliriz. Tek kanalı seçmek hâlâ makul bir acil çözüm.']],
    [option('A','Deneyerek doğrula','Güçlü kanaldan deneme gönder; yanıt gelmeden tam yayına geçme.','Kısa deneme gönderildi. Ekip yanıtı izliyor; zayıf kanal beklemede.'),option('B','İki kaynağı eşleştir','Mert ve Ada ikinci çevrimi birlikte kontrol etsin; ilk çağrıyı beklet.','Saat farkı doğrulandı. İlk çağrı gecikti, iki kanalın ilişkisi artık daha açık.'),option('C','Tek kanalı yalıt','Zayıf kanalı kapat; güçlü kanalda hata sayacını izleyerek ilerle.','Tek kanalın hata sayacı açıldı. Yedek kanal kullanılmıyor; bağlantı sadeleşti.')],'antenna'),
  scene('record',0,'“Burada insanlar var.”','Kayıt terminali',
    'Bozuk kayıtta bu sözler duyuluyor. Tarih damgası okunamıyor. Ada sesin eski bir tatbikattan gelmiş olabileceğini söylüyor; Deniz içeride başka biri varsa arama hazırlığını geciktirmek istemiyor.',
    [['ada','Bu ses bir kanıt, ama şu anda yaşayan birinin kanıtı değil.'],['deniz','Bir arama hazırlığı yapabilirim. Sahaya çıkmak başka bir karar olur.']],
    [option('A','Hazırlığı başlat','Doğrulanmamış kaydı ekiple paylaş; Deniz arama planını hazırlarken Ada tarihi araştırsın.','Deniz olası aramayı planlıyor. Ada kaynağı araştırıyor; iki iş ekibin dikkatini bölüyor.'),option('B','Önce kaynağı çöz','Kaydın belirsizliğini paylaş; arama hazırlığından önce Ada’ya tarih doğrulaması için destek ver.','Ekip Ada’ya destek verdi. Arama hazırlığı bekliyor; mevcut işlere odak korunuyor.'),option('C','Kurtarma ağına aktar','Kaydı belirsizlik notuyla dış kanala hazırla; içerideki ekibi onarımda tut.','Kayıt dış destek kuyruğuna alındı. İç ekip onarıma devam ediyor; doğrulama dış yanıtı bekleyecek.')]),
  scene('fuse',1,'Son sağlam sigorta','Bakım kutusu',
    'Tek sağlam sigorta kaldı. Ana dağıtım veya çevresel ölçüm sistemi tam kapasitede çalışabilir. Taşınabilir ölçüm daha seyrek veri verir; yedek güç ise yalnız düşük yükü taşır.',
    [['mert','Ana dağıtımı seçersek onarımlar ilerler. Ölçümleri elle alırız.'],['ece','Ölçüm sistemiyle maruziyeti daha iyi izlerim. Yedek güçte bazı işler beklemek zorunda.']],
    [option('A','Ana dağıtım','Sigortayı ana güce tak; Ece taşınabilir ölçümler için kontrol aralığı belirlesin.','Ana dağıtım açıldı. Ece seyrek ölçümlerin arasındaki belirsizliği ekiple paylaşıyor.'),option('B','Çevresel ölçüm','Sigortayı ölçüm sistemine tak; Mert düşük yükle yapılabilecek işleri sıralasın.','Ölçümler sürekli geliyor. Ağır onarımlar yedek gücü aşacağı için bekliyor.'),option('C','Sırayla kullanım','Önce çevreyi ölç; sistemi kapatıp sigortayı ana güce geçir, devri ekipçe kontrol et.','Başlangıç ölçümü alındı ve sigorta devredildi. Geçiş sırasında iki sistem de kısa süre kapalı kaldı.')]),
  scene('power',1,'Mert’in kısa yolu','Dağıtım masası',
    'Standart hat düşük kapasitede test edildi. Kısa hat daha fazla güç aktarır; tam yükte denenmedi. Mert kısa hattı küçük yükle sınamayı öneriyor. Ece kararlı hattın kesilmesini istemiyor.',
    [['mert','Benim önerim de test gerektiriyor. Küçük bir yükte ne yaptığını görebiliriz.'],['ece','Mevcut hattı korursak yaşam desteği en azından kesilmez; kapasite düşük kalır.']],
    [option('A','Standart hattı koru','Test edilmiş hattı kullan; yüksek yük işlerini sonraya bırak.','Düşük kapasiteli hat kararlı kaldı. Yüksek güç isteyen işler sıraya alındı.'),option('B','Sınırlı deneme yap','Kısa hattı küçük yükte dene; sınır aşılırsa standart hatta dön.','Mert sınırlı yük testini tamamladı. Ekip geri dönüş sınırını izliyor.'),option('C','Bağımsız inceleme iste','Ada bağlantı kayıtlarını, Ece güvenlik sınırını gözden geçirsin; ardından hat seçilsin.','İkinci inceleme tamamlandı. Karar daha fazla kaynağa dayandı; iki kişinin başka işi bekledi.')],'circuit'),
  scene('coolant',1,'Bir tank, iki sıcak bölge','Soğutma tankı',
    'Tek tank var. Mert enerji panosunun, Ece personel koridorunun ısındığını bildiriyor. Eğilimler kesin değil. Birine tam soğutma ya da ikisine yarım akış mümkün. Her planda sıcaklık izlenecek ve sınır aşılırsa çalışma duracak.',
    [['ece','İnsanların olduğu koridoru öncelemek istiyorum. Pano durursa havalandırma da etkilenir, bunu biliyorum.'],['mert','Panoyu korumak havalandırmayı sürdürür. Ama koridoru bekletmenin bedelini Ece daha iyi görüyor.']],
    [option('A','Koridora tam akış','Koridoru soğut; panodaki yükü azalt ve Mert’in kapanma eşiğini uygula.','Koridor serinledi. Pano düşük yükte çalışıyor; bazı cihazlar kapalı.'),option('B','Paylaştırılmış akış','İki bölgeye yarım akış ver; Ece ve Mert ortak kontrol aralığında yeniden değerlendirsin.','İki bölge de kısmen soğuyor. Eşiklere mesafe dar; daha sık kontrol gerekiyor.'),option('C','Panoya tam akış','Panoyu soğut; koridordaki personeli taşı ve Ece’nin geri dönüş ölçümünü bekle.','Pano kararlı kaldı. Personel taşındı; koridordaki iş yarım kaldı.')]),
  scene('vent',1,'Hangi sensöre güvenelim?','Havalandırma paneli',
    'İki sensör 31 ve 44 derece gösteriyor. Ece içeride çalışan Deniz’i geri çağırabilir. Ada bağımsız ölçüm alabilir. İnsansız havalandırma çevrimi de mümkün; gerçek sıcaklığı tek başına doğrulamaz.',
    [['ece','Deniz’i geri çağırmak işi keser, fakat belirsiz maruziyeti sonlandırır.'],['ada','Bağımsız ölçüm alırken Deniz’in bulunduğu serin kabini izleyebiliriz.']],
    [option('A','Geri çek ve ölç','Deniz’i çıkar; sensörleri bağımsız ölçümle karşılaştır.','Deniz dışarı çıktı. İş durdu, sensör farkı bağımsız ölçüme bırakıldı.'),option('B','Yerel sınırla ilerle','Deniz serin kabinde kalsın; Ada ölçsün, kabin sınırı aşılırsa hemen geri çekilsin.','Deniz kabinde kaldı. İş kısmen sürdü; yerel sınır izleniyor.'),option('C','İnsansız çevrim','Deniz’i çıkar; bölgeye girmeden havalandırmayı çalıştır, sonra yeniden ölç.','Bölge boşaltıldı ve fan çevrimi başladı. Sensör kaynağı henüz çözülmedi.')]),
  scene('note',2,'Dün geçerli olan kod','Bakım günlüğü',
    'Günlükte 093 kodu var. Son güncellemenin kodu değiştirmiş olması mümkün. Bir deneme hakkı var; yanlış deneme kapıyı geçici kilitler. Mert bakım hattını, Ada güncelleme kaydını inceleyebilir.',
    [['ada','Güncelleme kaydı eksik ama sürüm numarasını doğrulayabilirim.'],['mert','Bakım hattı daha yavaş; kod denemesini tüketmez.']],
    [option('A','Sınırlı deneme','093’ü bir kez dene; başarısız olursa bakım hattına geçişi ekiple planla.','Kod denemesi kabul edildi. Bakım hattı yedek plan olarak hazır.'),option('B','Güncelliği doğrula','Ada sürüm kaydını kontrol etsin; sonra kodu uygula.','Sürüm kaydı kodun geçerli kaldığını gösterdi. Ada’nın analizi başka işini geciktirdi.'),option('C','Bakım yolunu kullan','Mert bakım hattını açsın; sınırlı kod denemesini yedekte tut.','Bakım hattıyla erişim sağlandı. Kod hakkı korunurken ek teknik iş gerekti.')]),
  scene('pin',2,'Kapı açık, koridor değil','Arşiv kilidi',
    'Arşiv açıldı. Bakım dronları koridoru tarıyor; personel tanıması arızalı. Deniz gözlemci olabilir, Ece daha uzun korunaklı yolu önerebilir. K-09 dronlara personelden önce yaklaşabilir.',
    [['deniz','Geçiş aralıklarını izler, geri çekilme işaretini veririm. Bu sırada içeride yardım edemem.'],['ece','Uzun yol dronların alanından uzak. Ekip birlikte kalır ama arşive ulaşmak gecikir.']],
    [option('A','Gözlemciyle geçiş','Deniz gözlemlesin; ekip küçük gruplarla ortak geri çekilme işaretini kullanarak geçsin.','Deniz gözetimde kaldı. Ekip sırayla geçti; arşiv işi daha az kişiyle başladı.'),option('B','Korunaklı güzergâh','Ekibi daha uzun korunaklı yoldan birlikte geçir.','Ekip birlikte ulaştı. Uzun güzergâh nedeniyle arşiv çalışması daha geç başladı.'),option('C','Önce robot','K-09 hattı incelesin; ekip güvenli bölgede sonucu beklesin.','K-09 koridoru kontrol etti. Mürettebat bekledi; robot diğer konsollara geçemedi.')],'access'),
  scene('beacon',2,'Bir röle, bağlı kapılar','Güvenlik rölesi',
    'Röleyi kapatmak dronları durdurur, otomatik kapıları da etkiler. Dört ekip üyesinin konumu biliniyor. Manuel kapı desteği için Deniz görevlendirilebilir; tek bir kolu yalıtmak ise arızayı tamamen çözmez.',
    [['mert','Tam kapatabilirim. Kapılar için manuel sorumlu gerekir.'],['deniz','Bir kolu yalıtırsak diğer rotaları koruruz; iki farklı geçiş kuralını ekibe anlatmam gerekecek.']],
    [option('A','Planlı tam kesinti','Kapıları kontrol et, Deniz’e manuel geçiş görevini ver ve röleyi kapat.','Dronlar durdu. Otomatik kapılar kapalı; Deniz manuel geçişleri yönetiyor.'),option('B','Bölgesel yalıtım','Arşiv kolunu yalıt; diğer koridorlar için kısıtları ve kontrol saatini duyur.','Arşiv kolu sakin. Diğer koridorlarda dronlar çalışıyor; geçiş kuralları ayrı.'),option('C','Kontrollü geçişi sürdür','Röleyi açık tut; doğrulanmış güzergâh ve gözlemciyle ilerle.','Kapılar çalışıyor. Dron riski sürdüğü için gözlemci görevini bırakamıyor.')]),
  scene('support',3,'Güç kime yeter?','Acil dağıtım',
    'Yedek güç yaşam desteğini ve arşivi aynı anda tam çalıştıramaz. Asgari yaşam desteği her planda korunur. Ece güvenlik payı, Ada istasyonun tek kopya araştırma kayıtları için güç istiyor.',
    [['ece','Güvenlik payını artırırsak ikinci arızaya dayanırız.'],['ada','Arşivin yerel kopyasını alabilirim. Tam destek kesilmez, fakat güvenlik payı daralır.']],
    [option('A','Geniş güvenlik payı','Yaşam desteğine yüksek pay ver; yalnız arşiv indeksini koru.','Yaşam desteğinin payı genişledi. Ayrıntılı arşiv kopyalanmadı.'),option('B','Sınırlı kopyalama','Asgari desteği koruyup arşivi süreli kopyala; Ece’nin eşiğinde kopyalamayı durdur.','Arşiv kopyası alındı. Bu sırada yaşam desteğinin yedek payı azaldı.'),option('C','Dönüşümlü görev','Destek depolarını doldur, sonra arşivi parça parça kopyala; her devirde Ece ve Ada kontrol etsin.','Destek ve arşiv sırayla beslendi. Koordinasyon yükü arttı, aktarım daha geç tamamlandı.')]),
  scene('valves',3,'Basınç geri geliyor','Basınç konsolu',
    'Basınç çalışma aralığına döndü ancak dalgalanabilir. Koridorda ekip bekliyor. Uzaktan sensör, gözlemci veya ek bir insansız çevrimle açılış kontrol edilebilir.',
    [['ece','Bir gözlem aralığı ve geri çekilme sınırı belirleyelim.'],['deniz','Gözlemciyi içeride tutarsam son iletim hazırlığına bir kişi eksik başlayacağız.']],
    [option('A','Gözlemciyle aç','Bir gözlemci ve geri çekilme işareti belirle; ekibi sırayla al.','Koridor sırayla açıldı. Gözlemci basıncı izledi; iletim hazırlığı eksik kişiyle sürdü.'),option('B','Ek çevrimi bekle','Bir insansız çevrim daha çalıştır; sonuç kararlıysa ekibi birlikte al.','İkinci çevrim kararlı. Ekip birlikte geçti; açılış gecikti.'),option('C','Uzaktan izleyerek aç','Sensör alarmı ve eşik belirle; yalnız gerekli kişileri al, diğerlerini hazırlıkta tut.','Gerekli kişiler geçti. Uzaktan alarm izleniyor; ekip iki bölgede kaldı.')],'pressure'),
  scene('bandwidth',3,'On iki birimlik kanal','İletim planlayıcı',
    'Kanal 12 birim taşır. Tam koordinatlar 6, yaşam desteği özeti 5, arşiv 7 birimdir. Dar konum özeti 5, arşiv indeksi 1 birimdir. Her plan kayıp içeriği açıkça belirtir; hepsi kapasiteye sığar.',
    [['deniz','Tam koordinatlar ve sağlık özeti kurtarma ekibinin hazırlığını kolaylaştırır.'],['ada','Arşiv, sonraki ekip için arızanın kaynağını açıklayabilir. Dar konumla gönderirsek sağlık özeti kalır.']],
    [option('A','Kurtarma paketi','Tam koordinatlar 6 + sağlık özeti 5 + arşiv indeksi 1.','12/12 birim ayrıldı. Kurtarma paketi hazır; arşivin ayrıntıları yerelde.'),option('B','Arşiv paketi','Arşiv 7 + dar konum özeti 5. Sağlık özetini sonraki çağrıya bırak.','12/12 birim ayrıldı. Arşiv hazır; sağlık özeti ilk yayında yok.'),option('C','Kısa konum, sağlık, indeks','Dar konum 5 + sağlık özeti 5 + indeks 1; bir birim yedek tut.','11/12 birim ayrıldı. Bir birim yedek kaldı; konum daha az ayrıntılı, arşiv yerelde.')]),
  scene('transmit',3,'Son iletim','Ana verici',
    'Yeni bilgi: kanal tekrar ölçüldü; ilk 6 birim daha güvenilir, kalanında kesinti olasılığı var. Önceki planın hâlâ uygulanabilir. Farklı bir plan seçersen ilk plan korunacak ve revizyonu ayrıca onaylayacaksın.',
    [['deniz','İlk altı birime tam konumu koymayı tercih ederim. Kurtarma bunu hemen kullanabilir.'],['ada','Arşivi küçük paketlerle gönderebilirim. Kesilirse sadece ilk parçalar ulaşır; bunu alıcıya söyleyeceğiz.']],
    [option('A','Kurtarma paketi','Önce tam konum, sonra sağlık özeti ve indeks; kesilme ihtimalini bildir.','İlk konum paketi onaylandı. Sağlık özeti ve indeks yeniden deneme kuyruğunda; ekip kurtarma hazırlığında.'),option('B','Arşiv paketi','Önce dar konum, sonra arşivi parçalar hâlinde gönder; eksik parçaları işaretle.','Dar konum alındı, arşivin bir bölümü aktarıldı. Ada eksik parçaları listeledi; sağlık özeti sonraki çağrıda.'),option('C','Kısa konum, sağlık, indeks','Önce dar konum, sonra sağlık özeti ve indeks; kalan birimi yeniden iletime ayır.','Dar konum alındı. Yedek birimle ilk eksik paket tekrarlandı; arşiv ayrıntıları istasyonda kaldı.')])
];
export const byId = Object.fromEntries(SCENARIOS.map(s=>[s.id,s]));
export const PUZZLES = {
  antenna:{title:'Anten eşleştirme',instruction:'Güçlü kanalın işaretleri: kısa, uzun, kısa. Aynı diziyi sırayla gir. Referans görünür kalır.',buttons:['Kısa','Uzun'],answer:[0,1,0]},
  circuit:{title:'Güvenli devre',instruction:'Enerji kesikken sırayla bağla: toprak, hat, yük. Yanlış sırada devre açılır; yeniden deneyebilirsin.',buttons:['Toprak','Hat','Yük'],answer:[0,1,2]},
  access:{title:'Bakım erişimi',instruction:'Günlükte doğrulanan kod 093. Sırasıyla 0, 9 ve 3 tuşlarına dokun. Kod bu ekranda kalır.',buttons:['0','3','9'],answer:[0,2,1]},
  pressure:{title:'Basınç dengeleme',instruction:'Önce dönüş, sonra dengeleme, son olarak giriş valfini aç. Bu işlem hızını ölçmez.',buttons:['Giriş','Dönüş','Dengeleme'],answer:[1,2,0]}
};
export function information(s){return {base:s.base,voices:s.voices,options:s.options.map(({id,title,text})=>({id,title,text}))};}
export function priorContext(session,scene){
  if(scene.id==='transmit'){
    const previous=session.events.find(e=>e.type==='decision'&&e.data.id==='bandwidth');
    return previous ? `Önceki planın: ${byId.bandwidth.options.find(o=>o.id===previous.data.option)?.title??'Geçersiz plan'}. Yeni kanal ölçümü aşağıda.` : '';
  }
  const decisions=session.events.filter(e=>e.type==='decision');
  const last=decisions.at(-1);
  return last ? byId[last.data.id]?.options.find(o=>o.id===last.data.option)?.result??'Geçersiz önceki karar' : 'K-09 bağlantısı açık. Ekip ilk kararı bekliyor.';
}
