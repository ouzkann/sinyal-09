"""Ayrıntı koruyan küçültme (PixelOE'nin kontrast duyarlı seçim fikri) ve seçici kontur.
Her hedef piksel için kaynaktaki karşılık gelen bölgenin parlaklık dağılımına bakılır:
  - dağılım koyuya yatkınsa en koyu piksel (ince koyu çizgiler kaybolmaz)
  - açığa yatkınsa en açık piksel (parlak noktalar, yansıtıcı bant kaybolmaz)
  - değilse bölgenin ortasındaki piksel (ortalama yerine gerçek bir renk: bulanıklık yok)
"""
import numpy as np
from PIL import Image


def contrast_downscale(img, out_w, out_h):
    a = np.array(img.convert('RGBA')).astype(np.float32)
    H, W = a.shape[:2]
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    out = np.zeros((out_h, out_w, 4), np.uint8)
    xs = np.linspace(0, W, out_w + 1).astype(int)
    ys = np.linspace(0, H, out_h + 1).astype(int)
    for j in range(out_h):
        y0, y1 = ys[j], max(ys[j + 1], ys[j] + 1)
        for i in range(out_w):
            x0, x1 = xs[i], max(xs[i + 1], xs[i] + 1)
            pa = a[y0:y1, x0:x1].reshape(-1, 4)
            vis = pa[:, 3] > 110
            if vis.sum() * 2 < len(pa):          # bölgenin çoğu saydam
                continue
            pl = lum[y0:y1, x0:x1].reshape(-1)[vis]
            pv = pa[vis]
            mu, med, mn, mx = pl.mean(), np.median(pl), pl.min(), pl.max()
            if med < mu and (mx - med) > (med - mn):
                k = pl.argmin()
            elif med > mu and (mx - med) < (med - mn):
                k = pl.argmax()
            else:
                k = np.abs(pl - med).argmin()
            out[j, i, :3] = pv[k, :3]
            out[j, i, 3] = 255
    return Image.fromarray(out, 'RGBA')


def selective_outline(spr, strength=0.42, alpha=235):
    """Dış kontur: düz siyah yerine komşu rengin koyusu, hafif maviye kaydırılmış (hue shift)."""
    a = np.array(spr).astype(np.float32)
    op = a[..., 3] > 0
    H, W = op.shape
    pad = np.pad(a, ((1, 1), (1, 1), (0, 0)))
    opp = np.pad(op, 1)
    out = np.pad(a, ((1, 1), (1, 1), (0, 0))).copy()
    for y in range(H + 2):
        for x in range(W + 2):
            if opp[y, x]:
                continue
            nb = []
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < H + 2 and 0 <= xx < W + 2 and opp[yy, xx]:
                    nb.append(pad[yy, xx, :3])
            if nb:
                c = np.mean(nb, axis=0) * strength
                c = c * np.array([0.85, 0.9, 1.15]) + np.array([4, 5, 10])
                out[y, x, :3] = np.clip(c, 0, 255)
                out[y, x, 3] = alpha
    return Image.fromarray(out.astype(np.uint8), 'RGBA')
