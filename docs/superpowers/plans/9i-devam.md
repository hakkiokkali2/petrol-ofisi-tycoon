# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı; **Paket 9I.2.1** alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (9I.2.1)

- **9I.2.1-A (`c1ed5ff`)**: `workshopNavigation.js` ile History API + `popstate` + `beforeunload` koruyucusu, 3 seçenekli kaydedilmemiş çıkış penceresi, arka plan kilidi, çift `Uygula` koruması ve `tests/workshop-back.mjs`.
- **9I.2.1-B (`bc61459`)**: `describeStructureSelection()` ile 5 durumlu yapı seçimi, **"Ana stili istasyondan al"** vs **"Bu yapıyı tamamen sıfırla"** ayrımı, özel parça sayacı ve `aria-pressed` / toplu karışık parça tutarlılığı.
- **9I.2.1-C (`60ae7ed`)**: `applyStyleToTargets()` ile `Tümüne uygula` ve `Sıfırla` işlemlerinin tek `activeTargets()` listesiyle sınırlandırılması; gizli/satın alınmamış/çakışan yapıların özel tercihlerinin korunması.
- **9I.2.1-D (`b785a6d`)**: Kayıpsız 27-bit SMI tamsayı anahtarı ve sabit 40 baytlık `createArchitectureSync()` ile 300 sabit karede `3.000 → 0` çözümleyici çağrısı ve tekil parça değişiminde `10 → 1` güncelleme.
- **9I.2.1-E**:
  - `src/game/three/workshopHistory.js` eklendi: 20 adımlı FIFO geri/ileri alma, tekrarlı seçim eleme, Önce/Sonra yalıtımı ve taslak durumu saf modüle ayrıldı (`workshop.js` sadeleştirildi).
  - Ek kalite denetimi bulguları düzeltildi: onay penceresi açıkken 3D sahneden `selectTarget()` ile arka plan yapı seçimi engellendi; `360×800` küçük telefonlar için `.ws-part-label` ellipsis ve `.ws-part-select` genişlik sınırı (`min(146px, 46vw)`) eklendi.
  - `tests/station3d.test.ts`: 20/21 adım FIFO geçmiş, tekrarlı seçim, redo temizleme, tek adımlı Tümüne uygula / Sıfırla ve Önce/Sonra yalıtımı testi eklendi.

## Değiştirilen dosyalar (9I.2.1-E)

- `src/game/three/workshopHistory.js` (yeni)
- `src/game/three/workshop.js`
- `src/game/three/workshop.css`
- `tests/station3d.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 247/247 geçti.

## Bir sonraki yapılacak işlem

- **9I.2.1-F**: `tests/architecture.mjs` içine `360×800` küçük telefon + Düzeltme B/C tarayıcı doğrulamalarını ekle, `src/core/config.ts` içine Paket 9I.2.1 sürüm notlarını yaz, `ANTIGRAVITY_HANDOFF.md` ve devam dosyasını güncelle, tüm zorunlu test ve derleme komutlarını çalıştırıp son commiti al.
