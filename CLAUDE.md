# SİNYAL 09 · Claude Code çalışma rehberi

Staj adaylarının davranış örüntülerini ölçen, tarayıcıda açılan, yandan bakışlı piksel sanat değerlendirme oyunu. Sonuç raporu yalnız İK'ya gider; oyun işe alım kararını tek başına vermez, görüşmeyi destekler.

## Kimler, nasıl çalışıyoruz
- **Oğuzkan** proje sahibi, kararları o verir. Türkçe, rahat ve doğal ton; resmiyet yok. Fikirlerinin sorgulanmasını ister. "Yaptım" deyip beklentiyi karşılamayan işe tahammülü yok: bitti demeden önce gösterilebilir kanıt (test çıktısı, ekran görüntüsü) olsun.
- **Danışman (Claude, claude.ai Project sohbeti)** planı ve kararları tutar; Oğuzkan ona Code'un raporlarını iletir. Her görev sonunda Oğuzkan'ın danışmana iletebileceği kısa bir **rapor** yaz: ne yapıldı, kanıt, açık kalanlar, sorular.
- Git'i Oğuzkan bilmiyor: commit ve push'u sen yap, ne yaptığını tek cümleyle söyle.
- Kararı Oğuzkan'a ait konular (kurgu, görünüş, ücretli üretim, silme) için sor; kodla ilgili teknik kararları kendin ver ve gerekçesini rapora yaz.

## Proje kuralları (pazarlıksız)
1. **Mantık görüntüyü bilmez.** `data/` yalnız veri, `core/` mantık/puanlama/günlük, `view/` çizim ve arayüz. Görüntü durumu okur, yazmaz; mantığa yalnız komut gönderir. Görsel iş için `core/` ve `core/rules.js`'e (puanlama) dokunma.
2. **Ölçüm adaleti:** seçenek sırası veride sabit (`order`), herkese aynı. Hikâye dalı ölçüm fırsatını ortadan kaldıramaz. Erişilebilirlik ayarları günlüğe yazılmaz. Yanıp sönme yok. Yürüme/canlandırma gerçek saatle akar (presenter alt adımlama); cihaz yavaşlığı ve sekme gizlenmesi günlüğe yazılır (`frame_stats`, `substep_cap`, `tab_hidden/visible`).
3. **Her oturumun sonunda push.** Bir kez 7 commit yerelde kalıp kayboldu; kod yayındaki sıkıştırılmış dosyadan geri açıldı.
4. **Bitti demeden önce iki test de geçmeli** (aşağıda). Senaryo akışı değişince testleri aynı committe güncelle.
5. **Görsel değişiklikte bak → düzelt → bak:** tarayıcıda aç, ekran görüntüsü al, sahnenin bütününe bak. Karakter boyunu mobilya/kapı boyuyla karşılaştır (Oğuzkan ölçeğe çok dikkat ediyor).
6. **Ücretli üretim** (ElevenLabs/Seedream, Figma görsel üretimi vb.) öncesi fiyatı göster, Oğuzkan'dan açık onay al. Önce `assets/kaynak/`'tan türetmeyi ya da elle çizmeyi dene.
7. `assets/images.js` **elle düzenlenmez**: görsel `assets/gorseller/` içinde, `python tools/gorselleri_gom.py` ile üretilir.

## Komutlar
| İş | Komut |
| --- | --- |
| Oyunu aç | `index.html` dosyasını tarayıcıda aç (sunucu gerekmez). Geliştirici paneli: F9 ya da `?dev=1` |
| Mantık testi (tarayıcısız, 3 yapay aday + 720 kombinasyon) | `npm test` (`node tests/mantik_tum_gece.js`) |
| Tarayıcı testi (Playwright, tüm gece, ekran görüntüleri `cikti/ekran/gece/`) | `npm run test:tarayici` |
| Görsel regresyon (4 oda, tohumlu, referans `tests/referans/`; bilerek değiştirince `--guncelle`) | `npm run test:gorsel` |
| Erişilebilirlik (axe; HTML arayüz, rapor `cikti/erisilebilirlik.json`) | `npm run test:erisim` |
| Görselleri göm | `npm run gom` |
| Karakteri yeni yürüme + poz sayfasından yenile (perde rengine uzaklıkla ayıklar, kapalı delikleri doldurur; `--anahtar #FF00FF`, `--yontem oran` eski kural, `--delik-yok`, oyuna dokunmadan denemek `--deneme`; kare sayısı `--yurume-kare`/`--poz-kare` ile tutmazsa durur, `--zorla` geçer) | `npm run karakter -- <ad> <yurume.png> <poz.png>` |
| Perde ayıklama + delik dolgusu testi (sentetik limon ceketli Burak karesi; dış siluet farkı 0 olmalı) | `npm run test:dolgu` |
| Yürüme ayak kayması (adım uzunluğu → döngüye uyan hız; kare başına ≤1 birim; önce/sonra `--git HEAD`) | `npm run test:ayak -- [ad]` |
| Karakter tezgahı (tüm animasyonlar, ışık açık/kapalı/alarm, 1× ve 3×) | `tools/karakter_tezgahi.html` dosyasını tarayıcıda aç |
| Canlılık efektlerinin maliyeti (açık/kapalı, `--yavas 4` yavaş CPU) | `python tools/canli_olc.py` |
| Web sitesi derlemesi (`cikti/site/`: ayrı webp + tek js; sunucudan açılır). Adaya giden paket: `rules.js` ve `measures`/`trap` yok, F9 kapalı; sonunda sızıntı denetimi ("dürüstlük", "alçakgönüllülük", "tuzak" 0 olmalı, yoksa derleme hata verir) | `npm run site` |
| Tek dosya, çevrimdışı yedek (`cikti/sinyal09.html`, terser gerekir). **Yalnız İK içi, adaya verilmez:** puanlama kuralları ve F9 paneli içinde | `npm run build` |

## Bulutta çalışma
- claude.ai/code bulut oturumu (Linux) desteklenir: önce `bash tools/kurulum_bulut.sh` (npm ci, pip, Chromium; indirilemezse sistem Chrome'u). Ayrıntı `docs/BULUT_CALISMA.md`.
- Testler tarayıcıyı `tests/tarayici_ac.py` ile açar (Windows ve Linux; `SINYAL_CHROME=/yol` ile zorlanabilir). Görsel regresyon referansları tek takım, platforma göre ayrılmaz.
- Temiz Linux doğrulaması: `gh workflow run linux_dogrulama.yml` (elle tetiklenir).
- Bulutta yapılmaz: `wrangler login`/yayın, ücretli üretim, pencereli/GPU'lu ölçüm (yalnız evde).

Gereken: Node 18+, Python 3.11+ (`pip install playwright pillow numpy scipy` + `python -m playwright install chromium`), `npm i` (terser, prettier).

## Klasörler
```
index.html            geliştirme girişi: modülleri sırayla yükler (yeni modül eklersen buraya da ekle)
data/scenario.js      senaryo: sahneler, replikler, seçimler, nesneler, tetikleyiciler (kod yok)
core/                 runtime (State/Cmd/Stage/cond), director (akış), rules (puanlama), eventlog
input/                klavye/fare → komut
view/2d/              presenter, layout (oda bağlantıları graph), ui/ui_screens, art/, world/, engine/
assets/gorseller/     oyunda kullanılan son görseller (webp)   assets/sprite_meta.json  karakter şerit bilgisi
assets/images.js      ÜRETİLİR (gorselleri_gom.py)          assets/kaynak/  ücretli üretim özgünleri (silme, buradan türet)
tools/build.py        derleme (site / tek dosya)    tools/gorsel/  görsel hattı betikleri (kare ayıklama, türetme, sırt onarımı)
tests/                mantik_tum_gece.js, tarayici_tum_gece.py
docs/                 DURUM.md (şu an + sıradaki), GORSEL_TEKNIKLER.md (görsel yöntemler)
.claude/skills/       piksel-oyun-yapimi (bu projede öğrenilen teknikler)
cikti/                derleme ve test çıktıları (git'e girmez)
```

## Adlandırma
- Dosya/klasör adları Türkçe, küçük harf, ASCII, alt çizgi: `tarayici_tum_gece.py`, `sirt_kesigi_3_kalca.py`. Eski İngilizce çekirdek adları (`core/`, `view/`, `director.js`) mimari sözleşmenin parçası, olduğu gibi kalır.
- Kimlikler veride: sahne `S0…S5, ARA`; replik `S2_BRK_1`; seçim `S1_SK` + seçenek `SK1`; nesne `kapi_yemek`; çapa `vardiya.doorL`.

## Önce oku
`docs/DURUM.md` → sonra işe göre `docs/GORSEL_TEKNIKLER.md` ve `.claude/skills/piksel-oyun-yapimi/SKILL.md`.
