# SİNYAL 09 · Durum

Son güncelleme: 2026-12-06 (Code: okunur adlar tamamlandı). Code her oturum sonunda bu dosyayı günceller.

## Şu an
- **Sürüm:** "İlk gece" (`sinyal09-yeni-kurgu-0.3`). Yayın: claude.ai artifact "SİNYAL 09 · İlk gece", sürüm `1796468397-3e52` (= kayıp 30cfac9 commit'i).
- **Akış:** S0 ısınma → S1 kalibrasyon → ARA (yemek odası, Hasan'ın çayı) → S2 jeneratör → S3 sayaç turu → S4 alarm → S5 sabah devir.
- **Odalar:** vardiya, koridor (merdiven ipucu), hücre odası (lab), yemek odası (Figma). Bağlantılar `view/2d/layout.js` → `graph`.
- **Testler:** iki test de geçiyor (2026-12-06). Mantık: 3 yapay aday + 720 kombinasyon. Tarayıcı: tüm gece, 25 ekran, sayfa hatası 0.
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
1. **Yayın: Cloudflare Pages + Functions + D1** (karar verildi, depo özel). Hazırlık `docs/YAYIN_CLOUDFLARE.md`, `wrangler.toml`, `npm run yayin`. Bekleyen: Oğuzkan'ın hesabı ve `npx wrangler login`.
2. **Kurgu paketi** (onaylı, `docs/ONERI_MOTOR_KURGU.md` §4): sıra 1, 2, motor_test, 3; kural tablosu hikâye kararını bekliyor.
3. **Onay bekleyen öneriler:** zaman adaleti ölçümü (`docs/OLCUM_ADALETI_ZAMAN.md`), puanlamayı sunucuya taşıma (`docs/PUANLAMA_SUNUCUDA.md`; F9 paneli yayında açık!), kayıt/devam tasarımı (`docs/TASARIM_KAYIT_DEVAM.md`), test zamanlama yardımcısı (`docs/TEST_ZAMANLAMA.md`), 512×288 çizim (karşılaştırma `cikti/res512/`, önerim: uygulama).
3. Kapısı olup girilmeyen iki oda (hangi iki oda: Oğuzkan'a sorulacak).
4. Cihazların "bir tık daha canlı" ışığı tüm odaya yayılsın mı: hücre ve koridorda önce/sonra karşılaştırması gösterilecek.
5. Yemek odasını daha etkili kullanmak (rutinler, olaylar, sohbetler; ölçümü etkilemez, yalnız merak notu).
6. Vardiya sol kapısı görseli, vardiyanın sağ kapısından görünen yemek köşesinin yeni odaya benzetilmesi (ücretli olabilir, önce fiyat/onay).
7. Hücre odası saat merkezi ve hücre camı ölçülerinin yeni görselde doğrulanması.
8. Ses (sanat tarifi §9), vardiya eklemeleri (jeneratör paneli, Selin'in ceketi, Elif'in feneri).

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
