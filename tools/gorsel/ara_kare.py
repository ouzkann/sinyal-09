#!/usr/bin/env python3
"""Yürüme döngüsüne ara kare üretir (optik akışla), kare sayısını ikiye katlar: 10 → 20.

  python tools/gorsel/ara_kare.py <ad> [--deneme]      (assets/gorseller/<ad>.webp + sprite_meta.json yerinde güncellenir)

Her ardışık yürüme karesi çifti (döngü kapanışı dahil) arasında ortadaki kare: A→B ve B→A yoğun optik akış
(Farnebäck), ara kare A'yı ve B'yi yarım akış kadar birbirine doğru çekip karıştırır (alfa ile birlikte, sonra
kesinleştirilir). Yeni kareler şeridin sonuna eklenir (var olan kare numaraları değişmez); `anims.walk` iç içe dizilir,
`animFps.walk` ikiye katlanır (gerçek hız aynı). Bayrak: sprite_meta.json `karakterler.<ad>.araKare = true`; ikinci
çalıştırma bir şey yapmaz. Hat (tools/karakter.py) şeridi yeniden kurarsa bayrak kalkar, bu betik yeniden çalıştırılır."""
import json, os, sys
import numpy as np
import cv2
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
META = os.path.join(KOK, 'assets', 'sprite_meta.json')


def ara(a, b):
    """a, b: RGBA uint8 (h, w, 4). Döner: orta kare RGBA uint8."""
    def on(x):   # alfa ile ağırlıklı renk (kenarda perde/siyah sızmasın)
        f = x.astype(np.float32); f[..., :3] *= f[..., 3:4] / 255.0; return f
    pa, pb = on(a), on(b)
    ga = cv2.cvtColor(np.clip(pa[..., :3], 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    gb = cv2.cvtColor(np.clip(pb[..., :3], 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
    # alfa da akışa girsin: silüet hareketi renkten güçlü izlensin
    ga = cv2.addWeighted(ga, 0.5, a[..., 3], 0.5, 0); gb = cv2.addWeighted(gb, 0.5, b[..., 3], 0.5, 0)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    fab = dis.calc(ga, gb, None)      # a → b
    fba = dis.calc(gb, ga, None)      # b → a
    h, w = ga.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # ara karedeki piksel x: a'da x - 0.5*fab(x) (yaklaşık), b'de x - 0.5*fba(x)
    ma = cv2.remap(pa, xx - 0.5 * fab[..., 0], yy - 0.5 * fab[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    mb = cv2.remap(pb, xx - 0.5 * fba[..., 0], yy - 0.5 * fba[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    m = 0.5 * ma + 0.5 * mb
    al = m[..., 3]
    out = np.zeros_like(m)
    ok = al > 120                                   # kesin silüet
    out[..., :3][ok] = m[..., :3][ok] / (al[ok, None] / 255.0)
    out[..., 3] = np.where(ok, 255, 0)
    return np.clip(out, 0, 255).astype(np.uint8)


def uret(serit, m):
    """serit: PIL RGBA şerit, m: karakter meta'sı. Döner: (yeni şerit, yeni meta). Yürüme kareleri anims.walk'tan."""
    w, h, n = m['w'], m['h'], m['frames']
    walk = m['anims']['walk']
    fr = lambda i: np.array(serit.crop((i * w, 0, (i + 1) * w, h)).convert('RGBA'))
    yeni = []
    for k, i in enumerate(walk):
        j = walk[(k + 1) % len(walk)]
        yeni.append(ara(fr(i), fr(j)))
    out = Image.new('RGBA', (w * (n + len(yeni)), h), (0, 0, 0, 0)); out.paste(serit, (0, 0))
    for k, f in enumerate(yeni): out.paste(Image.fromarray(f), ((n + k) * w, 0))
    m2 = json.loads(json.dumps(m)); m2['frames'] = n + len(yeni)
    iç = []
    for k, i in enumerate(walk): iç += [i, n + k]
    m2['anims']['walk'] = iç
    m2['animFps']['walk'] = round(m['animFps']['walk'] * 2, 2)
    m2['araKare'] = True
    return out, m2


def main():
    a = sys.argv[1:]; deneme = '--deneme' in a
    ad = [x for x in a if not x.startswith('--')][0]
    M = json.load(open(META, encoding='utf-8')); m = M['karakterler'][ad]
    if m.get('araKare'): print(f'{ad}: ara kare zaten var'); return
    yol = os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')
    serit = Image.open(yol).convert('RGBA')
    out, m2 = uret(serit, m)
    if deneme:
        os.makedirs(os.path.join(KOK, 'cikti', 'karakter'), exist_ok=True)
        out.save(os.path.join(KOK, 'cikti', 'karakter', ad + '_ara.png')); print(f'{ad}: deneme, cikti/karakter/{ad}_ara.png'); return
    out.save(yol, 'WEBP', lossless=True, quality=100, method=6)
    M['karakterler'][ad] = m2
    json.dump(M, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{ad}: {m["frames"]} → {m2["frames"]} kare, yürüme {len(m2["anims"]["walk"])} kare @ {m2["animFps"]["walk"]} kare/sn')


if __name__ == '__main__':
    main()
