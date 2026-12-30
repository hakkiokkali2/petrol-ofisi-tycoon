# 9I devam noktası

Dal `update/paket-9i-2`. Başlangıç `2274580` (`update/paket-9i-1`). Ana plan `docs/superpowers/plans/2026-12-29-paket-9i.md`. 9I.1 tamamlandı; 9I.2 alt aşamaları sürdürülüyor. 9I.3–5, 9H ve iç mekânlar bekliyor. `dist` ve `node_modules` kaynak commitlerine girmez. Yayınlama yok.

## Tamamlanan işler

- **9I.1 (`2274580`)**: Klasik/Ege prototipi, Pompa 1 + Market (8 seviye) + Fiyat Totemi mimari desteği, POT6 temel kayıt ve dört ekran doğrulaması.
- **9I.2-A (`9154d4c`)**: 4 mimari aile, 10 ana yapı hedefi, parça uyumluluğu, öncelik zinciri, bozuk veri izolasyonu ve şube geçişi temizliği.
- **9I.2-B (`af89ea6`)**: İstasyon Tasarım Atölyesi (`workshop.js`, `workshop.css`), masaüstü yan panel + mobil daraltılabilir alt panel, 3 seçenekli Yerleşim→Görünüm geçişi, paylaşımlı tek WebGL önizleme, 20 adımlı geri al/ileri al, Önce/Sonra ve atölye tıklama izolasyonu.
- **9I.2-C (`7332108`)**: Normal pompalar (4 teknoloji seviyesi) ve TIR pompası için 4 mimari aile + `cap`/`cladding` 3D parça geometrisi.
- **9I.2-D (`eb3f4e8`)**: Market (8 seviye), Yönetim Ofisi (5 seviye, Sv.2+ `cladding` uyumluluğu) ve Fiyat Totemi 4 mimari aile + parça bazlı özelleştirmeler.
- **9I.2-E**:
  - `src/game/three/workshop.js`, `workshop.css`, `director.js`: Canvas-göreli panel/toolbar boşluk hesabı (`getInsets(canvasRect)`), yönelim/boyut değişiminde anlık kamera yeniden kadrajlama, kompakt mobil üst araç çubuğu ve `44dvh` daraltılabilir alt panel, onay penceresinde otomatik genişletme ve klavye erişilebilirliği (`Enter`/`Space`/`Escape`).
  - `tests/architecture.mjs`: 5 ekran boyutunda (`390×844`, `844×390`, `768×1024`, `1280×800`, `1920×1080`) tam tarayıcı doğrulaması, döndürme testi, 3 seçenekli Yerleşim→Görünüm geçişi, 90° döndürülmüş ofis, toplu/tekil pompa + TIR, parça uyumluluğu, tıklama izolasyonu, 30× döngü sızıntı testi ve tam L8/L5/6-pompa performans ölçümü (`+0` draw call, `+%4.15` üçgen).

## Değiştirilen dosyalar (9I.2-E)

- `src/game/three/director.js`
- `src/game/three/workshop.js`
- `src/game/three/workshop.css`
- `tests/architecture.mjs`
- `docs/superpowers/plans/9i-devam.md`

## Son başarılı commit

- `eb3f4e8` (9I.2-D) — 9I.2-E şimdi commite alınıyor.

## Test sonuçları

- `node tests/architecture.mjs`: 5/5 ekran boyutu + gelişmiş senaryo + 30× döngü + performans bütçesi geçti (emülasyon; fiziksel mobil cihaz testi yapılmadı).

## Bilinen sorunlar

- Yok (9I.2-F son doğrulamaları ve sürüm notları sırada).

## Bir sonraki yapılacak işlem

- **9I.2-F**: Oyun içi Ayarlar güncelleme arşivine (`src/core/config.ts`) Paket 9I.2 sürüm notlarını ekle, `ANTIGRAVITY_HANDOFF.md` ve devam dosyasını güncelle, tüm zorunlu test paketini (`tsc`, `npm test`, geçici dizine `vite build`, `test:3d`, `layout.mjs`, `director.mjs`, `atmosphere.mjs`, `classic-expansion.mjs`, `architecture.mjs`) çalıştır ve son commiti al.
