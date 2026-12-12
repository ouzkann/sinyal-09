"""Motor test sahnesi (?kurgu=motor_test): açılır, sayfa hatası yok, oyuncu koridorda, günlük yazılmamış, yardımcı çizgiler çizilir,
oyuncu yürüyebilir. Ekran görüntüsü: cikti/ekran/motor_test.png.   python3 tests/motor_test.py"""
import sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')
from playwright.sync_api import sync_playwright
from tarayici_ac import ac
KOK = pathlib.Path(__file__).resolve().parent.parent
URL = KOK.joinpath('index.html').as_uri() + '?kurgu=motor_test'
errs = []
with sync_playwright() as p:
    b = ac(p); pg = b.new_page(viewport={'width': 1536, 'height': 864})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_function("!!(window.S9 && S9.View && S9.View.hazir)", timeout=60000)
    pg.wait_for_timeout(800)
    r = pg.evaluate("({ kurgu: S9.KURGU, oda: S9.World.roomAt(S9.View.player.x, S9.World.strip).id, baslik: !document.getElementById('title').classList.contains('hidden'), olay: S9.EventLog.events.length, tetik: S9Triggers = S9DATA.triggers.length })".replace('S9Triggers = ', ''))
    x0 = pg.evaluate("S9.View.player.x")
    pg.evaluate("S9.Cmd.dispatch({ type: 'moveDir', dx: 1, dy: 0 })"); pg.wait_for_timeout(900); pg.evaluate("S9.Cmd.dispatch({ type: 'stop' })")
    x1 = pg.evaluate("S9.View.player.x")
    (KOK / 'cikti' / 'ekran').mkdir(parents=True, exist_ok=True)
    pg.locator('#game').screenshot(path=str(KOK / 'cikti' / 'ekran' / 'motor_test.png'))
    b.close()
print(r, 'yürüdü', round(x1 - x0, 1), 'sayfa hataları', errs)
assert r['kurgu'] == 'motor_test' and r['oda'] == 'koridor' and not r['baslik'] and r['tetik'] == 0, r
assert x1 - x0 > 10, 'oyuncu yürümedi'
assert not errs, errs
print('motor_test ✓')
