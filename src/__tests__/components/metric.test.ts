import { describe, it, expect } from 'vitest';
import { StingerMetric } from '../../components/metric.js';

if (!customElements.get('stinger-metric')) {
  customElements.define('stinger-metric', StingerMetric);
}

describe('StingerMetric', () => {
  it('renders label and value as dl/dt/dd', () => {
    const el = document.createElement('stinger-metric') as StingerMetric;
    document.body.appendChild(el);
    el.setData({ label: 'MRR', value: '$12.4k' });

    const dt = el.shadowRoot!.querySelector('dt');
    const dd = el.shadowRoot!.querySelector('dd');
    expect(dt?.textContent).toBe('MRR');
    expect(dd?.textContent).toBe('$12.4k');
    document.body.removeChild(el);
  });

  it('renders trend with direction class', () => {
    const el = document.createElement('stinger-metric') as StingerMetric;
    document.body.appendChild(el);
    el.setData({ label: 'Users', value: '1,234', trend: '+12%', trendDirection: 'up' });

    const trend = el.shadowRoot!.querySelector('.trend');
    expect(trend?.textContent).toBe('+12%');
    expect(trend?.classList.contains('trend-up')).toBe(true);
    document.body.removeChild(el);
  });

  it('renders description', () => {
    const el = document.createElement('stinger-metric') as StingerMetric;
    el.setData({ label: 'Revenue', value: '$50k', description: 'Monthly recurring' });

    const desc = el.shadowRoot!.querySelector('.description');
    expect(desc?.textContent).toBe('Monthly recurring');
  });

  it('escapes HTML in values', () => {
    const el = document.createElement('stinger-metric') as StingerMetric;
    el.setData({ label: '<script>alert(1)</script>', value: '&test' });

    const dt = el.shadowRoot!.querySelector('dt');
    expect(dt?.textContent).toBe('<script>alert(1)</script>');
    expect(dt?.innerHTML).not.toContain('<script>');
  });

  it('wraps content in article', () => {
    const el = document.createElement('stinger-metric') as StingerMetric;
    el.setData({ label: 'Test', value: '0' });
    expect(el.shadowRoot!.querySelector('article')).not.toBeNull();
  });
});
