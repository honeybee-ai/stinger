import { registerComponent } from '../registry.js';
import { StingerMetric } from './metric.js';
import { StingerNav } from './nav.js';
import { StingerCta } from './cta.js';
import { StingerHero } from './hero.js';
import { StingerField } from './field.js';
import { StingerChart } from './chart.js';
import { StingerTable } from './table.js';
import { StingerFeature } from './feature.js';
import { StingerAction } from './action.js';
import { StingerColumn } from './column.js';
import { StingerCard } from './card.js';
import { StingerMessage } from './message.js';
import { StingerInput } from './input.js';
import { StingerTestimonial } from './testimonial.js';
import { StingerSection } from './section.js';
import { StingerStep } from './step.js';
import { StingerFilter } from './filter.js';
import { StingerSidebar } from './sidebar.js';

export { StingerElement } from './base.js';
export { StingerMetric } from './metric.js';
export { StingerNav } from './nav.js';
export { StingerCta } from './cta.js';
export { StingerHero } from './hero.js';
export { StingerField } from './field.js';
export { StingerChart } from './chart.js';
export { StingerTable } from './table.js';
export { StingerFeature } from './feature.js';
export { StingerAction } from './action.js';
export { StingerColumn } from './column.js';
export { StingerCard } from './card.js';
export { StingerMessage } from './message.js';
export { StingerInput } from './input.js';
export { StingerTestimonial } from './testimonial.js';
export { StingerSection } from './section.js';
export { StingerStep } from './step.js';
export { StingerFilter } from './filter.js';
export { StingerSidebar } from './sidebar.js';

/**
 * Register all 18 built-in components.
 * Called by StingerApp.create() unless registerBuiltins: false.
 */
export function registerBuiltins(): void {
  registerComponent('metric', 'stinger-metric', StingerMetric);
  registerComponent('nav', 'stinger-nav', StingerNav);
  registerComponent('cta', 'stinger-cta', StingerCta);
  registerComponent('hero', 'stinger-hero', StingerHero);
  registerComponent('field', 'stinger-field', StingerField);
  registerComponent('chart', 'stinger-chart', StingerChart);
  registerComponent('table', 'stinger-table', StingerTable);
  registerComponent('feature', 'stinger-feature', StingerFeature);
  registerComponent('action', 'stinger-action', StingerAction);
  registerComponent('column', 'stinger-column', StingerColumn);
  registerComponent('card', 'stinger-card', StingerCard);
  registerComponent('message', 'stinger-message', StingerMessage);
  registerComponent('input', 'stinger-input', StingerInput);
  registerComponent('testimonial', 'stinger-testimonial', StingerTestimonial);
  registerComponent('section', 'stinger-section', StingerSection);
  registerComponent('step', 'stinger-step', StingerStep);
  registerComponent('filter', 'stinger-filter', StingerFilter);
  registerComponent('sidebar', 'stinger-sidebar', StingerSidebar);
}
