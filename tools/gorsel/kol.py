"""Yürüyüşte arka kol: kollar birbirinin tersine sallanır, yani arka kolun şimdiki hâli ön kolun yarım
döngü sonraki hâlidir. Her yürüme karesine, (i+4)%8 karesinin gövdeden taşan kol parçası gölge tonunda
gövdenin ARKASINA çizilir. Kullanım: python3 kol.py GIRDI.png GIRDI.json CIKTI.png [cantali]"""
import sys, json
import numpy as np
from PIL import Image

src, mp, dst = sys.argv[1], sys.argv[2], sys.argv[3]
bag = len(sys.argv) > 4 and sys.argv[4] == 'cantali'
m = json.load(open(mp)); st = np.array(Image.open(src).convert('RGBA'))
Wf, H, P = m['w'], m['h'], m['pivotX']
fr = [st[:, i * Wf:(i + 1) * Wf].copy() for i in range(m['frames'])]
M = [f[..., 3] > 0 for f in fr[:8]]
ys = [np.nonzero(a)[0] for a in M]
top = int(np.median([y.min() for y in ys])); bot = int(np.median([y.max() for y in ys]))
y0, y1 = int(top + (bot - top) * 0.22), int(top + (bot - top) * 0.6)
core = np.logical_and.reduce(M)
X = np.arange(Wf)[None, :]
band = np.zeros_like(core); band[y0:y1] = True
prot = []
for j in range(8):
    p = M[j] & ~core & band
    p &= (X >= P - (10 if bag else 40))          # çantalı karakterde arka taraf çantanın arkasında kalır
    # yalnız kol: gövdeden taşan parçanın en büyük bağlı bileşeni (kol), küçük kırıntılar değil
    import scipy.ndimage as ndi
    lab, n = ndi.label(p)
    if n:
        sizes = ndi.sum(p, lab, range(1, n + 1)); keep = np.argsort(sizes)[::-1][:2] + 1
        p = np.isin(lab, keep) & (np.isin(lab, keep[:1]) | (sizes[keep[1] - 1] > sizes[keep[0] - 1] * 0.4 if n > 1 else False))
    prot.append(p)
out = [f.copy() for f in fr]
for i in range(8):
    j = (i + 4) % 8
    arm = np.zeros_like(fr[i])
    yy, xx = np.nonzero(prot[j])
    # arka omuz biraz geride ve yukarıda; salınım yönünde biraz büyütülür (öndeyse ileri, arkadaysa geri)
    if len(xx):
        cxm = xx.mean(); dx = 3 if cxm > P else -6
    else: dx = 0
    dy = -2
    ny, nx = yy + dy, xx + dx
    ok = (ny >= 0) & (ny < H) & (nx >= 0) & (nx < Wf)
    c = fr[j][yy[ok], xx[ok], :3].astype(float) * np.array([0.72, 0.74, 0.84])   # gölgede, hafif soğuk
    arm[ny[ok], nx[ok], :3] = np.clip(c, 0, 255).astype(np.uint8); arm[ny[ok], nx[ok], 3] = 255
    behind = (arm[..., 3] > 0) & ~M[i]                 # yalnız gövdenin arkasında kalan yerler
    out[i][behind] = arm[behind]
Image.fromarray(np.concatenate(out, axis=1), 'RGBA').save(dst)
prev = Image.new('RGBA', (Wf * 8, H), (40, 46, 58, 255))
for i in range(8): prev.alpha_composite(Image.fromarray(out[i], 'RGBA'), (i * Wf, 0))
prev.convert('RGB').resize((Wf * 2, H // 4)).save(dst.replace('.png', '_kol_onizleme.png'))
frames = []
for r in range(3):
    for i in m['anims']['walk']:
        bg = Image.new('RGBA', (Wf, H), (40, 46, 58, 255)); bg.alpha_composite(Image.fromarray(out[i], 'RGBA'))
        frames.append(bg.convert('P', palette=Image.ADAPTIVE).resize((Wf // 2, H // 2)))
frames[0].save(dst.replace('.png', '_yurume.gif'), save_all=True, append_images=frames[1:], duration=111, loop=0)
print('ok', dst)
