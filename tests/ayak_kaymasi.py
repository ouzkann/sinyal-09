"""Yürüme döngüsünde ayak kayması (tarayıcısız): python tests/ayak_kaymasi.py [ad] [--git REF] [--hiz U]
(npm run test:ayak; hız varsayılanı oyuncuda 54, diğer karakterlerde 44 birim/sn, view/2d/world/entities.js)

Yere basan ayak, karakter ilerlerken dünyada yerinde durmalı. Ölçü: ADIM UZUNLUĞU.
- Her yürüme karesinde zemin bandı (karenin alt %2'si) içindeki opak pikseller kümelenir (ayaklar).
- İki ayağın yere değdiği karede (çift destek) ayaklar arası uzaklık adım uzunluğudur; döngüsel olarak
  ardışık çift destek kareleri tek basış olayıdır, her olaydan en büyüğü alınır (bir döngüde iki olay).
- Döngüye uyan hız = (adım1 + adım2) / döngü süresi. Oyundaki hız (Player.speed, 54 birim/sn) bundan farklıysa
  basan ayak kayar: kare başına ortalama kayma = |54 - uyan hız| / fps (oyun birimi = oyunda piksel).
Ayrıntı (bilgi, karar ölçüsü değil): ardışık karelerde x aralığı örtüşen ayak çiftlerinden en çok geri
gideni basan ayak sayılır; beklenen -hız/fps. Arka ayak parmak ucuna kalkınca bandın dışına çıkabildiği
için bu kare kare ölçü gürültülüdür.
--git REF: assets/gorseller/<ad>.webp ve sprite_meta.json'u o committen okur (önce/sonra karşılaştırması).
Başarısızlık: kare başına ortalama kayma 1 birimi aşarsa (oyunda 1 pikselden fazla kayan ayak göze batar)."""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIZ = 54.0                                   # Player.speed; NPC'ler (Actor) 44
sys.stdout.reconfigure(encoding='utf-8')


def oku(ad, ref):
    if ref:
        g = lambda p: subprocess.run(['git', 'show', f'{ref}:{p}'], cwd=KOK, capture_output=True, check=True).stdout
        meta = json.loads(g('assets/sprite_meta.json'))['karakterler'][ad]
        img = Image.open(io.BytesIO(g(f'assets/gorseller/{ad}.webp')))
    else:
        meta = json.load(open(os.path.join(KOK, 'assets', 'sprite_meta.json'), encoding='utf-8'))['karakterler'][ad]
        img = Image.open(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp'))
    return meta, np.array(img.convert('RGBA'))[..., 3] > 127


def ayaklar(m):
    """Zemin bandındaki opak kümeler: [(x_merkez, x0, x1)] şerit pikseli."""
    H = m.shape[0]; ys, xs = np.nonzero(m)
    if not len(ys): return []
    taban = ys.max(); bant = m[max(0, taban - int(H * 0.02)):taban + 1]
    sut = bant.any(0); lab, n = nd.label(sut)
    return [((np.nonzero(lab == i)[0]).mean(), *np.nonzero(lab == i)[0][[0, -1]]) for i in range(1, n + 1)
            if (lab == i).sum() >= 4]


def olc(ad, ref=None):
    meta, a = oku(ad, ref)
    walk = meta['anims']['walk']; fps = (meta.get('animFps') or {}).get('walk', meta.get('fps', 9))
    w, H = meta['w'], meta['h']
    hU = (meta.get('gorunum') or {}).get('h', meta.get('heightU', 52))
    k = hU / H                                       # şerit pikseli -> oyun birimi
    n = len(walk); dongu = n / fps; beklenen = -HIZ / fps
    A = [ayaklar(a[:, i * w:(i + 1) * w]) for i in walk]
    cift = [float((max(c[0] for c in f) - min(c[0] for c in f)) * k) if len(f) >= 2 else 0.0 for f in A]
    # çift destek olayları: döngüsel olarak ardışık çift destek kareleri bir olaydır (9. ve 0. kare aynı basış)
    bas = next((i for i in range(n) if cift[i] == 0.0), 0)
    olaylar, cur = [], []
    for j in range(1, n + 1):
        i = (bas + j) % n
        if cift[i] > 0: cur.append(cift[i])
        elif cur: olaylar.append(max(cur)); cur = []
    if cur: olaylar.append(max(cur))
    adimlar = sorted(olaylar, reverse=True)[:2]
    uyan = sum(adimlar) / dongu
    gec = []
    for j in range(n):
        on, son = A[j], A[(j + 1) % n]
        dxs = [(c2[0] - c1[0]) * k for c1 in on for c2 in son if c1[1] <= c2[2] and c2[1] <= c1[2]]
        gec.append(round(float(min(dxs)), 1) if dxs else None)
    return dict(ad=ad, ref=ref or 'çalışma alanı', kare=n, fps=fps, dongu=dongu, beklenen=beklenen,
                cift=[round(x, 1) for x in cift], adimlar=[round(x, 1) for x in adimlar], uyan=uyan,
                kayma=abs(HIZ - uyan) / fps, kayma_yuzde=(HIZ - uyan) / HIZ * 100, gec=gec)


def yaz(r):
    print(f'{r["ad"]} ({r["ref"]}): walk {r["kare"]} kare @ {r["fps"]} kare/sn, döngü {r["dongu"]:.2f} sn, oyundaki hız {HIZ:.0f} birim/sn')
    print(f'  çift destek ayak arası (birim, kare kare): {r["cift"]}')
    print(f'  adım uzunlukları {r["adimlar"]} birim -> döngüye uyan hız {r["uyan"]:.1f} birim/sn '
          f'({r["kayma_yuzde"]:+.0f}%: {"ayak geri kayar" if r["kayma_yuzde"] > 0 else "ayak öne kayar"})')
    print(f'  kare başına ortalama kayma {r["kayma"]:.2f} birim (oyunda piksel)')
    print(f'  ayrıntı: basan ayak kare kare (beklenen {r["beklenen"]:+.2f}): {r["gec"]}')


def main():
    global HIZ
    args = sys.argv[1:]; ref = None; hiz = None
    if '--git' in args: i = args.index('--git'); ref = args[i + 1]; del args[i:i + 2]
    if '--hiz' in args: i = args.index('--hiz'); hiz = float(args[i + 1]); del args[i:i + 2]
    ad = args[0] if args else 'player'
    HIZ = hiz or (54.0 if ad == 'player' else 44.0)
    r = olc(ad, ref); yaz(r)
    if not (r['kayma'] <= 1.0): print('HATA: kare başına ortalama kayma 1 birimi aşıyor'); sys.exit(1)
    print('tamam')


if __name__ == '__main__':
    main()
