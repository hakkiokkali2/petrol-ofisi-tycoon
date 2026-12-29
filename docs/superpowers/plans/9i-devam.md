# 9I devam noktası

Dal update/paket-9i-1. Başlangıç b13a0c5. Ana plan 2026-12-29-paket-9i.md. Yalnızca 9I.1 onaylı. 9H ve iç mekânlar bekliyor. Önce git status ve git log ile son noktayı kontrol et. dist ve node_modules kaynak commitlerine girmez. Yayınlama yok.

9I.1 tamamlandı. fd94b03 plan, 83c74d6 POT6, b8f96c9 modeller, b707734 kalem → Görünüm. Bu son kontrol noktası market seviyesine ve araç çubuklarına göre kadrajı, şube ve dört ekran testlerini içeriyor. Kayıtlı genel stil ilk pompa, market ve totemde uygulanır. Kalan yapılar ve tam atölye için önce oyuncunun görsel değerlendirmesini bekle. 9I.2 başlamadı.

Doğrulama geçti. npx tsc --noEmit, npm test 238/238, geçici klasöre npm run build (büyük paket uyarısı), npm run test:3d (son kadraj ayarından önce), node tests/layout.mjs, tests/atmosphere.mjs, tests/classic-expansion.mjs ve tests/architecture.mjs. tests/director.mjs PNG indirme adımı atlanarak bellekte çalıştırıldı. Görünüm testi 390×844, 844×390, 768×1024, 1366×768 boyutlarında gerçek geometri değişimi, aynı kamera, taban ve tepe izdüşümü, duraklatma, iptal, yazma hatası ve yenileme sonrası kaydı doğruluyor. Fiziksel cihaz FPS ve elle görsel değerlendirme yapılmadı. Ekran görüntüsü yok.
