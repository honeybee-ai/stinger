import { StingerLayout } from './base.js';

export class LandingMinimalLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .hero-area { text-align: center; max-width: 48rem; padding: var(--hr-spacing-xl, 2rem); }
      .cta-area { text-align: center; padding: var(--hr-spacing-lg, 1.5rem); }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="hero-area" data-slot="hero"></div><div class="cta-area" data-slot="cta"></div></div>`);
  }
}
