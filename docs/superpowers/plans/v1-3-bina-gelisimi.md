# Beta v1.3 — Binaların gelişimi

1 Ocak 2027 · Başlangıç cbea2f2

- Karşı yaka ve plaza kartları kilitliyken de görünür. Önizlemeler aynı çiziciyi kullanır. Ofis ve marketin ana modelleri korunur.
- İlk konum araması 28 yol kontrolü sınırında en yakın 8 yerden sonra farklı bölgeleri örnekler. Tüm özel yerleşimlerde uygun yer bulma garantisi yoktur.
- 1366×768 Edge testinde ofis 5, saha 4, test bakiyesi 100 milyon TL ile Yol Kenarı ve Doğu Kanadı alındı. Arka parsel kapalıyken 14 tesis sırayla inşa edildi. Garaj ve park konumları tests/station3d.test.ts içinde tekrar sınanıyor.
- Standart mimari, gündüz ve yüksek kalite altında 15 modelin 86 seviye önizlemesi karşılaştırıldı. Aynı tesis içinde özdeş görsel kalmadı. Bazı farklar ekipmanla sınırlı.
- npm test 296/296. TypeScript, geçici üretim derlemesi, beta-start, layout, station-roundtrip, architecture ve test:3d geçti. Mimari atölyesi 360×800 ile 1920×1080 arasında altı ekran boyutunda çalıştı.
- 1280×720 Edge, yazılımsal WebGL, gündüz, yüksek kalite, tam tesisler, 6 pompa, oyun başlamadan önce sabit kamerada v1.2.1 ve v1.3 karşılaştırıldı. Çizim çağrısı 149 → 156, üçgen 65.645 → 74.001, geometri 138 → 154, doku 26 → 29. Gerçek telefon FPS ve ısı testi yapılmadı. Büyük paket uyarısı sürüyor.
- Sonraki aşama için gerçek telefonda düşük kaliteyi ve yoğun özel yerleşimleri kontrol et. Üretim yayını yapılmadı.
