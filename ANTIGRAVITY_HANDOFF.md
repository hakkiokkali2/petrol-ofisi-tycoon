# ANTIGRAVITY HANDOFF — 3D Station Architecture (Packages 1–8)

Bu belge, Petrol Ofisi Tycoon projesinin 3D izometrik (`?view=3d`) güncellemesinin (Paket 1–8) teknik mimarisini ve sonraki geliştirmelerde anında devralınabilmesi için tüm sözleşmeleri özetler.

---

## 1. Yeni ve Güncellenen 3D Modüller

### Ortak Altyapı & Trafik Motoru
- `src/game/three/models/shared.js` (+ `.d.ts`): Paylaşımlı `AssetPool` (geometri/materyal cache + `InstancedMesh` yardımcısı), doğal Türkiye istasyonu renk paleti (`PALETTE`), ortak mimari parça kurucusu (`createPartBuilder`), standart bina sözleşmesi (`createBuilding`), `createSignBoard`, `disposeObject` ve merkezi gece aydınlatma/marka yöneticisi (`createLightingHub`).
- `src/game/three/motion.js` (+ `.d.ts`): Gerçek yay uzunluğu (`getPointAt` arc-length) ve ileri/geri kinematik hız profili (ivmelenme, frenleme, viraj eğriliği, yol bölgesi) + araç sınıfı sürüş profilleri (`compact`, `bike`, `utility`, `bus`, `heavy`, `walk`) + açı yumuşatma (`dampAngle`).
- `src/game/three/network.js`, `routes.js`, `traffic.ts`, `bay.ts`, `services.ts`, `delivery.ts`, `animate.js`, `station.ts`: Dünya mesafeli (m/s) araç hızı, köşe pahlı (`smoothCorners`) `centripetal` eğriler, tek yönlü ek tesis geçişleri, kadraj dışı otoyol uzantıları, tanker/kamyon dahil fiziksel takip mesafesi (`speedFactor`) ve 0.05 sn alt-adımlı simülasyon.

### Modüler 3D Binalar ve Tesisler (`src/game/three/models/`)
| Modül | Fabrika Fonksiyonu | Seviye | Alt Yükseltme / Opsiyonlar | Parsel (`layout.ts`) |
|---|---|---|---|---|
| `src/game/three/market.js` | `createMarket(x, z, opts)` | 1–8 | `setLighting` aliası korunur | `14 × 10 m` |
| `models/office.js` | `createOffice(x, z, opts)` | 1–5 | `officeMeta(lv)` | `10 × 10 m` |
| `models/pump.js` | `createPump(x, z, opts)` | 1–4 | `setUpgrades({ dualSideFueling, turboNozzle, fuelQuality, smartAutomation, prestigeCanopy })`, `variant: "heavy"` (TIR) | `6 × 10 m` (`8 × 12 m` TIR) |
| `models/carWash.js` | `createCarWash(x, z, opts)` | 1–8 | `setUpgrades({ carwash_wax, carwash_underbody, carwash_interior })`, `updateWash(dt, active, progress, reduced)` | `6 × 12 m` |
| `models/tireService.js` | `createTireService(x, z, opts)` | 1–8 | `setUpgrades({ tire_nitrogen, tire_oilChange, tire_balancing })` | `6 × 12 m` |
| `models/evCharger.js` | `createEvCharger(x, z, opts)` | 1–8 | `setUpgrades({ ev_ultraDc, ev_canopyLounge, ev_smartGrid })` | `6 × 12 m` |
| `models/cafe.js` | `createCafe(x, z, opts)` | 1–8 | `setUpgrades({ cafe_espresso, cafe_bakery, cafe_patioHeater })` (canlıda `-PI/2`, `standalone` iken `0`) | `10 × 8 m` (dünya) |
| `models/diner.js` | `createDiner(x, z, opts)` | 1–5 | — | `10 × 12 m` |
| `models/motel.js` | `createMotel(x, z, opts)` | 1–5 | Seçici gece oda ışıkları (`lit: true/false`) | `14 × 12 m` |
| `models/priceBoard.js` | `createPriceBoard(x, z, opts)` | 1 | `updatePrices(state)`, `setStationName(name, theme, tone)` | `2 × 4 m` |
| `models/depot.js` | `createDepot(x, z, opts)` | 1 | `setUpgrades({ tankCapacity, autoTanker, megaReserve })`, `fuel`, `supply` kamyonları | `26 × 18 m` |
| `models/sites.js` | `createFuelSilo`, `createDriverRest`, `createDetailGarage`, `createGreenPark`, `createHelipad`, `createParkingLot`, `createAirWater` | 5 / 5 / 5 / 5 / 3 / 5 / 3 | — | `10 × 10 m` (`18 × 10 m` otopark) |
| `models/decorations.js` | `createDecorationSlot(slotId, x, z, opts)` | 1 (12 çeşit) | `setDecoration(decorId \| null)`, `DECORATION_LABELS` | `2 × 2 m` |

---

## 2. Standalone 3D Önizleme (Tesis Kataloğu Thumbnail) Kullanımı

Her bina fabrikası oyun dünyasına (`world.js`, `state`) ihtiyaç duymadan bağımsız sahnede render edilebilir:

```js
import * as T from "three";
import { createCafe } from "./src/game/three/models/cafe.js";

const scene = new T.Scene();
// Standalone: pozisyon (0, 0, 0), rotasyon 0 (+Z ön cephe), izole materyaller
const preview = createCafe(0, 0, {
  standalone: true,
  level: 1,
  quality: "high",
  brandHex: "#c83c35",
  tone: "warm",
});
scene.add(preview.group);
preview.updateNightLight(0, { quality: "high" }); // Gündüz (tüm emissive = 0)

// Render aldıktan sonra bellek sızıntısı olmaması için temizle:
preview.dispose();
```

- `highwayCafe`: `standalone: true` iken rotasyon `0` (+Z ön cephe) olarak gelir; canlı istasyonda `standalone: false` iken `-Math.PI / 2` (batıya dönük) olur.
- `createDecorationSlot("preview", 0, 0, { standalone: true, decorationId: "park_bench" })` ile herhangi bir dekorasyonun da standalone önizlemesi alınabilir.

---

## 3. Standart Bina Kontratı, Bellek Yönetimi ve `createLightingHub()`

Tüm `createBuilding()` kontrolcüleri şu standart arayüzü sağlar:
- `group`: `THREE.Group` (yerel merkez `(0, 0, 0)`, zemin `GROUND_Y = 0.04`, ön cephe `+Z`)
- `footprint: { w, d }`, `entry: [x, z]`, `servicePoints: [x, z][]`, `maxLevel`, `standalone`
- `getLevel()`, `getQuality()`, `getMeta()`
- `setLevel(lv)`, `refresh(lv)`, `setQuality("low" | "medium" | "high")`
  * Her seviye/kalite/alt-yükseltme yenilemesinde önceki aktif seviyenin benzersiz `BufferGeometry` ve `CanvasTexture` nesneleri `disposeObject()` ile otomatik temizlenir (`AssetPool` paylaşımlı kaynakları korunur).
- `updateNightLight(dusk, { quality, tone })`: `dusk <= 0.02` iken tüm `emissiveIntensity = 0` (gündüz kapalı), gece kontrollü `emissive`. Hiçbir binada gerçek zamanlı `PointLight` yoktur.
- `setBrand(theme, tone)`: Marka rengi yüzeylerini ve tabelaları günceller.
- `dispose()`: Bina-özel tüm materyal, doku ve geometrileri serbest bırakır.

`world.js` içindeki `lightingHub = createLightingHub()` tüm binaları (ofis, totem, depo, 5 shop, 2 hospitality, 7 dış tesis, 6 pompa + TIR peronu, 14 dekorasyon slotu) tek merkezden `lightingHub.updateNightLight(dusk, quality)` ve `lightingHub.setBrand(theme, tone)` ile günceller.

---

## 4. Trafik & Rota Motoru (`motion.js`, `network.js`, `traffic.ts`)

1. `network.js` araçlar için yön duyarlı A* ve son eğri üzerinde gövde kontrolü kullanır. Kapılar `gate(d, entry)` ile sabittir. Yaya rotaları ayrı kalır.
2. `motion.js` (`compileRoute` + `compileSpeedProfile`) her eğriyi `WeakMap` üzerinde bir kez arc-length (`getPointAt`) olarak örnekler; ileri ivmelenme + geri frenleme + viraj eğriliği + yol bölgesi geçişiyle her araç sınıfı için fiziksel `v(s)` ve gerçek `totalTime` hesaplar.
3. `station.ts` simülasyonu max `0.05 s` alt-adımlarla çalıştırır ve her `Bay`/`ServiceVisit` için gerçek `routeDuration(...)` ile `op.traffic.speedFactor(...)` uygular.
4. `traffic.ts` kapı rezervasyonlarına ek olarak aktif pompa/servis araçları ve **tanker/tedarik kamyonları** arasında fiziksel takip mesafesi + asimetrik fren/kalkış sönümlemesi uygular.
5. `animate.js` `net` referansı değiştiğinde (layout uygulandığında) `paths` ve `poses` önbelleklerini temizler.

---

## 5. Taşınabilir Dekorasyon Sistemi & POT6 Uyumluluğu

- Tüm 14 dekorasyon slotu (`forecourt_sw_1` .. `plaza_east`) `plots.js` içinde `createDecorationSlot()` ile kendi `THREE.Group` köküne sahiptir ve `world.js` `attach()` haritasına (`move.roots[slotId]`) bağlıdır.
- Düzenleme modunda (`editor.js` + `editLayer.js`):
  - Satın alınmış her dekorasyon (banklar dahil) 3D raycast ile seçilebilir, `DECORATION_LABELS` ile Türkçe adıyla listelenir, kareli zemine sürüklenip taşınabilir, `↻ 90°` döndürülebilir, yeşil/kırmızı `tintGroup()` önizlemesi gösterir, `undo`/`cancel`/`templates` ile uyumludur.
  - `validatePlan` ve `checkDraft` yolların, pompa girişlerinin ve komşu parsellerin kapatılmasını engeller.
- **POT6 uyumluluğu:** Özel dekorasyon konumları mevcut `state.layout3d.current.moves[slotId] = [x, z, r]` alanında saklanır. Eski kayıtlarda `moves[slotId]` yoksa `resolve()` otomatik olarak varsayılan `slots[slotId]` konumunu kullanır.

---

## 6. Paket 5A–6B Yenilikleri (Birleşik Hareket, Anında Taşıma, Yaşayan İstasyon & Görsel Cila)

### Paket 5A — Birleşik Araç Hız Motoru & Trafik Senkronizasyonu
- `motion.js` / `motion.d.ts`: Ortak `VehicleJourney` durumu (`id`, `model`, `phase`, `route`, `mode`, `elapsed`, `duration`, `distance`, `actualSpeed`, `profileSpeed`, `trafficFactor`, `layoutRevision`), rota metaverisi (`routeMeta`), gerçek yay uzunluğu ve kuadratik `ds/dt === speed` örneklemesi.
- `bay.ts`, `services.ts`, `operations.ts`, `delivery.ts`: Tüm pompalar, servisler, yardımcı tesisler (`airWater`, `fuelSilo`, `driverRest`, `detailGarage`, `motel`, `diner`), 6 aşamalı otopark (`transfer` -> `parked` -> `walkOut` -> `shopping` -> `walkBack` -> `exit`) ve sıkıştırmasız tanker/tedarik kamyonları gerçek `routeDuration()` kullanır; tek settlement (`txId`) garantisi vardır.
- `traffic.ts`: Kapı/çatışma bölgesi rezervasyonları, FIFO kuyruk adaleti, karşılıklı koridor yumuşak geçişi ve sönümlü `trafficFactor`.

### Paket 5B — Trafik Beklemeden Anında Taşıma & Premium Düzenleme Animasyonları
- `pending3d` / `"Trafik boşalıyor"` kilidi tamamen kaldırıldı (`station.ts`, `editor.js`, `types.ts`, `saveSystem.ts`; eski POT6 kayıtlarındaki `pending3d` sessizce yok sayılır).
- `layoutTransition.ts`: Atomik layout transaction; aktif araçları eski dünya konumundan yeni rotaya projekte/splice eder (`syncJourneyRoute`), sabit servis/dolum/kamyon araçlarını `grounds.js` `move.visualPoses` & `move.transformPoint()` ile senkronize tutar.
- `editLayer.js`: Parsel merkezi etrafında yükselme/hover/temas gölgesi, en kısa yol 90° dönüş (`270° -> 0°`), exponential damping, settle bounce ve yerleşim halkası (tümü `y >= 0.10`, `reduceMotion` uyumlu).

### Paket 6A — Çalışan Görev Sistemi & Gerçek Müşteri Yolculukları
- `staff.ts`: `StaffTaskEngine` — tüm 9 rol için `workerId` faz farkı, ETA erken pompa hazırlığı, çapraz ada yardımı, araç genişliğine göre `connection(index, model)` hortum hesabı ve arıza > döküntü > lastik servisi önceliklendirmesi.
- `people.js`: Uzak kamera ve `battery` modunda temel yürüyüş adımı korunur (`reduceMotion` ayrıdır); yakın/uzak uyarlanabilir 5/3 parçalı hortum LOD ve `move.visualPoses` senkronu.
- `network.js` / `operations.ts`: Yerleşim değişiminde önbelleğe alınan engelsiz `net.pedestrianPath` (kare başına 0 BFS); gerçek otopark alışveriş ve `airWater` cihaz/lastik müşteri yolculukları.

### Paket 6B — Zemin Koridorları, Sıcak Gece Işık Havuzları & Araç/Dünya Cilası
- `pavement.js`: Gerçek `network` rotalarından üretilen birleştirilmiş asfalt koridorları (`0.066`), beton önlükler (`0.068`), sıcak yaya alanları (`0.070`), oto yıkama drenaj/ıslak izi (`0.078`) ve yol/yaya/servis çizgileri (`0.085`). Kullanıcı boyaması (`layout3d.current.paint`) kesin önceliklidir; yerleşim değişiminde eski `BufferGeometry` nesneleri eksiksiz `dispose()` edilir.
- `nightEffects.js`: Sıfır yeni `PointLight`/`SpotLight` ile iki sınırlı `InstancedMesh` katmanı (`y = 0.090`, `depthWrite: false`, additive radial/far dokusu): statik tesis ışık havuzları (maks 48) ve dinamik araç far konileri (maks 64). Gündüz (`dusk <= 0.02`) görünmez ve 0 parça harcar.
- `vehicles.js` & `animate.js`: Araç gölgesi dünya `y = 0.095` katmanında sabitlenir (lastik servisi liftinde yükselmez); `poses` önbelleğinden sıfır ek tahsisle fren lambası, ID faz farklı amber dönüş sinyali, sınırlandırılmış pitch/roll süspansiyonu, teknisyenle senkron lastik lifti ve sessiz pompa dolum/tamamlanma göstergesi sürülür.
- `world.js` & `models/carWash.js`: Çevre ağaç tepeleri tek `InstancedMesh` üzerinden hafif rüzgârla salınır (`updateWind`, `landscape()` tekrar çalıştırılmaz); oto yıkama su spreyi yalnızca aktif hizmette çalışır; `view.js` `diagnostics()` efekt sayaçlarını raporlar.

---

## 7. Korunması Gereken Kritik Kurallar ve Testler

1. **`roof(` yasağı (`station3d.test.ts`):** `world.js` ve `plots.js` içinde `roof(` adlı hiçbir fonksiyon olmamalıdır (`3D station has no fixed canopy`).
2. **Z-fighting Y-katman disiplini:**
   - Ana zemin (`grounds.js`): **`0.04`**
   - Asfalt koridorları / beton önlükler / yaya alanları (`pavement.js`): **`0.065–0.072`**
   - Yıkama drenaj / ıslak zemin izi: **`0.076–0.082`**
   - Yol şeritleri / park çizgileri / yaya geçitleri / oklar: **`0.085`**
   - Sıcak gece ışık havuzları ve araç far konileri (`nightEffects.js`): **`0.090`** (`depthWrite: false`)
   - Araç ve insan gölgeleri (`vehicles.js`, `animate.js`, `people.js`): **`0.095`**
   - Düzenleme modu overlay katmanları (`editLayer.js`): **`0.105–0.230`**
3. **`kit.js` buffer bütçesi:** `fixed`: `[1800, 160, 400, 320]`, `live`: `[3200, 320, 900, 420]`. Yeni canlı animasyon/karakter parçası eklenirken `station3d.test.ts` içindeki maksimum stres testi korunmalıdır.
4. **Oto Yıkama boşta-animasyon-yok kuralı:** `shops.carWash.updateWash(dt, active, progress, reduced)` yalnızca `active === true` iken fırça/köprü/köpük/sprey çalıştırır.
5. **Test komutları:** `npx tsc --noEmit` ve `npm test` (tüm testler yeşil olmalıdır).

## Paket 7 — Saha ve araç açıklığı
- clearance.js katı engelleri ve yönlü araç kutularını kontrol eder. Model veya servis noktası değişirse engelleri, yaklaşma payını ve station3d testlerini birlikte güncelle. Güvensiz kısa yol üretme. Eski sıkışık yerleşimlerde kapalı rotayı yeniden düzenlemek gerekebilir.
- network.js normal ve geçiş rotalarını denetler. Dekor değişikliği de trafik anahtarına dahildir. POT6 şeması değişmedi.
- pavement.js tek parça asfalt alanları ve açık beton önlükler üretir. Kullanıcı boyası korunur. grounds.js dört sabit kapıda y=0.085 zemin boyası kullanır. Boş tesisler için tabela ve görünmez seçim hedefi oluşturma.

## Paket 8 — Tek Tip İstasyon Zemini, Çevre Duvarı ve Satılık Araziler
- `landParcels.js`: Sahip olunan istasyon dış sınırında alçak beton bordür + antrasit çevre duvarı (`perimeterMesh`, açıldıkça genişler ve eski geometri `dispose()` edilir); kilitli Arka Arazi (`x ∈ [-56, -14], z ∈ [-52, -34]`) ve Doğu Kanadı (`x ∈ [38, 56], z ∈ [-42, +42]`) için direkli tel örgü çit, doğal çimen/çalı/kaya/toprak (`y = 0.054`) ve tıklanabilir 3D **"SATILIK ARSA"** emlakçı tabelası (`REAR_LAND_COST` / `EAST_WING_UNLOCK_COST`, canlı Ofis/nakit durum rozeti, gündüz `emissive = 0`, gece yumuşak okunabilir).
- Batı çıkış koridoru (`x ∈ [-14, -6], z ∈ [-52, -34]`) Arka Arazi kilitliyken bile çitsiz ve asfaltlı kalır (`gate(-1, false) = [-8, -50]`).
- `grounds.js` ve `pavement.js`: Sahip olunan saha tek tip istasyon asfaltı olur; kilitli araziler doğal çevre çimeni olarak görünür ve kullanıcı boyaması (`layout3d.current.paint`) önceliği korunur.

## Paket 9A — Araç Gerçekçiliği, Dinamik Animasyonlar & Senkron Oto Yıkama Kiri
- `vehicleDynamics.js`: Tüm araç aileleri (binek, SUV, elektrikli, ticari, minibüs/otobüs, TIR/kamyon/tanker, motosiklet) için merkezi fiziksel görsel parametreler (`getVehicleClassSpec`), sıfır `Math.random()` deterministik FNV-1a kirlilik (`computeInitialDirt`), 5 kademeli monoton oto yıkama temizlenme eğrisi (`computeWashCleanFactor`), sıfır tahsisli tamsayı renk harmanlama (`blendHex`) ve birleşik adım motoru (`stepVehicleDynamics`).
- **Tekerlek & Direksiyon:** `rotationDelta = signedTravelDistance / wheelRadius`; anında taşıma, spawn, teleport, pause (`dt = 0`) ve `layoutRevision` değişiminde sıçramaya karşı korumalı. Ön aks Ackermann + ileri rota eğriliğiyle yumuşak döner, düz yolda merkeze döner; çok akslı TIR yalnızca ön aksta direksiyon yapar; depo yakıt/tedarik kamyonları (`models/depot.js`) aynı `stepVehicleDynamics` ile 3 dönen aks, ön direksiyon, gövde süspansiyonu, fren ve sinyal çalıştırır.
- **Süspansiyon & Akıllı Işıklar:** Kalkış/fren pitch, viraj roll ve minimal heave yalnızca görsel gövdeye uygulanır; tekerlekler `y + wheelRadius` zemininde, gölge `y = 0.095` katmanında sabit kalır. Fren lambaları yavaşlama ve trafik beklemesinde yanar, park halinde söner. Sinyaller ~1.45 Hz hızında, araç ID faz farkıyla manevradan önce yanar ve düz yolda kapanır. Gece farları trafik beklemesinde açık, uzun park ve dolum duruşunda kapalı kalır (sıfır yeni `PointLight`/`SpotLight`).
- **Yakıt Kapağı, Kapı & Oto Yıkama Kiri:** Pompa dolumunda (EV hariç, yakın kamera) pompa yönündeki yakıt kapağı ~0.32 sn içinde açılıp kapanır; EV araçlarda yalnızca yeşil şarj portu göstergesi çalışır. Otoparkta `walkOut`/`walkBack` yaya temasına senkron menteşeli kapı (`<= 33°`) açılıp kapanır. Oto yıkama araçları kirli gelir, hizmet yüzdesiyle monoton temizlenir (`dirt` asla artmaz) ve yıkama çıkışında temiz/hafif parlak kalır; `shops.carWash.updateWash(dt, active, progress, reduced)` boşta-animasyon-yok sözleşmesi korunur.
- **3 Kademeli Kamera LOD & Bütçe:** `lod = 2` (yakın `< 28`), `lod = 1` (orta `< 40`), `lod = 0` (uzak / `battery`). `kit.js` limitleri değişmez (`fixed [1800, 160, 400, 320]`, `live [3200, 320, 900, 420]`), `POT6` kayıt sürümü değişmez, görsel durum kalıcı kayda yazılmaz.
- **Paket 9A.1 Teknik Düzeltmeleri:**
  - Pompadan otoparka geçen araçlar `ParkedVehicle.vehicleToken = b.txId` ile taşınır; `animate.js` aktif pompa pozunu (`baseDirt`, `dirt`, `roll`, `phaseSeed`) doğrudan `park:<id>` anahtarına devredip eski anahtarı siler (sıfır `[object Object]` çakışması, sıfır sahipsiz `Map` anahtarı).
  - Depo yakıt tankeri ve tedarik kamyonu (`models/depot.js`) ortak `DEPOT_WHEEL_RADIUS = 0.5` sabitiyle hem tekerlek geometrisini hem `stepVehicleDynamics(..., { wheelRadius: 0.5 })` dönüş hesabını birebir eşler (kamyon başına ayrı kalıcı scratch nesneleriyle sıfır paylaşım/tahsis).
  - Otopark kapı animasyonu açılışta tarafı (`doorSideLocked`) kilitler (kapanana kadar asla taraf değiştirmez) ve yalnızca açılışta veya yerleşim/komşu değişikliğinde `computeSafeDoorAngle()` ile `net.boxes` + komşu araç açıklığına göre güvenli açıyı seçer (yetersiz alanda açıyı kısar veya kapı animasyonunu güvenli biçimde atlar).
  - `vehicleDynamics.js` (`RESOLVED_SPECS`), `vehicles.js` (`MODEL_AXLES`, `PAIR_SIDES`, `BIKE_WHEEL_SIDES`) ve `depot.js` içinde sıcak döngü geçici nesne/dizi tahsisleri kaldırıldı.

## Paket 9B.1 — Yaşayan Müşteriler, Kişilikler, Aile Grupları & Gerçekçi Yaya Animasyonları
- `customers.js`: Sıfır `Math.random()` deterministik FNV-1a tabanlı 8 müşteri kişiliği (`hurried`, `family`, `trucker`, `tourist`, `business`, `regular`, `ev_driver`, `biker`), 14 temel görsel arketip + mevsim/hava uyumlu kıyafet çeşitliliği, gerçek çocuk oranları (`headScale = 1.14`, `legScale = 0.84`), araç kapasitesine bağlı aile/grup üretimi (`motorcycle` / tek koltuklularda kesinlikle `1`), liderin önbellekli `pedestrianPath` rotasını tek-sıra engel kontrolüyle takip eden `sampleGroupMemberPose` (kare başına 0 BFS), tek-el tek-eşya hakemliği (`resolveCarriedItems`), seyrek bekleme mikro davranışları (`evaluateMicroBehavior`), taşınabilir `park_bench` tarayıcısı (`findPlacedBenches`) ve yaya araç yol verme kontrolü (`checkVehicleYield`).
- `people.js`: Mevcut personel `person()` modeli ve üniformaları korunarak sıfır `k.soft()` kullanan 3-kademeli LOD `customerPerson()` eklendi (`box`/`tube`/`ball` ile `soft` kanalı +0 maliyet, ayak teması ve dünya `y = 0.095` gölge disiplini korunur).
- Gerçek `settle()` Aksesuar Bağlantısı: `operations.ts` (`shopPurchaseSuccess`, `shopSpentAmount`) ve `services.ts` (`purchaseSuccess`, `settledAmount`) gerçek satış sonucunu dışa açar; stok boşsa veya satış `0` döndüyse market poşeti veya kahve bardağı asla gösterilmez; 4 kişilik ailede dahi tek `settle()` ve tek otopark ücreti alınır.
- `animate.js` & `view.js` / `view.d.ts`: Öncelik sıralı `MAX_VISIBLE_CUSTOMERS = 16` müşteri bütçesi, taşınabilir bank senkronu (`move.transformPoint` + taşınma/kaldırmada ayağa kalkma), bitmiş müşteri bellek budaması (`customerAnim`) ve Paket 9B.2 Müşteri İnceleme Kartı / 3D hit-test için sıfır tahsisli `view.getCustomers()` (`CustomerRuntimeRecord[]`) + `view.setSelectedCustomerId(id)` arayüzü eklendi.

## Paket 9B.2 — Müşteri İnceleme Kartı, AABB Occlusion 3D Hit-Test & Tıklama Öncelikleri
- `customerHitTest.js`: Sıfır ek mesh ve tam-sahne `Raycaster` maliyeti olmadan `view.getCustomers()` kayıtlarının dar orantılı kapsül AABB'lerine ışın kesişimi uygular (`hitTestCustomers`), ardından aktif bina/ofis/depo/ek tesis AABB'leriyle (`isOccludedByBuilding`) duvar arkasındaki müşterilerin seçilmesini engeller. Daima havuz nesnesinin taze ilkel kopyasını (`copyCustomerSnapshot`) döndürür; UI hiçbir zaman havuz referansı saklamaz.
- `customerCard.ts` & `station.css` / `editor.css`: Tek seferde kurulan, yalnızca alan farkında `textContent` güncelleyen (kare başına 0 DOM tahsisi) kompakt Türkçe Müşteri İnceleme Kartı. Yalnızca doğrulanmış gerçek verileri (deterministik ad-soyad, profil, araç modeli/rengi, grup büyüklüğü, canlı faaliyet, gerçek yakıt litresi/tutarı ve gerçek `settle()` harcaması — ailede "Ortak Harcama" etiketiyle) gösterir; sahte memnuniyet veya tahmini gelir üretmez.
- **Tıklama Öncelik Zinciri (`view.js`):** 1) Döküntü temizleme (`op.spill`), 2) Arızalı pompa onarımı ve aktif dolum pompa tap (`b.phase === "fill"`), 3) Duvar-arkası korumalı görünür müşteri seçimi (`hitTestCustomers` — personeli ve görünmez müşterileri yok sayar), 4) Mevcut tabela/pompa/bina/dekorasyon/Paket 8 `landParcels.hitTest`.
- **Güvenli Kapanış & Seçim Temizliği:** `×`, `ESC`, dışarı tıklama, 3D düzenleme modu (`state.editing3d`), pinch-zoom/drag koruması, havuz yeniden kullanımında `id + token` uyumsuzluğu veya müşterinin istasyondan ayrılması durumunda kart temizce kapanır ve mutlaka `view.setSelectedCustomerId(null)` çağrılır.

## Paket 9B.3 (A + B + C) — Merkezi Sahiplik, Satın Alırken Konum Seçme, Simetrik Harita & Yaya Yol Verme
- **9B.3-A — Merkezi Sahiplik (`ownership.ts`):** `isStructureOwned(state, id, opts)`, `isStructureActive(state, id, opts)` ve `ownershipSignature(state, opts)` tüm 3D yerleşim, `validatePlan`, `checkDraft`, `obstacles`, `network`, `pavement`, `nightEffects`, `customerHitTest`, `editor`, `editLayer` ve `view` sistemlerinin tek sahiplik kaynağıdır. `OwnershipOptions` (`candidateId`, `extraOwnedIds`, `excludeIds`) canlı `state` mutasyonu yapmadan aday yapı doğrulaması sağlar. Satın alınmamış yapılar sıfır parsel, sıfır çarpışma engeli, sıfır servis yaklaşımı ve sıfır duvar gölgesi üretir. `market` starter kabuğu (`facilities.market === 0`) sahnede fiziksel olarak aktiftir (`isStructureActive === true`, `isStructureOwned === false`). `saveSystem.ts` hidratasyon sırası tüm sahiplik alanları yüklendikten sonra `normalizeLayout(layout, state)` çalıştırır (`POT6` sürümü korundu).
- **9B.3-B — Satın Alırken Konum Seçme (`buyPlacement.ts`, `placement.js`, `editor.js`, `editLayer.js`, `view.js`):** Sahnede henüz fiziksel olarak aktif olmayan (`!isStructureActive`) bağımsız/taşınabilir yapı ilk kez alınırken katalog kapanır, açık Müşteri İnceleme Kartı kapatılıp `view.setSelectedCustomerId(null)` çağrılır ve gerçek seviye 1 3D hayalet önizleme (`y = 0.105–0.230`) açılır. Varsayılan slot doluysa `findInitialPlacement` açık arazi içinde 0..3 rotasyonlarıyla en yakın geçerli boş hücreyi önerir. Onay anında `commitBuyPlacementTransaction` para, sahiplik, ön koşul ve yerleşimi yeniden doğrular; tek yetkili `economy.ts` satın alma fonksiyonunu ve `applyLayoutTransaction` + `view.commitLayout` ile 0-frame sıçrama korumalı atomik işlemi uygular (`in-flight` kilit ile çift tıklama korumalı). 2D görünümde satın alınıp 3D varsayılan slotu dolu olan yapılar (`findPendingFreePlacements`) için 0 maliyetli güvenli konum seçimi sunulur.
- **9B.3-C — Simetrik İstasyon Haritası, Kamera & Yaya Yol Verme:**
  - Merkezi harita sabitleri (`layout.ts`): `ROAD_HALF_WIDTH = 6`, `WORLD_OUTER_X = 56`, `WORLD_HALF_LENGTH = 52`, `BUILD_HALF_LENGTH = 48`, `GATE_OFFSET = 50`, `EAST_WING_MIN_X = 38`, `REAR_LAND_MAX_Z = -34`. Hem Batı (`X = [-56, -6]`) hem Doğu (`X = [6, 56]`) artık `Z = [-52, +52]` (50 × 104 m = 5.200 m²), yapı sınırı `±48` (`buyPlacement.ts` dahil) ve kapılar `±50` (`[-8, +50]` / `[-8, -50]` ve `[+8, -50]` / `[+8, +50]`) olarak tam simetriktir.
  - Doğu Kanadı duvar/çit geometrisi (`landParcels.js`): `LAND_ZONES.eastWing` `minX = 39.2, maxX = 56, minZ = -52, maxZ = 52`; kilitli doğu duvarı `x = 39.25` (bordür `39.03..39.47`) ve çit `x = 39.65` ile varsayılan Kafe/Otopark (`x <= 39.0`) ile sıfır çakışma sağlarken yapı kilidi `EAST_WING_MIN_X = 38` korundu (`fixed` buffer limiti rahatça korunur).
  - `camera.ts`: `Tüm Alan` (`overview = true`) ana yol merkezinde (`X = 0`) tüm `±56 × ±52` dış sınırlarını mobil ve masaüstünde eşit ölçekle kadrajlar.
  - `animate.js` & `customers.js`: Yaya araç yol verme sırasında gerçek dünya `(cs.x, cs.z)` ve çizim koordinatları tam sabitlenir (kayma yok), aile üyeleri liderle uyumlu bekler, araç geçince ışınlanmadan yumuşakça devam eder ve `MAX_PEDESTRIAN_YIELD_SEC = 2.8` + `PEDESTRIAN_YIELD_COOLDOWN_SEC = 1.2` ile deadlock engellenir (`MAX_VISIBLE_CUSTOMERS = 16`, kare başına `0 BFS` korundu).

## Paket 9B.4 — Otopark erişimi ve güvenli satın alma

- `parkingWarning` otoparkla aynı tarafta erişilebilir normal pompa olup olmadığını kontrol eder. Düzenleme, şablon ve ilk inşaat için kullanıcı onayı gerekir. Yol kapatma hataları hâlâ kesin engeldir.
- `commitBuyPlacementTransaction` bekleyen 2D konumlarını güncel sahiplikten hesaplar. Ücretli ve ücretsiz yerleştirmeler aynı son ağ doğrulamasını kullanır. `applyLayoutTransaction` kontrolleri tamamladıktan sonra satın alma fonksiyonunu çalıştırır. Ağ bağlanamazsa ekonomik alanlar ve eski düzen geri yüklenir. Yeni bir satın alma yan etkisi eklenirse geri alınan alanları da güncelleyin.
- `view.js` bekleyen yapı kümesini harita imzası değiştiğinde, düzen uygulanırken ve yeniden yüklenirken günceller. Ağdaki `pendingPlacement` kümesi görünmeyen ek tesislerin talep almasını engeller.

## 9C — Anadolu Yolunda Bir Mola

- countryside.js sahne grubu world.js içindeki batch işleminden sonra eklenir. view.js mevcut mevsimi, gece oranını, yağışı, simülasyon zamanını ve kaliteyi iletir. dispose yalnızca gruba ait kaynakları temizler.
- ambientTraffic.js her yönde bir dekoratif araç seçer. Şeritler ±1.26, müşteri trafiği ±4. Uçlar ±156. Ekonomi veya kayıt erişimi yoktur.
- 73c46d6 ile sabit tohumlu dünya başlangıç karşılaştırmasında görünür geometri üçgen sayısı 31840’tan yüksek kalitede 39194’e, pil modunda 34012’ye çıktı. Kamera kırpması öncesi değerlerdir. Sabit kit [251,1,20,0], yakın canlı [1202,106,388,41], uzak [522,106,252,41].
- 214 test ve dört tarayıcı boyutu geçti. Fiziksel cihaz FPS ölçümü ve görsel onay yapılmadı.

## Paket 9D — İstasyonda bir vardiya
StaffPresence görsel geçişleri takip eder. Gerçek görev her zaman öncelikli, acil işte dönüş anlık olabilir. Müşterilerin kullandığı banklar çalışanlara ayrılmaz. Çalışanlar aynı seçim ve kart altyapısını paylaşır. Ekonomi ve kayıt değişmedi.
216 test, tsc, build ve 3D geçti. 390/844/768/1280 genişlikte 119/122/117/117 çizim çağrısı. Kart ve vardiya akışı elle doğrulanmadı. 9C ile birebir ekonomi karşılaştırması yapılmadı.

## Paket 9E — Yaşayan Lojistik ve Gerçekçi Teslimatlar (9E.1–9E.6)
- **9E.1 — Tanker Operasyonu (`delivery.ts`, `models/depot.js`, `routes.js`, `view.js`, `world.js`):** Mevcut `DeliveryFleet.unloadDuration` ekonomisini değiştirmeden 5 görsel boşaltma aşamasına (`prep` %0–15, `connect` %15–30, `transfer` %30–85, `disconnect` %85–95, `ready` %95–100) bölündü. Tankere tek-mesh çelik kuşaklar, menholler, arka servis bölmesi, merdiven, yan vana dolabı, hortum muhafazası, çamurluk ve reflektif güvenlik şeritleri eklendi (`DEPOT_WHEEL_RADIUS = 0.5` ve sıfır-alloc `stepVehicleDynamics` korundu). Depo güney apron kenarındaki yeraltı dolum menholüne (`depotManifoldLocal: [-2.25, 0.36, 6.66]`) bağlanan, `depot.group` altında tek `InstancedMesh` (10 / pil modunda 6 segment, boşta 0 draw call) kauçuk catenary hortum eklendi; hareket halindeyken kesinlikle gizli kalır ve tedarik şeridiyle kesişmez. `moveTruck` içindeki `move.visualPoses` sonrası `y = 0` sıfırlama, `view.js` `simDt` duraklatma ve `webglcontextlost` `e.preventDefault()`, `world.js` `lightingHub` gece tonu ve `depot.dispose()` düzeltildi.
- **9E.2 — Tedarik Kamyonu & Yük Boşaltma (`delivery.ts`, `models/depot.js`, `view.js`):** Açık-arka kargo kasası, doğru menteşe pivotlarından dışa açılan 2 parçalı arka kapı (hareket halinde kesin kapalı), arka yükleme basamağı ve sipariş içeriğine (`marketStock`/`cafeStock`/`dinerStock`) bağlı 4–6 temsili kraft/ürün kolisi (`InstancedMesh`, kapılar kapalıyken 0 draw call) eklendi. 5 görsel aşama (`stop` %0–15, `open_doors` %15–25, `unload_crates` %25–80, `final_crate` %80–90, `close_doors` %90–100) ile kasa içi yük azalırken depo rıhtımında düzenli boşaltma kolileri görünür.
- **9E.3 — 9D Depo Çalışanı Entegrasyonu (`staff.ts`, `people.js`):** `warehouseClerk`, `fleet.getLogisticsSnapshot().supply` ve `DEPOT_LOGISTICS_ANCHORS` (`supplyRearLocal ↔ dockStagingLocal`, `transform(moves, "depot", 17 + lx, -26 + lz)`) üzerinden kamyon arkasıyla yükleme platformu arasında güvenli rotada iki eliyle koli taşır (kamyon gövdesine girmez, boş elde hayalet kutu taşımaz, `kit.js` live `box` havuzunu kullanır — 0 ek draw call). 9D `StaffMember.id` tekilliği, vardiya/mola ve bank kuralları korunur; çalışan yokken sahte personel üretilmez ve teslimat sorunsuz tamamlanır.
- **9E.4 — Yaşayan Depo & 4 Kademeli Stok Görselleri (`models/depot.js`, `view.js`):** Doğu yükleme rıhtımına rulo yükleme kapısı, tamponlar, platform ve çelik raf iskeleti eklendi (yakıt deposu ile ürün deposu tamamen ayrı). `computeDepotStockTier(state)` gerçek `state.supplies` değerinden 4 doluluk kademesi (`0`: %0–20, `1`: %21–45, `2`: %46–75, `3`: %76–100) hesaplar; `depot.group` altındaki tek `InstancedMesh` yalnızca kademe veya dükkan sahipliği değiştiğinde güncellenir (her kare bina yenilemez), depo taşındığında/90–270° döndürüldüğünde/`move.visualPoses` ile sıfır kaymayla takip eder.
- **9E.5 — Salt-Okunur Teslimat İnceleme Kartı & OBB Hit-Test (`deliveryCard.ts`, `customerHitTest.js`, `view.js`, `station.ts`, `station.css`):** Görünür yakıt tankeri (`delivery_tanker`) ve tedarik kamyonu (`delivery_supply`) için yerel eksenli `2.4 × 3.3 × 7.2 m` OBB ray-box testi + bina AABB occlusion (depo açık güney apronu hariç, katı kuzey tank/rıhtım binası dahil) eklendi. Salt-okunur kart yalnızca gerçek `DeliveryFleet` verisini (`getLogisticsSnapshot()` — durum, yakıt/yük özeti, litre/koli, canlı `%` çubuk, gerçek `remainingSec`) diff-only DOM ile gösterir. 9B müşteri + 9D çalışan + 9E teslimat üçlü kart seçim kilidi, düzenleme/`buyPlacement` kilidi, araç ayrılış/`txId` değişiminde otomatik kapanış ve `ESC`/`×`/dış dokunuş desteği eklendi.
- **9E.6 — Performans & Doğrulama:** Sıfır yeni `PointLight`/`SpotLight`, sıfır `roof(`, POT6 ve 2D korundu. `kit.js` 4-kanal kullanımı maksimum stres testinde sınırların çok altında (`fixed [1800, 160, 400, 320]`, `live [3200, 320, 900, 420]`). 9D taban (`390/844/768/1280`: `118/118/116/116` draw call) karşısında 9E boşta `+1` draw call, eşzamanlı 2 aktif teslimatta maksimum `+5` ek draw call (`<= +8` hedefi içinde). 222/222 birim testi, `tsc`, `build`, `test:3d`, `git diff --check` ve 4-viewport (`390×844`, `844×390`, `768×1024`, `1280×800`) gece+yağmur+teslimat+Tesisler menüsü (`maxDrift = 0`) doğrulamaları geçti. Fiziksel mobil cihaz FPS ölçümü yapılmadı.

## Paket 9E.7 (A + B) — Sistem Sağlamlaştırma ve Hata Düzeltmeleri
- **9E.7-A — Ekonomi, Şube Geçişi, Kayıt Güvenliği & Finans (`economy.ts`, `delivery.ts`, `saveSystem.ts`, `eventBus.ts`, `main.ts`, `station.ts`, `view.js`):**
  - Ortak, saf otomatik tedarik kararı (`selectAutoSupplyOrder`, `isSupplyFacilityUnlocked`): 2D (`shouldAutoOrderSupply`) ve 3D (`DeliveryFleet.checkProactiveAutoReorder`) aynı ekonomik kuralı kullanır. Kilitli/satın alınmamış veya halihazırda yolda/prepaid bekleyen tesisler `'all'` teklifine dahil edilmez; nakit `'all'` için yetmiyorsa kritik tesisler düşükten yükseğe sıralanarak karşılanabilen ilk tekil tesise sipariş verilir, hiçbirine yetmiyorsa `null` döner. `EventBus.hasListeners()` dinleyicisiz sevkleri engeller.
  - Şube geçişi (`expandToNextBranch`): `prepaidFuel`, `prepaidSupplies`, `recentRevenueBucket`, `currentIncomePerSec`, `stats.incomeHistory`, `competitor.{adBudgetLevel,activeCampaign}` ve `staffOps.{shiftMode,fatigue,restingSec}` sıfırlanır; 3D tarafında `view.clearTransientVisuals()` kamyonları, hortumu, kapıları, rıhtım kolilerini, stok katmanını ve 3D seçimi anında temizler, `dismissedFreeRelocations` sıfırlanır.
  - Kayıt güvenliği (`saveSystem.ts`): `clampFinite` `null`/`undefined`/boolean/boş metinleri varsayılana düşürürken geçerli `0` değerlerini (`0 TL`, `%0` stok, `0` personel, `0` enerji) katı biçimde korur; `normalizeStaffRoster` tekil ID garantiler; `extractSaveData` bozuk `NaN`/negatif prepaid yükleri engeller (`POT6` sürümü korundu).
  - Finans tutarlılığı: `getFinanceSummary` artık `cashier`/`barista` (eğitim × verimlilik), `solarRoof` ve `solarFarm` pasif gelirlerini `getPassiveIncomePerSec` ile birebir hizalar; `stepEconomy` `!state.started` iken gün/mevsim/hava ilerletmez; `main.ts` oynanmamış sıfır kayda çevrimdışı kazanç eklemez ve `start().catch` 3D→2D geri dönüşü sağlar; `isHeavyTruckBayUnlocked` God Mode satın alımıyla uyumludur.
- **9E.7-B — Personel, Arayüz, 9E Koli Senkronu, Bellek & Doğrulama (`economy.ts`, `staffPresence.ts`, `staff.ts`, `people.js`, `animate.js`, `operations.ts`, `uiManager.ts`, `editor.js`, `view.js`, `layoutTransition.ts`, `customerHitTest.js`, `deliveryCard.ts`, `world.js`, `previews.js`, `audio.ts`, `models/shared.js`, `style.css`, `editor.css`, `station.css`):**
  - Personel & Vardiya: `triggerStaffBreak(state, true)` anında rotasyonda `staffRoster` enerji (`100`) ve çalışma durumunu senkronize eder. `StaffPresence` + `people.js` bank döndürüldüğünde oturan personelin yönünü, taşındığında ayağa kalkıp yeni banka yürümesini ve `move.visualPoses` yüksekliğini takip eder; ofis içinde dinlenen personel ofis taşındığında boş arsada belirmez, ofisle birlikte taşınır. `animate.js` `nearStaff` dünya koordinatı ve motel `pendingPlacement` koruması, `operations.ts` yerleşim değişiminde `stageTime` ölçeklemesi düzeltildi.
  - 9E Depo Çalışanı Koli Senkronu (`staff.ts`, `people.js`): `warehouseClerk` küresel saat (`op.time * 0.72`) salınımından arındırılarak gerçek `fleet.getLogisticsSnapshot().supply` ve görev varış durumuna bağlandı (kamyona boş elle gidiş -> arka kapıda koli alma -> iki elle rıhtıma taşıma -> bırakma; ekonomik teslimat animasyondan bağımsızdır).
  - Arayüz & 3D Etkileşim: `uiManager.ts` içinde `game:branchExpanded` `dismissZReport(true)` + `closeModal()` ile `game:reset` akışına hizalandı; `editor:cancel` olayı modal/menü açılışında düzenleme modunu kapatır; `Escape` ile Yönetim Modalı ve Z-Raporu kapanır; God Mode marka rengi ve Lokanta (`+₺185/sn` / `Stok Yok`) düzeltildi; `renderActiveTab(false)` scroll konumunu ve 9D `4f5aeaa` önizleme önbelleğini korur (`perMinSig` 10 TL dilimli). `style.css`/`editor.css`/`station.css` dialog pointer-events, `left-dock` breakpoint, `lock-portrait` ve `.building-now` gizleme kuralları düzeltildi; `view.js` ofis/dükkan derinlik önceliği, rotasyonlu `plotHit` ve `excludeIds` gizleme koruması eklendi.
  - Performans & Bellek: `world.js` kullanılmayan 9 adet 512×96 `labels` GPU dokusu kaldırıldı ve sınır dışı kaldırılan ağaçların `geometry`/`material` kaynakları `dispose()` edildi; `previews.js` `webglcontextlost` kurtarma ve `frame = 0` temizliği eklendi; `audio.ts` iOS `'interrupted'` ve `AudioContext` `try/catch` koruması eklendi; `models/shared.js` pil (`low`) modunda bucket birleştirme eklendi.
  - Doğrulama: 232/232 birim testi (`npm test`), `tsc --noEmit`, `npm run build`, `npm run test:3d` (gerçek tarayıcı hareketli tanker dokunma + `tanker -> çalışan -> müşteri -> tanker` üçlü kart testi dahil), `node tests/layout.mjs`, `git diff --check -- src tests` ve 2D + 3D 4-viewport (`390×844`, `844×390`, `768×1024`, `1280×800`) + 30× Tesisler / 10× düzenleme modu stres doğrulamaları geçti (`textures: 28 -> 28`, 4-kanal `fixed [52,0,5,0]` / `live [22,11,17,1]`). Fiziksel mobil cihaz FPS ölçümü yapılmadı.

## Paket 9E.8 — Saha büyütme ve teslimat güvenliği
- Klasik sahnede aynı istasyon büyütülürken araçlar silinmeden önce yalnızca kalan prepaidFuel ve prepaidSupplies bakiyeleri stoğa geçer. Yeni şube ve sıfırlama bu yoldan geçmez. Kısmi dolumda tüketilmiş yakıt yerine konmaz.
- Onay ve kayıt yükleme pencereleri gerçek dialog kimliklerini kullanır. TIR kısayolu da sahne etkileşim kontrolünden geçer.
- 3D yerleşim çakışmalarında gizlenen yapılar asfalt, zemin işaretleri, ışık havuzları ve sabit detay çiziminden de çıkarılır. Depo dispose işlemi güncel modelde zaten vardı.
- Tarayıcı regresyon testi: node tests/classic-expansion.mjs (eşzamanlı iki sipariş ve kısmi dolum). 3D görünürlük testi: npm test.

## Paket 9F — İstasyonu izle ve yönet
- 3D Kamera & analiz: olaylara göre hedef seçen ortografik tur, tesis ve yol açıları, serbest kamera, araç seçimi, kişi takibi, duraklatılabilir PNG fotoğraf ve görsel ışık önizlemesi. 3D plakalar görsel araç kimliğinden üretilir. İç mekân yok.
- Son 60 oyun saniyesinin araç, görünür yaya ve bekleyen pompa trafiği örnekleri geçicidir. Yerleşim ağı değiştiğinde sıfırlanır. Kayıp müşteri tahmini yapılmaz.
- Otomasyon tercihleri tarayıcıda pot.station.9f anahtarında. Standart dışı tercihlerde 3D filo siparişleri yönetir. Otomatik siparişler rezervi korur, elle sipariş aynı kalır. Yoğunluk kuralı ve ücretsiz mola isteğe bağlıdır. POT6 değişmedi.
- Ek test: node tests/director.mjs. Otomatik sipariş rezervi ve öncelik testi npm test kapsamında.

## Paket 9G — Yaşayan dünya ve atmosfer
- Kamera merkezi ve dönüşü ayrı yumuşatılır. Ortografik görüş alanı 1280 m zemin, 600 m göz mesafesi ve 1250 m uzak düzlem ile sınırlıdır. Kamera ve düzenleme SVG düğmeleri aynı 44 px araç grubunda.
- Pompacı yürüyüşünde adım boyu, bacak açısı, taban ve kol hareketleri eşlendi. Hizmet ücretleri ve sipariş süreleri değişmedi.
- 3D sahne sesleri mevcut Web Audio ortam kanalına bağlıdır. Kamera panelindeki üç seviye tarayıcıda saklanır. Hava ve araç detayları mevcut çizim katmanlarını kullanır. POT6, bağımlılıklar ve kit limitleri değişmedi.
- node tests/atmosphere.mjs dört boyutta ikonların tıklanabilirliğini ve en düşük açıdaki zemin izdüşümünü denetler. Fiziksel cihaz ve hoparlör testi yapılmadı.

## Paket 9I.1 — Mimari karşılaştırma

- 3D kalem → Görünüm. İlk pompa, market ve fiyat totemi birlikte Klasik veya Ege olur. Stil geçişi kamerayı oynatmaz. Odak listesi etkin yapıları kullanır. Işık yalnız önizlemedir. Uygula başarılı POT6 yazımından sonra durumu değiştirir. Vazgeç ve Escape değişiklik varsa onay ister.
- src/core/architecture.ts seçimleri doğrular. Şube geçişinde yerel istisnalar silinir. Simge ve üç tasarım kaydı veri düzeyinde hazır. Oyuncu arayüzleri sonraki aşamalarda. Yerleşim, marka ve ekonomi ayrıdır.
- models/shared.js stil değiştiğinde yalnız o yapının seviye grubunu yeniler. Market 8, standart pompa 4 seviye. Fiyat tuvalleri grubun dışında kalır. Katalog market ve pompa için kayıtlı stili kullanır.
- Testler ve devam noktası docs/superpowers/plans/9i-devam.md içinde.

## Paket 9I.2 — İstasyon Tasarım Atölyesi ve Ana Yapılar

- **Mimari Katalog ve POT6 (`src/core/architecture.ts`, `economy.ts`):** Dört mimari aile (`classic`, `aegean`, `urban`, `anatolia`), 10 ana yapı hedefi (`pump0`–`pump5`, `freight`, `market`, `office`, `board`), kategori bazlı parça uyumluluğu (`CATEGORY_PARTS`, `compatiblePartsFor`, Ofis Sv.2+ `cladding` kuralı) ve çözünürlük önceliği (`partOverrides` → `overrides` → genel `style` → `classic`). Bozuk alanlar diğer geçerli seçimleri silmeden izole edilir; şube geçişi genel mimariyi ve ön ayarları koruyup yerel `overrides` + `partOverrides` verilerini temizler.
- **Tasarım Atölyesi (`workshop.js`, `workshop.css`, `director.js`, `editor.js`, `view.js`, `previews.js`):** Kalem simgesinden Yerleşim ↔ Görünüm geçişi (kaydedilmemiş yerleşimde 3 seçenekli pencere: *Uygula ve geç*, *Değişikliklerden vazgeç*, *Düzenlemeye dön*). Masaüstünde sağ yan panel, mobilde/tablette daraltılabilir alt panel (`44dvh`), yatay telefonda sağ yan panel; canvas-göreli asimetrik ortografik kadrajlama (`getInsets(canvasRect)`) ve boyut/yönelim değişiminde anlık yeniden kadrajlama. Stil kartları paylaşımlı tek `previews.js` WebGL renderer + önbellek kullanır; 20 adımlı Geri al/İleri al, Önce/Sonra karşılaştırması (kamera sabit), doğrudan 3D yapı tıklama seçimi (`pickBuilding`) ve tam 9B/9D/9E/Paket 8 tıklama izolasyonu sağlanır.
- **Ana Yapı 3D Modelleri (`models/pump.js`, `market.js`, `models/office.js`, `models/priceBoard.js`, `models/shared.js`):** Normal pompalar (4 teknoloji seviyesi, toplu/tekil) + TIR pompası (`cap`, `cladding`), Market 8 seviye (`facade`, `entrance`, `awning`, `windows`, `plinth`), Yönetim Ofisi 5 seviye (`windows`, `entrance`, `facade`, Sv.2–5 `cladding`, `cornice`) ve Fiyat Totemi (`body`, `legs`, `plinth`, `crown`, `logoFrame`). Sıfır yeni `PointLight`/`SpotLight`, sıfır `roof(`, pil modunda sadeleştirme ve mevcut 6 bucket birleştirmesiyle yapı başına `+0` ek draw call.

## Paket 9I.2.1 — Tasarım Atölyesi Düzeltme, Güvenilirlik ve Optimizasyon

- **Mobil Geri Hareketi & Geçmiş Güvenliği (`workshopNavigation.js`, `workshop.js`, `tests/workshop-back.mjs`):** History API + `popstate` + `beforeunload` koruyucusu eklendi. Benzersiz token ve programatik geri sayacı (`ignoringPopCount`, `pendingPushAfterPop`) 20× hızlı aç/kapa sırasında geçmiş şişmesini ve döngüleri engeller; mevcut `history.state` ve `?view=3d`/`?view=classic` parametrelerini korur. Kaydedilmemiş çıkışlarda tüm kanallarda (kapatma, Vazgeç, Escape, mobil/tarayıcı geri tuşu, Yerleşim'e geçiş) 3 seçenekli onay penceresi (`Uygula ve çık`, `Değişikliklerden vazgeç`, `Düzenlemeye dön`) gösterilir; onay açıkken arka plan kontrolleri ve 3D seçim kilitlenir, ikinci geri hareketinde yalnız onay kapanır.
- **Ana Stil vs Özel Parça & Kapsam Güvenliği (`architecture.ts`, `workshop.js`):** `describeStructureSelection()` 5 durumlu (`station`, `custom-style`, `custom-parts`, `custom-both`, `mixed`) rozet ve seviye uyumlu özel parça sayısı üretir; **"Ana stili istasyondan al"** özel parçaları korur, **"Bu yapıyı tamamen sıfırla"** tüm yerel tercihleri temizler. `applyStyleToTargets()` ve kapsamlı `resetAllArchitecture(data, targets)` yalnızca tek `activeTargets()` listesine uygulanır; gizli/satın alınmamış yapıların özel tercihleri korunur.
- **Sıfır Tahsisli Mimari Çözümleyici Optimizasyonu (`architecture.ts`, `view.js`):** `packBuildingArchKey()` ve sabit 40 baytlık `Int32Array(10)` tabanlı `createArchitectureSync()` ile sabit 300 karede çözümleyici çağrısı `3.000 → 0` (ilk eşitleme hariç), tekil parça değişiminde `10 → 1` çağrıya indirildi; yerinde mutasyon, seviye atlama, kalite değişimi, yeni yapı görünürlüğü ve `webglcontextrestored` anlarında anında yenilenir.
- **Modülerlik & Küçük Ekran Cilası (`workshopHistory.js`, `workshop.css`):** 20 adımlı FIFO geri/ileri alma saf `workshopHistory.js` modülüne ayrıldı; `360×800` küçük telefonlarda yatay taşma önlendi.

## Paket 9I.3 — Tesislerin Mimari Dönüşümü (14 Yeni Tesis + Onay Odak Kilidi)

- **Onay Penceresi Odak & Etkileşim Kilidi (9I.3-A, `workshop.js`, `workshop.css`, `director.js`):** `.ws-confirm` `aria-modal="true"` olarak işaretlendi; açıldığında tüm arka plan atölye bölgeleri `inert` + `aria-hidden="true"` ile kilitlenir, başlangıç odağı güvenli seçeneğe (`Düzenlemeye dön` / `Vazgeç`) taşınır, `Tab`/`Shift+Tab` ve `focusin` odağı diyalog içinde tutar, arka plan `click`/`change`/`applyDraft`/`drag`/`zoom` işlemleri engellenir ve kapanışta önceki odak geri yüklenir.
- **Kimlik-Anahtarlı Mimari Senkron & 24 Hedef (`architecture.ts`, `view.js`, `previews.js`, `director.js`, `workshop.js`):** `architectureTargetIds` 10 ana yapı + 14 yeni tesise (toplam 24 hedef) genişletildi; `createArchitectureSync()` `TARGET_INDEX` üzerinden kimlik-anahtarlı çalışır (`archTargets[6..9]` sıra bağımlılığı kaldırıldı), tüm kategoriler `<= 5` parça ile 27-bit pozitif SMI `packBuildingArchKey` sınırında kalır. `previews.js` `isArchitectureTarget()` ile tüm 14 yeni tesisin katalog 3D önizlemelerini canlı mimariyle eşleştirir; `director.js` `getTargetMeta(id)` ve parsel boyutlarıyla dinamik kadraj + 3D tıklama seçimi (`pickBuilding`) yapar; `workshop.js` 6 kategorili yapı listesi sunar.
- **14 Yeni Tesis 3D Mimarisi (`cafe.js`, `diner.js`, `motel.js`, `carWash.js`, `tireService.js`, `evCharger.js`, `depot.js`, `sites.js`):**
  - **Yeme ve konaklama:** `highwayCafe` (8 sv, `facade`/`awning`/`signFrame`, canlı `-PI/2`), `diner` (5 sv, `facade`/`entrance`/`awning`/`signFrame`), `motel` (5 sv, `facade`/`canopy`/`windows`/`balcony` `minLevel: 3`, seçici gece oda ışıkları korunur).
  - **Araç hizmetleri ve Depo:** `carWash` (8 sv, `portal`/`cladding`, canlı yıkama gantrisi/fırça/köpük/sprey ve ıslak zemin korunur), `tireService` (8 sv, `portal`/`fascia`), `evCharger` (8 sv, `frame`/`cap`, kablolar korunur), `depot` (`doorFrame`/`loadingBand`, `DEPOT_LOGISTICS_ANCHORS`, `DEPOT_WHEEL_RADIUS=0.5`, tanker hortumu, 4 kademeli stok `InstancedMesh` ve tedarik kapı/koli animasyonları korunur).
  - **Yardımcı tesisler (`sites.js`):** `fuelSilo` (5 sv, `band`), `driverRest` (5 sv, `facade`/`canopy`), `detailGarage` (5 sv, `doorFrame`/`fascia`), `greenPark` (5 sv, `fixtures`), `helipad` (3 sv, `perimeter`, `state.hospitality.helipad`, pist/H işaretleri korunur), `parkingLot` (5 sv, `signage`, park çizgileri korunur), `airWater` (3 sv, `cabinet`).
- **Kırmızı Çizgiler:** Sıfır yeni `PointLight`/`SpotLight`, sıfır `roof(`, `kit.js` limitleri değişmedi, tüm kozmetikler ücretsiz ve POT6 uyumlu.

## Paket 9I.4 — Marka Kimliği, Çevre Tonları ve Tasarımlarım Galerisi

- **Taslak, Eşitlik & POT6 (`src/core/architecture.ts`, `workshopHistory.js`, `workshop.js`):** `architectureEqual()` artık `presets` değişikliklerini de kapsar (`designEqual()` yalnız 3D görünüm eşitliği için ayrıldı, böylece yuva adı değişimi 3D model yenilemesi tetiklemez). Sabit 3 tasarım yuvası (`slot: 0|1|2`, `getPresetAtSlot`, `savePresetToSlot`, `renamePresetAtSlot`, `deletePresetAtSlot`, `applyPresetToDesign`), bağımsız `curbTone`/`walkwayTone` çevre tonları (`standard`, `lightStone`, `warmSand`, `graphite`), `EMBLEM_META`, `SURFACE_TONE_META`, gerçek 12 dekorlu `STYLE_DECOR_SUGGESTIONS` ve Ayarlar ile tek kaynak `normalizeStationName()` eklendi. `workshopHistory.js` 20 adımlık FIFO + Önce/Sonra geçmişinde oturum kimliğini (`stationName`, kilitsiz `brandColor`, `nightLightTone`) birlikte izler; `applyDraft()` tüm alanları tek atomik `saveGameAtomic()` çağrısıyla yazar.
- **Kimlik Sekmesi & Geometrik Amblemler (`shared.js`, `priceBoard.js`, `market.js`, `office.js`, `world.js`, `view.js`, `director.js`, `workshop.js`, `workshop.css`):** Yatay kaydırılabilir 5 sekmeli çubuk (`Stiller`, `Yapılar`, `Kimlik`, `Çevre`, `Tasarımlarım`) eklendi. İstasyon adı canlı önizlenip tek undo adımıyla işlenir ve Ayarlar ile çift yönlü tutarlıdır. Kilitli marka renkleri (`navy`, `emerald`, `amber`) yalnızca geçici önizlenir (`Uygula` veya `Taslağa kaydet` ücretsiz uygulamaz); satın alma `selectOrBuyBrandColor` üzerinden atomiktir ve atölye `Geri al`/`Vazgeç` ile iade edilmez. 3 özgün vektör amblem (`drop`, `road`, `mountain`) + `none` (`drawEmblemGlyph`) mevcut `priceBoard.js` ve `createSignBoard` tuvallerini yerinde boyar (`+0` GPU doku). Kalıcı `warm`/`cool` ışık tercihi üstteki geçici saat önizlemesinden bağımsızdır.
- **Çevre Sekmesi & Dekor Önerileri (`pavement.js`, `landParcels.js`, `view.js`, `workshop.js`):** Bağımsız `curbTone` (plaza `y = 0.072` bordür şeridi + çevre duvarı bordür kaidesi/harpuştası) ve `walkwayTone` (`y = 0.070` plaza + `y = 0.068` apron) eklendi; elle boyanan hücreler, ana asfalt (`0x747a7e`, `y = 0.066`), yol çizgileri, `GİRİŞ`/`ÇIKIŞ` yazıları ve `trafficLayoutKey`/rota revizyonu %100 korunur (`sig` önbelleğiyle tekrarlı seçimde `0` rebuild). Aktif mimari aileye göre gerçek 12 `DECORATION_DEFS` önerisi gösterilir; mağazaya geçiş kirli taslakta 3 seçenekli odak-kilitli onay penceresi açar, otomatik satın alma veya bonus üretmez.
- **Tasarımlarım Galerisi (`previews.js`, `workshop.js`, `workshop.css`):** 3 sabit yuva kartı paylaşılan tek `previews.js` WebGL renderer ve sınırlı LRU önbelleğiyle (`presetPreviewSpec`/`renderPresetThumbnail`, stale-render token korumalı, sabit kart boyutu) gerçek 3D önizleme gösterir. Boş yuvada `Taslağı kaydet`, dolu yuvada geçici `Önizle`, tek undo adımlı `Taslağa yükle` (gizli yapı istisnalarını korur, kilitli marka rengini uyarıyla atlar), `Adını değiştir`, güvenli odaklı `Üzerine yaz` ve `Sil` (orta yuva silinince 3. yuva yerinde kalır) sunar. Şube geçişinde galeri ve genel kimlik/çevre korunur, yerel yapı istisnaları temizlenir.
- **Doğrulama:** `npx tsc --noEmit`, `npm test` (`260/260`), geçici dizine `vite build`, `test:3d`, `layout.mjs`, `workshop-back.mjs`, `architecture.mjs`, `workshop-brand-gallery.mjs`, `atmosphere.mjs`, `classic-expansion.mjs`, PNG'siz 9F director kontrolleri ve `git diff --check -- src tests` geçti. Fiziksel mobil cihaz ölçümü yapılmamıştır.




## Paket 9H (9H.1–9H.11) & Paket 9I.5 — Yaşayan Trafik ve Final Kalite (Beta v1.7)

- **Yaşayan Trafik & Müşteri Çeşitliliği (`9H.3–9H.11`):** `vehicleTrim.js` (20+ donanım, tek tavan yükü + maks. 2 detay, `cabrio` koruması, kir/aşınma ayrımı), `plates.js` (`01–81 XX 000` benzersiz plaka havuzu + yakın LOD + müşteri/pompa kartları), `travellerTraits.js` (16 yolcu tipi, kask/şapka ayrımı), `visitChoice.js` (açık/erişilebilir tesislerde 60/40 tercih + `<= %10` süre kaydırma), `visitGestures.js` (15 jest + `readyToLeave` grup dönüş kapısı), `regulars.js` (24 kalıcı müdavim, isteğe bağlı POT6 `regulars3d`), `rareLooks.js` (10 nadir 3D keşif, `%2` tek atış, `rareLooks3d` + koleksiyon alt listesi), `trafficMix.js` (mevsim/saat/yağmur giriş ağırlıkları) ve `tests/visit-mix.mjs` (`compareRuns`) tamamlandı.
- **Mimari Final Kalite (`9I.5`):** `cafe.js` ve `office.js` pil (`battery`→`low`) modunda lamel sadeleştirmesi, `world.js`/`plots.js`/`models/*.js` `roof(` ve `PointLight`/`SpotLight` otomatik koruma testi, `tests/layout.mjs` sürüm notu güncellemesi ve `src/core/config.ts` `Beta v1.7` arşivi tamamlandı.
- **Doğrulama:** `npx tsc --noEmit` (0 hata), `npm test` (`327/327`), geçici `vite build` (`214 ms`), `visit-mix.mjs` ve 9'lu Playwright 3D QA matrisi (`station3d`, `beta-start`, `layout`, `architecture`, `workshop-back`, `workshop-brand-gallery`, `atmosphere`, `service-center`, `station-roundtrip`) **9/9 geçti** (`extraDrawCalls: 0`, `extraTriPct: 4.2%`, 30×/20× sızıntı `0`). Fiziksel telefon ölçümü yapılmamıştır.
