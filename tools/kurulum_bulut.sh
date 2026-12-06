#!/usr/bin/env bash
# SİNYAL 09 · Linux/bulut kurulumu (claude.ai/code bulut oturumu, GitHub Actions, temiz Ubuntu).
# Depo kökünden:   bash tools/kurulum_bulut.sh
# Ne yapar: Node paketleri (npm ci), Python paketleri (playwright pillow numpy scipy), Chromium.
# Chromium indirilemezse (bulutta ağ kısıtı) sistemdeki Chrome'u bulur; testler onu tests/tarayici_ac.py ile kullanır.
# Ortam değişkenleri: SINYAL_PW_INDIRME=0 → Playwright Chromium'u hiç indirme (sistem Chrome'unu dene).
set -u
cd "$(dirname "$0")/.."
adim() { printf '\n== %s\n' "$*"; }
hata=0

adim "Node ve Python"
node --version || { echo "Node yok (18+ gerekir)"; exit 1; }
PY=$(command -v python3 || command -v python) || { echo "Python yok (3.11+ gerekir)"; exit 1; }
"$PY" --version
# package.json betikleri `python` çağırır (Windows'ta python3 yok); Linux'ta yoksa kısayol aç
if ! command -v python >/dev/null 2>&1; then
  mkdir -p "$HOME/.local/bin" && ln -sf "$PY" "$HOME/.local/bin/python"
  export PATH="$HOME/.local/bin:$PATH"
  echo "python → $PY kısayolu: ~/.local/bin/python (kalıcı olsun diye PATH'e ekle: export PATH=\"\$HOME/.local/bin:\$PATH\")"
fi

adim "npm paketleri (terser, prettier, axe-core)"
npm ci --no-audit --no-fund || npm i --no-audit --no-fund || hata=1

adim "Python paketleri"
PAKET="playwright pillow numpy scipy"
"$PY" -m pip install -q $PAKET 2>/dev/null \
  || "$PY" -m pip install -q --user $PAKET 2>/dev/null \
  || "$PY" -m pip install -q --user --break-system-packages $PAKET \
  || { echo "pip kurulumu başarısız"; hata=1; }

adim "Chromium"
if [ "${SINYAL_PW_INDIRME:-1}" != "0" ]; then
  # sistem kütüphaneleri root/sudo ile kurulabiliyorsa --with-deps, yoksa yalnız tarayıcı
  if [ "$(id -u)" = "0" ] || sudo -n true 2>/dev/null; then
    timeout 300 "$PY" -m playwright install --with-deps chromium || echo "(playwright install başarısız)"
  else
    timeout 300 "$PY" -m playwright install chromium || echo "(playwright install başarısız)"
  fi
fi
# Gerçekten açılıyor mu? (indirme sessizce başarısız olabiliyor: o zaman sistem Chrome'u)
"$PY" - <<'EOF' || hata=1
import sys; sys.path.insert(0, 'tests')
from playwright.sync_api import sync_playwright
from tarayici_ac import ac
with sync_playwright() as p:
    b = ac(p); print('tarayıcı açıldı:', b.browser_type.name, b.version); b.close()
EOF

adim "Sonuç"
if [ $hata = 0 ]; then
  echo "kurulum tamam. Sıradaki: npm test && npm run test:tarayici && npm run test:gorsel && npm run test:erisim && npm run site"
else
  echo "kurulumda hata var (yukarıya bak)"; exit 1
fi
