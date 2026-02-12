import { StingerElement } from './base.js';

/**
 * <stinger-action> — Action button
 *
 * Renders: <button>Label</button>
 * Variant styling: primary, secondary, danger, ghost.
 */
export class StingerAction extends StingerElement {
  static get styles(): string {
    return `
      :host { display: inline-block; }
      button {
        display: inline-flex;
        align-items: center;
        gap: var(--hr-spacing-xs, 0.25rem);
        padding: var(--hr-spacing-xs, 0.25rem) var(--hr-spacing-md, 1rem);
        font-size: 0.875rem;
        font-weight: 500;
        font-family: var(--hr-font, system-ui);
        border-radius: var(--hr-radius-sm, 0.25rem);
        cursor: pointer;
        border: 1px solid transparent;
        transition: background-color 0.15s;
      }
      .primary { background: var(--hr-accent, #6366f1); color: #fff; border-color: var(--hr-accent, #6366f1); }
      .primary:hover { background: var(--hr-accent-hover, #4f46e5); }
      .secondary { background: var(--hr-bg-secondary, #f8fafc); color: var(--hr-text, #0f172a); border-color: var(--hr-border, #e2e8f0); }
      .secondary:hover { background: var(--hr-border, #e2e8f0); }
      .danger { background: #ef4444; color: #fff; border-color: #ef4444; }
      .danger:hover { background: #dc2626; }
      .ghost { background: transparent; color: var(--hr-text, #0f172a); }
      .ghost:hover { background: var(--hr-bg-secondary, #f8fafc); }
      .icon { display: inline-flex; }
    `;
  }

  connectedCallback(): void {
    this.addEventListener('click', this._handleClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._handleClick);
  }

  private _handleClick = (): void => {
    this.emit('action-click', { label: this._data.label as string });
  };

  protected render(): void {
    const { label, icon, variant } = this._data as {
      label?: string; icon?: string; variant?: string;
    };
    const cls = variant || 'primary';
    const iconHtml = icon ? `<span class="icon">${esc(icon)}</span>` : '';
    this.setContent(`<button class="${cls}">${iconHtml}${esc(label || '')}</button>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
