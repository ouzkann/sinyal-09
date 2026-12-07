"""Perde ayıklandıktan sonra kalan KAPALI saydam delikleri (eldiven içi, kemer tokası, ceketteki
anahtar rengi lekeleri) komşu opak piksellerin ortalamasıyla doldurur. İkinci savunma hattı:
birincisi kareler.py'deki anahtar renge uzaklık.

  python dolgu.py SERIT.png CIKTI.png --meta SERIT.json [--esik 40] [--perde-esik 35] [--tum-delikler] [--json]
  python dolgu.py SERIT.png CIKTI.png --kare-gen 330

Kural
- Delik = saydam (alfa <= esik) bir bölge ki kare kenarına 8-komşulukla bağlı değil. Kenara (dış perdeye)
  çapraz bir pikselle bile değen saydamlık "dış" sayılır, dokunulmaz: kol-gövde arası, bacak arası,
  çanta kayışının altı gibi dar ama gerçek açıklıklar böyle korunur.
- Temiz perde görünen kapalı delik doldurulmaz: deliğin (8-komşu bağlı parça) perdeye en yakın %5'lik
  dilimi (5. yüzdelik) dış perdenin rengine --perde-esik'ten (35) yakınsa bu, içinden perde görünen
  GERÇEK bir açıklıktır; ortanca kullanılmaz, çünkü dar açıklıkta (3 px) piksellerin çoğu kontur ve JPEG ile
  karışır (sentetik testte kapalı 3 px bacak arası: ortanca 51, 5. yüzdelik 26-28; kusur lekesi: 47). Bu,
  bacakların/botların üst üste gelmesiyle kapanmış
  açıklıktır (Burak'ın Gemini yürüme ve ChatGPT duruş karelerinde bulunan bütün kapalı delikler böyleydi:
  bacak arası). Kusur deliği ise perdeye yalnız yakındır (koyu yeşil gölge, JPEG bozulması, oran kuralıyla
  silinmiş ceket). Dış perdenin rengi karenin dış saydam piksellerinin ortancasıdır (kareler.py saydam
  piksellerin rengini korur). --tum-delikler: ayrım yapma, bütün kapalı delikleri doldur.
- Morfolojik kapama (closing) YOK. Eski sürüm 3x3 kapamayı 2 tur uyguluyordu: 4 piksele kadar geniş
  gerçek açıklıkları kapatıp dolduruyordu.
- Doldurma soğan kabuğu gibi: deliğin kenarından başlar, her turda bilinen (opak ya da önceki turda
  doldurulmuş) 8 komşunun ortalaması yazılır, delik bitene kadar sürer. Doldurulan piksel tam opak olur.
- Dış siluet (kenara bağlı saydamlık maskesi) önce ve sonra hesaplanır; piksel piksel aynı değilse hata.

Çıktı: kare başına doldurulan ve bırakılan (temiz perde) piksel sayısı. --json verilirse son satır JSON:
  {"kareler": [..], "birakilan": [..], "alan": w*h, "siluet_farki": 0}"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SEKIZ = np.ones((3, 3), bool)


def dis_saydam(saydam):
    """Kare kenarına 8-komşulukla bağlı saydam pikseller (dış perde)."""
    lab, n = nd.label(saydam, structure=SEKIZ)
    if n == 0: return np.zeros_like(saydam)
    kenar = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    kenar = kenar[kenar > 0]
    return np.isin(lab, kenar)


def delikler(alfa, esik=40):
    saydam = alfa <= esik
    return saydam & ~dis_saydam(saydam)


def doldur(rgb, bilinen, todo):
    """todo piksellerini, bilinen 8 komşunun ortalamasıyla kenardan içe doğru doldurur (yerinde)."""
    H, W = todo.shape
    while todo.any():
        kp = np.pad(bilinen, 1); cp = np.pad(rgb * bilinen[..., None], ((1, 1), (1, 1), (0, 0)))
        acc = np.zeros_like(rgb); cnt = np.zeros((H, W), np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == dy == 0: continue
                acc += cp[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
                cnt += kp[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
        yeni = todo & (cnt > 0)
        if not yeni.any(): break          # bilinen komşusu hiç olmayan (tamamen saydam kare): bırak
        rgb[yeni] = acc[yeni] / cnt[yeni][:, None]
        bilinen |= yeni; todo &= ~yeni
    return rgb


def kare_doldur(s, esik=40, perde_esik=35.0, tum=False):
    """s: (H, w, 4) float RGBA, yerinde değişir. Döner: (doldurulan, birakilan, siluet_farki)."""
    alfa = s[..., 3]
    once = dis_saydam(alfa <= esik)
    h = delikler(alfa, esik)
    birakilan = 0
    if h.any() and not tum:
        dis = s[..., :3][once]
        dis = dis[dis.sum(-1) > 0]                    # şerit dolgusu (0,0,0) perde rengi değil
        if len(dis):
            K = np.median(dis, 0)
            lab, n = nd.label(h, structure=SEKIZ)
            for i in range(1, n + 1):
                p = lab == i
                if np.percentile(np.sqrt(((s[..., :3][p] - K) ** 2).sum(-1)), 5) < perde_esik:
                    h &= ~p; birakilan += int(p.sum())
    n = int(h.sum())
    if n:
        rgb = s[..., :3].copy()
        doldur(rgb, alfa > esik, h.copy())
        s[..., :3] = np.where(h[..., None], rgb, s[..., :3])
        s[..., 3] = np.where(h, 255, alfa)
    sonra = dis_saydam(s[..., 3] <= esik)
    return n, birakilan, int((once != sonra).sum())


def serit_doldur(a, fw, esik=40, perde_esik=35.0, tum=False):
    sayilar, birak, fark = [], [], 0
    for f in range(a.shape[1] // fw):
        n, b, d = kare_doldur(a[:, f * fw:(f + 1) * fw], esik, perde_esik, tum)   # görünüm: yerinde
        sayilar.append(n); birak.append(b); fark += d
    return sayilar, birak, fark


def main():
    args = sys.argv[1:]
    def al(ad, v=None):
        if ad not in args: return v
        i = args.index(ad); x = args[i + 1]; del args[i:i + 2]; return x
    meta, fw, esik = al('--meta'), al('--kare-gen'), int(al('--esik', 40))
    perde_esik = float(al('--perde-esik', 35))
    js, tum = '--json' in args, '--tum-delikler' in args
    args = [x for x in args if x not in ('--json', '--tum-delikler')]
    if len(args) != 2 or not (meta or fw): sys.exit(__doc__)
    src, dst = args
    if meta: fw = json.load(open(meta, encoding='utf-8'))['w']
    fw = int(fw)
    a = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
    sayilar, birak, fark = serit_doldur(a, fw, esik, perde_esik, tum)
    Image.fromarray(a.round().clip(0, 255).astype(np.uint8)).save(dst)
    alan = fw * a.shape[0]
    print(f'{src}: doldurulan piksel {sum(sayilar)} (kare başına {sayilar}), temiz perde görünen kapalı açıklık '
          f'(doldurulmadı) {sum(birak)} (kare başına {birak}), dış siluet farkı {fark}')
    if js: print(json.dumps({'kareler': sayilar, 'birakilan': birak, 'alan': alan, 'siluet_farki': fark}))
    if fark: sys.exit('HATA: dış siluet değişti')


if __name__ == '__main__':
    main()
