import { describe, it, expect, beforeEach } from 'vitest';
import { RenderEngine, registerArchetype } from '../render/index.js';
import { registerAllArchetypes } from '../render/archetypes/index.js';
import { StingerBridge, parseSlotId } from '../bridge.js';
import { registerComponent, clearRegistry } from '../registry.js';
import { StingerElement } from '../components/base.js';

// Test component
let compId = 0;
function makeTestComponent() {
  const id = ++compId;
  return class extends StingerElement {
    static _id = id;
    protected render(): void {
      const label = this._data.label || '';
      const value = this._data.value || '';
      this.setContent(`<div class="metric">${label}: ${value}</div>`);
    }
  };
}

describe('StingerBridge', () => {
  let engine: RenderEngine;
  let target: HTMLElement;

  beforeEach(() => {
    clearRegistry();
    engine = new RenderEngine();
    registerAllArchetypes();
    target = document.createElement('div');
    document.body.appendChild(target);

    // Register test components
    registerComponent('metric', `test-bridge-metric-${++compId}`, makeTestComponent());
    registerComponent('nav', `test-bridge-nav-${++compId}`, makeTestComponent());
  });

  it('creates slot elements on slot pass', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    const slots = bridge.getMountedSlots();
    expect(slots.size).toBe(1);
    expect(slots.has('metric.0')).toBe(true);

    bridge.destroy();
  });

  it('updates existing slot on re-apply', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$15k"}');

    const slots = bridge.getMountedSlots();
    expect(slots.size).toBe(1);

    bridge.destroy();
  });

  it('mounts multiple slots', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');
    engine.apply('{"pass":"slot","id":"metric.1","label":"Users","value":"1234"}');

    const slots = bridge.getMountedSlots();
    expect(slots.size).toBe(2);

    bridge.destroy();
  });

  it('applies theme CSS variables to target', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"theme","mode":"dark","accent":"#ef4444"}');

    expect(target.style.getPropertyValue('--hr-mode')).toBe('dark');
    expect(target.style.getPropertyValue('--hr-accent')).toBe('#ef4444');

    bridge.destroy();
  });

  it('clears DOM on variant', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');
    expect(bridge.getMountedSlots().size).toBe(1);

    engine.apply('{"pass":"variant","title":"Alt"}');
    expect(bridge.getMountedSlots().size).toBe(0);

    bridge.destroy();
  });

  it('clears everything on destroy', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    bridge.destroy();
    expect(bridge.getMountedSlots().size).toBe(0);
    expect(target.children.length).toBe(0);
  });
});

describe('StingerBridge freeze/thaw', () => {
  let engine: RenderEngine;
  let target: HTMLElement;

  beforeEach(() => {
    clearRegistry();
    engine = new RenderEngine();
    registerAllArchetypes();
    target = document.createElement('div');
    document.body.appendChild(target);
    registerComponent('metric', `test-ft-metric-${++compId}`, makeTestComponent());
    registerComponent('nav', `test-ft-nav-${++compId}`, makeTestComponent());
  });

  it('queues mutations when frozen', () => {
    const bridge = new StingerBridge(engine, target);
    bridge.freeze();

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    // DOM should be empty — mutations are queued
    expect(target.children.length).toBe(0);
    expect(bridge.getMountedSlots().size).toBe(0);

    bridge.destroy();
  });

  it('applies all mutations on thaw', () => {
    const bridge = new StingerBridge(engine, target);
    bridge.freeze();

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"theme","mode":"dark","accent":"#ef4444"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');
    engine.apply('{"pass":"slot","id":"metric.1","label":"Users","value":"1234"}');

    expect(target.children.length).toBe(0);

    bridge.thaw();

    // In test env (no rAF), mutations apply synchronously
    expect(target.children.length).toBeGreaterThan(0);
    expect(bridge.getMountedSlots().size).toBe(2);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('dark');

    bridge.destroy();
  });

  it('auto-thaws when barrier count reaches zero', () => {
    const bridge = new StingerBridge(engine, target);
    bridge.freeze(2); // 2 sources

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    bridge.release(); // source 1 done — still frozen
    expect(target.children.length).toBe(0);
    expect(bridge.isFrozen).toBe(true);

    engine.apply('{"pass":"slot","id":"metric.1","label":"Users","value":"1234"}');

    bridge.release(); // source 2 done — auto-thaw
    expect(bridge.isFrozen).toBe(false);
    expect(bridge.getMountedSlots().size).toBe(2);

    bridge.destroy();
  });

  it('isFrozen reflects state', () => {
    const bridge = new StingerBridge(engine, target);

    expect(bridge.isFrozen).toBe(false);
    bridge.freeze();
    expect(bridge.isFrozen).toBe(true);
    bridge.thaw();
    expect(bridge.isFrozen).toBe(false);

    bridge.destroy();
  });

  it('thaw is a no-op when not frozen', () => {
    const bridge = new StingerBridge(engine, target);

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12k"}');

    // Should already be rendered
    expect(bridge.getMountedSlots().size).toBe(1);

    // thaw should not break anything
    bridge.thaw();
    expect(bridge.getMountedSlots().size).toBe(1);

    bridge.destroy();
  });

  it('release is a no-op without barrier', () => {
    const bridge = new StingerBridge(engine, target);
    bridge.freeze(); // no barrier count

    engine.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');

    bridge.release(); // should do nothing — no barrier set
    expect(bridge.isFrozen).toBe(true);

    bridge.thaw(); // manual thaw needed
    expect(bridge.isFrozen).toBe(false);

    bridge.destroy();
  });
});

describe('parseSlotId', () => {
  it('parses indexed slot', () => {
    expect(parseSlotId('metric.0')).toEqual({ type: 'metric', index: 0 });
    expect(parseSlotId('chart.12')).toEqual({ type: 'chart', index: 12 });
  });

  it('parses simple slot', () => {
    expect(parseSlotId('nav')).toEqual({ type: 'nav', index: null });
    expect(parseSlotId('hero')).toEqual({ type: 'hero', index: null });
  });

  it('handles non-numeric suffix after dot', () => {
    // "slot" is not a number, so the whole thing is the type
    expect(parseSlotId('my.custom.slot')).toEqual({ type: 'my.custom.slot', index: null });
  });

  it('parses single digit index', () => {
    expect(parseSlotId('field.5')).toEqual({ type: 'field', index: 5 });
  });
});
