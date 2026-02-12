import { StingerElement } from './base.js';

/**
 * <stinger-testimonial> — User testimonial/quote
 *
 * Renders: <blockquote><p>Quote</p><footer><cite>Author - Role</cite></footer></blockquote>
 */
export class StingerTestimonial extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      blockquote {
        margin: 0;
        padding: var(--hr-spacing-lg, 1.5rem);
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-md, 0.5rem);
        border-left: 3px solid var(--hr-accent, #6366f1);
      }
      p {
        margin: 0 0 var(--hr-spacing-md, 1rem);
        font-size: 1rem;
        line-height: 1.6;
        color: var(--hr-text, #0f172a);
        font-style: italic;
      }
      footer { display: flex; align-items: center; gap: var(--hr-spacing-sm, 0.5rem); }
      .avatar {
        width: 2rem; height: 2rem; border-radius: 50%;
        background: var(--hr-accent-muted, #e0e0ff);
        display: flex; align-items: center; justify-content: center;
        font-size: 0.75rem; font-weight: 600; color: var(--hr-accent, #6366f1);
      }
      .avatar img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
      cite {
        font-style: normal;
        font-size: 0.875rem;
        font-weight: 600;
        color: var(--hr-text, #0f172a);
      }
      .role { font-size: 0.75rem; color: var(--hr-text-muted, #64748b); }
    `;
  }

  protected render(): void {
    const { quote, author, role, avatar } = this._data as {
      quote?: string; author?: string; role?: string; avatar?: string;
    };
    const avatarHtml = avatar
      ? `<div class="avatar"><img src="${esc(avatar)}" alt="" /></div>`
      : `<div class="avatar">${esc((author || '?')[0])}</div>`;
    const roleHtml = role ? `<span class="role">${esc(role)}</span>` : '';
    this.setContent(`
      <blockquote>
        <p>${esc(quote || '')}</p>
        <footer>${avatarHtml}<div><cite>${esc(author || '')}</cite>${roleHtml}</div></footer>
      </blockquote>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
