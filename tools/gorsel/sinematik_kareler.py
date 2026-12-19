#!/usr/bin/env python3
"""Bakes the interior shots of the opening cinematic from the game's own renderer.

For each room: an empty panorama (camera at the left and right end, stitched; no NPCs, no player, no vignette,
no foreground pipes) and, for every character the cinematic animates there, where the game would draw it
(feet point and height in canvas pixels, from a render diff). The cinematic (view/2d/sinematik.js) pans over the
panorama and draws the characters from their walk/idle strips at that size.
Output: assets/gorseller/sin_<room>.webp, assets/kaynak/sinematik/oda_<room>.png, assets/sinematik_oda.json
(copy into view/2d/sinematik.js ODA if it changed).   python tools/gorsel/sinematik_kareler.py"""
import base64, io, json, os, sys
import numpy as np
from playwright.sync_api import sync_playwright
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(root, 'tests')); from tarayici_ac import ac

# room -> characters measured there: id -> (x in room units, y, face)
KARE = {
    'vardiya': {'selin': (196, 220, 1), 'burak': (264, 207, 1)},
    'hucre': {'elif': (372, 214, -1)},
    'yemek': {'hasan': (300, 200, -1)},
}
HAZIRLA = """() => { const V = S9.View, W = S9.World;
  W.drawFgPipes = () => {};                                   // no foreground pipe across a still
  const c = document.createElement('canvas'); c.width = c.height = 1; V.vignette = { c };   // no screen vignette (stitching)
  V.player.visible = false; }"""
KAMERA = """([oda, uc]) => { const W = S9.World, V = S9.View, R = W.rooms[oda];
  W.goRoom(oda); V.player.strip = W.strip; V.player.x = uc ? R.x0 + R.w + 400 : R.x0 - 400; V.player.y = 226;
  V.npcs.forEach(n => { n.visible = false; });
  return { x0: R.x0, w: R.w, eL: R.camExtraL == null ? 100 : R.camExtraL, eR: R.camExtraR == null ? 100 : R.camExtraR }; }"""
GOSTER = """([oda, id, x, y, f]) => { const W = S9.World, V = S9.View, R = W.rooms[oda];
  V.npcs.forEach(n => { n.visible = false; });
  if (!id) return;
  const n = V.npcs.find(n => n.id === id); n.strip = R.strip; n.x = R.x0 + x; n.y = y; n.face = f; n.visible = true; n.tasks = []; n.cur = null; }"""

def kare(pg):
    url = pg.evaluate("document.getElementById('game').toDataURL('image/png')")
    return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')

with sync_playwright() as p:
    b = ac(p); pg = b.new_page(viewport={'width': 1024, 'height': 576})
    pg.goto('file://' + root + '/index.html?sinematik=0')
    pg.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    pg.evaluate(HAZIRLA)
    out = {}
    for oda, kisiler in KARE.items():
        R = pg.evaluate(KAMERA, [oda, False]); pg.wait_for_timeout(1500); sol = kare(pg)
        pg.evaluate(KAMERA, [oda, True]); pg.wait_for_timeout(1500); sag = kare(pg)
        span = (R['w'] + R['eL'] + R['eR'] - 512) * 2          # camera travel in canvas px
        pano = Image.new('RGB', (1024 + span, 576)); pano.paste(sol, (0, 0)); pano.paste(sag, (span, 0))
        pano.save(os.path.join(root, 'assets', 'kaynak', 'sinematik', f'oda_{oda}.png'))
        pano.save(os.path.join(root, 'assets', 'gorseller', f'sin_{oda}.webp'), quality=92, method=6)
        # character size and feet at the left camera position (render diff)
        pg.evaluate(KAMERA, [oda, False]); pg.evaluate(GOSTER, [oda, None, 0, 0, 1]); pg.wait_for_timeout(600); bos = np.asarray(kare(pg)).astype(int)
        kar = {}
        for id, (x, y, f) in kisiler.items():
            pg.evaluate(GOSTER, [oda, id, x, y, f]); pg.wait_for_timeout(900)
            camL = (R['x0'] - R['eL']); ax = round(((R['x0'] + x) - camL) * 2)
            d = np.abs(np.asarray(kare(pg)).astype(int) - bos).sum(2) > 90
            d[:, :max(0, ax - 45)] = False; d[:, ax + 45:] = False   # the figure only (not its light/reflection)
            rows = np.nonzero(d.sum(1) >= 8)[0]   # rows with body pixels (not snow motes)
            kar[id] = {'ayakX': ax, 'ayakY': int(rows.max()), 'boy': int(rows.max() - rows.min())}
            Image.fromarray((d * 255).astype('uint8')).save(f'/tmp/sin/fark_{id}.png')
        out[oda] = {'w': pano.width, 'kisiler': kar}
        print(oda, pano.size, kar)
    json.dump(out, open(os.path.join(root, 'assets', 'sinematik_oda.json'), 'w'), indent=1)
    b.close()
