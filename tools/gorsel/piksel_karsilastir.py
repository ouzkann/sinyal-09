"""Karakter karesinde üç küçültme yöntemi yan yana: bizim ayrinti.py, PixelOE (contrast), proper-pixel-art.
Çıktı: cikti/piksel_karsilastir.png. Gerekenler: pip install pixeloe proper-pixel-art
"""
import os
import sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from ayrinti import contrast_downscale
import proper_pixel_art as ppa
from pixeloe.legacy.pixelize import pixelize

src = Image.open(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'kaynak', 'oyuncu_serit.png')).convert('RGBA')
kare = src.crop((8 * 330, 0, 9 * 330, 480))   # idle karesi
F = 6; W, H = 330 // F, 480 // F

a = contrast_downscale(kare, W, H)
# PixelOE RGB ister: saydamı koyu zemine bas, sonra alfayı bizim küçültmeden al
zem = Image.new('RGBA', kare.size, (20, 24, 32, 255)); zem.alpha_composite(kare)
b_np = pixelize(np.array(zem.convert('RGB')), mode='contrast', pixel_size=F, thickness=1, no_upscale=True)
b = Image.fromarray(b_np).convert('RGBA').resize((W, H), Image.NEAREST)
b.putalpha(a.getchannel('A'))
cfg = ppa.PixelateConfig(pixel_width=F, transparent_background=True)
c = ppa.pixelate(kare, cfg).image.convert('RGBA').resize((W, H), Image.NEAREST)

Z = 5
panels = [('kaynak (Lanczos)', kare.resize((W, H), Image.LANCZOS)), ('bizim ayrinti.py', a), ('PixelOE contrast', b), ('proper-pixel-art', c)]
out = Image.new('RGBA', (len(panels) * (W * Z + 16) + 16, H * Z + 40), (40, 44, 52, 255))
d = ImageDraw.Draw(out)
for i, (ad, im) in enumerate(panels):
    x = 16 + i * (W * Z + 16)
    out.alpha_composite(im.resize((W * Z, H * Z), Image.NEAREST), (x, 30)); d.text((x, 8), ad, fill=(230, 230, 230, 255))
    print(ad, 'renk sayisi', len(set(map(tuple, np.array(im).reshape(-1, 4)[np.array(im).reshape(-1, 4)[:, 3] > 0].tolist()))))
os.makedirs(os.path.join(os.path.dirname(__file__), '..', '..', 'cikti'), exist_ok=True); out.save(os.path.join(os.path.dirname(__file__), '..', '..', 'cikti', 'piksel_karsilastir.png')); print(out.size)
