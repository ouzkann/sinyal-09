# SİNYAL 09 · Durum

Son güncelleme: 2026-12-07 (Code: Hasan ofseti, .crt-foot, F9 kare süresi, Cloudflare hazırlığı, adalet/puanlama/kayıt belgeleri). Code her oturum sonunda bu dosyayı günceller.

## Şu an
- **Sürüm:** "İlk gece" (`sinyal09-yeni-kurgu-0.3`). Yayın: claude.ai artifact "SİNYAL 09 · İlk gece", sürüm `1796468397-3e52` (= kayıp 30cfac9 commit'i).
- **Akış:** S0 ısınma → S1 kalibrasyon → ARA (yemek odası, Hasan'ın çayı) → S2 jeneratör → S3 sayaç turu → S4 alarm → S5 sabah devir.
- **Odalar:** vardiya, koridor (merdiven ipucu), hücre odası (lab), yemek odası (Figma). Bağlantılar `view/2d/layout.js` → `graph`.
- **Testler:** iki test de geçiyor (2026-12-07). Mantık: 3 yapay aday + 720 kombinasyon. Tarayıcı: tüm gece, 25 ekran, sayfa hatası 0. **Görsel regresyon kararsız:** aynı kodla hücre odası %0,7'ye kadar çıkıyor (eşik %0,5); sahte saat her koşuda farklı anda duruyor, kenar ışığı ve sıvı seviyesi zamana bağlı.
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

## Sıradaki (öncelik sırasıyla)
1. **Görsel regresyon testini kararlı yap** (`tests/gorsel_regresyon.py`): ekran görüntüsünden önce zaman ve oda durumunu sabitle (`W.t`, `V.reveal`, hücre `_live/_lt`, Math.random tohumu), sonra tek `V.render()`. Eski kodla 3 koşuda %0 fark çıkmalı. Referanslar gerekirse `--guncelle`.
2. **Çizim hızlandırmasını yeniden dene** (1'den sonra): ön katman dar tuvalle 2× hızlıydı, CPU yolunda piksel birebir; kararsız testte kenar ışığı kaybı görüldüğü için geri alındı. Ayrıntı `docs/ONERI_MOTOR_KURGU.md` §5, ölçüm `npm run perf`, denetim `python tools/perf_olc.py --esdeger`. Alternatif: ön katmanı karede bir kez kurmak.
3. **Yayın: Cloudflare Pages + Functions + D1** (karar verildi, depo özel). Hazırlık `docs/YAYIN_CLOUDFLARE.md`, `wrangler.toml`, `npm run yayin`. Bekleyen: Oğuzkan'ın hesabı, `npx wrangler login`, `npx wrangler d1 create sinyal09` kimliği.
4. **F9 panelini yayında kapat** (adayın canlı kanıt görmesi; küçük iş, onay soruldu) ve `rules.js`'i site paketinden çıkar (`docs/PUANLAMA_SUNUCUDA.md` adım 1–2).
5. **Kurgu paketi** (onaylı, `docs/ONERI_MOTOR_KURGU.md` §4): sıra 1, 2, motor_test, 3. Başlanmadı. Kural tablosu hikâye kararını bekliyor, `rules.js`'e dokunma.
6. **Onay bekleyen öneriler** (Oğuzkan'ın cevabı gerekiyor):
   - zaman adaleti ölçümü (`docs/OLCUM_ADALETI_ZAMAN.md`),
   - kayıt/devam tasarımı (`docs/TASARIM_KAYIT_DEVAM.md`; iki soru: yenilemede sayaç dursun mu, başarısız geri yüklemede ne olsun),
   - test zamanlama yardımcısı (`docs/TEST_ZAMANLAMA.md`),
   - 512×288 çizim (karşılaştırma `cikti/res512/`; önerim: uygulama).
7. Kapısı olup girilmeyen iki oda (hangi iki oda: Oğuzkan'a sorulacak).
8. Cihazların "bir tık daha canlı" ışığı tüm odaya yayılsın mı: hücre ve koridorda önce/sonra karşılaştırması gösterilecek.
9. Yemek odasını daha etkili kullanmak (rutinler, olaylar, sohbetler; ölçümü etkilemez, yalnız merak notu).
10. Vardiya sol kapısı görseli, vardiyanın sağ kapısından görünen yemek köşesinin yeni odaya benzetilmesi (ücretli olabilir, önce fiyat/onay).
11. Hücre odası saat merkezi ve hücre camı ölçülerinin yeni görselde doğrulanması.
12. Ses (sanat tarifi §9), vardiya eklemeleri (jeneratör paneli, Selin'in ceketi, Elif'in feneri).

## Açık kararlar (Oğuzkan)
- **Kurgu yönü:** psikolog arkadaşın yeni senaryosu (kuzeyde veri merkezi, 25–30 dk, hayatta kalma teması yok) mı, mevcut gece kurgusu mu? Karar verilmedi. Altyapı (mantık/görüntü ayrımı, veri dosyası) kurgudan bağımsız tutuluyor.
- Puanlama ağırlıkları, bant eşikleri: uzman paneli.
- Taslak replikler (`src: 'taslak'`): onay bekliyor.
- KVKK: aydınlatma metni, hukuk teyidi.

## Bilinen tuzaklar
- `index.html` modülleri sırayla yükler; yeni modül eklenince oraya da eklenmeli (`backs.js` eksik kalmıştı).
- Tarayıcı testi odalara "ışınlanır" (`World.goRoom`); kapı yürüyüşünü ayrıca test etmiyor.
- Yereldeki eski Codex V11 prototipi `arsiv/codex-v11` dalına arşivlendi (GitHub); main'e karışmadı.
- Site derlemesi (`cikti/site/`) `file://` ile açılmaz (tuval piksel okuması); yerelde `python -m http.server -d cikti/site`. Tek dosya `sinyal09.html` dosyadan açılır.
- Çizim maliyetinin %60–75'i ön katman birleştirmesi (`World.drawFrontLit`): her çağrı 1536×864'lük tuvalleri kopyalıyor. Dar tuvalli sürüm denendi (2× hızlı, CPU yolunda piksel birebir), ama hızlandırılmış tuval yolunda karakter kenar ışığı ara sıra kayboldu; geri alındı. Ayrıntı `docs/ONERI_MOTOR_KURGU.md` §5. Ölçüm `npm run perf`, eşdeğerlik `python tools/perf_olc.py --esdeger`.
- Görsel regresyon testi kendi başına da kararsız: aynı kodla hücre odası bazen %0,7 çıkıyor (eşik %0,5). Düzeltilmeli (bkz. rapor).
- Proje artık `C:\Projeler\Sinyal-09`'da (OneDrive dışı).
- Windows'ta Python `python` komutuyla çağrılır (`python3` olmayabilir).
