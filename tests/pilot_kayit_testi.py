"""Pilot build end-to-end check (no server): pilot single file -> end screen save step -> downloaded file -> HR report page.
Needs `npm run pilot` and `npm run rapor` first. Screenshots go to cikti/ekran/pilot/."""
import os, sys, json, pathlib
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tarayici_ac import ac
root = pathlib.Path(__file__).resolve().parent.parent
OUT = root / 'cikti' / 'ekran' / 'pilot'; OUT.mkdir(parents=True, exist_ok=True)
ornek = json.loads((root / 'tests' / 'ornek_oturum' / 'ornek_gizleyen.json').read_text(encoding='utf-8'))
errs = []
with sync_playwright() as p:
    b = ac(p); ctx = b.new_context(viewport={'width': 1280, 'height': 720}, accept_downloads=True); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto((root / 'cikti' / 'sinyal09_pilot.html').as_uri())
    pg.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    assert pg.evaluate("typeof S9.Rules") == 'undefined', 'pilot build must not contain the scoring rules'
    assert pg.evaluate("!document.getElementById('dev')"), 'pilot build must not contain the developer panel'
    pg.keyboard.press('F9'); assert pg.evaluate("!document.getElementById('dev')")
    # jump to the end state: real session events + the real end screen
    pg.evaluate("(evs) => { S9.EventLog.events = evs; S9.State.s.ui.ended = true; S9.Screens.ended(); }", ornek['log']['events'])
    pg.wait_for_selector('#pilot-kayit'); pg.screenshot(path=str(OUT / '1_bitis_kayit.png'))
    pg.click('#end-close'); assert 'Önce' in pg.inner_text('#pilot-durum'), 'close before saving must be blocked'
    pg.fill('#pilot-etiket', 'Deneme Arkadaş'); pg.fill('#pilot-q0', 'Alarm sahnesinde takıldım')
    with pg.expect_download() as d: pg.click('#pilot-indir')   # opened locally the file download works too
    dosya = OUT / d.value.suggested_filename; d.value.save_as(str(dosya))
    assert 'Deneme_Arkadaş' in dosya.name, dosya.name
    pg.wait_for_function("document.getElementById('pilot-kod') && document.getElementById('pilot-kod').value.startsWith('S9K')")
    kod = pg.input_value('#pilot-kod'); assert len(kod) < 20000, len(kod)
    pg.screenshot(path=str(OUT / '1b_kod.png'))
    j = json.loads(dosya.read_text(encoding='utf-8'))
    assert len(j['log']['events']) == len(ornek['log']['events']) and j['etiket'] == 'Deneme Arkadaş' and 'Alarm sahnesinde takıldım' in json.dumps(j['geri'], ensure_ascii=False)
    s = json.dumps(j, ensure_ascii=False).casefold()
    assert 'evidence' not in s and 'kanıt' not in s, 'session file must not carry scores'
    pg.click('#end-close'); assert pg.evaluate("document.querySelector('#endcard .t-card').textContent.includes('Pencereyi kapatabilirsin')")
    # HR page reads the file
    hr = ctx.new_page(); hr.on('pageerror', lambda e: errs.append(str(e)))
    hr.goto((root / 'cikti' / 'ik_rapor.html').as_uri())
    hr.set_input_files('#dosya', [str(dosya), str(root / 'tests' / 'ornek_oturum' / 'ornek_metodik.json')])
    hr.wait_for_selector('tr.sec'); assert hr.locator('tr.sec').count() == 2
    hr.fill('#kod', kod); hr.click('#kodEkle'); hr.wait_for_function("document.querySelectorAll('tr.sec').length === 3")
    assert hr.inner_text('#kodHata') == '', 'pasted code decodes'
    hr.fill('#kod', 'bozuk'); hr.click('#kodEkle'); assert 'Kod' in hr.inner_text('#kodHata')
    hr.click('tr.sec >> nth=0'); assert 'Alarm sahnesinde takıldım' in hr.inner_text('#detay'), 'feedback shown in detail'
    # 2026-12-19 audit: observation cards, no axis scores, no consistency badge, no signed numbers anywhere visible
    import re as _re
    gorunen = hr.inner_text('main')
    assert 'Yüksek Tutarlılık' not in gorunen and not _re.search(r'\bdenge\b', gorunen) and 'Davranış eksenleri' not in gorunen, 'no axis verdict on the page'
    assert hr.locator('.gozlem').count() == 6 and 'Söz-eylem farkı · B6' in gorunen and 'Görev sonucu' in hr.text_content('main'), 'six scene cards, B6, task outcomes'
    assert not _re.search(r'(^|\s)[+−-]\d+(\s|$)', hr.inner_text('#liste')), 'comparison table has no signed numbers'
    hr.screenshot(path=str(OUT / '2_ik_raporu.png'), full_page=True)
    with hr.expect_download() as c: hr.click('#csv')
    assert 'Deneme Arkadaş' in pathlib.Path(c.value.path()).read_text(encoding='utf-8-sig')
    # failed resume: stored journal is damaged -> failure screen shows the reason, gives a code, and 'Baştan başla' recovers
    p2 = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); p2.on('pageerror', lambda e: errs.append(str(e)))
    url = (root / 'cikti' / 'sinyal09_pilot.html').as_uri()
    p2.goto(url); p2.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    p2.evaluate("document.querySelectorAll('#title input[type=checkbox]').forEach(c => c.click())"); p2.click('#btn-start'); p2.wait_for_timeout(4000)
    p2.evaluate("localStorage.setItem('sinyal09.gunce', localStorage.getItem('sinyal09.gunce').slice(0, -37) + ',{\"k\":\"z\",\"id\":\"yok_sayac\",\"t\":1}')")
    p2.on('dialog', lambda d: d.accept()); p2.reload()
    p2.wait_for_selector('#pilot-hata', timeout=60000); p2.screenshot(path=str(OUT / '3_hata_ekrani.png'))
    assert 'sebep' in p2.inner_text('#endcard'), 'failure reason shown'
    p2.click('#pilot-hata'); p2.wait_for_function("document.getElementById('pilot-kod').value.startsWith('S9K')")
    p2.click('#pilot-yeni'); p2.wait_for_function("window.S9 && S9.View && S9.View.hazir", timeout=60000); p2.wait_for_timeout(500)
    assert p2.evaluate("!document.getElementById('title').classList.contains('hidden')"), 'fresh start shows the title screen after recovery'
    b.close()
assert not errs, errs
print('✓ pilot: HR page shows scene cards without axis scores; no scoring in build, save step blocks early close, file has no scores, HR page loads 2 files + feedback + CSV, failed resume recovers')
