# Ölçüm adaleti: zaman (görev 1, kod okuyarak)

Durum: **analiz + öneri, uygulanmadı.** Onay gelirse uygulanır.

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
