import { StingerLayout } from './base.js';

export class SettingsPageLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); display: grid; grid-template-columns: 200px 1fr; gap: var(--hr-spacing-lg, 1.5rem); max-width: 56rem; margin: 0 auto; padding: var(--hr-spacing-lg, 1.5rem); }
      .sections-nav { border-right: 1px solid var(--hr-border, #e2e8f0); padding-right: var(--hr-spacing-md, 1rem); }
      .content { min-width: 0; }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="sections-nav" data-slot-indexed="section"></div><div class="content" data-slot-indexed="field"></div></div>`);
  }
}
