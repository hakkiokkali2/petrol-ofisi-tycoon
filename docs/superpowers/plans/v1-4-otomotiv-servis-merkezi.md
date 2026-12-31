# Petrol Ofisi Tycoon • Beta v1.4 — Otomotiv Servis Merkezi

Tasarım önerisi • 1 Ocak 2027 • Temel sürüm d354b3e

## 1. Oyuncu deneyimi

İstasyondan geçen araçların bir kısmı bakım talep eder. Oyuncu hangi hizmetleri sunacağını, hangi işlere öncelik vereceğini ve kazancını nereye yatıracağını seçer. İlk atölye kendi kendine çalışır. Her araç için onay gerekmez.

İlk beş dakikada oyuncu lastikçiye giren aracı görür. Araca dokunduğunda işlem türünü, süreyi ve tahmini net katkıyı okur. İlk hizmet bitince sonuç aynı kartta görünür. İlk yatırım önerisi o gün karşılanamayan talebe göre verilir. Örneğin üç balans işi kaçırıldıysa balans makinesinin maliyeti ve beklenen getirisi gösterilir. Talep yoksa öneri üretilmez.

## 2. Mevcut oyunun korunması

- Lastik & Bakım Atölyesi 8, VIP Detay & Kaplama Garajı 5 seviye olarak kalır. Konum, yön, mimari, isim, alt yatırımlar ve istatistikler korunur.
- Nitrojen, yağ değişimi ve balans yatırımları aynı kimliklerle hizmet açar. Yatırım düzeyi ve mevcut bonuslar korunur. Sahip olunan hizmet tekrar satın alınmaz.
- Yıkama & Detay Uzmanı mevcut katkılarını korur. Bakım Teknisyeninin arıza görevleri önceliklidir. Lastikçi personel eksikliğinde temel hızda çalışır.
- Var olan araç kalkışı ve anahtarla çalışan teknisyen animasyonu iş türüne bağlanır. Nitrojen için araç yükselmez. Yağ değişimi ve tekerlek sökme işlemlerinde lift kullanılır.
- Mevcut 3D kayıt alanı, POT6, otomatik kayıt, mobil kontroller, saat hızları ve eski bina fiyatları korunur.

## 3. Tesisler ve hizmetler

| Tesis | Açılma önerisi | İşler | Sahne ayrıntısı |
|---|---|---|---|
| Lastik & Bakım | Mevcut koşullar | Tamir, nitrojen, balans, yağ ve filtre | Hortum, balans makinesi, sökülen tekerlek |
| Mekanik servis | Ofis 2, lastikçi 2 | Akü, fren, arıza tespiti, periyodik bakım | Açılan kaput, teşhis ekranı, lift |
| Kaporta ve boya | Ofis 3, mekanik 2 | Çizik, göçük, tampon, boya | Hasarlı panel, hazırlık standı, kapalı boya kabini |
| VIP detay | Mevcut koşullar | Cila, seramik, koruyucu kaplama | Kontrol ışıkları, polisaj makinesi ve yüzey parlaklığı |
| Ağır vasıta | Ofis 4 ve erişilebilir geniş parsel | Lastik, aks, dorse, uzun yol kontrolü | Yüksek giriş, muayene kanalı, büyük lastik rafı |
| Yol yardım | Ofis 4 ve mekanik 3 | Çekici çağrısı, taşıma, onarım | Kayar platform, ikaz lambaları ve kontrollü boşaltma |

Yeni binaların 5 görsel seviyesi, dört mimari tarzı ve v1.3 karşılaştırma kartı bulunur. Mekanik servis ilk seviyede tek girişli bir atölyedir. İkinci seviyede teşhis ekipmanı, üçüncüde ikinci çalışma bölmesi, dördüncüde camlı danışma alanı, beşincide üst kat ve profesyonel servis cephesi kazanır. İkinci bölme ancak iki bağımsız yol ve durma noktası doğrulanırsa kapasite verir. İlk yerleşimde son seviyenin alanı ayrılır. Eski lastikçi büyütülmez.

## 4. Servis kuyruğu

Talep → yer ve parça kontrolü → rezervasyon → giriş → bekleme veya doğrudan işlem → son kontrol → tahsilat → çıkış.

1. Her işe şube içinde benzersiz kimlik ver. Model, ihtiyaç, ücret teklifi, süre, ayrılan parça, görevli ve hedef noktayı sakla.
2. Müşteri girişinden önce uygun çalışma yeri veya servis bekleme cebi ayır. Her ikisi doluysa aracı yola devam ettir. Talep kaybı sebebini kaydet.
3. Başlangıçta tek aktif iş ve en fazla iki bekleyen araç önerilir. Fiziksel cep yoksa bekleme kuyruğu oluşturma. Tanker, ikmal aracı veya pompa yolu üzerinde bekleme yasak.
4. Varsayılan sıra ilk gelen ilk çıkar. Hızlı işler ve yüksek katkılı işler seçenekleri eklenebilir. İki kez geriye düşen iş bir sonraki uygun sırada alınır.
5. Uzun işlerde müşteri güvenli yaya yolu varsa mevcut kafe veya marketi ziyaret edebilir. Gerçek satışta stok düşer. Servis tamamlandığında müşteri geri döner. Dönüş yolu yoksa yeni yaya ziyareti başlatılmaz.
6. Dolu atölyeyi taşımadan önce yeni iş kabulünü durdur. İş ve çıkış bitince taşı. Boşaltılamayan alan için gerekçeyi göster.
7. Çekici çıkmadan atölye ve indirme alanı ayrılır. Taşınan otomobil ayrı bir trafik aracı gibi ilerlemez. Yol yardımı ilk etapta mevcut harita sınırında gerçekleşir.
8. Ağır vasıta servisinin uzun süreli park bağımlılığı yoktur. v1.5 tır parkı geldiğinde ayrı rezervasyonla aktarım yapılır.

## 5. Ekonomi ve stok

İlk aşamada mevcut lastikçi ücretleri ve pasif gelir formülleri temel alınır. Yeni iş emirleri mevcut aktif tahsilatın yerini alır. Aynı işlem için eski ödeme ile yeni faturayı birlikte çalıştırma. Yeni tesislerde ilk deneme yalnız tamamlanan işlerden gelir üretir.

| Deneme işi | Süre, normal hız | Parça |
|---|---:|---|
| Nitrojen | 6 sn | Sarf |
| Lastik tamiri | 10 sn | Tamir kiti |
| Balans | 14 sn | Ağırlık seti |
| Yağ ve filtre | 20 sn | Bakım seti |
| Akü | 24 sn | Akü |
| Fren | 32 sn | Fren seti |
| Periyodik bakım | 45 sn | Bakım ve kontrol seti |
| Seramik | 60 sn | Kaplama seti |
| Kaporta | 75 sn | Panel ve boya seti |
| Ağır vasıta | 90 sn | Ağır bakım seti |

Bunlar ilk test süreleridir. Mevcut oyun günü 180 saniyedir. Aynı bölmede 90 saniyelik en fazla iki iş tamamlanabilir, giriş ve çıkış bu sayıyı azaltır. Ücretleri işlem başına katkı ve işgal edilen süre birlikte belirlemeli.

- Parçayı kabulde ayır, iş başlayınca tüket. Başlamadan iptalde ayırmayı kaldır. Stok yoksa yalnız ilgili hizmeti durdur.
- İlk geçişte mevcut işletmelere birkaç işlik başlangıç sarfı ve otomatik ikmal ver. Temel tamir yolu oyuncuyu kilitlemesin.
- Satın alma kasadan bir kez düşer. İş bazlı kârda tüketilen parçanın maliyeti gösterilir. Aynı maliyet kasadan ikinci kez düşülmez. Maaşlar mevcut bordrodan alınır.
- Örnek hesapta 1.200 TL tahsilat ve 420 TL parça maliyeti 780 TL katkı bırakır. 30 saniyelik işte dakika başına teorik katkı 1.560 TL olur. Bu hesabın dışında kalan bekleme ve maaş giderleri ayrıca raporlanır.
- Yeni bina maliyetini benzer doluluktaki 20 oyun gününün ölçümlerine göre belirle. İlk hedef mekanik serviste 8–12, ileri servislerde 15–25 gün geri dönüş. Gerçek fiyatlar denge testinden sonra kesinleşir.
- Yeni şube, gelişmiş istasyon ve tam kadro için aynı müşteri dizisiyle v1.3 karşılaştırması yap. Yeni yatırım olmadan mevcut oyuncunun kazancı %10'dan fazla değişirse nedeni incelenir.

## 6. Arayüz

Tesisler altında Otomotiv başlığı. Ana ekranda sürekli yeni düğme yok. Binaya dokununca mevcut iş, kalan süre, durum ve sıra görünür. Ofiste tüm servislerin özetine ulaşılır.

- İşler sekmesi araç, hizmet, usta, süre, katkı ve sahneye odaklanma sunar.
- Hizmetler sekmesi işlem açma, geçici kapatma ve sıra tercihlerini içerir.
- Parçalar sekmesi mevcut, ayrılmış ve yoldaki miktarı ayırır.
- Personel sekmesi mevcut personel kartlarına bağlanır. Yeni roller mekanik ustası, kaporta ustası, ağır vasıta ustası ve çekici operatörü olarak kademeli açılır.
- Z raporunda tamamlanan işler, ortalama bekleme, kayıp talep nedenleri, tahsilat ve katkı görülür. Araç sayısı ile işlem sayısı ayrılır.
- Telefonda yatay tablo yerine tek sütunlu kartlar kullanılır. Pencere kapatıldığında kaydırma korunur. Azaltılmış harekette aynı işlem süresi geçerlidir.

## 7. Uygulama sırası ve kabul ölçütleri

| Paket | İş | Bitti sayılması için |
|---|---|---|
| B0 | Mevcut gelir, araç ve rota ölçümü | Üç kayıt profili ve karşılaştırma sonuçları hazır |
| B1 | İş emri, geçişler ve kayıt | Aynı tamamlanma iki kez gelse bile tek tahsilat |
| B2 | Lastikçi, dört işlem ve takip kartı | Mevcut yatırımlar doğru hizmeti açıyor, lift işe göre hareket ediyor |
| B3 | Bekleme cepleri ve öncelik | Dolu servis trafik yolunda kuyruk oluşturmuyor |
| B4 | Mekanik servis ve ustalar | Beş seviye, bağımsız çalışma noktaları ve ücretler doğrulandı |
| B5 | Parçalar ve ikmal | Yetersiz bakiye, iptal ve yinelenen teslimat testleri geçti |
| B6 | VIP, kaporta ve boya | Araç aynı model ve renkle çıkıyor, görünür hasar temizleniyor |
| B7 | Ağır vasıta servisi | Tır dönüşü, dorse açıklığı ve tanker geçişi birlikte doğrulandı |
| B8 | Çekici ve yol yardım | Dolu atölyeye çağrı yok, aracı iki kez sayma yok |
| B9 | Müşteri ziyaretleri ve yönetim | Kafe alışverişinde stok ve ödeme bir kez işlendi, sürücü geri döndü |
| B10 | Denge ve yayın hazırlığı | Kayıt, düşük kalite, uzun trafik testi, mobil ve sürüm notları tamamlandı |

İlk oynanabilir sürüm B0–B2. Gerçek yerleşim ve trafik ölçümü tamamlanmadan ikinci lift veya çekici açılmaz.

## 8. Teknik uygulama ve test

- src/core/types.ts ve config.ts hizmet tanımları, açılış kuralları ve sürüm notlarını taşır. Yeni core/serviceOrders.ts durum geçişlerini ve rezervasyonları yönetir.
- src/core/economy.ts ve src/game/three/services.ts mevcut aktif ve pasif tahsilat ayrımını korur. operations.ts içindeki VIP ödül yolunu aynı işlem kimliğiyle birleştir.
- src/game/three/staff.ts, animate.js ve models/ görevli ile araç görselini aynı simülasyon ilerlemesinden okur. Animasyon bitişi para yazamaz.
- layout.ts, buyPlacement.ts ve trafik sistemi giriş, çıkış, bekleme, servis ve indirme noktalarını doğrular. Giriş ve çıkış dönüşlerinde araç gövdesi kontrol edilir.
- src/core/saveSystem.ts eksik alanları güvenle başlatır. İş ortasında kaydetme, tahsilat sonrası çıkış, yedekten dönüş, POT6 dışa ve içe aktarma sınanır. Çevrimdışı geçen sürede aynı işe iki ödeme verilmez.
- Şube değişiminde aktif işleri bitir ya da kesinleşmemiş rezervasyonları serbest bırak. Eski şube olayları yeni şubeye yazamaz.
- tests/logic.test.ts ve tests/station3d.test.ts yanında tarayıcıda kesintili kayıt, döndürülmüş garaj, dolu kuyruk, stok tükenmesi, yoğun ikmal ve çekici indirme sınanır.
- Altı ekran ölçüsü, düşük ve yüksek kalite, dört mimari tarz, gece ve gündüz, 1× ve hızlandırılmış oyun doğrulanır. Sabit kamerada aynı yükle v1.3 karşılaştırılır. Gerçek telefonda FPS ve ısınma ayrıca ölçülür.
