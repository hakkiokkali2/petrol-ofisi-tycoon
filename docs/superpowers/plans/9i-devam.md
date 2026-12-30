# 9I devam noktası

Dal `update/paket-9i-2`. Yedek dal `backup/pre-paket9i21` (`652da96`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı; **Paket 9I.2.1** (düzeltme, güvenilirlik ve optimizasyon) alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler (9I.2.1)

- **9I.2.1-A (Mobil geri hareketi ve taslak koruması)**:
  - Hata önce gerçek tarayıcı geçmişi üzerinden `tests/workshop-back.mjs` ile yeniden üretildi (geri tuşunda oyun sayfasından ayrılıp taslağı kaybetme).
  - `src/game/three/workshopNavigation.js` eklendi: History API + `popstate` + `beforeunload` koruyucusu; benzersiz token/guard ile programatik `history.back()` döngü koruması, hızlı art arda aç/kapa sırasında ertelenmiş sentinel mekanizması, mevcut `history.state` ve URL parametrelerinin (`?view=3d`, `?view=classic`, hash) korunması, dinleyici temizliği.
  - `src/game/three/workshop.js` & `workshop.css`: Kaydedilmemiş çıkışlarda (kapatma, Vazgeç, Escape, mobil/tarayıcı geri tuşu, Yerleşim'e geçiş) tutarlı 3 seçenekli onay penceresi (`Uygula ve çık`, `Değişikliklerden vazgeç`, `Düzenlemeye dön`), onay açıkken ikinci geri hareketinde yalnız onayın kapanması, onay açıkken arka plan kontrollerinin kilitlenmesi ve çift `Uygula` koruması.
  - `tests/workshop-back.mjs` (10 gerçek tarayıcı geçmişi senaryosu, 20× aç/kapa, kota hatası sonrası geri koruması, kapalıyken tek adımda önceki sayfaya dönüş, 3D↔2D geçişi) ve `tests/station3d.test.ts` birim testi eklendi.

## Değiştirilen dosyalar (9I.2.1-A)

- `src/game/three/workshopNavigation.js` (yeni)
- `src/game/three/workshop.js`
- `src/game/three/workshop.css`
- `tests/workshop-back.mjs` (yeni)
- `tests/station3d.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 243/243 geçti.
- `node tests/workshop-back.mjs`: 10/10 gerçek tarayıcı geçmişi senaryosu geçti.

## Bir sonraki yapılacak işlem

- **9I.2.1-B**: Ana stil (`Ana stili istasyondan al`) ile tam sıfırlama (`Bu yapıyı tamamen sıfırla`) ayrımının netleştirilmesi, 5 durumlu yapı rozeti ve `aria-pressed` tutarlılığı.
