"""Üçüncü geçiş (duruş kareleri): ceket etek ucunun altından diz arkasına kadar kalça eğrisi.
Etek ucu = arka kenarın sağa sıçradığı son satır. Yalnız çanta izinde (oyuncuda opak) piksel ekler."""
import sys, numpy as np
from PIL import Image
src, ref, dst = sys.argv[1:4]
a = np.array(Image.open(src).convert('RGBA')).astype(np.int32)
pr = np.array(Image.open(ref).convert('RGBA'))
fw = 330; H = a.shape[0]; tot = 0; L = 56; A = 5
for f in range(a.shape[1] // fw):
    s = a[:, f*fw:(f+1)*fw]; op = s[..., 3] > 40; pop = pr[:, f*fw:(f+1)*fw, 3] > 40
    e = np.array([np.argmax(op[y]) if op[y].any() else 10**6 for y in range(H)])
    hem = None
    for y in range(236, 330):
        if e[y] < 10**6 and e[y-6] < 10**6 and e[y] - e[y-6] >= 8: hem = y - 5; break
    if hem is None or hem + L >= H: continue
    a0 = e[hem-1] + 5; b0 = int(np.median(e[hem+L-2:hem+L+3]))
    for k in range(L):
        y = hem + k; t = k / L
        want = int(round(a0 + (b0 - a0) * t - A * np.sin(np.pi * min(1, t * 1.3))))
        cur = e[y]
        if cur >= 10**6 or want >= cur - 1: continue
        if cur - want > 16: want = cur - 16
        xs = [x for x in range(max(0, want), cur) if not op[y, x]]
        if not xs: continue
        row = s[y]; cols = row[cur:cur + 10][op[y, cur:cur + 10]]
        if len(cols) < 4: continue
        for x in xs: row[x] = cols[2 + (x % (len(cols) - 2))]; row[x, 3] = 255
        row[xs[0], :3] = (cols[:, :3].min(0) * 0.6).astype(np.int32)
        row[cur, :3] = (row[min(fw-1, cur + 1), :3] * 0.85).astype(np.int32)
        tot += len(xs)
print(src, 'kalça eğrisi:', tot)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(dst)
