# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dallar: `backup/pre-paket9i21` (`652da96`), `backup/pre-paket9i3` (`b24a78d`), `backup/pre-paket9i4` (`7d97482`). Ana planlar: `docs/superpowers/plans/2026-12-29-paket-9i.md`, `docs/superpowers/plans/paket-9i-3.md` ve `docs/superpowers/plans/paket-9i-4.md`. **Paket 9I.1–9I.4 tamamlandı.** `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (Paket 9I.4)

- **9I.4-A (`9c664ba`)**: `architecture.ts` içinde `architectureEqual()` artık `presets` alanını da karşılaştırır (`designEqual()` model eşitliği ayrı kaldı); sabit 3 tasarım yuvası (`slot: 0|1|2`, `getPresetAtSlot`, `savePresetToSlot`, `renamePresetAtSlot`, `deletePresetAtSlot`, `applyPresetToDesign`), `curbTone`/`walkwayTone` çevre tonları, `EMBLEM_META`, `SURFACE_TONE_META`, `STYLE_DECOR_SUGGESTIONS`, tek kaynak `normalizeStationName()` eklendi; `workshopHistory.js` oturum kimliğini (`stationName`, kilitsiz `brandColor`, `nightLightTone`) 20 adımlık FIFO + Önce/Sonra ile birleştirdi; `workshop.js` `applyDraft()` tüm alanları tek atomik `saveGameAtomic` çağrısıyla yazar.
- **9I.4-B (`328f651`)**: Yatay kaydırılabilir sekme şeridi ve **Kimlik** sekmesi eklendi (istasyon adı canlı önizleme + tek undo işlemi, 4 marka renginde kilitli geçici deneme + `selectOrBuyBrandColor` güvenli açma / Ayarlar'a 3 seçenekli geçiş, 3 özgün geometrik amblem `Damla`/`Yol`/`Dağ` + `Amblemsiz`, kalıcı sıcak/soğuk aydınlatma tonu); `shared.js` `drawEmblemGlyph` ve `priceBoard.js`/`world.js`/`view.js`/`previews.js` in-place `CanvasTexture` yeniden boyaması (0 ek GPU doku) tamamlandı.
- **9I.4-C (`79819a7`)**: **Çevre** sekmesi eklendi (bağımsız `curbTone`/`walkwayTone` seçicileri `Standart`/`Açık taş`/`Sıcak kum`/`Grafit`, `pavement.js` yaya plazası + `y = 0.072` bordür şeridi + `landParcels.js` çevre bordür kaidesi; elle boyanan hücreler, asfalt, yol çizgileri ve rota revizyonu %100 korundu; tekrarlı seçimde 0 rebuild); `STYLE_DECOR_SUGGESTIONS` gerçek 12 `DECORATION_IDS` ile eşleştirilip mevcut dekorasyon mağazasına 3 seçenekli güvenli geçiş eklendi (`259/259` test + `layout.mjs` geçti).
- **9I.4-D (`50749c5`)**: **Tasarımlarım** 5. sekmesi eklendi (3 sabit yuva `0|1|2`, `previews.js` paylaşılan WebGL renderer + `presetPreviewSpec`/`renderPresetThumbnail` sınırlı LRU önbellek ve stale-render token koruması; `Taslağı kaydet`, geçici `Önizle`, tek undo adımlı `Taslağa yükle` [gizli yapıları korur, kilitli marka rengini uyarıyla atlar], `Adını değiştir`, güvenli odaklı `Üzerine yaz` ve `Sil` onay pencereleri); `tests/workshop-brand-gallery.mjs` 6 ekran boyutu + tam 9I.4 uçtan uca tarayıcı testi eklendi.
- **9I.4-E (`088a5d2`)**: Tüm zorunlu regresyon testleri, 6 ekran boyutu doğrulaması, 30× tasarım geçişi + 20× aç/kapa sızıntı denetimi, aynı sahne önce/sonra performans ölçümleri, `src/core/config.ts` `PATCH_NOTES` (`3D Beta · Paket 9I.4`) ve `ANTIGRAVITY_HANDOFF.md` güncellemeleri tamamlandı.
- **9I.4.1 (düzeltme paketi)**: Marka satın almada `saveGameAtomic()` başarısız olursa `cash`, `dailyTracker.expenseTotal`, `brandColor` ve `unlockedBrandColors` tam geri alınır ve hata gösterilir; istasyon adı ve yuva yeniden adlandırmada onaylanmamış geçerli metin değişiklikleri `Escape`/mobil geri/kapatma/sekme geçişinde tek undo adımıyla korunur; `tests/workshop-brand-gallery.mjs` para karşılaştırması `totalEarned` + `expenseTotal` muhasebesiyle deterministik hale getirildi. Yedek dal: `backup/pre-paket9i41` (`088a5d2`).

## Doğrulama sonuçları (9I.4-E)

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: **260 / 260** geçti (0 hata).
- Geçici klasöre `npx vite build --outDir $env:TEMP\pot-build-9i4-check`: Geçti (362 ms; mevcut `dist` korundu).
- `git diff --check -- src tests`: Geçti (0 uyarı/hata).
- `npm run test:3d`: Geçti (`390/844/768/1280`: `119/119/117/115` draw call).
- `node tests/layout.mjs`: Geçti.
- `node tests/workshop-back.mjs`: Geçti (10 gerçek tarayıcı geçmişi senaryosu + onay odak tuzağı / `inert` kilidi).
- `node tests/architecture.mjs`: Geçti (6 ekran boyutu + tam 24 hedefli istasyon + 30× döngü).
  - **10 ana yapı referans sahnesi (`1280×800`, Sv.8 Market + Sv.5 Ofis + 6 Pompa + TIR):** Klasik `87 draw call / 46.086 üçgen / 89 geo / 22 doku` → Anadolu `87 draw call (+0) / 48.166 üçgen (+%4,51) / 91 geo / 22 doku`.
  - **Tam 24 hedefli istasyon (`1280×800`, 14 tesis maksimum seviye):** Klasik `181 dc / 68.592 tri / 159 geo / 34 tex`, Ege `180 dc (-1) / 73.408 tri (+%7,02)`, Kent `184 dc (+3) / 68.244 tri (-%0,51)`, Anadolu `180 dc (-1) / 72.012 tri (+%4,99)`.
- `node tests/workshop-brand-gallery.mjs`: Geçti (6 ekran boyutu, Kimlik, Çevre, Dekor önerileri güvenli geçiş, 3 sabit tasarım yuvası, orta yuva silme, kota hatası, POT6 reload, 2D dönüş, aktif teslimat duraklatma, 30× tasarım + 20× aç/kapa: `80 → 78` draw call, `37.422 → 37.180` üçgen, `71 → 72` geo, `13 → 12` doku).
- `node tests/atmosphere.mjs`: Geçti (`390/844/768/1280`).
- `node tests/classic-expansion.mjs`: Geçti.
- 9F `director` PNG üretmeyen kontrolleri (`cinema`, `site`, `road`, `free`, `photo` duraklatma/ışık, `data`, `heat`, `rules`, `pick`/`follow`): Geçti (`istasyon.png` indirmesi ekran görüntüsü yasağı nedeniyle atlandı).

## Tamamlanan işler (Paket 9I.3)

- **9I.3-A (`e2b99df`)**: Onay penceresi (`ws-confirm`) için `aria-modal="true"`, arka plan `inert` + `aria-hidden` kilidi, `Tab`/`Shift+Tab` + `focusin` odak tuzağı, güvenli başlangıç odağı (`Düzenlemeye dön` / `Vazgeç`), kapanışta önceki odağın geri yüklenmesi, işlem seviyesi (`click`/`change`/`applyDraft`/`drag`/`zoom`) kilidi ve `tests/workshop-back.mjs` Senaryo 3B regresyon testi eklendi.
- **9I.3-B (`e983b64`)**: `architecture.ts` içinde `highwayCafe` hedefi, 3 uyumlu parça (`facade`, `awning`, `signFrame`), 6 kategori grubu (`STRUCTURE_GROUP_ORDER`) ve kimlik-anahtarlı (`TARGET_INDEX`) `createArchitectureSync()` kuruldu; `view.js` içindeki `archTargets[6..9]` sıra bağımlılığı kaldırıldı; `models/cafe.js` 8 seviye × 4 mimari aile, `previews.js` genel hedef önizleme desteği, `director.js` boyut/yükseklik tabanlı dinamik kadraj ve `workshop.js` gruplu yapı listesi tamamlandı.
- **9I.3-C (`2256cc2`)**: `diner` (5 seviye, `facade`/`entrance`/`awning`/`signFrame`) ve `motel` (5 seviye, `facade`/`canopy`/`windows`/`balcony` `minLevel: 3`) 4 mimari aileye uyarlandı; balkonsuz L1–2 motel seviyelerinde balkon kontrolü gizlendi, seçici gece oda ışıkları ve giriş açıklıkları korundu.
- **9I.3-D (`25b3cf0`)**: `carWash` (8 seviye, `portal`/`cladding`), `tireService` (8 seviye, `portal`/`fascia`), `evCharger` (8 seviye, `frame`/`cap`) ve `depot` (`doorFrame`/`loadingBand`) 4 mimari aileye uyarlandı; yıkama gantrisi/fırça/köpük/sprey, EV kabloları, `DEPOT_LOGISTICS_ANCHORS`, `DEPOT_WHEEL_RADIUS=0.5`, tanker hortumu, 4 kademeli stok görselleri ve tedarik kapı/koli animasyonları korundu.
- **9I.3-E (`d2fc9cb`)**: 7 yardımcı tesis (`fuelSilo`, `driverRest`, `detailGarage`, `greenPark`, `helipad`, `parkingLot`, `airWater`) mevcut uygun yüzeylere ölçülü 4 aile mimarisiyle uyarlandı (`helipad` seviyesi `state.hospitality.helipad` kaynağından okundu, pist/park/güvenlik işaretleri korundu); toplam 24 hedef (10 ana + 14 yeni tesis) 6 kategorili atölyeye ve dinamik kadraja bağlandı.
- **9I.3-F**: `tests/architecture.mjs` tam 24 hedefli (14 yeni tesis tam seviye) performans/sızıntı/karışık-istasyon/Motel L2 vs L5 balkon testleriyle genişletildi; `src/core/config.ts` içine `3D Beta · Paket 9I.3` sürüm notları ve `ANTIGRAVITY_HANDOFF.md` teknik özeti eklendi.

## Doğrulama sonuçları (9I.3-F)

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: **254 / 254** geçti (0 hata).
- Geçici klasöre `npx vite build --outDir $env:TEMP\pot-build-9i3-check`: Geçti (385 ms; mevcut `dist` korundu).
- `git diff --check -- src tests`: Geçti (0 uyarı/hata).
- `npm run test:3d`: Geçti (`390/844/768/1280`, `119/119/119/115` draw call).
- `node tests/layout.mjs`: Geçti.
- `node tests/atmosphere.mjs`: Geçti (`390/844/768/1280`).
- `node tests/classic-expansion.mjs`: Geçti.
- `node tests/workshop-back.mjs`: Geçti (10 gerçek tarayıcı geçmişi senaryosu + onay odak tuzağı / `inert` kilidi).
- `node tests/architecture.mjs`: Geçti (6 ekran boyutu: `360×800`, `390×844`, `844×390`, `768×1024`, `1280×800`, `1920×1080` + 30× tam 24 hedefli döngü sıfır sızıntı + karışık istasyon yeniden yükleme).
  - **10 ana yapı referans sahnesi (`1280×800`, Sv.8 Market + Sv.5 Ofis + 6 Pompa + TIR):** Klasik `87 draw call / 46.022 üçgen / 89 geo / 22 doku` → Anadolu `87 draw call / 48.102 üçgen (+%4,52) / 91 geo / 22 doku` (`+0` draw call).
  - **Tam 24 hedefli istasyon (14 yeni tesisin tamamı maksimum seviyede, `1280×800`):**
    - Klasik: `181 draw call / 68.540 üçgen / 159 geo / 34 doku`
    - Ege: `180 draw call (-1) / 73.356 üçgen (+%7,03) / 158 geo / 34 doku`
    - Kent: `184 draw call (+3) / 68.192 üçgen (-%0,51) / 162 geo / 34 doku`
    - Anadolu: `180 draw call (-1) / 71.960 üçgen (+%4,99) / 158 geo / 34 doku`
- `director` PNG üretmeyen kontroller (`cinema`, `site`, `road`, `free`, `photo` duraklatma/ışık/dönüş, `data`, `heat`, `rules`, `pick`/`follow`): Geçti (`istasyon.png` indirme adımı ekran görüntüsü yasağı nedeniyle atlandı).

## Bilinen eksikler ve ölçülmemiş noktalar

- Tüm tarayıcı doğrulamaları masaüstü Chromium/Edge Playwright emülasyonu (SwiftShader) üzerinden yapılmıştır; fiziksel Android/iOS cihazlarda donanımsal GPU FPS ve dokunmatik geri kaydırma ölçümü yapılmamıştır.
- `tests/director.mjs` içindeki `istasyon.png` indirme adımı görevdeki ekran görüntüsü yasağı gereği atlanmıştır; diğer tüm 9F kontrolleri doğrulanmıştır.
- 9I.5 (performans ve kapsamlı final kalite kontrolü) kapsam gereği başlatılmamıştır.

## Bir sonraki yapılacak işlem

- **Paket 9I.4 tamamlandı.** Oyuncu onayı ve yeni talimat bekleniyor; ardından **Paket 9I.5** başlatılabilir.


## Tamamlanan işler (Paket 9I.5 — Kalite ve Final Performans Kontrolü)

- **Pil modu sadeleştirme (`src/game/three/models/cafe.js`, `office.js`, `market.js`, `shared.js`):** `normalizeQuality("battery") === "low"` zinciri altında 4 mimari ailenin tamamında Kafe pergola/louver/rafter/slat sayıları pil modunda `3`'e indirildi (`tests/station3d.test.ts` içinde 4 aile Kafe + Ofis üçgen düşüşü otomatik doğrulandı).
- **Kırmızı çizgi & malzeme izolasyonu (`tests/station3d.test.ts`):** `world.js` ve `plots.js` içinde `roof(` yasağı, `models/*.js` içinde `0` yeni `PointLight`/`SpotLight` kuralı ve paylaşılan malzeme izolasyonu otomatik testle sabitlendi.
- **Test bakımı (`tests/layout.mjs`):** Sürüm arşivi eşleşmesi `/Beta v1\.\d+/` olarak güncellendi.
- **Sürüm arşivi (`src/core/config.ts`):** `Beta v1.7` (*Yaşayan trafik (9H) ve mimari kalite (9I.5)*) eklendi.

### Doğrulama Sonuçları (9I.5 Final)
- `npx tsc --noEmit`: **0 hata**.
- `npm test`: **327 / 327** geçti.
- Geçici üretim derlemesi (`npx vite build --outDir $env:TEMP\pot-9h-9i5-final`): **214 ms**, geçti (`dist` korundu).
- **9 / 9 Playwright 3D QA Matrisi (`total=9, failed=0`):**
  - `station3d.mjs`: `390/844/768/1280` → `113/113/113/110` draw call (`51.7K–51.9K` üçgen).
  - `architecture.mjs`: 6 ekran boyutu + 24 hedefli tam istasyon (`classic 184 dc / 82.377 tri`, `extraDrawCalls: 0`, `extraTriPct: 4.2%`).
  - `workshop-brand-gallery.mjs`: 30× tasarım + 20× aç/kapa sonrası `76 → 76` draw call, `75 → 69` geo, `15 → 12` doku (**0 sızıntı**).
  - `station-roundtrip.mjs`: `120 dc`, `live [192, 49, 107, 12]` << `[3200, 320, 900, 420]`, `fixed [171, 1, 10, 2]` << `[1800, 160, 400, 320]`.
  - `beta-start.mjs`, `layout.mjs`, `workshop-back.mjs`, `atmosphere.mjs`, `service-center.mjs`: **Tümü geçti.**
- **Ölçülmemiş nokta:** Fiziksel Android/iOS telefon üzerinde donanımsal GPU FPS ölçümü yapılmamıştır. **Paket 9I.1–9I.5 tamamlandı.**
