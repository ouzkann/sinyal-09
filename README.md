# SİNYAL 09

K-09 ve Ece, Mert, Deniz, Ada ile dört sektörde geçen çevrimdışı karar oyunu. Staj değerlendirmesinin diğer aşamalarını destekleyen araştırma prototipi; otomatik işe alım kararı veya kişilik testi değildir.

## Korunan referanslar

`sinyal_09_ilk_surum/` teslim alınan V9.8, V9.9 ve V10.0 dosyalarını değiştirilmeden içerir. `docs/archive-manifest.json` SHA-256 özetlerini kaydeder. Geçmiş test sonuçları önceki geliştiricinin kayıtlarıdır; bu sürümün test sonuçları sayılmaz.

V10.0: `sinyal_09_ilk_surum/SINYAL09_V100_ADAY_OYUNU.html` ve ayrı İK paneli tarayıcıda açılır.

Yeni sürüm ayrı geliştirme dalında hazırlanıyor. Geçerli çalıştırma ve test yönergeleri sürüm tesliminde burada bulunacak.

## Dikey kesit (bu dal: `dikey-kesit`)

Yandan bakışlı ilk oynanabilir dilim. Mantık (`data/`, `core/`) ile görüntü (`view/2d/`) ayrı tutulur.

- Oynamak: `index.html` dosyasını tarayıcıda açın (sunucu gerekmez). Geliştirici paneli: F9 ya da adrese `?dev=1`.
- Tek dosya sürüm: `python3 tools/build.py` → `dist/sinyal09_dikey_kesit.html`.
- Bu dal, 2 Aralık 2026 tarihli artifact'teki tek dosya modüllerine ayrılarak oluşturuldu; yeniden birleştirilen dosya orijinaliyle bayt bayt aynı. `tests/` klasörü artifact'te olmadığı için henüz yok.
