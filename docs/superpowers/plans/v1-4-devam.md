# Beta v1.4 · Otomotiv Servis Merkezi

## Oyuncu akışı

Tesisler veya Ofis → Otomotiv · Servis Merkezi. İlk mekanik servis için Ofis 2 ve Lastik 2, kaporta için Ofis 3 ve Mekanik 2, çekici için Ofis 4 ve Mekanik 3 gerekir. Ağır vasıta Ofis 4 ile açılır. Otoparkta seviye başına iki cep vardır. İşler, Tesisler, Hizmetler, Parçalar, Personel ve Rapor aynı pencerede çalışır. İşler pencere kapandığında da oyun saatiyle ilerler.

## Uygulama sınırları

- Mevcut yerleşimleri korumak için altı yeni birim sabit 3D servis avlusunda. Her birim kendi görüntüsünde çalışıyor. Binalar ana istasyonun taşıma aracına dahil değil. Beş seviye ve dört renk teması avludan önizleniyor. Ana istasyonda lastikçi ve VIP garajı mevcut konumlarında kalıyor.
- Talep avluda üretiliyor. Çekici, tır, bekleme ve bakım alanları ana trafik ağından ayrı. Tırın ana yoldan dönüşü, çekicinin ana haritada ilerlemesi ve istasyonla avlu arasında kesintisiz fiziksel yol yok. Bekleyen araçlar ve mekanik bölmeleri ayrı rezervasyon kullanıyor.
- Uzun işlerde market veya kafe işlemi stok ve gelir kayıtlarına bağlı. Müşteri hareketi avluda temsil ediliyor. Ana istasyonda bağımsız bir yaya rotası kullanılmıyor.
- Mekanik, kaporta, ağır vasıta ve danışma personeli avludan yönetiliyor. Maaşlar mevcut günlük ücret giderlerine dahil. Lastik ve VIP için mevcut tahsilat kullanılıyor. POT6 yeni alanı isteğe bağlı. Şube değişiminde rezervasyonlar siliniyor.
- İlk öneriler raporda kayıp yer ve stok üzerinden veriliyor. İşlem bazında kaçırılan balans talebi için yatırım geri dönüş önerisi, yan yana mimari karşılaştırma ve bağımsız fiziksel telefon ölçümleri sonraki iyileştirmeler.

## Denge

Her yeni birimi ayrı, ilk seviye, otomatik ikmal açık, otoparksız ve ek personelsiz 36.000 × 0,1 sn çalıştırdık. 20 günlük tahsilattan tüketilen parçalar düşüldü.

| Birim | İş sayısı | Günlük katkı | Basit geri dönüş |
| --- | ---: | ---: | ---: |
| Mekanik | 88 | 11.496 TL | 10,9 gün |
| Kaporta | 87 | 20.031 TL | 16 gün |
| Ağır vasıta | 58 | 41.198 TL | 23,1 gün |

Lastikçi için d354b3e ile aynı 3.600 saniyelik sabit 5,2 sn tek yön yol denendi. Aktif tahsilat yeni istasyonda 0 → 0 TL, seviye 4'te 23.130 → 22.900 TL, seviye 8 ve beş detay uzmanıyla 422.170 → 422.493 TL oldu. Uzun işlemlerin araç sayısını azaltması nedeniyle standart çevrim süresine göre ücret hesaplanıyor. Bu karşılaştırma tüm oyun ekonomisini veya her haritayı kapsamıyor.

## Tekrar doğrulama

- `npx tsc --noEmit`, `npm test` ve geçici çıktı diziniyle `npm run build`. 305 test geçti. Ana paket boyutu uyarısı sürüyor.
- `node tests/service-center.mjs` başlangıç kilidini, tesis alımlarını, çağrıyı, teslimatı, personeli, altı ekran boyutunu, kayıttan dönüşü ve tek tahsilatı oyuncu arayüzünde sınar. İleri istasyon önkoşulları testte hazırlanır.
- `node tests/beta-start.mjs`, `node tests/layout.mjs`, `npm run test:3d` açılış, yerleşim ve trafik kontrolleridir.
- Gerçek cihazda FPS, ısınma ve bütün özel yerleşimler ölçülmedi. Yayın öncesi canlı sürümün ve hedef dalın durumunu yeniden kontrol et.
- Son turda dört tarayıcı testi de geçti. Uzun 3D istasyon testinde 390, 844, 768 ve 1280 piksel genişliklerde 116–119 çizim çağrısı görüldü. Bu ölçüm servis avlusunun ayrı çizim maliyetini içermiyor.
