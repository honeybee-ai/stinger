import { StingerElement } from './base.js';

/**
 * <stinger-chart> — Chart visualization
 *
 * Renders: <figure><figcaption>Title</figcaption><div class="chart-area">bars/segments</div></figure>
 * Uses CSS-only bar/pie rendering (no chart library dep).
 */
export class StingerChart extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      figure {
        margin: 0;
        padding: var(--hr-spacing-md, 1rem);
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-md, 0.5rem);
      }
      figcaption {
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--hr-text, #0f172a);
        margin-bottom: var(--hr-spacing-sm, 0.5rem);
      }
      .bars { display: flex; align-items: flex-end; gap: 4px; height: 120px; }
      .bar {
        flex: 1;
        background: var(--hr-accent, #6366f1);
        border-radius: var(--hr-radius-sm, 0.25rem) var(--hr-radius-sm, 0.25rem) 0 0;
        min-width: 8px;
        transition: height 0.3s;
      }
      .labels { display: flex; gap: 4px; margin-top: 4px; font-size: 0.625rem; color: var(--hr-text-muted, #64748b); }
      .labels span { flex: 1; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    `;
  }

  protected render(): void {
    const { type, title, data, labels, color } = this._data as {
      type?: string; title?: string; data?: unknown[];
      labels?: string[]; color?: string;
    };

    if (!data?.length) {
      this.setContent(`<figure><figcaption>${esc(title || '')}</figcaption><div class="bars"></div></figure>`);
      return;
    }

    // Normalize data to number array
    const values = data.map(d => typeof d === 'number' ? d : (d as any)?.value ?? 0);
    const max = Math.max(...values, 1);
    const barColor = color ? `background:${esc(color)}` : '';

    const barsHtml = values.map(v => {
      const pct = (v / max) * 100;
      return `<div class="bar" style="height:${pct}%;${barColor}" title="${v}"></div>`;
    }).join('');

    const labelsHtml = labels?.length
      ? `<div class="labels">${labels.map(l => `<span>${esc(l)}</span>`).join('')}</div>`
      : '';

    this.setContent(`
      <figure>
        <figcaption>${esc(title || '')}</figcaption>
        <div class="bars">${barsHtml}</div>
        ${labelsHtml}
      </figure>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
