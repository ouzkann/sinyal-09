# Ölçüm adaleti: zaman (görev 1, kod okuyarak)

Durum: **2026-12-07 uygulandı (yalnız presenter).** Karar: A (ölçüm) + kök çözüm olarak dt kırpma yerine alt adımlama. Sayaçlar sekme gizlenince durmaz. Ayrıntı aşağıdaki "Uygulama" bölümünde.

## Kısa cevap
- **Baskı sayaçları gerçek saatle işliyor.** Tarayıcıda `Timers.manual = false`, `Core.now() = Date.now()`. `Timers.add` gerçek `setTimeout` kuruyor (`core/runtime.js:26`, `timeScale = 1`). Bu sayaçlar: seçim süresi (`timeoutMs` 15 sn), jeneratör kararı (`decisionMin` 10 × `msPerMin` 15 sn), alarm (`cutMs` 180 sn, `murat1FallbackMs` 20 sn, `elifAfterMs` 25 sn, Murat'ın 3. araması).
- **Yürüme ve canlandırma oyun saatiyle işliyor.** Kare süresi `dt` 0,05 sn'ye kırpılıyor (`view/2d/presenter.js:313`). 20 FPS'in altında karakterler gerçekte daha yavaş yürüyor, ama sayaçlar gerçek saatle akmaya devam ediyor.
- **Yani yavaş makinede aday daha çok değil, daha az süre alıyor.** Örnek: 10 FPS'te yürüme yarı hızda. Alarmda konsoldan vanaya yürümek iki kat uzun sürer, 180 sn'lik pencerede daha az iş yapılır. Zorluk cihaza göre artıyor, kolaylaşmıyor.

## Puana etkisi
- Süre değerleri (`msSinceAlarm`, `decisionMs`, "tuzağa X sn harcandı") kurallarda **`kayıt` rolünde, yön `0`**: puanlamaz, İK'ya bilgi olarak gider (`core/rules.js:183-190, 383-417`). Ama İK bu sayıları okurken cihaz yavaşlığını bilmiyor.
- Dolaylı etki var: alarm 180 sn'de kesilince o ana kadar ulaşılamayan adımlar (vana/pompa, prosedüre dönüş) "yapılmadı" olarak görünür. Bunlar `ana` kanıt.
- Bu makinede ölçülen kare süreleri: Chromium GPU'lu 1,8 ms (sorun yok), Chromium GPU'suz 52 ms (≈13 FPS, yürüme %65 hızda), Firefox 95 ms ve WebKit 98–138 ms (≈8–10 FPS, yürüme yarı hızın altında).

## Görülmeyen başka iki açık
1. **Sekme gizlenince** `requestAnimationFrame` durur ama sayaçlar (kısılmış olarak) sürer. `visibilitychange` dinlenmiyor, günlükte iz yok. Aday başka sekmeye geçerse seçim süresi dolabilir ve İK bunun nedenini göremez. `input/input.js:79`'daki `blur` yalnız tuşları bırakıyor.
2. Diyalog ve yürüme bitmeden seçim sayacı başlamadığı için (sayaç `choice_presented` anında kurulur) seçim süresi adil. Sorun yalnız **yürümeyi içeren** pencerelerde (alarm, jeneratör kararı).

## Öneri (onayını bekliyor)
**A. Önce ölç, sonra karar ver (önerim):** davranışı değiştirmeden günlüğe ekle:
- Her `scene_start`/`scene_end` olayına `perf: { p50, p95, yavasKareOrani }` (son sahnedeki kare süresi istatistiği; `dt` kırpmasına takılan karelerin oranı). Sahne başına bir olay, puanlamaya girmez.
- `visibilitychange` → `tab_hidden` / `tab_visible` olayı (ne kadar gizli kaldığı ms).
- Günlük zaten `ts` (ISO gerçek saat) ve `t` (`performance.now`) tutuyor. Ek zaman damgası gerekmiyor.
- Erişilebilirlik ayarları yine yazılmaz. Bu alanlar cihaz bilgisi, kişi bilgisi değil.
- Rapor ekranında "cihaz yavaştı (p95 > 50 ms)" uyarısı: İK süre değerlerini buna göre okur.

**B. Düzeltme (A'nın verisi kötü çıkarsa):** baskı sayaçlarını oyun saatine bağlamak, yani `Timers`'ı kırpılmış `dt` ile ilerletmek. Bu, 15 ve 180 sn'nin yavaş cihazda gerçek zamanda uzaması demek. Adil, ama `core/runtime.js`'e dokunur ve iki testin döküm karşılaştırması gerekir. Alternatif: `dt` sınırını 0,1'e çıkarmak (10 FPS'e kadar yürüme tam hız; çarpışma/yürüme adımı büyür, görsel denetim gerekir).

Sekme gizlenince sayaçları durdurmak ölçümü değiştirir (aday kasıtlı durdurabilir). Önerim durdurmamak, yalnız günlüğe yazmak.

## Uygulama (2026-12-07)
- `view/2d/presenter.js` `V.loop`: kare süresi kırpılmaz, en çok 0,05 sn'lik alt adımlara bölünür (`ADIM`), karede en çok 8 alt adım (`ALT_SINIR`, 400 ms ≈ 2,5 FPS). Daha uzun karede aşan süre yavaşlar ve günlüğe yazılır.
- Günlük olayları (görüntü yazar, `core/` değişmedi; puanlama bu türleri okumaz):
  - `frame_stats` (sahne başına, sahne değişince ve oyun bitince): `sahne, kare, p50, p95, enUzun, yavasOran` (50 ms üstü kare oranı), `sinirKare, kayipMs`. Olayın `sceneId`'si bir kare sonra yazıldığı için yeni sahne olabilir; ölçülen sahne `data.sahne`.
  - `substep_cap` (sahne başına ilk aşımda bir kez): `kareMs, kayipMs`.
  - `tab_hidden` / `tab_visible` (`gizliMs`). Sekme dönüşünün ilk karesi ölçülmez ve yürümeye eklenmez.
- Kanıt (render'a yapay gecikme, oyuncu betikle yürür, px/sn): 

  | kare | önce | sonra |
  | --- | --- | --- |
  | ~16 ms | 53,9 | 54,2 |
  | 60 ms | 27,8 | 54,3 |
  | 120 ms | 16,9 | 54,1 |
  | 250 ms | 9,2 | 54,4 |
  | 600 ms | 4,2 | 33,9 (+ `substep_cap` olayı) |
- Tarayıcı testi her sahnenin `frame_stats`'ını ve sahte sekme gizlemesinin iki olayını denetler.
- Açık: İK raporunda "cihaz yavaştı" uyarısı (rapor sunucu işiyle birlikte).

## Not: p95 = 66,7 ms (Linux, başsız Chrome)
rAF aralıkları ekran yenilemesine (16,7 ms) göre basamaklı, bu doğru. Ama önceki açıklama ("işi 50 ms'yi aşan kareler 66,7'ye çıkıyor") **verilerle çelişiyor, düzeltildi.**

Ölçüm (2026-12-07, Windows, başsız Chromium, yazılım çizimi; oyun başladıktan sonra oyuncu yürürken 315 kare; ham veri `cikti/kare_dagilim.json`). Tarayıcı testinin `frame_stats`'ı bu makinede de Linux'taki gibi: iş p95 38–49 ms, aralık p95 66,7 ms.

| İş süresi (V.loop içi) | kare | | Aralık (rAF) | kare |
| --- | --- | --- | --- | --- |
| 35–40 ms | 140 | | 50,0 ms (3 vsync) | 114 |
| 40–45 ms | 132 | | 66,7 ms (4 vsync) | 200 |
| 45–50 ms | 42 | | 83,3 ms (5 vsync) | 1 |
| 50–55 ms | 1 | | | |

İş p50 40,4 / p95 46,6 / en uzun 50,6 ms; aralık p50 66,6 / p95 66,7 ms. İşe göre sonraki aralık:

| İş | 3 vsync (50 ms) | 4 vsync (66,7 ms) |
| --- | --- | --- |
| 34–40 ms | 67 | 73 |
| 40–45 ms | 43 | 88 |
| 45–50 ms | 3 | 38 (+1 kare 5 vsync) |

Sonuç:
- Kare işi neredeyse hiç 50 ms'yi aşmıyor (315 karede 1), yine de aralıkların %64'ü 66,7 ms. İşi 35–40 ms olan kareler bile yarı yarıya 66,7'ye düşüyor.
- Aralık ≈ iş + 10–30 ms. Bu fark `V.loop` dışında harcanıyor. Güçlü aday: tarayıcının tuvali ekrana basması (1536×864 tuvalin yazılımla birleştirilmesi). Ancak **ölçülmedi, kesin neden bilinmiyor.** Ölçmek için Chrome izleme kaydı (tracing) gerekir.
- Ölçüm adaleti için sonuç değişmiyor: oyun saati alt adımlarla gerçek süreye bağlı (`kayip 0`), aralığın uzaması yürümeyi yavaşlatmıyor, yalnız görüntüyü seyrekleştiriyor. `frame_stats`'ta `isP95` ve `p95` birlikte okunmalı.
