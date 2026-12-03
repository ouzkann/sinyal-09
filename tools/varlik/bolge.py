"""Oyuncu karelerini bölgelere ayırır (renk + kare içindeki yükseklik). Türetilen karakterlerin
yeniden boyanması bu bölgelere göre yapılır."""
import numpy as np
from PIL import Image

NAMES = ['bos', 'ceket', 'bant', 'atki', 'canta', 'ten', 'sac', 'pantolon', 'bot', 'manset', 'eldiven', 'diger']

def segment(frame_rgba):
    a = np.array(frame_rgba)
    rgb = a[..., :3]; alpha = a[..., 3] > 0
    hsv = np.array(Image.fromarray(rgb).convert('HSV')).astype(int)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    h, w = alpha.shape
    ys, xs = np.nonzero(alpha)
    top, bot = ys.min(), ys.max()
    rel = (np.arange(h)[:, None] - top) / max(1, bot - top)  # 0 saç tepesi, 1 ayak
    rel = np.repeat(rel, w, 1)
    lab = np.full(alpha.shape, 11)
    lab[~alpha] = 0
    dark = V < 62
    olive = (H >= 30) & (H <= 70) & (S >= 45) & (V < 175)
    yellow = (H >= 17) & (H <= 34) & (S >= 115) & (V >= 95)
    grey = (S < 55) & (V >= 120)
    red = ((H <= 12) | (H >= 238)) & (S >= 95) & (V >= 50)
    skin = (H >= 6) & (H <= 24) & (S >= 55) & (S < 165) & (V >= 125)
    brown = (H >= 4) & (H <= 32) & (V < 135) & ~yellow
    lab[alpha & brown & (rel < 0.24)] = 6                  # saç
    lab[alpha & brown & (rel >= 0.24) & (rel < 0.86)] = 7  # pantolon
    lab[alpha & brown & (rel >= 0.86)] = 8                 # bot
    lab[alpha & yellow] = 1
    lab[alpha & grey & (rel < 0.7)] = 2
    lab[alpha & grey & (rel >= 0.7)] = 9
    lab[alpha & red & (rel < 0.45)] = 3
    lab[alpha & olive] = 4
    lab[alpha & skin & (rel < 0.3)] = 5
    lab[alpha & dark & (rel >= 0.3) & (rel < 0.86) & ~olive] = 10  # eldiven, kemer, kayışlar
    return lab

COLORS = np.array([[0, 0, 0], [240, 200, 40], [230, 230, 230], [220, 30, 30], [80, 140, 40], [255, 170, 140],
                   [120, 60, 20], [60, 40, 140], [140, 90, 40], [160, 160, 200], [20, 20, 20], [255, 0, 255]], np.uint8)
