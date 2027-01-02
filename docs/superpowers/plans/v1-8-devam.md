# Beta v1.8 doğrulaması

- Performans — ?perf=1 açıkken ana sahnenin FPS, p95, geometri, doku, çizim ve servis bekleme sayaçları. 3D tarayıcı testi geçti. 30, 90 ve 365 gün için node --import ./tests/ts-loader.mjs tests/economy-balance.mjs --days=365 komutundaki gün sayısını değiştir. Dokuz simülasyonda nakit artışı pozitif. 365 günlük erken/orta/ileri yakıt katkıları %79,3 / %72,1 / %67,2.
- Sadakat — Yeni oyunda ilk dolumdan sonra İstatistikler altında müdavim satırını aç. node tests/regulars.mjs ile 390×844 ve 844×390, klavye ve dokunma geçti. POT6 eski müşterilere sıfır puan ve boş geçmiş verir.
- Yatırım — Servis Merkezi Rapor sekmesinde bugün ve önceki altı gün kullanılır. Son izlenen yatırım için kıyas, satın alma günü hariç sonraki yedi tam gün ile önceki mevcut tam günlerin satış eksi malzeme ortalamasıdır. node tests/service-center.mjs altı ekran, teslimat, öneri ve yeniden yükleme geçti.
- Son kontroller — TypeScript, 331 test, geçici dizine PWA derlemesi ve npm run test:3d geçti. Fiziksel telefon, uzun GPU bellek takibi, çevrimdışı sürüm geçişi ve özel oyuncu yerleşimleri ölçülmedi.
