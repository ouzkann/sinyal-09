"""Vardiya odasının iki etkileşim nesnesi: arşiv terminali (eski CRT, metal sehpa) ve bozuk kahve makinesi.
Oyun biriminde (1 piksel = 1 birim) elle tarif edilmiş piksel çizim. Işık: sol üstten pencerenin soğuk
ışığı, sağdan lambanın sıcak yansıması. Renk rampaları koyuda maviye, açıkta sarıya kayar (hue shift).
Çıktı: esyalar.png (RGBA) + esyalar.json (oda içindeki yeri ve ekran dikdörtgeni)."""
import numpy as np, json
from PIL import Image

X0, Y0, W, H = 88, 128, 96, 80          # odadaki yer (oda birimi)
img = np.zeros((H, W, 4), np.uint8)

def hx(c): return [int(c[i:i + 2], 16) for i in (1, 3, 5)]
STEEL = [hx(c) for c in ['#10151d', '#1a222d', '#26303d', '#344052', '#47566c', '#5f7088', '#8494a8']]
BEIGE = [hx(c) for c in ['#2c2a26', '#4a4640', '#6b655a', '#8b8373', '#a69c88', '#c0b59e', '#d8ceb6']]
RED   = [hx(c) for c in ['#2a0f12', '#4a171a', '#702320', '#963027', '#b44434', '#cf634a', '#e88a66']]
CHROM = [hx(c) for c in ['#1c2129', '#353d48', '#58626f', '#848e9b', '#b2bac4', '#dde3e8']]
SCR   = [hx(c) for c in ['#04100c', '#0a2219', '#123a2b', '#1f5a42', '#3f8f68', '#7fd0a4']]
GLASS = [hx(c) for c in ['#0e1820', '#1a2c3a', '#2d4658', '#4a6a80', '#7896ab']]
WARM  = hx('#ffb35c')

def px(x, y, c, a=255):
    x -= X0; y -= Y0
    if 0 <= x < W and 0 <= y < H: img[y, x, :3] = c; img[y, x, 3] = a
def rect(x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w): px(xx, yy, c)
def box(x, y, w, h, R, base=3):
    """gövde: üst ve sol kenar açık (pencere ışığı), alt ve sağ kenar koyu; köşede parlama"""
    rect(x, y, w, h, R[base])
    rect(x, y, w, 1, R[base + 2]); rect(x, y, 1, h, R[base + 1])
    rect(x, y + h - 1, w, 1, R[base - 2]); rect(x + w - 1, y, 1, h, R[base - 1])
    px(x, y, R[min(base + 3, len(R) - 1)])
def shadeband(x, y, w, h, R, top, bottom):
    for yy in range(h):
        i = round(top + (bottom - top) * yy / max(1, h - 1))
        rect(x, y + yy, w, 1, R[i])
def dither(x, y, w, h, c1, c2):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if (xx + yy) % 2 == 0: px(xx, yy, c2)
            else: px(xx, yy, c1)

FLOOR = 206   # ayakların değdiği çizgi (arka duvar dibi biraz önde)

# ---------------- metal sehpa (terminal altı)
box(92, 170, 46, 5, STEEL, 4)                    # tabla
rect(93, 171, 44, 1, STEEL[6])                   # ön kenar parlaması
for lx in (94, 133):                              # ayaklar
    rect(lx, 175, 3, FLOOR - 175, STEEL[3]); rect(lx, 175, 1, FLOOR - 175, STEEL[5]); rect(lx + 2, 175, 1, FLOOR - 175, STEEL[1])
rect(96, 192, 38, 2, STEEL[2]); rect(96, 192, 38, 1, STEEL[4])   # alt raf çubuğu
# alt rafta kayıt kutusu (arşiv şeridi)
box(100, 183, 14, 9, BEIGE, 2); rect(102, 185, 10, 1, BEIGE[0]); rect(102, 187, 6, 1, RED[3])
box(116, 185, 12, 7, STEEL, 3); rect(118, 187, 8, 3, STEEL[1])

# ---------------- CRT monitör
box(97, 137, 38, 31, BEIGE, 3)                    # kasa
shadeband(98, 138, 36, 29, BEIGE, 4, 2)           # yukarıdan aşağı kararan gövde
rect(97, 137, 38, 1, BEIGE[5]); rect(97, 137, 1, 31, BEIGE[4]); rect(134, 137, 1, 31, BEIGE[1]); rect(97, 167, 38, 1, BEIGE[0])
# ekran çerçevesi (içe çökük)
rect(100, 140, 30, 22, BEIGE[1]); rect(100, 140, 30, 1, BEIGE[0]); rect(100, 140, 1, 22, BEIGE[0]); rect(129, 141, 1, 21, BEIGE[3]); rect(101, 161, 29, 1, BEIGE[3])
# ekran camı: kenarları koyu, ortası yeşil ışıklı (dinamik yazı oyunda çizilir)
rect(102, 142, 26, 18, SCR[1])
rect(103, 143, 24, 16, SCR[2])
rect(104, 144, 22, 14, SCR[2])
for yy in range(143, 159, 2): rect(103, yy, 24, 1, SCR[1])   # tarama çizgileri
px(103, 143, SCR[4]); px(104, 143, SCR[3]); px(103, 144, SCR[3])   # camda yansıma (sol üst)
# ön panel: marka şeridi, düğme, ışık
rect(100, 163, 30, 3, BEIGE[3]); rect(100, 163, 30, 1, BEIGE[4])
rect(124, 164, 3, 1, (120, 255, 170)); rect(103, 164, 6, 1, BEIGE[1])
px(128, 164, BEIGE[0]); px(129, 164, BEIGE[5])
# arka çıkıntı (tüp) ve havalandırma
rect(110, 134, 14, 3, BEIGE[2]); rect(110, 134, 14, 1, BEIGE[4]); rect(111, 135, 12, 1, BEIGE[1])
# klavye
rect(99, 168, 34, 3, BEIGE[2]); rect(99, 168, 34, 1, BEIGE[4]); rect(99, 170, 34, 1, BEIGE[0])
for kx in range(101, 131, 3): px(kx, 169, BEIGE[5])
# kablo sehpadan aşağı
for i, yy in enumerate(range(171, 200)): px(136 + (1 if 180 < yy < 190 else 0), yy, STEEL[0])

# ---------------- bozuk kahve makinesi (alçak dolap üstünde)
box(143, 179, 34, 27, STEEL, 3)                   # dolap
rect(144, 180, 32, 1, STEEL[5]); rect(159, 182, 1, 22, STEEL[1]); rect(160, 182, 1, 22, STEEL[4])   # kapak çizgisi
rect(155, 190, 2, 4, CHROM[3]); rect(162, 190, 2, 4, CHROM[3])      # kulplar
rect(143, 205, 34, 1, STEEL[0])
# makine gövdesi
box(147, 143, 26, 36, RED, 4)
shadeband(148, 144, 24, 34, RED, 5, 2)
rect(147, 143, 26, 1, RED[6]); rect(147, 143, 1, 36, RED[5]); rect(172, 143, 1, 36, RED[1])
# üst krom kapak
box(146, 140, 28, 4, CHROM, 3); rect(147, 140, 26, 1, CHROM[5])
# su haznesi (cam, mavimsi) sol yan
rect(149, 147, 6, 14, GLASS[2]); rect(149, 147, 1, 14, GLASS[4]); rect(150, 155, 4, 6, GLASS[3]); px(151, 148, GLASS[4])
# ekran/kadran
rect(158, 147, 11, 6, (10, 12, 14)); rect(159, 148, 3, 1, (90, 40, 30))   # sönük ekran
rect(162, 155, 5, 5, CHROM[2]); rect(163, 156, 3, 3, CHROM[4]); px(164, 157, CHROM[0])     # düğme
# çıkış ağzı ve damlama tablası
rect(158, 163, 6, 3, CHROM[1]); rect(160, 166, 2, 2, CHROM[0])
box(152, 173, 18, 4, CHROM, 2); rect(153, 173, 16, 1, CHROM[4])
for gx in range(154, 168, 2): px(gx, 175, CHROM[0])
# boş fincan
rect(157, 169, 6, 4, BEIGE[5]); rect(157, 169, 6, 1, BEIGE[6]); rect(162, 170, 2, 2, BEIGE[3]); rect(158, 172, 4, 1, BEIGE[2])
# arıza: çapraz şerit (sarı-siyah) ve bantlı not
for i in range(0, 30):
    x, y = 147 + i, 150 + int(i * 0.75)
    c = (232, 188, 60) if (i // 3) % 2 == 0 else (30, 26, 22)
    px(x, y, c); px(x, y + 1, c); px(x, y + 2, tuple(int(v * 0.7) for v in c))
rect(161, 159, 10, 8, (226, 220, 204)); rect(161, 159, 10, 1, (240, 236, 224)); rect(170, 160, 1, 7, (176, 168, 150))
rect(163, 161, 6, 1, RED[4]); rect(162, 163, 7, 1, RED[4]); rect(163, 165, 5, 1, RED[3])   # el yazısı "ARIZALI"
rect(164, 158, 3, 2, (200, 196, 180, ))                                                     # bant

# ---------------- seçici kontur (komşu rengin koyusu, maviye kaydırılmış) + sağdan sıcak kenar
op = img[..., 3] > 0
out = img.copy()
for y in range(H):
    for x in range(W):
        if op[y, x]: continue
        nb = [img[yy, xx, :3].astype(float) for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1))
              if 0 <= yy < H and 0 <= xx < W and op[yy, xx]]
        if nb:
            c = np.mean(nb, axis=0) * 0.4 * np.array([0.85, 0.9, 1.15]) + np.array([4, 5, 10])
            out[y, x, :3] = np.clip(c, 0, 255); out[y, x, 3] = 235
# zeminde temas gölgesi
for x in range(W):
    for yy in (FLOOR - Y0, FLOOR - Y0 + 1):
        if 0 <= yy < H and out[yy, x, 3] == 0 and (op[:, x].any()):
            out[yy, x] = (8, 10, 16, 120 if yy == FLOOR - Y0 else 60)
for y in range(H):   # lambaya bakan sağ kenarlara hafif sıcak ton
    row = np.nonzero(op[y])[0]
    for x in row:
        if x + 1 < W and not op[y, x + 1] and y < 44:
            c = out[y, x, :3].astype(float); out[y, x, :3] = np.clip(c * 0.75 + np.array(WARM) * 0.25, 0, 255)

Image.fromarray(out, 'RGBA').save('esyalar.png')
json.dump({'x': X0, 'y': Y0, 'w': W, 'h': H, 'screen': [104, 144, 22, 14]}, open('esyalar.json', 'w'))
big = Image.new('RGBA', (W, H), (52, 62, 78, 255)); big.alpha_composite(Image.fromarray(out, 'RGBA'))
big.resize((W * 6, H * 6), Image.NEAREST).save('/home/claude/work/shots/esyalar_buyuk.png')
print('ok')
