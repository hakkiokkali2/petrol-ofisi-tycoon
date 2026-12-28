# V.26 Yol Hikâyeleri — Yerel çalışma durumu

Dal `update/v26-routes`. Başlangıç noktası V.25 `b9beab6`. [İlk tasarım ve bölüm listesi](2026-12-28-v26-yol-hikayeleri.md).

## Uygulanan bölümler

| Alan | Dosyalar | Durum |
|---|---|---|
| Seferler | src/core/routes.ts, routeTypes.ts, routeData.ts | 5 rota, 15 bölüm, 6 müdavim, ürünler, uzmanlıklar ve rezervasyonlar |
| Yolcular | src/assets/v23CharactersTextures.ts, routeTextures.ts, src/game/routeVisitors.ts | 24 ek müşteri modeli, 5 araç tipi, 3 terminal seviyesi, yürüyüş ve oturma |
| Trafik | src/game/layout.ts, StationScene.ts, camera.ts | Çıkış öncelikleri, tedarik şeridi ve ekran yönü değişince terminali yeniden kadraja alma |
| Ekonomi ve kayıt | src/core/delivery.ts, economy.ts, saveSystem.ts, config.ts, types.ts, eventBus.ts, src/main.ts | Kısmi yük, stok ayırma, maliyet ve Z raporu, eski POT6 kayıtlarının yüklenmesi |
| Menüler | src/ui/routePanel.ts, routePanel.css, uiManager.ts, operations.ts | Sefer masası, tesis kartları, personel, raporlar ve sürüm notları |
| Testler | tests/logic.test.ts, tests/delivery.test.ts, tests/routes.test.ts | TypeScript denetimi ve 85 otomatik test geçti |

## Kontrol sınırları

Önceki hızlandırılmış trafik denemelerinde son düzenlemelerden sonra kalıcı kilitlenme gözlenmedi. Kısa araç örtüşmeleri görüldü. Pil tasarrufu modunda yolcu grubunun en fazla altı üyesi çizilir. Siparişlerin tamamı hesaplanır. Kafileler alışverişlerini terminaldeki servis tezgâhından teslim alır.

Son çalışmada yalnızca `npx tsc --noEmit` ve `npm test` ile doğrulama yapıldı. Son kamera ve animasyon düzeltmelerinin görsel kontrolü, üretim derlemesi, GitHub yedeği ve Vercel yayını bekliyor. Bu dalın GitHub'a gönderilmesi otomatik Vercel önizlemesi başlatabilir. Yerel node_modules değişiklikleri güncellemenin parçası değil.
