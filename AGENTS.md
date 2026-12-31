# Petrol Ofisi Tycoon

Türkçe yanıt ver. Oyuncunun tasarım kararlarını ve onayladığı paket kapsamını izle. Oyun yalnız Three.js 3D kullanır. Özellikleri oyuncunun erişebildiği akışta doğrula. Three.js ve TypeScript çekirdeği için güncel kodu esas al. Başlamadan git status --short -- src tests docs ve git log -5 --oneline ile çalışma durumunu incele. Kullanıcının değişikliklerini koru.

## Göreve göre beceri seçimi

Codex için .agents/skills, Antigravity için .agent/skills altında ilgili SKILL.md dosyasını oku. İki kopyayı birlikte güncelle. Birden çok alan etkileniyorsa ilgili rehberleri birlikte kullan.

- game-development — 3D oyun mekaniği, araç hareketi, tesis veya yerleşim geliştirirken kullan.
- game-economy — Gelir, maliyet, stok, sipariş, teslimat veya şube dengesi değiştiğinde kullan.
- game-testing — Hata yeniden üretme, regresyon, tarayıcı veya oyun testi istendiğinde kullan.
- game-ui-ux — HUD, tesis kartı, menü, dokunma, kamera kontrolleri ve erişilebilirlik işlerinde kullan.
- save-system — POT6, otomatik kayıt, içe aktarma, sıfırlama veya veri taşıma değişikliklerinde kullan.
- performance — FPS, bellek, çizim çağrısı, geometri veya yükleme süresi sorunlarında kullan.
- release-management — Sürüm hazırlama, GitHub yedeği, yayın veya sürüm notu istendiğinde kullan.
- game-design — Yeni paket, oyuncu deneyimi, ilerleme veya özellik tasarımı istendiğinde kullan.
- code-quality — Kod inceleme, refaktör, tip hatası veya bakım talebinde kullan.
- security — Kayıt girdisi, kullanıcı metni, bağımlılık, istemci depolaması veya sunucu güvenliği incelenirken kullan.

## Çalışma akışı

- Önce ilgili kaynak ve testleri oku. İnceleme ve plan taleplerinde kodu değiştirme. Uygulamada en küçük uygun değişikliği yap.
- src/core ortak oyun durumunu, src/game/three 3D sahneyi, src/ui arayüzü içerir. Yerleşim, mimari ve ekonomi birbirinden bağımsız kalmalı. POT6 ve mobil destek korunmalı.
- Yerel geliştirme için npm run dev kullan. Değişikliğe göre npx tsc --noEmit, npm test ve ilgili tarayıcı testlerini çalıştır. Derlemede mevcut dist içeriğini korumak için geçici çıktı dizini seç.
- Uzun paketlerde doğrulanan adımları ve kalan işleri ilgili devam dosyasına yaz. Yerel commitlerde yalnız görev dosyalarını seç. dist ve node_modules hariç tutulur. Push ve yayın için görevdeki yetkiyi kontrol et.
- Sonuçta değişen davranışı, doğrulama sonuçlarını ve ölçülmemiş noktaları belirt.
