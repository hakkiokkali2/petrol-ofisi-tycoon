# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 tamamlandı; 9I.2 alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A (`9154d4c`)**: 4 mimari aile (`classic`, `aegean`, `urban`, `anatolia`), 10 ana yapı hedefi, parça uyumluluk sistemi, öncelik zinciri, bozuk veri izolasyonu, şube geçişinde `partOverrides` temizliği ve `models/shared.js` çoklu parça çözümlemesi.
- **9I.2-B**:
  - `src/game/three/workshop.js` + `workshop.css`: Masaüstünde sağ yan panel, mobil/tablette daraltılabilir alt panel, yatay telefonda yan panel uyarlaması; `Stiller` ve `Yapılar` sekmeleri; 2×2 mimari stil kartları (paylaşımlı `previews.js` WebGL renderer + önbellek); Tüm Pompalar (toplu) + tekil pompa/TIR/Market/Ofis/Totem seçimi; uyumlu parça seçimi; 20 adımlı Geri al/İleri al geçmişi; Tümüne uygula onaylı etki sayısı; Önce/Sonra karşılaştırması; atomik Uygula ve kota hatasında taslağı koruma; kaydırma/dokunma izolasyonu.
  - `src/game/three/editor.js`: Kalemden Yerleşim ↔ Görünüm geçişi; kaydedilmemiş yerleşim değişikliğinde 3 seçenekli pencere (`Uygula ve geç`, `Değişikliklerden vazgeç`, `Düzenlemeye dön`).
  - `src/game/three/director.js` + `director.css`: Atölye entegrasyonu, panel-duyarlı asimetrik ortografik kadrajlama, doğrudan 3D yapı tıklama seçimi (`pickBuilding`), sürükleyerek kamera döndürme ve tüm 9B/9D/9E/Paket 8 tıklama izolasyonu.
  - `src/game/three/view.js`: Tüm 6 normal pompa (`pumps[0..5]`), TIR pompası (`freightPump`), Market, Ofis ve Fiyat Totemi canlı mimari çözümlemesine bağlandı.
  - `src/game/three/previews.js`: Katalog 3D önizlemeleri market, ofis, pompa ve TIR için çözülmüş mimariyi kullanır; stil kartları için ortak tek-renderer `renderStyleThumbnail` eklendi.

## Değiştirilen dosyalar (9I.2-B)

- `src/game/three/workshop.js` (yeni)
- `src/game/three/workshop.css` (yeni)
- `src/game/three/director.js`
- `src/game/three/director.css`
- `src/game/three/editor.js`
- `src/game/three/view.js`
- `src/game/three/previews.js`
- `docs/superpowers/plans/9i-devam.md`

## Son başarılı commit

- `9154d4c` (9I.2-A) — 9I.2-B şimdi commite alınıyor.

## Test sonuçları

- `npx tsc --noEmit`: Geçti (0 hata).
- `npm test`: 239/239 geçti.

## Bilinen sorunlar

- Yok (9I.2-C–F devam ediyor; `tests/architecture.mjs` yeni atölye arayüzüne göre 9I.2-F aşamasında genişletilecek).

## Bir sonraki yapılacak işlem

- **9I.2-C**: `src/game/three/models/pump.js` — Tüm normal pompa adaları (4 teknoloji seviyesi) ve TIR pompası için Klasik, Ege, Kent ve Anadolu mimari aileleri ile `cap` (üst kenar profili) ve `cladding` (gövde/taşıyıcı kaplaması) 3D parça geometrisi.
