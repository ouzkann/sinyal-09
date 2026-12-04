# SİNYAL 09 · Vardiya odası bölümü: devam bağlamı

Bu paket tek bir oynanabilir bölümün tamamıdır. Kural: **geliştirme yalnız bu odada sürer.** Lab ve diğer odalar yazılmaz, çizilmez, üretilmez. Kapının ötesi bilerek karanlık bırakıldı.

## Nerede ne var
- `SINYAL09_vardiya_oynanabilir.html`: tek dosya, tarayıcıda açılır.
- Depo: `github.com/ouzkann/sinyal-09`, dal `dikey-kesit`, son commit `d13e12a`.
- Yayın: claude.ai artifact `cb94bb8c-324f-43f2-9803-8c7ea9fa4e40` ("SİNYAL 09 · Vardiya odası bölümü").
- `index.html` + `view/`, `core/`, `data/`, `input/`: kaynak. `python3 tools/build.py` tek dosyayı `dist/` altına üretir.
- `assets/images.js`: gömülü görseller (oda, eşyalar, 3 karakter şeridi, portreler) ve `S9.SPRITE_META`.
- `assets/kaynak/`: üretilmiş özgün görseller ve ara çıktılar. **Bunlar kredi harcanarak üretildi; yeniden üretme, buradan türet.**
- `calisma_alani/`: karakter şeritleri ve betikleri (aşağıda).
- `docs/GORSEL_TEKNIKLER.md`: adlandırılmış görsel teknikler (Project'te `claude/SINYAL09_gorsel_teknikler.md`).
- `tests/vardiya_oynanis.py`: Playwright ile klavyeden uçtan uca oynanış (tek beklenen "hata" font CDN'i).

## Dokunulmayacaklar
`core/`, `data/`, `input/` mantık, puanlama ve olay günlüğüdür; görsel işler için değiştirilmez. İstisna: kullanıcının istediği içerik (nesne + replik) `data/scenario.js`'e eklenir; `core/rules.js` puanlamaya dokunulmaz.

## Mimari özeti
- Vanilla JS. Mantık `S9.State/Cmd/Stage/Director`; görünüm `view/2d`.
- Tek ızgara: 1 oyun birimi = 1 piksel, tuval `S9.RES=3`; oda katmanı 512x288.
- Üç ışık geçişi: `bg` (görsel odalarda yalnız karartma), `front` (duvar ve karakterler, düz ışık + maske), `glow` (toplamalı).
- Derinlik `S9.Depth`: kaçış noktası (256,120), oda başına `depth{FLOOR,CEIL,KF}`, `actorBase 1.9`.
- Çizim sırası (presenter.js `render`): odalar → bg ışık → yansımalar → **kapı ötesi sisi** → yan duvarlar → karakterler → glow (sisli bölgeye kırpılı) → kenar ışığı → vinyet.

## Bu turda çözülenler ve dersleri
- **Hayalet iz:** Sebep saydamlık değildi. Kenar ışığı (rim) bütün karakterler çizildikten sonra hepsinin üstüne basılıyordu; arkadaki karakterin kenar çizgisi öndekinin gövdesinde görünüyordu. Çözüm `life.js L.rims`: kenarlar ayrı katmanda derinlik sırasıyla toplanır, her karakter kendi silüetiyle gerisindekilerin kenarını siler.
- **Soluk NPC'ler:** `turet.py` renklendirmeden sonra kıyafet bölgelerinde doygunluk ×1.15 ve değer S-eğrisi ×1.22. Fazlası (×1.35) Burak'ı fosforlu yeşil yaptı.
- **Arka kol (`kol.py`):** Yürüme karelerinde (0–7) gövdeden taşan kol parçası bulunur; kare i'nin arka kolu, kare (i+4)%8'in ön kolu olarak gölgede (×0.72,0.74,0.84) ve geride çizilir, yalnız saydam piksellere.
- **Kapı (`depth.js drawDoorColumn/drawDoorFrame`, `world.js updateDoors`):** Ağır sürgülü çift kanat, doku kanadın kendi koordinatında (açılırken birlikte kayar). Durumlar: `idle` sönük amber → `unlock` 0.45 sn amber yanıp söner → `opening` yeşil, ivmeli açılış, titreşim, eşikten toz → `open` zemine soğuk ışık sızar → `closing` amber. Kilit mantığı `d.locked` ile mantıktan okunur.
- **Kapı ötesi:** `D.beyond` duvarın arka kenarından ekran kenarına kadar alanı (altı ve üstü dahil) karartır; öbür odadaki NPC'ler çizilmez; geçince `V.reveal` ile yumuşak açılır.
- **Perspektif tabela:** `drawWallSign`: tabela bir kez küçük tuvale çizilir, duvar boyunca sütun sütun `D.y` ile ölçeklenerek basılır.

## İkinci tur (d13e12a)
- **Eldiven/kemer delikleri:** Kroma silme açık renkli iç pikselleri saydam yapmıştı. `dolgu.py` kapalı delikleri komşu renkle doldurur. Çıktılar `assets/kaynak/*_dolu.png`, oyunda kullanılan sürüm bunlar.
- **Kalça kesiği:** NPC'ler oyuncudan türetilirken çanta silinince sırtta x=114'te dik kesik kalmıştı. `popo.py` kesik satırları bombeli eğriyle tamamlar. `popo2.py` eğimi sınırlı alt zarfla kalan çentikleri yalnız çanta izinde doldurur.
- **Lamba kutusu:** tabela gibi duvarda, sütun sütun perspektifte.
- **Kapı ötesi:** düz siyah yerine `presenter.js shadowCopy/drawBeyond` var. Bulunulan oda duvarın arka kenarında aynalanıp karartılır; tavan, boru ve zemin karanlığa doğru sürer. Öbür oda hiç çizilmez.
- **Panolar:** `rooms.js R.vardiya.props` içinde. Duyuru panosu (226,110) lambanın altında, sıcaklık çizelgesi (300,90) elektrik kutusunun altında. Nesneler `pano_ilan` ve `pano_cizelge`; fırsatlar `PANO_ILAN` ve `PANO_CIZELGE` (`opportunity_shown` ve `interact` kaydı). Replikler `PANO_ILAN_1/2`, `PANO_CIZ_1/2` taslak, onay bekliyor.

## Varlık hattı (`tools/varlik/`, `calisma_alani/`)
- `kareler.py`: kroma anahtarı, kare bölme, hizalama. `serit_birlestir.py`: şerit birleştirme.
- `ayrinti.py`: kontrast duyarlı küçültme (PixelOE fikri), seçici dış çizgi.
- `esyalar.py`: elle çizilmiş eşyalar.
- `bolge.py` / `turet.py`: k-ortalama bölge renklendirmesiyle oyuncudan NPC türetme (`kume_merkez.npy`). Örnek: `python3 turet.py selin`.
- `dolgu.py`, `popo.py`, `popo2.py`: kol sonrası onarım sırası (yukarıda).
- `kol.py`: `python3 kol.py oyuncu_tum.png oyuncu_tum.json oyuncu_kol.png cantali` (Selin, Burak için `cantali` yok).
- Şerit biçimi: 480 px yükseklik, kare genişliği 330, pivotX 132, 16 kare. walk [0,2,3,4,6,7], idle [8,8,8,9,8,8,9,9], talk [10,11], work [12,13], hold [14], point [15].
- Gömme: webp q90, alpha_quality 100, `images.js` içinde anahtar adıyla değiştir (ilk `};` satırına dokunma).

## Kredi kuralı
ElevenLabs ücretsiz planda, günlük görsel sınırı var. Her üretimden önce `estimate_only` göster, açık onay al. Mümkünse elle çiz ya da `assets/kaynak` içinden türet.

## Bekleyen fikirler (yalnız bu odada)
- Taslak replikler kullanıcı/Damla onayını bekliyor.
