"""Perde ayıklama + delik dolgusu testi (tarayıcısız): npm run test:dolgu

Sentetik "Burak" karesi: Gemini sayfasındaki limon ceketin ölçülen renkleri (ortanca 139,196,47; gölge
107,158,34; ışık 152,212,80), koyu pantolon, sırt çantası; sayfa ölçeğinde (240x400). Bilerek konanlar:
- dar GERÇEK açıklıklar: kol-gövde arası 4 px ve kayış-kalça arası 2 px (dışa açık); bacak arası 3 px
  (botlar birbirine değdiği için KAPALI, Burak'ın gerçek karelerindeki gibi); tokanın içi (KAPALI). Hepsinden
  temiz perde görünür: doldurulmamalı.
- KUSUR deliği: ceketin içinde koyu yeşil bir leke (45,215,30): perde ayıklaması onu da siler, dolgu
  doldurmalı.
4 kat büyük çizilir, perde (19,252,4) üstüne küçültülür (kenarlar perdeyle karışır), JPEG kalite 85 ile
sıkıştırılır (Gemini jfif gibi). Gerçek değerler (hangi piksel karakter, rengi ne) bilinir.

Ölçülenler, iki perde yöntemiyle (oran: eski yeşil kuralı; uzaklik: anahtar renge uzaklık):
- delik oranı: karakterin içinde (dış siluet içinde) saydam kalan piksel / karakter alanı
- dolgudan sonra kalan delik oranı (ceketteki delikler dışa açılırsa dolgu onları dolduramaz)
- kenarda yeşil kalıntı: siluet kenarındaki opak piksellerden, perde rengine gerçek renginden 25'ten
  fazla yakın olanlar
- dış siluet farkı: dolgu öncesi ve sonrası, kenara bağlı saydamlık maskesi (yeni dolgu 0 olmalı)
- dar gerçek açıklıklar: eski dolgu (3x3 kapama x2) ve yeni dolgu kaç pikselini kapattı (yeni 0 olmalı)
Başarısızlık koşulu: yeni dolguda siluet farkı > 0, gerçek açıklık (toka içi dahil) kapandı, kusur lekesi
doldurulmadı, uzaklık yönteminde dolgu sonrası delik %1'i aştı."""
import io, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KOK, 'tools', 'gorsel'))
from kareler import perde
from dolgu import kare_doldur, dis_saydam

sys.stdout.reconfigure(encoding='utf-8')
Z = 4                                   # 4 kat büyük çizilip küçültülür (kenarlar perdeyle karışır)
W, H = 240, 400                         # sayfa ölçeği (Gemini karesi ~350 px boy): ayıklama bu boyda yapılır
PERDE = (19, 252, 4)
CEKET, GOLGE, ISIK = (139, 196, 47), (107, 158, 34), (152, 212, 80)
PANT, CIZGI, CANTA, TEN = (34, 36, 42), (22, 26, 24), (70, 74, 78), (176, 124, 92)
K = 2                                   # kontur kalınlığı (sayfa pikseli)
# dar gerçek açıklıklar (sayfa pikseli, konturlar arası): kol-gövde 4, bacak arası 3, kayış-kalça 2
ACIKLIK = {'kol-gövde': (146, 150, 132, 228), 'bacak arası': (118, 121, 340, 378), 'kayış-kalça': (92, 94, 252, 288)}
TOKA_IC = (114, 222, 126, 234)
LEKE = (110, 150, 126, 162)              # ceketteki koyu yeşil kusur lekesi (x0, y0, x1, y1)
LEKE_RENK = (45, 215, 30)


def ciz():
    """4x büyük RGBA karakter (sayfa koordinatıyla)."""
    im = Image.new('RGBA', (W * Z, H * Z), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    R = lambda x0, y0, x1, y1: [x0 * Z, y0 * Z, x1 * Z - 1, y1 * Z - 1]      # [x0, x1) yarı açık
    def kutu(x0, y0, x1, y1, renk):
        d.rectangle(R(x0 - K, y0 - K, x1 + K, y1 + K), fill=CIZGI + (255,)); d.rectangle(R(x0, y0, x1, y1), fill=renk + (255,))
    kutu(70, 128, 96, 240, CANTA)                 # sırt çantası
    kutu(84, 240, 90, 290, (52, 56, 60))          # çanta kayışı: aşağı sarkar, kalçayla arası 2 px, altı açık
    kutu(100, 336, 116, 380, PANT); kutu(123, 336, 139, 380, PANT)   # bacaklar: konturlar arası 3 px
    kutu(98, 378, 141, 392, (40, 44, 50))         # botlar birbirine değer: bacak arası KAPALI açıklık olur
    kutu(96, 236, 144, 336, PANT)                 # kalça
    kutu(96, 120, 144, 244, CEKET)                # gövde (ceket)
    d.rectangle(R(96, 120, 108, 244), fill=GOLGE + (255,)); d.rectangle(R(128, 124, 144, 140), fill=ISIK + (255,))
    kutu(152, 128, 168, 230, CEKET)               # kol: gövde konturuyla arası 4 px, omza bağlı değil
    kutu(152, 230, 168, 248, TEN)                 # el
    kutu(104, 52, 140, 112, TEN); kutu(100, 44, 144, 64, (30, 26, 30))   # baş, saç
    kutu(116, 112, 128, 120, (40, 70, 70))        # atkı/boyun
    kutu(108, 216, 132, 240, (90, 94, 98))        # kemer tokası ...
    d.rectangle(R(*TOKA_IC), fill=(0, 0, 0, 0))   # ... içi kapalı delik (perde görünür)
    # ceket dokusu: perdeye yakın tonlar (Gemini jfif'te olduğu gibi)
    rng = np.random.default_rng(9)
    a = np.array(im)
    ceket = (np.abs(a[..., :3].astype(int) - CEKET).sum(-1) < 4) & (a[..., 3] > 0)
    gurultu = rng.normal(0, 9, a.shape[:2] + (3,))
    a[..., :3] = np.where(ceket[..., None], np.clip(a[..., :3] + gurultu, 0, 255), a[..., :3])
    x0, y0, x1, y1 = LEKE
    a[y0 * Z:y1 * Z, x0 * Z:x1 * Z, :3] = LEKE_RENK                     # kusur lekesi (dokusuz)
    return Image.fromarray(a.astype(np.uint8))


def kucult_perdeye(big):
    zemin = Image.new('RGBA', big.size, PERDE + (255,)); zemin.alpha_composite(big)
    kucuk = zemin.convert('RGB').resize((W, H), Image.BOX)
    b = io.BytesIO(); kucuk.save(b, 'JPEG', quality=85); b.seek(0)
    sayfa = np.array(Image.open(b).convert('RGB')).astype(np.int32)
    gercek = big.resize((W, H), Image.BOX)
    ga = np.array(gercek).astype(np.float32)
    maske = ga[..., 3] > 127
    renk = ga[..., :3]
    return sayfa, maske, renk


def eski_dolgu(s):
    """Eski dolgu.py: 3x3 kapama 2 tur (karşılaştırma için)."""
    op = s[..., 3] > 40
    cl = nd.binary_closing(op, np.ones((3, 3)), iterations=2)
    hole = nd.binary_fill_holes(cl) & ~op
    s = s.copy(); s[..., 3] = np.where(hole, 255, s[..., 3])
    return s


def olc(ad, rgba, maske, renk, aciklik, toka, leke):
    s = rgba.astype(np.float32)
    once_dis = dis_saydam(s[..., 3] <= 40)
    karakter = maske
    delik = karakter & (s[..., 3] <= 40)
    t = s.copy(); doldurulan, birakilan, fark = kare_doldur(t)
    kalan = karakter & (t[..., 3] <= 40)
    op = t[..., 3] > 40
    kenar = op & nd.binary_dilation(~op, np.ones((3, 3)))
    dK = lambda c: np.sqrt(((c - np.array(PERDE)) ** 2).sum(-1))
    kalinti = kenar & maske & (dK(t[..., :3]) < dK(renk) - 25)
    ic = nd.binary_erosion(maske, np.ones((5, 5)))          # kenardan uzak karakter içi
    renk_hatasi = float(np.abs(t[..., :3] - renk)[ic].mean())
    eski = eski_dolgu(s)
    eski_fark = int((dis_saydam(eski[..., 3] <= 40) != once_dis).sum())
    acik = aciklik & (s[..., 3] <= 40)              # perde ayıklamasından saydam çıkan açıklık pikselleri
    r = dict(ad=ad, alan=int(karakter.sum()), delik=int(delik.sum()), kalan=int(kalan.sum()), kalinti=int(kalinti.sum()),
             kenar=int((kenar & maske).sum()), doldurulan=doldurulan, siluet_farki=fark, eski_siluet_farki=eski_fark,
             aciklik=int(acik.sum()), aciklik_yeni_kapanan=int((acik & (t[..., 3] > 40)).sum()),
             aciklik_eski_kapanan=int((acik & (eski[..., 3] > 40)).sum()),
             toka=int((toka & (s[..., 3] <= 40)).sum()), toka_dolan=int((toka & (s[..., 3] <= 40) & (t[..., 3] > 40)).sum()), renk_hatasi=renk_hatasi,
             birakilan=birakilan, leke=int((leke & (s[..., 3] <= 40)).sum()), leke_dolan=int((leke & (s[..., 3] <= 40) & (t[..., 3] > 40)).sum()))
    return r


def main():
    big = ciz()
    sayfa, maske, renk = kucult_perdeye(big)
    acik = np.zeros((H, W), bool)
    for x0, x1, y0, y1 in ACIKLIK.values(): acik[y0:y1, x0:x1] = True
    acik &= ~maske
    x0, y0, x1, y1 = TOKA_IC
    toka = np.zeros((H, W), bool); toka[y0:y1, x0:x1] = True; toka &= ~maske
    x0, y0, x1, y1 = LEKE
    leke = np.zeros((H, W), bool); leke[y0:y1, x0:x1] = True
    sayfa_pad = np.pad(sayfa, ((8, 8), (8, 8), (0, 0)), mode='edge')   # kenarda perde payı
    sonuc = []
    for y in ('oran', 'uzaklik'):
        rgba = perde(sayfa_pad, '#00FF00', y, 80, sessiz=True)[8:-8, 8:-8]
        sonuc.append(olc(y, rgba, maske, renk, acik, toka, leke))
    print(f'sentetik Burak karesi {W}x{H} (sayfa ölçeği), karakter alanı {sonuc[0]["alan"]} px, perde {PERDE}, JPEG 85')
    print(f'{"":9s}{"delik %":>8s}{"dolgu sonrası kalan %":>23s}{"doldurulan (%1 uyarısı)":>25s}{"kenarda yeşil kalıntı":>23s}{"iç renk hatası":>16s}{"dış siluet farkı yeni/eski dolgu":>34s}')
    for r in sonuc:
        uyari = 'UYARI' if r['doldurulan'] > W * H * 0.01 else 'yok'
        print(f'{r["ad"]:9s}{r["delik"] / r["alan"] * 100:8.2f}{r["kalan"] / r["alan"] * 100:23.2f}{r["doldurulan"]:>17d} ({uyari:5s}){r["kalinti"]:>14d} / {r["kenar"]:<6d}{r["renk_hatasi"]:16.1f}{r["siluet_farki"]:>26d} / {r["eski_siluet_farki"]}')
    print('  (iç renk hatası: kenardan 2 px içerideki piksellerde gerçek renkten ortalama kanal farkı, 0-255)')
    u = [r for r in sonuc if r['ad'] == 'uzaklik'][0]
    for r in sonuc:
        print(f'[{r["ad"]}] dar gerçek açıklıklar ({r["aciklik"]} px: kol-gövde 4, bacak arası 3 kapalı, kayış-kalça 2 px): '
              f'yeni dolgu kapattı {r["aciklik_yeni_kapanan"]}, eski dolgu (3x3 kapama x2) kapattı {r["aciklik_eski_kapanan"]}; '
              f'toka içi (kapalı, {r["toka"]} px) kapanan {r["toka_dolan"]}; temiz perde diye bırakılan {r["birakilan"]}; '
              f'kusur lekesi {r["leke"]} px, dolan {r["leke_dolan"]}')
    hata = []
    for r in sonuc:
        if r['siluet_farki']: hata.append(f'{r["ad"]}: dış siluet değişti ({r["siluet_farki"]})')
        if r['aciklik_yeni_kapanan']: hata.append(f'{r["ad"]}: gerçek açıklık kapandı ({r["aciklik_yeni_kapanan"]})')
        if r['toka_dolan']: hata.append(f'{r["ad"]}: toka içi (gerçek açıklık) dolduruldu')
        if r['leke_dolan'] < r['leke']: hata.append(f'{r["ad"]}: kusur lekesi doldurulmadı')
    if u['kalan'] / u['alan'] > 0.01: hata.append('uzaklık: dolgu sonrası delik %1 üstünde')
    if hata: print('HATA:', '; '.join(hata)); sys.exit(1)
    print('tamam')


if __name__ == '__main__':
    main()
