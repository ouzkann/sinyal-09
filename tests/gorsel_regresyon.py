"""Görsel regresyon: birkaç sabit sahnenin ekran görüntüsünü referansla karşılaştırır.
Fikir game-qa skill'inden (opusgamelabs/game-creator), bizim tests/ yapısına uyarlandı: Vite ve ayrı sunucu yok.
Tekrarlanabilirlik: Math.random tohumlu, saat Playwright'ın sahte saatiyle (clock) adım adım ilerler.
  python tests/gorsel_regresyon.py              → karşılaştır (fark varsa çıkış 1, fark görselleri cikti/regresyon/)
  python tests/gorsel_regresyon.py --guncelle   → referansları yeniden yaz (görsel değişikliği bilerek yapınca)
Referanslar: tests/referans/*.png. Eşik: piksellerin %0,5'inden fazlası 24'ten çok değişirse fark sayılır."""
import sys, pathlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

KOK = pathlib.Path(__file__).resolve().parent.parent
URL = KOK.joinpath('index.html').as_uri()
REF = KOK / 'tests' / 'referans'
FARK = KOK / 'cikti' / 'regresyon'
GUNCELLE = '--guncelle' in sys.argv
ESIK_DEGER, ESIK_ORAN = 24, 0.005

TOHUM = """(() => { let a = 0x5199; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();"""

# (ad, oda, x): oyuncu oraya konur, sahte saat 3 sn ilerler, görüntü alınır
SAHNELER = [('vardiya', 'vardiya', 260), ('koridor', 'koridor', 200), ('hucre', 'hucre', 250), ('yemek', 'yemek', 200)]


def ilerle(pg, ms):
    for _ in range(ms // 50): pg.clock.run_for(50)


def karsilastir(ad, yol):
    ref = REF / f'{ad}.png'
    if GUNCELLE or not ref.exists():
        REF.mkdir(parents=True, exist_ok=True); ref.write_bytes(yol.read_bytes()); print(f'  {ad}: referans yazıldı'); return True
    a = np.asarray(Image.open(ref).convert('RGB'), np.int16); b = np.asarray(Image.open(yol).convert('RGB'), np.int16)
    if a.shape != b.shape: print(f'  {ad}: boyut farklı {a.shape} ≠ {b.shape}'); return False
    d = np.abs(a - b).max(axis=2); oran = float((d > ESIK_DEGER).mean())
    ok = oran <= ESIK_ORAN
    print(f"  {ad}: değişen piksel %{oran * 100:.3f} {'✓' if ok else '✗ FARK'}")
    if not ok:
        FARK.mkdir(parents=True, exist_ok=True)
        m = np.zeros_like(a, np.uint8); m[d > ESIK_DEGER] = (255, 0, 80)
        Image.fromarray(np.concatenate([a.astype(np.uint8), b.astype(np.uint8), m], axis=1)).save(FARK / f'{ad}_fark.png')
    return ok


with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1024, 'height': 576})
    pg.add_init_script(TOHUM); pg.clock.install(time=0)
    pg.goto(URL)
    for _ in range(600):
        if pg.evaluate("!!(window.S9 && S9.World && S9.World.rooms && S9.World.rooms.hucre && S9.World.rooms.hucre.baked)"): break
        pg.clock.run_for(100); pg.wait_for_timeout(20)
    gecici = KOK / 'cikti' / 'regresyon_son'; gecici.mkdir(parents=True, exist_ok=True)
    tamam = True
    for ad, oda, x in SAHNELER:
        pg.evaluate("document.getElementById('title').classList.add('hidden')")
        pg.evaluate(f"""() => {{ const W = S9.World, P = S9.View.player; W.goRoom('{oda}'); P.strip = W.strip; P.resetView();
            P.x = W.rooms['{oda}'].x0 + {x}; P.y = 226; P.target = null; W.camX = P.x - S9.W / 2; }}""")
        ilerle(pg, 3000)
        yol = gecici / f'{ad}.png'; pg.locator('#game').screenshot(path=str(yol))
        Image.open(yol).convert('RGB').resize((512, 288), Image.NEAREST).save(yol)   # oyun birimi boyutu: referanslar küçük kalır
        tamam = karsilastir(ad, yol) and tamam
    b.close()
print('tamam' if tamam else 'görsel fark var: cikti/regresyon/*_fark.png (bilerek yaptıysan --guncelle)')
sys.exit(0 if tamam else 1)
