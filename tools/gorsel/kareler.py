"""Üretilmiş yürüme sayfasını oyun karelerine çevirir.
Kullanım: python3 kareler.py SAYFA.png CIKTI_ONEKI [beklenen_kare_sayısı] [--anahtar #00FF00]
- zemin anahtar rengini saydamlaştırır (varsayılan yeşil #00FF00; yeşil giysili karakterde #FF00FF),
  kenarlardaki renk taşmasını temizler
- kareleri boş satır/sütunlardan ayırır (ızgara varsayımı yok)
- her kareyi ayak tabanına ve gövdenin (üst %45) ağırlık merkezine hizalar
- eşit boyutlu kareleri yan yana tek şeride dizer, meta bilgisini JSON yazar
"""
import sys, json
import numpy as np
from PIL import Image

args = [a for a in sys.argv[1:]]
anahtar = '#00FF00'
if '--anahtar' in args:
    i = args.index('--anahtar'); anahtar = args[i + 1]; del args[i:i + 2]
src, out = args[0], args[1]
want = int(args[2]) if len(args) > 2 else None
K = [int(anahtar.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
im = np.array(Image.open(src).convert('RGB')).astype(np.int32)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
if K[1] > 150 and K[0] < 100 and K[2] < 100:      # yeşil perde (eski davranış, birebir)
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
rgba = np.dstack([np.clip(r2, 0, 255), np.clip(g2, 0, 255), np.clip(b2, 0, 255), alpha]).astype(np.uint8)
# küçük gürültüyü at: 3x3 içinde opak komşusu azsa saydam yap
op = alpha > 0
pad = np.pad(op, 1)
nb = sum(pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
rgba[..., 3] = np.where(op & (nb >= 4), 255, 0)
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
