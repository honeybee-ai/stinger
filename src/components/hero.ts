import { StingerElement } from './base.js';

/**
 * <stinger-hero> — Hero section component
 *
 * Renders: <header><h1>Title</h1><p>Subtitle</p></header>
 * Semantic HTML: header with heading hierarchy
 */
export class StingerHero extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      header {
        padding: var(--hr-spacing-xl, 2rem) var(--hr-spacing-lg, 1.5rem);
        text-align: center;
        background-size: cover;
        background-position: center;
      }
      h1 {
        margin: 0 0 var(--hr-spacing-sm, 0.5rem);
        font-size: 2.5rem;
        font-weight: 800;
        color: var(--hr-text, #0f172a);
        line-height: 1.2;
      }
      p {
        margin: 0;
        font-size: 1.25rem;
        color: var(--hr-text-muted, #64748b);
        max-width: 42rem;
        margin-left: auto;
        margin-right: auto;
        line-height: 1.6;
      }
      img {
        max-width: 100%;
        height: auto;
        margin-top: var(--hr-spacing-lg, 1.5rem);
        border-radius: var(--hr-radius-lg, 0.75rem);
      }
    `;
  }

  protected render(): void {
    const { title, subtitle, image, background } = this._data as {
      title?: string; subtitle?: string; image?: string; background?: string;
    };

    const bgStyle = background ? ` style="background: ${esc(background)}"` : '';
    const subtitleHtml = subtitle ? `<p>${esc(subtitle)}</p>` : '';
    const imgHtml = image ? `<img src="${esc(image)}" alt="" />` : '';

    this.setContent(`
      <header${bgStyle}>
        <h1>${esc(title || '')}</h1>
        ${subtitleHtml}
        ${imgHtml}
      </header>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
