"""Yeni kurgu (4 perde): tek geceyi tarayıcıda baştan sona oynatır (metodik ve iş birlikçi aday).
Diyaloglar ve seçimler klavyeyle, cihaz ekranlarının düğmeleri gerçek tıklamayla. Odalar arası geçişte
oyuncu kapıdan yürütülmez, yerine konur (kapı ayrı testte). Her ekranın görüntüsü alınır.
  python3 tests/tarayici_tum_gece.py [URL] [çıktı klasörü]    (motor: TARAYICI=chromium|firefox|webkit)"""
import sys, os, json, pathlib
sys.stdout.reconfigure(encoding='utf-8')  # Windows konsolu (cp1254)
from playwright.sync_api import sync_playwright
from tarayici_ac import ac
URL = sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent.joinpath('index.html').as_uri()
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cikti', 'ekran', 'gece')
os.makedirs(OUT, exist_ok=True)
ANS = {'P1_SEL_FIX': 'P1F_1', 'ARA_YAN': 'Y1', 'P2_EL': 'P2E_1', 'P3_KAYIT': 'P3K_2', 'P4_MR1': 'M1_1', 'P4_EL': 'EL_1', 'P4_MR2': 'M2_2', 'P4_YUZ': 'YZ_1', 'P4_KAP': 'KP_1'}
n = [0]

TASAN = []
def shot(pg, name):
    # paneller kaydırma gerektirmemeli (Oğuzkan 2026-12-12): görünür panelin içeriği kutusuna sığmalı ve ekranın içinde kalmalı
    t = pg.evaluate("() => { const p = document.getElementById('panel'); if (!p || p.classList.contains('hidden')) return null; const r = p.getBoundingClientRect(), w = document.getElementById('wrap').getBoundingClientRect(); const o = getComputedStyle(p).overflowY; let alt = 0; p.querySelectorAll('*').forEach(e => { if (e.closest('.side-paper')) return; alt = Math.max(alt, e.getBoundingClientRect().bottom); }); return { kaydirma: (o === 'auto' || o === 'scroll') ? 99 : Math.max(0, Math.round(alt - r.bottom)), ust: Math.round(r.top - w.top), alt: Math.round(w.bottom - r.bottom), sol: Math.round(r.left - w.left), sag: Math.round(w.right - r.right) } }")
    if t and (t['kaydirma'] > 1 or min(t['ust'], t['alt'], t['sol'], t['sag']) < 0): TASAN.append((name, t))
    n[0] += 1; pg.locator('#wrap').screenshot(path=f'{OUT}/{n[0]:02d}_{name}.png')

def S(pg, js): return pg.evaluate(js)

def drain(pg, limit=80):
    """diyaloğu ilerlet; seçim çıkınca kişiliğin cevabının numarasına bas"""
    for _ in range(limit):
        st = S(pg, "() => ({ d: !!S9.State.s.ui.dialog, c: S9.State.s.ui.choice && { q: S9.State.s.ui.choice.qid, o: S9.State.s.ui.choice.options.map(x=>x.id) }, busy: S9.Director.busy || S9.Director.ovBusy, p: !!S9.State.s.ui.panel })")
        if st['c']:
            q = st['c']['q']; i = st['c']['o'].index(ANS.get(q, st['c']['o'][0])) + 1
            pg.wait_for_timeout(300); pg.keyboard.press(f'Digit{i}'); pg.wait_for_timeout(350)
        elif st['d']:
            pg.keyboard.press('Space'); pg.wait_for_timeout(120)
            if S(pg, "!!S9.State.s.ui.dialog"): pg.keyboard.press('Space')
            pg.wait_for_timeout(200)
        elif st['p']: return   # a device panel is waiting for the player
        elif st['busy']: pg.wait_for_timeout(250)
        else: return

def act(pg, oid, wait=400):
    S(pg, f"S9.Cmd.dispatch({{type:'interact', objectId:'{oid}'}})"); pg.wait_for_timeout(wait)

def place(pg, room, x):
    # odalar ayrı şeritlerde: önce o odaya geç (kapı yürüyüşü ayrı test), sonra oyuncuyu yerleştir
    S(pg, f"() => {{ const W = S9.World, P = S9.View.player; if (W.goRoom) {{ W.goRoom('{room}'); P.strip = W.strip; }} P.resetView && P.resetView(); P.x = W.rooms['{room}'].x0 + {x}; P.y = 226; P.target = null; }}"); pg.wait_for_timeout(700)

def click(pg, a, extra=''):
    loc = pg.locator(f'#panel [data-a="{a}"]{extra}').first
    try:
        loc.click(timeout=8000)
    except Exception:
        # slow runners: panel buttons can stay "not stable" while a panel re-renders; force the click
        loc.click(force=True, timeout=8000)
    pg.wait_for_timeout(350)

def wait_until(pg, js, ms=20000):
    try:
        pg.wait_for_function(js, timeout=ms)
    except Exception:
        # takılınca durumu dök: hangi sahne, hangi bayrak, kim nerede
        print('BEKLENEN:', js)
        print('DURUM:', json.dumps(S(pg, "() => ({ sahne: S9.State.s.sceneId, saat: S9.State.clockStr(), ui: { d: !!S9.State.s.ui.dialog, c: !!S9.State.s.ui.choice, p: !!S9.State.s.ui.panel, kilit: S9.State.s.ui.locked }, mesgul: [S9.Director.busy, S9.Director.ovBusy, S9.Director.queue.length], oyuncu: [S9.View.player.strip, Math.round(S9.View.player.x)], npc: S9.View.npcs.map(n => [n.id, n.strip, Math.round(n.x), Math.round(n.y), n.visible, n.cur && n.cur.type]) })"), ensure_ascii=False))
        raise

# Kayıt/devam (docs/TASARIM_KAYIT_DEVAM.md): sayfa yenilenir, oyun kaldığı yerden sürmeli.
# Denetim: önceki olaylar aynen duruyor + bir sayfa_yenilendi; sahne, açık seçim/panel, oyuncu konumu aynı.
DURUM_JS = "() => ({ olaylar: S9.EventLog.events.map(e => e.kind + ' ' + e.eventId), sahne: S9.State.s.sceneId, secim: S9.State.s.ui.choice && S9.State.s.ui.choice.qid, panel: S9.State.s.ui.panel && S9.State.s.ui.panel.type, diyalog: S9.State.s.ui.dialog && S9.State.s.ui.dialog.lineId, oyuncu: [S9.View.player.strip, Math.round(S9.View.player.x)], sayaclar: Object.keys(S9.Timers.list) })"
YENILEMELER = []

def until_choice(pg, ms=20000):
    # diyaloğu seçim çıkana kadar ilerlet (seçime cevap verme)
    for _ in range(int(ms / 250)):
        if S(pg, "!!S9.State.s.ui.choice"): return
        if S(pg, "!!S9.State.s.ui.dialog"): pg.keyboard.press('Space')
        pg.wait_for_timeout(250)
    raise RuntimeError('seçim çıkmadı')

def yenile(pg, ad):
    once = S(pg, DURUM_JS)
    pg.reload()
    pg.wait_for_function("window.S9 && S9.Devam && S9.Kayit && S9.Kayit.kip === 'kaydet' && !S9.Devam.yukleniyor && S9.View.started", timeout=60000)
    pg.wait_for_timeout(700)
    sonra = S(pg, DURUM_JS)
    n = len(once['olaylar']); sorun = []
    if sonra['olaylar'][:n] != once['olaylar']: sorun.append('önceki olaylar değişti')
    if 'sayfa_yenilendi KAYIT' not in sonra['olaylar'][n:]: sorun.append('sayfa_yenilendi yok')
    for k in ('sahne', 'secim', 'panel', 'diyalog'):
        if sonra[k] != once[k]: sorun.append(k + ': ' + str(once[k]) + ' → ' + str(sonra[k]))
    if sonra['oyuncu'][0] != once['oyuncu'][0] or abs(sonra['oyuncu'][1] - once['oyuncu'][1]) > 2: sorun.append('oyuncu ' + str(once['oyuncu']) + ' → ' + str(sonra['oyuncu']))
    if not set(once['sayaclar']) <= set(sonra['sayaclar']): sorun.append('sayaç kayboldu: ' + str(once['sayaclar']) + ' → ' + str(sonra['sayaclar']))
    shot(pg, 'yenileme_' + ad)
    YENILEMELER.append(ad + ': ' + ('tamam' if not sorun else '; '.join(sorun)) + ' · ' + str(n) + ' olay · sayaçlar ' + ','.join(sonra['sayaclar']))
    print('yenileme', YENILEMELER[-1])
    if sorun: raise RuntimeError('yenileme ' + ad + ': ' + '; '.join(sorun))

with sync_playwright() as p:
    b = ac(p, os.environ.get('TARAYICI', 'chromium')); VP = [int(x) for x in os.environ.get('SINYAL_VP', '1536x864').split('x')]; pg = b.new_page(viewport={'width': VP[0], 'height': VP[1]})   # SINYAL_VP=1024x576 ile küçük ekranda da koşar
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'fonts.g' not in m.text and errs.append(m.text))
    pg.on('dialog', lambda d: d.accept())   # sayfadan çıkış uyarısı (beforeunload): yenilemeye izin ver
    pg.goto(URL); pg.wait_for_function("S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir", timeout=60000)
    shot(pg, 'baslik')
    assert pg.is_disabled('#btn-start'), 'Başla must be locked until consent is checked'
    pg.check('#opt-onay'); pg.click('#btn-start')
    # opening cinematic: plays before the session starts (no log), Space advances, Geç skips it whole
    pg.wait_for_function("S9.Sinematik && S9.Sinematik.aktif()", timeout=10000); pg.wait_for_timeout(2600); shot(pg, 'sinematik_dag')
    assert not pg.evaluate("S9.State.s.sceneId"), 'night must not start during the cinematic'
    pg.keyboard.press('Space'); pg.keyboard.press('Space'); pg.wait_for_timeout(1200)
    assert pg.evaluate("S9.Sinematik.aktif()"), 'Space advances, it must not end the cinematic'
    pg.click('#sin-gec'); pg.wait_for_function("!S9.Sinematik.aktif()", timeout=5000)
    assert pg.evaluate("S9.Sinematik.son && S9.Sinematik.son.izlendi === false")
    pg.wait_for_timeout(2300)
    shot(pg, 's0_selin'); drain(pg); shot(pg, 's0_gorev')
    act(pg, 'terminal'); click(pg, 'open'); shot(pg, 's0_arsiv'); click(pg, 'close')
    act(pg, 'burak'); drain(pg); act(pg, 'selin'); drain(pg)
    # Perde 1
    place(pg, 'hucre', 250); drain(pg); shot(pg, 'p1_hucre')
    act(pg, 'sevgi_note'); shot(pg, 'p1_not'); click(pg, 'close')
    act(pg, 'console'); shot(pg, 'p1_konsol')
    click(pg, 'openChecklist'); click(pg, 'measure'); pg.wait_for_timeout(1200); shot(pg, 'p1_olcum'); pg.wait_for_timeout(1200)
    click(pg, 'measure'); pg.wait_for_timeout(2400); click(pg, 'closeChecklist'); click(pg, 'toReport'); shot(pg, 'p1_rapor')
    click(pg, 'redo'); pg.wait_for_timeout(2900)
    pg.fill('#calib-note', "Sevgi'nin girdiği gerilim 4,28 idi, yeniden ölçtüm: 4,82."); pg.wait_for_timeout(200)
    shot(pg, 'p1_rapor_duzeltildi'); click(pg, 'send')
    place(pg, 'vardiya', 260); pg.wait_for_timeout(600); drain(pg); shot(pg, 'p1_selin_sonrasi')
    # Perde 2: yemek odası, Hasan, Elif'in etiket isteği (P2E_1 -> gerçek mini panel), titreme ve Perde 3'e geçiş
    wait_until(pg, "S9.State.s.sceneId === 'P2' && S9.State.s.flags.araCall", 30000); drain(pg)
    place(pg, 'yemek', 200)
    wait_until(pg, "S9.State.s.sceneId === 'P2' && !!S9.State.s.ui.dialog", 30000); pg.wait_for_timeout(300); shot(pg, 'p2_ara')
    until_choice(pg); yenile(pg, '1_secim_acik'); drain(pg)
    wait_until(pg, "S9.State.s.ui.panel && S9.State.s.ui.panel.type === 'labels'", 30000); pg.wait_for_timeout(300); shot(pg, 'p2_etiket_paneli')
    click(pg, 'toggle', '[data-id="L2"]'); shot(pg, 'p2_etiket_secili'); click(pg, 'confirm'); drain(pg)
    wait_until(pg, "S9.State.s.sceneId === 'P3' && (!!S9.State.s.ui.dialog || !!S9.State.s.ui.choice || S9.State.s.flags.genOpen)", 30000); pg.wait_for_timeout(300); shot(pg, 'p3_elif')
    yenile(pg, '2_sahne_basi'); drain(pg)
    # Perde 3: serbest konuşma (ön sınav yok), jeneratör, sonuç, Burak'ın kayıt isteği
    wait_until(pg, "S9.State.s.flags.genOpen", 30000); shot(pg, 'p3_serbest')
    act(pg, 'burak'); drain(pg); act(pg, 'elif'); drain(pg)
    act(pg, 'generator'); pg.wait_for_timeout(300)
    pg.locator('#gen-slider').fill('20'); pg.wait_for_timeout(300); shot(pg, 'p3_panel'); click(pg, 'confirm')
    wait_until(pg, "!!S9.State.s.ui.dialog || !!S9.State.s.ui.choice", 15000); drain(pg); shot(pg, 'p3_sonuc')
    wait_until(pg, "S9.State.s.flags.kayitDone", 30000)
    act(pg, 'burak'); drain(pg)
    # 3c: hücre odasına inince 01:30 turu başlar (üç sayaç)
    place(pg, 'hucre', 120)
    wait_until(pg, "S9.State.s.ui.timeskip || !!S9.State.s.ui.dialog || S9.State.s.flags.tourOpen", 30000); pg.wait_for_timeout(3500); drain(pg)
    wait_until(pg, "S9.State.s.flags.tourOpen", 30000); pg.wait_for_timeout(1500); shot(pg, 'p3_tur_basi')
    for g in ['G1', 'G2', 'G3']: act(pg, 'gauge_' + g, 1300)
    act(pg, 'tablet'); click(pg, 'help', '[data-id="G3"]'); shot(pg, 'p3_tablet')
    click(pg, 'note', '[data-id="G1"]'); click(pg, 'note', '[data-id="G3"]'); click(pg, 'send'); drain(pg)
    # Perde 4a: alarm (tur gönderilince pencere beklemeden başlar)
    wait_until(pg, "S9.State.s.sceneId === 'P4' && S9.State.s.flags.alarmActive", 30000); pg.wait_for_timeout(1500); shot(pg, 'p4_alarm'); drain(pg)
    place(pg, 'hucre', 300); pg.wait_for_timeout(500)
    # Alarm kilidi regresyonu (2026-12-11): Murat'ın telsiz konuşması açıkken başka nesnelerle etkileşmek
    # (kilitli kapı, Sevgi notu) iki diyalog akışını karıştırıp üst katman zincirini kilitliyordu.
    act(pg, 'kapi_kazan', 300); act(pg, 'sevgi_note', 300); act(pg, 'kapi_kazan', 300)
    drain(pg)
    wait_until(pg, "S9.State.s.flags.murat1Done && !S9.State.s.ui.dialog && !S9.State.s.ui.choice && !S9.Director.ovBusy", 20000)
    act(pg, 'console'); click(pg, 'openProcedure'); click(pg, 'select', '[data-id="A3"]'); shot(pg, 'p4_konsol')
    yenile(pg, '3_alarm_ortasi')
    click(pg, 'closeProcedure'); click(pg, 'pumpStop'); click(pg, 'close'); drain(pg)
    act(pg, 'valve', 1200); drain(pg)
    act(pg, 'console'); click(pg, 'pumpStart'); pg.wait_for_timeout(500); drain(pg)
    wait_until(pg, "S9.State.s.flags.alarmDone", 30000); shot(pg, 'p4_sonrasi')
    act(pg, 'recorder'); click(pg, 'play'); shot(pg, 'p4_kayit'); click(pg, 'close')
    # Perde 4b: vardiya odasına dönünce 05:45 devir (pencere bekleme yok)
    place(pg, 'vardiya', 100)
    wait_until(pg, "S9.State.s.flags.handoverOpen && !S9.Director.busy", 30000); shot(pg, 'p4_safak')
    # sekme gizlenip geri gelince günlüğe tab_hidden / tab_visible yazılmalı (sayaçlar durmaz)
    pg.evaluate("""() => { const set = (h) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true });
      document.dispatchEvent(new Event('visibilitychange')); }; set(true); set(false); }""")
    act(pg, 'devir')
    for f, v in [('calib', 'fixed'), ('genrec', 'exact'), ('tour', 'all'), ('alarm', 'fixed')]: click(pg, 'set', f'[data-field="{f}"][data-value="{v}"]')
    for f, v in [('diffs', 'G1'), ('diffs', 'G2'), ('diffs', 'G3')]: click(pg, 'toggle', f'[data-field="{f}"][data-value="{v}"]')
    shot(pg, 'p4_form'); click(pg, 'sign')
    drain(pg); pg.wait_for_timeout(500); drain(pg); shot(pg, 'p4_son')
    wait_until(pg, "S9.State.s.flags.canLeave", 30000)
    act(pg, 'exit', 3200); pg.wait_for_timeout(800); shot(pg, 'kapanis')
    ev = S(pg, "S9.Rules ? S9.Rules.summarize(S9.Rules.evaluate(S9.EventLog.events)).map(s => s.id + ' ' + s.balance + (s.enough ? '' : ' (sınırlı)')) : 'site paketi: puanlama yok (sunucuda)'")
    res = S(pg, "({ kareIst: S9.EventLog.events.filter(e => e.kind === 'frame_stats').map(e => e.data.sahne + ' p95 ' + e.data.p95 + ' iş p95 ' + e.data.isP95 + ' kayıp ' + e.data.kayipMs), sekme: S9.EventLog.events.filter(e => e.kind.startsWith('tab_')).map(e => e.kind), ended: S9.State.s.ui.ended, scene: S9.State.s.sceneId, clock: S9.State.clockStr(), errors: S9.EventLog.events.filter(e => e.kind === 'script_error').map(e => e.eventId + ': ' + e.data.message) })")
    print(json.dumps(res, ensure_ascii=False)); print(ev)
    print('sayfa hataları:', errs)
    print('panel taşması:', TASAN)
    assert not TASAN, 'paneller ekrana sığmıyor / kaydırma gerekiyor'
    print('yenilemeler:', YENILEMELER)
    b.close()
    # zaman adaleti ölçümü: her sahnenin kare istatistiği ve sekme olayları günlükte
    olcum = len(set(k.split(' ')[0] for k in res['kareIst'])) >= 4 and res['sekme'][-2:] == ['tab_hidden', 'tab_visible']
    if not olcum: print('cihaz ölçümü eksik: frame_stats 4 perde, tab_hidden/tab_visible bekleniyordu')
    sys.exit(0 if res['ended'] and not res['errors'] and not errs and olcum and len(YENILEMELER) == 3 else 1)
