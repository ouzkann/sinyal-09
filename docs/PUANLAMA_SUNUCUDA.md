# Puanlama sunucuda (görev 2): sızıntı listesi ve plan

Durum: **adım 1, 2, 3 ve 5'in derleme denetimi 2026-12-07 uygulandı** (`tools/build.py --site`: `rules.js` pakette yok, `measures` ve `trap` ayıklanıyor, F9/`?dev=1` kapalı, sızıntı denetimi derlemeyi durdurur). `rules.js`'in kendisi değişmedi. Adım 4 (sunucu) Cloudflare hesabını bekliyor; İK'nın yeni oturum kodu verebilmesi de sunucu işine dahil (kayıt/devam kararı).

## Tarayıcıya giden pakette puanlamayı açığa çıkaranlar
| # | Ne | Nerede | Aday ne öğrenebilir | Önem |
| --- | --- | --- | --- | --- |
| 1 | **F9 / `?dev=1` geliştirici paneli yayında açık** | `input/input.js:48`, `presenter.js:16, 489-495` | Oyun sırasında canlı kanıt listesi: hangi davranış hangi özelliğe, hangi yönde, ne güçte yazıldı | **Yüksek**: tek tuşla görünüyor |
| 2 | `core/rules.js` tümü (`S9.Rules`) | site paketi `oyun.<özet>.js` | Hangi seçim kimliği (SK1, DV…, MR…) hangi özelliğe +/− yazılıyor; tuzak alarm (A2); "prosedüre dönmek +" gibi beklenen davranışlar | Yüksek: sıkıştırılmış ama okunur metin (kanıt cümleleri Türkçe düz yazı) |
| 3 | `data/scenario.js` → her sahnenin `measures` listesi | `scenario.js:29-49` | Sahnenin hangi özelliği ölçtüğü ("dürüstlük, sorumluluk, alçakgönüllülük"). Kodda kullanılmıyor, yalnız belge | Orta |
| 4 | Günlük indirmesi kanıtı da içerir | `view/2d/log-export.js:7` (`evidence: Rules.evaluate`) | Geliştirici panelinden indirilen JSON'da kanıtlar | Orta (panel kapanınca düşer) |
| 5 | `?log=<adres>` ile günlük herhangi bir adrese gönderilebilir | `log-export.js:15-16` | Sızıntı değil, ama sunucu gelince adres sabit olmalı, adresten okunmamalı | Düşük, sunucu işiyle kapanır |

Sızıntı olmayanlar: seçenek metinleri ve `order` (adayın zaten gördüğü), olay adları (`choice_presented`, `procedure_opened`…), nötr adlandırılmış. Seçenek kimlikleri (SK1…) anlam taşımıyor.

## Plan
1. **Site derlemesinden çıkar** (`tools/build.py --site`): `core/rules.js` pakete girmez. `index.html`'de kural dosyasına bağlı iki yer (`renderDev` kanıt bölümü, `log-export` kanıt alanı) `S9.Rules` yoksa atlanır. Geliştirme girişi (`index.html`) ve tek dosya yedek (`--kucult`, İK'nın kendi makinesi) değişmez.
2. **Geliştirici paneli yayında kapalı**: site derlemesi `S9.DEV_YOK = true` yazar. F9 ve `?dev=1` çalışmaz. Gerekirse sunucudan imzalı bir `?dev=<belirteç>` ile açılır (ikinci adım, şimdilik gerek yok).
3. **`measures` alanı** paketten ayıklanır: derlemede `scenario.js`'ten silinir ya da (kurgu paketi adım 1'de) ayrı `kurgu/ilk_gece/data/olcum.js` dosyasına taşınır. Bu dosya yalnız sunucuya gider.
4. **Sunucu (Cloudflare Pages Functions)**:
   - `POST /api/oturum` → oturum kimliği (D1'e satır).
   - `POST /api/olaylar` → `Sinks.http` toplu gönderim (zaten var: kuyruk + yeniden deneme). D1'e olay satırları.
   - `POST /api/bitir` → sunucu `rules.js`'i çalıştırır (Node'da zaten çalışıyor, mantık testi bunu yapıyor; Workers'da `S9` nesnesi küçük bir sarmalayıcıyla kurulur), kanıtı D1'e yazar.
   - `GET /ik/...` → İK raporu, Cloudflare Access ile korunur. Adaya hiçbir puan dönmez.
5. **Doğrulama:** mantık testi sunucudaki aynı `rules.js`'i kullanır, 720 kombinasyon birebir. Site paketinde `grep -c "dürüstlük\|Tuzak"` = 0 denetimi derlemeye eklenir.

Sıra önerisi: 1+2 hemen yapılabilir (görüntü/derleme işi, davranış aynı). 3 kurgu paketi adım 1 ile birlikte. 4 Cloudflare hesabı açılınca.
