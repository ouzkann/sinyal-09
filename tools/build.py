#!/usr/bin/env python3
"""index.html + modülleri tek dosyaya birleştirir: dist/sinyal09_dikey_kesit.html"""
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
idx = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
def inline(m):
    path = m.group(1)
    body = open(os.path.join(root, path), encoding='utf-8').read()
    return f'<script>/* {path} */\n{body}</script>'
out = re.sub(r'<script src="([\w/.\-]+)"></script>', inline, idx)
os.makedirs(os.path.join(root, 'dist'), exist_ok=True)
open(os.path.join(root, 'dist', 'sinyal09_dikey_kesit.html'), 'w', encoding='utf-8').write(out)
print('dist/sinyal09_dikey_kesit.html yazıldı')
