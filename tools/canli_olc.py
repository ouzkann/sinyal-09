"""Canlılık efektlerinin çizim maliyeti: aynı sahnede efektler açık / kapalı ms/kare (update + render).
  python tools/canli_olc.py              → normal CPU, 4× ve 6× yavaşlatılmış CPU (Chromium CDP)
  python tools/canli_olc.py --yavas 4    → yalnız 4×
Efektler: view/2d/world/canli.js (S9.Canli.ayar: nefes, ikincil, iz, buhar, gölge, kenar + alarm ayrımı)
ve life.js'in bu turda eklenen oda efektleri (S9.Life.yeni: ekran parıltısı, hüzme tozu).
Sahneler: dört oda (oyuncu yürüyor: adım zerresi üretilir) + vardiyada alarm (ayrım katmanı çalışır).
Açık ve kapalı turlar sırayla, 3'er kez; her biri 30 kare, ortanca alınır. Her kare sonunda tuvalden
1 piksel okunur (GPU kuyruğu boşalır). Sonuç cikti/perf/canli.json."""
import sys, json, pathlib, statistics
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tests'))
from tarayici_ac import ac

KOK = pathlib.Path(__file__).resolve().parent.parent
URL = KOK.joinpath('index.html').as_uri() + '?yeni=1'
SAHNELER = [('vardiya', 'vardiya', 180, None), ('koridor', 'koridor', 120, None), ('hucre', 'hucre', 180, None),
            ('yemek', 'yemek', 160, None), ('alarm (vardiya)', 'vardiya', 180, 'ALARM')]
KARE, TUR = 30, 3
yavaslar = [int(sys.argv[sys.argv.index('--yavas') + 1])] if '--yavas' in sys.argv else [1, 4, 6]

OLC = """([oda, x, mood, acik, kare]) => {
  const W = S9.World, V = S9.View, P = V.player, g = V.ctx;
  for (const k in S9.Canli.ayar) S9.Canli.ayar[k] = acik; S9.Life.yeni = acik;
  V.running = false; V.moodOverride = mood;
  W.goRoom(oda); P.strip = W.strip; P.resetView(); P.x = W.rooms[oda].x0 + x; P.y = 226; P.target = null;
  P.auto = null; W.camX = P.x - S9.W / 2; S9.Canli.sifirla();
  const flush = () => g.getImageData(0, 0, 1, 1);
  for (let i = 0; i < 20; i++) { V.update(1 / 60); V.render(); }   // ısınma, alarm ışığı otursun
  let yon = 1; P.walkTo(P.x + 120, 226);
  flush();
  const t0 = performance.now();
  for (let i = 0; i < kare; i++) {
    if (!P.auto) { yon = -yon; P.walkTo(P.x + 120 * yon, 226); }
    V.update(1 / 60); V.render(); flush();
  }
  const ms = (performance.now() - t0) / kare;
  P.auto = null; V.moodOverride = null;
  return ms;
}"""

sonuc = {}
with sync_playwright() as p:
    b = ac(p)
    pg = b.new_page(viewport={'width': 1024, 'height': 576})
    pg.goto(URL)
    pg.wait_for_function('window.S9 && S9.View && S9.View.hazir', timeout=60000)
    pg.evaluate("document.getElementById('title').classList.add('hidden')")
    cdp = pg.context.new_cdp_session(pg)
    for yv in yavaslar:
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': yv})
        for ad, oda, x, mood in SAHNELER:
            kapali, acik = [], []
            for _ in range(TUR):
                kapali.append(pg.evaluate(OLC, [oda, x, mood, False, KARE]))
                acik.append(pg.evaluate(OLC, [oda, x, mood, True, KARE]))
            k, a = statistics.median(kapali), statistics.median(acik)
            sonuc.setdefault(f'{yv}x', {})[ad] = {'kapali_ms': round(k, 2), 'acik_ms': round(a, 2), 'fark_ms': round(a - k, 2),
                                                  'fark_yuzde': round((a - k) / k * 100, 1)}
            print(f'CPU {yv}×  {ad:16s} kapalı {k:6.2f} ms   açık {a:6.2f} ms   fark {a - k:+5.2f} ms ({(a - k) / k * 100:+.1f}%)', flush=True)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    surum = b.version
    b.close()
cikti = KOK / 'cikti' / 'perf'; cikti.mkdir(parents=True, exist_ok=True)
(cikti / 'canli.json').write_text(json.dumps({'tarayici': surum, 'kare': KARE, 'tur': TUR, 'sonuc': sonuc}, ensure_ascii=False, indent=1), encoding='utf-8')
print('yazıldı: cikti/perf/canli.json')
