import { StingerElement } from './base.js';

/**
 * <stinger-metric> — Stat display component
 *
 * Renders: <article><dl><dt>Label</dt><dd>Value</dd></dl></article>
 * Semantic HTML: definition list for key-value data
 */
export class StingerMetric extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      article {
        padding: var(--hr-spacing-md, 1rem);
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-md, 0.5rem);
      }
      dl { margin: 0; }
      dt {
        font-size: 0.875rem;
        color: var(--hr-text-muted, #64748b);
        margin-bottom: var(--hr-spacing-xs, 0.25rem);
      }
      dd {
        margin: 0;
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--hr-text, #0f172a);
      }
      .trend {
        font-size: 0.75rem;
        margin-top: var(--hr-spacing-xs, 0.25rem);
      }
      .trend-up { color: #22c55e; }
      .trend-down { color: #ef4444; }
      .trend-flat { color: var(--hr-text-muted, #64748b); }
      .description {
        font-size: 0.75rem;
        color: var(--hr-text-muted, #64748b);
        margin-top: var(--hr-spacing-xs, 0.25rem);
      }
    `;
  }

  protected render(): void {
    const { label, value, trend, trendDirection, description } = this._data as {
      label?: string; value?: string; trend?: string;
      trendDirection?: string; description?: string;
    };

    const trendClass = trendDirection ? `trend-${trendDirection}` : '';
    const trendHtml = trend ? `<div class="trend ${trendClass}">${esc(trend)}</div>` : '';
    const descHtml = description ? `<div class="description">${esc(description)}</div>` : '';

    this.setContent(`
      <article>
        <dl>
          <dt>${esc(label || '')}</dt>
          <dd>${esc(value || '')}</dd>
        </dl>
        ${trendHtml}
        ${descHtml}
      </article>
    `);
  }
}

/** Escape HTML entities to prevent XSS */
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
