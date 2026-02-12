import { describe, it, expect } from 'vitest';
import { LandingHeroLayout } from '../../layouts/landing-hero.js';

if (!customElements.get('test-layout-lh')) {
  customElements.define('test-layout-lh', LandingHeroLayout);
}

describe('LandingHeroLayout', () => {
  it('creates element with shadow DOM', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    expect(el.shadowRoot).not.toBeNull();
  });

  it('has hero slot container', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    const container = el.getSlotContainer('hero');
    expect(container).not.toBeNull();
    expect(container?.dataset.slot).toBe('hero');
  });

  it('has indexed feature slot container', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    expect(el.isIndexedSlot('feature')).toBe(true);
  });

  it('has cta slot container', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    expect(el.getSlotContainer('cta')).not.toBeNull();
    expect(el.isIndexedSlot('cta')).toBe(false);
  });

  it('has indexed testimonial slot container', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    expect(el.getSlotContainer('testimonial')).not.toBeNull();
    expect(el.isIndexedSlot('testimonial')).toBe(true);
  });

  it('lists all slot containers', () => {
    const el = document.createElement('test-layout-lh') as LandingHeroLayout;
    el.setData({ archetype: 'landing-hero' });
    const containers = el.getSlotContainers();
    const types = containers.map(c => c.type);
    expect(types).toContain('hero');
    expect(types).toContain('feature');
    expect(types).toContain('cta');
    expect(types).toContain('testimonial');
  });
});
