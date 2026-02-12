import { StingerElement } from './base.js';

/**
 * <stinger-cta> — Call-to-Action button
 *
 * Renders: <div><a role="button">Label</a></div>
 * Semantic HTML: link styled as button with role attribute
 */
export class StingerCta extends StingerElement {
  static get styles(): string {
    return `
      :host { display: inline-block; }
      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-lg, 1.5rem);
        font-size: 1rem;
        font-weight: 600;
        text-decoration: none;
        border-radius: var(--hr-radius-md, 0.5rem);
        cursor: pointer;
        transition: background-color 0.15s, border-color 0.15s;
        border: 2px solid transparent;
      }
      .primary {
        background: var(--hr-accent, #6366f1);
        color: #ffffff;
        border-color: var(--hr-accent, #6366f1);
      }
      .primary:hover { background: var(--hr-accent-hover, #4f46e5); }
      .secondary {
        background: var(--hr-bg-secondary, #f8fafc);
        color: var(--hr-text, #0f172a);
        border-color: var(--hr-border, #e2e8f0);
      }
      .secondary:hover { background: var(--hr-border, #e2e8f0); }
      .outline {
        background: transparent;
        color: var(--hr-accent, #6366f1);
        border-color: var(--hr-accent, #6366f1);
      }
      .outline:hover { background: var(--hr-accent-muted, #e0e0ff); }
    `;
  }

  connectedCallback(): void {
    this.addEventListener('click', this._handleClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._handleClick);
  }

  private _handleClick = (): void => {
    this.emit('cta-click', {
      label: this._data.label as string,
      href: this._data.href as string | undefined,
    });
  };

  protected render(): void {
    const { label, href, variant } = this._data as {
      label?: string; href?: string; variant?: string;
    };
    const cls = variant || 'primary';
    const url = href || '#';

    this.setContent(`<a href="${esc(url)}" role="button" class="${cls}">${esc(label || '')}</a>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
