import { StingerElement } from './base.js';

/**
 * <stinger-nav> — Navigation component
 *
 * Renders: <nav><ul><li><a>...</a></li></ul></nav>
 * Semantic HTML: standard nav with list items
 */
export class StingerNav extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      nav { padding: var(--hr-spacing-sm, 0.5rem) 0; }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li { margin: 0; }
      a, span.item {
        display: flex;
        align-items: center;
        gap: var(--hr-spacing-sm, 0.5rem);
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        color: var(--hr-text, #0f172a);
        text-decoration: none;
        border-radius: var(--hr-radius-sm, 0.25rem);
        font-size: 0.875rem;
        cursor: pointer;
        transition: background-color 0.15s;
      }
      a:hover, span.item:hover {
        background: var(--hr-bg-secondary, #f8fafc);
      }
      .active {
        background: var(--hr-accent-muted, #e0e0ff);
        color: var(--hr-accent, #6366f1);
        font-weight: 600;
      }
      .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.5rem;
        height: 1.5rem;
        font-size: 0.75rem;
        background: var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-sm, 0.25rem);
        flex-shrink: 0;
        text-transform: capitalize;
        letter-spacing: -0.5px;
        overflow: hidden;
      }
    `;
  }

  connectedCallback(): void {
    this.addEventListener('click', this._handleClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._handleClick);
  }

  private _handleClick = (e: Event): void => {
    const target = (e.composedPath()[0] as HTMLElement).closest?.('[data-index]');
    if (target) {
      const index = parseInt((target as HTMLElement).dataset.index || '0', 10);
      this.emit('nav-click', { index });
    }
  };

  protected render(): void {
    const { items } = this._data as { items?: Array<string | { label: string; href?: string; icon?: string; active?: boolean }> };
    if (!items?.length) {
      this.setContent('<nav><ul></ul></nav>');
      return;
    }

    const lis = items.map((item, i) => {
      if (typeof item === 'string') {
        return `<li><span class="item" data-index="${i}">${esc(item)}</span></li>`;
      }
      const activeClass = item.active ? ' active' : '';
      const iconHtml = item.icon ? `<span class="icon">${esc(item.icon)}</span>` : '';
      if (item.href) {
        return `<li><a href="${esc(item.href)}" class="${activeClass}" data-index="${i}">${iconHtml}${esc(item.label)}</a></li>`;
      }
      return `<li><span class="item${activeClass}" data-index="${i}">${iconHtml}${esc(item.label)}</span></li>`;
    }).join('');

    this.setContent(`<nav><ul>${lis}</ul></nav>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
