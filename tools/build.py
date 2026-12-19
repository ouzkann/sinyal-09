#!/usr/bin/env python3
"""Oyunu teslim biçimine derler.

  python tools/build.py            tek dosya, okunur:        cikti/sinyal09.html (görseller base64 gömülü)
  python tools/build.py --kucult   tek dosya, sıkıştırılmış: cikti/sinyal09.html (çevrimdışı yedek)
  python tools/build.py --site     web sitesi:               cikti/site/ (Cloudflare Pages: npm run yayin; docs/YAYIN_CLOUDFLARE.md)

Site derlemesi: görseller base64 yerine ayrı .webp dosyaları (tarayıcı önbelleğe alır, paralel iner),
kod tek sıkıştırılmış .js dosyası. Dosya adlarında içerik özeti var (oyun.3fa2c1d0.js): yeni sürüm
yayınlanınca eski önbellek karışmaz. Site sunucudan açılmalı (file:// ile açılınca tuval piksel okuması
tarayıcı güvenliğine takılır; yerelde denemek için: python -m http.server -d cikti/site).

Site paketi adaya gider, puanlama bilgisi içermez (docs/PUANLAMA_SUNUCUDA.md):
  - core/rules.js pakete girmez (puanlama sunucuda çalışacak),
  - data/scenario.js'ten `measures` (sahnenin ölçtüğü özellikler) ve `trap` (tuzak alarm işareti) ayıklanır,
  - geliştirici paneli (F9, ?dev=1, kanıtlar, S9.Rules okuyan tek dosya) pakete girmez: view/2d/gelistirici.js, panel HTML'i çıkarılır,
  - derleme sonunda paket taranır: YASAK sözcüklerden biri geçerse derleme hata verir (yayın da durur).
Tek dosya yedek (--kucult) bunları yapmaz: yalnız İK içi kullanım içindir, adaya verilmez.
terser gerekir (npm i ya da TERSER=/yol/terser)."""
import re, os, sys, json, shutil, hashlib, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gorsel'))
from serit_pisir import pisir   # karakter şeritleri yayında oyun çözünürlüğüne indirilir (assets/gorseller/ kaynakları aynen kalır)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site = '--site' in sys.argv
pilot = '--pilot' in sys.argv
rapor = '--rapor' in sys.argv
kucult = '--kucult' in sys.argv or site or pilot or rapor
terser = os.environ.get('TERSER') or shutil.which('terser') or shutil.which(os.path.join(root, 'node_modules', '.bin', 'terser'))
if kucult and not terser: sys.exit('terser bulunamadı (npm i ya da TERSER=/yol/terser)')
idx = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
SCRIPT = r'<script src="([\w/.\-]+)"></script>'


def kucult_js(body):
    # encoding açıkça utf-8: Windows'ta varsayılan kod sayfası (cp1254) Türkçe dışı karakterlerde çöküyordu
    return subprocess.run([terser, '--compress', '--mangle', '--ecma', '2020'], input=body, capture_output=True,
                          text=True, check=True, encoding='utf-8').stdout


def kucult_html(out):
    out = re.sub(r'<style>(.*?)</style>', lambda m: '<style>' + re.sub(r'\s*([{};:,>])\s*', r'\1', re.sub(r'/\*.*?\*/', '', m.group(1), flags=re.S)).replace(';}', '}').strip() + '</style>', out, flags=re.S)
    return re.sub(r'<!--(?!\[).*?-->', '', out, flags=re.S)


# Site paketinde geçmemesi gereken sözcükler (puanlama/ölçüm sızıntısı). Büyük/küçük harf duyarsız.
YASAK = ['dürüstlük', 'alçakgönüllülük', 'öğrenme açıklığı', 'sakinlik', 'tuzak', 'trap', 'honesty', 'humility', 'measures', 'Rules', 'evidence',
         # 4-act model (Faz 4/5): HR/psychometric vocabulary and module names. Phrases only, so normal dialogue words never false-positive.
         'paydaş katılımı', 'durumsal esneklik', 'bütünlük bayrağı', 'S9.Rules', 'S9.Rapor']
YASAK_RE = [r'\bSTAR\b']   # case-sensitive whole word: "START"/"restart" must not match
PAKET_DISI = {'core/rules.js', 'view/2d/gelistirici.js', 'kurgu/secim.js', 'view/2d/pilot.js'}
PILOT_DISI = {'core/rules.js', 'view/2d/gelistirici.js', 'kurgu/secim.js'}   # pilot: single file for friends; has the save step, no scoring


def sizinti(metin_kucuk, ham):
    # plain terms are matched case-insensitively on the casefolded text; regex terms case-sensitively on the raw text
    bulunan = [(y, metin_kucuk.count(y.casefold())) for y in YASAK if y.casefold() in metin_kucuk]
    bulunan += [(r, len(re.findall(r, ham))) for r in YASAK_RE if re.search(r, ham)]
    return bulunan


def olcum_ayikla(body):
    # sahne `measures: [...]` listeleri ve alarm `trap: true` işareti (kodda kullanılmıyor, yalnız belge)
    body, n1 = re.subn(r',?\s*measures:\s*\[[^\]]*\]', '', body)
    body, n2 = re.subn(r',?\s*trap:\s*true', '', body)
    if not n1 or not n2: sys.exit(f'scenario.js ayıklanamadı (measures {n1}, trap {n2}): biçim değişmiş olabilir')
    return body


def paket_denetle(hedef):
    bulunan = []
    for d, _, fs in os.walk(hedef):
        for ad in fs:
            if not ad.endswith(('.js', '.html', '.json', '.txt')): continue
            metin = open(os.path.join(d, ad), encoding='utf-8').read().casefold()
            ham = open(os.path.join(d, ad), encoding='utf-8').read()
            for y, n in sizinti(metin, ham):
                bulunan.append(f'{os.path.relpath(os.path.join(d, ad), hedef)}: "{y}" {n} kez')
    if bulunan:
        shutil.rmtree(hedef, ignore_errors=True)   # sızıntılı paket yerinde kalmasın (elle yayınlanamasın)
        sys.exit('PAKET DENETİMİ BAŞARISIZ (puanlama sızıntısı):\n  ' + '\n  '.join(bulunan))
    print('paket denetimi: ' + ', '.join(f'"{y}" 0' for y in YASAK + YASAK_RE) + ' ✓')


def ozet(b):
    return hashlib.sha256(b).hexdigest()[:8]


def eski_ayikla(body):
    # assets/images.js'te <ad>_eski satırları (görsel ve meta) çıkarılır; yeni set dışında hiçbir şey değişmez
    return '\n'.join(l for l in body.split('\n') if not re.match(r'\s+\w+_eski: ', l))


def tek_dosya():
    def inline(m):
        path = m.group(1)
        if pilot and path in PILOT_DISI: return ''
        body = open(os.path.join(root, path), encoding='utf-8').read()
        if path.endswith('images.js'): body = eski_ayikla(body)   # yayında *_eski şeritleri yok (geliştirmede ?eski=1 / F8)
        else:
            if pilot and path == 'data/scenario.js': body = olcum_ayikla(body)
            if kucult: body = kucult_js(body)
        return f'<script>/* {path} */\n{body}</script>'
    src = idx
    if pilot:
        src = re.sub(r'<div id="dev".*?<div id="dev-body"></div>\s*</div>', '', idx, flags=re.S)
        if src == idx: sys.exit('index.html: developer panel block not found')
    out = re.sub(SCRIPT, inline, src)
    if kucult: out = kucult_html(out)
    os.makedirs(os.path.join(root, 'cikti'), exist_ok=True)
    yol = os.path.join(root, 'cikti', 'sinyal09_pilot.html' if pilot else 'sinyal09.html')
    open(yol, 'w', encoding='utf-8').write(out)
    print(f"{os.path.relpath(yol, root)} yazıldı{' (sıkıştırılmış)' if kucult else ''}: {os.path.getsize(yol) / 1e6:.2f} MB")
    if pilot: pilot_denetle(yol)


def site_derle():
    hedef = os.path.join(root, 'cikti', 'site')
    shutil.rmtree(hedef, ignore_errors=True); os.makedirs(os.path.join(hedef, 'gorseller'))
    # görseller: assets/gorseller/ olduğu gibi, adına içerik özeti eklenerek
    g = os.path.join(root, 'assets', 'gorseller')
    meta = json.load(open(os.path.join(root, 'assets', 'sprite_meta.json'), encoding='utf-8'))
    files = {os.path.splitext(f)[0]: f for f in os.listdir(g)}
    sira = [k for k in meta['sira'] + sorted(k for k in files if k not in meta['sira']) if not k.endswith('_eski')]
    meta['karakterler'] = {k: v for k, v in meta['karakterler'].items() if not k.endswith('_eski')}
    adres, toplam = {}, 0
    for k in sira:
        b = open(os.path.join(g, files[k]), 'rb').read()
        if k in meta['karakterler']: b, meta['karakterler'][k] = pisir(b, meta['karakterler'][k])
        toplam += len(b)
        ad, uz = os.path.splitext(files[k])
        yeni = f'{ad}.{ozet(b)}{uz}'
        open(os.path.join(hedef, 'gorseller', yeni), 'wb').write(b)
        adres[k] = 'gorseller/' + yeni
    # images.js'in yerine: aynı S9.IMAGES / S9.SPRITE_META, ama data: yerine dosya adresi
    gorsel_js = ('window.S9 = window.S9 || {};\nS9.IMAGES = ' + json.dumps(adres, ensure_ascii=False) + ';\n'
                 'S9.SPRITE_META = ' + json.dumps(meta['karakterler'], ensure_ascii=False) + ';\n')
    parcalar = []
    for path in re.findall(SCRIPT, idx):
        if path in PAKET_DISI: continue
        body = gorsel_js if path.endswith('images.js') else open(os.path.join(root, path), encoding='utf-8').read()
        if path == 'data/scenario.js': body = olcum_ayikla(body)
        parcalar.append(body)
    # modüller ayrı ayrı sıkıştırılıp aynı sırayla birleştirilir (her biri kendi IIFE'si, tek dosyadakiyle aynı)
    kod = '\n'.join(kucult_js(p) for p in parcalar).encode('utf-8')
    js_ad = f'oyun.{ozet(kod)}.js'
    open(os.path.join(hedef, js_ad), 'wb').write(kod)
    ilk = [True]

    def tek_etiket(m):
        if ilk[0]:
            ilk[0] = False
            return f'<script src="{js_ad}"></script>'
        return ''
    html = re.sub(r'<div id="dev".*?<div id="dev-body"></div>\s*</div>', '', idx, flags=re.S)
    if html == idx: sys.exit('index.html: geliştirici paneli bloğu bulunamadı')
    out = kucult_html(re.sub(SCRIPT, tek_etiket, html))
    open(os.path.join(hedef, 'index.html'), 'w', encoding='utf-8').write(out)
    open(os.path.join(hedef, '.nojekyll'), 'w').close()   # zararsız; statik sunucular dosyaları olduğu gibi sunar
    boy = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(hedef) for f in fs)
    paket_denetle(hedef)
    print(f'cikti/site/ yazıldı: index.html + {js_ad} ({len(kod) / 1e3:.0f} KB) + {len(sira)} görsel ({toplam / 1e6:.2f} MB); toplam {boy / 1e6:.2f} MB')


def pilot_denetle(yol):
    ham = re.sub(r'[A-Za-z0-9+/=]{200,}', '', open(yol, encoding='utf-8').read())   # base64 images can contain any 4 letters
    bulunan = [f'"{y}" {n} kez' for y, n in sizinti(ham.casefold(), ham)]
    if bulunan:
        os.remove(yol)
        sys.exit('PILOT PAKETİ DENETİMİ BAŞARISIZ (puanlama sızıntısı):\n  ' + '\n  '.join(bulunan))
    print('pilot denetimi: ' + ', '.join(f'"{y}" 0' for y in YASAK + YASAK_RE) + ' ✓')


def rapor_derle():
    # HR report page: one file, scenario texts + scoring rules + report builder + viewer inlined. HR only, never given to players.
    html = open(os.path.join(root, 'ik', 'rapor.html'), encoding='utf-8').read()
    mod = '\n'.join(kucult_js(open(os.path.join(root, p), encoding='utf-8').read()) for p in ('data/scenario.js', 'core/rules.js', 'core/rapor.js'))
    out = html.replace('/*MODULLER*/', mod)
    os.makedirs(os.path.join(root, 'cikti'), exist_ok=True)
    yol = os.path.join(root, 'cikti', 'ik_rapor.html')
    open(yol, 'w', encoding='utf-8').write(out)
    print(f'cikti/ik_rapor.html yazıldı: {os.path.getsize(yol) / 1e3:.0f} KB (İK içi: puanlama kuralları içerir)')


if rapor: rapor_derle()
elif site: site_derle()
else: tek_dosya()
