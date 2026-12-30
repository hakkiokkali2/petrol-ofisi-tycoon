# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı; **Paket 9I.2.1** alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (9I.2.1)

- **9I.2.1-A (`c1ed5ff`)**: `workshopNavigation.js` ile History API + `popstate` + `beforeunload` koruyucusu, 3 seçenekli kaydedilmemiş çıkış penceresi, arka plan kilidi, çift `Uygula` koruması ve `tests/workshop-back.mjs`.
- **9I.2.1-B (`bc61459`)**: `describeStructureSelection()` ile 5 durumlu yapı seçimi, **"Ana stili istasyondan al"** vs **"Bu yapıyı tamamen sıfırla"** ayrımı, özel parça sayacı ve `aria-pressed` / toplu karışık parça tutarlılığı.
- **9I.2.1-C**:
  - `src/core/architecture.ts`: `applyStyleToTargets(data, style, targetIds)` eklendi; `applyStyleToAll` ve `resetAllArchitecture` isteğe bağlı `targetIds` ile kapsamlı çalışır hale getirildi.
  - `src/game/three/workshop.js`: `Tümüne uygula` ve `Sıfırla` (Klasik'e sıfırla) işlemleri tek `activeTargets()` listesini kullanarak yalnızca aktif/düzenlenebilir yapıların ana stil + parça istisnalarını temizler; satın alınmamış, gizli veya çakışma nedeniyle görünmeyen yapıların kayıtlı tercihlerini korur; her iki işlem tek geri alma adımıdır ve etkilenecek yapı sayısını onay penceresinde açıkça gösterir.
  - `tests/logic.test.ts`: 5 yapılı (3 aktif + 2 gizli) kapsam güvenliği birim testi eklendi.

## Değiştirilen dosyalar (9I.2.1-C)

- `src/core/architecture.ts`
- `src/game/three/workshop.js`
- `tests/logic.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 245/245 geçti.

## Bir sonraki yapılacak işlem

- **9I.2.1-D**: Mimari çözümleyici performans optimizasyonu (`view.js`, `architecture.ts`, `workshop.js`) — 300 sabit karede öncesi/sonrası çağrı ölçümü ve sıfır gereksiz tahsisli akıllı sürüm/anahtar önbelleği.
