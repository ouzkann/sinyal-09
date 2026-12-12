"""Karakter şeritlerini oyunun kullanacağı çözünürlüğe indirir (yayın/gömme sırasında, kaynak dosyaya dokunmadan).

Kaynak şeritler (assets/gorseller/<ad>.webp) 480 px yüksekliktedir; oyun karakteri en çok ~130 px'e indirip çizer
(heightU 58 x derinlik x S9.KARAKTER_COZ). Bu yüzden gömülen şerit HEDEF_H (240 px = oyundaki çizimin ~2 katı) yüksekliğinde pişirilir;
kare çalışma zamanında yine kendi küçültme/kontur hattından geçer. Kare başına kutu (alan ortalaması) süzgeci kullanılır, böylece
kare genişliği tek sayı olsa da kareler birbirine kaymaz. sprite_meta'daki piksel birimli alanlar (w, h, pivotX) aynı oranda değişir."""
import io
from PIL import Image

HEDEF_H = 240


def pisir(webp_bytes, meta, hedef_h=HEDEF_H):
    """(webp_bytes, meta) -> (yeni_webp_bytes, yeni_meta). Zaten küçükse aynen döner."""
    if meta['h'] <= hedef_h:
        return webp_bytes, meta
    im = Image.open(io.BytesIO(webp_bytes)).convert('RGBA')
    n, w, h = meta['frames'], meta['w'], meta['h']
    k = hedef_h / h
    w2 = max(1, round(w * k))
    out = Image.new('RGBA', (w2 * n, hedef_h), (0, 0, 0, 0))
    for i in range(n):
        kare = im.crop((i * w, 0, (i + 1) * w, h)).resize((w2, hedef_h), Image.BOX)
        out.paste(kare, (i * w2, 0))
    buf = io.BytesIO()
    out.save(buf, 'WEBP', lossless=True, quality=100, method=6)
    yeni = dict(meta)
    yeni['w'], yeni['h'], yeni['pivotX'] = w2, hedef_h, round(meta['pivotX'] * k)
    return buf.getvalue(), yeni
