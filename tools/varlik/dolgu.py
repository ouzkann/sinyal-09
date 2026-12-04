"""Şeritlerdeki kapalı saydam delikleri (eldiven içi, kemer) komşu renkle doldurur."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
src, dst = sys.argv[1], sys.argv[2]
a = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
fw = 330; H, W = a.shape[:2]; tot = 0
for f in range(W // fw):
    s = a[:, f*fw:(f+1)*fw]
    op = s[..., 3] > 40
    cl = nd.binary_closing(op, np.ones((3, 3)), iterations=2)
    hole = nd.binary_fill_holes(cl) & ~op
    # yarı saydam iç pikseller de opak olsun
    inner = nd.binary_erosion(nd.binary_fill_holes(cl), np.ones((3,3))) & (s[..., 3] > 0) & (s[..., 3] < 250)
    tot += hole.sum()
    rgb = s[..., :3].copy(); known = op.copy(); todo = hole.copy()
    for _ in range(12):
        if not todo.any(): break
        acc = np.zeros_like(rgb); cnt = np.zeros(op.shape, np.float32)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx == dy == 0: continue
                k = np.roll(np.roll(known, dy, 0), dx, 1); c = np.roll(np.roll(rgb, dy, 0), dx, 1)
                acc += c * k[..., None]; cnt += k
        new = todo & (cnt > 0)
        rgb[new] = acc[new] / cnt[new][:, None] * 0.92   # biraz koyu: iç gölge
        known |= new; todo &= ~new
    s[..., :3] = np.where(hole[..., None], rgb, s[..., :3])
    s[..., 3] = np.where(hole | inner, 255, s[..., 3])
print(src, 'doldurulan piksel:', int(tot))
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(dst)
