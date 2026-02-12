import { StingerElement } from './base.js';

/**
 * <stinger-column> — Kanban/data column header
 *
 * Renders: <div class="column"><h3>Title</h3></div>
 */
export class StingerColumn extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      .column {
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        background: var(--hr-bg-secondary, #f8fafc);
        border-radius: var(--hr-radius-sm, 0.25rem);
        min-width: 250px;
      }
      h3 {
        margin: 0;
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--hr-text, #0f172a);
      }
      .color-bar {
        height: 3px;
        border-radius: 2px;
        margin-bottom: var(--hr-spacing-xs, 0.25rem);
      }
    `;
  }

  protected render(): void {
    const { title, color } = this._data as { title?: string; color?: string };
    const colorBar = color ? `<div class="color-bar" style="background:${esc(color)}"></div>` : '';
    this.setContent(`<div class="column">${colorBar}<h3>${esc(title || '')}</h3></div>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
