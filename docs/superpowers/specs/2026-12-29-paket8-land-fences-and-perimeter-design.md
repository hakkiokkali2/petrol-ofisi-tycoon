# Paket 8 Tasarım Dokümanı — Tek Tip İstasyon Zemini, İstasyon Sınırları ve Satılık Araziler

**Tarih:** 2026-12-29  
**Kapsam:** Beta 3D (`?view=3d`) — Paket 8 (Paket 8–11 Çevre & Atmosfer Yol Haritasının 1. Aşaması)  
**Seçilen Yaklaşım:** Yaklaşım A — Modern Türkiye Otoyol İstasyonu Çiti + Klasik Emlakçı Panosu

---

## 1. Amaç ve Neden?

Mevcut 3D sahnede:
- [grounds.js](../../../src/game/three/grounds.js) tüm harita içi parselleri (`x ∈ [-56..-6]` ve `[6..56]`) açık gri beton (`#c3c1b8`) ile kaplıyor;
- [pavement.js](../../../src/game/three/pavement.js) yalnızca aktif binaların etrafını koyu asfalt (`#747a7e`) ile kaplıyor;
- Sonuç olarak sahip olunan boş istasyon kısımları ile henüz satın alınmamış kilitli araziler (**Arka Arazi** ve **Doğu Kanadı**) birbirine karışan "koyu asfalt vs açık asfalt" yamaları gibi görünüyor.

**Hedeflenen oyuncu deneyimi:**
- **Sahip olunan istasyon:** Tek tip, temiz, çerçeveli bir akaryakıt istasyonu sahası (alçak beton bordür + kısa antrasit çevre duvarı içinde kesintisiz istasyon zemini).
- **Henüz satın alınmamış araziler:** Çevre doğasıyla bütünleşen doğal çimen/otluk, etrafı direkli tel örgü çitle çevrili gerçek bir ticari arsa ve ortasında tıklanabilir **"SATILIK ARSA"** emlakçı tabelası (gerçek fiyatı + Ofis seviye şartı + alınabilirlik durumu).
- Arazi satın alındığı anda çit, yabani çalılar ve emlakçı tabelası kalkar; yeni arsa anında istasyon zeminine eklenir ve istasyonun dış sınır duvarı yeni sınıra genişler.

---

## 2. Hedefler, Kapsam Dışı (Non-Goals) ve Anti-Hedefler

### Hedefler
1. Sahip olunan sahanın tamamı (bina boşlukları dahil) tek tip istasyon zemini olarak görünür; açık/koyu asfalt yaması kalmaz.
2. Kilitli **Arka Arazi** (`₺2.500.000`, Ofis Sv.3) ve **Doğu Kanadı** (`₺6.500.000`, Ofis Sv.4) doğal çimen + direkli tel örgü çit + yabani çalı/taş + 3D emlakçı tabelasıyla görselleştirilir.
3. Emlakçı tabelasına (veya çitli kilitli arsaya) tıklamak doğrudan mevcut UI satın alma kartını (`openRearLand` / `openEastWing`) açar.
4. Batı çıkış kapısı koridoru (`gate(-1, false) = [-8, -50]`) Arka Arazi kilitliyken bile 100% açık ve asfaltlı kalır; hiçbir araç çitten geçmez.
5. `layout3d.current.paint` kullanıcı boyamaları, bina beton önlükleri, yaya plazaları, yol çizgileri ve kapı zemin boyaları eksiksiz korunur.

### Kapsam Dışı (Sonraki Paketlere Bırakılanlar)
- Otoyol oto-korkulukları, yaklaşım levhaları, çoklu ağaç türleri ve ufuk tepeleri → **Paket 9**.
- 4 mevsim, 5 şube biyomu (`BIOMES`) ve yağmurda ıslak zemin parıltısı → **Paket 10**.
- Arazi açılış toz/parıltı animasyonu ve ek çevre sesleri → **Paket 11**.
- 3D'yi varsayılan giriş yapmak veya Vercel canlı yayınını değiştirmek (3D beta olarak `?view=3d` altında kalır).

### Anti-Hedefler (Kesinlikle Olmamalı)
- Yeni gerçek zamanlı `PointLight` / `SpotLight` veya bloom eklenmeyecek.
- `kit.js` sabit/canlı buffer kapasiteleri (`fixed [1800, 160, 400, 320]`, `live [3200, 320, 900, 420]`) değiştirilmeyecek ve `kit.js` içine yeni ağır çit geometrisi yığılmayacak (birleştirilmiş `BufferGeometry` kullanılacak).
- `world.js` ve `plots.js` içinde `roof(` fonksiyonu olmayacak.
- Paket 7 `clearance.js` / `network.js` araç açıklığı kuralları zayıflatılmayacak.
- POT6 kayıt şeması veya 2D Phaser oyunu etkilenmeyecek.

---

## 3. Değerlendirilen Yaklaşımlar ve Seçim

| Yaklaşım | Özet | Artıları | Eksileri |
|---|---|---|---|
| **A — Modern İstasyon Sınırı + Klasik Emlakçı Panosu *(Seçilen)*** | Sahip olunan alanda beton bordür + kısa antrasit çevre duvarı; kilitli arazilerde doğal çimen, direkli tel örgü çit, yabani çalı/taş ve büyük tıklanabilir "SATILIK ARSA" tabelası. | Oyunun gerçekçi Türkiye istasyonu kimliğine tam uyar; tek birleştirilmiş mesh ile çok düşük GPU maliyeti; arazi alınca görsel dönüşüm çok tatmin edici. | Tel örgü yakın kamerada stilize ince kafes şeritleri olarak görünür. |
| **B — Şantiye / Bariyer Stili** | Kilitli arazilerde hafriyat toprağı, sarı-siyah bariyerler ve şantiye panosu. | İnşaat beklentisini vurgular. | İstenen "çimen + çit + emlakçı tabelası" doğal arsa hissinden uzaklaşır. |
| **C — Minimal Ahşap Çit** | İstasyon dış duvarı olmadan yalnızca alçak ahşap çit ve küçük tabela. | En az parça. | İstasyon asfaltı çimenle sert çizgi hâlinde kesilir; çevre düzenlemesi zayıf kalır. |

---

## 4. Teknik Tasarım

### 4.1 Kesin Alan Sınırları ve Trafik Güvenliği (Kritik Kısıt)

Mevcut [layout.ts](../../../src/game/three/layout.ts) ve [network.js](../../../src/game/three/network.js) koordinatları incelendiğinde:
- Batı giriş kapısı `gate(-1, true) = [-8, +50]`, **batı çıkış kapısı `gate(-1, false) = [-8, -50]`**.
- Doğu giriş kapısı `gate(+1, true) = [+8, -40]`, doğu çıkış kapısı `gate(+1, false) = [+8, +40]`.

Batı çıkışından giden araçlar `x ∈ [-13, -6], z ∈ [-52, -34]` koridorunu kullandığı için Arka Arazi'nin çitli bölgesi çıkış yolundan temiz biçimde ayrılır:

| Bölge | Koşul | Dünya Koordinat Sınırı | Zemin Türü |
|---|---|---|---|
| **Batı Sahip Olunan Saha** | Her zaman | `x ∈ [-56, -6], z ∈ [-34, +52]` + batı çıkış koridoru `x ∈ [-14, -6], z ∈ [-52, -34]` | Tek tip istasyon asfaltı (`y = 0.066`) |
| **Arka Arazi (Kilitli)** | `!state.rearLandUnlocked` | `x ∈ [-56, -14], z ∈ [-52, -34]` (`42 × 18 m`) | Doğal çimen (`y = 0.04`) + çit + emlakçı tabelası |
| **Arka Arazi (Açık)** | `state.rearLandUnlocked` | `x ∈ [-56, -6], z ∈ [-52, +52]` (tamamı birleşir) | Tek tip istasyon asfaltı (`y = 0.066`) |
| **Doğu Sahip Olunan Saha** | Her zaman | `x ∈ [6, 38], z ∈ [-42, +42]` | Tek tip istasyon asfaltı (`y = 0.066`) |
| **Doğu Kanadı (Kilitli)** | `!state.eastWingUnlocked` | `x ∈ [38, 56], z ∈ [-42, +42]` (`18 × 84 m`) | Doğal çimen (`y = 0.04`) + çit + emlakçı tabelası |
| **Doğu Kanadı (Açık)** | `state.eastWingUnlocked` | `x ∈ [6, 56], z ∈ [-42, +42]` (tamamı birleşir) | Tek tip istasyon asfaltı (`y = 0.066`) |

*Not:* Düzenleme modunda (`validatePlan` / `editLayer.js`) kilitli inşaat sınırları (`rearLand: z < -34`, `eastWing: x > 38`) aynı kalır; batı çıkış koridoru (`x ∈ [-14, -6], z ∈ [-52, -34]`) zaten otoyol çıkış trafiği için ayrıldığından üstüne kilitliyken bina koyulamaz ama araçlar kesintisiz geçer.

### 4.2 Zemin ve Y-Katman Disiplini (Sıfır Z-Fighting)

Mevcut katman bütçesi birebir korunur:
- `0.040`: Taban zemin ([grounds.js](../../../src/game/three/grounds.js)) — kilitli hücreler doğal çevre çimen tonu (`#7ea95e` / hafif ton varyasyonlu), sahip olunan boyasız hücreler istasyon taban tonu (`#747a7e` uyumlu), kullanıcı `paint[key]` hücreleri kendi rengi.
- `0.054`: Kilitli araziler içindeki çok hafif toprak/ot yama detayları (`landParcels.js`, yalnızca kilitliyken görünür).
- `0.066`: Tek tip sahip olunan istasyon asfaltı ([pavement.js](../../../src/game/three/pavement.js)) — tüm sahip olunan bölgeyi tek parça kapsar, kilitli arazileri (`rearLand` / `eastWing`), bina maskelerini ve kullanıcı boyamalarını (`holes`) tam dikdörtgen olarak dışarıda bırakır.
- `0.068`: Bina servis önlükleri (`COL_APRON`).
- `0.070`: Yaya plazaları (`COL_PLAZA`).
- `0.078–0.080`: Oto yıkama ıslak iz / drenaj.
- `0.085`: Durma çizgileri, yaya geçitleri, servis sınırları ve kapı zemin boyaları (`GİRİŞ`/`ÇIKIŞ`).
- `0.090`: Gece ışık havuzları & far konileri (`nightEffects.js`).
- `0.095`: Araç ve insan gölgeleri.
- `0.105–0.230`: Düzenleme modu overlay katmanları (`editLayer.js`).

### 4.3 Yeni Modül: `src/game/three/landParcels.js`

Tek sorumluluklu, `dispose()` destekli, `createLightingHub()` ile uyumlu ve headless Node testlerinde (`document` yokken) güvenli çalışan yeni bir çevre/arazi kontrolcüsü:

1. **İstasyon Dış Çevre Bordürü ve Kısa Duvarı (`perimeterMesh`):**
   - Sahip olunan sahanın dış kenarlarını çevreler (otoyol kenarı `|x| = 6` ve 4 kapı açıklığı hariç):
     - Batı dış kenar (`x = -56.25`), güney kenar (`z = +52.25`), kuzey kenar (Arka Arazi kilitliyken `x ∈ [-56, -14]` boyunca `z = -34.15` ve çıkış koridoru boyunca `x = -14.15`, `z ∈ [-52, -34]`; Arka Arazi açılınca düz `z = -52.25`!).
     - Doğu güney/kuzey kenar (`z = ±42.25`) ve doğu dış kenar (Doğu Kanadı kilitliyken `x = 38.15`; açılınca `x = 56.25`!).
   - Görsel tasarım: Açık beton bordür kaidesi (`h = 0.22 m`) + kısa modern antrasit/taş bahçe duvarı (`h = 0.68 m`) + `6 m` aralıklı köşe/hat babaları — tamamı **tek birleştirilmiş `BufferGeometry`** (1 draw call).
   - Yalnızca `rearLandUnlocked` veya `eastWingUnlocked` değiştiğinde yeniden üretilir; eski geometri hemen `dispose()` edilir.

2. **Kilitli Satılık Arazi Grupları (`rearLand`, `eastWing`):**
   - Her biri tek `THREE.Group` içinde:
     - **Direkli Tel Örgü Çit:** `3.5 m` aralıkla galvaniz/koyu metal direkler (`h = 1.48 m`), üst-orta-alt yatay kayıtlar ve çapraz/dikey ince tel kafes şeritleri (hepsi tek birleştirilmiş `BufferGeometry`, 1 draw call). İstasyon bakan cephede çift kanatlı kapalı arazi kapısı detayı.
     - **Doğal Boş Arsa Dokusu:** Kilitli çimen içinde birkaç alçak yabani çalı öbeği, 3–4 küçük doğal kaya ve yumuşak toprak yaması (tamamı statik gruba dahil; arazi alınınca tek `group.visible = false` ile kaybolur).
     - **3D "SATILIK ARSA" Emlakçı Tabelası:**
       - Konum & yön:
         - Arka Arazi: `x = -35, z = -43`, izometrik kameraya dönük (`yaw ≈ +0.42 rad`).
         - Doğu Kanadı: `x = 47, z = 0`, izometrik kameraya dönük (`yaw ≈ -0.65 rad`).
       - Yapı: İki koyu çelik destek ayağı (`h = 3.2 m`) + çerçeveli çift yüzlü/ön yüzlü pano (`5.8 × 3.2 m` Arka Arazi, `6.4 × 3.5 m` Doğu Kanadı).
       - Dinamik `CanvasTexture` (`512 × 288`, headless ortamda `DataTexture` fallback):
         - Üst bant (kırmızı/lacivert emlak şeridi): **`SATILIK ARSA`**
         - Başlık: **`ARKA ARAZİ`** / **`DOĞU KANADI`**
         - Fiyat: **`₺2.500.000`** / **`₺6.500.000`** (`REAR_LAND_COST` / `EAST_WING_UNLOCK_COST` sabitlerinden okunur)
         - Alt durum rozeti (yalnızca durum değişince yeniden boyanır):
           - Ofis seviyesi yetersiz: amber rozet **`OFİS SV.3 GEREKLİ`** / **`OFİS SV.4 GEREKLİ`**
           - Ofis yeterli, nakit yetersiz: lacivert rozet **`SATIN ALMAK İÇİN TIKLA`**
           - Ofis yeterli ve nakit yeterli (veya God Mode): yeşil rozet **`✓ HEMEN SATIN AL`**
       - Gece aydınlatması: `updateNightLight(dusk, quality)` ile `dusk <= 0.02` iken `emissiveIntensity = 0`, gece yumuşak okunabilir (`0.52 * dusk`), sıfır `PointLight`.

### 4.4 `world.js`, `view.js` ve `grounds.js` Entegrasyonu
- [world.js](../../../src/game/three/world.js): `landParcels = createLandParcels(scene)` oluşturulur, `lightingHub.register(landParcels)` ile merkezi gece aydınlatmasına bağlanır ve döndürülür.
- [grounds.js](../../../src/game/three/grounds.js): `paint(paintMap, state)` artık isteğe bağlı `state` alır; kilitli hücrelerde (Arka Arazi `x <= -14 && z <= -34`, Doğu Kanadı `x >= 38`) doğal çimen tonu, sahip olunan boyasız hücrelerde asfaltla uyumlu koyu-nötr istasyon tabanı verir (`state` verilmezse geriye dönük tam uyumluluk korunur).
- [pavement.js](../../../src/game/three/pavement.js):
  - `sig` içine `rearLandUnlocked` ve `eastWingUnlocked` eklenir.
  - Asfalt alanı artık `edge` tahmini yerine **sahip olunan gerçek saha sınırlarını** kapsar (böylece sahip olunan tarafta boş alanlar da tek tip istasyon asfaltı olur; kilitli araziler ise hiç asfaltlanmaz).
- [view.js](../../../src/game/three/view.js):
  - `mapKey` değişiminde, ilk kurulumda, `commitLayout` ve `refreshLayout` çağrılarında `paint(current?.paint ?? {}, state)`, `pavement.rebuild(...)` ve `landParcels.sync(state)` güncellenir.
  - `update()` içinde nakit / ofis seviyesi değişiminde (hafif anahtar kontrolüyle) `landParcels.sync(state)` yalnızca tabela durum rozeti değiştiğinde `CanvasTexture` yeniler (kare başına 0 tahsis).
  - Tıklama (raycast) zincirinin sonuna (aktif pompa/bina/dekorasyonlardan sonra) kilitli arsa emlakçı tabelası & çit alanı tıklaması eklenir → `panel({ openRearLand: true })` veya `panel({ openEastWing: true })` yayınlar (`editing3d` modunda devre dışı).
  - `diagnostics().effects` içine `landParcels: landParcels.stats()` eklenir.

---

## 5. Geliştirici Kontrolü (Builder Check — Kendimizden Öz-Denetim)

Tasarımı uygulayıcı gözüyle denetlediğimde netleştirilen 4 kritik karar:
1. **God Mode / Nakit Yeterliliği:** `isGodMode(state)` veya `state.cash >= cost` ise ve Ofis seviyesi yeterliyse tabela rozeti yeşil **`✓ HEMEN SATIN AL`** gösterir.
2. **Düzenleme Modu Görünürlüğü:** Düzenleme modunda çit ve emlakçı tabelası yerinde kalır (oyuncuya kilitli alanı fiziksel olarak da net gösterir); kırmızı kilitli grid çizgileri (`y = 0.11`) çimenin (`0.04`) ve toprak yamalarının (`0.054`) üzerinde temizce görünür.
3. **Mevcut Test Uyumluluğu:** `pavement.js` Paket 6B #13 (kullanıcı boyaması önceliği), #14–#15 (yerleşim değişiminde dispose), #17 (maksimum stres) ve Paket 7 (araç açıklığı) testlerinin tamamı korunacak; `grounds.js` `paint(paintMap)` tek parametreli çağrılarda eski davranışını bozmayacak.
4. **Bellek / GPU Güvenliği:** Kilitli arsa açılıp kapandığında `perimeterMesh` geometrisi `dispose()` edilecek; tabela dokusu yalnızca metin/durum gerçekten değiştiğinde güncellenecek; `dispose()` çağrısı tüm geometri, materyal ve dokuları eksiksiz temizleyecek.

---

## 6. Doğrulama Planı

Uygulama sonrasında:
- Yeni Paket 8 regresyon testleri ([tests/station3d.test.ts](../../../tests/station3d.test.ts)):
  1. Sahip olunan alan tek tip asfalt, kilitli Arka Arazi ve Doğu Kanadı doğal çimen + görünür çit/tabela; satın alınınca çit/tabela kapanıp asfalt genişliyor.
  2. Batı çıkış koridoru (`x ∈ [-14, -6], z ∈ [-52, -34]`) Arka Arazi kilitliyken bile çitsiz ve açık kalıyor; araç çıkış rotasıyla sıfır çakışma.
  3. Emlakçı tabelası dinamik durum geçişleri (`Ofis Sv.3 Gerekli` → `Satın Almak İçin Tıkla` → `Hemen Satın Al`), gündüz `emissiveIntensity === 0`, gece yumuşak okunabilirlik, sıfır `PointLight`/`SpotLight`.
  4. Tekrarlı kilit/açma döngüsünde GPU geometri `dispose()` doğrulaması (0 sızıntı) ve `layout3d.current.paint` önceliği + POT6 uyumluluğu.
- `npx tsc --noEmit`, `npm test`, `npm run build` ve canlı `http://127.0.0.1:5183/?view=3d` üzerinde sıfır konsol/WebGL hatası + tıklama doğrulaması.
