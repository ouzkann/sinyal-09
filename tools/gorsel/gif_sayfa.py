#!/usr/bin/env python3
"""Oğuzkan'ın hazır animasyon GIF'lerini (mor-pembe perdeli) kareler.py'nin okuyacağı yan yana sayfaya çevirir.

Kullanım: python3 gif_sayfa.py GIF CIKTI.png [--dongu | --kare 0,2,4 | --adim 2 --say 15] [--boy 400]
  --dongu    yürüme: GIF video gibi kesilmiş; en iyi kapanan döngüyü (başlangıç + uzunluk) siluet farkına bakarak bulur
  --kare     elle kare seçimi; --adim/--say: her adım karede bir, say kare (konuşma)
  --boy      sayfadaki karakter boyu (kare yüksekliği); GIF'in kendi ortanca karakter boyu buna ölçeklenir
Perde ölçüsü: R ve B yüksek, G düşük, R~B (gölge de mor: perdeyle gider; ayak gölgesini oyun kendi çizer).
Çıktının ilk satırı JSON: seçilen kareler."""
import sys, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def kareler_oku(yol):
    im = Image.open(yol); out = []
    for i in range(im.n_frames):
        im.seek(i); out.append(np.asarray(im.convert('RGB')).astype(int))
    return out


def perde_mi(a):
    """Perde rengi GIF'e göre değişir (mor, sıcak pembe): kenar ortancasına RGB uzaklığı ya da aynı renk yönünde koyu ton (gölge)"""
    kenar = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); bg = np.median(kenar, 0)
    d = np.sqrt(((a - bg) ** 2).sum(-1))
    n = np.sqrt((a ** 2).sum(-1)) + 1e-6
    cos = (a * bg).sum(-1) / (n * np.linalg.norm(bg))
    return (d < 80) | ((cos > 0.993) & (n > 50) & (n < np.linalg.norm(bg) * 1.1))


def govde(a):
    """perde dışı en büyük bağlı bileşen (JPEG gürültüsü ve serpinti atılır) + 1 piksel kenar kırp"""
    m = ~perde_mi(a)
    lab, n = ndi.label(m)
    if n == 0: return m
    sz = ndi.sum(m, lab, range(1, n + 1)); k = int(np.argmax(sz)) + 1
    m = lab == k
    m = ndi.binary_fill_holes(m) & ~perde_mi(a) | m
    # kenar: perdeye değen, pembemsi (R,B>G) pikselleri at
    kenar = m & ~ndi.binary_erosion(m, iterations=1)
    bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0); n = np.sqrt((a ** 2).sum(-1)) + 1e-6
    pembe = ((a * bg).sum(-1) / (n * np.linalg.norm(bg)) > 0.97) & (n > 50)
    return m & ~(kenar & pembe)


def dongu_bul(maskeler, alt=12, ust=20):
    def norm(m):
        ys, xs = np.nonzero(m); m = m[ys.min():ys.max() + 1]; xs = np.nonzero(m.any(0))[0]
        cx = int(np.nonzero(m)[1].mean()); return m, cx
    N = len(maskeler); en = (9e9, 0, 0)
    ozet = []
    for m in maskeler:
        ys, xs = np.nonzero(m); ozet.append((ys.min(), ys.max(), xs.mean()))
    def fark(i, j):
        a, b = maskeler[i], maskeler[j]
        dy = ozet[j][1] - ozet[i][1]; dx = int(round(ozet[j][2] - ozet[i][2]))
        b2 = np.roll(np.roll(b, -dy, 0), -dx, 1)
        return (a ^ b2).sum() / max(a.sum(), 1)
    for L in range(alt, ust + 1):
        for s in range(0, N - L):
            if s + L + 1 >= N: continue
            e = (fark(s, s + L) + fark(s + 1, s + L + 1)) / 2
            if e < en[0]: en = (e, s, L)
    return en


def main():
    a = sys.argv[1:]
    def opt(ad, v=None):
        if ad not in a: return v
        i = a.index(ad); x = a[i + 1]; del a[i:i + 2]; return x
    dongu = '--dongu' in a
    if dongu: a.remove('--dongu')
    kare = opt('--kare'); adim = int(opt('--adim', 1)); say = opt('--say'); boy = int(opt('--boy', 400))
    gif, cikti = a[0], a[1]
    fr = kareler_oku(gif); mk = [govde(f) for f in fr]
    if dongu:
        e, s, L = dongu_bul(mk); sec = list(range(s, s + L))
        print(json.dumps({'baslangic': s, 'uzunluk': L, 'hata': round(float(e), 3)}))
    elif kare: sec = [int(x) for x in kare.split(',')]
    else:
        sec = list(range(0, len(fr), adim))
        if say: sec = sec[:int(say)]
        print(json.dumps({'kareler': sec}))
    # ölçek: seçili karelerin ortanca boyu -> boy
    hs = []
    for i in sec:
        ys, _ = np.nonzero(mk[i]); hs.append(ys.max() - ys.min() + 1)
    k = boy / float(np.median(hs))
    KEY = np.array([255, 0, 255], np.uint8)
    parca = []
    for i in sec:
        ys, xs = np.nonzero(mk[i]); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        rgba = np.zeros(fr[i].shape[:2] + (4,), np.uint8)
        rgba[..., :3] = fr[i]; rgba[..., 3] = mk[i] * 255
        c = Image.fromarray(rgba[y0:y1, x0:x1]); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
        arr = np.array(c); al = arr[..., 3] > 128
        sol = np.zeros(arr.shape[:2] + (3,), np.uint8); sol[:] = KEY; sol[al] = arr[..., :3][al]
        parca.append(Image.fromarray(sol))
    Hh = max(p.height for p in parca) + 16; GAP = 24
    W = sum(p.width + GAP for p in parca) + GAP
    sayfa = Image.new('RGB', (W, Hh), (255, 0, 255)); x = GAP
    for p in parca:
        sayfa.paste(p, (x, Hh - 8 - p.height)); x += p.width + GAP   # ayak tabanı ortak
    sayfa.save(cikti)
    print(f'{len(sec)} kare, ölçek {k:.2f}, sayfa {sayfa.size}')


if __name__ == '__main__': main()
