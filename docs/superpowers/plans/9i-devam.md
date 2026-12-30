# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 tamamlandı; 9I.2 alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A**:
  - `src/core/architecture.ts` genişletildi: 4 mimari aile (`classic`, `aegean`, `urban`, `anatolia`), `STYLE_META`, 10 ana yapı hedefi (`pump0`–`pump5`, `freight`, `market`, `office`, `board`), kategori bazlı parça tanımları (`CATEGORY_PARTS`) ve seviye uyumluluk kontrolü (`compatiblePartsFor`, `isPartCompatible`, örn. Ofis `cladding` Sv.2+).
  - Öncelik zinciri uygulandı: yapıya özel uyumlu parça → yapıya özel mimari → genel istasyon stili → Klasik (`resolveBuildingArchitecture`, `partStyleFor`, `styleFor`).
  - Bozuk yapı/parça verileri tekil olarak izole edilip geçerli diğer seçimler korunuyor; 9I.1 Ege ve eski POT6 kayıtları kayıpsız taşınıyor.
  - `src/core/economy.ts`: Şube geçişinde (`expandToNextBranch`) genel mimari ve kayıtlı ön ayarlar korunurken yerel `overrides` ve `partOverrides` temizleniyor.
  - `src/game/three/models/shared.js` + `.d.ts`: `createBuilding` ve `setArchitecture` hem düz stil metnini hem parça bazlı çözülmüş mimari nesnesini (`builder.partStyle`, `builder.arch`, imza bazlı gereksiz yeniden kurulum engeli) destekliyor.
  - `tests/logic.test.ts`: 9I.2-A birim testi eklendi.

## Değiştirilen dosyalar (9I.2-A)

- `src/core/architecture.ts`
- `src/core/economy.ts`
- `src/game/three/models/shared.js`
- `src/game/three/models/shared.d.ts`
- `tests/logic.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 239/239 geçti.

## Bilinen sorunlar

- Yok (9I.2-B–F devam ediyor).

## Bir sonraki yapılacak işlem

- **9I.2-B**: Tasarım atölyesi arayüzü (`workshop.js`, `workshop.css`), masaüstü yan panel + mobil daraltılabilir alt panel, kalem üzerinden 3 seçenekli Yerleşim→Görünüm geçişi, stil kartı 3D önizlemeleri (paylaşımlı `previews.js` renderer), taslak/geçmiş (20 adım geri al/ileri al), Önce/Sonra karşılaştırması ve atölye tıklama izolasyonu.
