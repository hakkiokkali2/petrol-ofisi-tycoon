import {
  iconSvg,
} from '../../assets/svgIcons';
import {
  BRAND_COLOR_IDS,
  BRAND_COLOR_THEMES,
  FLAG_STYLES,
  PATCH_NOTES,
  getBrandColorTheme,
} from '../../core/config';
import {
  isGodMode,
} from '../../core/economy';
import {
  escapeHtml,
  formatTL,
} from '../../core/format';
import { type TabRenderContext, getAppearanceCost, renderFlagPreviewSvg } from './shared';

export function buildSettingsTab(ctx: TabRenderContext): string {
  const releases = PATCH_NOTES;
  const currentVersion = releases[0].version;
  const st = ctx.state.settings;
  const god = isGodMode(ctx.state);
  const color = ctx.appearanceDraft?.color ?? ctx.state.brandColor;
  const { primaryHex: brandHex, accentHex } = getBrandColorTheme(color);
  const activeFlagStyle = ctx.appearanceDraft?.flag ?? st.flagStyle ?? 'classic';
  const price = getAppearanceCost(ctx.state, color);
  const changed = color !== ctx.state.brandColor || activeFlagStyle !== (st.flagStyle ?? 'classic');
  const volPct = Math.round(st.soundVolume * 100);
  const ambPct = Math.round(st.ambientVolume * 100);
  const osSchemeLabel = ctx.darkMediaQuery?.matches ? 'Karanlık' : 'Açık';

  const seg = <T extends string | number>(
    action: string,
    current: T,
    options: { val: T; label: string }[]
  ): string => `
    <div class="seg-group">
      ${options
        .map(
          (o) => `
        <button type="button" class="seg-btn ${current === o.val ? 'is-active' : ''}" data-action="${action}" data-val="${o.val}" aria-pressed="${current === o.val ? 'true' : 'false'}">
          ${o.label}
        </button>
      `
        )
        .join('')}
    </div>
  `;

  const unlockedBrands = Array.isArray(ctx.state.unlockedBrandColors)
    ? ctx.state.unlockedBrandColors
    : ['crimson'];
  const brandColorButtonsHtml = BRAND_COLOR_IDS.map((colorId) => {
    const theme = BRAND_COLOR_THEMES[colorId];
    const isActive = color === colorId;
    const isUnlocked = unlockedBrands.includes(colorId) || theme.cost <= 0;
    const statusText = (isActive ? '✓ ' : '') + (isUnlocked ? 'Sahip' : 'Kilitli · ' + formatTL(theme.cost));
    return `
      <button
        type="button"
        class="brand-swatch-btn ${isActive ? 'is-active' : ''} "
        data-action="select-brand-color"
        data-brand-color="${colorId}"
        aria-pressed="${isActive ? 'true' : 'false'}"

        style="--swatch-color:${theme.primaryHex}"
      >
        <span class="brand-swatch-dot" style="background:linear-gradient(120deg,${theme.primaryHex} 60%,${theme.accentHex} 60%)" aria-hidden="true"></span>
        <span class="brand-swatch-meta">
          <span class="brand-swatch-name">${escapeHtml(theme.name)}</span>
          <span class="brand-swatch-status">${escapeHtml(statusText)}</span>
        </span>
      </button>
    `;
  }).join('');

  const archiveRows = `
      <details class="release-archive" data-card-id="settings-patch-notes">
        <summary>${iconSvg('clipboard', 17)} Güncelleme Notları <small>${escapeHtml(currentVersion)}</small></summary>
        ${releases.map(entry => `
          <details class="release-row">
            <summary><strong>${escapeHtml(entry.version)}</strong><span>${escapeHtml(entry.date)}</span></summary>
            <h4>${escapeHtml(entry.title)}</h4>
            <ul>${entry.items.map(item => '<li>' + escapeHtml(item) + '</li>').join('')}</ul>
          </details>`).join('')}
      </details>
  `;
  const testModeRows = `
      <div class="setting-row god-mode-card ${god ? 'is-active' : ''}" data-card-id="settings-god-mode">
        <div class="setting-info">
          <h3 class="setting-heading-icon">
            ${iconSvg('crown', 17)}
            <span>God Mode (Test Modu)</span>
            ${god ? '<span class="god-mode-inline-pill">AKTİF</span>' : ''}
          </h3>
          <p>Sınırsız para, sınırsız yakıt ve tüm Ofis/Arka Arazi kilitlerini açar. Kapatınca normal ekonomi devam eder.</p>
        </div>
        <button type="button" class="toggle-btn god-toggle-btn ${god ? 'is-on' : ''}" data-action="toggle-god-mode" aria-pressed="${god ? 'true' : 'false'}">
          ${god ? 'Açık' : 'Kapalı'}
        </button>
      </div>
  `;
  const themeRows = `
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('contrast', 17)}<span>Arayüz teması</span></h3>
          <p>Göz yormayan açık veya karanlık tema seçimi (Sistem: ${osSchemeLabel})</p>
        </div>
        ${seg('set-theme', st.themeMode, [
          { val: 'light', label: 'Açık' },
          { val: 'dark', label: 'Karanlık' },
          { val: 'system', label: `Sistem (${osSchemeLabel})` },
        ])}
      </div>
      <div class="setting-row setting-col" data-card-id="settings-brand-color">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('sparkle', 17)}<span>İstasyon Rengi</span></h3>
          <p>Kilitli renkleri önizleyebilir, ücretini bir kez ödeyerek açabilirsin.</p>
        </div>
        <div class="brand-color-grid" role="group" aria-label="İstasyon Marka Rengi">
          ${brandColorButtonsHtml}
        </div>
      </div>
      <div class="setting-row setting-col" data-card-id="settings-flag-style">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('target', 17)}<span>Bayrak &amp; Logo Stili</span></h3>
          <p>İstasyon direk bayrakları ve kurumsal desen tercihini seç</p>
        </div>
        <div class="flag-style-grid" role="group" aria-label="Bayrak ve Logo Stili">
          ${FLAG_STYLES.map((f) => {
            const isActive = activeFlagStyle === f.id;
            return `
              <button
                type="button"
                class="flag-style-btn ${isActive ? 'is-active' : ''}"
                data-action="set-flag-style"
                data-val="${f.id}"
                aria-pressed="${isActive ? 'true' : 'false'}"
                title="${escapeHtml(f.desc)}"
                style="--flag-accent:${brandHex}"
              >
                ${renderFlagPreviewSvg(f.id, brandHex)}
                <span class="flag-style-label">${isActive ? '✓ ' : ''}${escapeHtml(f.label)}</span>
                ${'<small>' + escapeHtml(f.desc) + '</small>'}
              </button>
            `;
          }).join('')}
        </div>
        ${`
          <div class="appearance-preview">
            <svg viewBox="0 0 140 72" width="140" role="img" aria-label="Pompa ve tabela önizlemesi">
              <path d="M21 57V12h58v45M115 58V16" stroke="#64748b" stroke-width="6" fill="none"/>
              <path d="M60 32q11 0 8 13t-8 3" fill="none" stroke="#334155" stroke-width="3"/>
              <path fill="${brandHex}" d="M4 5h92v12H4zM36 24h24v34H36zM98 9h34v39H98z"/>
              <path fill="${accentHex}" d="M4 12h92v5H4zM36 42h24v16H36zM98 36h34v12H98z"/>
              <path fill="white" d="M40 28h16v10H40zM102 17h26v4h-26zM102 25h26v4h-26z"/>
              <path stroke="#94a3b8" stroke-width="4" d="M6 59H135"/>
            </svg>
            ${renderFlagPreviewSvg(activeFlagStyle, brandHex)}
          </div>
          <div class="setting-actions">
            <button type="button" class="btn btn-secondary" data-action="cancel-appearance">Vazgeç</button>
            <button type="button" class="btn btn-primary" data-action="apply-appearance"
              ${!changed || price > ctx.state.cash ? 'disabled' : ''}>
              ${price > ctx.state.cash ? 'Yetersiz bakiye' : 'Uygula'} · ${price ? formatTL(price) : 'Ücretsiz'}
            </button>
          </div>`}
      </div>
  `;
  const lightRows = `
      <div class="setting-row setting-col" data-card-id="settings-night-light-tone">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('lightbulb', 17)}<span>Gece Aydınlatma Tonu</span></h3>
          <p>Sokak lambaları ve gece pompa ışıklarının rengini seç</p>
        </div>
        ${seg('set-night-light-tone', st.nightLightTone ?? 'warm', [
          { val: 'warm', label: 'Sıcak Sarı' },
          { val: 'cool', label: 'Soğuk LED' },
        ])}
      </div>
  `;
  const accessRows = `
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('typeSize', 17)}<span>Yazı Boyutu</span></h3>
          <p>Okunabilirliği artırmak için arayüz metin ölçeğini büyüt</p>
        </div>
        ${seg('set-font-size', st.fontSize, [
          { val: 'normal', label: 'Normal' },
          { val: 'large', label: 'Büyük' },
        ])}
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('eye', 17)}<span>Renk Körü Güvenli Mod</span></h3>
          <p>Yakıt barları ve borsa göstergelerine şekil ve etiket ekler</p>
        </div>
        <button type="button" class="toggle-btn ${st.colorBlindSafe ? 'is-on' : ''}" data-action="toggle-cb-safe" aria-pressed="${st.colorBlindSafe ? 'true' : 'false'}">
          ${st.colorBlindSafe ? 'Açık' : 'Kapalı'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3>Sarsıntı &amp; Hareketi Azalt</h3>
          <p>Kamera sarsıntısı ve sıçrama animasyonlarını kapatır</p>
        </div>
        <button type="button" class="toggle-btn ${st.reduceMotion ? 'is-on' : ''}" data-action="toggle-motion-setting" aria-pressed="${st.reduceMotion ? 'true' : 'false'}">
          ${st.reduceMotion ? 'Açık' : 'Kapalı'}
        </button>
      </div>
  `;
  const soundRows = `
      <div class="setting-row">
        <div class="setting-info">
          <h3>Ses Efektleri</h3>
          <p>Yumuşak sentezlenmiş kasa, dolum ve tanker sesleri</p>
        </div>
        <button type="button" class="toggle-btn ${st.soundEnabled ? 'is-on' : ''}" data-action="toggle-sound-setting" aria-pressed="${st.soundEnabled ? 'true' : 'false'}">
          ${st.soundEnabled ? 'Açık' : 'Kapalı'}
        </button>
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3>Efekt Sesi (SFX)</h3>
          <p id="settings-volume-val">%${volPct}</p>
        </div>
        <input
          id="settings-volume-slider"
          class="volume-slider"
          type="range"
          min="0"
          max="100"
          value="${volPct}"
          style="--attr-min:0;--attr-max:100;--control-value:${volPct}"
          aria-label="Efekt sesi (SFX)"
          aria-valuetext="%${volPct}"
        />
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3>Ortam Ambiyansı</h3>
          <p id="settings-ambient-val">%${ambPct}</p>
        </div>
        <input
          id="settings-ambient-slider"
          class="volume-slider"
          type="range"
          min="0"
          max="100"
          value="${ambPct}"
          style="--attr-min:0;--attr-max:100;--control-value:${ambPct}"
          aria-label="Ortam ambiyansı seviyesi"
          aria-valuetext="%${ambPct}"
        />
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('vibrate', 17)}<span>Dokunsal Titreşim</span></h3>
          <p>Desteklenen cihazlarda dokunma ve etkileşim geri bildirimi</p>
        </div>
        <button type="button" class="toggle-btn ${st.hapticsEnabled ? 'is-on' : ''}" data-action="toggle-haptics-setting" aria-pressed="${st.hapticsEnabled ? 'true' : 'false'}">
          ${st.hapticsEnabled ? 'Açık' : 'Kapalı'}
        </button>
      </div>
  `;
  const graphicsRows = `
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('gauge', 17)}<span>Kare Hızı (FPS)</span></h3>
          <p>Ekran tazeleme hedefi ve akıcılık tercihi</p>
        </div>
        ${seg('set-fps-mode', st.fpsMode, [
          { val: 'auto', label: 'Otomatik' },
          { val: '60', label: '60 FPS' },
          { val: '120', label: '120 Hz' },
        ])}
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('battery', 17)}<span>Otomatik Kalite (Pil/Isı)</span></h3>
          <p>Kare hızı düşerse efekt yoğunluğunu otomatik dengeler</p>
        </div>
        <button type="button" class="toggle-btn ${st.autoQuality ? 'is-on' : ''}" data-action="toggle-auto-quality" aria-pressed="${st.autoQuality ? 'true' : 'false'}">
          ${st.autoQuality ? 'Açık' : 'Kapalı'}
        </button>
      </div>
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>Görsel Kalite &amp; Pil Optimizasyonu</h3>
          <p>Tablet sıcaklığı ve pil ömrü için efekt yoğunluğu</p>
        </div>
        ${seg('set-quality', st.quality, [
          { val: 'high', label: 'Yüksek' },
          { val: 'balanced', label: 'Dengeli' },
          { val: 'battery', label: 'Pil Tasarrufu' },
        ])}
      </div>
  `;
  const generalRows = `
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>Gündüz / Gece Döngüsü</h3>
          <p>Otomatik 24 saat döngü veya sabit zaman kilidi</p>
        </div>
        ${seg('set-timelock', st.timeLock, [
          { val: 'auto', label: 'Otomatik' },
          { val: 'day', label: 'Gündüz' },
          { val: 'night', label: 'Gece' },
        ])}
      </div>
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>Hava Durumu</h3>
          <p>Dinamik hava geçişi veya manuel yağmur/güneş seçimi</p>
        </div>
        ${seg('set-weather', st.weatherMode, [
          { val: 'auto', label: 'Otomatik' },
          { val: 'sunny', label: 'Güneşli' },
          { val: 'rain', label: 'Yağmurlu' },
        ])}
      </div>
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>Oyun Hızı</h3>
          <p>Simülasyon ve trafik akış çarpanı</p>
        </div>
        ${seg('set-speed', st.gameSpeed, [
          { val: 1, label: '1x Normal' },
          { val: 1.5, label: '1.5x Hızlı' },
        ])}
      </div>
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('phoneRotate', 16)}<span>Ekran Düzeni</span></h3>
          <p>Tablet yatay çift sütun görünümü veya dikey yerleşim kilidi</p>
        </div>
        ${seg('set-orientation', st.orientationMode, [
          { val: 'auto', label: 'Otomatik' },
          { val: 'portrait', label: 'Dikey Kilitle' },
        ])}
      </div>
      <div class="setting-row">
        <div class="setting-info">
          <h3 class="setting-heading-icon">${iconSvg('lightbulb', 16)}<span>Hızlı Başlangıç İpuçları</span></h3>
          <p>Sahnedeki 3 adımlı etkileşim rehberini yeniden başlat</p>
        </div>
        <button type="button" class="btn btn-secondary" data-action="replay-ftue">
          Tekrar Göster
        </button>
      </div>
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>İstasyon Tabelası Adı</h3>
          <p>Sahnedeki ana kanopi tabelası anında değişir</p>
        </div>
        <div class="rename-row">
          <input
            id="settings-station-name"
            class="text-input"
            type="text"
            maxlength="24"
            value="${escapeHtml(ctx.state.stationName)}"
            aria-label="İstasyon adı"
          />
          <button type="button" class="btn btn-gold" data-action="save-station-name">Kaydet</button>
        </div>
      </div>
  `;
  const backupRows = `
      <div class="setting-row setting-col">
        <div class="setting-info">
          <h3>Kayıt Yedekleme</h3>
          <p>İlerlemeni POT6 (POT5/POT4/POT3/POT2 uyumlu) kayıt koduyla kopyala veya başka cihazdan yükle</p>
        </div>
        <div class="backup-actions">
          <button type="button" class="btn btn-secondary" data-action="export-save-code">
            ${iconSvg('copy', 17)}
            <span>Kayıt Kodu Kopyala</span>
          </button>
          <button type="button" class="btn btn-secondary" data-action="open-import-dialog">
            ${iconSvg('upload', 17)}
            <span>Kayıt Kodu Yükle</span>
          </button>
        </div>
      </div>

      <div class="setting-actions">
        <button type="button" class="btn btn-secondary" data-action="manual-save">
          ${iconSvg('save', 17)}
          <span>Şimdi Kaydet</span>
        </button>
        <button type="button" class="btn btn-danger" data-action="reset-save">
          ${iconSvg('refresh', 17)}
          <span>Kaydı Sıfırla</span>
        </button>
      </div>
  `;
  const section = (id: string, title: string, content: string, open = false) => `
    <details data-settings-group="${id}" ${open ? 'open' : ''}>
      <summary>${title}</summary>
      <div class="settings-list">${content}</div>
    </details>`;
  const rows = [
    section('general', 'Genel', generalRows + testModeRows, true),
    section('appearance', 'Görünüm', themeRows + lightRows),
    section('sound', 'Ses ve titreşim', soundRows),
    section('graphics', 'Grafik ve performans', graphicsRows),
    section('accessibility', 'Erişilebilirlik', accessRows),
    section('save', 'Kayıt ve sürüm bilgileri', backupRows + archiveRows, true),
  ];
  return `<div class="panel-section settings-list">${rows.join('')}</div>`;
}
