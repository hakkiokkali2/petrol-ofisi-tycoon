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
- **9H.2A — 10 binek gövdesi** (`bodyVariants.js`, `vehicles.js`, `visitLook.js`, `customers.js`, `customerCard.ts`).
