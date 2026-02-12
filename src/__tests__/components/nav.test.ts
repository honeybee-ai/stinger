import { describe, it, expect } from 'vitest';
import { StingerNav } from '../../components/nav.js';

if (!customElements.get('stinger-nav')) {
  customElements.define('stinger-nav', StingerNav);
}

describe('StingerNav', () => {
  it('renders string items as span list items', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: ['Home', 'About', 'Contact'] });

    const items = el.shadowRoot!.querySelectorAll('li');
    expect(items.length).toBe(3);
    expect(items[0].querySelector('span')?.textContent).toBe('Home');
  });

  it('renders rich items with href as anchor tags', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: [{ label: 'Dashboard', href: '/dash' }] });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.textContent).toBe('Dashboard');
    expect(a?.getAttribute('href')).toBe('/dash');
  });

  it('applies active class to active items', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: [
      { label: 'Home', active: true },
      { label: 'Settings', active: false },
    ]});

    const spans = el.shadowRoot!.querySelectorAll('span.item');
    expect(spans[0].classList.contains('active')).toBe(true);
    expect(spans[1].classList.contains('active')).toBe(false);
  });

  it('renders icons', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: [{ label: 'Home', icon: 'H' }] });

    const icon = el.shadowRoot!.querySelector('.icon');
    expect(icon?.textContent).toBe('H');
  });

  it('renders inside nav element with ul', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: ['A'] });
    expect(el.shadowRoot!.querySelector('nav')).not.toBeNull();
    expect(el.shadowRoot!.querySelector('ul')).not.toBeNull();
  });

  it('renders empty nav for no items', () => {
    const el = document.createElement('stinger-nav') as StingerNav;
    el.setData({ items: [] });
    const items = el.shadowRoot!.querySelectorAll('li');
    expect(items.length).toBe(0);
  });
});
