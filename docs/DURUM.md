# SİNYAL 09 · Durum

Son güncelleme: 2026-12-08, üretim thread'i (Danışman gözlemleri 1 ve 3 kapatıldı, Danışman doğrulaması bu dosyaya işlendi). Önceki: 2026-12-08, altıncı oturum (bulut: görsel tur dalı `claude/practical-mendel-rzgntf` main'e birleşti; bulutta dört test geçti: mantık 720 kombinasyon + 3 yenileme, tarayıcı tüm gece sayfa hatası 0, görsel regresyon dört odada %0,000, dolgu ve ayak kayması; karakter hattı kare sayısı tutmazsa artık duruyor (`--zorla`); skill'e karakter hattı dersleri eklendi). Önceki: 2026-12-07, beşinci oturum (Code: **görsel iyileştirme turu**: karakter hattı veriden (`sprite_meta.json` gorunum/animFps/ton/ikincil), `npm run karakter`, karakter tezgahı, `view/2d/world/canli.js` karakter canlılığı, oda canlılığı (ekran parıltısı, hüzme tozu, kupa buharı), Usta'nın baş onarımı, alarmda karakter ayrımı; kapı lambası ve terminal imleci artık yanıp sönmüyor. Görseller `docs/karar/gorsel_tur/`. Önceki oturum: Code: **kayıt/devam uygulandı**: `core/kayit.js` günce + sırayla yeniden oynatma, `view/2d/devam.js` sahneyi durumdan kurar; mantık testinde 3 aday × 3 yenileme, tarayıcı testinde 3 yenileme; baskı sahnesinde (S4) yenileme → o sahnenin kanıtları "güven düşük"; testlerde director/rules setTimeout taraması). Önceki: nötr adlar, geliştirici paneli ayrıldı, p95 notu, Access bütün site. Code her oturum sonunda bu dosyayı günceller.

## Şu an
- **Sürüm:** "İlk gece" (`sinyal09-yeni-kurgu-0.3`). Yayın: claude.ai artifact "SİNYAL 09 · İlk gece", sürüm `1796468397-3e52` (= kayıp 30cfac9 commit'i).
- **Akış:** S0 ısınma → S1 kalibrasyon → ARA (yemek odası, Hasan'ın çayı) → S2 jeneratör → S3 sayaç turu → S4 alarm → S5 sabah devir.
- **Odalar:** vardiya, koridor (merdiven ipucu), hücre odası (lab), yemek odası (Figma). Bağlantılar `view/2d/layout.js` → `graph`.
- **Testler:** iki test de geçiyor (2026-12-07 akşam). Mantık: 3 yapay aday + 720 kombinasyon. Tarayıcı: tüm gece, sayfa hatası 0, her sahnenin `frame_stats`'ı ve sekme olayları denetleniyor; site paketiyle de (`python tests/tarayici_tum_gece.py http://localhost:8766/ …`) tüm gece geçti. **Görsel regresyon kararlı:** döngü durdurulup zamana bağlı görüntü durumu sıfırlanıyor, 4 koşu piksel birebir (%0,000), eşik aynı (%0,5).
- **Linux/bulut:** `tools/kurulum_bulut.sh` + `docs/BULUT_CALISMA.md`. Temiz Ubuntu'da (GitHub Actions, `linux_dogrulama.yml`) dört test ve site derlemesi geçti, Playwright Chromium'la da yalnız sistem Chrome'uyla da; Windows referanslarıyla görsel regresyon geçiyor. Gerçek claude.ai/code bulut oturumunda henüz denenmedi (push dahil).
- **Test süreleri (Windows, bu makine, 2026-12-06):** mantık testi <1 sn (setImmediate zinciriyle; önceki hâli üç ölçümde 455–458 sn, "≈25 dk" notu yanlıştı), tarayıcı testi ≈3,5–4 dk (213–247 sn).

## 2026-12-06 kurtarma ve temizlik (ne oldu)
- 5 Aralık oturumunun 7 commit'i GitHub'a hiç gönderilmemişti ve kayboldu. Kod, yayındaki tek dosyadan geri açıldı. Bu dosya sıkıştırılmış (terser) olduğu için:
  - Değişmemiş 10 modül okunur hâliyle depodan alındı (sıkıştırınca yayındakiyle birebir aynı çıktılar).
  - `data/scenario.js` saf veri olduğu için değerlerinden tamamen okunur biçimde yeniden yazıldı (içerik birebir aynı).
  - **Değişmiş 13 kod modülü** (`core/director.js`, `core/rules.js`, `input/input.js`, `view/2d/presenter.js`, `view/2d/layout.js`, `view/2d/art/{rooms,hucre_parts,characters,backs}.js`, `view/2d/world/{depth,life,world,entities}.js`) çalışıyor ama **yerel değişken adları tek harf** ve yorumlar yok. Okunur adlar `b465681` sürümüne bakılarak geri verildi (2026-12-06, modül başına bir commit). Her modülde kanıt: yeni dosyanın terser çıktısı yayındaki sürümünkiyle birebir aynı (davranış değişmedi). `KURTARMA` notları kaldırıldı.
- Biçim notu: elle yeniden yazılan modüller satır başına bir deyim; `director.js`, `rules.js`, `depth.js` yazarın sıkı biçiminde.
- Testler yeni akışa (ARA yemek odasında, odalar ayrı şeritlerde) uyarlandı.
- Görseller `assets/images.js` içinden ayrı dosyalara çıkarıldı (`assets/gorseller/`); `images.js` artık betikle üretiliyor (bayt bayt aynı görseller).
- Silinenler (git geçmişinde duruyor): `sinyal_09_ilk_surum/` (V9.8–V10 referansları), `docs/INTAKE.md`, `docs/archive-manifest.json`, eski `docs/BAGLAM.md` (yalnız vardiya dönemine aitti), `dist/` (derleme çıktısı, artık `cikti/` altında üretilir ve git'e girmez), `tests/vardiya_oynanis.py` (eski tek oda testi).
- Yeniden adlandırılanlar: `tools/varlik/` → `tools/gorsel/`, `popo*.py` → `sirt_kesigi_{1_kenar,2_zarf,3_kalca}.py`, `tests/basliksiz.js` → `tests/mantik_tum_gece.js`, `tests/gece_oynanis.py` → `tests/tarayici_tum_gece.py`.

## Sıradaki (öncelik sırasıyla; Oğuzkan'ın 2026-12-07 kararlarıyla)
0. **Arayüz/diyalog kutusu: öneri onay bekliyor** (maket `docs/karar/gorsel_tur/8_arayuz_maket_once_sonra.webp`, rapor 2026-12-07). Onaydan önce arayüze dokunulmadı. Elimizdeki Gemini/ChatGPT sayfalarıyla devam (yeni üretim yok, 2026-12-07): `npm run karakter -- <ad> y.png p.png --deneme` → tezgah → onaylanırsa `--deneme`siz. Perde ayıklama artık uzaklıkla, kapalı delik dolgusu hatta (`npm run test:dolgu`). **Aday (player) yenilendi** (2026-12-07): `assets/kaynak/aday_yurume_10.png` + `aday_poz_8.png`, walk 10 kare @ 15 kare/sn (döngü 0,67 sn), ayak kayması 0,14 birim/kare (`npm run test:ayak`; eski 0,25). `aday_sirt_8.png` kaynakta, henüz oyuna bağlı değil (sırt görünümü ayrı iş). Aday'ın eski bozuk karelerinin (poz hayaleti, el çevresinde yeşil çerçeve, panele pişmiş çalışma kareleri) yerini temiz `aday_poz_8.png` aldı; kalan küçük kusur: konuşma ve pano pozlarında bacaklar adım açıklığında. **Burak, Selin, Hasan, Elif'in yeni Gemini sayfaları (2026-12-08) `assets/kaynak/gemini_npc/`'da** (10 kareli yürüme + 10 kareli duruş; Hasan'ın çay/makine sayfası henüz hatta bağlı değil). Tezgaha deneme olarak alındı, oyuna girmedi, görünüm kararı Oğuzkan'da. Komut: `npm run karakter -- <ad> y.png d.png --yurume-kare 10 --poz-kare 10 --poz-sec <8 kare> --deneme` (`--poz-sec` yeni; yürüme 10 kare = tüm kareler @15 kare/sn, uyku karesi eski şeritten taşınır). Önceki not: Oğuzkan `assets/kaynak/`'a yükleyince `npm run karakter -- burak … --deneme` ile tezgaha alınır (uzaklık anahtarı limon ceketi koruyor, `npm run test:dolgu`). Yeni görünümlerin seçimi Oğuzkan'da.
1. **Çizim hızlandırmasını yeniden dene** (görsel regresyon artık kararlı): ön katmanı karede bir kez kur ya da dar tuval; GPU'lu pencereli Chromium dahil önce/sonra ms/kare (`npm run perf`, `--pencere`), `python tools/perf_olc.py --esdeger`, görsel regresyon %0. Ayrıntı `docs/ONERI_MOTOR_KURGU.md` §5.
2. **Test zamanlama yardımcısı + kritik olay sırası denetimi** (onaylı, `docs/TEST_ZAMANLAMA.md`). `C:/Projeler/olcum/karsilastir.py` → `tools/` altına alınacak.
3. **Kayıt/devam: uygulandı (2026-12-07).** `docs/TASARIM_KAYIT_DEVAM.md`. Açık kalanlar: sunucu gelince günce/olaylar sunucuya da yazılsın (şimdi yalnız `localStorage`; aday tarayıcı verisini silerse baştan başlayabilir, sunucu oturumu gelene kadar engellenemez); "kayıt kapalı" metni yer tutucu (Oğuzkan onayı). 2026-12-08'de kapatıldı: teknik sorun ekranı artık "Durum kaydedildi; bu konuda İK ile iletişime geçebilirsin" diyor (sunucu yokken "İK'ya bildirildi" doğru değildi); `tab_hidden` sekme geri gelince `tab_visible`'dan hemen önce yazılıyor, yenilemede eşi olmayan `tab_hidden` kalmıyor (tarayıcı testi yenileme olayları 60/69/152 → 60/68/150, fark tam bu kayıtlar).
4. **Kurgu paketi** (onaylı, `docs/ONERI_MOTOR_KURGU.md` §4): sıra 1, 2, motor_test, 3. Kural tablosu hikâye kararını bekliyor.
5. **Cloudflare Functions + D1 + ilk yayın.** İlk yayın yalnız Cloudflare Access korumalı (herkese açık pages.dev adresi bırakılmaz); F9/rules.js çıkarıldı, bu koşul sağlandı. Bekleyen: Oğuzkan'ın `npx wrangler login`'i, `npx wrangler d1 create sinyal09`. Sunucu işine dahil: puanlama (`rules.js` sunucuda), İK raporunda "cihaz yavaştı" uyarısı (`frame_stats`), İK'nın yeni oturum kodu verebilmesi.
6. **Pakette ölçüm amacını ele veren adlar.** Yapılanlar: `trapAt/afterTrap` silindi; `lateConfessionOpen` → `s5DvAcik`, olay türü `silence` → `no_input` (npm test çıktısı birebir); geliştirici paneli (kanıtlar, `Rules`, `evidence`, F9) `view/2d/gelistirici.js`'te, site paketine girmiyor (denetim `Rules` 0, `evidence` 0). Kalanlar (onay bekliyor, değiştirilmedi), etki sırasıyla:
   - `opportunity`, `opportunity_shown`, `opportunityVisible` (merak nesneleri "fırsat"). **Orta.**
   - `informed`, `informTarget`, `genInform`, `corrected` + `late`, `calibLate`. **Orta.**
   - `afterTransfer`, `transferredAt`, `TOUR_TRANSFER`, `burakTransferLine`. **Orta-düşük.**
   - `firstSelectMs`, `procAt`, `a2cleared`, `msSinceAlarm`, `not_needed`, `hint_shown`, `timeskip`. **Düşük.**
   - Not: olay türleri sunucuya giden günlüğün sözlüğü; tamamen gizlemek için nötr kodlar (ör. `e17`) gerekir.
7. **512×288 çizim (karar bekliyor; çizim hızlandırmasına bu karardan önce başlanmaz): önerim UYGULAMAK (512×288'e geçmek).** Karşılaştırma `docs/karar/res512/` (WebP, 0,8 MB; özgünler `cikti/res512/`): görünüm neredeyse aynı, çizilen piksel 9 kat az. Görünüş kararı Oğuzkan'ın; onay gelirse 1. maddeyle birlikte ölçülür.
8. Kapısı olup girilmeyen iki oda (hangi iki oda: Oğuzkan'a sorulacak).
9. Cihazların "bir tık daha canlı" ışığı tüm odaya yayılsın mı: hücre ve koridorda önce/sonra karşılaştırması gösterilecek.
10. Yemek odasını daha etkili kullanmak (rutinler, olaylar, sohbetler; ölçümü etkilemez, yalnız merak notu).
11. Vardiya sol kapısı görseli, vardiyanın sağ kapısından görünen yemek köşesinin yeni odaya benzetilmesi (ücretli olabilir, önce fiyat/onay).
12. Hücre odası saat merkezi ve hücre camı ölçülerinin yeni görselde doğrulanması.
13. Ses (sanat tarifi §9), vardiya eklemeleri (jeneratör paneli, Selin'in ceketi, Elif'in feneri).

## Açık kararlar (Oğuzkan)
- **Kurgu yönü:** psikolog arkadaşın yeni senaryosu (kuzeyde veri merkezi, 25–30 dk, hayatta kalma teması yok) mı, mevcut gece kurgusu mu? Karar verilmedi. Altyapı (mantık/görüntü ayrımı, veri dosyası) kurgudan bağımsız tutuluyor.
- Puanlama ağırlıkları, bant eşikleri: uzman paneli.
- Taslak replikler (`src: 'taslak'`): onay bekliyor.
- KVKK: aydınlatma metni, hukuk teyidi.

## Bilinen tuzaklar
- Perde ayıklamada `kareler.py`'nin varsayılanı hâlâ eski `oran` kuralı (eski çıktılar birebir aynı kalsın diye); `npm run karakter` ise `uzaklik` kullanır. Elle `kareler.py` çalıştırırken `--yontem uzaklik` ver.
- Karakter görünümü (`gorunum`, `animFps`) `assets/sprite_meta.json`'da; değiştirince `npm run gom` (oyun `images.js`'ten okur, unutulursa değişiklik görünmez).
- Canlılık durumu (`S9.Canli` zerreleri, karakterlerde `_cn*`) görsel regresyonda `SABITLE` içinde sıfırlanıyor; yeni zamana bağlı görüntü durumu eklenirse oraya da eklenmeli.
- Bulut makinesinde (GPU yok) kare süresi tabanı 40–55 ms; `canli_olc.py` sonuçları ±5 ms gürültülü, efekt farkı çoğu sahnede gürültü içinde.
- `index.html` modülleri sırayla yükler; yeni modül eklenince oraya da eklenmeli (`backs.js` eksik kalmıştı).
- Tarayıcı testi odalara "ışınlanır" (`World.goRoom`); kapı yürüyüşünü ayrıca test etmiyor.
- Yereldeki eski Codex V11 prototipi `arsiv/codex-v11` dalına arşivlendi (GitHub); main'e karışmadı.
- Site derlemesi (`cikti/site/`) `file://` ile açılmaz (tuval piksel okuması); yerelde `python -m http.server -d cikti/site`. Tek dosya `sinyal09.html` dosyadan açılır.
- Çizim maliyetinin %60–75'i ön katman birleştirmesi (`World.drawFrontLit`): her çağrı 1536×864'lük tuvalleri kopyalıyor. Dar tuvalli sürüm denendi (2× hızlı, CPU yolunda piksel birebir), ama hızlandırılmış tuval yolunda karakter kenar ışığı ara sıra kayboldu; geri alındı. Ayrıntı `docs/ONERI_MOTOR_KURGU.md` §5. Ölçüm `npm run perf`, eşdeğerlik `python tools/perf_olc.py --esdeger`.
- Görsel regresyon testi oyun döngüsünü durdurur ve `V.update`'i elle çağırır; görüntüye zamana bağlı yeni bir durum eklenirse (`_live` gibi) `tests/gorsel_regresyon.py` `SABITLE` içinde sıfırlanmalı, yoksa test yine kararsızlaşır.
- Windows konsolu cp1254: Python testleri `sys.stdout.reconfigure(encoding='utf-8')` ya da `PYTHONIOENCODING=utf-8` ister (✓ işareti çökertiyordu).
- Kayıt/devam: geliştirmede `index.html` yarım oturumdan sürer. Baştan başlamak için `?yeni=1` (yalnız geliştirici dosyası yüklüyken; site paketinde yok). Testler açılışın bitmesini `S9.View.hazir` ile bekler (iki sekme kilidi 250 ms).
- Kayıt/devam sıraya dayanır: mantığa yeni zamanlı bekleme yalnız `Core.wait`/`Timers` ile eklenir (`npm test` taraması düşürür); görüntü günlüğe yalnız `EventLog.recordExternal` ile yazar.
- Tek dosya yedek (`npm run build`) puanlama kurallarını ve F9 panelini (`view/2d/gelistirici.js`) içerir: yalnız İK içi, adaya verilmez. Site paketi (`--site`) ikisini de dışarıda bırakır (`PAKET_DISI`).
- `tools/kurulum_bulut.sh` yalnız Linux içindir; Windows'ta `python3` Microsoft Store yer tutucusuna gider.
- Proje artık `C:\Projeler\Sinyal-09`'da (OneDrive dışı).
- Windows'ta Python `python` komutuyla çağrılır (`python3` olmayabilir).

## Danışman doğrulaması (2026-12-07, commit e5f4497, Linux, sistem Chrome)
- Beş commit raporla eşleşiyor (f3e6cf0, bf9ff4d, 8183ff7, a0d20f6, e5f4497). `npm test` geçti: üç aday + 720 kombinasyon, yenileme satırları raporla aynı (187, 140, 168 olay birebir; S4'te 4, 6, 4 kanıt güven düşük). `npm run site` dokuz sözcükte 0. `director.js` ve `rules.js` içinde doğrudan setTimeout/setInterval yok. `kayit.js` ve `devam.js` yasak sözcük taşımıyor.
- `npm run test:tarayici` geçti (üç yenileme tamam: 60, 69, 152 olay; sayfa hatası 0), `npm run test:gorsel` dört odada %0,000, `npm run test:erisim` ağır ihlal 0.
- Bakılmadı: Code'un gönderdiği ekran görüntüleri (Danışman görmedi), axe testinin kapsamında "İK'ya bildirildi" ve "başka sekmede açık" ekranları yok (yalnız başlık, diyalog, cihaz paneli).
- Açık gözlemler (2026-12-08: 1 ve 3 kapatıldı, yukarıda Sıradaki §3): (1) "İK'ya bildirildi" metni sunucu gelene kadar doğru değil, çünkü hiçbir bildirim gitmiyor; metin sunucu gelince doğru olur ya da şimdilik "kaydedildi" denmeli. (2) Başarısız geri yükleme adayı kilitliyor; sunucu tarafında İK'nın yeni oturum kodu vermesi bu yüzden şart, `geri_yukleme_basarisiz` nedenleri de toplanıp bakılmalı. (3) Eşi olmayan `tab_hidden` gürültüsü sunucudaki "cihaz yavaştı" uyarısını yanıltabilir, ayıklanmalı. (4) p95: Danışman ortamında 83,3 ms (önceki koşu 66,7 ms), ölçüm ortama çok bağlı; gerçek cihaz ölçümü hâlâ yok.
- Yön notu: kurgu, görev ve bilimsel temel baştan tasarlanabilir. Pilotta araç gölge modda (genel puana dahil değil, aday bilmez, İK karar bitene kadar sonucu görmez); pilot sonrası ağırlıkla genel puana katılır. Yılda yaklaşık 20.000 aday, pilot için yaklaşık 5.000 kişi. Gemini belgeleri: `claude/SINYAL09_hikaye_devir_gemini.md`, `claude/SINYAL09_puanlama_ozeti_gemini.md`. Puanlama özetinde bulgu: bugünkü kurallarla iş birliği, baskı altında sakinlik ve alçakgönüllülük "yeterli kanıt"a yapısal olarak ulaşamıyor.
