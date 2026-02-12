import { StingerElement } from './base.js';

/**
 * <stinger-feature> — Feature card
 *
 * Renders: <article><div class="icon">Icon</div><h3>Title</h3><p>Description</p></article>
 */
export class StingerFeature extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      article {
        padding: var(--hr-spacing-lg, 1.5rem);
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-md, 0.5rem);
      }
      .icon {
        font-size: 1.5rem;
        margin-bottom: var(--hr-spacing-sm, 0.5rem);
        color: var(--hr-accent, #6366f1);
      }
      h3 {
        margin: 0 0 var(--hr-spacing-xs, 0.25rem);
        font-size: 1rem;
        font-weight: 600;
        color: var(--hr-text, #0f172a);
      }
      p {
        margin: 0;
        font-size: 0.875rem;
        color: var(--hr-text-muted, #64748b);
        line-height: 1.5;
      }
    `;
  }

  protected render(): void {
    const { icon, title, description } = this._data as {
      icon?: string; title?: string; description?: string;
    };
    const iconHtml = icon ? `<div class="icon">${esc(icon)}</div>` : '';
    this.setContent(`
      <article>
        ${iconHtml}
        <h3>${esc(title || '')}</h3>
        <p>${esc(description || '')}</p>
      </article>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
