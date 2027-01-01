# v1.4.1 · Servis yönetimi devam notları

Temel sürüm d818d83. Filo anlaşmaları kapsam dışında.

## Uygulananlar
- Genel bakış, tesis ayrıntısı, iş filtreleri, stok ve personel karşılaştırmaları, günlük rapor ve plaka geçmişi. Otomotiv personeli ana Personel menüsünden aynı kayda bağlı.
- Kurulum ve yükseltme için onay ve kalan bakiye. Mevcut fiyatlar ve personelsiz çalışabilme korunur. Hizmetleri İşler içinden düzenle.
- Eksik parça ve yer uyarıları günlük reddedilen talepleri kullanır. Parça başına otomatik ikmal tercihi genel anahtara bağlıdır.
- Plaka havuzu araç sınıfı ve iş numarasıyla deterministik. Son 96 avlu işlemi tutulur. Önceki kayıtlarda bulunmayan işlem tarihleri uydurulmaz.
- Kuzey ve güney servis yollarında üçer alan. Kurulum maliyetine alan dahildir. Görünüm ve konum değişiklikleri POT6 içindedir. Dolu serviste taşıma talebi yeni kabulü bekletir, mevcut işler bitince alanlar takas edilir.
- Araç kabulü, parça arabası, duman, çizik, tampon, ekip kıyafeti ve teslim kontrolü. İzle seçimi işlem aşamasına bağlıdır.

## Sınırlar ve devam işleri
- Servis yolları ana yol kenarında başlar. Giriş ve çıkışlar iş süresine bağlı görsel hareketlerdir. Ana trafik araçlarının kesintisiz devri, yol önceliği ve tüm servis araçları arasında çarpışma denetimi henüz yok.
- Konum altı hazır alanla sınırlı. Serbest parsel editörü ve ayrı arazi fiyatı eklenmedi. Konum değiştirirken tüm servisler boşalır.
- Market ve kafe ziyaretleri stok ve ödeme kullanır. Ana haritada kapıya kadar yürüyüş, tek tek tekerleklerin sökülmesi, sürekli araç kimliği ve ilerideki uzun süreli tır parkına aktarım açık.
- Fiziksel telefonda FPS, ısınma ve bütün özel haritaların görsel kontrolü yapılmadı.

## Doğrulama
- TypeScript, 309 test, geçici klasöre üretim derlemesi, başlangıç, yerleşim ve uzun 3D oyun testi geçti. Ana paket boyutu uyarısı sürüyor.
- Servis tarayıcı senaryosu için node tests/service-center.mjs kullan. Altı ekran ölçüsü, kurulum iptali, parça tercihi, transfer, geçmiş, Escape, çekici, teslimat ve kayıt dönüşünü denetler.
