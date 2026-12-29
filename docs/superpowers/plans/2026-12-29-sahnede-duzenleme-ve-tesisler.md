# Sahnede düzenleme ve tesis kataloğu uygulama planı

**Amaç** Oyuncu mevcut kamera açısından ayrılmadan istasyonu düzenleyebilsin ve satın almadan önce binanın oyundaki halini görebilsin.

**Yöntem** Superpowers executing-plans ile sırayla uygula. Three.js, TypeScript, Vite ve yerel Edge kullan. Mevcut POT6, 2 metrelik kareler, klasik görünüm, telefon desteği ve ekonomik kurallar korunacak. Git, yayın ve ekran görüntüsü yok. Bu belge uygulama öncesi plandır.

## 1. Önce tek pompayı doğrudan sahnede taşı

- [ ] tests/layout.mjs içinde Düzenle sonrasında açık dialog sayısının sıfır olmasını, aynı oyun tuvalinin ve kamera konumunun korunmasını bekleyen test yaz. Şu an Edge bir dialog açıyor.
- [ ] src/game/three/editor.js içindeki taslak, geçmiş, şablon ve boyama işlemlerini SVG ekranından ayır. editor.css ile altta tek araç çubuğu göster. Eski pencereyi ve ikinci haritayı kaldır.
- [ ] station.ts şu anda düzenleme sırasında çizimi de durduruyor. Ekonomi ve trafik saatlerini durdurmaya devam et. view.js içinde yalnız kamera, seçim ve taslak değiştiğinde yeniden çiz. Araçları, müşterileri ve çalışanları kaldıkları konumda tut.
- [ ] grounds.js üzerinde yalnız düzenlerken görünen tek bir çizgi ağı kullan. Yol, kapılar, kilitli arazi ve ayrılmış yerleri ayırt et. Seçili yapının tabanını, cephe yönünü ve araç cebini göster.
- [ ] view.js içinde ekran dokunuşunu kameradan zemine ışınla aktar. Yapıyı tuttuğun nokta parmağının altında kalsın. layout.ts ile döndürülmüş en ve derinliğe göre kareye oturt. Sürükleme veya yapı seçip boş yere dokunma desteklensin.
- [ ] İlk denemede karşı tarafa taşı, döndür, vazgeç ve tekrar uygula. Eski konumda kopya, gölge, hortum veya dokunma hedefi kalmasın.

## 2. Renkli önizleme ve güvenli yerleştirme

- [ ] Geçerliyse modelin tamamına yarı saydam yeşil ton ve onay işareti, geçersizse kırmızı ton, çarpı ve net sebep göster. Örnek mesaj “Yıkama çıkışı kapanıyor”. Orijinal malzemeleri değiştirme. Paylaşılan geometri ve malzemeler nedeniyle diğer pompaların rengi değişmemeli.
- [ ] layout.ts parsel kontrolü ile network.js erişim kontrolünü aynı sonuçta birleştir. Mevcut önizleme sürüklerken rotayı atlıyor. Yeni kare veya yön değiştiğinde rotayı hesapla, sonuç gelene kadar sarı göster ve Uygula düğmesini devre dışı bırak. Eski hesap sonucunu yeni konuma uygulama.
- [ ] Seçili tesisin giriş, hizmet ve çıkış yolunu oklarla göster. Komşuların erişimini, TIR dönüşünü, park ve tanker yolunu da doğrula. Engel varsa ilgili kareyi vurgula.
- [ ] plots.js, world.js, environment.js ve kit.js içindeki bina, tabela, ekipman, ışık ve seçim sınırlarını aynı köke bağla. Market, kafe, araç hizmetleri, ofis, depo, dış tesisler, fiyat tabelası ve dekoru sırayla geçir.
- [ ] Boş zeminde sürükleme kamerayı, yapı üzerinde sürükleme yapıyı yönetsin. İkinci parmak yapıyı bırakmadan kamera kontrolüne geçsin. Normal oyun tıklamalarını düzenlemede kapat. Döndür, Geri al, Vazgeç ve Uygula görünür kalsın. Zemin, şablon ve ilk düzene dön komutları açılır araç satırında olsun.
- [ ] Uygula sonrasında devam eden işler varsa görünür bekleme bilgisi ver. Yeni müşterileri geçici durdur, satış ve teslimatları bir kez tamamla. Vazgeç, yeniden yükleme, içe aktarma ve şube sıfırlamasını kontrol et.

## 3. Tesislerin gerçek model görselleri

- [ ] Önce market ve yıkamayla örnek hazırla. Oyun ekranını kaydetmeden, yalnız binanın geometrisini ayrı bir yerel üretim sahnesinde işle. camera.ts ile aynı ortografik 24° yükseklik ve 35° yönü kullan. Her modelin ön ve yan cephesi görünmeli. Kafe gibi farklı yönlü modellerin cephelerini hizala.
- [ ] Ortak yumuşak gün ışığı, sade zemin, hafif temas gölgesi ve aynı kenar boşluğu kullan. Çatı ve tabela kırpılmasın. İlk satın alınan seviyeyi göster. Araç, HUD, seçim rengi, kilit ve satın alma tabelası görsele girmesin.
- [ ] Yerel WebP dosyalarını bir kez üret. Telefon kart başına 3D sahne çalıştırmasın. Aynı dosyaları tekrar kullan. Model değişince görselleri yenilemek için üretim komutu ve eksik dosya testi ekle.
- [ ] 12 tesisin tamamını kapsa. Market, kafe, yıkama, lastik, şarj, silo, sürücü dinlenme, detay garajı, yeşil park, motel, lokanta ve helikopter pisti. Ofis için aynı sistemi İstasyon sekmesinde kullan.

## 4. Tesisler sekmesini sadeleştir

- [ ] src/ui/uiManager.ts içinde boş, satın alınmış, arka arazi ve doğu kanadı kartları için ortak başlık üret. Solda model görseli, yanında isim, seviye veya kilit şartı. Altında kısa işlev bilgisi, ücret ve tek ana işlem. Mevcut fiyat, stok, yönetim ve alt yükseltme kontrollerini koru.
- [ ] Kilitli tesisin fotoğrafı net kalsın. Kilit bilgisini yazıyla göster. Görsele dokununca kart kendi içinde genişlesin, satın alma tetiklenmesin. Mobilde isim ve fiyat kesilmesin. Kart kimliklerini koru ki sahneye dokununca doğru karta gidilsin.

## 5. Kabul ve ek öneriler

- [ ] 360×800, 390×844, 844×390 ve 1280×800 boyutlarında test et. Yeşil konum uygulanmalı, kırmızı konum kayda geçmemeli. Telefon yakınlaştırma, boyama, üç şablon, döndürme ve iptal birlikte çalışmalı.
- [ ] npm test, TypeScript, geçici üretim derlemesi, tests/layout.mjs, npm run test:3d, tests/station-roundtrip.mjs ve dayanıklılık testi. Çizim çağrıları, doku sayısı ve kare sürelerini önceki ölçümle karşılaştır. Gerçek cihaz ve görsel beğeni ayrı değerlendirilir.
- [ ] Öneri olarak seçilen tesis için “Sahada bul” ekle. Kurulu binaya odaklansın. Henüz alınmadıysa “Yerini dene” ile ödeme yapmadan saydam model göster. Satın alma ayrı işlem olsun.
- [ ] Yerel başlatıcı önerisi. Proje klasöründen tek tıkla sunucuyu başlat, açıksa tekrar kullan, hazır olunca 3D sekmesini aç. Windows başlangıcına otomatik servis ekleme.
- [ ] Uygulama tamamlanınca Ayarlar güncelleme arşivine ekle. Seviye bazında tamamen yeni modeller ayrı çalışma olarak kalsın.
