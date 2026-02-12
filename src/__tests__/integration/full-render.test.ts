import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { RenderEngine } from '../../render/index.js';
import { registerAllArchetypes } from '../../render/archetypes/index.js';
import { StingerBridge } from '../../bridge.js';
import { registerComponent, clearRegistry } from '../../registry.js';
import { StingerMetric } from '../../components/metric.js';
import { StingerNav } from '../../components/nav.js';
import { StingerCta } from '../../components/cta.js';
import { StingerHero } from '../../components/hero.js';

// Register components ONCE with stable tags (happy-dom binds constructor to first tag)
beforeAll(() => {
  registerAllArchetypes();
  registerComponent('metric', 'int-metric', StingerMetric);
  registerComponent('nav', 'int-nav', StingerNav);
  registerComponent('cta', 'int-cta', StingerCta);
  registerComponent('hero', 'int-hero', StingerHero);
});

describe('Full JSONL → DOM pipeline', () => {
  let engine: RenderEngine;
  let target: HTMLElement;
  let bridge: StingerBridge;

  beforeEach(() => {
    engine = new RenderEngine();
    registerAllArchetypes();
    target = document.createElement('div');
    document.body.appendChild(target);
    bridge = new StingerBridge(engine, target);
  });

  it('renders a dashboard with metrics', () => {
    const lines = [
      '{"pass":"skeleton","archetype":"dashboard-sidebar"}',
      '{"pass":"theme","mode":"dark","accent":"#6366f1"}',
      '{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k","trend":"+5%","trendDirection":"up"}',
      '{"pass":"slot","id":"metric.1","label":"Users","value":"1,234","trend":"-2%","trendDirection":"down"}',
      '{"pass":"slot","id":"metric.2","label":"Uptime","value":"99.9%"}',
    ];

    for (const line of lines) engine.apply(line);

    expect(bridge.getMountedSlots().size).toBe(3);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('dark');

    const metric0 = bridge.getMountedSlots().get('metric.0')!.element;
    expect(metric0.shadowRoot).not.toBeNull();
    expect(metric0.shadowRoot!.querySelector('dt')?.textContent).toBe('MRR');
    expect(metric0.shadowRoot!.querySelector('dd')?.textContent).toBe('$12.4k');

    bridge.destroy();
  });

  it('renders a landing page with hero and CTA', () => {
    const lines = [
      '{"pass":"skeleton","archetype":"landing-hero"}',
      '{"pass":"slot","id":"hero","title":"Build Faster","subtitle":"Ship with confidence"}',
      '{"pass":"slot","id":"cta","label":"Get Started","variant":"primary","href":"/signup"}',
    ];

    for (const line of lines) engine.apply(line);

    const slots = bridge.getMountedSlots();
    expect(slots.size).toBe(2);

    const hero = slots.get('hero')!.element;
    expect(hero.shadowRoot).not.toBeNull();
    expect(hero.shadowRoot!.querySelector('h1')?.textContent).toBe('Build Faster');

    const cta = slots.get('cta')!.element;
    expect(cta.shadowRoot).not.toBeNull();
    expect(cta.shadowRoot!.querySelector('a')?.textContent).toBe('Get Started');

    bridge.destroy();
  });

  it('handles delta updates to slots', () => {
    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    const metric = bridge.getMountedSlots().get('metric.0')!.element;
    expect(metric.shadowRoot).not.toBeNull();
    expect(metric.shadowRoot!.querySelector('dd')?.textContent).toBe('$12k');

    engine.apply('{"pass":"delta","target":"slot","id":"metric.0","value":"$15k"}');
    expect(metric.shadowRoot!.querySelector('dd')?.textContent).toBe('$15k');

    bridge.destroy();
  });

  it('handles theme changes', () => {
    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"theme","mode":"light"}');
    expect(target.style.getPropertyValue('--hr-mode')).toBe('light');

    engine.apply('{"pass":"delta","target":"theme","mode":"dark"}');
    expect(target.style.getPropertyValue('--hr-mode')).toBe('dark');

    bridge.destroy();
  });

  it('handles variant switch', () => {
    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"A","value":"1"}');
    expect(bridge.getMountedSlots().size).toBe(1);

    engine.apply('{"pass":"variant","title":"Version B","archetype":"landing-hero"}');
    expect(bridge.getMountedSlots().size).toBe(0);

    engine.apply('{"pass":"slot","id":"hero","title":"Welcome"}');
    expect(bridge.getMountedSlots().size).toBe(1);

    bridge.destroy();
  });
});
