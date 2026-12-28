# Petrol Ofisi Tycoon V.26 — Yol Hikâyeleri

Tasarım önerisi · 28 Aralık 2026 · İncelenen sürüm V.25, b9beab6

Bu belge uygulama öncesi taslaktır. Sayılar ilk oyun testinin başlangıç değerleridir. V.25'in oyuncu kayıtları, istasyonları ve görsel dili korunacak.

## 1. Oyuncunun yaşayacağı değişiklik

Bir sonraki büyük müşteri grubunun ne zaman geleceğini biliyorsun. İstasyonda kimin çalışacağına, hangi hizmetleri sunacağına ve ne kadar stok ayıracağına karar veriyorsun. Kafile sahaya geliyor. Hazırlığının sonucunu insanların davranışlarından, boşalan raflardan ve gerçek satışlardan görüyorsun. İyi hizmet alan ekip sonraki yolculuğunda seni tekrar seçiyor.

**Örnek bir oyun oturumu**

1. Kafe açıldığında Ege Tur ilk ziyaret için teklif gönderir. Sekiz yolcuya kahvaltı satışı istenir. Mevcut kafe stoku altı porsiyona yeter. Kartta eksik iki porsiyon ve ikmalin yetişip yetişmeyeceği gösterilir.
2. Oyuncu küçük paketle altı yolcuya hizmet vermeyi veya tam paketi seçip ikmal çağırmayı değerlendirir. Teklif reddedilirse itibar kaybı olmaz.
3. Hazırlık süresinde kafe önüne servis tezgâhı gelir. Otobüs ayrı cebe yanaşır. Yolcular küçük gruplarla iner. Bir bölümünün masaya oturduğu, diğerlerinin paketle döndüğü görülür.
4. Sekiz siparişin yedisi yetişirse yedi satış kasada kalır. Tamamlama primi verilmez. Sonuç kartı hangi siparişin niçin kaçtığını söyler. Bir sonraki teklif daha küçük paketle de kabul edilebilir.
5. Üç başarılı ziyaretten sonra firmanın tabelası, özel otobüs deseni ve düzenli sefer seçeneği açılır. Seferler oyuncu hazır olduğunda başlatılır.

## 2. V.25 incelemesinden çıkan kararlar

| Kodda görülen durum | Tasarım kararı |
|---|---|
| src/core/config.ts içinde 19 sıralı görev var. Sonuncusu 150 araca hizmet vermek. economy.ts getActiveMission liste sonunda null döndürüyor. | Mevcut görev dizisine ve kayıtlı görev indeksine dokunmadan tekrar oynanabilir rotalar aç. |
| Dört filo kontratı süre içinde araç, litre veya özel müşteri sayıyor. Altı dinamik olay ve altı yönetici kararı var. | Mevcut kontratları koru. Yeni ziyaretin ilerlemesini yalnız o kafilenin gerçek işlemleriyle hesapla. Eski olay ve kararlarla çakışmaları yönet. |
| BRANCHES ve biomes.ts beş bölge tanımlıyor. expandToNextBranch kasayı, kadroyu ve tesisleri yeniden başlatıyor. tests/logic.test.ts tek istasyon görevlerini doğruluyor. | Şehirleri yolculuk kaynağı yap. Eski şube geçişini çağırma. Bölge çarpanlarını ödül olarak ekleme. |
| getCustomerReviews mevcut koşullardan yorum üretiyor. recordLoyaltyVisit toplam üyelik ve puan tutuyor. | Ziyaret geçmişini ve tekrar gelen müşteriyi ayrı kaydet. Genel yorumları koru, gerçek ziyaret notlarını ayırt et. |
| main.ts sevk sırasında ödeme alıyor. Yoldaki teslimatların ayrıntıları StationScene.ts içinde tutuluyor. | Kapanış sırasında ürün kaybı riskini önce tekrarla. Sipariş ve kalan miktar kayıtta güvenceye alınmadan süreli seferleri açma. |
| getFinanceSummary dakika tahmininde maaş, reklam ve kredi kesiyor. Yakıt ve ürün alışları ayrıca yapılıyor. | Seferin katkısını gerçek tüketim maliyetiyle ölç. Günlük nakit akışında aynı alımı tekrar gider yazma. |
| stepEconomy içinde normal gün 180 simülasyon saniyesi. Sabit gece veya gündüzde takvim ilerlemiyor. | Seferleri gece yarısına bağlama. Aktif simülasyon süresini kullan, görsel saat kilidini destekle. |

## 3. Beş rota ve 15 bölüm

Her satır üç artan zorlukta bölüm içerir. Aynı anda bir sefer oynanır. Sonraki rota için hem tesis hem hizmet kalitesi aranır. Eski oyuncuların satın aldığı tesisler otomatik tanınır.

| Rota | Gerekli altyapı | Bölümler | Kalıcı görsel ödül |
|---|---|---|---|
| İstanbul • Sabah Servisi | İki pompa ve market | İlk servis minibüsü, paket kahvaltı, sabah vardiyası | İstanbul hat levhası |
| Ankara • Gece Postası | Ofis 2 ve dizel kapasitesi | Kurye araçları, iki dalgalı sevkiyat, kesintisiz posta hattı | Kargo aracı kaplaması |
| İzmir • Ege Turu | Kafe ve otobüs cebi | Küçük tur, kahvaltı molası, iki kafile arası hazırlık | Ege desenli otobüs |
| Antalya • Tatil Yolu | Konaklama alanı ve motel | Aile konvoyu, oda ve yemek paketi, dönüş sabahı | Işıklı motel tabelası |
| Avrupa • Uluslararası Hat | Ofis 5 ve ağır vasıta peronu | Soğuk zincir, uzun yol ekibi, karma filo finali | İstasyon girişine özel kemer |

İstanbul ilk deneyimi 60–90 saniyede tamamlanabilir. İleri bölümlerde hazırlık, hizmet ve çıkış toplamı 3–5 dakika hedeflenir. Final tamamlandığında oyuncu istediği bölümü daha iyi derece için tekrar açar. Tekrar ödülleri kozmetik ilerleme ve gerçek satışlarla sınırlıdır.

## 4. Birbirine bağlı yeni sistemler

### Sefer masası ve yolcu alanı

- İstasyon → Operasyon içinde tek satırlık yaklaşan sefer kartı açılır. Ayrıntıda yolcu sayısı, hizmetler, stok açığı, bekleme hedefi, tahmini katkı ve ret seçeneği bulunur.
- Ofis 2'de masa üzerindeki rota panosu görünür. Ofis 3'te oyuncu iki teklif arasından seçim yapar. Ofis 4'te hazırlık talimatları kaydedilir. Ofis 5'te karma filo açılır.
- Yeni yolcu cebi için öncelikle otopark dış kenarı değerlendirilir. Dört genişleme seviyesinde dönüş alanı ölçülür. Yeterli yer yoksa o seviyede sadece minibüs kabul edilir. Mevcut otopark kapasitesi sessizce azaltılmaz.
- Cebin üç aşaması çizgili durak, tenteli bekleme alanı ve gece aydınlatmalı terminal. İlk aşama tur otobüsünü, ikincisi toplu servisi, üçüncüsü ikinci kafile için rezervasyonu açar. Tek cebe iki araç girmez.

### Yaşayan market ve kafe

- İlk ürünler su, sandviç, kahve, simit, yol paketi ve sıcak menü. Mevcut market, kafe ve lokanta stokları kaynak olarak kalır. Her reçete ilgili stoktan belirli miktar düşer. Oyuncu altı ayrı depo doldurmaz.
- Dükkanı Yönet içinde iki vitrin gözü bulunur. Paket servis daha hızlıdır. Sıcak menü daha yüksek katkı sağlar ve personeli daha uzun meşgul eder. Hazırlanan ürünün fiyatı, süresi ve tüketimi seçimden önce görünür.
- Kafileye ayrılan miktar normal müşteriye satılmaz. Oyuncu rezervasyonu kaldırabilir. Kullanılmayan rezervasyon sefer sonunda serbest kalır. Satılmayan ürün için ikinci stok düşümü yapılmaz.
- Kasa önünde kuyruk, servis tepsisinin dolması, azalan raf ve kapanışta tezgâh toplama animasyonları. Düşük kalite modunda kalabalık temsilî çizilir, satış sayısı değişmez.

### Personel ve müdavimler

- Kasiyer, barista ve depo görevlisi için sefer sırasında geçici öncelik seçilir. Örneğin barista paket siparişlerine öncelik verince normal müşteri kuyruğu uzayabilir. Enerji ve mola kuralları işlemeye devam eder.
- Mevcut eğitim ve terfi korunur. Kıdemli personel için hızlı servis veya tasarruf uzmanlığı seçilir. İki etki aynı görevde birikmez. Sefer sonunda önceki görevlendirme geri gelir.
- Altı özgün tekrar gelen müşteri. Örneğin kurye Deniz kısa beklemeyi, tur kaptanı Selin yolcuların birlikte hazır olmasını, uzun yol sürücüsü Fikret dinlenme alanını önemser. Son ziyaret bilgisi bir sonraki teklifin içeriğini değiştirir.
- Şirket ilişkileri Deneme, Güvenilir Durak ve Düzenli Hat olarak ilerler. Başarısız seferde kazanılmış bina veya araç geri alınmaz.

### Lojistik ve finans

- Standart, ekspres ve toplu tedarik karşılaştırması. Teslim süresi, toplam bedel ve stok tahmini görünür. Ekspres teslimatın da bir yolculuk süresi vardır. Sevk edilen araç trafik içinde ışınlanmaz.
- Otomatik sipariş, beklenen tüketimi ve ayrılmış stoku birlikte değerlendirir. Kasa rezervinin altına düşecek sipariş oyuncuya gerekçesiyle sunulur. Mevcut otomatik ayarlar oyuncu değiştirmedikçe korunur.
- Sefer özeti satış, kullanılan mal maliyeti, ek personel gideri, prim, kaçan sipariş ve bekleme süresi gösterir. Örnek olarak 7 × ₺100 satış, 7 × ₺40 ürün maliyeti ve ₺60 ek mesai sonucunda ₺360 katkı kalır. Sabit maaş günlük raporda ayrıca yer alır.
- Başlangıçta prim tavanı gerçekleşen satışın %15'i. Yeni pasif gelir çarpanı yok. İki saatlik çevrimdışı gelir sınırı korunur. Uygulama kapalıyken sefer saati donar ve sefer primi üretilmez.

## 5. Teknik uygulama sırası

| Aşama | İş | Bitirme koşulu |
|---|---|---|
| 0 • Güvenilir teslimat | main.ts, saveSystem.ts ve StationScene.ts arasındaki sipariş akışını izle. Sipariş kimliği, ödenen tutar, kalan yük ve teslim durumunu sakla. Başarısız kayıtta yanlış başarı mesajını önle. | Sevk öncesi, yolculuk, kısmi boşaltma ve dönüşte yeniden başlat. İkinci ödeme veya ürün kaybı olmasın. |
| 1 • Trafik | layout.ts içinde ortak geçişleri işaretle. Sağ çıkış ve otoparkta sırayı, boş çıkış alanını ve tanker önceliğini yönet. | Dört arazi düzeyinde yoğun trafik ve ikmal birlikte çalışsın. Takılan aracın kimliği, konumu ve engeli raporlansın. |
| 2 • İlk oynanabilir bölüm | Yeni src/core/routes.ts, src/game/routeVisitors.ts ve src/ui/routePanel.ts ile İstanbul minibüsünü tekliften sonuca kadar tamamla. | Teklif, ret, kabul, rezervasyon, hizmet, ödeme, kayıt ve tekrar oynama çalışsın. İlk bölüm keyifli olmadan diğer 14 bölümü üretme. |
| 3 • Hizmet ve ekip | Ürün reçeteleri, vitrin, görev dağıtımı, müdavimler ve ziyaret geçmişi. | Normal müşteriler çalışmaya devam etsin. Stok sıfırın altına inmesin. Satış ve sadakat bir kez işlensin. |
| 4 • Yeni alan ve içerik | Otobüs cebi, üç görsel aşama, diğer rotalar, araç desenleri ve şirket ödülleri. | Bölüm açılışları erişilebilir olsun. Görsel efektler bina etiketlerini ve yolları kapatmasın. |
| 5 • Denge ve teslim | Finans, Z raporu, V.26 Türkçe notları, kayıt geçişleri, tarayıcı ve performans testleri. | Test ve derleme başarılı olsun. Ayrı GitHub dalı doğrulansın. Vercel önizlemesi ve canlı sürüm kontrol edilsin. |

Seferin durumları teklif, hazırlık, geliş, hizmet, çıkış ve sonuçtur. Ödeme ile tamamlanma aynı kayıt işleminde saklanır. Araç görüntüsü kaybolursa kayıtlı siparişten yeniden oluşturulur. Phaser nesneleri kayıt dosyasına yazılmaz. Yeni alanı olmayan eski kayda boş sefer geçmişi atanır. Mevcut POT6 içe aktarma ve yedekten dönüş test edilir.

## 6. Kabul testleri

- Yeni oyuncu, V.25 ileri kayıt, nakitsiz istasyon, God Mode ve maksimum tesisler. Görev tamamlanması sırasında tekrar yükleme ve aynı ödüle çift dokunma.
- Sabit gündüz, sabit gece, otomatik saat, hız değişimi, uygulamayı arka plana alma, ekranda açık teklif ve çevrimdışı dönüş. Gece görevleri saat kilidinde de oynanabilmeli.
- Bir sefer sırasında Bayram Trafiği ve VIP Konvoyu gibi ek yoğunluk kaynaklarını sıraya al. Önceden kabul edilen sözleşmenin süresini haksız yere tüketme. Aynı müşteri işlemini iki kontrata yazma.
- Dört genişleme seviyesinin her birinde 30 simülasyon dakikası yoğun trafik. İstasyon içindeki örtüşme, en uzun bekleme, tanker teslim süresi ve sıradaki araç sayısını V.25 ile aynı başlangıç durumunda karşılaştır. Kalıcı kilitlenme yayın engelidir.
- 360 × 800, 844 × 390, 768 × 1024, 1024 × 768, 1366 × 768, 1917 × 911 ve 2560 × 1080. Aynı cihazda V.25 ve V.26 kare sürelerini karşılaştır. Gerçek tablet ölçümünü tarayıcı benzetiminden ayır.
- Çıkış ölçütü olarak ilk üç denemede oyuncu stok açığını, hangi hizmetin geciktiğini ve bir sonraki seferde neyi değiştireceğini anlayabilmeli.

## 7. Kapsam sınırı

V.26 tek istasyona odaklanır. Çoklu şube, bulut hesabı, çevrimiçi rekabet, ek ana sekme ve serbest bina taşıma bu planda yok. İlk ertelenecek işler ilave araç desenleri ve uzmanlık çeşitleridir. Teslimat güvenliği, kayıt geçişi ve trafik kontrolleri ertelenmez.
