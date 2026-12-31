# Petrol Ofisi Tycoon — 3D Beta v1.2 Uygulama ve Devam Planı

**Hedef Sürüm:** 3D Beta v1.2 — Personel Yönetimi ve Arayüz Yenilemesi  
**Başlangıç Tabanı:** `b5e7023` (`3D Beta v1.1.1`)  
**Durum:** Tamamlandı ve Doğrulandı

## Paket Kontrol Listesi

- [x] **Paket 1 — Yorgunluk Mekaniğini Kaldır**
  - `types.ts`, `config.ts`, `economy.ts`, `eventBus.ts`, `saveSystem.ts`, `main.ts`, `uiManager.ts`, `style.css`
  - `src/game/three/` (`bay.ts`, `operations.ts`, `staff.ts`, `people.js`, `staffCard.ts`, `director.js`) ve `src/game/StationScene.ts`
  - Eski kayıtlardaki `fatigue`, `restingSec`, `energy`, `status: 'resting'` alanları hatasız kabul edilip simülasyonda etkisiz hale getirildi (`fatigue = 0`, `restingSec = 0`, `status = 'working'`).
- [x] **Paket 2 — Personel Geliştirme Sistemi**
  - 10 mesleğin tamamında (`attendant`, `cashier`, `ledSign`, `manager`, `technician`, `security`, `detailer`, `barista`, `valet`, `warehouseClerk`) bireysel seviye (Sv.1–5, %0..+%40) ortalama ekip katsayısı gerçek simülasyona/ekonomiye tekil ve çifte saymadan bağlandı.
  - Çalışan kartları SVG ikon, seviye yıldızları, mevcut/sonraki bonus, mevcut/yeni günlük maaş ve altın MAKS rozetiyle yenilendi.
  - Tekli, mesleğe göre ve tüm kadro toplu seviye atlatma (`getBulkStaffPromotePlan`, `promoteStaffBulk`), onay penceresi, `snapshotSignature` doğrulama ve çift tıklama koruması eklendi.
- [x] **Paket 3 — Günlük Personel Maaşları**
  - `GAME_DAY_DURATION_SEC = 180`, `STAFF_SALARY_LEVEL_STEP = 0.05`, `STAFF_DAILY_BASE_SALARY` (10 meslek) tanımlandı.
  - `simDt / GAME_DAY_DURATION_SEC` oranıyla kesintisiz maaş tahsilatı, sıfır altı koruma, duraklama/hız/timeLock/God Mode uyumu sağlandı.
  - Vardiya ücretleri `salaryMult` (Standart %0, Çift Vardiya +%15, Yoğun Mesai +%25) prim modeline geçirildi (çifte tahsilatsız).
  - `DailyTrackerState`, `DailyZReport`, `FinanceSummary`, Z-Raporu modalı ve JSON/CSV dışa aktarımları güncellendi.
- [x] **Paket 4 — İşçiler Arayüzünü Yenile**
  - Üst 5 metrikli personel özet şeridi, kompakt vardiya seçici, 3 alt sekme (`İşe Al`, `Ekibim`, `Eğitim`) oluşturuldu.
  - `İşe Al` kartlarında `X / Y çalışan` ve günlük maaş, `Ekibim` altında toplu yükseltme + meslek filtresi + yenilenmiş kartlar, `Eğitim` ayrı görünümde sunuldu.
- [x] **Paket 5 — İstatistik Arayüzünü Yeniden Tasarla**
  - 3 alt sekme (`Genel`, `Finans`, `İşletme`) oluşturuldu.
  - `Genel`: 4 KPI özet kartı, son 7 oyun günü gelir-gider SVG grafiği (`dailyHistory`, maks 7 gün), canlı gelir grafiği ve araç koleksiyonu.
  - `Finans`: Gerçekleşen günlük gelir/gider yatay çubuk dağılımı + ayrı canlı dakikalık tahmin + yatırım kredisi.
  - `İşletme`: Müşteri, yakıt (tür bazlı dağılımla), personel, tesis performansı, yorumlar, JSON/CSV/özet dışa aktarma korundu.
- [x] **Paket 6 — Başarımları Ayrı Sekmeye Taşı**
  - Ana menüye kupa SVG ikonlu bağımsız `Başarımlar` sekmesi eklendi (bildirim rozeti buraya taşındı).
  - İlerleme özeti, `Tümü / Kazanılan / Kilitli` filtreleri, ölçülebilir görevlerde ilerleme çubukları, kazanılmış altın çerçeve ve kilitli sakin tasarım uygulandı.
- [x] **Paket 7 — Arabalar ve Araç Koleksiyonu Tasarımı**
  - Mevcut 61 araçlık atlas (`vehicle-gallery.webp`) ve 3D modeller korundu.
  - 3px çerçeve, 16px köşe yuvarlaklığı, keşfedilenlerde zümrüt yeşili çerçeve + üst rozet, keşfedilmemişlerde sakin nötr çerçeve uygulandı.
  - Fotoğraflar `width: 85%`, ortalanmış, kırpılmadan/esnetilmeden, etiket çakışmasız sunuldu; üst özet, ilerleme çubuğu, filtreler ve sayfalama yenilendi.
- [x] **Paket 8 — Kayıt Sistemi ve Geriye Uyumluluk**
  - POT6 tam uyumu (`dailyHistory` maks 7 gün, `achievementUnlockedAt`, `fuelLitersByType`, kategorili `DailyZReport`) sağlandı.
  - V1–V6 / POT2–POT6 eski kayıtların hatasız yüklenmesi ve Klasik/3D kayıt ayrımı korundu.
- [x] **Paket 9 — Testler ve Kalite Kontrolü**
  - `npx tsc --noEmit`: 0 hata.
  - `npm test`: 300/300 test geçti (`tests/logic.test.ts` + `tests/station3d.test.ts`).
  - Geçici dizin production build (`npx vite build --outDir .tmp-build-v12`, ardından silindi): 540 ms, 0 hata, `dist/` korunmuş durumda.
  - `node tests/vehicle-gallery.mjs`: `3d 390 PASS`, `3d 844 PASS`, `classic 1280 PASS`.
  - Kapsamlı Playwright doğrulaması (5 ekran boyutu: `1920x1080`, `1366x768`, `390x844`, `844x390`, `360x800` + açık/koyu tema): 0 taşma, 0 kırpılma, 0 `pageerror`, 0 `console.error`; ekran görüntüleri görsel olarak incelenip özet çubuğu/filtre/KPI delta cilaları yapılıp yeniden doğrulandı.
- [x] **Paket 10 — Sürüm Notları ve Teslim**
  - `PATCH_NOTES` içine `3D Beta v1.2 — Personel Yönetimi ve Arayüz Yenilemesi` Türkçe sürüm notları eklendi (Klasik `v23.0` geçmişine dokunulmadı).

## İlerleme Günlüğü

- **Hazırlık:** `main` dalı `origin/main` (`b5e7023`, `3D Beta v1.1.1`) ile fast-forward eşleştirildi (`npx tsc --noEmit` = 0, `npm test` = 295/295).
- **Paket 1–8:** Çekirdek ekonomi, 10 meslek seviye katsayıları, günlük maaş ve vardiya primi, kayıt uyumluluğu, 3D sahne tüketicileri, yeni Personel / İstatistik / Başarımlar / Araç Koleksiyonu arayüzleri ve CSS güncellemeleri tamamlandı.
- **Paket 9–10:** 5 yeni kapsamlı v1.2 birim test grubu eklendi (toplam 300/300 geçer), 1 TL yuvarlama farkı (`getFinanceSummary.shopIncomePerMin`) ve görsel incelemede tespit edilen özet çubuğu/filtre/delta biçimlendirmesi giderildi, `3D Beta v1.2` sürüm notları eklendi ve geçici production build + 5 viewport Playwright doğrulaması temiz geçti.
- **Bağımsız Denetim Düzeltmeleri (`v1-2-antigravity-duzeltme.md`):**
  1. **Gün içi finans verilerinin korunması (`dailyTracker`):** `SaveDataV6.dailyTracker` eklendi; `normalizeDailyTracker` (`config.ts`), `extractSaveData`/`normalizeSaveV6` (`saveSystem.ts`) ve `createRuntimeState` güncellendi; `buyPlacement.ts` rollback'i tüm `dailyTracker` kırılımlarını geri alacak şekilde güçlendirildi. Önceki ölçüm: kayıt/yükleme sonrası `staffSalaryExpense = 0`; düzeltme sonrası: `90 TL` ve tüm kırılımlar/kesirli tutarlar/yakıt türleri POT6 ve normal kayıtta korunuyor, gece yarısı raporu kontrol oyunuyla birebir eşleşiyor.
  2. **Klasik ekonominin korunması:** Kayıttan okunmayan güvenilir `runtimeMode: '3d' | 'classic'` (`main.ts` → `createRuntimeState` → `economy.ts` / `uiManager.ts`) eklendi; klasik modda `b5e7023` vardiya ücretleri (`0 / 3,5 / 5,0 TL/sn`), yorgunluk/enerji ve rol ekonomisi izole edilip korundu. Önceki ölçüm: klasik standart vardiyada `staffWagePerMin = 220 TL/dk` ve v1.2 maaşı kesiliyordu; düzeltme sonrası: standart `0 TL/dk`, yoğun mesai `210 TL/dk` (`315 TL/90sn`), çift vardiya `300 TL/dk` (`450 TL/90sn`), 3D v1.2 ayrı kayıtta yorgunluksuz devam ediyor.
  3. **Gece yarısı maaş ve prim dağılımı:** `stepEconomy` gece yarısı geçişinde `simDt`'yi `dtBeforeMidnight` ve `dtAfterMidnight` olarak (`BOUNDARY_EPS = 1e-9` tam sınır korumasıyla) bölüp önce eski gün maaş/primini işliyor, ardından `finalizeDailyZReport` kapatıp kalan süreyi yeni güne yazıyor. Önceki ölçüm: `23.99 + 0.25s` adımında `10.45 TL` ön giderli rapor `10 TL` kapanıp `0.25 TL` yeni güne yazılıyordu; düzeltme sonrası: eski güne `0.075 TL` (`10.525 → 11 TL`), yeni güne `0.175 TL`, tam sınırda `100%` eski güne işleniyor.
  - **Son Doğrulama:** `npx tsc --noEmit` = 0 hata; `npm test` = **303 / 303 PASS**; geçici production build (`.tmp-build-v12fix`, temizlendi) = 569 ms, `dist/` korundu; tarayıcıda varsayılan 3D + `?view=classic` ayrı kayıt ve kasa akışı + `tests/vehicle-gallery.mjs` + 5 ekran boyutu doğrulaması geçti.
