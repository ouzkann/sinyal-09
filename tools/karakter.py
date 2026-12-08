#!/usr/bin/env python3
"""Yeni yürüme + poz sayfasından bir karakteri tek komutla yeniler.

  npm run karakter -- <ad> <yurume.png> <poz.png> [seçenekler]
  python tools/karakter.py elif gemini_yurume.png gemini_poz.png --anahtar #FF00FF

Seçenekler
  --anahtar #00FF00   zemin (perde) rengi. Varsayılan yeşil; yeşil giysili karakterde (Burak) #FF00FF
  --yontem uzaklik    perde ayıklama: uzaklik (varsayılan; perde rengine RGB uzaklığı, limon ceketi korur)
                      ya da oran (eski yeşil kuralı)
  --esik 80           uzaklık eşiği
  --delik-yok         perde sonrası kapalı delik doldurmayı (tools/gorsel/dolgu.py) kapatır
  --tum-delikler      temiz perde görünen kapalı açıklıkları da (bacak arası) doldur
  --deneme            oyuna dokunmaz: yalnız tezgahta (tools/karakter_tezgahi.html) önizleme için
                      cikti/karakter/onizleme.js yazar
  --yurume-kare N     yürüme sayfasında beklenen kare sayısı (varsayılan 8)
  --poz-kare N        poz sayfasında beklenen kare sayısı (varsayılan 8: duruş 2, konuşma 2, iş 2, tutma, gösterme)
  --poz-sec 0,2,2,3,4,5,4,8  poz sayfasında kare sayısı 8'den fazlaysa (ör. 10 duruş karesi) hatta girecek 8 kareyi sırayla seç:
                      idle 2, konuşma 2, iş 2, tutma 1, gösterme 1 (aynı kare iki kez seçilebilir; `--poz-kare` sayfadaki toplam)
  --yesil-koru        kenar yeşili arındırmayı kapat (yeşil/limon giysili karakter: Burak)
  --zorla             beklenen kare sayısı tutmasa da devam et (varsayılan: --deneme dışında durur)
  --boy U             yeni karakterde oyundaki birim boy (var olan karakterde sprite_meta'daki gorunum.h korunur)

Adımlar (alttaki betikler: tools/gorsel/kareler.py, serit_birlestir.py, gorselleri_gom.py)
  1. kareler.py: perdeyi saydamlaştırır, kareleri ayırır, ayak tabanına hizalar (yürüme ve poz ayrı)
  1b. dolgu.py: kapalı saydam delikleri (dış perdeye bağlı olmayan) komşu ortalamasıyla doldurur; kare
     genişliği kareler.py'nin meta'sından. Kare başına doldurulan piksel yazılır; kare alanının %1'ini
     aşan kare için UYARI (büyük ihtimalle bozuk kare). Dış siluet değişirse durur. İçinden temiz perde
     görünen kapalı delik (botlar değince kapanan bacak arası) gerçek açıklıktır, doldurulmaz, sayısı yazılır.
  2. yürüme şeridi 480 px boya getirilir (bütün şeritler aynı boyda)
  3. serit_birlestir.py: yürüme + poz tek şerit, poz kareleri ayağa hizalı
  4. sprite_meta.json: kare sayısı aynıysa eski anims/animFps/gorunum korunur; değiştiyse varsayılan
     anims yazılır (uyarı verir). Eski şeritte olup yeni sayfada olmayan ek kareler (Burak'ın uyku karesi)
     eski şeritten alınıp sona eklenir, numaraları değişmez.
  5. assets/gorseller/<ad>.webp (kayıpsız), sayfalar assets/kaynak/<ad>_{yurume,poz}_sayfa.png (sayfa zaten
     assets/kaynak/ içindeyse kopyalanmaz), gom
Sonra: tezgahta bak (tools/karakter_tezgahi.html), npm test, npm run test:gorsel (karakter değiştiyse
referans bilerek güncellenir: --guncelle)."""
import base64, io, json, os, shutil, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GORSEL = os.path.join(KOK, 'tools', 'gorsel')
META = os.path.join(KOK, 'assets', 'sprite_meta.json')
STD_H = 480
sys.stdout.reconfigure(encoding='utf-8')


def secenek(args, ad, varsayilan=None, bayrak=False):
    if ad not in args: return varsayilan
    i = args.index(ad)
    if bayrak: del args[i]; return True
    v = args[i + 1]; del args[i:i + 2]; return v


def calistir(*a):
    r = subprocess.run([sys.executable, *a], cwd=GORSEL, capture_output=True, text=True, encoding='utf-8')
    if r.returncode: print(r.stdout, r.stderr); sys.exit('HATA: ' + ' '.join(a[:1]))
    return r.stdout


def kenar_arindir(img):
    """Silüetin dış 2 pikselinde kalan perde yeşili kalıntısını (JPEG renk alt örneklemesi) gri tona çeker:
    yeşil fazlası (g - max(r,b)) 28'i aşan kenar pikselinin yeşili max(r,b)+8'e iner; iç pikselde yalnız perde gibi canlı yeşil (fazla > 70, g > 150) arındırılır, giysinin kendi yeşili değişmez."""
    a = np.array(img.convert('RGBA')); al = a[..., 3] > 0
    kenar = al & ~ndi.binary_erosion(al, iterations=2)
    r, g, b = (a[..., i].astype(int) for i in range(3)); mx = np.maximum(r, b)
    m = (kenar & (g - mx > 28)) | ((g - mx > 70) & (g > 150) & al)   # canlı perde yeşili her yerde (kulak, tokalar); giysi yeşilleri bu kadar canlı değil
    a[..., 1][m] = np.minimum(g, mx + 8)[m].astype(np.uint8)
    print(f'kenar yeşili arındırıldı: {int(m.sum())} piksel')
    return Image.fromarray(a)


def main():
    args = sys.argv[1:]
    anahtar = secenek(args, '--anahtar', '#00FF00')
    yontem = secenek(args, '--yontem', 'uzaklik'); esik = secenek(args, '--esik', '80')
    delik_yok = secenek(args, '--delik-yok', bayrak=True)
    tum_delikler = secenek(args, '--tum-delikler', bayrak=True)
    deneme = secenek(args, '--deneme', bayrak=True)
    zorla = secenek(args, '--zorla', bayrak=True)
    wk = int(secenek(args, '--yurume-kare', 8)); pk = int(secenek(args, '--poz-kare', 8))
    boy = secenek(args, '--boy')
    yesil_koru = secenek(args, '--yesil-koru', bayrak=True)
    poz_sec = secenek(args, '--poz-sec')
    poz_sec = [int(x) for x in poz_sec.split(',')] if poz_sec else None
    if len(args) != 3: sys.exit(__doc__)
    ad, yurume, poz = args[0], os.path.abspath(args[1]), os.path.abspath(args[2])
    for f in (yurume, poz):
        if not os.path.exists(f): sys.exit('dosya yok: ' + f)
    gec = os.path.join(KOK, 'cikti', 'karakter', ad); os.makedirs(gec, exist_ok=True)
    w_on, p_on, s_on = (os.path.join(gec, n) for n in ('yurume', 'poz', 'serit'))

    # 1-2. kareler
    for sayfa, on, n, ne in ((yurume, w_on, wk, 'yürüme'), (poz, p_on, pk, 'poz')):
        cikti = calistir('kareler.py', sayfa, on, str(n), '--anahtar', anahtar, '--yontem', yontem, '--esik', esik)
        satir = [x for x in cikti.splitlines() if x.startswith('bulunan kare')][0]; print(f'{ne}: {satir}')
        if 'UYARI' in cikti:
            print(f'  UYARI: {ne} sayfasında {n} kare beklenirken başka sayıda bulundu (sayfayı kontrol et)')
            if not (deneme or zorla):
                sys.exit(f'DURDU: {ne} kare sayısı tutmuyor. Doğru sayıyı --{"yurume" if ne == "yürüme" else "poz"}-kare ile ver, '
                         'tezgahta bakmak için --deneme, bilerek devam için --zorla.')
        if delik_yok: continue
        d = json.loads(calistir('dolgu.py', on + '.png', on + '.png', '--meta', on + '.json', '--json',
                                *(['--tum-delikler'] if tum_delikler else [])).splitlines()[-1])
        print(f'  delik dolgusu: {sum(d["kareler"])} piksel, kare başına {d["kareler"]} (kare alanı {d["alan"]}), dış siluet farkı {d["siluet_farki"]}')
        if sum(d['birakilan']): print(f'  temiz perde görünen kapalı açıklık (gerçek boşluk, doldurulmadı): kare başına {d["birakilan"]}')
        for i, k in enumerate(d['kareler']):
            if k > d['alan'] * 0.01:
                print(f'  UYARI: {ne} karesi {i}: {k} piksel dolduruldu (alanın %{k / d["alan"] * 100:.1f}\'i, sınır %1). Kare büyük ihtimalle bozuk, incele: cikti/karakter/{ad}/{os.path.basename(on)}.png')
    if poz_sec:
        if len(poz_sec) != 8: sys.exit('--poz-sec tam 8 kare ister (idle 2, konuşma 2, iş 2, tutma, gösterme)')
        pm = json.load(open(p_on + '.json')); pim = Image.open(p_on + '.png')
        if max(poz_sec) >= pm['frames']: sys.exit(f'--poz-sec: sayfada {pm["frames"]} kare var')
        out = Image.new('RGBA', (pm['w'] * 8, pm['h']), (0, 0, 0, 0))
        for j, i in enumerate(poz_sec): out.paste(pim.crop((i * pm['w'], 0, (i + 1) * pm['w'], pm['h'])), (j * pm['w'], 0))
        out.save(p_on + '.png')
        pm.update(frames=8, heights=[pm['heights'][i] for i in poz_sec]); json.dump(pm, open(p_on + '.json', 'w'))
        print(f'poz: sayfadan {poz_sec} seçildi')
    wm = json.load(open(w_on + '.json'))
    k = STD_H / wm['h']
    if abs(k - 1) > 1e-3:
        im = Image.open(w_on + '.png'); W = round(wm['w'] * k)
        out = Image.new('RGBA', (W * wm['frames'], STD_H), (0, 0, 0, 0))
        for i in range(wm['frames']):
            f = im.crop((i * wm['w'], 0, (i + 1) * wm['w'], wm['h'])).resize((W, STD_H), Image.LANCZOS)
            out.paste(f, (i * W, 0))
        out.save(w_on + '.png')
        wm.update(w=W, h=STD_H, pivotX=round(wm['pivotX'] * k), heights=[round(h * k) for h in wm['heights']])
        json.dump(wm, open(w_on + '.json', 'w'))

    # 3. birleştir
    meta_all = json.load(open(META, encoding='utf-8'))
    eski = meta_all['karakterler'].get(ad)
    hU = (eski or {}).get('heightU', 52)
    calistir('serit_birlestir.py', w_on, p_on, s_on, str(int(round(hU))))
    yeni = json.load(open(s_on + '.json'))
    serit = Image.open(s_on + '.png')
    nW, nH, nP = yeni['w'], yeni['h'], yeni['pivotX']

    # 4. meta: eski ayarlar korunur, eksik ek kareler eski şeritten
    if eski:
        gerek = max(i for A in eski['anims'].values() for i in A) + 1
        if gerek > yeni['frames']:
            eimg = Image.open(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')).convert('RGBA')
            kk = nH / eski['h']; ek = []
            for i in range(yeni['frames'], gerek):
                f = eimg.crop((i * eski['w'], 0, (i + 1) * eski['w'], eski['h']))
                f = f.resize((round(eski['w'] * kk), nH), Image.LANCZOS)
                c = Image.new('RGBA', (nW, nH), (0, 0, 0, 0)); c.paste(f, (nP - round(eski['pivotX'] * kk), 0), f)   # ayak noktası hizalı
                ek.append(c)
            s2 = Image.new('RGBA', (nW * gerek, nH), (0, 0, 0, 0)); s2.paste(serit, (0, 0))
            for j, c in enumerate(ek): s2.paste(c, ((yeni['frames'] + j) * nW, 0))
            serit = s2; print(f'eski şeritten korunan ek kare: {list(range(yeni["frames"], gerek))}')
            yeni['frames'] = gerek
        ayni = eski['frames'] == yeni['frames']
        m = dict(eski); m.update(frames=yeni['frames'], w=nW, h=nH, pivotX=nP)
        if not ayni:
            print(f'UYARI: kare sayısı değişti ({eski["frames"]} → {yeni["frames"]}): varsayılan anims yazıldı, sprite_meta.json\'da kontrol et')
            m['anims'] = yeni['anims']
            ofps = m.get('animFps', {}); wn = len(m['anims']['walk'])
            m['animFps'] = {a: ofps.get(a, {'walk': 9, 'work': 6, 'talk': 7}.get(a, 2.2)) for a in m['anims']}
            if wn >= 10: m['animFps']['walk'] = 15      # 10 karelik döngü (Aday'la aynı); ayak kayması testiyle doğrula
            # yeni şeritte karşılığı olmayan eski animasyonlar (Burak'ın uyku karesi) eski şeritten sona eklenir
            kayip = [a for a in eski['anims'] if a not in m['anims']]
            if kayip:
                eimg = Image.open(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')).convert('RGBA')
                kk = nH / eski['h']; s2 = Image.new('RGBA', (nW * (yeni['frames'] + sum(len(eski['anims'][a]) for a in kayip)), nH), (0, 0, 0, 0)); s2.paste(serit, (0, 0)); nx = yeni['frames']
                for a in kayip:
                    yer = []
                    for i in eski['anims'][a]:
                        f = eimg.crop((i * eski['w'], 0, (i + 1) * eski['w'], eski['h'])).resize((round(eski['w'] * kk), nH), Image.LANCZOS)
                        c = Image.new('RGBA', (nW, nH), (0, 0, 0, 0)); c.paste(f, (nP - round(eski['pivotX'] * kk), 0), f); s2.paste(c, (nx * nW, 0)); yer.append(nx); nx += 1
                    m['anims'][a] = yer; m['animFps'][a] = ofps.get(a, 2.2)
                serit = s2; yeni['frames'] = nx; m['frames'] = nx; print(f'eski şeritten taşınan animasyonlar: {kayip}')
    else:
        m = yeni; m['gorunum'] = {'h': float(boy or 52), 'xs': 1}
        m['animFps'] = {a: {'walk': 9, 'work': 6, 'talk': 7}.get(a, 2.2) for a in m['anims']}
        if not deneme: print("yeni karakter: sprite_meta.json sira listesine eklenecek; layout.js/scenario.js'e konuşmacı olarak eklemek ayrı iş")
    m.pop('heights', None)
    if boy and eski: m.setdefault('gorunum', {})['h'] = float(boy)

    if not yesil_koru: serit = kenar_arindir(serit)
    if deneme:
        b = io.BytesIO(); serit.save(b, 'PNG')
        js = os.path.join(KOK, 'cikti', 'karakter', 'onizleme.js')
        onceki = {}
        if os.path.exists(js):
            try: onceki = json.loads(open(js, encoding='utf-8').read().split('=', 1)[1].rstrip(';\n'))
            except Exception: onceki = {}
        onceki[ad] = {'src': 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), 'meta': m}
        open(js, 'w', encoding='utf-8').write('window.S9_ONIZLEME =' + json.dumps(onceki, ensure_ascii=False) + ';\n')
        serit.save(os.path.join(gec, ad + '_serit.png'))
        print(f'deneme: oyuna dokunulmadı. Tezgahta "{ad} (deneme)" olarak görünür: tools/karakter_tezgahi.html')
        return

    # 5. yaz
    serit.save(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp'), 'WEBP', lossless=True, quality=100, method=6)
    for sayfa, ne in ((yurume, 'yurume'), (poz, 'poz')):
        kaynak = os.path.join(KOK, 'assets', 'kaynak')
        if os.path.dirname(os.path.abspath(sayfa)) == kaynak: continue      # zaten kaynakta: çift kopya yok
        shutil.copyfile(sayfa, os.path.join(kaynak, f'{ad}_{ne}_sayfa.png'))
    meta_all['karakterler'][ad] = m
    if ad not in meta_all['sira']: meta_all['sira'].append(ad)
    json.dump(meta_all, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(calistir(os.path.join(KOK, 'tools', 'gorselleri_gom.py')).strip())
    print(f'{ad} yenilendi: {m["frames"]} kare, {nW}×{nH}. Sıradaki: tezgahta bak, npm test, npm run test:gorsel')


if __name__ == '__main__':
    main()
