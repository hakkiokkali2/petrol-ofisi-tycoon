import { iconSvg } from '../assets/svgIcons';
import { PATCH_NOTES } from '../core/config';
import { escapeHtml } from '../core/format';

const groups = [
  { id: 'audio', label: 'Ses', icon: 'volumeOn' },
  { id: 'display', label: 'Görüntü', icon: 'contrast' },
  { id: 'game', label: 'Oyun', icon: 'pump' },
  { id: 'custom', label: 'Kişiselleştirme', icon: 'sparkles' },
  { id: 'save', label: 'Kayıt', icon: 'save' },
  { id: 'notes', label: 'Güncelleme Notları', icon: 'clipboard' },
] as const;

// Use the controls' stable action names so translated labels and row order can change.
const controlGroups: Record<string, string> = {
  'toggle-sound-setting': 'audio',
  'settings-volume-slider': 'audio',
  'settings-ambient-slider': 'audio',
  'toggle-haptics-setting': 'audio',
  'set-theme': 'display',
  'set-font-size': 'display',
  'toggle-cb-safe': 'display',
  'toggle-motion-setting': 'display',
  'set-fps-mode': 'display',
  'toggle-auto-quality': 'display',
  'set-quality': 'display',
  'set-orientation': 'display',
  'select-brand-color': 'custom',
  'set-flag-style': 'custom',
  'set-festival-theme': 'custom',
  'night-brightness':'custom', 'set-night-light-tone': 'custom',
  'save-station-name': 'custom',
  'manual-save': 'save',
  'export-save-code': 'save',
};

function renderGroup(page: string, html: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;
  const list = template.content.querySelector('.settings-list')!;
  for (const row of Array.from(list.children)) {
    const action = row.querySelector<HTMLElement>('[data-action]')?.dataset.action;
    const key = action ?? row.querySelector('input')?.id ?? '';
    if ((controlGroups[key] ?? 'game') !== page) row.remove();
  }
  return list.outerHTML;
}

const versions = new Intl.Collator('tr', { numeric: true });
const archive = [...PATCH_NOTES].sort((a, b) => versions.compare(b.version, a.version));
const byVersion = new Map(archive.map(entry => [entry.version, entry]));

export function versionLabel(version: string): string {
  return version.replace(/^v(\d+)\.0$/i, 'v$1').replace(/^v/i, 'V.');
}

function row(id: string, label: string, icon?: string): string {
  return `<button type="button" class="settings-link" data-action="settings-page" data-page="${escapeHtml(id)}">
    ${icon ? iconSvg(icon, 20) : ''}<span>${escapeHtml(label)}</span><span aria-hidden="true">›</span>
  </button>`;
}

export class SettingsPages {
  private current = 'menu';
  private focusPage = '';

  get page(): string { return this.current; }

  get title(): string {
    if (this.current === 'menu') return 'Ayarlar';
    return groups.find(group => group.id === this.current)?.label ?? versionLabel(this.current);
  }

  get backLabel(): string {
    if (this.current === 'menu') return '';
    return byVersion.has(this.current) ? 'Güncelleme Notları' : 'Ayarlar';
  }

  open(page?: string): boolean {
    if (!page) return false;
    const valid = this.current === 'menu'
      ? groups.some(group => group.id === page)
      : this.current === 'notes' && byVersion.has(page);
    if (!valid) return false;
    this.current = page;
    this.focusPage = '';
    return true;
  }

  back(): boolean {
    if (this.current === 'menu') return false;
    this.focusPage = this.current;
    this.current = byVersion.has(this.current) ? 'notes' : 'menu';
    return true;
  }

  restoreFocus(content: HTMLElement): void {
    if (!this.focusPage) return;
    content.querySelector<HTMLElement>(`[data-page="${this.focusPage}"]`)?.focus({ preventScroll: true });
    this.focusPage = '';
  }

  reset(): void {
    this.current = 'menu';
    this.focusPage = '';
  }

  render(buildControls: () => string): string {
    if (this.current === 'menu') {
      return `<nav class="settings-menu" aria-label="Ayarlar">
        ${groups.map(group => row(group.id, group.label, group.icon)).join('')}
      </nav>`;
    }
    if (this.current === 'notes') {
      return `<nav class="settings-menu settings-archive" aria-label="Sürümler">
        ${archive.map(note => row(note.version, versionLabel(note.version))).join('')}
      </nav>`;
    }
    const note = byVersion.get(this.current);
    if (!note) return renderGroup(this.current, buildControls());
    return `<article class="patch-note-entry settings-release" tabindex="-1">
      <div class="patch-note-date">${escapeHtml(note.date)}</div>
      <h3 class="patch-note-title">${escapeHtml(note.title)}</h3>
      <ul class="patch-note-items">
        ${note.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    </article>`;
  }
}
