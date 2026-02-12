import { StingerElement } from './base.js';

/**
 * <stinger-field> — Form input field
 *
 * Renders: <div><label>Label</label><input/></div>
 * Semantic HTML: standard form patterns with label association
 */
export class StingerField extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; }
      .field {
        margin-bottom: var(--hr-spacing-md, 1rem);
      }
      label {
        display: block;
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--hr-text, #0f172a);
        margin-bottom: var(--hr-spacing-xs, 0.25rem);
      }
      input, select, textarea {
        width: 100%;
        padding: var(--hr-spacing-sm, 0.5rem);
        font-size: 0.875rem;
        font-family: var(--hr-font, system-ui);
        color: var(--hr-text, #0f172a);
        background: var(--hr-bg, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-sm, 0.25rem);
        box-sizing: border-box;
      }
      input:focus, select:focus, textarea:focus {
        outline: 2px solid var(--hr-accent, #6366f1);
        outline-offset: -1px;
        border-color: var(--hr-accent, #6366f1);
      }
      textarea { min-height: 5rem; resize: vertical; }
      .checkbox-wrapper {
        display: flex;
        align-items: center;
        gap: var(--hr-spacing-sm, 0.5rem);
      }
      .checkbox-wrapper input { width: auto; }
      .required::after { content: ' *'; color: #ef4444; }
      select { appearance: auto; }
    `;
  }

  connectedCallback(): void {
    this.shadowRoot!.addEventListener('input', this._handleInput);
    this.shadowRoot!.addEventListener('change', this._handleChange);
  }

  disconnectedCallback(): void {
    this.shadowRoot!.removeEventListener('input', this._handleInput);
    this.shadowRoot!.removeEventListener('change', this._handleChange);
  }

  private _handleInput = (e: Event): void => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement;
    this.emit('field-input', { value: target.value });
  };

  private _handleChange = (e: Event): void => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
    this.emit('field-change', { value });
  };

  protected render(): void {
    const { type, label, placeholder, required, options } = this._data as {
      type?: string; label?: string; placeholder?: string;
      required?: boolean; options?: string[];
    };

    const fieldType = type || 'text';
    const reqClass = required ? ' required' : '';
    const reqAttr = required ? ' required' : '';
    const labelId = `field-${this.getAttribute('slot-id') || 'default'}`;
    const placeholderAttr = placeholder ? ` placeholder="${esc(placeholder)}"` : '';

    let inputHtml: string;

    if (fieldType === 'textarea') {
      inputHtml = `<textarea id="${labelId}"${placeholderAttr}${reqAttr}></textarea>`;
    } else if (fieldType === 'select') {
      const opts = (options || []).map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
      inputHtml = `<select id="${labelId}"${reqAttr}>${opts}</select>`;
    } else if (fieldType === 'checkbox') {
      inputHtml = `<div class="checkbox-wrapper"><input type="checkbox" id="${labelId}"${reqAttr} /><label for="${labelId}">${esc(label || '')}</label></div>`;
      this.setContent(`<div class="field">${inputHtml}</div>`);
      return;
    } else if (fieldType === 'radio' && options) {
      inputHtml = options.map((o, i) => {
        const rid = `${labelId}-${i}`;
        return `<div class="checkbox-wrapper"><input type="radio" name="${labelId}" id="${rid}" value="${esc(o)}"${reqAttr} /><label for="${rid}">${esc(o)}</label></div>`;
      }).join('');
      this.setContent(`<div class="field"><label class="${reqClass}">${esc(label || '')}</label>${inputHtml}</div>`);
      return;
    } else {
      inputHtml = `<input type="${esc(fieldType)}" id="${labelId}"${placeholderAttr}${reqAttr} />`;
    }

    this.setContent(`
      <div class="field">
        <label for="${labelId}" class="${reqClass}">${esc(label || '')}</label>
        ${inputHtml}
      </div>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
