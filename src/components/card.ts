import { StingerElement } from './base.js';

/**
 * <stinger-card> — Kanban card item
 *
 * Renders: <article><h4>Title</h4><p>Description</p><div class="tags">...</div></article>
 */
export class StingerCard extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      article {
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-sm, 0.25rem);
        cursor: grab;
      }
      article:hover { box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
      h4 { margin: 0 0 var(--hr-spacing-xs, 0.25rem); font-size: 0.875rem; font-weight: 600; color: var(--hr-text, #0f172a); }
      p { margin: 0 0 var(--hr-spacing-xs, 0.25rem); font-size: 0.75rem; color: var(--hr-text-muted, #64748b); }
      .tags { display: flex; gap: 4px; flex-wrap: wrap; }
      .tag {
        font-size: 0.625rem;
        padding: 1px 6px;
        border-radius: var(--hr-radius-sm, 0.25rem);
        background: var(--hr-accent-muted, #e0e0ff);
        color: var(--hr-accent, #6366f1);
      }
      .assignee { font-size: 0.75rem; color: var(--hr-text-muted, #64748b); margin-top: var(--hr-spacing-xs, 0.25rem); }
    `;
  }

  protected render(): void {
    const { title, description, tags, assignee } = this._data as {
      title?: string; description?: string; tags?: string[]; assignee?: string;
    };
    const descHtml = description ? `<p>${esc(description)}</p>` : '';
    const tagsHtml = tags?.length ? `<div class="tags">${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '';
    const assigneeHtml = assignee ? `<div class="assignee">${esc(assignee)}</div>` : '';
    this.setContent(`<article><h4>${esc(title || '')}</h4>${descHtml}${tagsHtml}${assigneeHtml}</article>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
