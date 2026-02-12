import { StingerLayout } from './base.js';

export class FormWizardLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); max-width: 40rem; margin: 0 auto; padding: var(--hr-spacing-lg, 1.5rem); }
      .steps { margin-bottom: var(--hr-spacing-lg, 1.5rem); }
      .fields { margin-bottom: var(--hr-spacing-lg, 1.5rem); }
      .actions { display: flex; gap: var(--hr-spacing-sm, 0.5rem); justify-content: flex-end; }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="steps" data-slot-indexed="step"></div><div class="fields" data-slot-indexed="field"></div><div class="actions" data-slot-indexed="action"></div></div>`);
  }
}
