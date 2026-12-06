#!/usr/bin/env python3
"""index.html + modülleri tek dosyaya birleştirir: cikti/sinyal09.html

  python3 tools/build.py            okunur çıktı (modüller olduğu gibi)
  python3 tools/build.py --kucult   kod ve CSS sıkıştırılır (terser gerekir: TERSER=/yol/terser ya da PATH'te)
Gömülü görseller (assets/images.js) her iki durumda da olduğu gibi kalır."""
import re, os, sys, shutil, subprocess
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
kucult = '--kucult' in sys.argv
terser = os.environ.get('TERSER') or shutil.which('terser') or shutil.which(os.path.join(root, 'node_modules', '.bin', 'terser'))
if kucult and not terser: sys.exit('terser bulunamadı (npm i -g terser ya da TERSER=/yol/terser)')
idx = open(os.path.join(root, 'index.html'), encoding='utf-8').read()

def js(path, body):
    if not kucult or path.endswith('images.js'): return body
    r = subprocess.run([terser, '--compress', '--mangle', '--ecma', '2020'], input=body, capture_output=True, text=True, check=True)
    return r.stdout

def inline(m):
    path = m.group(1)
    body = open(os.path.join(root, path), encoding='utf-8').read()
    return f'<script>/* {path} */\n{js(path, body)}</script>'

out = re.sub(r'<script src="([\w/.\-]+)"></script>', inline, idx)
if kucult:
    out = re.sub(r'<style>(.*?)</style>', lambda m: '<style>' + re.sub(r'\s*([{};:,>])\s*', r'\1', re.sub(r'/\*.*?\*/', '', m.group(1), flags=re.S)).replace(';}', '}').strip() + '</style>', out, flags=re.S)
    out = re.sub(r'<!--(?!\[).*?-->', '', out, flags=re.S)
os.makedirs(os.path.join(root, 'cikti'), exist_ok=True)
open(os.path.join(root, 'cikti', 'sinyal09.html'), 'w', encoding='utf-8').write(out)
print('cikti/sinyal09.html yazıldı' + (' (sıkıştırılmış)' if kucult else ''))
