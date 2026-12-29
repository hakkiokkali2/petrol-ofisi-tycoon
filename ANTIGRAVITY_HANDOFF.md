# ANTIGRAVITY HANDOFF — 3D Station Architecture (Packages 1–4)

Bu belge, Petrol Ofisi Tycoon projesinin 3D izometrik (`?view=3d`) güncellemesinin (Paket 1–4) teknik mimarisini ve Codex'in sonraki geliştirmelerde (ör. tesis kataloğu 3D önizleme/thumbnail üretimi) anında devralabilmesi için tüm sözleşmeleri özetler.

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

1. `network.js` düzenleme değiştiğinde BFS ızgarasını üretir, 90° köşelere `smoothCorners` pahı uygular (kapı noktası `gate(d, entry)` korunarak), `centripetal` eğri oluşturur ve otoyol giriş/çıkışını `±22 m` kadraj dışına uzatır.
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

## 6. Korunması Gereken Kritik Kurallar ve Testler

1. **`roof(` yasağı (`station3d.test.ts`):** `world.js` ve `plots.js` içinde `roof(` adlı hiçbir fonksiyon olmamalıdır (`3D station has no fixed canopy`).
2. **Z-fighting Y-katman disiplini:**
   - Ana zemin (`grounds.js`): **`0.04`**
   - Asfalt / otopark / pist / beton önlükler: **`0.065`**
   - Yol şeritleri / park çizgileri / giriş-çıkış okları: **`0.085`**
   - Araç ve insan gölgeleri (`vehicles.js`, `animate.js`, `people.js`): **`0.095`**
3. **`kit.js` buffer bütçesi:** `fixed`: `[1800, 160, 400, 320]`, `live`: `[3200, 320, 900, 420]`. Yeni canlı animasyon/karakter parçası eklenirken `station3d.test.ts` içindeki yoğun saat stres testi korunmalıdır.
4. **Oto Yıkama boşta-animasyon-yok kuralı:** `shops.carWash.updateWash(dt, active, progress, reduced)` yalnızca `active === true` iken fırça/köprü/köpük çalıştırır.
5. **Test komutları:** `npx tsc --noEmit` ve `npm test` (şu an **116 / 116** test geçiyor).
