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
- **9H.3 — Donanım ve kir** (`trimSystem.js`, `visitLook.js`, `vehicles.js`, `animate.js`).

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

## Tamamlanan Paket: 9H.2C — 7 Yeni Ağır Vasıta ve Dinamik Yük Sistemi

### Değiştirilen ve Eklenen Dosyalar
- `src/game/three/heavyLoads.js` & `src/game/three/heavyLoads.d.ts` *(yeni)*: Bağımsız `customerHashUnit()` kanallarıyla (`:9h:load`, `:9h:loadColor`, `:9h:loadColor2`, `:9h:loadAmount`, `:9h:loadPattern`) sıfır `Math.random()` çağrılı deterministik `makeHeavyLoad(token, bodyId)` ve FPS bağımsız `mixerDrumAngle(simTime, seed, reduced, lod)` (`MIXER_PERIOD_SEC = 10.0 sn`). 8 konteyner rengi (`CONTAINER_COLORS`), 4 konteyner deseni, 5 nakliye kasa rengi (`BOX_TRUCK_COLORS`), damper (%35 boş / %40 kum / %25 çakıl), tomruk (3 yük seviyesi), araç taşıyıcı (2 veya 3 farklı renkli mini otomobil).
- `src/game/three/heavyVehicleBodies.js` *(yeni)*: 7 ağır vasıta gövdesinin (`dump_truck`, `concrete_mixer`, `container_truck`, `log_truck`, `car_carrier`, `tractor_unit`, `box_truck`) sıfır-ayırmalı low-poly çizim modülü; tüm modeller `halfWidth <= 1.22 m`, `halfLength <= 3.65 m`, `maxHeight <= 3.55 m` sınırlarında ve LOD 0/1/2 siluet ayrımlıdır.
- `src/game/three/bodyVariants.js` & `src/game/three/bodyVariants.d.ts`: 7 elemanlı `HEAVY_BODIES`, `HEAVY_CLEARANCE_HEIGHT = 3.55`, prototip güvenli `heavyBodies(base)` (`heavyBodies("tir").length === 7`, `heavyBodies("supply_truck").length === 0`) eklendi; `ALL_BODIES` toplam 30 benzersiz gövdeye ulaştı ve tüm ağır gövdeler `fitsWash()` / `washBodies()` dışında tutuldu.
- `src/game/three/visitLook.js` & `src/game/three/visitLook.d.ts`: Donmuş `Look` yapısına opsiyonel `load: HeavyLoad | null` eklendi (yalnız ağır gövdeler için ziyaret başında tek seferde seçilir; `supply_truck`, `tanker` ve özel görev araçları korunur).
- `src/game/three/vehicles.js`, `src/game/three/animate.js` & `src/game/three/customerCard.ts`: `drawHeavyBody` bağlantısı, `car.load` ve `simTime = op.time` aktarımı, 7 yeni ağır vasıta için Türkçe müşteri kartı etiketleri eklendi.
- `tests/station3d.test.ts`: 32 kabul senaryosunu, 90 temel geometri + 8 mikser dönüş açısı + tüm yük varyasyonları + kanopi yüksekliği + yoğun sahne kit bütçesi kontrollerini kapsayan 3 adet `9H_2C ` testi eklendi.

### 7 Yeni Ağır Vasıta Özeti (Gerçek LOD 2 Ölçüleri: G × U × Y, y0 = 0.060 m, 3 Dingil)
| Gövde ID | Türkçe Ad | Gerçek Ölçü (LOD 2) | Yük Çeşitleri | Animasyon | Trafik Akışları | LOD 0 / 1 / 2 Parça (`box/soft/tube/ball`) |
|---|---|---|---|---|---|---|
| `dump_truck` | Damperli Kamyon | `2.390 × 6.962 × 2.480–2.78 m` | Boş (%35), Kum (%40), Çakıl (%25) | Yok | Ağır pompa (bay 12), otoyol | `14/3/7/0` • `32/3/15/0` • `38/3/15/0` |
| `concrete_mixer` | Beton Mikseri | `2.390 × 7.162 × 3.066 m` *(8 açı maks.)* | 2 renkli asimetrik şeritli kazan | 10 sn/tur kazan dönüşü (LOD 1–2, pause & reduced motion durur) | Ağır pompa (bay 12), otoyol | `10/3/9/0` • `24/3/17/0` • `32/3/17/0` |
| `container_truck` | Konteyner TIR | `2.410 × 7.242 × 2.980 m` | 8 konteyner rengi × 4 firma deseni | Yok | Ağır pompa (bay 12), otoyol | `12/3/7/0` • `23/3/13/0` • `41/3/13/0` |
| `log_truck` | Tomruk Taşıma Kamyonu | `2.390 × 7.202 × 2.700 m` | Hafif (3), Orta (5), Tam (6) tomruk | Yok | Ağır pompa (bay 12), otoyol | `17/3/7/0` • `28/3/18/0` • `40/3/18/0` |
| `car_carrier` | Araç Taşıma Kamyonu | `2.390 × 7.242 × 3.140 m` *(8 kombinasyon maks.)* | 2 veya 3 farklı renkli mini otomobil (alt+üst kat) | Yok | Ağır pompa (bay 12), otoyol | `24/3/7/0` • `41/3/13/0` • `43/3/21/0` |
| `tractor_unit` | Boş Çekici | `2.370 × 5.082 × 2.982 m` | Dorsesiz çekici + görünür 5. teker bağlantı tablası | Yok | Ağır pompa (bay 12), otoyol | `11/3/10/0` • `25/3/18/0` • `31/3/18/0` |
| `box_truck` | Kapalı Kasa Nakliye Kamyonu | `2.390 × 7.082 × 3.015 m` | 5 düz kasa rengi × 3 geometrik şerit deseni | Yok | Ağır pompa (bay 12), otoyol | `12/3/7/0` • `27/3/13/0` • `39/3/13/0` |

### Doğrulama Sonuçları
- `node --import ./tests/ts-loader.mjs --test --test-name-pattern="9H_2C " tests/station3d.test.ts`: **3/3 geçti** (TDD kırmızı fazda 3/3 başarısız doğrulandı).
- **90 Temel Geometri + Ek Dinamik Yük + Kanopi Kontrolü**: 90 temel kontrol + 16 mikser dönüş açısı + 9 damper + 9 tomruk + 6 araç taşıyıcı + 12 konteyner + 9 nakliye = **151 gerçek Three.js vertex ölçümü, 0 ihlal**, tüm tekerlekler `y0 = 0.060 m`, tüm yükseklikler `<= 3.140 m << 3.55 m`.
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **281/281 geçti** (`9H_1`, `9H_2A`, `9H_2B`, `9H_2C` dahil).
- `npm run test:3d`: **Geçti** (`115–120` draw call, `43.8K–46.0K` üçgen).
- `node tests/beta-start.mjs` & `node tests/layout.mjs`: **PASS**.
- Geçici çıktı dizininde üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`dist/` korundu).
- Yoğun sahne tampon bütçesi: 30 özel gövde + `supply_truck` + temel `tir` aynı karede LOD 2'de **`[922 box, 84 soft, 354 tube, 0 ball]`** << `live [3200, 320, 900, 420]`.
- Görsel doğrulama (Playwright Edge): Orijinal TIR + 7 ağır vasıta (ön/arka/yan/LOD 0/gece) ve 16'lı yük varyasyon ızgarası 4 draw call ile doğrulandı; canlı `1366×768` masaüstü ve `360×800` mobil tarayıcı emülasyonunda 0 sayfa hatası.

### Açık Riskler ve Ölçülmemiş Noktalar
- Fiziksel mobil cihazda FPS ve dokunmatik ölçüm yapılmadı (`360×800` yalnızca tarayıcı emülasyonunda kontrol edildi).
- Ağır vasıtalar (`tir`) gerçek istasyon içi yakıt ziyaretlerinde yalnızca `heavyTruckBay` yatırımı açıldığında (bay 12) istasyona girer; kapalıyken yalnız otoyol dekoratif trafiğinde görünürler (kilitli pompa satış üretmez).
- Yeni motosiklet gövdeleri (`9H.2D`) ve genel aksesuar/plaka/müdavim sistemleri sonraki paketlere bırakıldı.

## 9H.2C Bağımsız Denetim Düzeltmeleri
- **Beton mikseri ortak dönüş ekseni (`src/game/three/heavyVehicleBodies.js`):** Ana kazan, ön/arka kazan uç parçaları ve LOD 0 statik şeridi ortak `DRUM_CYL_RX = DRUM_TILT - Math.PI * 0.5` eksenine (`uAxis = (0, +0.2182, -0.9759)`, arka yüksek / ön alçak) hizalandı; LOD 1/2 dönen şeritler `uAxis`'e dik düzlemde sabit `r = 0.820000 m` yarıçapında ve `(rx = DRUM_TILT, ry = 0, rz = th)` yüzey yöneliminde döner (`zDot = 1.000000`, `xDot = 1.000000`, eksen sapması `0.000000 m`, 10 sn tur süresi korundu).
- **Araç taşıyıcı rampa kesişimi (`src/game/three/heavyVehicleBodies.js`):** Arka yükleme rampası katlı sürüş konumuna (`z = -3.39`, `rx = -1.18`, `z ∈ [-3.545, -3.235]`), alt kat araçları `z = -2.00` ve `z = +0.34`, üst kat aracı `z = -0.82` konumlarına hizalandı. Gerçek Three.js `Matrix4` 3B SAT OBB testiyle 8 kombinasyonun (`amount 2/3 × pattern 0..3`) tamamında **0 kesişim**, tüm mini tekerleklerin ray teması ve tüm yük kombinasyonlarında maksimum `3.140 m <= 3.55 m` yükseklik doğrulandı.
- **Kare başına sıfır bellek tahsisi (`src/game/three/heavyVehicleBodies.js`):** Tüm sabit koordinat dizileri (`DUMP_RIB_Z`, `CONTAINER_RIB_Z`, `LOG_STANCHION_Z`, `LOG_STACK_COORDS`, `LOG_STRAP_Z`, `CARRIER_POST_Z`, `MIXER_RIBS_LOD2`, `MIXER_RIBS_LOD1`) modül düzeyinde donduruldu; `box_truck` köşe direği döngüsü sayısal döngüye, `drawHeavyCab` opsiyon nesneleri 3 ilkel boolean argümana çevrildi.
- **Doğrulama:** Önce 2 yeni regresyon testi başarısız doğrulandı; düzeltme sonrası `9H_2C ` (**5/5**), `npx tsc --noEmit` (**0 hata**), `npm test` (**283/283**), `npm run test:3d` (**Geçti**) ve geçici dizinde üretim derlemesi (**Geçti**, `dist/` korundu).

## Tamamlanan Paket: 9H.2D — 6 Yeni Motosiklet ve Sürücü Uyumu

### Değiştirilen ve Eklenen Dosyalar
- `src/game/three/motorcycleBodies.js` & `src/game/three/motorcycleBodies.d.ts` *(yeni)*: 6 yeni motosiklet gövdesi (`scooter`, `sport_bike`, `touring_bike`, `chopper`, `dirt_bike`, `electric_bike`), modül düzeyinde dondurulmuş `BIKE_RIGS` referans noktaları (`seatAnchor`, `handlebarAnchor`, `footrestAnchor`, `helmetAnchor`, `frontAxle`, `rearAxle`), ön tekerlekle aynı yönde dönen gidonlar, gidona kilitlenen sürücü kol/bacak/kask anatomisi ve parkta sürücü gizlenince açılan ayaklık. Sıfır kare-başı bellek tahsisi.
- `src/game/three/bodyVariants.js` & `src/game/three/bodyVariants.d.ts`: 6 elemanlı `BIKE_BODIES` (tümü `seats: 1`, `bike: true`, ayrı `frontWheelRadius`/`rearWheelRadius` ve genişlikler), `bikeBodies()`, `fuelBikeBodies()` (elektrikli hariç 5 yakıt motosikleti), toplam 36 benzersiz gövdeli `ALL_BODIES` ve oto yıkama dışlaması (`fitsWash === false`).
- `src/game/three/visitLook.js` & `src/game/three/visitLook.d.ts`: Yakıt ziyaretlerinde (`makeLook(tok, "motorcycle")`) `electric_bike` kesin olarak dışlanır (%40 orijinal + %60 5 yakıt motosikleti); `makeAmbientLook()` otoyolda 6 modelin tamamını seçebilir; `makeEvLook()` mevcut `evCharger` hizmetinde `Math.random()` sırasını bozmadan ~%18 `electric_bike` + ~%82 EV otomobil seçer.
- `src/game/three/vehicles.js`: `type !== "air"` ile motosiklet gövde desteği açıldı; farklı ön/arka tekerlek yarıçapı ve genişliği ile yarıçap-orantılı ileri/geri yuvarlanma (`roll * (wheelR / axleR)`) eklendi; hem 6 yeni modelde hem orijinal motosiklette `fx.riderVisible === false` durumunda sürücü gizlenir ve ayaklık çizilir.
- `src/game/three/services.ts`, `src/game/three/animate.js` & `src/game/three/customerCard.ts`: `evCharger` -> `makeEvLook`, otoyol trafiği -> `makeAmbientLook`, park (`walkOut`/`shopping`/`walkBack`/`pedestrianVisible`) ve lokanta/motel servisinde `riderVisible = false` aktarımı ve 6 Türkçe motosiklet kart etiketi (`Scooter`, `Yarış Motosikleti`, `Touring Motosiklet`, `Chopper`, `Cross Motosiklet`, `Elektrikli Motosiklet`).
- `tests/station3d.test.ts`: 30 kabul senaryosunu ve 108 gerçek Three.js vertex ölçümünü (36 gövde × 3 LOD + sürücülü/park/gidon/tekerlek) kapsayan 3 adet `9H_2D ` testi eklendi.

### 6 Yeni Motosiklet Özeti (Gerçek LOD 2 Ölçüleri: G × U × Y, y0 = 0.060 m, 2 Tekerlek, Kapasite 1)
| Gövde ID | Türkçe Adı | Gerçek Ölçü (Sürücülü / Park LOD 2) | Ön / Arka Tekerlek Yarıçapı | Sürücü Duruşu | Trafik Akışları | LOD 0 / 1 / 2 Parça (`box/soft/tube/ball`) |
|---|---|---|---|---|---|---|
| `scooter` | Scooter | `0.690 × 1.780 × 1.613 m` / `1.078 m` | `0.23 / 0.23 m` | Dik şehir oturuşu, ayaklar geniş platformda | Yakıt pompası, `biker_convoy`, otopark, lokanta, otoyol | `9/3/5/1` • `17/3/6/1` • `26/3/6/1` |
| `sport_bike` | Yarış Motosikleti | `0.709 × 2.080 × 1.618 m` / `1.161 m` | `0.30 / 0.31 m` | Öne yatık yarış duruşu (`0.66 rad`), kask depo üstünde | Yakıt pompası, `biker_convoy`, otopark, lokanta, otoyol | `11/2/5/1` • `22/2/6/1` • `31/2/6/1` |
| `touring_bike` | Touring Motosiklet | `1.065 × 2.360 × 1.671 m` / `1.452 m` | `0.31 / 0.31 m` | Rahat dik uzun yol oturuşu, geniş gidon | Yakıt pompası, `biker_convoy`, otopark, lokanta, otoyol | `11/3/5/1` • `20/3/7/1` • `31/3/7/1` |
| `chopper` | Chopper | `0.893 × 2.400 × 1.507 m` / `1.237 m` | `0.36 / 0.30 m` | Geriye yaslı (`-0.18 rad`), kollar yüksek gidonda, ayaklar önde | Yakıt pompası, `biker_convoy`, otopark, lokanta, otoyol | `9/1/8/1` • `19/1/10/1` • `28/1/10/1` |
| `dirt_bike` | Cross Motosiklet | `0.856 × 2.300 × 1.781 m` / `1.218 m` | `0.37 / 0.34 m` | Yüksek sele saldırı eğimi (`0.24 rad`), siperli cross kaskı | Yakıt pompası, `biker_convoy`, otopark, lokanta, otoyol | `12/0/7/1` • `20/0/8/1` • `31/0/8/1` |
| `electric_bike` | Elektrikli Motosiklet | `0.746 × 2.040 × 1.645 m` / `1.078 m` | `0.30 / 0.30 m` | Dengeli modern oturuş, kapalı kask (egzoz & yakıt kapağı yok) | EV şarj (`evCharger`, ~%18), otoyol *(yakıt pompasına asla girmez)* | `11/2/5/1` • `20/2/5/1` • `29/2/5/1` |

### Doğrulama Sonuçları
- `node --import ./tests/ts-loader.mjs --test --test-name-pattern="9H_2D " tests/station3d.test.ts`: **3/3 geçti** (TDD kırmızı fazda 3/3 başarısız doğrulandı).
- **108 Temel Geometri Kontrolü (36 gövde × 3 LOD)**: **108/108 geçti (0 ihlal)**; tüm motosikletler `halfWidth = 0.62 m` (`<= 1.24 m`) ve `halfLength = 1.25 m` (`<= 2.50 m`) sınırlarında, ön/arka tüm tekerlekler `y0 = 0.060 m`.
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **286/286 geçti** (`9H_1`, `9H_2A`, `9H_2B`, `9H_2C`, `9H_2D` dâhil).
- `npm run test:3d`, `node tests/beta-start.mjs`, `node tests/layout.mjs`: **Geçti**.
- Geçici dizinde üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`532ms`, `dist/` korundu).
- Yoğun sahne tampon bütçesi: 36 özel gövde + 12 ek konvoy motosikleti aynı karede LOD 2'de **`[1407 box, 109 soft, 458 tube, 18 ball]`** << `live [3200, 320, 900, 420]`.
- Görsel doğrulama (Playwright Edge): Orijinal + 6 yeni motosiklet yan (sürücülü/park), ön 3/4, arka 3/4, uzak LOD 0 ve gece açılarında **5 draw call** ile incelendi; canlı `biker_convoy` sahnesi `1366×768` masaüstü ve `360×800` mobil tarayıcı emülasyonunda 0 sayfa hatasıyla doğrulandı.

### Açık Riskler ve Ölçülmemiş Noktalar
- Fiziksel mobil cihazda FPS ve dokunmatik ölçüm yapılmadı (`360×800` yalnızca tarayıcı emülasyonunda kontrol edildi).
- Normal yakıt trafiğinde motosikletler mevcut tasarım gereği `biker_convoy` etkinliği sırasında istasyona girer; etkinlik dışında otoyol trafiği ve `evCharger` (`electric_bike`) üzerinden görünürler (ekonomi ve araç geliş oranları değiştirilmedi).
- Genel aksesuar/donanım, kirlilik ve plaka sistemleri sonraki paketlere (`9H.3`+) bırakıldı.

## 9H.2D Bağımsız Modelleme Denetimi Düzeltmesi

### Giderilen Sorunlar ve Eklenen Bağlantılar
- **3B Segment Euler Hizalaması (`src/game/three/motorcycleBodies.js`):** `kit.js` varsayılan `"XYZ"` Euler sırası (`Rx(rx) * Ry(ry) * (0,0,1)`) için `drawSegment()` dönüş açıları `ry = asin(ux)`, `rx = atan2(-uy, uz)` olarak düzeltildi; böylece tüm çapraz şasi, ayaklık, gidon dikmesi, egzoz başlığı ve sürücü kol/bacak bağlantıları sıfır sapmayla hedeflerine oturdu.
- **Zemine Tam Oturan Ortak Ayaklık (`drawBikeKickstand`, `motorcycleBodies.js` + `vehicles.js`):** Orijinal motosiklet ve 6 yeni modelin tamamı `kickstandAnchor` üzerinden aynı yardımcı fonksiyonu kullanır; yatay zemin temas plakası (`y = 0.012, h = 0.024 -> dünya y0 = 0.060000 m`) ve şasiden plakaya inen eğimli destek çubuğu ile park halinde 7/7 modelde **zemin mesafesi `0.000000 m`** (`<= 0.002 m`), sürüşte gizli.
- **Yarış Motosikleti (`sport_bike`) Arka Salıncak ve Kuyruk/Stop:** Lastiğe çarpmayan çift taraflı metalik arka salıncak (`x = ±0.15 m`, iç yüzey `0.128 m > 0.120 m` arka lastik yarı genişliği), çapraz bağlantı, arka aks pimi (`z = -0.72`), üçlü köprü gidon boğazı, egzoz başlığı ve yukarı eğimli kuyruğa (`rx = +0.24`) tam oturan arka stop lambası eklendi.
- **Touring Motosiklet (`touring_bike`) Bagaj Taşıyıcı ve Çift Egzoz:** Tüm LOD seviyelerinde (LOD 0/1/2) çizilen metalik arka bagaj tablası, şasiye inen çift diyagonal destek, sol/sağ yan çanta yatay bağlantı çubukları, gidon boğazı, çift taraflı arka salıncak ve çift krom egzoz başlığı eklendi (`top-case` `0.1900 m -> 0.0000 m`, yan çantalar `0.0400 m -> 0.0000 m`).
- **Diğer 4 Model Bağlantı Zinciri:** `scooter` (gidon boğazı + egzoz manifoldu), `chopper` (şasi alt borusu/gidon kovanı, üst üçlü köprü, direksiyonla dönen çift krom ape-hanger dikmesi, arka salıncak, V-twin egzoz başlıkları), `dirt_bike` (alt şasi sele bağlantısı, üçlü köprü gidon yükselticisi, arka salıncak, egzoz başlığı), `electric_bike` (gidon boğazı, maşa bağlantılı LED far yuvası, lastikten bağımsız çift taraflı arka salıncak; egzoz ve yakıt kapağı sıfır korundu).
- **Gerçek 3B OBB Regresyon Testi (`tests/station3d.test.ts`):** `THREE.Scene`, `kit(scene, false)` ve `InstancedMesh` matrislerinden 3B SAT OBB bağlantı grafiği çıkaran ve 7 motosikleti park (`LOD 0/1/2`) + sürüş (`steer = 0, ±0.28`, `LOD 1/2`) durumlarında doğrulayan `9H_2D Motosiklet ayaklık zemin teması ve gerçek 3B OBB parça bağlantı zinciri regresyonu (7 model)` testi eklendi.

### Önce / Sonra Ölçüm Özeti (Gerçek Three.js Vertex & 3B SAT OBB)
| Model | Ayaklık Zemin Farkı (Önce -> Sonra) | Park LOD 2 Bağlantı (Önce -> Sonra) | Güncel LOD 0 / 1 / 2 Parça (`box/soft/tube/ball`) |
|---|---|---|---|
| Orijinal Motosiklet | `+0.055520 m` -> **`0.000000 m`** | `2 bileşen (0.0755 m)` -> **`1 bileşen (0 m)`** | — |
| `scooter` | `+0.055520 m` -> **`0.000000 m`** | `3 bileşen (gidon 0.0325, egzoz 0.0100)` -> **`1 bileşen (0 m)`** | `10/3/5/1` • `19/3/6/1` • `28/3/6/1` |
| `sport_bike` | `+0.055520 m` -> **`0.000000 m`** | `6 bileşen (arka teker 0.0525, egzoz 0.0674, gidon 0.0214, stop 0.0185)` -> **`1 bileşen (0 m)`** | `17/2/5/1` • `28/2/6/1` • `37/2/6/1` |
| `touring_bike` | `+0.055520 m` -> **`0.000000 m`** | `8 bileşen (üst çanta 0.1900, yan çantalar 0.0400, egzoz 0.0800, gidon 0.0297)` -> **`1 bileşen (0 m)`** | `21/3/5/1` • `32/3/7/1` • `43/3/7/1` |
| `chopper` | `+0.055520 m` -> **`0.000000 m`** | `4 bileşen (ape gidon 0.2525, ön maşa 0.0300, egzoz 0.0175)` -> **`1 bileşen (0 m)`** | `16/1/8/1` • `28/1/10/1` • `37/1/10/1` |
| `dirt_bike` | `+0.055520 m` -> **`0.000000 m`** | `4 bileşen (sele/çamurluk 0.0300, gidon 0.0232, ayaklık 0.0671)` -> **`1 bileşen (0 m)`** | `17/0/7/1` • `26/0/8/1` • `37/0/8/1` |
| `electric_bike` | `+0.055520 m` -> **`0.000000 m`** | `3 bileşen (LED far 0.0782, gidon 0.0725)` -> **`1 bileşen (0 m)`** | `16/2/5/1` • `24/2/5/1` • `33/2/5/1` |

### Doğrulama Sonuçları
- `9H_2D ` testleri: **4/4 geçti** (TDD kırmızı fazda yeni OBB & ayaklık testi tüm 7 modeldeki eksikleri yakalayarak başarısız doğrulandı).
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **287/287 geçti** (`108` temel geometri + OBB bağlantı zinciri + tüm `9H.1`–`9H.2D` testleri).
- Güncel yoğun sahne `kit` bütçesi (36 gövde + 12 ek konvoy motosikleti, LOD 2): **`[1524 box, 109 soft, 458 tube, 18 ball]`** << `live [3200, 320, 900, 420]` (sınırlar değiştirilmedi).
- Geçici dizinde üretim derlemesi (`npm run build -- --outDir <TEMP>`): **Geçti** (`556ms`, `dist/` korundu).
- `npm run test:3d`: **Geçti**.
- Görsel doğrulama (Playwright Edge): 7 motosiklet sürücülü yan, sürücüsüz park (sol yan ayaklıklar), ayaklık/salıncak/bagaj yakın çekim, arka 3/4, ön 3/4, uzak LOD 0 ve sola/sağa (`±0.30 rad`) çevrilmiş gidon açılarında incelendi; tüm ayaklıkların zemine tam oturduğu, bagaj taşıyıcılarının ve arka salıncakların kesintisiz bağlandığı doğrulandı.
- **Bilinen eksikler / ölçülmemiş noktalar:** Fiziksel mobil cihaz testi yapılmadı; `9H.3` paketine geçilmedi.

## 9H.2D Son Hassas Geometri Düzeltmesi (`<= 0.001 m`, 84 Kombinasyon)
- **Uzak Kamera (LOD 0) Sürücü Teması (`src/game/three/motorcycleBodies.js`):** `drawBikeRider()` LOD 0 gövde bloğu ek parça eklenmeden `seatAnchor` içine (`lowY = seatY - 0.03`) uzatıldı; mevcut sürücü eğim açısı (`lean`) korunurken `scooter` (`0.018844 m → 0 m`) ve `chopper` (`0.010472 m → 0 m`) LOD 0 sürücü boşlukları giderildi.
- **Küçük Parça Bağlantıları (`src/game/three/motorcycleBodies.js`):** Ek geometri eklenmeden yalnız konum/uzunluk ayarıyla `sport_bike` egzoz başlığı `(0.22, 0.48, -0.44)` (`0.006982 m → 0 m`), `dirt_bike` arka stop lambası `(0, 0.89, -1.01)` (`0.004463 m → 0 m`) ve `dirt_bike` egzoz başlığı `(0.18, 0.73, -0.34)` (`0.002144 m → 0 m`) tam temaslı hizalandı.
- **Sıkılaştırılmış 1 mm / 84 Kombinasyon OBB Regresyon Testi (`tests/station3d.test.ts`):** `connectedComponentCount()` toleransı `0.008 m → 0.001 m` indirildi ve 7 motosikletin tamamı `LOD 0/1/2` × `{park, düz sürüş, sağ dönüş +0.28, sol dönüş -0.28}` = **84/84 kombinasyon** üzerinden doğrulandı (önce mevcut `5146ddd` kodunda 20 başarısız kombinasyonla tüm 5 boşluğun yakalandığı doğrulandı).
- **Doğrulama:** `9H_2D ` (**4/4**), `npx tsc --noEmit` (**0 hata**), `npm test` (**287/287**), `npm run test:3d` (**Geçti**), geçici üretim derlemesi (**Geçti**, `532ms`, `dist/` korundu); `kit.js` tampon tüketimi değişmedi (`+0` parça).


## Tamamlanan Paketler: 9H.3 → 9H.11 (Seri Tamamlandı — Beta v1.7)

### Eklenen ve Güncellenen Modüller
- **9H.3 — Donanım ve kir (`vehicleTrim.js`, `vehicleTrim.d.ts`, `vehicles.js`, `visitLook.js`, `animate.js`):** 20 aksesuar (`6` tavan yükü + `14` ek detay), tek tavan yükü + en fazla 2 ek detay kuralı, `cabrio`/açık kabin tavan yükü koruması, kir (`dirt`) ile aşınma (`wear`: `clean`/`faded`/`scratched`) ayrımı ve oto yıkamada yalnız kirin sıfırlanıp aşınmanın korunması.
- **9H.4 — Plaka ve kartlar (`plates.js`, `plates.d.ts`, `customerCard.ts`, `customerHitTest.js`, `stationCard.ts`):** `01–81 XX 000` kurgusal Türk plakaları, aktif `Set<string>` ile çakışmasız tahsis, park transferinde plaka korunumu, çıkış/sıfırlamada serbest bırakma, yakın LOD çizimi (`0` ek GPU doku) ve müşteri/pompa kartlarında düz metin gösterimi.
- **9H.5 — 16 müşteri tipi (`travellerTraits.js`, `travellerTraits.d.ts`, `customers.js`, `customers.d.ts`):** Mevcut 8 profil korunarak 16 yolcu tipi (öğrenci, işçi, çiftçi, fotoğrafçı, kampçı, dağcı, taraftar, müzisyen, teknisyen, kargo çalışanı, satış temsilcisi, emekli çift, kurumsal şoför, bisikletçi, gezgin, sporcu), kask-şapka ayrımı, tek koltuk ve çocuk sürücü koruması.
- **9H.6 — Araç, grup ve tesis tercihi (`visitChoice.js`, `visitChoice.d.ts`, `operations.ts`):** Yalnız açık ve erişilebilir tesisler üzerinde 60/40 tercih ağırlığı (aile/çiftçi → market, öğrenci/iş insanı → kafe), kapalı/engelli yolda satışsız güvenli çıkış, `<= %10` yürüyüş↔duraklama süre dengelemesi.
- **9H.7A & 9H.7B — 15 bireysel hareket & grup dönüşü (`visitGestures.js`, `visitGestures.d.ts`, `operations.ts`, `animate.js`):** 15 jest, `reduceMotion` / LOD 0 / hareketli araç kapı koruması, `readyToLeave(returned, expected)` simülasyon bazlı grup dönüş kapısı ve takılma önleyici güvenli tahliye.
- **9H.8 & 9H.9 — 24 kalıcı müdavim & 10 nadir keşif (`regulars.js`, `rareLooks.js`, `types.ts`, `config.ts`, `saveSystem.ts`, `bay.ts`, `uiManager.ts`, `style.css`):** İsteğe bağlı POT6 `regulars3d` (maks. 24 kayıt, klasik kayda yazılmaz) ve `rareLooks3d` (10 nadir görünüm, `%2` tek atış, ambient hariç), Araç Koleksiyonu altında 3D Nadir Keşifler & Müdavimler alt listesi.
- **9H.10 & 9H.11 — Mevsim/saat dağılımı & regresyon (`trafficMix.js`, `visitLook.js`, `bay.ts`, `tests/visit-mix.mjs`):** Yaz/kış/sabah/gece `1.5×` ve yağmur açık gövde `0.5×` ağırlık normalizasyonu (yalnız ziyaret girişinde) + `compareRuns(control, candidate)` CLI regresyon denetleyici.

### Final Doğrulama (9H.3–9H.11 + 9I.5)
- `npx tsc --noEmit`: Geçti (**0 hata**).
- `npm test`: **327 / 327** geçti.
- `node tests/visit-mix.mjs`: Geçti (`PASS visit-mix`).
- Geçici dizine `npx vite build --outDir $env:TEMP\pot-9h-9i5-final`: Geçti (`214 ms`, `dist` korundu).
- 9'lu Playwright 3D QA matrisi (`station3d`, `beta-start`, `layout`, `architecture`, `workshop-back`, `workshop-brand-gallery`, `atmosphere`, `service-center`, `station-roundtrip`): **9 / 9 geçti (`failed=0`)**.
- Fiziksel Android/iOS cihaz FPS ve dokunmatik ölçümü yapılmamıştır (masaüstü Edge Playwright emülasyonu kullanılmıştır).
