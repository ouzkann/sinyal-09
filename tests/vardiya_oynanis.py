"""Vardiya odası bölümünü gerçek klavye girdisiyle baştan sona oynatır; her adımda ekran görüntüsü alır."""
import sys, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'file:///home/claude/sinyal-09/index.html'
SH = '/home/claude/work/shots/oyna_'
log = []

def st(pg): return pg.evaluate("""() => { const s = S9.State.s, P = S9.View.player;
  return { x: Math.round(P.x), room: S9.World.roomAt(P.x).id, dialog: !!s.ui.dialog, choice: !!s.ui.choice, panel: s.ui.panel ? (s.ui.panel.kind || s.ui.panel.type || 'panel') : null,
           flags: Object.keys(s.flags || {}).filter(k => s.flags[k]), slice: !!S9.View.sliceCard, scene: s.sceneId }; }""")

def drain(pg, n=60):
    """diyalogları ilerlet; seçim çıkarsa ilk seçeneği seç"""
    for _ in range(n):
        s = st(pg)
        if s['choice']: pg.keyboard.press('Digit1'); pg.wait_for_timeout(250); pg.keyboard.press('Enter')
        elif s['dialog']: pg.keyboard.press('Space')
        else: return
        pg.wait_for_timeout(260)

def walk_to(pg, x, maxms=12000):
    s = st(pg); key = 'ArrowRight' if x > s['x'] else 'ArrowLeft'
    pg.keyboard.down(key); t = 0
    while t < maxms:
        pg.wait_for_timeout(80); t += 80; s = st(pg)
        if (key == 'ArrowRight' and s['x'] >= x) or (key == 'ArrowLeft' and s['x'] <= x) or s['dialog'] or s['slice']: break
    pg.keyboard.up(key)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1536, 'height': 864})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(URL); pg.wait_for_function("S9.World && S9.World.rooms.vardiya && S9.World.rooms.vardiya.baked", timeout=60000)
    pg.screenshot(path=SH + '0_baslik.png')
    pg.click('#btn-start'); pg.wait_for_timeout(900)
    pg.locator('#game').screenshot(path=SH + '1_baslangic.png'); log.append(('başlangıç', st(pg)))
    walk_to(pg, 170); pg.wait_for_timeout(1500)
    pg.locator('#game').screenshot(path=SH + '2_brifing.png'); log.append(('brifing', st(pg)))
    drain(pg); pg.wait_for_timeout(500); log.append(('brifing sonrası', st(pg)))
    walk_to(pg, 118); pg.keyboard.press('KeyE'); pg.wait_for_timeout(900)
    pg.locator('#game').screenshot(path=SH + '3_terminal.png'); log.append(('terminal', st(pg)))
    drain(pg); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); drain(pg); log.append(('terminal sonrası', st(pg)))
    walk_to(pg, 160); pg.keyboard.press('KeyE'); pg.wait_for_timeout(700)
    pg.locator('#game').screenshot(path=SH + '4_kahve.png'); log.append(('kahve', st(pg)))
    drain(pg)
    bx = pg.evaluate("() => Math.round(S9.View.npcs.find(n => n.id === 'burak').x)")
    walk_to(pg, bx - 22); pg.keyboard.press('KeyE'); pg.wait_for_timeout(700)
    pg.locator('#game').screenshot(path=SH + '5_burak.png'); log.append(('burak', st(pg)))
    drain(pg)
    walk_to(pg, 560, 15000); pg.wait_for_timeout(1200)
    pg.locator('#game').screenshot(path=SH + '6_kapi.png'); pg.screenshot(path=SH + '7_bolum_sonu.png'); log.append(('kapı', st(pg)))
    for name, s in log: print(name, json.dumps(s, ensure_ascii=False))
    print('hatalar:', errs or 'yok')
    b.close()
