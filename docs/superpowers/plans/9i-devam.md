# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 tamamlandı; 9I.2 alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A (`9154d4c`)**: 4 mimari aile, 10 ana yapı hedefi, parça uyumluluğu, öncelik zinciri, bozuk veri izolasyonu ve şube geçişi temizliği.
- **9I.2-B (`af89ea6`)**: İstasyon Tasarım Atölyesi (`workshop.js`, `workshop.css`), masaüstü yan panel + mobil daraltılabilir alt panel, 3 seçenekli Yerleşim→Görünüm geçişi, paylaşımlı tek WebGL önizleme, 20 adımlı geri al/ileri al, Önce/Sonra ve atölye tıklama izolasyonu.
- **9I.2-C (`7332108`)**: Normal pompalar (4 teknoloji seviyesi) ve TIR pompası için 4 mimari aile + `cap`/`cladding` 3D parça geometrisi.
- **9I.2-D**:
  - `src/game/three/market.js`: Marketin 8 seviyesinin tamamında Klasik, Ege, Kent ve Anadolu aileleri + 5 bağımsız parça (`facade`, `entrance`, `awning`, `windows`, `plinth`), seviye yükseltmede stil koruması ve pil modunda lamel/güneş kırıcı sadeleştirmesi.
  - `src/game/three/models/office.js`: Yönetim ofisinin 5 seviyesinin tamamında 4 mimari aile + 5 parça (`windows`, `entrance`, `facade`, Sv.2–5 uyumlu `cladding`, `cornice`); kurumsal kimlik, bayrak/güneş paneli yükseklikleri ve tabelalar korundu.
  - `src/game/three/models/priceBoard.js`: Fiyat toteminde 4 mimari aile + 5 parça (`body`, `legs`, `plinth`, `crown`, `logoFrame`); canlı fiyat tuvali, Türkçe istasyon ismi, gece görünürlüğü ve yol açıklığı korundu.
  - `tests/station3d.test.ts`: Market (8 seviye), Ofis (5 seviye, L1/L2 `cladding` uyumluluğu), Fiyat Totemi ve 30× tam döngü (`classic → aegean → urban → anatolia → classic`) regresyon testi eklendi; tüm yapılarda ek draw call `+0`.

## Değiştirilen dosyalar (9I.2-D)

- `src/game/three/market.js`
- `src/game/three/models/office.js`
- `src/game/three/models/priceBoard.js`
- `tests/station3d.test.ts`
- `docs/superpowers/plans/9i-devam.md`

## Son başarılı commit

- `7332108` (9I.2-C) — 9I.2-D şimdi commite alınıyor.

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 241/241 geçti.

## Bilinen sorunlar

- Yok (9I.2-E–F devam ediyor).

## Bir sonraki yapılacak işlem

- **9I.2-E**: Kamera kadrajlama, yönelim değişimi (`ResizeObserver`/orientationchange), mobil alt panel ergonomisi ve Önce/Sonra + atölye tarayıcı doğrulama iyileştirmeleri.
