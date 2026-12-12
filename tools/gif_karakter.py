#!/usr/bin/env python3
"""Hazır yürüme + konuşma GIF'lerinden (mor/pembe perdeli) karakter şeridi üretir.

  python3 tools/gif_karakter.py <ad> <yurume.gif> <konusma.gif> [--konusma-adim 2] [--esik 80]
  ad: player selin burak elif hasan

Akış: gif_sayfa.py (perde + döngü bulma + sayfa) -> kareler.py + dolgu.py (karakter.py ile aynı hat)
-> serit_birlestir.py -> sprite_meta.json + assets/gorseller/<ad>.webp.
Eski şerit ilk çalıştırmada assets/gorseller/<ad>_eski.webp + meta karakterler.<ad>_eski olarak saklanır
(oyunda ?eski=1 ya da F8 ile karşılaştırma). Dönme/sırt/ön kareleri (GIF'te yok) eski şeritten alınır.

Şerit: yürüme (döngü, GIF kare sayısı) | boşta 2 | konuşma N | iş 2 (=boşta) | tutma | gösterme | ek kareler (eski)."""
import json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GORSEL = os.path.join(KOK, 'tools', 'gorsel')
META = os.path.join(KOK, 'assets', 'sprite_meta.json')
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, GORSEL)
import gif_sayfa as G


def calistir(*a, cwd=GORSEL):
    r = subprocess.run([sys.executable, *a], cwd=cwd, capture_output=True, text=True, encoding='utf-8')
    if r.returncode: print(r.stdout, r.stderr); sys.exit('HATA: ' + ' '.join(map(str, a[:2])))
    return r.stdout


def sakin_cift(fr, mk):
    """art arda en az değişen iki kare (ağız kapalı, sakin duruş): boşta karesi"""
    en = (9e9, 0)
    for i in range(len(fr) - 1):
        d = np.abs(fr[i] - fr[i + 1]).mean()
        if d < en[0]: en = (d, i)
    return en[1]


def main():
    a = sys.argv[1:]
    def opt(ad, v=None):
        if ad not in a: return v
        i = a.index(ad); x = a[i + 1]; del a[i:i + 2]; return x
    adim = int(opt('--konusma-adim', 2)); esik = opt('--esik', '80'); merdiven = opt('--merdiven')   # arkadan yürüme/merdiven inme GIF'i (anims.arka_yuru)
    if len(a) != 3: sys.exit(__doc__)
    ad, wg, kg = a[0], os.path.abspath(a[1]), os.path.abspath(a[2])
    gec = os.path.join(KOK, 'cikti', 'karakter', ad + '_gif'); os.makedirs(gec, exist_ok=True)
    meta_all = json.load(open(META, encoding='utf-8'))
    gor = os.path.join(KOK, 'assets', 'gorseller')

    # eski şerit yedeği (yalnız ilk sefer)
    ey, em = os.path.join(gor, ad + '_eski.webp'), meta_all['karakterler'].get(ad + '_eski')
    if not os.path.exists(ey):
        shutil.copyfile(os.path.join(gor, ad + '.webp'), ey)
        meta_all['karakterler'][ad + '_eski'] = json.loads(json.dumps(meta_all['karakterler'][ad]))
        if ad + '_eski' not in meta_all['sira']: meta_all['sira'].append(ad + '_eski')
    eski = meta_all['karakterler'][ad + '_eski']
    eimg = Image.open(ey).convert('RGBA')

    # 1. sayfalar
    ws = os.path.join(gec, 'yurume_sayfa.png'); ps = os.path.join(gec, 'poz_sayfa.png')
    out = calistir('gif_sayfa.py', wg, ws, '--dongu')
    wn = int([l for l in out.splitlines() if 'kare,' in l][0].split()[0]); print('yürüme:', out.strip().splitlines()[0], '->', wn, 'kare')
    kf = G.kareler_oku(kg); km = [G.govde(f) for f in kf]
    i0 = sakin_cift(kf, km)
    tk = list(range(0, len(kf), adim))
    sec = [i0, i0 + 1] + tk + [i0, i0]            # boşta2 | konuşma N | tutma | gösterme
    calistir('gif_sayfa.py', kg, ps, '--kare', ','.join(map(str, sec)))
    SL = 0
    if merdiven:
        ss = os.path.join(gec, 'merdiven_sayfa.png')
        out = calistir('gif_sayfa.py', os.path.abspath(merdiven), ss, '--dongu')
        SL = int([l for l in out.splitlines() if 'kare,' in l][0].split()[0]); print('arkadan yürüme:', out.strip().splitlines()[0], '->', SL, 'kare')
        a1, a2 = Image.open(ps).convert('RGB'), Image.open(ss).convert('RGB'); Hh = max(a1.height, a2.height)
        c = Image.new('RGB', (a1.width + a2.width, Hh), (255, 0, 255)); c.paste(a1, (0, Hh - a1.height)); c.paste(a2, (a1.width, Hh - a2.height)); c.save(ps)
    print(f'konuşma: sakin çift {i0},{i0 + 1}; konuşma kareleri {tk}')

    # 2. kareler + dolgu
    pre = {}
    for sayfa, on, n in ((ws, 'y', wn), (ps, 'p', len(sec) + SL)):
        o = os.path.join(gec, on)
        c = calistir('kareler.py', sayfa, o, str(n), '--anahtar', '#FF00FF', '--yontem', 'uzaklik', '--esik', esik)
        sat = [x for x in c.splitlines() if x.startswith('bulunan kare')][0]; print(on, sat)
        if 'UYARI' in c: sys.exit('kare sayısı tutmadı: ' + o)
        d = json.loads(calistir('dolgu.py', o + '.png', o + '.png', '--meta', o + '.json', '--json').splitlines()[-1])
        print(f'  dolgu: {sum(d["kareler"])} piksel, siluet farkı {d["siluet_farki"]}')
        pre[on] = o
    # yürüme 480 px
    wm = json.load(open(pre['y'] + '.json')); k = 480 / wm['h']
    if abs(k - 1) > 1e-3:
        im = Image.open(pre['y'] + '.png'); W = round(wm['w'] * k)
        o2 = Image.new('RGBA', (W * wm['frames'], 480), (0, 0, 0, 0))
        for i in range(wm['frames']):
            o2.paste(im.crop((i * wm['w'], 0, (i + 1) * wm['w'], wm['h'])).resize((W, 480), Image.LANCZOS), (i * W, 0))
        o2.save(pre['y'] + '.png')
        wm.update(w=W, h=480, pivotX=round(wm['pivotX'] * k), heights=[round(h * k) for h in wm['heights']]); json.dump(wm, open(pre['y'] + '.json', 'w'))
    s_on = os.path.join(gec, 'serit')
    calistir('serit_birlestir.py', pre['y'], pre['p'], s_on, str(int(round(eski.get('heightU', 52)))))
    yn = json.load(open(s_on + '.json')); serit = Image.open(s_on + '.png').convert('RGBA')
    nW, nH, nP = yn['w'], yn['h'], yn['pivotX']
    n = wn; T = len(tk)
    # 3. animasyonlar
    pp = list(range(n + 2 + 0, n + 2 + T))          # konuşma kareleri
    anims = {'walk': list(range(n)), 'idle': [n, n, n, n + 1, n, n, n + 1, n + 1],
             'talk': pp + pp[-2:0:-1], 'work': [n, n + 1], 'hold': [n + 2 + T], 'point': [n + 3 + T], 'cross': [n]}
    fps = {'walk': round(n * 1.3, 1), 'idle': 2.2, 'talk': 5, 'work': 2.2, 'hold': 2.2, 'point': 2.2, 'cross': 2.2}
    nf = n + 4 + T
    if SL:
        anims['arka_yuru'] = list(range(nf, nf + SL)); fps['arka_yuru'] = round(SL * 1.3, 1); nf += SL
    # 4. eski şeritten ek kareler (dönme, sırt, ön, uyku, merdiven)
    ana = {'walk', 'idle', 'talk', 'work', 'hold', 'point', 'cross'}
    if ad == 'player': ana -= {'work', 'hold', 'point'}      # Aday: tutma/gösterme/iş pozları GIF'te yok, eski kareler (karar 2026-12-12); diğerlerinde eski poz karıştırılmaz (görünüş değişir)
    ek = {a: v for a, v in eski['anims'].items() if a not in ana}
    kopya = {}
    for a_, idx in ek.items():
        yer = []
        for i in idx:
            if i not in kopya: kopya[i] = nf + len(kopya)
            yer.append(kopya[i])
        anims[a_] = yer; fps[a_] = eski['animFps'].get(a_, 2.2)
    toplam = nf + len(kopya)
    s2 = Image.new('RGBA', (nW * toplam, nH), (0, 0, 0, 0)); s2.paste(serit, (0, 0))
    kk = nH / eski['h']
    for i, j in kopya.items():
        f = eimg.crop((i * eski['w'], 0, (i + 1) * eski['w'], eski['h'])).resize((round(eski['w'] * kk), nH), Image.LANCZOS)
        c = Image.new('RGBA', (nW, nH), (0, 0, 0, 0)); c.paste(f, (nP - round(eski['pivotX'] * kk), 0), f); s2.paste(c, (j * nW, 0))
    m = dict(eski); m.update(frames=toplam, w=nW, h=nH, pivotX=nP, anims=anims, animFps=fps)
    s2.save(os.path.join(gor, ad + '.webp'), 'WEBP', lossless=True, quality=100, method=6)
    meta_all['karakterler'][ad] = m
    json.dump(meta_all, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(calistir(os.path.join(KOK, 'tools', 'gorselleri_gom.py'), cwd=KOK).strip())
    print(f'{ad}: {toplam} kare, {nW}x{nH}, yürüme {n} kare (fps {fps["walk"]}), konuşma {T} kare. Sıradaki: npm run test:ayak -- {ad}')


if __name__ == '__main__':
    main()
