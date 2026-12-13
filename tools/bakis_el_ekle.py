#!/usr/bin/env python3
"""Append two NPC frames to each character strip: 'glance' (head turned toward the player) and 'hand' (hand to chin).

  python3 tools/bakis_el_ekle.py [burak elif hasan selin]

glance: idle frame body + head/scarf (rows above CUT) of the character's own 3/4 front frame ('on34'). Pure game pixels.
hand:   cell 0 of a Magnific edit sheet (assets/kaynak/bakis_el/<ad>_el_*.jpg; reference = 4x the idle frame on magenta),
        key-extracted, scaled to idle height, aligned to idle feet/centre.
Idempotent: if meta already has anims.glance the strip is cut back to its original frame count first (meta 'bakisKare0')."""
import json, os, sys, glob
import numpy as np
from PIL import Image
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
META = os.path.join(KOK, 'assets', 'sprite_meta.json')
SRC = os.path.join(KOK, 'assets', 'kaynak', 'bakis_el')
CFG = {'burak': (15, 36), 'elif': (16, 36), 'hasan': (17, 37), 'selin': (17, 37)}   # idle frame, on34 frame
ELSIZ = {'hasan'}   # Hasan's idle holds the tea glass; the Magnific hand pose has no glass, so he only gets the glance
CUT = 105
KEY = np.array([255, 0, 255], float)

def key_out(img):
    """magenta key -> hard alpha (game strips have no soft edges), 1 px erosion, magenta despill in the 2 px edge band"""
    from scipy import ndimage as ndi
    a = np.array(img.convert('RGB'), float)
    d = np.sqrt(((a - KEY) ** 2).sum(2))
    fg = d > 95
    fg = ndi.binary_erosion(fg, iterations=1)
    band = fg & ~ndi.binary_erosion(fg, iterations=2)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    sp = (fg & (r > g + 14) & (b > g + 14)) & band
    r[sp] = g[sp] + 6; b[sp] = g[sp] + 6
    out = np.zeros(a.shape[:2] + (4,), np.uint8); out[..., :3] = np.clip(a, 0, 255); out[..., 3] = np.where(fg, 255, 0)
    return Image.fromarray(out, 'RGBA')

def bbox(im, th=40):
    al = np.array(im)[:, :, 3]; ys, xs = np.where(al > th); return xs.min(), xs.max(), ys.min(), ys.max()

def main():
    names = sys.argv[1:] or list(CFG)
    meta = json.load(open(META, encoding='utf-8'))
    for ad in names:
        ii, oi = CFG[ad]; m = meta['karakterler'][ad]; W = m['w']
        s = Image.open(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp')).convert('RGBA')
        n0 = m.get('bakisKare0', m['frames'])
        s = s.crop((0, 0, n0 * W, 480))
        fr = lambda i: s.crop((i * W, 0, (i + 1) * W, 480))
        idle, src = fr(ii), fr(oi)
        # glance
        b = np.array(idle); b[:CUT] = 0; gl = Image.fromarray(b); gl.alpha_composite(src.crop((0, 0, W, CUT)), (0, 0))
        if ad in ELSIZ:
            out = Image.new('RGBA', ((n0 + 1) * W, 480), (0, 0, 0, 0)); out.paste(s, (0, 0)); out.paste(gl, (n0 * W, 0))
            out.save(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp'), lossless=True, quality=100, method=6)
            m['bakisKare0'] = n0; m['frames'] = n0 + 1; m['anims']['glance'] = [n0]; m['animFps']['glance'] = 2.2; m['anims'].pop('hand', None); m['animFps'].pop('hand', None)
            print(ad, 'frames', n0, '->', n0 + 1); continue
        # hand
        f = sorted(glob.glob(os.path.join(SRC, ad + '_el_*.jpg')))[-1]
        g = Image.open(f); cw = g.width // 4; cell = key_out(g.crop((0, 0, cw, g.height)))
        ib = bbox(idle); x0, x1, y0, y1 = bbox(cell); sc = (ib[3] - ib[2]) / (y1 - y0)
        cr = cell.crop((x0, y0, x1 + 1, y1 + 1)); cr = cr.resize((round(cr.width * sc), round(cr.height * sc)), Image.LANCZOS)
        a = np.array(cr)[:, :, 3]; lo = a[int(a.shape[0] * .75):]; xs = np.where(lo.max(0) > 40)[0]; cx = (xs.min() + xs.max()) / 2
        ia = np.array(idle)[:, :, 3][int(480 * .8):]; ixs = np.where(ia.max(0) > 40)[0]; icx = (ixs.min() + ixs.max()) / 2
        hd = Image.new('RGBA', (W, 480), (0, 0, 0, 0)); px = round(icx - cx); py = ib[3] - cr.height + 1
        hd.alpha_composite(cr.crop((max(-px, 0), 0, cr.width, cr.height)), (max(px, 0), py))
        out = Image.new('RGBA', ((n0 + 2) * W, 480), (0, 0, 0, 0)); out.paste(s, (0, 0)); out.paste(gl, (n0 * W, 0)); out.paste(hd, ((n0 + 1) * W, 0))
        out.save(os.path.join(KOK, 'assets', 'gorseller', ad + '.webp'), lossless=True, quality=100, method=6)
        m['bakisKare0'] = n0; m['frames'] = n0 + 2
        m['anims']['glance'] = [n0]; m['anims']['hand'] = [n0 + 1]
        m['animFps']['glance'] = 2.2; m['animFps']['hand'] = 2.2
        print(ad, 'frames', n0, '->', n0 + 2)
    json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main()
