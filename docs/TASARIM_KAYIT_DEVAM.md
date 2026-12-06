# Tasarım: kayıt / devam (görev 5)

Durum: **tasarım, onayını bekliyor.** Kod yazılmadı.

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
