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
Zamanlayıcı yuvarlaması değil, gerçek yavaşlık; ama ekran yenilemesine göre basamaklı. rAF aralıkları 16,7 ms'nin katlarıdır (Windows başsız ölçüm: ilk 20 aralık vsync'in 1 ya da 2 katı). Karenin işi 28 ms ise aralık 33,3 ms, 50 ms'yi aşarsa 66,7 ms (4 vsync) olur. GPU'suz Linux'ta çizim daha yavaş, değer bu yüzden 66,7. Ayırmak için `frame_stats`'a karenin kendi iş süresi eklendi (`isP50`, `isP95`; yuvarlanmaz).
