# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 ve 9I.2 tamamlandı. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A (`9154d4c`)**: 4 mimari aile (`classic`, `aegean`, `urban`, `anatolia`), 10 ana yapı hedefi (`pump0`–`pump5`, `freight`, `market`, `office`, `board`), kategori bazlı parça uyumluluk sistemi, öncelik zinciri, bozuk veri izolasyonu, şube geçişi temizliği ve `models/shared.js` çoklu parça çözümlemesi.
- **9I.2-B (`af89ea6`)**: İstasyon Tasarım Atölyesi (`workshop.js`, `workshop.css`), masaüstü yan panel + mobil daraltılabilir alt panel, 3 seçenekli Yerleşim→Görünüm geçişi, paylaşımlı tek WebGL önizleme (`previews.js`), 20 adımlı Geri al/İleri al, Önce/Sonra karşılaştırması ve tam 9B/9D/9E/Paket 8 tıklama izolasyonu.
- **9I.2-C (`7332108`)**: Normal pompalar (4 teknoloji seviyesi) ve TIR pompası için 4 mimari aile + `cap`/`cladding` 3D parça geometrisi.
- **9I.2-D (`eb3f4e8`)**: Market (8 seviye), Yönetim Ofisi (5 seviye, Sv.2–5 `cladding` uyumluluğu) ve Fiyat Totemi 4 mimari aile + parça bazlı özelleştirmeler.
- **9I.2-E (`32cf865`)**: Canvas-göreli asimetrik ortografik kadrajlama (`getInsets(canvasRect)`), yönelim değişimi yeniden kadrajlama, kompakt mobil araç çubuğu ve 5 ekran boyutlu tarayıcı test paketi.
- **9I.2-F**:
  - `src/game/three/director.js`: `atmosphere.mjs` ile yakalanan artık `draft` referansı (`workshop.isOpen`) giderildi.
  - `src/core/config.ts`: Ayarlar güncelleme arşivine `3D Beta · Paket 9I.2` sürüm notları eklendi (`PATCH_NOTES[0] === v23.0` ve sıfır emoji kuralı korundu).
  - `ANTIGRAVITY_HANDOFF.md`: Paket 9I.2 teknik özeti eklendi.
  - `tests/station3d.test.ts` & `tests/architecture.mjs`: Ekonomi eşdeğerlik testi, aktif teslimat sırasında atölye duraklatma testi ve tam performans doğrulaması eklendi.

## Değiştirilen dosyalar (9I.2 toplamı)

- `src/core/architecture.ts`
- `src/core/config.ts`
- `src/core/economy.ts`
- `src/game/three/workshop.js` (yeni)
- `src/game/three/workshop.css` (yeni)
- `src/game/three/director.js`
- `src/game/three/director.css`
- `src/game/three/editor.js`
- `src/game/three/view.js`
- `src/game/three/previews.js`
- `src/game/three/market.js`
- `src/game/three/models/shared.js`
- `src/game/three/models/shared.d.ts`
- `src/game/three/models/pump.js`
- `src/game/three/models/office.js`
- `src/game/three/models/priceBoard.js`
- `tests/logic.test.ts`
- `tests/station3d.test.ts`
- `tests/architecture.mjs`
- `ANTIGRAVITY_HANDOFF.md`
- `docs/superpowers/plans/9i-devam.md`

## Doğrulama sonuçları (9I.2-F)

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 242/242 geçti.
- Geçici klasöre `npx vite build --outDir $env:TEMP\pot-build-9i2-check`: Geçti (335 ms; mevcut `dist` korundu; büyük chunk uyarısı mevcut).
- `npm run test:3d`: Geçti (`390/844/768/1280`: `120/120/118/118` draw call).
- `node tests/layout.mjs`: Geçti.
- `node tests/director.mjs`: Geçti (PNG dahil).
- `node tests/atmosphere.mjs`: Geçti (`390`, `844`, `768`, `1280` sıfır sayfa hatası).
- `node tests/classic-expansion.mjs`: Geçti.
- `node tests/architecture.mjs`: Geçti (`390×844`, `844×390`, `768×1024`, `1280×800`, `1920×1080`, yönelim değişimi, 3 seçenekli geçiş, 90° döndürülmüş ofis, toplu/tekil pompa + TIR, aktif teslimat dondurma, tıklama izolasyonu, 30× döngü sızıntı kontrolü ve performans bütçesi: tam Sv.8 Market + Sv.5 Ofis + 6 Pompa + TIR sahnesinde Klasik→Anadolu `+0` ek draw call, `+%4.15` ek üçgen, `textures: 22 -> 22`).

## Bilinen eksikler ve ölçülmemiş noktalar

- Tüm tarayıcı doğrulamaları Chromium/Edge Playwright emülasyonu (SwiftShader) üzerinden yapılmıştır; fiziksel mobil cihaz FPS/dokunmatik ölçümü ve elle görsel sanat değerlendirmesi yapılmamıştır.
- 9I.3 (diğer tesislere yayılım), 9I.4 (marka/çevre/kayıtlı tasarım galerisi) ve 9I.5 (kapsamlı kalite kontrolü) kapsam gereği başlatılmamıştır.

## Bir sonraki yapılacak işlem

- Oyuncu görsel incelemesi sonrasında onay verilirse **Paket 9I.3 — Diğer tesislere yayılım** (`cafe.js`, `diner.js`, `motel.js`, `carWash.js`, `tireService.js`, `evCharger.js`, `depot.js`, `sites.js`) başlatılabilir.
