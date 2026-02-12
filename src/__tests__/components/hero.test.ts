import { describe, it, expect } from 'vitest';
import { StingerHero } from '../../components/hero.js';

if (!customElements.get('stinger-hero')) {
  customElements.define('stinger-hero', StingerHero);
}

describe('StingerHero', () => {
  it('renders title in h1 inside header', () => {
    const el = document.createElement('stinger-hero') as StingerHero;
    el.setData({ title: 'Welcome to Stinger' });

    const h1 = el.shadowRoot!.querySelector('h1');
    expect(h1?.textContent).toBe('Welcome to Stinger');
    expect(el.shadowRoot!.querySelector('header')).not.toBeNull();
  });

  it('renders subtitle as paragraph', () => {
    const el = document.createElement('stinger-hero') as StingerHero;
    el.setData({ title: 'Hello', subtitle: 'Build faster' });

    const p = el.shadowRoot!.querySelector('p');
    expect(p?.textContent).toBe('Build faster');
  });

  it('does not render subtitle when not provided', () => {
    const el = document.createElement('stinger-hero') as StingerHero;
    el.setData({ title: 'Hello' });

    expect(el.shadowRoot!.querySelector('p')).toBeNull();
  });

  it('renders image', () => {
    const el = document.createElement('stinger-hero') as StingerHero;
    el.setData({ title: 'Hello', image: '/hero.png' });

    const img = el.shadowRoot!.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/hero.png');
  });

  it('escapes HTML in title', () => {
    const el = document.createElement('stinger-hero') as StingerHero;
    el.setData({ title: '<img src=x onerror=alert(1)>' });

    const h1 = el.shadowRoot!.querySelector('h1');
    expect(h1?.textContent).toContain('<img');
    // Should be entity-encoded, not a real img element
    expect(el.shadowRoot!.querySelector('img[onerror]')).toBeNull();
    expect(h1?.innerHTML).toContain('&lt;');
  });
});
