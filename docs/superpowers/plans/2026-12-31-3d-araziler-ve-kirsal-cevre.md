# 3D arazi, kırsal çevre, Ofis ve görünüm uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal** Yeni 3D oyunda karşı yakayı yol boyunca iki sıraya ayırmak, doğuyu derinleştirmek, uzak manzarayı ve çevre yapılarını yenilemek, saha yönetimini Ofiste toplamak, ayarları sadeleştirmek ve seçilen tesisi stil kartlarında göstermek.

**Architecture** Parsel geometrisini tek kaynaktan üret. Kayıtta yalnız düzen sürümü ve mevcut sahiplik verileri bulunsun. Dekor simülasyondan bağımsız kalsın.

**Tech Stack** TypeScript, Three.js, DOM, node:test ve mevcut tarayıcı testleri.

**Spec** Kullanıcının 2284.jpg çiziminin aşağıdaki yorumu ve [Paket 8 arazi kuralları](2026-12-29-paket8-land-fences-and-perimeter.md).

## Uygulama kaydı · 31 Aralık 2026

- [x] Etap 1–2. Yeni düzen, ücret sırası, geniş doğu, araç rotaları, eski kayıt ve klasik içe aktarma kontrol edildi.
- [x] Etap 3. Tam alan kontrolünde ilk 17 tarla uzak boşlukları kapatmadı. İkinci geçişte toplam 28 tarlaya çıkıldı. Evler, ahırlar ve bitki örtüsü yenilendi.
- [x] Etap 4–6. Ofis, altı ayar grubu, bayrak ve renk önizlemesi, iptal ve tek ödeme kontrol edildi.
- [x] Etap 7. Atölye modeli, tek ve toplu pompalar, TIR, ofis, tabela ve market geçişleri Edge üzerinde doğrulandı.
- [x] TypeScript, 294 test, layout, beta-start, architecture, test:3d ve geçici dizinde üretim derlemesi geçti. Atölye testi geliştirme sunucusunun otomatik yenilemesi kapalıyken tamamlandı.
- [ ] Gerçek telefonda karşılaştırmalı FPS ve bellek ölçümü yapılmadı. Büyük JavaScript paketleri için derleme uyarısı sürüyor.

Aşağıdaki özgün görev listesi tasarım ve test referansı olarak saklandı. Aynı dosyaları paylaşan etaplar birlikte kaydedildi.

## Global Constraints

Kamera dönünce de ayırıcı çizgi ana yola paralel kalır. Satın alma sırası ve fiyatlar kesin. Metreler tasarım önerisidir.

    Uzak tarlalar ve köy
    Doğu Kanadı                      X 39,2 … 66
    Başlangıç istasyonu
    ═════════════ ANA YOL ═══════════════════
    1 · Yol Kenarı · 30.000 TL        X −35 … −14
    2 · Arka Parsel · 90.000 TL       X −56 … −35
    1 · Arka Parsel                   X −56 … −35
    Uzak tarlalar ve ağaç grupları

İki şerit de Z −52 … +52 boyunca uzanır. Batı kapıları ve yönleri sabit. Klasik oyun, POT6, kayıt ayrımı, özel boyalar ve mevcut ücretler korunur. Yeni mekanik, tarım geliri veya bina içi eklenmez.

## Review Focus

1. Eski tek parsel sahibi yüklemede tesisini kilitli alanda bulmamalı.
2. Arka parsel önden önce hiçbir satın alma yoluyla açılamamalı.
3. Döndürülmüş binanın köşesi kilitli şeride taşmamalı.
4. Doğuya eklenen zeminde tarla ya da görünmez sınır kalmamalı.
5. Ofis en üst seviyedeyken bekleyen saha yükseltmesi erişilebilir kalmalı.

## 1 · İlk oynanabilir etap — karşı yaka

**Dosyalar** src/main.ts, src/core/{types,config,saveSystem,economy}.ts, src/game/three/{layout.ts,ownership.ts,buyPlacement.ts,landParcels.js,pavement.js,environment.js,editLayer.js,editor.js,network.js,view.js}, src/ui/uiManager.ts, tests/{station3d,logic}.test.ts.

- [ ] tests/logic.test.ts içinde 120.000 TL ile önce arkayı dene. Sonuç false, bakiye ve iki kilit değişmemiş olmalı. Önü al, 90.000 TL kalmalı. Kaydet, POT6 ile yükle ve arkayı al, bakiye sıfır olmalı. 29.999 ve 89.999 TL sınırlarını, çift tıklamayı ve eski düzenin bağımsız satın alımını da sına.
- [ ] npm test ile yeni senaryoların mevcut kuzey/güney ayrımında başarısız olduğunu doğrula.
- [ ] initializeSite içinde yalnız yeni ve sıfırlanmış 3D oyuna westLayout?: 'parallel' işareti ver. Kaydetme, doğrulama ve yeniden kurmada koru. Eksik veya geçersiz işaret eski davranışı sürdürsün. westSouthUnlocked tanımsız olan tek arazili kayıtları da koru.
- [ ] layout.ts içinde westPlots(state: RuntimeGameState) ile iki dikdörtgeni ve kimliklerini üret. Yeni düzende westSouth → arka, westNorth → yol kenarı. Eski kayıtların Z ayrımını koru. Ekonomi, dekor yuvaları ve Doğu Kanadı önkoşulunda mevcut sahiplik bağlarını denetle. Arayüzde yeni adları kullan.
- [ ] Yeni düzen için WEST_FRONT_COST = 30_000 ve WEST_BACK_COST = 90_000 tanımla. buyWestParcel içinde south için rearLandUnlocked zorunlu olsun. Kontrolü ödeme ve ücretsiz işlemden önce yap. buyRearLand üzerinden fiyat veya sıra atlanamasın. Eski kuzey/güney kayıtlarının fiyatları değişmesin.
- [ ] Tabela, kart, bakiye güncellemesi ve onay aynı fiyatı kullansın. Arka arsaya dokununca “Önce Yol Kenarı parselini satın al.” göster. Satın alma düğmesini ön açılana dek devre dışı tut. Ön alınınca arka kartını hemen yenile. Yeni düzende bağımsız alım metnini kaldır.
- [ ] westLock kontrolüne yarı genişliği de geçir. X −35 üzerinde iki parsele taşan yapıyı ancak ikisi de açıksa kabul et. Otomatik yer arama, taşıma, döndürme, ızgara ve sıfırlama aynı sınırları kullansın.
- [ ] Tabelaları (−45,5, 0) ve (−24,5, 0) çevresine yerleştir. Varsayılan kamerada üst üste binerse Z boyunca ayır. Her tabeladan ve çit içindeki her noktadan aynı satın alma kartı açılsın. Ortak çiti bir kez çiz. İki arsa açıldığında iç sınır kalksın.
- [ ] Ortak yol giriş ve çıkışını koru. Ön parseli kesen ek servis yolu ayırma. Kapalı arka alana rota verme. Düzen ve sahipliği rota ve zemin önbellek anahtarlarına kat.
- [ ] npm test ve npm run test:3d geçsin. İkisi kilitli, yalnız ön açık ve ikisi açık durumlarını dene. Uzun araçlar yalnız ön açıkken arka çiti kesmesin. İki parsel açılınca arkadaki pompaya ulaşabilsin. Eski kayıtların pompa konumları değişmesin.
- [ ] Yalnız bu etap dosyalarını seçip yerel commit oluştur.

## 2 · Doğu Kanadı

**Dosyalar** src/game/three/{layout.ts,buyPlacement.ts,landParcels.js,grounds.js,pavement.js,editLayer.js,environment.js,camera.ts,network.js,countryside.js}, tests/station3d.test.ts.

- [ ] Yeni düzende açık doğuda X 61 ve yarı genişlik 3 kabul, X 65 ve yarı genişlik 3 ret, batıda X −61 ret testlerini ekle. Kilitliyken ilk örnek de reddedilsin. npm test ile ilk örneğin başarısızlığını göster.
- [ ] eastOuterX(state: RuntimeGameState): number yeni düzende 66, eskide 56 döndürsün. Ortak WORLD_OUTER_X değerini iki yönde büyütme. Görsel başlangıç 39,2 ve yapım eşiği 38 arasındaki mevcut kafe ve otopark payını koru.
- [ ] Çit, duvar, asfalt, seçilebilir yüzey, kamera, yer arama ve rota sınırını aynı dış kenara bağla. Tabelayı X 52,6 civarında ortala. Yakın doğu tarlalarını dışarı kaydır. Mevcut tesisleri otomatik taşıma.
- [ ] npm test ve npm run test:3d geçsin. Yeni uçta tesis kur, taşı, kaydet, yükle, servis rotasını doğrula. Görsel brüt alan artışı 10 × 104 = 1.040 m². Tamamını inşa edilebilir alan olarak gösterme.
- [ ] Doğu değişikliklerini ayrı yerel commit yap.

## 3 · Mavi alanlar ve çevre binaları

**Dosyalar** src/game/three/{countryside.js,environment.js,grounds.js,camera.ts}, tests/station3d.test.ts, tests/station3d.mjs.

- [ ] Mevcut planCountryside(27) için 7 tarla ve 5 evin konumlarını referans al. Aynı tohumun aynı planı verdiğini, yeni tarla köşelerinin yola, doğu sınırına ve evlere girmediğini sınayan test ekle. İki uzak bölgede de yeni küme şartı mevcut sahnede başarısız olsun.
- [ ] 2284.jpg açısında üst ve alt boşlukları kamera ışınlarını zemine düşürerek haritala. Her bölgeye başlangıçta 3–5 farklı büyüklükte tarla ekle. Kamera çevrilince yolun devamı, kayalar ve köy yolu açık kalsın. Çim aralıkları bırak.
- [ ] Mevcut tarlaları da yenile. Buğdayda altın tonlar ve hasat izleri, ekili arazide kümeli yeşil sıralar, sürülmüş toprakta koyu oluklar kullan. Eğik kenarları takip eden sıralar, toprak patikalar ve seyrek çalılarla sınırları belirginleştir.
- [ ] Çevre evlerini ve çiftlik yapılarını üç siluete ayır. Kiremit çatılı sıvalı ev, iki katlı köy evi ve geniş kapılı ahır. Saçak, baca, girintili pencere, kaide, avlu çiti ve gece sıcak pencere rengi ekle. Ön planda alçak bitkiler kullan. İstasyon tabelaları ve araçlar okunur kalsın.
- [ ] Uzakta yalnız büyük renk yüzeyleri ve çatı siluetleri kalsın. Mevcut birleşik geometri katmanlarını kullan. Her sıra için ayrı nesne veya pencere için ışık oluşturma. Mevsim, gece ve kalite değişiminde kaynakları kontrol et.
- [ ] npm test ve npm run test:3d geçsin. Aynı kayıt, açı, saat ve kalitede önce/sonra görselleri, FPS, çizim çağrıları, üçgen ve geometri sayılarını karşılaştır. Sabit [1800,160,400,320] ve canlı [3200,320,900,420] tamponlarını artırma. Gerçek telefon ölçümünü emülasyondan ayır.
- [ ] Çevre değişikliklerini ayrı yerel commit yap.

## 4 · Ofisten saha yönetimi

**Dosyalar** src/ui/uiManager.ts, src/game/three/view.js, tests/logic.test.ts, tests/station3d.mjs. Referans src/core/economy.ts ve src/game/three/buyPlacement.ts.

- [ ] Önce 3D Ofise dokunulduğunda office-hq içinde tek expand-station işlemi ve dışarıda sıfır işlem bekleyen tarayıcı testi yaz. npm run test:3d ile mevcut kardeş kartlarda başarısızlığı doğrula.
- [ ] 3D görünümde ayrı İstasyon Büyütme kartını kaldır. Ofis kartında açılır Saha Kapasitesi satırında mevcut kademe, sonraki kazanımlar, şart ve ücret göster. Ofis yükseltmesiyle saha satın alımı ayrı onaylansın. Eski yönlendirmeler ilgili satırı açsın. Klasik görünümü koru.
- [ ] canExpandStation ve expandStation akışını kullan. Pompa, şerit, personel, EV, servis, trafik ve gelir etkilerini koru. İptalde değişim sıfır, onayda tek tahsilat ve tek kademe bekle. Yıldız ve pazar payı artışını üst sınırlardan uzakta +0,25 ve +3,5 olarak doğrula.
- [ ] Ofis maksimum ve saha eksik, saha maksimum, para eksik ve ofis seviyesi eksik durumlarını dene. 390×844, 844×390 ve masaüstünde kaydırma, odak, Enter ve Escape kontrolü yap. npm test ve npm run test:3d geçsin.
- [ ] Ofis değişikliklerini ayrı yerel commit yap.

## 5 · Ayarları sadeleştirme ve Z raporu

**Dosyalar** src/ui/uiManager.ts, src/main.ts, src/core/{config,saveSystem}.ts, tests/{logic.test.ts,station3d.mjs}.

- [ ] Yeni 3D oyun, showDailyReport false olan eski 3D kayıt ve POT6 içe aktarma için gün değişiminde tek rapor bekle. Dört gereksiz satırın bulunmadığını test et. npm test ve npm run test:3d ile mevcut hataları doğrula.
- [ ] Ayarları Genel, Görünüm, Ses ve titreşim, Grafik ve performans, Erişilebilirlik, Kayıt ve sürüm bilgileri olarak grupla. Sık kullanılanları üstte tut. Mevcut tema seçicisini “Arayüz teması” adıyla Görünüm içine taşı. Açık grubu ve kaydırmayı yenilemede koru.
- [ ] Hediye Paketi Sıklığı, Aktif Mevsim, Gün Sonu Z-Raporu ve Özel Gün ve Festival Teması satırlarını 3D menüden çıkar. Mevsim ana ekranda kalsın. Hediye gösteriminde mevcut tercihi, yeni oyunda mevcut varsayılanı koru. Festival seçicisini kaldır, kayıtlı ve otomatik sahne davranışını koru. Kullanılmayan 3D olaylarını ve yeniden çizim tetiklerini temizle.
- [ ] Yeni, yüklü, içe aktarılmış ve sıfırlanmış tüm 3D oyunlarda showDailyReport değerini true yap. Eski false değeri raporu engellemesin. POT6 alanını ve klasik ayarları koru. Oyun başlamadan veya aynı gün yeniden yüklemede fazladan rapor gösterme.
- [ ] npm test ve npm run test:3d geçsin. Mobilde açılır gruplar, klavye ve sürüm arşivine erişimi kontrol et. Etabı ayrı kaydet.

## 6 · Ayarlar → Görünüm

**Dosyalar** src/ui/uiManager.ts, src/game/three/{environment.js,workshop.js,previews.js}, tests/{architecture.mjs,station3d.mjs}.

- [ ] Ana ayar listesinde renk ve bayrak satırı sayısı sıfır, Görünüm içinde her biri bir kez olsun. İptal sonrası bakiye ve görünüm aynı kalsın. node tests/architecture.mjs ile yeni akışın henüz bulunmadığını doğrula.
- [ ] İstasyon Rengi için renk adı, ana ve tamamlayıcı renk örnekleri, pompa ve tabela üzerinde önizleme, seçili/sahip/kilitli durumu, ücret ve açma şartı göster. Mevcut atölyeyle aynı sahiplik ve ödeme işlemini kullan.
- [ ] Bayrak için classic, star, wave ve diamond desenlerini seçili istasyon renginde büyük görsel kartlarla göster. Her birinde ad, kısa açıklama ve seçim işareti olsun. Sahnede direk başlığı, kumaş kıvrımı ve okunur desen kullan. Gece ve düşük kalitede kontrol et.
- [ ] Renk ve bayrağı birlikte önizle. Uygula ile tek onay ve tek tahsilat yap. Vazgeç, Escape ve panel kapatma taslağı silsin. Kaydedip yeniden açınca sahne, atölye ve Görünüm eşleşsin. node tests/architecture.mjs ve npm run test:3d geçsin. Etabı ayrı kaydet.

## 7 · Seçili tesisin stil görselleri

**Dosyalar** src/game/three/{workshop.js,previews.js}, tests/{station3d.test.ts,architecture.mjs}.

- [ ] Pompa 1 → Market → Ofis → Pompa 2 → TIR dizisinde her stil kartının modelini ve seviyesini doğrula. Market satın alınmamışken de pompada market görünmesin. npm test ve node tests/architecture.mjs ile sabit market hatasını göster.
- [ ] workshop.js içindeki renderStyleThumbnails çağrısından seçili hedefi ve güncel seviyesini geçir. previews.js içinde renderStyleThumbnail için sabit market ve seviye 3 değerlerini kaldır. Tekil pompa kimliğini pump modeline, tüm pompaları ilk aktif normal pompaya, TIR pompasını freight modeline bağla. Pompa kademesini computePumpTier ile belirle. Diğer hedeflerde ilgili model fabrikasını kullan.
- [ ] Önbellek anahtarına hedef, model, seviye, stil, renk, amblem ve görseli etkileyen seçenekleri ekle. Seçim değişince eski küçük resimleri yenile. Desteklenmeyen hedefte açıklamalı boş durum göster. Tesis bazlı hazır tasarım kartları da seçimi izlesin. İstasyon geneli tasarımları ayrı etiketle.
- [ ] Hızlı geçiş, tüm pompalar, farklı seviyeler ve diğer seçilebilir tesisleri dene. Sadece önizleme sırasında kayıt ve bakiye değişmesin. npm test ve node tests/architecture.mjs geçsin. Etabı ayrı kaydet.

## Son kontrol

- [ ] npx tsc --noEmit, npm test, node tests/layout.mjs, node tests/architecture.mjs ve npm run test:3d sıfır çıkış kodu versin. npm run dev ile yeni 3D, eski 3D ve klasik açılışlarını karşılaştır.
- [ ] npm run build -- --outDir "$env:TEMP/pot-3d-$(New-Guid)" ile mevcut dist klasörünü koru. Ölçümleri ve eksikleri bu plana işle. Yayın bu planın dışında.
