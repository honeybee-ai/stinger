import { StingerElement } from './base.js';

/**
 * <stinger-sidebar> — Sidebar navigation section
 *
 * Renders: <div><h3>Title</h3><ul><li>Items</li></ul></div>
 */
export class StingerSidebar extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      .sidebar-section { padding: var(--hr-spacing-sm, 0.5rem) 0; }
      h3 {
        margin: 0 0 var(--hr-spacing-xs, 0.25rem);
        padding: 0 var(--hr-spacing-md, 1rem);
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--hr-text-muted, #64748b);
        letter-spacing: 0.05em;
      }
      ul { list-style: none; margin: 0; padding: 0; }
      li {
        padding: var(--hr-spacing-xs, 0.25rem) var(--hr-spacing-md, 1rem);
        font-size: 0.875rem;
        color: var(--hr-text, #0f172a);
        cursor: pointer;
        border-radius: var(--hr-radius-sm, 0.25rem);
      }
      li:hover { background: var(--hr-bg-secondary, #f8fafc); }
      li.active { background: var(--hr-accent-muted, #e0e0ff); color: var(--hr-accent, #6366f1); font-weight: 600; }
    `;
  }

  protected render(): void {
    const { title, items } = this._data as {
      title?: string; items?: Array<string | { label: string; active?: boolean }>;
    };
    const lis = (items || []).map(item => {
      if (typeof item === 'string') return `<li>${esc(item)}</li>`;
      const cls = item.active ? ' class="active"' : '';
      return `<li${cls}>${esc(item.label)}</li>`;
    }).join('');
    this.setContent(`<div class="sidebar-section"><h3>${esc(title || '')}</h3><ul>${lis}</ul></div>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
