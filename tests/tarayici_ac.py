"""Testlerin ortak tarayıcı açıcısı (Windows ve Linux/bulut).
Sıra: SINYAL_CHROME ortam değişkeni (bir chrome/chromium yolu) → Playwright'ın kendi Chromium'u →
sistemde kurulu Chrome/Chromium (bulut oturumlarında `playwright install` indirme yapamayabiliyor,
ama /usr/bin/google-chrome bulunuyor). Firefox/WebKit için yalnız Playwright'ın kendisi denenir."""
import os, shutil

SISTEM = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
          '/opt/google/chrome/chrome', shutil.which('google-chrome') or '', shutil.which('chromium') or '']


def ac(p, motor='chromium', **kw):
    tur = getattr(p, motor)
    if motor != 'chromium': return tur.launch(**kw)
    yol = os.environ.get('SINYAL_CHROME')
    if yol: return tur.launch(executable_path=yol, **kw)
    try:
        return tur.launch(**kw)
    except Exception as hata:   # Playwright'ın Chromium'u indirilmemiş
        for y in SISTEM:
            if y and os.path.exists(y):
                print(f'(Playwright Chromium yok, sistem tarayıcısı kullanılıyor: {y})')
                return tur.launch(executable_path=y, **kw)
        raise hata
