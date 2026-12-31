# Antigravity için v1.2 düzeltme görevi

Petrol Ofisi Tycoon projesinde aşağıdaki üç hatayı yeniden üret, önce başarısız regresyon testlerini yaz, ardından düzelt ve doğrula. Plan aşamasında durma. AGENTS.md ile .agent/skills altındaki game-economy, save-system, game-development, game-testing ve code-quality rehberlerini oku. Git durumunu ve son beş commit'i incele. v1.2 çalışması henüz commit edilmedi. Mevcut değişiklikleri koru. b5e7023 sürümünü yalnızca karşılaştırma için kullan. Dosyaları topluca geri alma. Commit, push veya yayın yapma.

## 1. Gün içi finans verilerini koru

src/core/config.ts içinde createRuntimeState her yüklemede dailyTracker değerini sıfırlıyor. types.ts, config.ts ve saveSystem.ts boyunca yeni oyun, extractSaveData, normal kayıt, POT6 dışa ve içe aktarma ile yükleme akışlarını birlikte düzelt. Güncel günün bütün sayaçlarını, gelir ve gider kırılımlarını, yakıt türlerini ve kesirli tutarları koru. Eksik veya bozuk alanları güvenli varsayılanlarla tamamla. Eski kayıtlar açılmalı. Son tamamlanan raporu bugünün verilerine ekleme. Yeni oyun, gün kapanışı ve şube sıfırlamasında doğru sıfırlama davranışını koru.

Test için saat 06.00, 10.000 TL, standart vardiya ve tek Sv.5 pompacıyla başla. Başka kasa hareketi olmadan 360 kez 0,25 simülasyon saniyesi ilerlet. Saat 18.00, kasa 9.910 TL, maaş ve toplam gider ayrı ayrı 90 TL olmalı. POT6 gidiş dönüşü ve normal kayıt yükleme sonrasında tüm değerler korunmalı. Yüklemeyi tekrarla, yeni tahsilat olmamalı. Gece yarısına kadar devam et ve hiç yüklenmemiş kontrol oyunuyla günlük raporu karşılaştır. Gelir, prim ve müşteri sayaçları için de sıfırdan farklı örnekler kullan.

## 2. Klasik ekonomiyi koru

src/main.ts içindeki mod seçimini ortak ekonomi akışına kadar izle. Ayrı kayıt anahtarları davranışı ayırmıyor. Klasik modda b5e7023 sürümündeki vardiya ücreti, verim ve personel ekonomi davranışını koru. 3D modda v1.2 maaşları, primler, terfiler ve yorgunluksuz çalışma devam etsin. Klasikte yeni maaşla eski ücret birlikte kesilmesin. Eski kayıt alanlarının normalizasyonunu da denetle. Modu uygulamanın güvenilir çalışma zamanı seçiminden al, kayıt içeriğiyle değiştirme. Ortak çekirdeği kopyalama. Arayüz tahminleri ve gerçek tahsilatlar seçilen modla uyumlu olsun.

İki mod için aynı kadro ve aynı süreyle standart ve ücretli vardiyaları test et. Klasik beklenen değerleri eski kaynaktan çıkar. Tarayıcıda varsayılan 3D ve ?view=classic akışlarında ayrı kayıtları ve kasa hareketini kontrol et.

## 3. Gece yarısı maaş ve prim dağılımı

src/core/economy.ts içinde stepEconomy gün kapanışını maaş tahsilatından önce yapıyor. Gece yarısını aşan simülasyon adımında eski güne ait süreyi rapor kapanmadan, kalan süreyi yeni güne işle. Tam sınırda biten adımın tamamı eski güne ait. Sadece tahsilatı yukarı taşımak yeterli olmaz. GAME_DAY_DURATION_SEC ve hız uygulanmış simDt kullan. Diğer olayları, rastgele seçimleri ve raporları iki kez tetikleme. Düşük bakiyede sadece gerçekten ödenen tutarı kaydet. Yuvarlamayı her adımda yapma.

Test için saat 23.99 ve 0,25 saniyelik adım kullan. 180 saniyelik günde eski güne 0,075 saniye, yeni güne 0,175 saniye düşer. Standart vardiyada Sv.5 tek pompacı için kasadan 0,25 TL çıkmalı ve yeni gün maaşı 0,175 TL olmalı. Kapanan rapor tam TL yuvarlanıyorsa eski gün giderini önceden 10,45 TL yap ve kapanışta 11 TL olduğunu doğrula. Primli vardiya, tam sınır, yetersiz bakiye, farklı adım boyları, duraklatma, God Mode ve zaman kilidini de test et.

## Teslim

Mevcut testleri zayıflatma. npx tsc --noEmit, npm test, geçici çıktı dizinine üretim derlemesi ve ilgili tarayıcı kontrollerini çalıştır. dist içeriğini koru. docs/superpowers/plans/v1-2-personel-ve-arayuz.md dosyasına sonuçları işle. Türkçe raporda her hatanın önceki ve sonraki ölçümlerini, değişen dosyaları, test sayılarını ve doğrulanamayan noktaları belirt.
