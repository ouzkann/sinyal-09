# Mantık testinde 12 adımlık setImmediate zinciri (görev 6)

## Ne yapıyor
`tests/mantik_tum_gece.js` oyunu tarayıcısız, sahte saatle (`Timers.manual = true`) oynatır. Hızlanmak için:

```js
const SONRA = (fn) => { let k = 12; const adim = () => (--k > 0 ? setImmediate(adim) : fn()); setImmediate(adim); };
globalThis.setTimeout = (fn, ms, ...a) => (ms > 0 ? realSet(fn, ms, ...a) : (SONRA(() => fn(...a)), 0));
const tick = () => new Promise(r => SONRA(r));
```

`setTimeout(fn, 0)` Node'da en az 1 ms bekler. Testte binlerce kez çağrıldığı için süre uzuyordu. Bunun yerine geri çağrı 12 `setImmediate` turu sonra çalışır.

## Neden 12
- Oyun kodunda `await` zincirleri var: `Stage.direct` → presenter → `Core.wait(0)` → director'daki bir sonraki adım. Her `await` bir mikro görev turu, her `setTimeout(0)` bir makro görev turu.
- Eski davranışta `setTimeout(0)` ≥1 ms beklediği için, o arada **bütün** bekleyen mikro görevler ve onların tetiklediği kısa zincirler bitiyordu. Olay sırası buna dayanıyor. Örnek: S4'te Murat'ın 3. seçimi ile alarm zaman aşımının hangisinin önce günlüğe yazıldığı.
- Tek `setImmediate` bu "her şey dursun" aralığını vermiyor ve sıra değişti (MR3 ↔ alarm). Denemeyle **6 tur, döküm birebir aynı çıkan en küçük sayı** oldu. 12, iki kat pay.
- Doğrulama: `MANTIK_DOKUM=dosya.json npm test` tüm persona olaylarını, kanıtları ve 720 kombinasyonu döker. `ts`/`t` dışında eskisiyle birebir aynı.

## Kırılganlık
- 12 sihirli bir sayı. director'a ya da presenter'a **daha uzun bir `await` zinciri** eklenirse (ör. bir sahnede 7–8 iç içe `Stage.direct`), 12 tur yetmeyebilir. Olay sırası **sessizce** değişir: test yine "tamam" der, çünkü yalnız bitişi ve özellik toplamlarını denetliyor.
- Belirti: kanıt sayıları değişmez ama olay sırası (`seq`) değişir. Yakalamanın tek yolu döküm karşılaştırması.
- Ters yönde: tur sayısını çok artırmak testi yavaşlatır (her tur ~µs, sorun değil).

## Öneri: "durulana kadar bekle" yardımcısı (sihirli sayı yerine)
Bekleyen sıfır gecikmeli geri çağrıları sayarak, kuyruk boşalana kadar dönmek:

```js
let bekleyen = 0;
globalThis.setTimeout = (fn, ms, ...a) => {
  if (ms > 0) return realSet(fn, ms, ...a);
  bekleyen++; setImmediate(() => { bekleyen--; fn(...a); }); return 0;
};
// tick: art arda iki setImmediate turunda yeni iş doğmadıysa durulmuştur
const tick = () => new Promise((r) => {
  let sakin = 0;
  const bak = () => { if (bekleyen === 0 && ++sakin >= 2) return r(); if (bekleyen) sakin = 0; setImmediate(bak); };
  setImmediate(bak);
});
```

Eski "≥1 ms bekle, her şey bitsin" davranışını sayıya bağlı kalmadan taklit eder. Uygulamadan önce aynı döküm karşılaştırması gerekir (`C:/Projeler/olcum/karsilastir.py`). Ayrıca teste bir **sıra denetimi** eklemeyi öneririm: kritik olay çiftlerinin sırası (MR3 seçimi < alarm zaman aşımı vb.) beklenenle karşılaştırılsın. Böylece sessiz değişim yakalanır.

Durum: belge; yardımcı uygulanmadı (onayını bekliyor, küçük iş).
