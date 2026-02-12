import { StingerLayout } from './base.js';

/**
 * <stinger-layout-landing-hero>
 *
 * Landing page with hero section, feature grid, testimonials, and CTA.
 * Slot containers: hero (full-width), feature (grid), testimonial (grid), cta (centered).
 */
export class LandingHeroLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; }
      .layout {
        font-family: var(--hr-font, system-ui);
        background: var(--hr-bg, #ffffff);
        color: var(--hr-text, #0f172a);
      }
      .hero-area {
        margin-bottom: var(--hr-spacing-xl, 2rem);
      }
      .features-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: var(--hr-spacing-lg, 1.5rem);
        max-width: 72rem;
        margin: 0 auto var(--hr-spacing-xl, 2rem);
        padding: 0 var(--hr-spacing-lg, 1.5rem);
      }
      .cta-area {
        text-align: center;
        padding: var(--hr-spacing-xl, 2rem) var(--hr-spacing-lg, 1.5rem);
      }
      .testimonials-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: var(--hr-spacing-lg, 1.5rem);
        max-width: 72rem;
        margin: 0 auto var(--hr-spacing-xl, 2rem);
        padding: 0 var(--hr-spacing-lg, 1.5rem);
      }
    `;
  }

  protected render(): void {
    this.setContent(`
      <div class="layout">
        <div class="hero-area" data-slot="hero"></div>
        <div class="features-grid" data-slot-indexed="feature"></div>
        <div class="cta-area" data-slot="cta"></div>
        <div class="testimonials-grid" data-slot-indexed="testimonial"></div>
      </div>
    `);
  }
}
