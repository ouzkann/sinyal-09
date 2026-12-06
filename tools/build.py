#!/usr/bin/env python3
"""Oyunu teslim biçimine derler.

  python tools/build.py            tek dosya, okunur:        cikti/sinyal09.html (görseller base64 gömülü)
  python tools/build.py --kucult   tek dosya, sıkıştırılmış: cikti/sinyal09.html (çevrimdışı yedek)
  python tools/build.py --site     web sitesi:               cikti/site/ (Cloudflare Pages: npm run yayin; docs/YAYIN_CLOUDFLARE.md)

Site derlemesi: görseller base64 yerine ayrı .webp dosyaları (tarayıcı önbelleğe alır, paralel iner),
kod tek sıkıştırılmış .js dosyası. Dosya adlarında içerik özeti var (oyun.3fa2c1d0.js): yeni sürüm
yayınlanınca eski önbellek karışmaz. Site sunucudan açılmalı (file:// ile açılınca tuval piksel okuması
tarayıcı güvenliğine takılır; yerelde denemek için: python -m http.server -d cikti/site).
terser gerekir (npm i ya da TERSER=/yol/terser)."""
import re, os, sys, json, shutil, hashlib, subprocess
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site = '--site' in sys.argv
kucult = '--kucult' in sys.argv or site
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


def ozet(b):
    return hashlib.sha256(b).hexdigest()[:8]


def tek_dosya():
    def inline(m):
        path = m.group(1)
        body = open(os.path.join(root, path), encoding='utf-8').read()
        if kucult and not path.endswith('images.js'): body = kucult_js(body)
        return f'<script>/* {path} */\n{body}</script>'
    out = re.sub(SCRIPT, inline, idx)
    if kucult: out = kucult_html(out)
    os.makedirs(os.path.join(root, 'cikti'), exist_ok=True)
    yol = os.path.join(root, 'cikti', 'sinyal09.html')
    open(yol, 'w', encoding='utf-8').write(out)
    print(f"cikti/sinyal09.html yazıldı{' (sıkıştırılmış)' if kucult else ''}: {os.path.getsize(yol) / 1e6:.2f} MB")


def site_derle():
    hedef = os.path.join(root, 'cikti', 'site')
    shutil.rmtree(hedef, ignore_errors=True); os.makedirs(os.path.join(hedef, 'gorseller'))
    # görseller: assets/gorseller/ olduğu gibi, adına içerik özeti eklenerek
    g = os.path.join(root, 'assets', 'gorseller')
    meta = json.load(open(os.path.join(root, 'assets', 'sprite_meta.json'), encoding='utf-8'))
    files = {os.path.splitext(f)[0]: f for f in os.listdir(g)}
    sira = meta['sira'] + sorted(k for k in files if k not in meta['sira'])
    adres, toplam = {}, 0
    for k in sira:
        b = open(os.path.join(g, files[k]), 'rb').read(); toplam += len(b)
        ad, uz = os.path.splitext(files[k])
        yeni = f'{ad}.{ozet(b)}{uz}'
        open(os.path.join(hedef, 'gorseller', yeni), 'wb').write(b)
        adres[k] = 'gorseller/' + yeni
    # images.js'in yerine: aynı S9.IMAGES / S9.SPRITE_META, ama data: yerine dosya adresi
    gorsel_js = ('window.S9 = window.S9 || {};\nS9.IMAGES = ' + json.dumps(adres, ensure_ascii=False) + ';\n'
                 'S9.SPRITE_META = ' + json.dumps(meta['karakterler'], ensure_ascii=False) + ';\n')
    parcalar = []
    for path in re.findall(SCRIPT, idx):
        body = gorsel_js if path.endswith('images.js') else open(os.path.join(root, path), encoding='utf-8').read()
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
    out = kucult_html(re.sub(SCRIPT, tek_etiket, idx))
    open(os.path.join(hedef, 'index.html'), 'w', encoding='utf-8').write(out)
    open(os.path.join(hedef, '.nojekyll'), 'w').close()   # zararsız; statik sunucular dosyaları olduğu gibi sunar
    boy = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(hedef) for f in fs)
    print(f'cikti/site/ yazıldı: index.html + {js_ad} ({len(kod) / 1e3:.0f} KB) + {len(sira)} görsel ({toplam / 1e6:.2f} MB); toplam {boy / 1e6:.2f} MB')


if site: site_derle()
else: tek_dosya()
