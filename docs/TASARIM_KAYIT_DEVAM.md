# Tasarım: kayıt / devam (görev 5)

Durum: **onaylandı (2026-12-07), uygulanıyor.** Kararlar ve uygulama ayrıntısı en altta.

## Hedef
Sayfa yenilenince (ya da sekme kapanıp açılınca) aday birebir aynı yerden devam eder. Yapılmış seçimler yeniden sorulmaz, geri alınamaz. Yenileme günlüğe olay olarak yazılır.

## Neden "durum anlık görüntüsü" yetmiyor
`State.s` kaydedilebilir, ama sahne akışı `core/director.js`'te **çalışan async betikler** (`await D.say`, `await D.choose`, `await Stage.direct`…). Bir betiğin "6. satırda bekliyor" hâli JSON'a yazılamaz. Sahne başından yeniden başlatmak ise yapılmış seçimleri tekrar sorar (yasak).

## Önerilen yol: günce (journal) ile yeniden oynatma
Mantık zaten deterministik çalışabiliyor (mantık testi aynı kodu tarayıcısız, sahte saatle oynatıyor). Kayıt bunun üstüne kurulur:

1. **Günce:** mantığın dışarıdan aldığı her şey sırayla `localStorage`'a eklenir:
   - `Cmd.dispatch` komutları (`advance`, `choose`, `interact`, `zones`, `panel`, `opportunityVisible`; yürüme komutları hariç, onlar görüntünün işi),
   - sayaç tetiklenmeleri (`Timers` kimliğiyle: `choice:S1_SK`, alarm…),
   - `Stage.direct` sözlerinin çözülme sırası (yürüme ne kadar sürdüyse sürsün yalnız **sırası** kaydedilir).
   - Her kayıt küçük (~50 bayt). Gece boyu birkaç bin kayıt, <200 KB.
2. **Geri yükleme:** sayfa açılınca yarım oturum varsa oyun görüntüsüz başlar (`Stage.presenter = null`, `Timers.manual = true`). Günce sırayla beslenir: komut gelir, sayaç günce ne diyorsa o an tetiklenir, `Stage.direct` sırası gelince çözülür. Süreye değil sıraya dayandığı için yavaş/hızlı cihaz farkı yok, birebir aynı noktaya varılır.
3. **Denetim:** yeniden oynatmanın ürettiği olaylar kayıtlı günlükle (`kind`, `eventId`, `data`; `ts`/`t` hariç) karşılaştırılır. Yeniden oynatma sırasında günlüğe yazılmaz, kayıtlı günlük olduğu gibi kullanılır.
4. **Canlıya geçiş:** günce bitince görüntü bağlanır. Karakterler `State.s.actors`'tan, oyuncu konumu görüntünün kendi küçük kaydından (oda, x, şerit) yerleşir. Açık diyalog/seçim/panel `State.s.ui`'dan yeniden çizilir. Kurulu sayaçlar **kalan süreleriyle** yeniden kurulur.
5. **Günlüğe:** `sayfa_yenilendi { boslukMs, kalanSayaclar, guncedekiKayit }`. Puanlamaya girmez, İK raporunda görünür ("2 kez yenilendi, toplam 40 sn ara").

## Kuralların karşılanması
- **Seçim yeniden seçilemez:** seçim güncede. Yeniden oynatmada aynı seçenek otomatik verilir, ekrana gelmez. Açık kalmış seçim kalan süresiyle aynı sırada (`order`) yeniden gösterilir; `choice_presented` ikinci kez yazılmaz.
- **Ölçüm adaleti:** yenileme süresi sayaçlardan düşülmez. Yani sayaçlar yenileme boyunca **durur**. Aksi hâlde yenileme cezalandırır. Ama durması kasıtlı "mola" kapısı açar. Bu yüzden `sayfa_yenilendi` İK'ya görünür.
- **Erişilebilirlik ayarları** ayrı anahtarda kalır (bugünkü gibi), güncede ve günlükte yok.
- **Görüntü mantığı bilmez:** günce `core/`'da (`core/kayit.js`, yeni). Görüntü yalnız kendi konum kaydını tutar.

## Kenar durumlar
- **İki sekme:** `BroadcastChannel` ile kilit. İkinci sekmede "oturum başka sekmede açık" yazar, oyun başlamaz.
- **Uyumsuzluk** (oyun sürümü değişti ya da günce bozuk): oturum kimliği ve sürüm özeti güncede. Uyuşmazsa geri yükleme yapılmaz, `geri_yukleme_basarisiz` yazılır, aday "teknik sorun, İK'ya bildirildi" ekranını görür. Baştan başlatmak ölçümü bozacağı için başlatmaz. Karar senin (aşağıda soru).
- **Oturum bitince** günce silinir (sunucuya gönderildikten sonra).
- **Sunucu gelince** günce sunucuya da yazılır: başka cihazdan devam mümkün olur (ileride).

## Uygulama adımları (onaylarsan)
1. `core/kayit.js`: günce kaydı + yeniden oynatıcı; mantık testine "her N. komutta yenile" persona eklenir. Döküm, yenilemesiz koşuyla birebir aynı olmalı (`sayfa_yenilendi` hariç).
2. Görüntü: konum kaydı, canlıya geçiş, iki sekme kilidi.
3. Tarayıcı testine üç yenileme noktası: seçim açıkken, diyalog ortasında, alarm sırasında.

## Sorular
1. Yenileme sırasında sayaçlar dursun mu (önerim: evet, günlükte görünsün)?
2. Geri yükleme başarısız olursa aday baştan başlayabilsin mi, yoksa "İK'ya bildirildi" ekranında mı kalsın (önerim: ikincisi)?

---

## Uygulama tasarımı (2026-12-07, danışman isteğiyle; onay bekliyor, kod yok)

### Neyin sırası tutulmalı: director'daki zamanlı beklemeler
Director'da düz `setTimeout` yok. Zamana bağlı her şey iki yoldan geçiyor:

| Yol | Nerede | Sayı | Bugün nasıl çalışıyor |
| --- | --- | --- | --- |
| `Core.wait(ms)` | director 497 (`busy`), 597, 626, 634, 700, 778, 849, 977, 1110, 1112, 1297 | **11** | `runtime.js:10`: doğrudan `setTimeout(r, ms × timeScale)`. `Timers.manual`'dan bağımsız, sahte saat bunu görmüyor |
| `Timers.add(id, ms)` | `choice:<qid>`, `genDecision` (+`shift`), `alarmCut`, `murat1Fallback`, `murat3`, `elif`, `murat2` | 7 kimlik | `manual` ise `advance` ile, değilse gerçek `setTimeout` |

Yeniden oynatmada bunların **hiçbiri süreyle çözülmemeli, günce sırasıyla çözülmeli.** Yoksa yürüme süresi gibi cihaza bağlı farklar sırayı değiştirir (mantık testindeki 12 adımlık zincir sorununun aynısı).

### `core/kayit.js` (yeni, mantık katmanı; görüntü bilmez)
Üç çalışma kipi: `kapali` (bugünkü davranış), `kaydet`, `oynat`.

- **`Core.wait` ve `Timers` sarılır.** Kod değişmez, runtime'da tek kanca: `Core.wait` her çağrıda artan bir numara (`w1, w2…`) alır.
  - `kaydet`: bekleme bitince günceye `{k:'w', n}` yazılır.
  - `oynat`: söz bekletilir, günce `{k:'w', n}`'ye gelince çözülür.
  - `Timers` tetiklenmesi `{k:'z', id}` olarak aynı yöntemle kaydedilir. `cancel`/`shift` mantığın kendi kararı olduğu için kaydedilmez, oynatmada kendiliğinden aynı olur.
- **Komutlar:** `Cmd.dispatch` → `{k:'c', cmd}`. Yürüme komutları (`moveTo/moveDir/stop`) hariç. `zones` ve `opportunityVisible` dahil (görüntüden gelseler de mantığın girdisi).
- **Sahne yönergeleri:** `Stage.direct` sözünün çözülmesi `{k:'s', n}`. Oynatmada görüntü bağlı değil, sıra gelince çözülür.
- **Saat:** her kayıt o anki mantık saatini taşır (`t`, oturum başından ms). Oynatmada `Timers.manual = true`, `Timers.t` her kayıttan önce o değere çekilir. Böylece `Core.now()` ile hesaplanan değerler (`latencyMs`, `msSinceAlarm`, `genDeadline`, `cutAt`) birebir aynı çıkar.
- **Kayıtlar arasında:** oynatıcı her kayıttan sonra mikro görevlerin durulmasını bekler (`docs/TEST_ZAMANLAMA.md`'deki "durulana kadar bekle" yardımcısı; sihirli tur sayısı yok).
- **Günlük:** oynatmada `Log.record` yazmaz, kayıtlı günlük olduğu gibi geri yüklenir. Denetim için oynatmanın üreteceği olaylar bellekte toplanır ve kayıtlıyla karşılaştırılır (`ts`/`t` hariç). Uyuşmazsa `geri_yukleme_basarisiz`.
- **Canlıya geçiş:** günce bitince `Timers.manual = false`. Saat kayması `Core.now = Date.now() − fark` ile korunur (yenileme boşluğu sayaçlardan düşülmez, soru 1). Kurulu `Timers` kalan süreleriyle, bekleyen `Core.wait`'ler kalan süreleriyle gerçek `setTimeout`'a devredilir. Bunun için kayıtta beklemenin başlangıç saati de tutulur.
- **Saklama:** `localStorage['sinyal09.gunce.<oturum>']`, her kayıtta ekleme. Sürüm özeti (`oyun.<özet>.js`) ve oturum kimliği başlıkta.

### Mantık testi: "yenileme" yapan aday
- Mevcut adaylardan biri (ör. `ornek_iyi`) **iki kez** koşulur:
  - (a) düz,
  - (b) `kaydet` kipinde; her N. kayıtta (N = 37, 113, 260… sahne başı, seçim açıkken, alarm ortası) günce kopyalanır, modüller `require.cache` temizlenerek **sıfırdan** yüklenir (yenilemenin aynısı), `oynat` ile günceden geri gelinir, aday kaldığı yerden sürer.
- Beklenen: (b)'nin dökümü (olaylar, kanıtlar) (a) ile **birebir** aynı. Tek fark: yenileme başına bir `sayfa_yenilendi` olayı.
- Ek denetim: oynatma sırasında **hiçbir `choice_presented`** üretilmemeli (seçimler yeniden sorulmuyor).
- 720 kombinasyon taraması değişmez. Yenileme taraması ayrı, küçük: 3 yenileme noktası × 3 aday.

### Görüntü (sonraki adım, `view/`)
Oyuncu konumu (oda, x, şerit) ayrı anahtarda. Canlıya geçişte `State.s.actors`'tan yerleşim. Açık diyalog, seçim ya da panel `State.s.ui`'dan yeniden çizilir. Erişilebilirlik ayarları bugünkü gibi ayrı, güncede yok.

### Riskler
- **Yeni bir zamanlı bekleme** `Core.wait`/`Timers` dışından eklenirse (ör. doğrudan `setTimeout`), oynatma sırası bozulur. Önlem: `npm test` director/rules'ta doğrudan `setTimeout`/`setInterval` arar ve varsa düşer.
- **Görüntüden mantığa dolaylı girdi** (ör. presenter'ın `Cmd.dispatch` dışında `State`'e yazması) güncede görünmez. Kural 1 bunu zaten yasaklıyor; test (b) yakalar.
- `localStorage` dolu ya da kapalıysa (gizli pencere): kayıt yapılamaz. Oyun başlarken "yenileme korumasız" uyarısı ve günlüğe `kayit_yok`.

### Onay gereken
Bu tasarım + yukarıdaki iki soru (sayaç durması, başarısız geri yükleme). Onaylanınca sıra: `core/kayit.js` + mantık testi (b), sonra görüntü, sonra tarayıcı testi.

---

## Kararlar (2026-12-07, onaylandı)
1. **Sayaçlar yenileme sırasında durur.** Ek kural: **baskı sahnesinde** (S4, alarm) yenileme yapan adayın o sahnedeki kanıtları **"güven düşük"** işaretlenir. Puan düşmez, ağırlık değişmez, ceza yok; yalnız güven bayrağı. Rapora "yenileme: baskı sahnesinde" yazılır. Uygulama: `core/rules.js` `evaluate` sonunda `sayfa_yenilendi` olayı S4'teyse o sahnenin kanıtlarına `guven: 'düşük'`; `summarize` bu özelliklere bayrak ekler. Kural içeriğine başka dokunulmadı (kurgu yeniden tasarlanabilir).
2. **Geri yükleme başarısızsa "İK'ya bildirildi" ekranı**, aday baştan başlayamaz.
   - **Sınır:** kayıt tarayıcının `localStorage`'ında. Aday tarayıcı verisini silerse, gizli pencere ya da başka tarayıcı/cihaz kullanırsa kayıt görünmez ve oyun baştan başlar. **Sunucu oturumu gelene kadar bu engellenemez.** Sunucu gelince oturum kodu sunucuda "başladı" işaretlenir, ikinci başlangıç reddedilir ya da İK'ya görünür.
   - Oturum bitince kayıt silinmez, "bitti" işaretlenir: yenileme bitiş ekranını gösterir, oyunu yeniden başlatmaz.
3. **Sıra:** `core/kayit.js` + mantık testindeki yenileme adayı → görüntü → tarayıcı testi (üç yenileme noktası). Her aşamada `npm test` ve push.
4. **`npm test`, `core/director.js` ve `core/rules.js` içinde doğrudan `setTimeout`/`setInterval` arar, varsa düşer.**

## Uygulama kararları (teknik, Code)
- **Kanca:** `core/runtime.js`'e tek nokta `Core.kanca`. Boşsa davranış bugünküyle aynı. `Core.wait`, `Timers` tetiklenmesi, `Stage.direct`, `Cmd.dispatch` kancaya sorar. Kayıt kapalıyken (`kapali`) kanca yok.
- **Saat:** kayıt sırasında `Core.now()` bir makro görev boyunca donar (kaydın damgası). Böylece aynı girdiden doğan hesaplar (`latencyMs` vb.) oynatmada milisaniyesi milisaniyesine aynı çıkar. Canlıya geçişte `Core.kayma` ile saat son "nabız"dan devam eder (yenileme boşluğu sayılmaz).
- **Görüntünün yazdığı olaylar** (`frame_stats`, `substep_cap`, `tab_hidden/visible`) mantık üretmediği için oynatmada kendiliğinden çıkmaz. Günceye `{k:'l'}` olarak girer, oynatmada aynı sırada yeniden yazılır. Görüntü bunları `EventLog.recordExternal` ile yazar. `sayfa_yenilendi` de böyle.
- **`opportunityVisible`** her karede gelir; mantık ilkinden sonrasını yok saydığı için günceye kimlik başına bir kez yazılır.
- **Denetim:** oynatmanın ürettiği olaylar saklanan olaylarla karşılaştırılır (`seq, eventId, sceneId, kind, data, gameClock`; `ts`/`t` hariç). Aynıysa saklanan olaylar (özgün `ts`/`t`) geri konur; değilse `geri_yukleme_basarisiz`.
- **Saklama anahtarları:** `sinyal09.kayit` (başlık: sürüm, oturum, nabız, bitti), `sinyal09.gunce`, `sinyal09.olaylar`. Tarayıcıda tek etkin oturum.
