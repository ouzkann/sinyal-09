# Gemini Sor: bulut thread'lerinden Gemini'ye soru ve denetim

Yerel `gemini` MCP sunucusu (gemini-bridge) bulut thread'lerine bağlanamaz. Onun işe yarayan kısmı
`.github/workflows/gemini_sor.yml` + `tools/gemini_sor.mjs` ile Actions'a taşındı. Bağımlılık yok (yalnız Node yerleşikleri), `package.json` değişmedi. Anahtar: `GEMINI_API_KEY` (repo secret, `gemini_denetim.yml` ile ortak).

Her PR/push'ta otomatik koşan diff denetimi ayrı: `gemini_denetim.yml`. Bu akış **elle**, ihtiyaç olunca tetiklenir.

## Modlar (MCP'deki 7 aracın hepsi + gemini_kod)
| Yerel araç | `mod=` | Not |
| --- | --- | --- |
| `ask_gemini` | `sor` | `prompt`, `model`, `thinking_level`, `google_search`, `urls`, `max_output_tokens`, `rubric` |
| `analyze_documents` | `sor` + `dosyalar` | Repo içi metin/kod/csv/json/html, PDF, görsel; **Office (.docx/.xlsx/.pptx) akış içinde metne çevrilir** (mammoth/xlsx/jszip geçici dizine kurulur, `package.json` değişmez). En çok 10 dosya, 20 MB. `.doc/.ppt` yok |
| `generate_or_edit_image` | `gorsel` | Aşağıda |
| `process_audio` | `ses` | `dosyalar` = tek ses dosyası (mp3/wav/m4a/ogg/flac/aac/webm), `prompt` boşsa transkripsiyon + özet |
| `generate_speech` | `tts` | `prompt` = metin, `ses` = ses adı (Kore), ya da `konusmacilar="Ad1=Ses1,Ad2=Ses2"` (metinde `Ad1: ...` etiketleri). Çıktı WAV, görselle aynı dal mantığıyla |
| `list_gemini_models` | `modeller` | |
| `get_gemini_usage` | `kullanim` | Son 7 günün koşu sayısı, bugünkü sınırlar. Token/USD ölçülmez |
| (yeni) | `gemini_kod` | Aşağıda |

**Yalnız ücretsiz kota.** Karta bağlı ödeme yok. Bir çağrı 429/402 dönerse (kota doldu ya da model ücretli, ör. bazı görsel modellerinde ücretsiz limit 0) akış durur, nedeni özete yazar ve **tekrar denemez**. Ücretsiz çalışan başka bir model için `mod=modeller`, sonra yeni koşu.

Maker-checker sistem talimatı ve `RUBRIC_CODE` / `RUBRIC_PLAN` / `RUBRIC_DOC` şablonları kural dosyasındaki metinle birebir; rubric seçilince sıcaklık 0.1, çıktı `[PASS|FAIL] ...` + `GENEL KARAR`.

Model: boş bırakılırsa `gemini-3.5-flash-lite` (2.5 modelleri yeni kullanıcılara kapalı). Kural dosyasındaki `gemini-2.5-pro/flash` adları burada yerine geçmez; erişilebilir adlar için önce `mod=modeller`. 404 gelirse aynı şekilde listele.

## Thread'den tetikleme
```bash
# soru / denetim (dosyalar repoda, çalışılan dalda olmalı; --ref dal adı)
gh workflow run gemini_sor.yml --ref claude/benim-dalim \
  -f mod=sor -f rubric=RUBRIC_CODE -f thinking_level=medium \
  -f dosyalar="tools/gemini_sor.mjs,docs/GEMINI_SOR.md" \
  -f prompt="Bu değişikliği denetle; kapsam: ..."

# erişilebilir modelleri listele
gh workflow run gemini_sor.yml -f mod=modeller

# koşuyu bul, izle, çıktıyı indir
gh run list --workflow=gemini_sor.yml --limit 1
gh run watch <run_id>
gh run download <run_id> -n gemini-sor-sonuc -D cikti/gemini_sor
cat cikti/gemini_sor/sonuc.md      # sonuc.json: karar, token kullanımı

# bulut oturumunda artifact indirmesi proxy'de kapalı (blob.core.windows.net); sonuç job günlüğünde de var:
gh run view <run_id> --log | grep "Gemini'ye sor" | sed 's/^[^\t]*\t[^\t]*\t//'
```
Sonuç ayrıca koşunun **Summary** sayfasında ve `gemini-sor-sonuc` artifact'ında (14 gün). Bulut oturumlarında proxy `gh` ile Actions yolunu engelleyebilir; o durumda Oğuzkan'dan GitHub arayüzünden *Actions → Gemini Sor → Run workflow* ile tetiklemesi istenir.

Not: `workflow_dispatch` akışı varsayılan dalda (main) bulunmadıkça tetiklenemez (404); bu akış main'de. `--ref` ile başka dal verilirse `dosyalar` o daldan okunur.

## Görsel üretme ve düzenleme (`mod=gorsel`)
```bash
# metinden üret
gh workflow run gemini_sor.yml -f mod=gorsel -f gorsel_adi=hasan_deneme \
  -f prompt="Yandan bakışlı piksel sanat, kırmızı bereli usta, düz mavi arka plan"
# repodaki referanslarla düzenle (en çok 4 görsel: png/jpg/webp)
gh workflow run gemini_sor.yml -f mod=gorsel -f gorsel_adi=hasan_v2 \
  -f dosyalar="assets/gorseller/hasan.webp" -f prompt="Aynı karakter, ayakta, arkadan"
```
- Çıktı repoya yeni bir **dal** olarak yazılır: `gemini-gorsel/<tarih>-<koşu no>` (klasör `gorsel_cikti/`, ana dalla ortak geçmişi yok). Almak için: `git fetch origin gemini-gorsel/<...> && git checkout FETCH_HEAD -- gorsel_cikti` ya da `gh api repos/ouzkann/sinyal-09/contents/gorsel_cikti/<ad>_1.png?ref=<dal>`. Dal adı koşunun Summary'sinde ve job günlüğünde yazar. Proje klasörüne kopyalamak istenirse `/mnt/project-files/gorsel/gemini/` altına.
- Model boşsa `gemini-3.1-flash-image`. Akış önce modeli 0 kotayla doğrular; erişilemiyorsa hata mesajı erişilebilir görsel modellerini sayar (görsel modelleri de yeni kullanıcılara kapalı olabilir; önce `mod=modeller` bakılabilir).
- **Günlük görsel sınırı 15** (o gün yazılan `gemini-gorsel/<bugün>-*` dalı sayısı, `GEMINI_GORSEL_GUNLUK_SINIR` ile değişir). Dolunca çağrı yapılmaz; tekrarlama.
- **Aynı görsel için en çok 2 revizyon.** İstemi tek seferde eksiksiz yaz (stil, kadraj, renk, arka plan, hariç tutulacaklar). 2 revizyondan sonra olmuyorsa Oğuzkan'a sor ya da Magnific'e geç.
- Ücretli üretim kuralı geçerli: Gemini görseli API faturasından düşer; toplu/yinelenen üretimden önce Oğuzkan'a sor.
- Üretilen görsel `assets/kaynak/`'a ya da `assets/gorseller/`'a Oğuzkan onayıyla alınır; `assets/images.js` elle düzenlenmez (`npm run gom`).
- Eski dalları temizlemek Oğuzkan kararıdır.

## Kodu Gemini yazsın (`mod=gemini_kod`)
```bash
gh workflow run gemini_sor.yml --ref main -f mod=gemini_kod -f dal=main \
  -f dosyalar="core/ornek.js,tests/mantik_tum_gece.js" \
  -f prompt="Şu fonksiyonu ekle: ... (kabul ölçütü: ...)"
```
Akış: dosyalar Gemini'ye gider → Gemini **ARA/DEĞİŞTİR blokları** döner (birleşik diff istemek denendi: model satır aralıklarını tutturamayıp `git apply`'ı bozuyordu; bloklar dosyadaki metinle birebir eşleştirilir, ardından akış gerçek birleşik diff'i `git diff` ile üretir ve `kod.diff` olarak kaydeder) → uygulanır → `npm test` (mantık testi, tarayıcısız). Eşleşme olmazsa ya da test kırmızıysa hata Gemini'ye geri verilir; **en çok 2 düzeltme turu** (toplam 3 deneme). Yeşilse değişiklik `claude/gemini-<koşu no>` dalına commit'lenip push edilir ve o dalda `gemini_denetim` ile `linux_dogrulama` otomatik tetiklenir (`GITHUB_TOKEN` push'u kendiliğinden iş tetiklemediği için `gh workflow run` ile). Kırmızı kalırsa dal açılmaz; diff `kod.diff` olarak artifact'ta ve özet günlüktedir.

Claude'un işi: Linux doğrulaması ve denetim sonucunu okumak (`gh run list --branch claude/gemini-...`), yeşilse PR açıp birleştirmek, kırmızıysa en çok 2 tur daha `gemini_kod` ya da elle düzeltme. Görsel/oyun mantığı değişikliklerinde `CLAUDE.md` kuralları (core/rules.js'e dokunma, görsel değişiklikte ekran görüntüsü) aynen geçerli; görevi buna göre yaz. `gemini_kod` tarayıcı testlerini koşmaz; onları Linux doğrulaması koşar.

## Maliyet ve kota kuralları (kural dosyasından)
1. **Bağlam hijyeni:** tüm projeyi değil yalnız ilgili diff, özet, dosya yolu gönder.
2. **Aynı görev için en çok 2 çağrı**, döngü en çok **2 tur**. Maker-checker: tümü PASS → sun; 2. turda FAIL kalırsa dur, uyuşmazlığı özetleyip Oğuzkan'a sor. FAIL'de çıktının tamamını yeniden yazma, yalnız başarısız kısmı yamala (patch-only).
3. **Günlük sınır:** akış, o gün yapılan koşuları sayar (varsayılan **30**, `GEMINI_GUNLUK_SINIR` ile değişir). Aşılınca çağrı yapılmaz ve koşu kırmızı biter: **tekrarlama**, işi Gemini olmadan sürdür ya da Oğuzkan'a bildir. Sayaç yalnız koşu sayısıdır, USD/token bütçesi değil; token kullanımı her sonucun altında yazar.
4. **Hata durumunda aynı parametrelerle tekrar deneme.** 404 → `mod=modeller`; 429/402 → kota, tekrarlama; boyut/format hatası → dosyayı düzelt.
5. Yüksek maliyetli ayarları (`thinking_level=high`, büyük PDF) yalnız kritik riskte kullan; belirsizse `low` ile başla. Birden fazla koşuyu aynı anda başlatma, sırayla yürüt.
6. `google_search` yalnız güncel bilgi/fiyat/sürüm doğrulamasında; `urls` yalnız herkese açık https adresleri.

## Yerel deneme (anahtarsız)
```bash
SOR_KURU=true SOR_PROMPT="selam" SOR_RUBRIC=RUBRIC_CODE SOR_DOSYALAR="package.json" node tools/gemini_sor.mjs
```
İstek gövdesini yazar, API'ye gitmez.
