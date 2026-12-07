# Yayın: Cloudflare Pages + Functions + D1

Karar (Oğuzkan): GitHub Pages yok. Cloudflare Pages, depo özel kalır. Cloudflare derlemez: site yerelde `cikti/site/`'ye derlenir, `wrangler pages deploy` ile yüklenir.

## Hazır olanlar
- `python tools/build.py --site` → `cikti/site/` (index.html + `oyun.<özet>.js` + özetli webp'ler, ~2,3 MB).
- `wrangler.toml` (proje kökünde): proje adı `sinyal-09`, çıktı klasörü `cikti/site`, D1 bağlantısı yorum satırında (veritabanı kimliği gelince açılır).
- `npm run yayin` = site derle + `npx wrangler pages deploy cikti/site --project-name sinyal-09`.

## Senden istediklerim (sırayla)
1. Cloudflare hesabı (ücretsiz plan yeter: Pages, Functions günde 100 bin istek, D1 5 GB).
2. Bu makinede bir terminalde:
   ```powershell
   npx wrangler login
   ```
   Tarayıcı açılır, Cloudflare'e izin verirsin. Parola ya da anahtar bana gelmez, wrangler kendi saklar.
3. Pages projesini bir kez oluştur (ya da ilk `npm run yayin` sorarsa "evet" de):
   ```powershell
   npx wrangler pages project create sinyal-09 --production-branch main
   ```
4. Sonuç toplama için veritabanı (puanlama sunucuya taşınınca, `docs/PUANLAMA_SUNUCUDA.md`):
   ```powershell
   npx wrangler d1 create sinyal09
   ```
   Çıktıdaki `database_id`'yi bana ilet, `wrangler.toml`'a ben yazarım.
5. **İlk yayında sitenin tamamı kapalı:** Cloudflare Zero Trust → Access'te bir uygulama, yalnız izin verilen e-postalar (İK + sen) siteye girebilsin. Kapsam yalnız `/ik/*` değil, **bütün site**:
   - `sinyal-09.pages.dev` (üretim adresi, yolun tamamı),
   - `*.sinyal-09.pages.dev` (önizleme adresleri; Pages ayarlarındaki "access policy" düğmesi yalnız bunları kapatır, üretim adresini kapatmaz),
   - ileride özel alan adı eklenirse o da.

   Yayından sonra giriş yapmadan açılmadığını tarayıcının gizli penceresinde birlikte deneriz. **Adayların erişimi bu aşamada yok.** Sonraki aşamada ayrı bir kararla açılır (aday bağlantısı/oturum kodu, `/ik/*` kapalı kalır). Panelden 5 dakikalık iş, adım adım yazarım.

## Henüz yapılmayanlar (sırası gelince)
- `functions/api/*.js` (oturum, olaylar, bitir) ve `/ik` raporu: puanlamayı sunucuya taşıma planı onaylanınca.
- KVKK aydınlatma metni ve açık rıza ekranı: metin senden/İK'dan gelmeli.
- Alan adı: Pages `sinyal-09.pages.dev` verir. Özel alan adı istersen söyle.
