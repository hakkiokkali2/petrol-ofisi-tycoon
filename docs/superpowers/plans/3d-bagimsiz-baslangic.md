# 3D Beta — Tek taraflı başlangıç ve arazi planı

> Uygulamada Superpowers executing-plans ile aşamaları sırayla izle.

**Hedef** — Klasik ve 3D sürüm geçmişlerini ayırmak ve tek taraftan büyüyen bir istasyon kurmak.

**Teknoloji** — TypeScript, Phaser, Three.js, POT6, Playwright. İncelenen taban 926fd23. Referans, kullanıcının 30.12.2026 saat 18.47.47 tarihli ekran görüntüsü.

Her aşamada önce hata senaryosunu doğrula, ilgili testleri ekle, sonucu ve kalan işleri kaydet. Ayrı yerel commitler kullan. Klasik oynanışa yeni mekanik ekleme. Yayın ayrı adım.

## A — Bağımsız kayıtlar

Yalnız eski kayıt kurtarma kapsam dışı. Klasik kendi mevcut anahtarlarını kullanır. 3D ana, yedek, geçici ve eski biçim anahtarlarının tamamında 3d: öneki kullanır. Ortak kaydı otomatik kopyalama yok. WebGL geri dönüşünden sonra oyun modu yüklemeden önce seçilir. İçe aktarma, atölye, otomatik kayıt ve sıfırlama yalnız açık oyunu etkiler. Sıfırlama testleri geçici tarayıcı profilinde yapılır.

## B — Sürümler ve arşiv

- [x] src/core/config.ts ve src/ui/uiManager.ts içinde klasik ve beta sürüm kimliklerini POT6 veri biçiminden ayır. Klasik son doğrulanmış sürümde kalsın. 3D paket geçmişini bağımsız sürdür. Mevcut notları Git ve teslim kayıtlarıyla karşılaştır. Doğrulanamayan yayın tarihlerini uydurma.
- [x] Ayarlar → Güncelleme Notları sekmesinde aktif oyunun arşivini en yeniden eskiye sırala. Kapalı satırda yalnız sürüm ve tarih olsun. Tıklama veya klavyeyle başlık ve maddeleri aç/kapat. Tekrar çizimde kaydırma ve seçimi koru. Ortak arayüzde her mod kendi geçmişini göstersin.

## C — Market sahipliği

- [x] src/game/three/ownership.ts içinde marketi her zaman aktif yapan istisnayı kaldır. view.js, plots.js, yerleşim, atölye, tabela, yaya ve araç hedeflerini denetle. Seviye 0 market görünmesin, alan ayırmasın, rota veya gelir üretmesin. Mağazada İnşa Et ve katalog önizlemesi erişilebilir kalsın.
- [x] Satın alma önizlemesi geçici olsun. İptalde ücret ve kalıntı olmasın. Onaylanan konumda bir kez inşa et. Eski satın alınmış marketi ve seviyesini koru. Önceki market varsayımlarını kullanan testlerde sahipliği açıkça kur.

## D — Sabit başlangıç düzeni

- [x] Fotoğraftaki sağ üst tarafı başlangıç olarak kullan. Depo ve tanklar arka sınırda, ofis deponun sağında, totem yol kenarında, ilk pompa öndeki açık alanda olsun. Karşıdaki marketi, GOD modunu ve test bakiyesini aktarma. Kamera izdüşümünü yol ve parsel köşeleriyle eşleştirip ızgaraya oturt. Koordinatları fotoğraftan kesinmiş gibi kabul etme.
- [x] src/game/three/layout.ts ve başlangıç kayıt üretiminde tek bir başlangıç şablonu kullan. Yeni oyun, tam sıfırlama ve İlk düzen komutunu tutarlı yap. Mevcut kayıtların taşınmış binalarını koru. Model referans noktalarını değiştirerek eski kayıtları kaydırma. Tanker, tedarik, pompa hizmeti ve personel erişimini doğrula.

## E — Karşı tarafta iki eşit parsel

- [x] landParcels.js, layout.ts, ownership.ts, pavement.js ve ekonomi kurallarında yolun karşı tarafını yol boyunca iki eşit, ayrı satın alınabilir bölgeye ayır. Mevcut küçük arka araziyi bu sisteme dahil et. Başlangıç tarafındaki dış doğu genişlemesini ayrı tut. Karşı tarafta çifte arazi bedeli oluşmasın.
- [x] Başlangıç geliri ve ofis bedeline göre fiyatlandır. İki parsel bağımsız alınabilsin. Bina ön koşullarında aynı araziyi iki kere açtıran veya ilerlemeyi kilitleyen şartları gider.
- [x] Kilitli bölgelerde taşıma, satın alma, zemin boyama, dekor ve şablon yüklemeyi doğrula. Bina sınırı iki parsele taşıyorsa ikisi de gerekli. Kilitli pompa varsayılanlarına otomatik yerleşimi önle. Yol trafiği ve açık taraftaki hizmetler çalışsın. Mevcut 3D kayıtlarda kullanılan alanları ve satın alınmış hakları koru.

## F — Teslim

- Uygulama fa919bd. Yeni 3D oyun, 3D sıfırlama ve yeni 3D şube aynı şablonla başlar. Mevcut kayıtlarda westSouthUnlocked tanımsızsa eski harita korunur. Yeni haritada kuzey rearLandUnlocked, güney westSouthUnlocked ile izlenir. POT6 aynı kalır.
- Görselden yaklaşık ızgara konumları depo (29, -35), ofis (31, -15), totem (7, -40), ilk pompa (15, 3). İlk düzen, sonradan alınan yapıların yerlerini korur.
- Başlangıçta 26 litre benzin alan bir sedan örneğinde gelir 80 TL, yakıt maliyeti 14,56 TL. İkinci ofis 28.000 TL. Güney 25.000 TL, arka tesis erişimi de sağlayan kuzey 60.000 TL. Uzun oyun dengesi ölçülmedi.
- Projede belgelenen klasik sürümler v23.0'a kadar listelenir. İlk dört 3D paket tek satırda. Yeni sürümün tarihi yerel paket tarihidir. Yayın ayrıca yapılacak.
- Test profili geçici. Yeni depo konumundan tanker çıkışı yaklaşık 38 saniye olduğu için yalnız bu aşamada test süresi sınırı 65 saniye. Araç hızına dokunulmadı.
- Doğrulandı: TypeScript, 261 birim testi, geçici dizinde üretim derlemesi, test:3d (390, 844, 768, 1280), beta-start, layout, architecture, workshop-back ve workshop-brand-gallery. Derlemede büyük paket uyarısı var. Fiziksel mobil cihazda ölçüm yapılmadı.
