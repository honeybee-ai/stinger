import { StingerElement } from './base.js';

/**
 * <stinger-filter> — Data filter control
 *
 * Renders: <div><label>Label</label><input|select></div>
 */
export class StingerFilter extends StingerElement {
  static get styles(): string {
    return `
      :host { display: inline-block; }
      .filter { display: flex; align-items: center; gap: var(--hr-spacing-sm, 0.5rem); }
      label { font-size: 0.75rem; font-weight: 500; color: var(--hr-text-muted, #64748b); white-space: nowrap; }
      input, select {
        padding: var(--hr-spacing-xs, 0.25rem) var(--hr-spacing-sm, 0.5rem);
        font-size: 0.75rem;
        font-family: var(--hr-font, system-ui);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-sm, 0.25rem);
        background: var(--hr-bg, #ffffff);
        color: var(--hr-text, #0f172a);
      }
      input:focus, select:focus { outline: 2px solid var(--hr-accent, #6366f1); outline-offset: -1px; }
    `;
  }

  connectedCallback(): void {
    this.shadowRoot!.addEventListener('change', this._handleChange);
  }

  disconnectedCallback(): void {
    this.shadowRoot!.removeEventListener('change', this._handleChange);
  }

  private _handleChange = (e: Event): void => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    this.emit('filter-change', { key: this._data.key as string, value: target.value });
  };

  protected render(): void {
    const { key, type, label, options } = this._data as {
      key?: string; type?: string; label?: string; options?: string[];
    };
    const filterType = type || 'text';
    let inputHtml: string;

    if (filterType === 'select' && options) {
      const opts = options.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
      inputHtml = `<select>${opts}</select>`;
    } else if (filterType === 'date') {
      inputHtml = `<input type="date" />`;
    } else {
      inputHtml = `<input type="text" placeholder="Filter..." />`;
    }

    this.setContent(`<div class="filter"><label>${esc(label || key || '')}</label>${inputHtml}</div>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
