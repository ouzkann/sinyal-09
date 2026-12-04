"""Oyuncu karelerinden NPC türetir (bölge bölge yeniden boyama + parça düzenleme).
Kullanım: python3 turet.py selin|burak|elif|hasan"""
import sys, json, colorsys
import numpy as np
from PIL import Image

who = sys.argv[1]
m = json.load(open('oyuncu_tum.json')); st = np.array(Image.open('oyuncu_tum.png'))
C = np.load('kume_merkez.npy')
Hh, Wf, N, PX = m['h'], m['w'], m['frames'], m['pivotX']

REG = {6: 'sac', 7: 'sac', 17: 'sac', 4: 'atki', 8: 'atki', 9: 'ten', 12: 'canta', 10: 'canta', 14: 'ceket', 2: 'ceket',
       1: 'koyu', 13: 'koyu', 0: 'pantolon', 16: 'pantolon', 15: 'pantolon', 5: 'bot', 11: 'bot', 3: 'bot'}

def hx(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255

LOOK = {
    'selin': {'sac': hx('#2a1a14'), 'atki': hx('#5f6873'), 'ceket': hx('#8e3f2a'), 'pantolon': hx('#4a4a3a'),
              'ten': hx('#c08a66'), 'bot': None, 'koyu': None, 'bun': True, 'headset': False, 'stubble': False, 'earring': True, 'curls': True},
    'burak': {'sac': hx('#17120f'), 'atki': hx('#2c3a2f'), 'ceket': hx('#3a5e40'), 'pantolon': hx('#2a2f38'),
              'ten': hx('#b07a5a'), 'bot': hx('#3e3129'), 'koyu': None, 'bun': False, 'headset': True, 'stubble': True, 'brows': True},
    # Dr. Elif: açık gri önlük, koyu lacivert pantolon, koyu kahve saç ve ensede topuz; atkı yerine önlük yakası
    'elif': {'sac': hx('#3a2418'), 'atki': hx('#c9ced5'), 'ceket': hx('#d9dde2'), 'pantolon': hx('#2c3446'),
             'ten': hx('#c99878'), 'bot': hx('#2e2a28'), 'koyu': None, 'bun': True, 'headset': False, 'stubble': False},
    # Hasan Usta: koyu lacivert iş tulumu, kahve-bordo yün bere (saç bölgesi, topuz kesilir), gri kumlu sakal
    'hasan': {'sac': hx('#6b3a32'), 'atki': hx('#3a4252'), 'ceket': hx('#2c3a52'), 'pantolon': hx('#2c3a52'),
              'ten': hx('#b88a6a'), 'bot': hx('#3e3129'), 'koyu': None, 'bun': False, 'headset': False, 'stubble': True,
              'beard': hx('#9a9690'), 'brows': False, 'beanie': hx('#6b3a32'), 'greyhair': hx('#5a5652')},
}[who]

def recolor(rgb, target, ref):
    """bölgenin ortalama rengi ref -> hedef renk; her pikselin ref'e göre açıklık/koyuluk farkı korunur,
    koyu tonlar hafif maviye, açıklar sarıya kayar (hue shift)"""
    out = np.empty_like(rgb)
    th, ts, tv = colorsys.rgb_to_hsv(*target)
    rv = max(colorsys.rgb_to_hsv(*ref)[2], 1e-3)
    for i, c in enumerate(rgb):
        h, s, v = colorsys.rgb_to_hsv(*c)
        k = v / rv
        nv = np.clip(tv * k, 0, 1)
        shift = (k - 1) * 0.03                       # açıklarda sıcağa, koyularda soğuğa
        nh = (th + shift) % 1
        ns = np.clip(ts * (0.85 + 0.3 * min(k, 1.2)), 0, 1)
        out[i] = colorsys.hsv_to_rgb(nh, ns, nv)
    return out

frames = []
for fi in range(N):
    f = st[:, fi * Wf:(fi + 1) * Wf].copy()
    al = f[..., 3] > 0
    ys, xs = np.nonzero(al); top, bot = ys.min(), ys.max()
    rel = (np.arange(Hh)[:, None] - top) / (bot - top) * np.ones((1, Wf))
    feat = np.dstack([f[..., :3] / 255, rel * 0.35])
    d = ((feat[..., None, :] - C[None, None]) ** 2).sum(-1); cl = d.argmin(-1)
    reg = np.full(al.shape, '', dtype=object)
    for k, r in REG.items(): reg[(cl == k) & al] = r
    front = fi == 14                                  # önden görünen pano karesi
    # sırt çantası: kümesi 'canta' olanlar + çantanın koyu kenarları (gövdenin arkasında, sırt hizasında)
    xr = np.arange(Wf)[None, :] - PX
    bag = (reg == 'canta')
    if not front:
        bag |= al & (xr < -18) & (rel > 0.17) & (rel < 0.64) & np.isin(reg, ['koyu', 'sac', 'pantolon'])
    bag &= rel > 0.15
    # ceket bölgesi rengi (doldurma için)
    jacket_rgb = f[..., :3][reg == 'ceket']
    shade = np.percentile(jacket_rgb, 30, axis=0) if len(jacket_rgb) else np.array([120, 80, 30])
    f[bag, 3] = 0; reg[bag] = ''
    al = f[..., 3] > 0
    # ana gövdeye bağlı olmayan çanta kırıntılarını at
    import scipy.ndimage as ndi
    labs, n = ndi.label(al)
    if n > 1:
        sizes = ndi.sum(al, labs, range(1, n + 1)); keep = 1 + int(np.argmax(sizes))
        stray = al & (labs != keep); f[stray, 3] = 0; reg[stray] = ''; al = f[..., 3] > 0
    if not front:
        # açığa çıkan sırt: gövdenin arka çizgisi satırlar boyunca yumuşatılır, aradaki ince boşluk ceket gölgesiyle dolar
        rows = [y for y in range(Hh) if 0.18 < rel[y, 0] < 0.62]
        left = np.array([np.nonzero(al[y])[0].min() if al[y].any() else -1 for y in rows], float)
        ok = left >= 0
        if ok.sum() > 10:
            lf = left.copy(); lf[~ok] = np.interp(np.nonzero(~ok)[0], np.nonzero(ok)[0], left[ok])
            k = 31; pad = np.pad(lf, k // 2, mode='edge')
            smooth = np.array([np.min(pad[i:i + k]) * 0.5 + np.mean(pad[i:i + k]) * 0.5 for i in range(len(lf))])
            for j, y in enumerate(rows):
                if not ok[j]: continue
                e = int(round(smooth[j]))
                for x in range(max(0, e), int(left[j])):
                    f[y, x, :3] = shade * (0.9 + 0.1 * ((x // 2 + y // 3) % 2)); f[y, x, 3] = 255; reg[y, x] = 'ceket'
        al = f[..., 3] > 0
    # saç: topuzu kes (Burak)
    if not LOOK['bun']:
        skin = (reg == 'ten') & (rel < 0.3)
        if skin.any():
            sx = np.nonzero(skin)[1]
            back = int(np.percentile(sx, 5)) - (30 if not front else 0)
            cut = (reg == 'sac') & (rel < 0.2)
            if front:
                cut &= (rel < 0.05)                       # önden: tepedeki topuz
            else:
                cut &= (np.arange(Wf)[None, :] < back)
            f[cut, 3] = 0; reg[cut] = ''
    # yeniden boyama
    rgb = f[..., :3].astype(float) / 255
    for r in ('sac', 'atki', 'ceket', 'pantolon', 'ten', 'bot', 'koyu'):
        tgt = LOOK.get(r)
        sel = (reg == r) & (f[..., 3] > 0)
        if r in ('atki', 'ceket'):  # baş hizasında yalnız gerçekten atkı/ceket renginde olanlar boyanır (kulak tenine sızmasın)
            hh = np.array(Image.fromarray(f[..., :3]).convert('HSV')).astype(float)
            Hd, Sd = hh[..., 0] / 255 * 360, hh[..., 1] / 255
            true_col = ((Hd < 12) | (Hd > 340)) & (Sd > 0.5) if r == 'atki' else (Hd > 22) & (Hd < 50) & (Sd > 0.55)
            sel &= (rel > 0.235) | true_col
        if r == 'ceket':  # yansıtıcı bant gri kalsın
            mx = rgb.max(-1); mn = rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3)
            sel &= ~((sat < 0.3) & (mx > 0.55))
        if tgt is None or not sel.any(): continue
        ref = np.median(rgb[sel], axis=0)
        rgb[sel] = recolor(rgb[sel], tgt, ref)
    # kontrast: türetilen renkler odanın mavi-grisine karışmasın (gölgeler derin, ışıklar parlak, renk canlı)
    cloth = np.isin(reg, ['ceket', 'atki', 'pantolon', 'sac', 'bot']) & (f[..., 3] > 0)
    if cloth.any():
        c = rgb[cloth]; mx = c.max(-1, keepdims=True); mn = c.min(-1, keepdims=True); mid = (mx + mn) / 2
        c = mid + (c - mid) * 1.15                                  # doygunluk
        lum = c.mean(-1, keepdims=True); c = c + (np.clip(0.5 + (lum - 0.5) * 1.22, 0, 1) - lum)  # değer S eğrisi
        rgb[cloth] = np.clip(c, 0, 1)
    f[..., :3] = np.clip(rgb * 255, 0, 255).astype(np.uint8)
    # yüz: göz, kulak ve çene yerleri (ten bölgesinden)
    face = (reg == 'ten') & (rel < 0.3)
    fy, fx = np.nonzero(face)
    if len(fy):
        fx_med = np.median(fx)
        ear = face & (np.arange(Wf)[None, :] < fx_med - (22 if not front else 999))
        frontface = face & ~ear
        ffy, ffx = np.nonzero(frontface)
        lum = f[..., :3].astype(float).mean(-1)
        # göz: yüzün üst yarısında, önde kalan en koyu küçük bölge
        top_y, bot_y = ffy.min(), ffy.max()
        eye_zone = np.zeros_like(face); eye_zone[int(top_y + (bot_y - top_y) * 0.25):int(top_y + (bot_y - top_y) * 0.55), :] = True
        cand = eye_zone & (lum < 70) & (f[..., 3] > 0) & (np.arange(Wf)[None, :] > fx_med - 5)
        ey_, ex_ = np.nonzero(cand)
        eye = (int(np.median(ey_)), int(np.median(ex_))) if len(ey_) else None
        if LOOK.get('beanie') is not None:
            # bere: saçın üst kısmı (alına kadar) örgü dokulu kubbe, alt kenarda kıvrık bant; berenin altı gri saç
            ty = int(top_y); yb = ty + 10
            hairm = (reg == 'sac') & (f[..., 3] > 0)
            hys = np.nonzero(hairm)[0]
            if len(hys):
                hy0 = hys.min(); B = LOOK['beanie'] * 255
                for y in range(hy0, yb + 1):
                    xs = np.nonzero(hairm[y] | ((reg[y] == 'ten') & (f[y, :, 3] > 0)))[0] if y > ty else np.nonzero(hairm[y])[0]
                    if not len(xs): continue
                    x0, x1 = xs.min(), xs.max()
                    if y > ty: x1 = min(x1, int(fx_med) + 14)          # alnın önü biraz açık kalsın
                    for x in range(x0, x1 + 1):
                        rib = 0.82 if (x // 3) % 2 == 0 else 1.0          # dikey örgü
                        top = 0.85 + 0.25 * min(1, (y - hy0) / 12)          # tepe daha koyu
                        band = 1.22 if y >= yb - 5 else 1.0                 # kıvrık kenar
                        f[y, x, :3] = np.clip(B * rib * top * band, 0, 255).astype(np.uint8); f[y, x, 3] = 255
                        reg[y, x] = 'bere'
                    f[y, x0, :3] = (f[y, x0, :3] * 0.6).astype(np.uint8)
                low = (reg == 'sac') & (f[..., 3] > 0) & (np.arange(Hh)[:, None] > ty + 34)   # atkıya düşen uzun saç → atkı
                if low.any():
                    rgb3 = f[..., :3].astype(float) / 255
                    rgb3[low] = recolor(rgb3[low], LOOK['atki'], np.median(rgb3[low], axis=0))
                    f[..., :3] = np.clip(rgb3 * 255, 0, 255).astype(np.uint8); reg[low] = 'atki'
                rest = (reg == 'sac') & (f[..., 3] > 0) & (np.arange(Hh)[:, None] > yb)
                if rest.any():
                    rgb2 = f[..., :3].astype(float) / 255
                    rgb2[rest] = recolor(rgb2[rest], LOOK['greyhair'], np.median(rgb2[rest], axis=0))
                    f[..., :3] = np.clip(rgb2 * 255, 0, 255).astype(np.uint8)
        if LOOK['stubble']:
            fb = min(bot_y, top_y + 55)   # el de 'ten' sayılabiliyor: yüz yüksekliği baş boyuyla sınırlı
            jaw = frontface & (np.arange(Hh)[:, None] > top_y + (fb - top_y) * 0.62) & (np.arange(Hh)[:, None] <= fb)
            jy, jx = np.nonzero(jaw)
            for y, x in zip(jy, jx):
                depth = (y - (top_y + (fb - top_y) * 0.62)) / max(1, (fb - top_y) * 0.38)
                if LOOK.get('beard') is not None and (depth > 0.2 or (x // 3 + y // 3) % 2 == 0):
                    k = f[y, x, :3].astype(float).mean() / 160
                    f[y, x, :3] = np.clip(LOOK['beard'] * 255 * (0.72 + 0.35 * k), 0, 255).astype(np.uint8)
                elif ((x // 3 + y // 3) % 2 == 0) or depth > 0.55:
                    if LOOK.get('beard') is not None:   # gri sakal: kumlu, derinleştikçe sık, tonu korunur
                        k = f[y, x, :3].astype(float).mean() / 160
                        f[y, x, :3] = np.clip(LOOK['beard'] * 255 * (0.75 + 0.35 * k), 0, 255).astype(np.uint8)
                    else:
                        f[y, x, :3] = (f[y, x, :3] * np.array([0.68, 0.68, 0.76])).astype(np.uint8)
        if LOOK.get('brows') and ear.any() and not front:
            # kaş: göz kulakla aynı hizada; yüzün önünden geriye
            ery = int(np.median(np.nonzero(ear)[0]))
            row = frontface[ery - 6]
            fxs = np.nonzero(row)[0]
            ey, ex = ery - 6, (int(fxs.max()) - 16 if len(fxs) else int(fx_med))
            for t in range(-14, 13):
                yy = ey - 13 - (1 if t > 4 else 0); xx = ex + t
                f[yy:yy + 4, xx, :3] = (22, 16, 14); f[yy:yy + 4, xx, 3] = 255
        if LOOK.get('earring') and ear.any():
            ry, rx = np.nonzero(ear); ly = ry.max(); lx = int(np.median(rx[ry > ly - 6]))
            for dy in range(0, 7):
                for dx in range(-3, 4):
                    if dx * dx + (dy - 3) ** 2 <= 9:
                        f[ly + 2 + dy, lx + dx, :3] = (232, 190, 90) if dy < 3 else (170, 120, 40); f[ly + 2 + dy, lx + dx, 3] = 255
        if LOOK.get('curls'):
            hy, hx = np.nonzero((reg == 'sac') & (f[..., 3] > 0))
            for y, x in zip(hy, hx):
                hsh = ((x * 73856093) ^ (y * 19349663)) & 1023   # düzensiz dağılım
                if hsh < 14 and x % 3 == 0 and y % 3 == 0:     # kıvrım: küçük parlak yay + altında gölge
                    f[y, x:x + 3, :3] = np.clip(f[y, x, :3].astype(int) + 42, 0, 255)
                    f[y + 1, x + 2:x + 4, :3] = (f[y + 1, x + 2, :3] * 0.6).astype(np.uint8)
        LOOK['_ear'] = (int(np.median(np.nonzero(ear)[0])), int(np.median(np.nonzero(ear)[1]))) if ear.any() else None
    # kulaklık: başın üstünden geçen bant + kulak üstünde yastık
    if LOOK['headset']:
        hair = (reg == 'sac') | ((reg == 'ten') & (rel < 0.3))
        hs = np.nonzero(hair)
        if len(hs[0]):
            hy0 = hs[0].min(); hx0, hx1 = np.percentile(hs[1], 10), np.percentile(hs[1], 90)
            cx = int((hx0 + hx1) / 2) - (0 if front else 6)
            band = np.array([40, 44, 50])
            for t in range(-26, 27):
                x = cx + t; y = int(hy0 + 3 + (t / 26) ** 2 * 20)
                if 0 <= x < Wf: f[y:y + 5, x, :3] = band + (25 if t < 0 else 0); f[y:y + 5, x, 3] = 255
            ex = cx - (0 if front else 4); ey = int(hy0 + 30)
            if LOOK.get('_ear') and not front: ey, ex = LOOK['_ear']; ey -= 2
            for dy in range(-11, 12):
                for dx in range(-9, 10):
                    if dx * dx / 81 + dy * dy / 121 <= 1:
                        c = np.array([30, 33, 38]) if dx * dx / 81 + dy * dy / 121 > 0.55 else np.array([58, 64, 72])
                        f[ey + dy, ex + dx, :3] = c; f[ey + dy, ex + dx, 3] = 255
            if front:
                f[ey - 11:ey + 12, cx + 26 - 9:cx + 26 + 10, :3] = f[ey - 11:ey + 12, ex - 9:ex + 10, :3]
    frames.append(f)

out = np.concatenate(frames, axis=1)
Image.fromarray(out, 'RGBA').save(f'{who}.png')
meta = dict(m); meta['anims'] = dict(m['anims'])
json.dump(meta, open(f'{who}.json', 'w'))
prev = Image.new('RGBA', (Wf * 6, Hh), (40, 46, 58, 255))
for i, fi in enumerate([0, 3, 8, 10, 12, 14]):
    prev.alpha_composite(Image.fromarray(frames[fi], 'RGBA'), (i * Wf, 0))
prev.convert('RGB').resize((Wf * 3, Hh // 2)).save(f'/home/claude/work/shots/{who}_onizleme.png')
print(who, 'ok')
