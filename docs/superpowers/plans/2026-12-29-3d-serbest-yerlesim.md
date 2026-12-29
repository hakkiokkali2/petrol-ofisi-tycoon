# 3D istasyon düzenleme planı

> Uygulama sırasında Superpowers executing-plans ile her aşamayı ayrı doğrula.

**Hedef** Oyuncu açık arazide tesisleri taşıyabilsin, her iki yol yönünde giriş ve çıkışlar çalışsın, kayıt ve ekonomi korunsun.

**Mimari** Her parselin türü, kalıcı kimliği, kare koordinatı ve yönü tek yerleşim kaydında tutulur. Görüntü, tıklama, çalışanlar ve güzergâhlar buradan hesaplanır. Ana yol, bağlantılar ve arazi sınırları sabittir.

**Teknoloji** Three.js, TypeScript, Vite, Node testleri ve yerel Edge. Aşağıdaki sahne dosyaları src/game/three altındadır.

## 1. Zemini ve görüntüyü temizle

- [ ] world.js, plots.js, depot.js ve environment.js içindeki bağımsız beton plakaları tek zemin çizimine taşı. Ana yol sınırında kes. Her kareye tek yüzey ata. Yan yana aynı türleri birleştir. Çizgileri zeminden ayrı, küçük sabit yükseklikte çiz.
- [ ] Mevcut pompa zemini z = −13'te bitiyor, depo zemini −17'de başlıyor. Aradaki 4 m açıklığı servis geçişiyle birleştir. Market avlusuyla pompa zemininin aynı yükseklikte üst üste gelen yaklaşık 2 m genişliğindeki kısmını tekilleştir. Servisler arasındaki yeşil şeritleri kaldır. Peyzaj yalnızca ayrılmış kenarlarda kalsın.
- [ ] Sabit Yıldız Petrol çatısını, kolonları, alt aydınlatmayı ve bağımlı süsleri kaldır. İsim yol tabelasında kalsın. Prestij ve güneş yatırımlarının ekonomik etkisini koru, görsellerini sırasıyla marka tabelasına ve ofis çatısına bağla. Depodaki dekoratif kolileri kaldır. Tankları, teslimatları ve görevliyi koru.
- [ ] Önce boşluk ve çift yüzey testini mevcut sahnede başarısız gör. Dört genişleme düzeyinde zemin sürekliliği, tek yüzey ve çatı kalıntısı olmadığını doğrula. Tek kanopi bekleyen eski testleri yeni karara uyarla.

## 2. Kareler ve bağımsız ofis

- [ ] Yeni layout.ts ve sites.ts içinde 1 kare = 2 × 2 m dene. Aşağıdaki ölçüler başlangıç önerisi. Her yönde gerçek model sınırlarını ölç, taşma varsa alanı büyüt. Araç ve yaya erişimi ayrıca sınanır.

| Yapı | En × derinlik, kare | Ayrı tutulacak alan |
|---|---|---|
| Pompa adası | 1 × 2 | Her aktif yüzde 2 × 4 dolum cebi, başta ve sonda dönüş payı |
| TIR pompası | 2 × 2 | 2 × 5 bekleme cebi ve geniş dönüş |
| Market | 7 × 4 | Önünde 2 kare kaldırım |
| Kafe | 4 × 4 | 2 kare teras ve giriş |
| Yıkama, lastik, şarj | Her biri 3 × 3 | Önden giriş, arkadan çıkış, toplam en az 3 × 6 koridor |
| Ofis | 4 × 3 | Önünde yaya bağlantısı |
| Motel, lokanta, dinlenme, detay garajı | Her biri 5 × 3 | Ön cepheye bağlı araç cebi |
| Silo, tank ve yükleme | 5 × 3, depo sahası 13 × 9 | Tanker dönüşü ve boşaltma alanı |
| Park, helikopter pisti | Her biri 5 × 5 | Pist çevresinde engel bırakma |
| Otopark, hava-su | 9 × 5 ve 5 × 5 | Ortak çıkış dönüşü |
| Dekor, fiyat tabelası | 1 × 1 veya 2 × 2 | Kapı ve sürüş alanı dışında |

- [ ] Marketin üst katındaki mevcut ofis tıklamasını bağımsız, tabelalı, giriş kapılı bir OFİS binasına taşı. İlk konumu avlunun yola bakan köşesinde, 24° açıdan marketi kapatmayacak şekilde seç. Mevcut officeLevel ve openOffice kullanılır. Tekrar satın alma yok.
- [ ] İlk düzeni dört kademede doğrula. Sağ ve sol parsellerin başlangıç noktalarını yol kenarlarına hizala. Kilitli yerde kalmış eski satın almalar varsa önce güvenli varsayılan yerleşimi üret.

## 3. Giriş, çıkış ve ilk taşıma denemesi

- [ ] Her tarafta trafik akışına göre önce GİRİŞ, sonra ÇIKIŞ bırak. Doğuda −Z → +Z, batıda +Z → −Z. Zemine yön oku, kenara Türkçe tabela ekle. Diğer yol kenarları bordürlü olsun. Tır ve tanker dahil araçlar yalnız bu kapılardan geçsin.
- [ ] routes.js, traffic.ts ve walkways.ts içinde kapı → sıra → hizmet → çıkış bağlantılarını karelerden üret. Önce tek pompayı taşı. Ardından karşı tarafa geçir. Araç yönü, kuyruk, hortum, çalışan ve dokunma hedefi birlikte değişmeli.
- [ ] Kareler üzerinde yol bul, dönüşleri yumuşat ve aracın tüm gövdesini yol boyunca kontrol et. Yaya geçitleri dışında yolları ayır. Önceden açık bir tesisin bağlantısı kesilirse taşımayı reddet. Örnek uyarı “Yıkamanın çıkışı kapanıyor”.

## 4. Mobil düzenleme ve tüm tesisler

- [ ] Düzenle → yapıya dokun → yeni kareye dokun veya sürükle → 90° döndür → Uygula. Geri al ve Vazgeç seçenekleri ekle. Kareler yalnız düzenlerken görünür. Geçerli alan yeşil onay, engelli alan kırmızı çarpı ve açıklamayla gösterilir. İki parmakla kamera kullanılır.
- [ ] Düzenlerken ortak oyun saatini ve teslimatları birlikte duraklat. Taslağı ayrı tut. Taşınan tesiste devam eden işlem varsa değişikliği güvenli boşalma anında uygula. Yeni müşteri atamasını o zamana kadar kapat. Ödül, yakıt ve sipariş ikinci kez işlenmemeli.
- [ ] Bütün tesisleri, dekoru, tabelaları, ışıkları, kamerayı ve servis animasyonlarını aynı yerleşime bağla. Her taşıma sonrası erişimi yeniden hesapla. Simülasyon her karede yol aramasın. Mobilde tek ızgara yüzeyi kullan.
- [ ] Öneri olarak taşıma ücretsiz olsun. Yol önizlemesiyle seçili tesise geliş ve dönüş oklarını göster. Varsayılan düzene dön yalnız konumları geri alsın, yatırımları silmesin.

## 5. Kayıt ve kabul kontrolü

- [ ] src/core/types.ts, config.ts ve saveSystem.ts içinde isteğe bağlı sürümlü yerleşim alanı ekle. Mevcut POT6 kodları yerleşimsiz açılabilsin. Klasik görünüm konum verisini korusun. Hatalı koordinat, mükerrer kimlik veya çakışma ekonomi sıfırlanmadan düzeltilebilsin. Şube ve sıfırlama davranışlarını ayrı test et.
- [ ] Yeni ve tam gelişmiş deneme kayıtlarında taşı, döndür, iptal et, yeniden yükle, dışa aktar ve içe al. İki yanda 13 şerit, otopark, çalışanlar, market, tanker ve TIR ile yoğun trafik dene. Geçersiz taslak kayda girmemeli.
- [ ] 360×800, 390×844, 844×390 ve 1280×800 üzerinde dokunma, kapı görünürlüğü ve kare süresi kontrolü yap. npm test, TypeScript, test:3d, station-roundtrip ve geçici üretim derlemesini çalıştır. Yeni ekran görüntüsü alma, Git ve yayın işlemi yapma.

## Sonraki sürüme not

- [ ] Seviye yükseldikçe cephe, çatı, vitrin ve ekipman modelleri değişsin. Bu turda modelleme yapılmayacak. Büyüyen modeller mevcut parsel sınırını korumalı veya genişleme öncesi boş alanı kontrol etmeli.

## 29 Aralık · Uygulama kaydı

- Zemin tek geometriye geçti. Çatı, kolon ve koliler kaldırıldı. Ayrı ofis, yön tabelaları, editör, zemin boyama, rotalar, üç şablon ve isteğe bağlı POT6 verisi eklendi.
- Gerçek ölçüler layout.ts içindedir. Pompa araç cepleriyle 3 × 5 kare, ofis 5 × 5 kare. Tasarım görünümü üstten, oyun 24° kaldı. Kesikli rezerv alanlar gelecekteki satın alımları koruyor. Değişiklikler mevcut ana trafik boşalınca uygulanıyor.
- TypeScript, 104 test, geçici derleme, 3D tarayıcı, görünüm geçişi ve tests/layout.mjs geçti. 180 saniyede 109 satış, son otopark düzeltmesinden sonra 60 saniyede 34 satış ve geri yükleme doğrulandı. Büyük paket uyarısı mevcut.
- Sınırlar — Gerçek telefon ve görsel kalite kontrolü yapılmadı. Rota hesabı parsel ve geçiş ızgarasına dayanıyor. Her özel düzende araç gövdesi, yaya ve eşzamanlı hareketlerin çakışmasızlığı kanıtlanmadı. Seviye modelleri sonraki sürümde.
