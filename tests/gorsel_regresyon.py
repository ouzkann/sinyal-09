"""Görsel regresyon: birkaç sabit sahnenin ekran görüntüsünü referansla karşılaştırır.
Fikir game-qa skill'inden (opusgamelabs/game-creator), bizim tests/ yapısına uyarlandı: Vite ve ayrı sunucu yok.
Tekrarlanabilirlik: oyun döngüsü durdurulur (V.running=false); her sahneden önce zamana bağlı tüm görüntü
durumu sıfırlanır (W.t, Mood, kapı açıklığı V.reveal ve kapılar, hücre sıvısı _live/_lt, karakter saatleri,
canlılık zerreleri ve _cn* sayaçları),
Math.random yeniden tohumlanır, sonra sabit 1/60 sn adımla 180 kare V.update ve tek V.render. Böylece sayfanın
açılışta kaç kare koştuğu (görsel yükleme süresi) sonucu etkilemez.
  python tests/gorsel_regresyon.py              → karşılaştır (fark varsa çıkış 1, fark görselleri cikti/regresyon/)
  python tests/gorsel_regresyon.py --guncelle   → referansları yeniden yaz (görsel değişikliği bilerek yapınca)
Referanslar: tests/referans/*.png. Eşik: piksellerin %0,5'inden fazlası 24'ten çok değişirse fark sayılır."""
import sys, pathlib
sys.stdout.reconfigure(encoding='utf-8')  # Windows konsolu (cp1254) ✓ işaretini basamıyordu
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
from tarayici_ac import ac

KOK = pathlib.Path(__file__).resolve().parent.parent
URL = KOK.joinpath('index.html').as_uri()
REF = KOK / 'tests' / 'referans'
FARK = KOK / 'cikti' / 'regresyon'
GUNCELLE = '--guncelle' in sys.argv
ESIK_DEGER, ESIK_ORAN = 24, 0.005

TOHUM = """(window.__tohum = () => { let a = 0x5199; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();"""

# Bir sahneyi zamandan bağımsız kurar ve çizer (oyun döngüsü durdurulmuş olmalı)
SABITLE = """([oda, x]) => {
  const W = S9.World, V = S9.View, P = V.player, M = S9.Mood;
  V.running = false; __tohum();
  W.goRoom(oda); P.strip = W.strip; P.resetView();
  Object.assign(P, { x: W.rooms[oda].x0 + x, y: 226, target: null, auto: null, tw: null, dir: { dx: 0, dy: 0 }, t: 0, anim: 'idle', face: 1 });
  V.npcs.forEach((n, i) => { n.t = i * 0.37; });
  W.t = 0; M.t = 0; M.cur = null; M.since = 0; M.prev = undefined;
  V.reveal = {}; V.lastDt = 0; V.lockFlash = null;
  for (const R of Object.values(W.rooms)) { delete R._live; delete R._lt; }
  for (const d of W.doors) Object.assign(d, { open: 0, vel: 0, want: 0, wait: 0, dust: 0, wasMoving: false, moving: false });
  if (S9.Canli) S9.Canli.sifirla();   // karakter canlılığı: zerreler, izler ve karakter başı sayaçlar (view/2d/world/canli.js)
  for (const a of [P].concat(V.npcs)) for (const k of Object.keys(a)) if (k.startsWith('_cn')) delete a[k];
  W.camX = P.x - S9.W / 2;
  for (let i = 0; i < 180; i++) V.update(1 / 60);
  V.render();
}"""

# (ad, oda, x): oyuncu oraya konur, 3 sn'lik sabit adım ilerlenir, görüntü alınır
SAHNELER = [('vardiya', 'vardiya', 260), ('koridor', 'koridor', 200), ('hucre', 'hucre', 250), ('yemek', 'yemek', 200)]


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
    b = ac(p); pg = b.new_page(viewport={'width': 1024, 'height': 576})
    pg.add_init_script(TOHUM); pg.clock.install(time=0)
    pg.goto(URL)
    for _ in range(600):
        # açılış bitmeli (görseller hazır + kayıt/devam kararı: başlık ekranı sonra açılır, view/2d/devam.js)
        if pg.evaluate("!!(window.S9 && S9.World && S9.World.rooms && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir)"): break
        pg.clock.run_for(100); pg.wait_for_timeout(20)
    gecici = KOK / 'cikti' / 'regresyon_son'; gecici.mkdir(parents=True, exist_ok=True)
    tamam = True
    for ad, oda, x in SAHNELER:
        pg.evaluate("document.getElementById('title').classList.add('hidden')")
        pg.evaluate(SABITLE, [oda, x])
        yol = gecici / f'{ad}.png'; pg.locator('#game').screenshot(path=str(yol))
        Image.open(yol).convert('RGB').resize((512, 288), Image.NEAREST).save(yol)   # oyun birimi boyutu: referanslar küçük kalır
        tamam = karsilastir(ad, yol) and tamam
    b.close()
print('tamam' if tamam else 'görsel fark var: cikti/regresyon/*_fark.png (bilerek yaptıysan --guncelle)')
sys.exit(0 if tamam else 1)
