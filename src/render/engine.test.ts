import { describe, it, expect, beforeEach } from 'vitest';
import { RenderEngine, registerArchetype, computeThemeVars } from './engine.js';
import { DEFAULT_THEME } from './types.js';
import type { ArchetypeDefinition } from './types.js';

// Register test archetypes
const testArchetype: ArchetypeDefinition = {
  name: 'test-dashboard',
  description: 'Test dashboard',
  slots: [
    { id: 'nav', type: 'nav', required: true },
    { id: 'metric', type: 'metric', indexed: true },
    { id: 'chart', type: 'chart', indexed: true },
  ],
};

registerArchetype(testArchetype);

describe('RenderEngine', () => {
  let engine: RenderEngine;

  beforeEach(() => {
    engine = new RenderEngine();
  });

  describe('skeleton pass', () => {
    it('creates a variant and sets archetype', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      const state = engine.getState();
      expect(state.variants).toHaveLength(1);
      expect(state.variants[0].archetype).toBe('test-dashboard');
      expect(state.linesProcessed).toBe(1);
    });

    it('clears slots on new skeleton', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":["a"]}');
      expect(engine.getFilledSlotIds()).toEqual(['nav']);
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(engine.getFilledSlotIds()).toEqual([]);
    });
  });

  describe('theme pass', () => {
    it('updates theme state', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"theme","mode":"dark","accent":"#ff0000","radius":"lg"}');
      const variant = engine.getVariant();
      expect(variant?.theme.mode).toBe('dark');
      expect(variant?.theme.accent).toBe('#ff0000');
      expect(variant?.theme.radius).toBe('lg');
    });

    it('preserves unset theme fields', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"theme","mode":"dark"}');
      const variant = engine.getVariant();
      expect(variant?.theme.accent).toBe(DEFAULT_THEME.accent);
      expect(variant?.theme.font).toBe(DEFAULT_THEME.font);
    });
  });

  describe('slot pass', () => {
    it('fills a slot', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":["Overview","Settings"]}');
      const slot = engine.getSlot('nav');
      expect(slot).toEqual({ items: ['Overview', 'Settings'] });
    });

    it('replaces existing slot data', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$10k"}');
      engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$15k"}');
      expect(engine.getSlot('metric.0')).toEqual({ label: 'MRR', value: '$15k' });
    });

    it('errors if no skeleton yet', () => {
      engine.apply('{"pass":"slot","id":"nav","items":[]}');
      const state = engine.getState();
      expect(state.errors).toHaveLength(1);
      expect(state.errors[0]).toMatch(/before skeleton/);
    });

    it('tracks filled slot IDs', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":[]}');
      engine.apply('{"pass":"slot","id":"metric.0","label":"A","value":"1"}');
      engine.apply('{"pass":"slot","id":"metric.1","label":"B","value":"2"}');
      expect(engine.getFilledSlotIds()).toEqual(['nav', 'metric.0', 'metric.1']);
    });
  });

  describe('variant pass', () => {
    it('creates a new variant', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":["a"]}');
      engine.apply('{"pass":"variant","title":"Concept B"}');
      const state = engine.getState();
      expect(state.variants).toHaveLength(2);
      expect(state.activeVariantIndex).toBe(1);
    });

    it('variant with archetype acts as implicit skeleton', () => {
      engine.apply('{"pass":"variant","title":"Concept A","archetype":"test-dashboard"}');
      const variant = engine.getVariant();
      expect(variant?.archetype).toBe('test-dashboard');
      expect(variant?.title).toBe('Concept A');
    });

    it('preserves previous variant state', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":["a"]}');
      engine.apply('{"pass":"variant","title":"Concept B","archetype":"test-dashboard"}');

      // New variant has empty slots
      expect(engine.getFilledSlotIds()).toEqual([]);
      // Old variant still has its slots
      expect(engine.getFilledSlotIds(0)).toEqual(['nav']);
    });
  });

  describe('delta pass', () => {
    it('patches theme', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"theme","mode":"light","accent":"#000"}');
      engine.apply('{"pass":"delta","target":"theme","mode":"dark"}');
      expect(engine.getVariant()?.theme.mode).toBe('dark');
      expect(engine.getVariant()?.theme.accent).toBe('#000'); // preserved
    });

    it('patches slot data (merge)', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$10k","trend":"+5%"}');
      engine.apply('{"pass":"delta","target":"slot","id":"metric.0","value":"$15k"}');
      const slot = engine.getSlot('metric.0');
      expect(slot?.label).toBe('MRR'); // preserved
      expect(slot?.value).toBe('$15k'); // updated
      expect(slot?.trend).toBe('+5%'); // preserved
    });

    it('delta on unfilled slot acts as fill', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"delta","target":"slot","id":"metric.0","label":"New","value":"1"}');
      expect(engine.getSlot('metric.0')).toEqual({ label: 'New', value: '1' });
    });
  });

  describe('event system', () => {
    it('fires skeleton event', () => {
      let received: string | null = null;
      engine.onPass('skeleton', (arch) => { received = arch as string; });
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(received).toBe('test-dashboard');
    });

    it('fires slot event', () => {
      let received: any = null;
      engine.onPass('slot', (data) => { received = data; });
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":["a"]}');
      expect(received).toEqual({ id: 'nav', data: { items: ['a'] } });
    });

    it('fires error event on invalid line', () => {
      let errorMsg: string | null = null;
      engine.onError((msg) => { errorMsg = msg as string; });
      engine.apply('not valid json');
      expect(errorMsg).not.toBeNull();
    });

    it('unsubscribe works', () => {
      let count = 0;
      const unsub = engine.onPass('skeleton', () => { count++; });
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(count).toBe(1);
      unsub();
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(count).toBe(1);
    });
  });

  describe('Carapace scan gate', () => {
    it('blocks lines that fail scan', () => {
      const scanEngine = new RenderEngine({
        scan: () => ({ action: 'BLOCK', score: 100, findings: [{ type: 'injection' }] }),
      });
      let threat = false;
      scanEngine.onThreat(() => { threat = true; });
      scanEngine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(threat).toBe(true);
      expect(scanEngine.getState().linesBlocked).toBe(1);
      expect(scanEngine.getState().linesProcessed).toBe(0);
    });

    it('passes lines that pass scan', () => {
      const scanEngine = new RenderEngine({
        scan: () => ({ action: 'PASS', score: 0, findings: [] }),
      });
      scanEngine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(scanEngine.getState().linesProcessed).toBe(1);
      expect(scanEngine.getState().linesBlocked).toBe(0);
    });
  });

  describe('reset', () => {
    it('clears all state', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      engine.apply('{"pass":"slot","id":"nav","items":[]}');
      engine.reset();
      const state = engine.getState();
      expect(state.variants).toHaveLength(0);
      expect(state.linesProcessed).toBe(0);
    });
  });

  describe('remaining slots', () => {
    it('reports unfilled non-indexed slots', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dashboard"}');
      expect(engine.getRemainingSlotIds()).toEqual(['nav']);
      engine.apply('{"pass":"slot","id":"nav","items":[]}');
      expect(engine.getRemainingSlotIds()).toEqual([]);
    });
  });
});

describe('computeThemeVars', () => {
  it('returns CSS vars for default theme', () => {
    const vars = computeThemeVars(DEFAULT_THEME);
    expect(vars['--hr-mode']).toBe('light');
    expect(vars['--hr-accent']).toBe('#6366f1');
    expect(vars['--hr-bg']).toBe('#ffffff');
    expect(vars['--hr-font']).toContain('sans-serif');
  });

  it('dark mode changes bg colors', () => {
    const vars = computeThemeVars({ ...DEFAULT_THEME, mode: 'dark' });
    expect(vars['--hr-bg']).toBe('#0f0f23');
    expect(vars['--hr-text']).toBe('#e2e8f0');
  });

  it('respects radius scale', () => {
    const lgVars = computeThemeVars({ ...DEFAULT_THEME, radius: 'lg' });
    const noneVars = computeThemeVars({ ...DEFAULT_THEME, radius: 'none' });
    expect(lgVars['--hr-radius-md']).toBe('0.75rem');
    expect(noneVars['--hr-radius-md']).toBe('0');
  });
});
