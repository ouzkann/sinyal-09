#!/usr/bin/env python3
"""Append Aday's device-side 'reach' frames (Magnific edit of the game's own idle frame, assets/kaynak/gorev_poz/aday_dokun_2.jpg
cells 0 and 1) to the player strip and point anims.work at them. The old-style work frames stay in the strip as anims.work_eski.
Idempotent: the strip is cut back to meta 'gorevKare0' frames first.   python3 tools/gorev_poz_ekle.py"""
import json, os
import numpy as np
from PIL import Image
import importlib.util
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = importlib.util.spec_from_file_location('bk', os.path.join(KOK, 'tools', 'bakis_el_ekle.py')); bk = importlib.util.module_from_spec(sp); sp.loader.exec_module(bk)
META = os.path.join(KOK, 'assets', 'sprite_meta.json'); SRC = os.path.join(KOK, 'assets', 'kaynak', 'gorev_poz', 'aday_dokun_2.jpg')
IDLE = 15; CELLS = [0, 1]

def main():
    meta = json.load(open(META, encoding='utf-8')); m = meta['karakterler']['player']; W = m['w']
    n0 = m.get('gorevKare0', m['frames'])
    s = Image.open(os.path.join(KOK, 'assets', 'gorseller', 'player.webp')).convert('RGBA').crop((0, 0, n0 * W, 480))
    idle = s.crop((IDLE * W, 0, (IDLE + 1) * W, 480)); ib = bk.bbox(idle)
    ia = np.array(idle)[:, :, 3][int(480 * .8):]; ixs = np.where(ia.max(0) > 40)[0]; icx = (ixs.min() + ixs.max()) / 2
    g = Image.open(SRC); cw = g.width // 4
    # one scale for all cells (from the idle-like cell 3, unchanged by the edit) so the body does not jump between frames
    ref = bk.key_out(g.crop((3 * cw, 0, 4 * cw, g.height))); rx0, rx1, ry0, ry1 = bk.bbox(ref); sc = (ib[3] - ib[2]) / (ry1 - ry0)
    frames = []
    for c in CELLS:
        cell = bk.key_out(g.crop((c * cw, 0, (c + 1) * cw, g.height)))
        # align by feet: shift so the lower body matches the idle feet centre and the sole line
        x0, x1, y0, y1 = bk.bbox(cell)
        full = cell.resize((round(cell.width * sc), round(cell.height * sc)), Image.LANCZOS)
        a = np.array(full)[:, :, 3]; yb = np.where(a.max(1) > 40)[0].max(); lo = a[int(yb - (ib[3] - ib[2]) * .2):yb + 1]
        xs = np.where(lo.max(0) > 40)[0]; cx = (xs.min() + xs.max()) / 2
        fr = Image.new('RGBA', (W, 480), (0, 0, 0, 0)); px = round(icx - cx); py = ib[3] - yb
        fr.alpha_composite(full.crop((max(-px, 0), max(-py, 0), min(full.width, W - px), min(full.height, 480 - py))), (max(px, 0), max(py, 0)))
        frames.append(fr)
    out = Image.new('RGBA', ((n0 + len(frames)) * W, 480), (0, 0, 0, 0)); out.paste(s, (0, 0))
    for i, fr in enumerate(frames): out.paste(fr, ((n0 + i) * W, 0))
    out.save(os.path.join(KOK, 'assets', 'gorseller', 'player.webp'), lossless=True, quality=100, method=6)
    m['gorevKare0'] = n0; m['frames'] = n0 + len(frames)
    if 'work_eski' not in m['anims']: m['anims']['work_eski'] = m['anims']['work']; m['animFps']['work_eski'] = m['animFps']['work']
    m['anims']['work'] = [n0, n0 + 1, n0]; m['animFps']['work'] = 3
    json.dump(meta, open(META, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('frames', n0, '->', m['frames'])

if __name__ == '__main__': main()
