# Beta v1.5 · İstasyon ve trafik

Temel sürüm f594190. Uygulama sonu 0695b05. Yerel main üzerinde çalışıldı. GitHub ve Vercel yayını yapılmadı.

- Yol Kenarı -35 ile -6 arasını kapsıyor. Açılışta şerit ve kapı yazıları gizli. Eski kuzey ve güney düzeni korundu.
- Çıkış yolculuğu pompaya dokuz birim mesafeyi rota boyunca geçince bağımsız sürebiliyor. Aynı şeritten tek bağımsız çıkış ve toplam altı bağımsız araç sınırı var. 45 derecelik birleşmede arkadaki aracı önde sayan kontrol düzeltildi.
- Manuel hızlandırma ve yakalama kaldırıldı. Arızalı pompa karttan veya sahada onarılabilir. Eski görev kimlikleri korundu.
- Pompa sayısına bağlı yakıt katsayısı 3 + pompa sayısı. Müşteri ödemelerinden ayrı pasif gelir eski değerin %15'i. Atölye iş ücretleri %20 düştü. Tank kapasiteleri korunarak otomatik tanker eşiği yoğunluğa uyarlandı.
- Yağmur kamerayı izliyor. Yakın yayalarda diz ve ayak hareketleri eklendi. Servis yolları açılınca yol alanındaki ağaçlar gizleniyor. Çıkış manevrası ardından araçlar ana yolda görsel olarak ilerliyor. Bu son görsel yolculuk kayda yazılmıyor.

## Kontroller

- TypeScript ve 313 test geçti. Geçici üretim derlemesi başarılı, büyük parça uyarısı sürüyor.
- Edge ile station3d, service-center, layout ve architecture geçti. Son kapı yazısı düzeltmesinden sonra yeni oyun görüntüsü tekrar kontrol edildi.
- Altı araçlı batı çıkışında 60 zamanlama geçti. Sabit tohum 2347 ile 0,05 saniye adım ve sürekli dolu stok kullanılarak 30'ar dakika yakıt trafiği simüle edildi. 1, 3, 6 ve 12 şeritte 87, 193, 385 ve 547 satış. Bu deney karma trafik veya net kâr ölçümü değildir.

## Takip

Gerçek telefon FPS ölçümü, kullanıcının özgün kayıt düzeninde yoğun karma trafik ve işletme giderleri sonrası %60 yakıt kârı hedefi doğrulanmadı. Servis çıkışları ana trafikle görsel olarak birleşiyor, ortak yol rezervasyonu kullanmıyor.
