"""Çanta silinince sırtta/kalçada kalan dik kesiği (aynı sütunda biten satır dizisi) onarır:
kesik satırlarda arka kenarı üst ve alt sağlam satırlar arasında hafif dışa bombeli eğriyle uzatır,
yeni pikselleri aynı satırın kenar renkleriyle doldurur, en dışa kontur koyar."""
import sys, numpy as np
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
a = np.array(Image.open(src).convert('RGBA')).astype(np.int32)
fw = 330; H = a.shape[0]; tot = 0
for f in range(a.shape[1] // fw):
    s = a[:, f*fw:(f+1)*fw]
    op = s[..., 3] > 40
    e = np.array([np.argmax(op[y]) if op[y].any() else -1 for y in range(H)])
    y = 0
    while y < H:
        if e[y] < 0: y += 1; continue
        z = y
        while z + 1 < H and abs(e[z+1] - e[y]) <= 1: z += 1
        n = z - y + 1
        up, dn = y - 1, z + 1
        if n >= 6 and up >= 0 and dn < H and e[up] >= 0 and e[dn] >= 0 and e[up] < e[y] - 3 and e[dn] < e[y] - 3:
            # üst/alt sağlam kenarı birkaç satır öteden al (geçişteki yarım pikselleri atla)
            a0 = e[max(0, up-2):up+1].min(); b0 = e[dn:min(H, dn+3)].min()
            for k, yy in enumerate(range(y, z+1)):
                t = (k + 1) / (n + 1)
                lin = a0 + (b0 - a0) * t
                want = int(round(lin - 4 * np.sin(np.pi * t)))   # kalça/sırt dışa doğru hafif bombe
                cur = e[yy]
                if want >= cur: continue
                w = cur - want
                row = s[yy]
                body = row[cur:cur + max(6, w + 4)]                # aynı satırın kenara yakın gövde renkleri
                cols = body[op[yy, cur:cur + len(body)]]
                if len(cols) == 0: continue
                for i in range(w):
                    x = want + i
                    c = cols[min(len(cols)-1, 2 + (i % max(1, len(cols)-2)))].copy() if len(cols) > 2 else cols[-1].copy()
                    row[x] = c; row[x, 3] = 255
                ink = (cols[:, :3].min(0) * 0.6).astype(np.int32)
                row[want, :3] = ink; row[want, 3] = 255
                # eski kesik çizgisi (kontur) artık içeride kalıyor: komşusuyla yumuşat
                if cur + 1 < fw and op[yy, cur+1]: row[cur, :3] = (row[cur+1, :3] * 0.85).astype(np.int32)
                tot += w
        y = z + 1
print(src, 'onarılan piksel:', tot)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(dst)
