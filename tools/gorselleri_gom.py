#!/usr/bin/env python3
"""assets/gorseller/ + assets/sprite_meta.json -> assets/images.js (üretilir, elle düzenlenmez).

Görseller oyuna base64 olarak gömülür: index.html file:// ile sunucusuz açılabilsin ve
tuval (canvas) piksel okuması tarayıcı güvenlik kısıtına takılmasın diye.
Karakter şeritleri (sprite_meta.json karakterler) gömülürken 240 px yüksekliğe pişirilir (tools/gorsel/serit_pisir.py);
assets/gorseller/ içindeki tam çözünürlüklü kaynaklar değişmez. --eski-yok: *_eski şeritlerini gömme (yayın).
Yeni görsel: dosyayı assets/gorseller/ içine koy, adını sprite_meta.json "sira" listesine ekle,
bu betiği çalıştır.   python3 tools/gorselleri_gom.py"""
import base64, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gorsel'))
from serit_pisir import pisir   # karakter şeritleri gömülürken oyun çözünürlüğüne indirilir (kaynak 480 px dosya aynen kalır)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
g = os.path.join(root, 'assets', 'gorseller')
meta = json.load(open(os.path.join(root, 'assets', 'sprite_meta.json'), encoding='utf-8'))
files = {os.path.splitext(f)[0]: f for f in os.listdir(g)}
sira = meta['sira'] + sorted(k for k in files if k not in meta['sira'])
eski_yok = '--eski-yok' in sys.argv
if eski_yok:
    sira = [k for k in sira if not k.endswith('_eski')]
    meta['karakterler'] = {k: v for k, v in meta['karakterler'].items() if not k.endswith('_eski')}
mime = {'.webp': 'webp', '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg'}
out = ['// ÜRETİLDİ: tools/gorselleri_gom.py. Elle düzenleme; kaynak assets/gorseller/ ve assets/sprite_meta.json.',
       '// Arka planlar oyun ızgarasında: 1 piksel = 1 oyun birimi.',
       'window.S9 = window.S9 || {};', 'S9.IMAGES = {']
toplam = 0
for k in sira:
    f = files[k]; b = open(os.path.join(g, f), 'rb').read()
    if k in meta['karakterler']:
        b, meta['karakterler'][k] = pisir(b, meta['karakterler'][k])
    toplam += len(b)
    out.append(f"  {k}: 'data:image/{mime[os.path.splitext(f)[1].lower()]};base64,{base64.b64encode(b).decode()}',")
out.append('};')
out.append('// Karakter şeritleri: kare genişliği/yüksekliği (px), ayak noktası, animasyon kareleri, oyun birimi boyu')
out.append('S9.SPRITE_META = {')
for k, v in meta['karakterler'].items(): out.append(f'  {k}: {json.dumps(v, ensure_ascii=False)},')
out.append('};')
open(os.path.join(root, 'assets', 'images.js'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(f'assets/images.js yazıldı: {len(sira)} görsel, {toplam/1e6:.2f} MB ham')
