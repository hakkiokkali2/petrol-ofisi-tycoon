# 9H Devam Kaydı — Yaşayan Trafik ve Müşteri Çeşitliliği

## Tamamlanan Paket: 9H.1 — Araç Kimliği ve Renk Varyasyon Sistemi

### Değiştirilen ve Eklenen Dosyalar
- `src/game/three/visitLook.js` (yeni): `PAINT_SWATCHES` / `PAINT_PALETTE` (32 benzersiz RGB boya), `PRESERVED_MODELS`, 10 araç kategorisi için önceden hesaplanmış ağırlıklı renk havuzları (`sedan`, `suv`, `sport`, `vip`, `classic`, `ev`, `commercial`, `heavy`, `motorcycle`, `camper`), `customerHashUnit(token + ":9h:paint")` tabanlı deterministik `pickPaintForModel` ve donmuş `{ token, base, paint }` döndüren `makeLook(token, base)` + benzersiz sayaçlı `nextVisitToken`.
- `src/game/three/visitLook.d.ts` (yeni): `VisitLook`, `Look`, `PaintSwatch` ve `visitLook.js` dışa aktarımları için TypeScript tip bildirimleri.
- `src/game/three/vehicles.js`: `vehicle()` geriye uyumlu olarak `fx?.paint` desteği kazandı; yalnızca boyanabilir gövde/tavan parçalarına uygulanır, cam/lastik/far/panjur/özel işaret/kargo kasası ve global `models` korunur.
- `src/game/three/bay.ts` & `src/game/three/station.ts`: `Bay.look` ziyaret başında tek seferde `makeLook(this.txId, this.vehicleModel)` ile üretilir, karar kaynaklı otobüs geçersiz kılmasında `syncLook()` ile güncellenir, ziyaret sonunda (`reset`, `releaseFromParking`, çıkış bitişi) bırakılır.
- `src/game/three/services.ts`, `src/game/three/traffic.ts`, `src/game/three/routes.js`: Ortak `serviceVehicleModel` kaynağı oluşturuldu; `ServiceVisit.look` ziyaret başında bir defa üretilir ve çıkışta temizlenir; `traffic.ts`, `routes.js` ve `animate.js` sabit SUV/sedan kopyaları yerine ortak `vehicleModel`/`look.base` kaynağını okur.
- `src/game/three/operations.ts`: `ParkedVehicle.look` ve `ExtraFacilityVisit.look` eklendi; pompadan otoparka geçişte (`departing`) aynı `b.look` referansı aktarılır.
- `src/game/three/animate.js`, `src/game/three/customerCard.ts`, `src/game/three/view.js`: Tüm araç çizim yollarında (pompa, otopark, servisler, ek tesisler, motel konukları, dekoratif otoyol trafiği) `look.paint` aktarımı ve `resolveVisitLook` ile yeniden kullanılan yuvalarda eski renk sızıntısının engellenmesi; `queueCustomer` ve `customerCard.ts` içinde `vehicleColorHex` değerinin gerçek `look.paint` değerinden okunması; `clearTransientVisuals()` içinde geçici poz/müşteri haritalarının temizlenmesi.
- `tests/station3d.test.ts`: 4 test bloğunda 17 kabul senaryosunu kapsayan `9H_1 ` testleri eklendi.

### Doğrulama Sonuçları
- `node --import ./tests/ts-loader.mjs --test --test-name-pattern="9H_1 " tests/station3d.test.ts`: **4/4 geçti** (ilk TDD kırmızı fazında 4/4 başarısız doğrulandı, uygulama sonrası 4/4 geçti).
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **269/269 geçti** (`logic.test.ts` + `station3d.test.ts`).
- `npm run test:3d`: **Geçti** (`390: 116`, `844: 116`, `768: 119`, `1280: 115` draw call).
- `node tests/beta-start.mjs`: **PASS**.
- `node tests/layout.mjs`: **PASS**.
- Geçici dizine üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`633ms`, mevcut `dist/` korundu).
- Gerçek tarayıcı görsel doğrulaması (Playwright Edge, `1366×768` masaüstü gündüz/gece/yakın/uzak/müşteri kartı + `360×800` tarayıcı mobil emülasyonu): **Geçti**, 0 sayfa hatası, müşteri kartı renk rozeti park aracının gerçek `look.paint` rengiyle birebir eşleşti (`#e8e5db` / `rgb(232, 229, 219)`), kamera zoom ve gündüz→gece geçişinde renk sabit kaldı, `kit.js` tamponları (`live [465, 59, 178, 3]` << `[3200, 320, 900, 420]`, `fixed [58, 0, 2, 0]` << `[1800, 160, 400, 320]`) ve `textures: 28` korundu.

### Açık Riskler ve Ölçülmemiş Noktalar
- Fiziksel mobil cihazda FPS ve dokunmatik test yapılmadı (`360×800` yalnızca tarayıcı emülasyonunda kontrol edildi).
- Uzun süreli soak / ekonomi karşılaştırma koşusu (`tests/visit-mix.mjs` ve `tests/three-soak.mjs`) plan gereği 9H.11 paketinde tamamlanacaktır.
- `Look` nesnesi şimdilik `{ token, base, paint }` yapısındadır; gövde çeşidi, donanım, plaka ve müdavim alanları sonraki paketlerde geriye uyumlu olarak genişletilecektir.

## 9H.1 Bağımsız Denetim Düzeltmeleri
- **Motel araç kimlikleri (`src/game/three/animate.js`, `src/game/three/view.js`):** Sabit `"inn:" + i` yuva kimliği kaldırıldı. `animate()` içinde sabit 3 yuvalı `motelLooks` ve şafak çıkış günü (`lastDawnCheckoutDay`) takibi eklendi; her yeni konaklamada `nextVisitToken("inn")` ile benzersiz `Look` üretilir, aynı konaklama boyunca ve kamera hareketlerinde sabit kalır, doluluk azaldığında/sıfırlandığında veya `clearTransientVisuals()` çağrıldığında temizlenir. Kayıt formatı ve ekonomi değişmedi.
- **Tanımsız ve prototip model güvenliği (`src/game/three/visitLook.js`, `src/game/three/vehicles.js`):** `MODEL_POOL_MAP` prototipsiz (`Object.create(null)`) hale getirildi; `pickPaintForModel`, `defaultPaintForModel` ve `vehicle()` yalnız `Object.hasOwn(...)` ile nesnenin kendi anahtarlarını kabul eder. Bilinmeyen model adları ve `constructor`, `toString`, `__proto__`, `valueOf`, `hasOwnProperty` güvenle `models.sedan[0]` varsayılan rengine döner.
- **Doğrulama:** Önce 2 yeni regresyon testi başarısız olarak doğrulandı, düzeltme sonrası `9H_1 ` (**6/6**), `npx tsc --noEmit` (**0 hata**), `npm test` (**271/271**) ve `npm run test:3d` (**Geçti**) tamamı yeşil.

### Sıradaki Paket
- **9H.2C — Ağır vasıta gövdeleri** (`bodyVariants.js`, `vehicleBodies.js`, `vehicles.js`, `visitLook.js`, `customerCard.ts`).

## Tamamlanan Paket: 9H.2A — 10 Yeni Binek Otomobil Gövdesi

### Değiştirilen ve Eklenen Dosyalar
- `src/game/three/bodyVariants.js` & `src/game/three/bodyVariants.d.ts` *(yeni)*: 10 binek gövdesi (`hatchback`, `station_wagon`, `city_compact`, `coupe`, `cabrio`, `retro_sedan`, `luxury_sedan`, `crossover`, `family_mpv`, `microcar`), prototipsiz `variantsFor(base)`, `getBodyVariant(id)`, `capacity(id)` ve `BODY_LABELS`.
- `src/game/three/visitLook.js` & `src/game/three/visitLook.d.ts`: `Look` yapısına `bodyId: string | null` eklendi; `pickBodyForModel(token, base)` `customerHashUnit(token + ":9h:body")` ile boyadan bağımsız %40 orijinal / %60 yeni gövde havuzu seçer (özel görev araçları ve EV'ler korunur, `Math.random()` çağrılmaz).
- `src/game/three/vehicles.js`: Her biri `<= 3` `soft` parçalı 10 özgün low-poly gövde silueti, gövdeye özel tekerlek yarıçapı/aks/iz genişliği, orantılı kapı/yakıt kapağı/far/ayna hizalaması ve 3 kademeli LOD ayrımı eklendi (geriye uyumlu, geçersiz/prototip `bodyId` güvenli geri dönüşlü).
- `src/game/three/customers.js`: `getVehicleMaxOccupants(modelId, bodyId)` gövde koltuk kapasitesini uygular (`coupe`/`cabrio`/`microcar` ≤ 2); `groupCache` anahtarı `token|modelId|bodyId` ile gövde bazlı izole edildi.
- `src/game/three/animate.js` & `src/game/three/customerCard.ts`: `car.bodyId`, `_fx.bodyId`, tekerlek yarıçapı/dingil mesafesi, kapı komşu sınırları ve müşteri kartındaki 10 Türkçe model etiketi (`Hatchback`, `Station Wagon`, `Kompakt Şehir Otomobili`, `Coupe`, `Cabrio`, `Eski Kasa Sedan`, `Lüks Sedan`, `Crossover`, `Aile MPV`, `Mikro Otomobil`) sahnede çizilen gövdeyle birebir bağlandı.
- `tests/station3d.test.ts`: 22 kabul senaryosunu kapsayan 3 adet `9H_2A ` testi eklendi.

### Doğrulama Sonuçları
- `node --import ./tests/ts-loader.mjs --test --test-name-pattern="9H_2A " tests/station3d.test.ts`: **3/3 geçti** (TDD kırmızı fazda 3/3 başarısız doğrulandı).
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **274/274 geçti** (tüm 9H.1 regresyonları dahil).
- `npm run test:3d`: **Geçti** (`390: 117`, `844: 117`, `768: 120`, `1280: 116` draw call).
- `node tests/beta-start.mjs` & `node tests/layout.mjs`: **PASS**.
- Geçici çıktı dizininde üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`dist/` korundu).
- Gerçek Three.js görsel doğrulaması (Playwright Edge): 11 araç (referans sedan + 10 yeni binek gövde) aynı renk (`#326A9C`), ön/arka/yan/gece+kapı/uzak LOD 0 açılarında tek sahnede **4 draw call** ve `[249 box, 29 soft, 102 tube, 0 ball]` ile doğrulandı; canlı `1366×768` masaüstü ve `360×800` mobil emülasyonda 0 sayfa hatası.

### Açık Riskler ve Ölçülmemiş Noktalar
- Fiziksel mobil cihazda FPS ve dokunmatik ölçüm yapılmadı (`360×800` yalnızca tarayıcı emülasyonunda kontrol edildi).
- Arazi/ticari/ağır vasıta/motosiklet gövdeleri kapsam dışı olup sırasıyla 9H.2B–9H.2D paketlerinde ele alınacaktır.

## 9H.2A Bağımsız Geometri Denetimi Düzeltmesi
- **Ayna ve gövde sınır düzeltmesi (`src/game/three/vehicles.js`, `src/game/three/bodyVariants.js`):** Yan ayna gövdeleri (`0.12×0.10×0.16`, merkez `halfW + 0.015`, dış uç `halfW + 0.075`) ve ayna camları (`0.088×0.072×0.02`, dış uç `halfW + 0.072`) kapıya orantılı biçimde yerleştirildi; `coupe`, `cabrio`, `retro_sedan`, `luxury_sedan` genişlikleri `1.84 m` (`wheelInset 0.79`, `wheelWidth 0.25`), `luxury_sedan` uzunluğu `4.36 m` (`a = 2.18 m`, panjur max `2.220 m`, arka plaka TR şeridi max `2.241 m <= 2.250 m`) olarak güncellendi. Fizik sınıfları ve çarpışma sınırları değiştirilmedi.
- **Gerçek Three.js vertex regresyon testi (`tests/station3d.test.ts`):** `THREE.Scene` + `kit(scene)` ile 4 `InstancedMesh` katmanındaki tüm fiziksel vertexler (yalnızca zemin gölgesi hariç) LOD 0/1/2'de `abs(x) <= halfWidth + 0.001` ve `abs(z) <= halfLength + 0.001` ile sınandı. Önce 11 taşma ile başarısızlığı, düzeltme sonrası 0 ihlalle geçtiği doğrulandı (`hatchback` LOD2 `0.995×1.981`, `luxury_sedan` LOD0/1 `0.920–0.944×2.220` / LOD2 `0.995×2.241`, `family_mpv` LOD2 `1.035×2.301`).
- **Doğrulama:** `9H_2A ` (**4/4**), `npx tsc --noEmit` (**0 hata**), `npm test` (**275/275**), `npm run test:3d` (**Geçti**).

## Tamamlanan Paket: 9H.2B — 6 Arazi ve 7 Ticari Araç Gövdesi + Uyumlu Oto Yıkama Seçimi

### Değiştirilen ve Eklenen Dosyalar
- `src/game/three/bodyVariants.js` & `src/game/three/bodyVariants.d.ts`: 6 arazi/özel kullanım gövdesi (`ADVENTURE_BODIES`: `pickup_double`, `pickup_single`, `offroad`, `safari`, `lifted_suv`, `tuned_car`) ve 7 ticari gövde (`COMMERCIAL_BODIES`: `small_panelvan`, `passenger_van`, `flatbed`, `refrigerated_van`, `service_van`, `dolmus`, `staff_shuttle`) eklendi; toplam 23 benzersiz gövde (`ALL_BODIES`). Gerçek `models/carWash.js` kabin açıklığına (`bayW 4.8`, tekerlek rayı `±1.41`, hareketli köprü ayak içi `±1.76`, üst rulo fırça alt kenarı `2.12 m`, ray taraması `±1.45 m`) göre `CAR_WASH_LIMITS` (`maxLength: 4.68`, `maxWidth: 1.94`, `maxHeight: 2.04`, açık kabin/açık kasa/yüksek kutu kasa hariç), `fitsWash(body)` ve `washBodies()` (13 uyumlu gövde) eklendi. Prototip güvenliği (`Object.create(null)` + `Object.hasOwn`) korundu.
- `src/game/three/vehicleBodies.js` *(yeni)*: 10 binek + 6 arazi + 7 ticari olmak üzere tüm 23 gövdenin sıfir-ayırmalı (`out` nesnesi paylaşımıyla) low-poly çizim modülü. Her gövde `<= 3` `soft` parça kullanır ve LOD 0/1/2 seviyelerinde ayırt edilebilir siluetini korur.
- `src/game/three/vehicles.js`: Özel gövde çizimi `drawCustomBody` modülüne devredildi; `safari` için açık yan kabin (`noDoor`), kapı/ayna/stop hizalaması ve mevcut 25 temel model korundu.
- `src/game/three/visitLook.js` & `src/game/three/visitLook.d.ts`: `makeWashLook(token)` eklendi; `customerHashUnit(token + ":9h:wash")` ile `Math.random()` çağırmadan ~%25 orijinal `suv` / ~%75 `washBodies()` havuzundan fiziksel olarak uyumlu oto yıkama aracı seçer.
- `src/game/three/services.ts`: `ServiceVisit("carWash")` ziyaret başlangıcında (`idle -> arrival`) `makeWashLook(this.txId)` kullanır; araç kimliği giriş/köpük/yıkama/durulama/çıkış boyunca sabit kalır, kir temizleme ve tekil ödeme korunur.
- `src/game/three/customerCard.ts`: 13 yeni gövde için Türkçe kart etiketleri eklendi (`Çift Kabin Pickup`, `Tek Kabin Pickup`, `Off-Road Arazi Aracı`, `Safari Aracı`, `Yükseltilmiş SUV`, `Modifiyeli Otomobil`, `Küçük Panelvan`, `Camlı Ticari`, `Açık Kasalı Kamyonet`, `Soğutuculu Kamyonet`, `Teknik Servis Aracı`, `Dolmuş`, `Personel Servisi`).
- `tests/station3d.test.ts`: 26 kabul senaryosunu ve 69 gerçek Three.js `InstancedMesh` vertex + zemin teması + yıkama yükseklik kontrolünü kapsayan 3 adet `9H_2B ` test bloğu eklendi; `9H_1` ve `9H_2A` testleri çoklu gövde ve uyumlu oto yıkama seçimini kabul edecek şekilde güncellendi.

### 13 Yeni Gövde Özeti ve Gerçek LOD 2 Ölçümleri (G × U × Y, y0 = 0.060 m)
| Gövde ID | Türkçe İsim | Fizik Tabanı | Gerçek Ölçü (LOD 2) | Kapasite | Oto Yıkama | Gerçek Trafik Akışları |
|---|---|---|---|---:|---|---|
| `pickup_double` | Çift Kabin Pickup | `suv` | 2.070 × 4.902 × 1.900 m | 4 | Hayır (açık kasa / U>4.68) | Yakıt pompası, otopark, otoyol |
| `pickup_single` | Tek Kabin Pickup | `suv` | 2.050 × 4.742 × 1.845 m | 2 | Hayır (açık kasa) | Yakıt pompası, otopark, otoyol |
| `offroad` | Off-Road Arazi Aracı | `suv` | 2.050 × 4.520 × 2.080 m | 4 | Hayır (Y>2.04) | Yakıt pompası, otopark, otoyol |
| `safari` | Safari Aracı | `suv` | 2.030 × 4.582 × 2.100 m | 4 | Hayır (açık kabin / Y>2.04) | Yakıt pompası, otopark, otoyol |
| `lifted_suv` | Yükseltilmiş SUV | `suv` | 2.070 × 4.662 × 2.220 m | 4 | Hayır (Y>2.04) | Yakıt pompası, otopark, otoyol |
| `tuned_car` | Modifiyeli Otomobil | `sedan` | 1.990 × 4.440 × 1.415 m | 2 | Evet | Yakıt pompası, otopark, oto yıkama, lastik, hava-su, motel, otoyol |
| `small_panelvan` | Küçük Panelvan | `van` | 1.990 × 4.302 × 1.990 m | 2 | Evet | Oto yıkama, dinlenme tesisi (arka arsa açıkken), otoyol |
| `passenger_van` | Camlı Ticari | `van` | 2.030 × 4.542 × 1.980 m | 4 | Evet | Oto yıkama, dinlenme tesisi (arka arsa açıkken), otoyol |
| `flatbed` | Açık Kasalı Kamyonet | `van` | 2.070 × 4.882 × 2.020 m | 2 | Hayır (açık kasa / U>4.68) | Dinlenme tesisi (arka arsa açıkken), otoyol *(arka arsa kilitliyken yalnız otoyol)* |
| `refrigerated_van` | Soğutuculu Kamyonet | `van` | 2.090 × 4.982 × 2.400 m | 2 | Hayır (kutu kasa / Y>2.04) | Dinlenme tesisi (arka arsa açıkken), otoyol *(arka arsa kilitliyken yalnız otoyol)* |
| `service_van` | Teknik Servis Aracı | `van` | 2.030 × 4.582 × 2.020 m | 2 | Evet | Oto yıkama, dinlenme tesisi (arka arsa açıkken), otoyol |
| `dolmus` | Dolmuş | `minibus` | 2.070 × 4.862 × 2.290 m | 4 | Hayır (U>4.68 / Y>2.04) | Yakıt pompası, otopark, otoyol |
| `staff_shuttle` | Personel Servisi | `minibus` | 2.090 × 5.062 × 2.400 m | 4 | Hayır (U>4.68 / Y>2.04) | Yakıt pompası, otopark, otoyol |

### Doğrulama Sonuçları
- `node --import ./tests/ts-loader.mjs --test --test-name-pattern="9H_2B " tests/station3d.test.ts`: **3/3 geçti** (TDD kırmızı fazda 3/3 başarısız doğrulandı; 69 gerçek Three.js vertex ölçümünün tamamı 0 ihlalle geçti).
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **278/278 geçti** (`9H_1`, `9H_2A`, `9H_2B` dahil).
- `npm run test:3d`: **Geçti** (draw call 116–120, üçgen ~45.8K–46.0K).
- `node tests/beta-start.mjs` & `node tests/layout.mjs`: **PASS**.
- Geçici dizine üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`dist/` korundu).
- Geometri tampon bütçesi: 23 gövdenin tamamı aynı anda LOD 2'de çizildiğinde `[603 box, 55 soft, 211 tube, 0 ball]` << `live [3200, 320, 900, 420]`; 16 araçlık görsel dizilim tek sahnede **4 draw call**.
- Gerçek Three.js görsel doğrulama (Playwright Edge): 13 yeni araç + referans `suv`/`coupe`/`minibus` aynı boyada ön/arka/yan/LOD 0/gece+kapı açılarında ve 7 ikili karşılaştırmada incelendi; canlı `1366×768` masaüstü ve `360×800` mobil tarayıcı emülasyonunda 0 sayfa hatası.

### Açık Riskler ve Ölçülmemiş Noktalar
- `flatbed` ve `refrigerated_van` (`van` tabanı, yıkamaya uygun olmayan gövdeler) arka arsa (`driverRest`) kilitliyken yalnızca otoyol dekoratif trafiğinde görülür; arka arsa açıldığında `driverRest` ziyaretlerine katılır.
- Fiziksel mobil cihazda FPS ve dokunmatik ölçüm yapılmadı (`360×800` yalnızca tarayıcı emülasyonunda kontrol edildi).
- Ağır vasıtalar (`9H.2C`) ve motosikletler (`9H.2D`) sonraki paketlere bırakıldı.
