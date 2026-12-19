#!/usr/bin/env python3
"""Esc menu and opening cinematic: menu opens with Esc and the button, settings toggle, the opening can be
watched again mid-night (curtain lifts after), "Baştan başla" wipes the saved run, reloads to the title screen
(not a resume) and the next session records the restart once.   python tests/menu_testi.py"""
import os, sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from tarayici_ac import ac
URL = 'file://' + os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/index.html'
HAZIR = "S9.World && S9.World.rooms.hucre && S9.World.rooms.hucre.baked && S9.View.hazir"
with sync_playwright() as p:
    b = ac(p); ctx = b.new_context(viewport={'width': 1280, 'height': 720}); pg = ctx.new_page()
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: errs.append('unexpected dialog: ' + d.type))
    pg.goto(URL); pg.wait_for_function(HAZIR, timeout=60000)
    assert pg.is_hidden('#btn-menu'), 'menu button must not show on the title screen'
    pg.keyboard.press('Escape'); assert pg.is_hidden('#menu'), 'Esc on the title screen opens nothing'
    pg.check('#opt-onay'); pg.click('#btn-start'); pg.wait_for_function("S9.Sinematik.aktif()")
    pg.keyboard.press('Escape'); pg.wait_for_function("!S9.Sinematik.aktif()")        # Esc skips the cinematic
    pg.wait_for_function("S9.State.s.sceneId === 'P1'", timeout=10000); pg.wait_for_timeout(2500)
    assert pg.is_visible('#btn-menu')
    # Esc opens, Esc closes; movement keys do nothing while it is open
    pg.keyboard.press('Escape'); assert pg.is_visible('#menu')
    x0 = pg.evaluate("S9.View.player.x"); pg.keyboard.down('KeyD'); pg.wait_for_timeout(500); pg.keyboard.up('KeyD')
    assert abs(pg.evaluate("S9.View.player.x") - x0) < 1, 'player must not move while the menu is open'
    pg.keyboard.press('Escape'); assert pg.is_hidden('#menu')
    pg.click('#btn-menu'); assert pg.is_visible('#menu')
    pg.click('#m-sound'); assert pg.evaluate("S9.View.settings.sound === false"); pg.click('#m-sound')
    os.makedirs('cikti/ekran/menu', exist_ok=True); pg.locator('#wrap').screenshot(path='cikti/ekran/menu/1_menu.png')
    # watch the opening again: plays over the night, curtain lifts after
    pg.click('#m-acilis'); pg.wait_for_function("S9.Sinematik.aktif()"); assert pg.is_hidden('#menu')
    pg.wait_for_timeout(1500); pg.click('#sin-gec'); pg.wait_for_function("!S9.Sinematik.aktif()"); pg.wait_for_timeout(1200)
    assert pg.is_hidden('#curtain'), 'curtain must lift after watching the opening again'
    assert pg.evaluate("S9.State.s.sceneId") == 'P1', 'the night goes on'
    # start over: confirm step, then reload to the title screen without the leave prompt
    pg.keyboard.press('Escape'); pg.click('#m-bastan'); pg.locator('#wrap').screenshot(path='cikti/ekran/menu/2_onay.png')
    pg.click('#m-vazgec'); assert pg.is_visible('#m-bastan')
    pg.click('#m-bastan')
    with pg.expect_navigation(): pg.click('#m-evet')
    pg.wait_for_function(HAZIR, timeout=60000)
    assert pg.is_visible('#title'), 'after start over the title screen shows (no resume)'
    pg.check('#opt-onay'); pg.click('#btn-start'); pg.wait_for_function("S9.Sinematik.aktif()"); pg.click('#sin-gec')
    pg.wait_for_function("S9.State.s.sceneId === 'P1'", timeout=10000)
    n = pg.evaluate("S9.EventLog.events.filter(e => e.kind === 'yeniden_basladi').map(e => e.data.kez)")
    assert n == [1], 'restart recorded once: %r' % n
    assert not errs, errs
    # candidate package: no start over (Oğuzkan 2026-12-19); checked when the pilot build exists
    pilot = os.path.join(os.path.dirname(URL[7:]), 'cikti', 'sinyal09_pilot.html')
    if os.path.exists(pilot):
        p2 = b.new_context(viewport={'width': 1280, 'height': 720}).new_page(); p2.on('pageerror', lambda e: errs.append(str(e)))
        p2.goto('file://' + pilot); p2.wait_for_function("window.S9 && S9.View && S9.View.hazir", timeout=60000)
        p2.evaluate("document.querySelectorAll('#title input[type=checkbox]').forEach(c => c.checked || c.click())"); p2.click('#btn-start')
        p2.wait_for_function("S9.Sinematik.aktif()"); p2.click('#sin-gec'); p2.wait_for_timeout(2500)
        p2.keyboard.press('Escape'); assert p2.is_visible('#menu') and p2.locator('#m-bastan').count() == 0, 'pilot build must not offer start over'
        assert p2.locator('#m-acilis').count() == 1
    print('✓ menu: Esc/button open-close, input blocked, settings, opening replay, start over -> title, restart logged once, no start over in the pilot build')
    b.close()
