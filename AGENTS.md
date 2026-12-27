# GitHub çalışma düzeni

Her oyun güncellemesine başlamadan önce `origin/main` dalının güncel durumunu kontrol et. Kullanıcının GitHub eklentisini etiketlemesini beklemeden yerel Git bağlantısını kullan.

Tamamlanan her güncellemede mümkünse testleri ve üretim derlemesini çalıştır. Güncellemeye ait dosyaları açıklayıcı bir commit ile GitHub'a gönder ve uzak daldaki commit'i doğrula. Kullanıcıya dalı, commit'i ve test sonucunu bildir.

Her sürümde src/core/config.ts içindeki PATCH_NOTES listesine Türkçe tarih, sürüm ve oyuncuya yönelik değişiklikleri ekle. Ayarlar > Güncelleme Notları ekranında doğrula.

Yayın hedefi Vercel. GitHub yedeğini ayrı dalda doğrula. Vercel üretim adresi petrol-ofisi-tycoon.vercel.app.
