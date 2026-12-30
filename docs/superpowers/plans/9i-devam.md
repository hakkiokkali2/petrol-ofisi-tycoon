# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 tamamlandı; 9I.2 alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A (`9154d4c`)**: 4 mimari aile, 10 ana yapı hedefi, parça uyumluluğu, öncelik zinciri, bozuk veri izolasyonu ve şube geçişi temizliği.
- **9I.2-B (`af89ea6`)**: İstasyon Tasarım Atölyesi (`workshop.js`, `workshop.css`), masaüstü yan panel + mobil daraltılabilir alt panel, 3 seçenekli Yerleşim→Görünüm geçişi, paylaşımlı tek WebGL önizleme, 20 adımlı geri al/ileri al, Önce/Sonra ve atölye tıklama izolasyonu.
- **9I.2-C**:
  - `src/game/three/models/pump.js`: Tüm normal pompa adaları (4 teknoloji seviyesi) ve TIR pompası (`heavy`) için Klasik, Ege, Kent ve Anadolu mimari aileleri ile bağımsız `cap` (üst kenar profili) ve `cladding` (gövde/kaide kaplaması) 3D geometrisi eklendi.
  - Sabit dev çatı (`roof(`) yok; pompa adaları bağımsız taşınabilir/döndürülebilir; hortum (±0.56), çalışan, TIR açıklığı ve teknoloji yükseltmeleri korundu; pil/düşük kalite modunda sadeleştirme eklendi; draw call artışı +0.
  - `tests/station3d.test.ts`: Normal ve TIR pompalarının 4 seviye × 4 mimari aile + karma parça + pil modu + Klasik geri dönüş testi eklendi.

## Değiştirilen dosyalar (9I.2-C)

- `src/game/three/models/pump.js`
- `tests/station3d.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Son başarılı commit

- `af89ea6` (9I.2-B) — 9I.2-C şimdi commite alınıyor.

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 240/240 geçti.

## Bilinen sorunlar

- Yok (9I.2-D–F devam ediyor).

## Bir sonraki yapılacak işlem

- **9I.2-D**: `src/game/three/market.js` (8 seviye), `src/game/three/models/office.js` (5 seviye) ve `src/game/three/models/priceBoard.js` için 4 mimari aile ve tüm parça bazlı özelleştirmeler.
