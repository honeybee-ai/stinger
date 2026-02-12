import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { RenderEngine } from '../../render/index.js';
import { registerAllArchetypes } from '../../render/archetypes/index.js';
import { StingerBridge } from '../../bridge.js';
import { adoptComponent, clearRegistry } from '../../registry.js';

describe('Legacy component adoption', () => {
  let engine: RenderEngine;
  let target: HTMLElement;

  beforeAll(() => {
    registerAllArchetypes();
  });

  beforeEach(() => {
    clearRegistry();
    engine = new RenderEngine();
    registerAllArchetypes();
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  it('renders a legacy element via adapter', () => {
    // Register a plain div as a metric component
    adoptComponent('metric', 'div', {
      setData(el: HTMLElement, data: Record<string, unknown>) {
        el.textContent = `${data.label}: ${data.value}`;
        el.dataset.label = String(data.label || '');
      },
    });

    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    const slots = bridge.getMountedSlots();
    expect(slots.size).toBe(1);

    const el = slots.get('metric.0')!.element;
    expect(el.textContent).toBe('MRR: $12k');
    expect(el.dataset.label).toBe('MRR');

    bridge.destroy();
    document.body.removeChild(target);
  });

  it('updates legacy element data on re-apply', () => {
    adoptComponent('metric', 'div', {
      setData(el: HTMLElement, data: Record<string, unknown>) {
        el.textContent = String(data.value || '');
      },
    });

    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","value":"$12k"}');

    let el = bridge.getMountedSlots().get('metric.0')!.element;
    expect(el.textContent).toBe('$12k');

    engine.apply('{"pass":"slot","id":"metric.0","value":"$15k"}');
    el = bridge.getMountedSlots().get('metric.0')!.element;
    expect(el.textContent).toBe('$15k');

    bridge.destroy();
    document.body.removeChild(target);
  });

  it('handles mixed built-in and legacy components', () => {
    // Only register metric as legacy, leave nav unregistered
    adoptComponent('metric', 'span', {
      setData(el: HTMLElement, data: Record<string, unknown>) {
        el.textContent = String(data.value || '');
      },
    });

    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","value":"100"}');
    // nav has no registration — should be silently skipped
    engine.apply('{"pass":"slot","id":"nav","items":["Home"]}');

    const slots = bridge.getMountedSlots();
    // metric should be mounted, nav should not (no component registered)
    expect(slots.has('metric.0')).toBe(true);
    expect(slots.has('nav')).toBe(false);

    bridge.destroy();
    document.body.removeChild(target);
  });
});
