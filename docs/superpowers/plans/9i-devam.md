# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı; **Paket 9I.2.1** alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (9I.2.1)

- **9I.2.1-A (`c1ed5ff`)**: `workshopNavigation.js` ile History API + `popstate` + `beforeunload` koruyucusu, 3 seçenekli kaydedilmemiş çıkış penceresi, onay sırasında ikinci geri hareketinde yalnız onayı kapatma, arka plan kilidi, çift `Uygula` koruması ve `tests/workshop-back.mjs` (10 gerçek tarayıcı geçmişi senaryosu).
- **9I.2.1-B**:
  - `src/core/architecture.ts`: `describeStructureSelection()` eklendi — 5 durum (`station`, `custom-style`, `custom-parts`, `custom-both`, `mixed`), seviye uyumlu özel parça sayısı, toplu pompa karışık durum tespiti.
  - `src/game/three/workshop.js` & `workshop.css`: **"Ana stili istasyondan al"** (yalnız ana stil istisnasını kaldırır, özel parçaları korur) ile **"Bu yapıyı tamamen sıfırla"** (hem ana stili hem özel parçaları sıfırlar) ayrıldı; seçili yapı kartı/detayında ana stil + özel parça sayısı açıkça gösteriliyor; toplu seçimde karışık parça değeri (`Karışık`) ve `aria-pressed` durumları gerçek veriyle birebir hizalandı.
  - `tests/logic.test.ts`: 9I.2.1-B birim testi eklendi.

## Değiştirilen dosyalar (9I.2.1-B)

- `src/core/architecture.ts`
- `src/game/three/workshop.js`
- `src/game/three/workshop.css`
- `tests/logic.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 244/244 geçti.

## Bir sonraki yapılacak işlem

- **9I.2.1-C**: `Tümüne uygula` kapsam güvenliği — tek hedef listesi üzerinden yalnızca aktif/düzenlenebilir yapıları temizleme, gizli/satın alınmamış/çakışan yapıların geçerli özel tercihlerini koruma ve `Tüm mimariyi sıfırla` ile farkını netleştirme.
