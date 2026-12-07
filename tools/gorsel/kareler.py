"""Üretilmiş yürüme sayfasını oyun karelerine çevirir.
Kullanım: python3 kareler.py SAYFA.png CIKTI_ONEKI [beklenen_kare_sayısı] [--anahtar #00FF00]
                                [--yontem oran|uzaklik] [--esik 80]
- zemin anahtar rengini saydamlaştırır (varsayılan yeşil #00FF00; yeşil giysili karakterde #FF00FF),
  kenarlardaki renk taşmasını temizler
- --yontem oran (varsayılan, eski davranış birebir): yeşilde "g, r ve b'nin 1,35 katından büyük";
  limon/yeşil giysiyi de siler (Burak'ın Gemini ceketinin %89'u).
  --yontem uzaklik: perde rengine RGB uzaklığı --esik'ten küçükse perde. Perde rengi sayfanın kenar
  piksellerinin ortancasından ölçülür (JPEG'de saf #00FF00 değil); --anahtar'a 80'den uzaksa --anahtar
  kullanılır. Yeşil kalıntı: perdeye 4 piksel yakın kenar bandında (Gemini jfif'lerinde JPEG renk alt
  örneklemesi perdenin rengini koyu konturun 3-4 piksel içine sızdırıyor) bir pikselin "perde fazlası"
  (yeşil perdede g - max(r, b)) 9x9 komşuluğundaki opak piksellerin en düşük fazlasını (+8) aşamaz; aşan
  kısım kırpılır.
  Böylece limon ceketin kendi yeşili korunur, perdeyle karışmış kontur pikselinden yeşil gider.
- kareleri boş satır/sütunlardan ayırır (ızgara varsayımı yok)
- her kareyi ayak tabanına ve gövdenin (üst %45) ağırlık merkezine hizalar
- eşit boyutlu kareleri yan yana tek şeride dizer, meta bilgisini JSON yazar
"""
import sys, json
import numpy as np
from PIL import Image

BANT, PENCERE = 4, 9


def perde(im, anahtar='#00FF00', yontem='oran', esik=80.0, sessiz=False):
    """im: (H, W, 3) int32 RGB. Döner: RGBA uint8, perde saydam (alfa 0/255)."""
    K = [int(anahtar.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    kalinti = None
    if yontem == 'uzaklik':                            # anahtar renge uzaklık (limon ceket korunur)
        kenar = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
        olcu = np.median(kenar, 0)
        if np.sqrt(((olcu - np.array(K)) ** 2).sum()) < 80: K = [int(x) for x in olcu]
        if not sessiz: print('perde rengi (ölçülen):', K)
        d = np.sqrt(((im - np.array(K)) ** 2).sum(-1))
        zemin = d < esik
        z = zemin
        for _ in range(BANT):                      # perdeye BANT piksel yakın opak bant
            pad = np.pad(z, 1)
            z = np.zeros_like(zemin)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    z |= pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx]
        kalinti = z & ~zemin
        r2, g2, b2 = r, g, b
    elif K[1] > 150 and K[0] < 100 and K[2] < 100:      # yeşil perde (eski davranış, birebir)
        zemin = (g > 120) & (g > r * 1.35) & (g > b * 1.35)
        # kenar taşması: yeşilimsi pikselleri bastır
        spill = (g > np.maximum(r, b))
        r2, g2, b2 = r, np.where(spill, np.maximum(r, b), g), b
    elif K[0] > 150 and K[2] > 150 and K[1] < 100:    # eflatun perde: yeşil giysiler bozulmaz
        m = np.minimum(r, b)
        zemin = (m > 120) & (m > g * 1.35)
        spill = m > g + 8                              # eflatun taşma: kırmızı ve maviyi yeşil hizasına indir
        r2, g2, b2 = np.where(spill, r - (m - g), r), g, np.where(spill, b - (m - g), b)
    else:                                              # başka renk: uzaklık eşiği
        zemin = np.sqrt(((im - np.array(K)) ** 2).sum(-1)) < 90
        r2, g2, b2 = r, g, b
    alpha = np.where(zemin, 0, 255).astype(np.uint8)
    if kalinti is not None and kalinti.any():
        from scipy import ndimage as nd
        rgb = im.astype(np.float32)
        ki = int(np.argmax(K))                         # perdenin baskın kanalı (yeşilde g)
        o1, o2 = [c for c in range(3) if c != ki]
        diger = np.maximum(rgb[..., o1], rgb[..., o2])
        fazla = np.where(zemin, np.inf, rgb[..., ki] - diger)      # saydam pikseller hesaba girmez
        sinir = diger + np.maximum(nd.minimum_filter(fazla, size=PENCERE), 0) + 8
        yeni = np.where(kalinti, np.minimum(rgb[..., ki], sinir), rgb[..., ki])
        kirpilan = int((kalinti & (yeni < rgb[..., ki] - 0.5)).sum())
        rgb[..., ki] = yeni
        r2, g2, b2 = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        if not sessiz: print('kenar kalıntısı kırpılan piksel:', kirpilan)
    rgba = np.dstack([np.clip(np.round(r2), 0, 255), np.clip(np.round(g2), 0, 255), np.clip(np.round(b2), 0, 255), alpha]).astype(np.uint8)
    # küçük gürültüyü at: 3x3 içinde opak komşusu azsa saydam yap
    op = alpha > 0
    pad = np.pad(op, 1)
    nb = sum(pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
    rgba[..., 3] = np.where(op & (nb >= 4), 255, 0)
    return rgba


if __name__ == '__main__':
    args = [a for a in sys.argv[1:]]
    def secenek(ad, v):
        if ad not in args: return v
        i = args.index(ad); x = args[i + 1]; del args[i:i + 2]; return x
    anahtar = secenek('--anahtar', '#00FF00')
    yontem = secenek('--yontem', 'oran')
    esik = float(secenek('--esik', 80))
    src, out = args[0], args[1]
    want = int(args[2]) if len(args) > 2 else None
    rgba = perde(np.array(Image.open(src).convert('RGB')).astype(np.int32), anahtar, yontem, esik)
    op = rgba[..., 3] > 0

    def runs(mask1d, min_len):
        res, start = [], None
        for i, v in enumerate(mask1d):
            if v and start is None: start = i
            if not v and start is not None:
                if i - start >= min_len: res.append((start, i))
                start = None
        if start is not None and len(mask1d) - start >= min_len: res.append((start, len(mask1d)))
        return res

    rows = runs(op.sum(1) > 2, 40)
    frames = []
    for (y0, y1) in rows:
        band = op[y0:y1]
        for (x0, x1) in runs(band.sum(0) > 1, 20):
            sub = op[y0:y1, x0:x1]
            ys, xs = np.nonzero(sub)
            fy0, fy1 = ys.min(), ys.max() + 1
            fx0, fx1 = xs.min(), xs.max() + 1
            crop = rgba[y0 + fy0:y0 + fy1, x0 + fx0:x0 + fx1]
            h = crop.shape[0]
            upper = crop[:int(h * 0.45), :, 3] > 0
            cx = np.nonzero(upper)[1].mean() if upper.any() else crop.shape[1] / 2
            frames.append({'img': crop, 'cx': cx, 'h': h})
    print('bulunan kare:', len(frames), '| boylar:', [f['h'] for f in frames])
    if want and len(frames) != want:
        print('UYARI: beklenen', want, 'kare')

    H = max(f['h'] for f in frames)
    left = max(f['cx'] for f in frames)
    right = max(f['img'].shape[1] - f['cx'] for f in frames)
    W = int(np.ceil(left + right)) + 2
    strip = Image.new('RGBA', (W * len(frames), H), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        ox = int(round(left - f['cx'])) + 1 + i * W
        oy = H - f['h']  # ayak tabanı alt kenarda
        strip.paste(Image.fromarray(f['img'], 'RGBA'), (ox, oy))
    strip.save(out + '.png')
    meta = {'frames': len(frames), 'w': W, 'h': H, 'pivotX': int(round(left)) + 1, 'heights': [f['h'] for f in frames]}
    json.dump(meta, open(out + '.json', 'w'))
    print(meta)
