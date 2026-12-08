#!/usr/bin/env python3
"""Karakterin 360° dönüş sayfasından (kareler.py çıktısı) 5 görünümü şeride ekler.

  python tools/gorsel/donus_ekle.py <ad> <kareler_oneki> <ön,34,yan,arka34,arka> [--deneme]

Görünümler (hepsi sağa dönük kabul edilir, sola dönüş yatay aynalamayla): on (önden), on34 (ön 3/4), yan (profil),
arka34 (arka 3/4), arka (sırttan). Kare numaraları kareler.py şeridindeki sırayla verilir.
- Ölçek: şeritteki duruş karesinin (anims.idle[0]) silüet boyuna, dönüş sayfasındaki `yan` karenin silüet boyu eşitlenir;
  beş kare aynı oranla küçülür (görünümler arası boy farkı korunur). Ayak ortası şeridin pivotX'ine, taban alta hizalanır.
- Kareler şeridin sonuna eklenir; sprite_meta.json `anims`'a on/on34/yan/arka34/arka (tek kare) ve `donus: true` yazılır.
- Kullanım yeri: view/2d/world/entities.js (Actor.poz: dönüş geçişi, merdivende arka/ön görünüm). Ana karakterle aynı çizim
  hattından (aynı ton, çözünürlük, kontur) geçtikleri için view/2d/art/backs.js'teki elle çizilen sırt/ön kareler yerine geçer."""
import json, os, sys
import numpy as np
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
META = os.path.join(KOK, 'assets', 'sprite_meta.json')
sys.path.insert(0, os.path.join(KOK, 'tools'))
from karakter import kenar_arindir   # perde yeşili kalıntısı (Burak gibi limon giysi için --yesil-koru)
AD = ['on', 'on34', 'yan', 'arka34', 'arka']


def kutu(im):
    a = np.array(im)[..., 3] > 40
    ys, xs = np.nonzero(a)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def ayak_x(im):
    a = np.array(im)[..., 3] > 40
    ys = np.nonzero(a.any(axis=1))[0]
    alt = a[max(ys.min(), ys.max() - 14):ys.max() + 1]
    return float(np.nonzero(alt)[1].mean())


def ince(ad, on, spec):
    """İnce dönüş: ön (0°) → profil (90°) arası N kare (d0..dN-1), `ön,...,profil`; '12m' = 12. karenin yatay aynası.
    Son kare profildir: anims.yan ona taşınır. Dönüş geçişi (Actor.poz) d0..dN-1 dizisini kullanır."""
    M = json.load(open(META, encoding='utf-8')); m = M['karakterler'][ad]
    if m['anims'].get('d0'): print(f'{ad}: ince dönüş zaten var'); return
    yol = os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')
    serit = Image.open(yol).convert('RGBA'); w, h, n = m['w'], m['h'], m['frames']
    idle = serit.crop((m['anims']['idle'][0] * w, 0, (m['anims']['idle'][0] + 1) * w, h))
    x0, y0, x1, y1 = kutu(idle); hedef = y1 - y0
    dm = json.load(open(on + '.json')); ds = Image.open(on + '.png').convert('RGBA'); dw, dh = dm['w'], dm['h']
    fr = []
    for t in spec.split(','):
        f = ds.crop((int(t.rstrip('m')) * dw, 0, (int(t.rstrip('m')) + 1) * dw, dh))
        fr.append(f.transpose(Image.FLIP_LEFT_RIGHT) if t.endswith('m') else f)
    bx0, by0, bx1, by1 = kutu(fr[-1]); k = hedef / (by1 - by0)
    yeni = []
    for f in fr:
        ax = ayak_x(f); a0, b0, a1, b1 = kutu(f)
        c = f.crop((a0, b0, a1, b1)); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
        out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        out.alpha_composite(c, (m['pivotX'] - round((ax - a0) * k), h - c.height - (h - y1)))
        yeni.append(out if '--yesil-koru' in sys.argv else kenar_arindir(out))
    s2 = Image.new('RGBA', (w * (n + len(yeni)), h), (0, 0, 0, 0)); s2.paste(serit, (0, 0))
    for j, f in enumerate(yeni): s2.paste(f, ((n + j) * w, 0))
    m2 = json.loads(json.dumps(m)); m2['frames'] = n + len(yeni)
    for j in range(len(yeni)): m2['anims']['d%d' % j] = [n + j]; m2['animFps']['d%d' % j] = 2.2
    m2['anims']['yan'] = [n + len(yeni) - 1]
    s2.save(yol, 'WEBP', lossless=True, quality=100, method=6)
    M['karakterler'][ad] = m2
    json.dump(M, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{ad}: ince dönüş {len(yeni)} kare, ölçek {k:.3f}')


def main():
    if '--ince' in sys.argv:
        i = sys.argv.index('--ince'); a = [x for x in sys.argv[1:] if not x.startswith('--')]
        return ince(a[0], a[1], sys.argv[i + 1] if sys.argv[i + 1] != a[0] else a[2])
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    deneme = '--deneme' in sys.argv
    ad, on, sec = args[0], args[1], [int(x) for x in args[2].split(',')]
    assert len(sec) == 5
    M = json.load(open(META, encoding='utf-8')); m = M['karakterler'][ad]
    if m.get('donus'): print(f'{ad}: dönüş kareleri zaten var'); return
    yol = os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')
    serit = Image.open(yol).convert('RGBA'); w, h, n = m['w'], m['h'], m['frames']
    idle = serit.crop((m['anims']['idle'][0] * w, 0, (m['anims']['idle'][0] + 1) * w, h))
    x0, y0, x1, y1 = kutu(idle); hedef = y1 - y0
    dm = json.load(open(on + '.json')); ds = Image.open(on + '.png').convert('RGBA'); dw, dh = dm['w'], dm['h']
    fr = [ds.crop((i * dw, 0, (i + 1) * dw, dh)) for i in sec]
    bx0, by0, bx1, by1 = kutu(fr[2]); k = hedef / (by1 - by0)
    yeni = []
    for f in fr:
        ax = ayak_x(f); a0, b0, a1, b1 = kutu(f)
        c = f.crop((a0, b0, a1, b1)); c = c.resize((max(1, round(c.width * k)), max(1, round(c.height * k))), Image.LANCZOS)
        out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        px = m['pivotX'] - round((ax - a0) * k)
        out.alpha_composite(c, (px, h - c.height - (h - y1)))   # tabanı duruş karesinin tabanına hizala
        yeni.append(out if '--yesil-koru' in sys.argv else kenar_arindir(out))
    s2 = Image.new('RGBA', (w * (n + 5), h), (0, 0, 0, 0)); s2.paste(serit, (0, 0))
    for j, f in enumerate(yeni): s2.paste(f, ((n + j) * w, 0))
    m2 = json.loads(json.dumps(m)); m2['frames'] = n + 5; m2['donus'] = True
    for j, a in enumerate(AD): m2['anims'][a] = [n + j]; m2['animFps'][a] = 2.2
    if deneme:
        s2.save(os.path.join(KOK, 'cikti', 'karakter', ad + '_donus.png')); print(f'{ad}: deneme (ölçek {k:.3f})'); return
    s2.save(yol, 'WEBP', lossless=True, quality=100, method=6)
    M['karakterler'][ad] = m2
    json.dump(M, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'{ad}: {n} → {n + 5} kare, ölçek {k:.3f}')


if __name__ == '__main__':
    main()
