#!/usr/bin/env python3
"""Bakes the interior stills of the opening cinematic from the game's own renderer.

Opens index.html (?sinematik=0, title screen, night not started), moves the camera to a room, hides the player,
places NPCs and saves the canvas (1024x576). Output: assets/kaynak/sinematik/oda_<room>.png and
assets/gorseller/sin_<room>.webp. Then run `npm run gom`.   python tools/gorsel/sinematik_kareler.py"""
import base64, io, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(root, 'tests')); from tarayici_ac import ac

# room -> NPCs to show: (id, x in room units, y, face)
KARE = {
    'vardiya': [('selin', 196, 220, 1), ('burak', 264, 207, 1)],
    'hucre': [('elif', 372, 214, -1)],
    'yemek': [('hasan', 300, 200, -1)],
}
with sync_playwright() as p:
    b = ac(p); pg = b.new_page(viewport={'width': 1024, 'height': 576})
    pg.goto('file://' + root + '/index.html?sinematik=0')
    pg.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    for oda, kisiler in KARE.items():
        pg.evaluate("""([oda, kisiler]) => {
          const W = S9.World, V = S9.View, R = W.rooms[oda];
          W.drawFgPipes = () => {};   // bake only: no foreground pipe across a still
          W.goRoom(oda); V.player.strip = W.strip; V.player.x = R.x0 + 2000; V.player.visible = false;
          V.npcs.forEach(n => { n.visible = false; });
          kisiler.forEach(([id, x, y, f]) => { const n = V.npcs.find(n => n.id === id); n.strip = R.strip; n.x = R.x0 + x; n.y = y; n.face = f; n.visible = true; n.tasks = []; n.cur = null; });
        }""", [oda, kisiler])
        pg.wait_for_timeout(1500)
        url = pg.evaluate("document.getElementById('game').toDataURL('image/png')")
        im = Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGB')
        im.save(os.path.join(root, 'assets', 'kaynak', 'sinematik', f'oda_{oda}.png'))
        im.save(os.path.join(root, 'assets', 'gorseller', f'sin_{oda}.webp'), quality=92, method=6)
        print(oda, im.size)
    b.close()
