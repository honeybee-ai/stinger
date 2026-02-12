import { StingerElement } from './base.js';

/**
 * <stinger-input> — Chat input area
 *
 * Renders: <div class="input-area"><textarea></textarea></div>
 */
export class StingerInput extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      .input-area {
        display: flex;
        gap: var(--hr-spacing-sm, 0.5rem);
        padding: var(--hr-spacing-sm, 0.5rem);
        border-top: 1px solid var(--hr-border, #e2e8f0);
        background: var(--hr-bg, #ffffff);
      }
      textarea {
        flex: 1;
        padding: var(--hr-spacing-sm, 0.5rem);
        font-size: 0.875rem;
        font-family: var(--hr-font, system-ui);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-sm, 0.25rem);
        background: var(--hr-bg, #ffffff);
        color: var(--hr-text, #0f172a);
        resize: none;
        min-height: 2.5rem;
        max-height: 8rem;
      }
      textarea:focus { outline: 2px solid var(--hr-accent, #6366f1); outline-offset: -1px; }
      textarea:disabled { opacity: 0.5; cursor: not-allowed; }
    `;
  }

  connectedCallback(): void {
    this.shadowRoot!.addEventListener('keydown', this._handleKeydown as EventListener);
  }

  disconnectedCallback(): void {
    this.shadowRoot!.removeEventListener('keydown', this._handleKeydown as EventListener);
  }

  private _handleKeydown = (e: KeyboardEvent): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const textarea = this.shadowRoot!.querySelector('textarea');
      if (textarea?.value.trim()) {
        this.emit('input-submit', { value: textarea.value });
        textarea.value = '';
      }
    }
  };

  protected render(): void {
    const { placeholder, disabled } = this._data as { placeholder?: string; disabled?: boolean };
    const ph = placeholder || 'Type a message...';
    const dis = disabled ? ' disabled' : '';
    this.setContent(`<div class="input-area"><textarea placeholder="${esc(ph)}"${dis}></textarea></div>`);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
