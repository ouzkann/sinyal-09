"""Yürüme şeridi (kareler.py çıktısı, boyu eşitlenmiş) ile poz şeridini tek şeritte birleştirir.
Kullanım: python3 serit_birlestir.py YURUME_ONEKI POZ_ONEKI CIKTI_ONEKI [heightU]
- pozlar ortak bir oranla küçültülür (aralarındaki boy farkı korunur: eğilen poz kısa kalır)
- yürüme kareleri gövdeye, poz kareleri ayaklara göre hizalı (kol uzatınca karakter yerinde kaymasın)
- meta: walk 6 kare (basış, ara, geçiş x2), idle yavaş nefes, talk/work 2'şer kare, hold/point 1'er kare"""
import sys, json
import numpy as np
from PIL import Image

wp, pp, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
heightU = int(sys.argv[4]) if len(sys.argv) > 4 else 52
wm = json.load(open(wp + '.json')); ws = Image.open(wp + '.png')
pm = json.load(open(pp + '.json')); ps = Image.open(pp + '.png')
H = wm['h']
walk = [(ws.crop((i * wm['w'], 0, (i + 1) * wm['w'], wm['h'])), wm['pivotX']) for i in range(wm['frames'])]
k = H / max(pm['heights'])
poses = []
for i in range(pm['frames']):
    f = ps.crop((i * pm['w'], 0, (i + 1) * pm['w'], pm['h'])); f = f.crop(f.getbbox())
    f = f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)
    c = Image.new('RGBA', (f.width, H), (0, 0, 0, 0)); c.paste(f, (0, H - f.height)); f = c
    a = np.array(f)[..., 3] > 0; cx = np.nonzero(a[int(H * 0.92):])[1].mean()
    poses.append((f, cx))
allf = walk + poses
L = max(p for f, p in allf); R = max(f.width - p for f, p in allf); W = int(np.ceil(L + R)) + 2
out = Image.new('RGBA', (W * len(allf), H), (0, 0, 0, 0))
for i, (f, p) in enumerate(allf): out.paste(f, (int(round(L - p)) + 1 + i * W, 0), f)
out.save(out_p + '.png')
n = len(walk)
meta = {'frames': len(allf), 'w': W, 'h': H, 'pivotX': int(round(L)) + 1, 'fps': 9, 'heightU': heightU,
        'anims': {'walk': [0, 2, 3, 4, 6, 7] if n < 10 else list(range(n)), 'idle': [n, n, n, n + 1, n, n, n + 1, n + 1], 'talk': [n + 2, n + 3],
                  'work': [n + 4, n + 5], 'hold': [n + 6], 'point': [n + 7], 'cross': [n]}}
json.dump(meta, open(out_p + '.json', 'w'))
print(meta)
