# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. **9I.1**, **9I.2** ve **9I.2.1** tamamlandı ve doğrulandı. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (Paket 9I.2.1)

- **9I.2.1-A (`c1ed5ff`)**: `workshopNavigation.js` ile History API + `popstate` + `beforeunload` koruyucusu; token/guard döngü koruması, 3 seçenekli kaydedilmemiş çıkış penceresi (`Uygula ve çık`, `Değişikliklerden vazgeç`, `Düzenlemeye dön`), onay sırasında ikinci geri hareketinde yalnız onayı kapatma, arka plan kontrol kilidi, çift `Uygula` koruması ve `tests/workshop-back.mjs` (10 gerçek tarayıcı geçmişi senaryosu).
- **9I.2.1-B (`bc61459`)**: `describeStructureSelection()` ile 5 durumlu yapı seçimi (`station`, `custom-style`, `custom-parts`, `custom-both`, `mixed`), **"Ana stili istasyondan al"** (özel parçaları korur) vs **"Bu yapıyı tamamen sıfırla"** (tüm yerel tercihleri temizler) ayrımı, özel parça sayacı ve `aria-pressed` tutarlılığı.
- **9I.2.1-C (`60ae7ed`)**: `applyStyleToTargets()` ve kapsamlı `resetAllArchitecture(data, targets)` ile `Tümüne uygula` ve `Sıfırla` işlemlerinin tek `activeTargets()` listesiyle sınırlandırılması; gizli/satın alınmamış/çakışan yapıların özel tercihlerinin korunması.
- **9I.2.1-D (`b785a6d`)**: Kayıpsız 27-bit SMI tamsayı anahtar paketleyici (`packBuildingArchKey`) ve sabit 40 baytlık `Int32Array(10)` tabanlı `createArchitectureSync()` ile 300 sabit karede çözümleyici çağrısı `3.000 → 0` (ilk eşitleme hariç), tekil Market parça değişiminde `10 → 1` çağrıya indirildi.
- **9I.2.1-E (`2b9e8bb`)**: 20 adımlı FIFO geçmiş yönetimi saf `workshopHistory.js` modülüne ayrıldı; onay penceresi açıkken 3D `selectTarget()` kilidi ve `360×800` küçük telefon taşma koruması eklendi.
- **9I.2.1-F**: `tests/architecture.mjs` 6 ekran boyutuna (`360×800`, `390×844`, `844×390`, `768×1024`, `1280×800`, `1920×1080`) + yatay taşma + Düzeltme B tarayıcı kontrollerine genişletildi; `src/core/config.ts` içine `3D Beta · Paket 9I.2.1` sürüm notları ve `ANTIGRAVITY_HANDOFF.md` teknik özeti eklendi.

## Doğrulama sonuçları (9I.2.1-F)

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: **247 / 247** geçti.
- Geçici klasöre `npx vite build --outDir $env:TEMP\pot-build-9i21-check`: Geçti (569 ms; mevcut `dist` korundu).
- `npm run test:3d`: Geçti.
- `node tests/layout.mjs`: Geçti.
- `node tests/director.mjs`: Geçti.
- `node tests/atmosphere.mjs`: Geçti.
- `node tests/classic-expansion.mjs`: Geçti.
- `node tests/workshop-back.mjs`: Geçti (10 gerçek tarayıcı geçmişi senaryosu, 20× aç/kapa sonrası tek geri tuşuyla önceki sayfaya dönüş).
- `node tests/architecture.mjs`: Geçti (6 ekran boyutu: `360×800`, `390×844`, `844×390`, `768×1024`, `1280×800`, `1920×1080`; tam Sv.8 Market + Sv.5 Ofis + 6 Pompa + TIR sahnesinde Klasik `87 draw call / 46.022 üçgen / 89 geo / 22 doku` → Anadolu `87 draw call / 47.930 üçgen / 91 geo / 22 doku`, `+0` draw call, `+%4.15` üçgen).

## Bilinen eksikler ve ölçülmemiş noktalar

- Tüm tarayıcı doğrulamaları masaüstü Chromium/Edge Playwright emülasyonu (SwiftShader) üzerinden yapılmıştır; fiziksel Android/iOS cihazlarda donanımsal geri kaydırma jesti ve canlı FPS ölçümü yapılmamıştır.
- 9I.3 ve sonraki paketler kapsam gereği başlatılmamıştır.

## Bir sonraki yapılacak işlem

- Oyuncu onayı ve yeni talimat bekleniyor; ardından **Paket 9I.3 — Diğer tesislere yayılım** başlatılabilir.
