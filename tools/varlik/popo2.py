"""İkinci geçiş: arka kenarın alt zarfı (eğimi sınırlı) ile çentikleri kapatır; yalnız çantanın
silindiği yerlerde (oyuncuda opak, NPC'de saydam) piksel ekler."""
import sys, numpy as np
from PIL import Image
src, ref, dst = sys.argv[1:4]
a = np.array(Image.open(src).convert('RGBA')).astype(np.int32)
pr = np.array(Image.open(ref).convert('RGBA'))
fw = 330; H = a.shape[0]; tot = 0; C = 1.4; R = 40
for f in range(a.shape[1] // fw):
    s = a[:, f*fw:(f+1)*fw]; op = s[..., 3] > 40; pop = pr[:, f*fw:(f+1)*fw, 3] > 40
    e = np.array([np.argmax(op[y]) if op[y].any() else 10**6 for y in range(H)], float)
    env = e.copy()
    for d in range(1, R):
        env[d:] = np.minimum(env[d:], e[:-d] + C * d); env[:-d] = np.minimum(env[:-d], e[d:] + C * d)
    for y in range(140, 350):
        if e[y] >= 10**6: continue
        want, cur = int(round(env[y])), int(e[y])
        if cur - want < 2: continue
        xs = [x for x in range(want, cur) if pop[y, x] and not op[y, x]]
        if not xs: continue
        x0 = xs[0]; row = s[y]
        cols = row[cur:cur + 8][op[y, cur:cur + 8]]
        if len(cols) < 3: continue
        for x in xs: row[x] = cols[2 + (x % (len(cols) - 2))]; row[x, 3] = 255
        row[x0, :3] = (cols[:, :3].min(0) * 0.6).astype(np.int32)
        row[cur, :3] = (row[min(fw-1, cur + 1), :3] * 0.85).astype(np.int32)
        tot += len(xs)
print(src, 'ikinci geçiş:', tot)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save(dst)
