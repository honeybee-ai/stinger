import { StingerElement } from './base.js';

/**
 * <stinger-section> — Settings/grouped section
 *
 * Renders: <section><h2>Title</h2><p>Description</p></section>
 */
export class StingerSection extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      section {
        padding: var(--hr-spacing-md, 1rem) 0;
        border-bottom: 1px solid var(--hr-border, #e2e8f0);
      }
      :host(:last-child) section { border-bottom: none; }
      .header { display: flex; align-items: center; gap: var(--hr-spacing-sm, 0.5rem); }
      .icon { color: var(--hr-accent, #6366f1); font-size: 1.25rem; }
      h2 { margin: 0; font-size: 1.125rem; font-weight: 600; color: var(--hr-text, #0f172a); }
      p { margin: var(--hr-spacing-xs, 0.25rem) 0 0; font-size: 0.875rem; color: var(--hr-text-muted, #64748b); }
    `;
  }

  protected render(): void {
    const { title, icon, description } = this._data as {
      title?: string; icon?: string; description?: string;
    };
    const iconHtml = icon ? `<span class="icon">${esc(icon)}</span>` : '';
    const descHtml = description ? `<p>${esc(description)}</p>` : '';
    this.setContent(`<section><div class="header">${iconHtml}<h2>${esc(title || '')}</h2></div>${descHtml}</section>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
