"""Çizim maliyeti ölçümü: dört odada V.render() ortalama ms/kare, isteğe bağlı bölüm dökümüyle.
  python tools/perf_olc.py                       → chromium, başsız
  python tools/perf_olc.py firefox webkit --pencere --dokum
Her kare sonunda tuvalden 1 piksel okunur (getImageData): GPU kuyruğu boşalır, ölçüm gerçek maliyeti gösterir.
Sonuç JSON olarak da yazılır: cikti/perf/<tarayıcı>_<başsız|pencere>.json"""
import sys, json, pathlib
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tests'))
from tarayici_ac import ac

import os
KOK = pathlib.Path(os.environ.get('PERF_KOK') or pathlib.Path(__file__).resolve().parent.parent)
URL = KOK.joinpath('index.html').as_uri()
ODALAR = [('vardiya', 260), ('koridor', 200), ('hucre', 250), ('yemek', 200)]
KARE = 40
tarayicilar = [a for a in sys.argv[1:] if not a.startswith('--')] or ['chromium']
pencere, dokum = '--pencere' in sys.argv, '--dokum' in sys.argv

OLC = """([oda, x, kare, dokum]) => {
  const W = S9.World, P = S9.View.player, V = S9.View, g = V.ctx;
  document.getElementById('title').classList.add('hidden');
  W.goRoom(oda); P.strip = W.strip; P.resetView(); P.x = W.rooms[oda].x0 + x; P.y = 226; P.target = null; W.camX = P.x - S9.W / 2;
  V.running = false;
  const bol = {}, sar = [];
  const flush = () => g.getImageData(0, 0, 1, 1);
  if (dokum) {
    const hedef = [[W, 'drawRoomsBack'], [W, 'drawLighting'], [W, 'drawFrontLit'], [S9.Mood, 'grade'], [S9.Mood, 'add'], [S9.Life, 'reflections'], [S9.Life, 'rims']];
    for (const [o, ad] of hedef) {
      const asil = o[ad]; sar.push([o, ad, asil]);
      o[ad] = function () { flush(); const t = performance.now(); const r = asil.apply(this, arguments); flush(); bol[ad] = (bol[ad] || 0) + performance.now() - t; return r; };
    }
  }
  for (let i = 0; i < 5; i++) { V.update(0.016); V.render(); } flush();
  for (const k in bol) bol[k] = 0;
  const t0 = performance.now();
  for (let i = 0; i < kare; i++) { V.update(0.016); V.render(); flush(); }
  const ms = (performance.now() - t0) / kare;
  for (const [o, ad, asil] of sar) o[ad] = asil;
  for (const k in bol) bol[k] = +(bol[k] / kare).toFixed(2);
  V.running = true;
  return { ms: +ms.toFixed(2), bol };
}"""

esdeger = '--esdeger' in sys.argv
# Eşdeğerlik: aynı kare (güncelleme yok, Math.random her çizimde aynı tohumla) önce şeritli (span),
# sonra şeritsiz (tam ekran) ön katmanla çizilir; tuval pikselleri birebir karşılaştırılır.
ESDEGER = """([oda]) => {
  const W = S9.World, P = S9.View.player, V = S9.View, g = V.ctx;
  document.getElementById('title').classList.add('hidden');
  V.running = false;
  const asilRandom = Math.random, asilFL = W.drawFrontLit;
  const tohum = () => { let a = 0x5199; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // render kapı açıklığını (V.reveal) kendisi ilerletir: iki çizim aynı durumdan başlasın
  // hücre odasının dyn'i de durum tutar (_live: sıvı seviyesi/baloncuk, _lt: son zaman)
  let acik = null, oda_d = null;
  const odaAl = () => Object.values(W.rooms).map(R => [R, R._live ? structuredClone(R._live) : R._live, R._lt]);
  const odaKoy = (d) => d.forEach(([R, l, t]) => { R._live = l ? structuredClone(l) : l; R._lt = t; });
  const ciz = () => { tohum(); if (acik) { V.reveal = Object.assign({}, acik); odaKoy(oda_d); } else { acik = Object.assign({}, V.reveal || {}); oda_d = odaAl(); } V.render(); return g.getImageData(0, 0, g.canvas.width, g.canvas.height).data; };
  W.goRoom(oda); P.strip = W.strip; P.resetView(); P.y = 226; P.target = null;
  const R = W.rooms[oda]; let konum = 0, farkli = 0, enCok = 0;
  for (let x = 10; x < R.w - 10; x += 16) {
    P.x = R.x0 + x; V.update(0.016); W.camX = P.x - S9.W / 2; acik = null;
    const a = ciz();
    W.drawFrontLit = function (g2, st, draw, only) { return asilFL.call(this, g2, st, draw, only); };
    const b = ciz();
    W.drawFrontLit = asilFL;
    let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
    konum++; if (n) { farkli++; enCok = Math.max(enCok, n); }
  }
  Math.random = asilRandom; V.running = true;
  return { konum, farkli, enCok };
}"""

with sync_playwright() as p:
    if esdeger:
        b = ac(p); pg = b.new_page(viewport={'width': 1024, 'height': 576}); pg.goto(URL)
        pg.wait_for_function("!!(window.S9 && S9.World && S9.World.rooms && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View && S9.View.ctx)", timeout=60000)
        hepsi = True
        for oda, _ in ODALAR:
            r = pg.evaluate(ESDEGER, [oda])
            print(f"  {oda}: {r['konum']} kamera konumu, farklı {r['farkli']} (en çok {r['enCok']} bayt)")
            hepsi = hepsi and r['farkli'] == 0
        b.close(); print('birebir aynı' if hepsi else 'FARK VAR'); sys.exit(0 if hepsi else 1)

    for ad in tarayicilar:
        b = ac(p, ad, headless=not pencere)
        pg = b.new_page(viewport={'width': 1024, 'height': 576})
        pg.goto(URL)
        pg.wait_for_function("!!(window.S9 && S9.World && S9.World.rooms && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View && S9.View.ctx)", timeout=60000)
        sonuc = {}
        for oda, x in ODALAR:
            sonuc[oda] = pg.evaluate(OLC, [oda, x, KARE, dokum])
        b.close()
        tur = 'pencere' if pencere else 'bassiz'
        ort = sum(v['ms'] for v in sonuc.values()) / len(sonuc)
        print(f"{ad:9s} {tur:8s} ort {ort:6.1f} ms/kare  " + '  '.join(f"{o} {v['ms']}" for o, v in sonuc.items()))
        if dokum:
            for o, v in sonuc.items(): print('   ', o, v['bol'])
        d = pathlib.Path(__file__).resolve().parent.parent / 'cikti' / 'perf' / os.environ.get('PERF_ETIKET', 'son'); d.mkdir(parents=True, exist_ok=True)
        (d / f'{ad}_{tur}.json').write_text(json.dumps({'ort': ort, 'odalar': sonuc}, ensure_ascii=False, indent=1), encoding='utf-8')
