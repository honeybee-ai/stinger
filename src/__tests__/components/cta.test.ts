import { describe, it, expect } from 'vitest';
import { StingerCta } from '../../components/cta.js';

if (!customElements.get('stinger-cta')) {
  customElements.define('stinger-cta', StingerCta);
}

describe('StingerCta', () => {
  it('renders label as button-styled anchor', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Get Started' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.textContent).toBe('Get Started');
    expect(a?.getAttribute('role')).toBe('button');
  });

  it('defaults to primary variant', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Click' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.classList.contains('primary')).toBe(true);
  });

  it('applies secondary variant', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Click', variant: 'secondary' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.classList.contains('secondary')).toBe(true);
  });

  it('applies outline variant', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Click', variant: 'outline' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.classList.contains('outline')).toBe(true);
  });

  it('sets href attribute', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Go', href: '/signup' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.getAttribute('href')).toBe('/signup');
  });

  it('defaults href to #', () => {
    const el = document.createElement('stinger-cta') as StingerCta;
    el.setData({ label: 'Go' });

    const a = el.shadowRoot!.querySelector('a');
    expect(a?.getAttribute('href')).toBe('#');
  });
});
