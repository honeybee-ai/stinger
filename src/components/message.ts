import { StingerElement } from './base.js';

/**
 * <stinger-message> — Chat message
 *
 * Renders: <article role="log"><div role="status">...</div></article>
 * ARIA roles for accessibility in chat contexts.
 */
export class StingerMessage extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      article { padding: var(--hr-spacing-sm, 0.5rem) 0; }
      .message {
        display: flex;
        gap: var(--hr-spacing-sm, 0.5rem);
        max-width: 80%;
      }
      .user { margin-left: auto; flex-direction: row-reverse; }
      .bubble {
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        border-radius: var(--hr-radius-md, 0.5rem);
        font-size: 0.875rem;
        line-height: 1.5;
      }
      .user .bubble { background: var(--hr-accent, #6366f1); color: #fff; }
      .assistant .bubble { background: var(--hr-bg-secondary, #f8fafc); color: var(--hr-text, #0f172a); }
      .system .bubble { background: transparent; color: var(--hr-text-muted, #64748b); font-style: italic; font-size: 0.75rem; }
      .timestamp { font-size: 0.625rem; color: var(--hr-text-muted, #64748b); margin-top: 2px; }
      .role-label { font-size: 0.625rem; font-weight: 600; text-transform: uppercase; color: var(--hr-text-muted, #64748b); margin-bottom: 2px; }
    `;
  }

  protected render(): void {
    const { role, content, timestamp } = this._data as {
      role?: string; content?: string; timestamp?: string;
    };
    const r = role || 'assistant';
    const tsHtml = timestamp ? `<div class="timestamp">${esc(timestamp)}</div>` : '';
    this.setContent(`
      <article role="log">
        <div class="message ${r}">
          <div>
            <div class="role-label">${esc(r)}</div>
            <div class="bubble" role="status">${esc(content || '')}</div>
            ${tsHtml}
          </div>
        </div>
      </article>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
