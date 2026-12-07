# Bulutta çalışma (iş bilgisayarına kurulum yok)

Amaç: tarayıcıdan, claude.ai/code bulut oturumunda (Linux) bu projede çalışmak. İş bilgisayarına Node, Python ya da Git kurmak gerekmez.

## Oturum nasıl başlar
1. claude.ai/code → depo olarak `ouzkann/sinyal-09`, dal `main`.
2. İlk mesaj olarak şunu yapıştır:
   > CLAUDE.md ve docs/DURUM.md'yi oku. Sonra `bash tools/kurulum_bulut.sh` çalıştır, ardından `npm test`, `npm run test:tarayici`, `npm run test:gorsel`, `npm run test:erisim`, `npm run site` komutlarını sırayla, sürelerini ölçerek koştur ve sonucu yaz.
3. Kurulum yaklaşık 1–2 dakika sürer. Sonunda "tarayıcı açıldı: chromium …" ve "kurulum tamam" görünmeli.

## Kurulum betiği ne yapar (`tools/kurulum_bulut.sh`)
> **`tools/kurulum_bulut.sh` yalnız Linux içindir; Windows'ta `python` kullanılır.** (Windows'ta betik `python3`'ü seçer; o, Microsoft Store yer tutucusudur ve "Python bulunamadı" der. Evde kurulum CLAUDE.md'deki komutlarla yapılır.)

- `npm ci` (terser, prettier, axe-core).
- `pip install playwright pillow numpy scipy` (sistem Python'u korumalıysa `--user --break-system-packages` dener).
- `python -m playwright install chromium` (root/sudo varsa `--with-deps`). İndirme engellenirse ya da sessizce başarısız olursa sistemdeki Chrome kullanılır (`/usr/bin/google-chrome`, `chromium`). Testler tarayıcıyı `tests/tarayici_ac.py` ile açar. Belirli bir tarayıcı için: `SINYAL_CHROME=/yol/chrome`.
- `python` komutu yoksa `~/.local/bin/python → python3` kısayolu açar (`package.json` betikleri Windows uyumu için `python` çağırır). Yeni kabukta gerekirse: `export PATH="$HOME/.local/bin:$PATH"`.

## Doğrulama (temiz Ubuntu, GitHub Actions, 2026-12-07)
İş akışı `.github/workflows/linux_dogrulama.yml`, yalnız elle tetiklenir (`gh workflow run linux_dogrulama.yml` ya da GitHub → Actions → Run workflow). İki iş:

| İş | Tarayıcı | npm test | test:tarayici | test:gorsel | test:erisim | site |
| --- | --- | --- | --- | --- | --- | --- |
| playwright | Playwright Chromium 159 | ✓ 1 sn | ✓ 204 sn | ✓ 2 sn | ✓ 8 sn (ağır ihlal 0) | ✓ 3 sn (denetim 0/0/0) |
| sistem (indirme kapalı) | /usr/bin/google-chrome 158 | ✓ 0 sn | ✓ 207 sn | ✓ 3 sn | ✓ 8 sn | ✓ 3 sn |

Görsel regresyon Windows'ta üretilmiş referanslara karşı Linux'ta da geçiyor (koridor, hücre, yemek %0,000 görüldü; vardiya satırı günlükte kesildi, çıkış kodu 0). Referanslar platforma göre ayrılmadı.

**Henüz denenmedi:** gerçek claude.ai/code bulut oturumu (bu oturumdan başlatılamadı). İlk bulut oturumunda yukarıdaki 2. adımı koştur, sonucu buraya ekle.

## Hangi iş nerede
| İş | Bulut | Ev (Windows) |
| --- | --- | --- |
| Kod, testler, belgeler, site derlemesi | ✓ | ✓ |
| commit + push | ✓ (oturum GitHub'a kendi yetkisiyle yazar; ilk oturumda dene) | ✓ |
| `npx wrangler login`, `npm run yayin` (Cloudflare) | ✗ (tarayıcı girişi ve hesap yetkisi ister) | ✓ yalnız evde |
| Ücretli görsel/ses üretimi (MCP) | ✗ | ✓ |
| Pencereli tarayıcı ölçümü (`perf --pencere`, GPU'lu Chromium) | ✗ (ekran yok, GPU yok) | ✓ |

## Platform farkları (bilinen)
- `.mcp.json` sunucuları Windows için `cmd /c npx …` ile tanımlı; Linux'ta bu iki MCP sunucusu (playwright, pixelbolt) açılmaz. Testler bunlara bağlı değil; bulutta gerekmez. Linux'ta gerekirse komut `npx`, argümanlar `cmd /c` olmadan.
- Satır sonları: `core.autocrlf=true` (Windows). Depoda dosyalar LF; `*.sh` her zaman LF (`.gitattributes`). `view/2d/art/rooms.js` ve `view/2d/world/world.js` depoda CRLF; JS için zararsız, olduğu gibi bırakıldı.
- Windows konsolu cp1254: Python testleri çıktıyı UTF-8'e çeviriyor; Linux'ta etkisiz.
- `python` / `python3`: Windows'ta `python`, Linux'ta betik kısayol açar.
- Sabit `C:\` yolu kodda ve testlerde yok (taranarak doğrulandı).
