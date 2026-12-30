# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı; **Paket 9I.2.1** alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (9I.2.1)

- **9I.2.1-A (`c1ed5ff`)**: `workshopNavigation.js` ile History API + `popstate` + `beforeunload` koruyucusu, 3 seçenekli kaydedilmemiş çıkış penceresi, arka plan kilidi, çift `Uygula` koruması ve `tests/workshop-back.mjs`.
- **9I.2.1-B (`bc61459`)**: `describeStructureSelection()` ile 5 durumlu yapı seçimi, **"Ana stili istasyondan al"** vs **"Bu yapıyı tamamen sıfırla"** ayrımı, özel parça sayacı ve `aria-pressed` / toplu karışık parça tutarlılığı.
- **9I.2.1-C (`60ae7ed`)**: `applyStyleToTargets()` ile `Tümüne uygula` ve `Sıfırla` işlemlerinin tek `activeTargets()` listesiyle sınırlandırılması; gizli/satın alınmamış/çakışan yapıların özel tercihlerinin korunması.
- **9I.2.1-D**:
  - `src/core/architecture.ts`: Kayıpsız 27-bit SMI tamsayı anahtar paketleyici (`packBuildingArchKey`) ve sabit 40 baytlık `Int32Array(10)` tabanlı `createArchitectureSync()` eklendi; yerinde taslak mutasyonlarını, seviye atlamayı, kalite değişimini, görünürlük değişimini, Önce/Sonra ve Geri/İleri almayı `JSON.stringify()` olmadan sıfır tahsisle algılar.
  - `src/game/three/view.js`: `archSync.sync(...)` `syncStructureVisibility` ve `pumpUpgrades` sonrasına yerleştirildi; `webglcontextrestored` ve `clearTransientVisuals` anlarında `archSync.invalidate()` çağrılır. Sabit 300 karede çözümleyici çağrısı `3.000 → 0` (ilk eşitleme hariç), tekil Market giriş değişiminde `10 → 1` çağrıya indirildi.
  - `tests/station3d.test.ts`: 300 sabit kare, yerinde mutasyon, Ofis Sv.1→Sv.2, yeni pompa görünürlüğü, kalite değişimi ve bağlam yenileme birim testi eklendi.

## Değiştirilen dosyalar (9I.2.1-D)

- `src/core/architecture.ts`
- `src/game/three/view.js`
- `tests/station3d.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 246/246 geçti.

## Bir sonraki yapılacak işlem

- **9I.2.1-E**: Kod kalitesi (`workshopHistory.js` ayrımı) ve Bölüm 8 ek kalite denetimi (20/21 adım FIFO geçmiş, 360×800 küçük telefon kontrolü, açılır menü taşması, panel arkası tıklama koruması, marka rengi + özel parça ve simülasyon bütünlüğü).
