import { StingerElement } from './base.js';

/**
 * <stinger-step> — Wizard step indicator
 *
 * Renders: <div class="step"><span class="number">N</span><div><h3>Title</h3><p>Description</p></div></div>
 */
export class StingerStep extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      .step {
        display: flex;
        align-items: flex-start;
        gap: var(--hr-spacing-md, 1rem);
        padding: var(--hr-spacing-sm, 0.5rem) 0;
      }
      .number {
        flex-shrink: 0;
        width: 2rem; height: 2rem;
        display: flex; align-items: center; justify-content: center;
        border-radius: 50%;
        background: var(--hr-accent, #6366f1);
        color: #fff;
        font-size: 0.875rem;
        font-weight: 600;
      }
      .inactive .number { background: var(--hr-border, #e2e8f0); color: var(--hr-text-muted, #64748b); }
      h3 { margin: 0; font-size: 0.875rem; font-weight: 600; color: var(--hr-text, #0f172a); }
      p { margin: 2px 0 0; font-size: 0.75rem; color: var(--hr-text-muted, #64748b); }
    `;
  }

  protected render(): void {
    const { title, description } = this._data as { title?: string; description?: string };
    const stepNum = this.getAttribute('slot-id')?.split('.')[1] ?? '0';
    const num = parseInt(stepNum, 10) + 1;
    const descHtml = description ? `<p>${esc(description)}</p>` : '';
    this.setContent(`<div class="step"><span class="number">${num}</span><div><h3>${esc(title || '')}</h3>${descHtml}</div></div>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
