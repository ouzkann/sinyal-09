"""Erişilebilirlik denetimi (axe-core): başlık ekranı, diyalog, seçim ve cihaz paneli.
Fikir game-qa skill'inden (opusgamelabs/game-creator), bizim tests/ yapısına uyarlandı: Vite yok,
oyun dosyadan açılır, axe node_modules'tan sayfaya eklenir. Oyun tuvalinin (canvas) içi denetlenmez;
yalnız HTML arayüzü (başlık, diyalog, seçim, panel).
  python tests/erisilebilirlik.py            → ihlal tablosu, cikti/erisilebilirlik.json
Rapor kipinde çıkış kodu 0; --kati ile 'critical' ya da 'serious' ihlal varsa 1. Gereken: npm i (axe-core)."""
import sys, os, json, pathlib
sys.stdout.reconfigure(encoding='utf-8')  # Windows konsolu (cp1254)
from playwright.sync_api import sync_playwright
from tarayici_ac import ac

KOK = pathlib.Path(__file__).resolve().parent.parent
URL = KOK.joinpath('index.html').as_uri()
AXE = KOK.joinpath('node_modules', 'axe-core', 'axe.min.js')
CIKTI = KOK.joinpath('cikti', 'erisilebilirlik.json')
AGIR = ('critical', 'serious')


def denetle(pg, ad, kapsam):
    pg.add_script_tag(path=str(AXE))
    r = pg.evaluate("""async (sel) => {
        const res = await axe.run(sel, { resultTypes: ['violations'] });
        return res.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length,
            hedef: v.nodes.slice(0, 3).map(x => x.target.join(' ')),
            veri: v.nodes.slice(0, 3).map(x => (x.any[0] && x.any[0].data) || null) }));
    }""", kapsam)
    print(f'— {ad}: {len(r)} ihlal')
    for v in r:
        print(f"    [{v['impact']}] {v['id']} ×{v['n']}: {v['help']}  ({', '.join(v['hedef'])})")
        for d in v.get('veri') or []:
            if d and 'contrastRatio' in d: print(f"        karşıtlık {d['contrastRatio']} (gereken {d.get('expectedContrastRatio')}), yazı {d.get('fgColor')} zemin {d.get('bgColor')}")
    return {'ekran': ad, 'ihlaller': r}


def bekle_durum(pg, js, ms=20000):
    pg.wait_for_function(js, timeout=ms)


with sync_playwright() as p:
    b = ac(p); pg = b.new_page(viewport={'width': 1536, 'height': 864})
    pg.goto(URL); pg.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    sonuc = [denetle(pg, 'başlık ekranı', '#title')]
    pg.check('#opt-onay'); pg.click('#btn-start'); pg.wait_for_function("S9.Sinematik.aktif()"); pg.click('#sin-gec')
    bekle_durum(pg, "!!S9.State.s.ui.dialog"); pg.wait_for_timeout(400)
    sonuc.append(denetle(pg, 'diyalog', '#dialog'))
    # ilk seçime kadar ilerle (S0 sonunda yok; konsol paneli ve S1 seçimine gerek yok: panel yeter)
    for _ in range(60):
        if not pg.evaluate("!!S9.State.s.ui.dialog"): break
        pg.keyboard.press('Space'); pg.wait_for_timeout(250)
    pg.evaluate("S9.Cmd.dispatch({type:'interact', objectId:'terminal'})"); pg.wait_for_timeout(500)
    if pg.evaluate("!!S9.State.s.ui.panel"):
        sonuc.append(denetle(pg, 'cihaz paneli (terminal)', '#panel'))
    b.close()

CIKTI.parent.mkdir(parents=True, exist_ok=True)
CIKTI.write_text(json.dumps(sonuc, ensure_ascii=False, indent=1), encoding='utf-8')
agir = [v for s in sonuc for v in s['ihlaller'] if v['impact'] in AGIR]
print(f'toplam ağır ihlal (critical/serious): {len(agir)} · ayrıntı: {CIKTI}')
sys.exit(1 if agir and '--kati' in sys.argv else 0)
