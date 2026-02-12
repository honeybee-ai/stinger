import { describe, it, expect, beforeEach } from 'vitest';
import { RenderEngine, registerArchetype } from './engine.js';
import { handleToolCall, RENDER_TOOLS } from './mcp.js';
import type { ArchetypeDefinition } from './types.js';

const testArchetype: ArchetypeDefinition = {
  name: 'test-dash',
  description: 'Test dashboard',
  slots: [
    { id: 'nav', type: 'nav', required: true },
    { id: 'metric', type: 'metric', indexed: true },
  ],
};

registerArchetype(testArchetype);

describe('MCP render tools', () => {
  let engine: RenderEngine;

  beforeEach(() => {
    engine = new RenderEngine();
  });

  describe('render_apply', () => {
    it('applies JSONL lines and returns state', () => {
      const result = handleToolCall(engine, 'render_apply', {
        jsonl: '{"pass":"skeleton","archetype":"test-dash"}\n{"pass":"slot","id":"nav","items":["a"]}',
      });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.ok).toBe(true);
      expect(parsed.linesApplied).toBe(2);
      expect(parsed.state.archetype).toBe('test-dash');
      expect(parsed.state.slotsFilled).toContain('nav');
    });

    it('reports errors for invalid lines', () => {
      const result = handleToolCall(engine, 'render_apply', {
        jsonl: 'not json',
      });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.ok).toBe(false);
      expect(parsed.errors.length).toBeGreaterThan(0);
    });

    it('rejects missing jsonl param', () => {
      const result = handleToolCall(engine, 'render_apply', {});
      expect(result.content[0].text).toMatch(/Error/);
    });
  });

  describe('render_inspect', () => {
    it('returns full state', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dash"}');
      engine.apply('{"pass":"theme","mode":"dark"}');
      engine.apply('{"pass":"slot","id":"nav","items":["x"]}');

      const result = handleToolCall(engine, 'render_inspect', {});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.variantCount).toBe(1);
      expect(parsed.variants[0].archetype).toBe('test-dash');
      expect(parsed.variants[0].theme.mode).toBe('dark');
      expect(parsed.variants[0].slots.nav).toBeDefined();
    });

    it('inspects specific variant', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dash"}');
      engine.apply('{"pass":"variant","title":"B","archetype":"test-dash"}');

      const result = handleToolCall(engine, 'render_inspect', { variantIndex: 0 });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.title).toBe('Default');
    });
  });

  describe('render_inspect_slot', () => {
    it('returns slot data', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dash"}');
      engine.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$10k"}');

      const result = handleToolCall(engine, 'render_inspect_slot', { id: 'metric.0' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.found).toBe(true);
      expect(parsed.data.label).toBe('MRR');
    });

    it('returns not found for missing slot', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dash"}');
      const result = handleToolCall(engine, 'render_inspect_slot', { id: 'missing' });
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.found).toBe(false);
    });
  });

  describe('render_reset', () => {
    it('clears state', () => {
      engine.apply('{"pass":"skeleton","archetype":"test-dash"}');
      handleToolCall(engine, 'render_reset', {});
      const result = handleToolCall(engine, 'render_get_state', {});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.variantCount).toBe(0);
    });
  });

  describe('render_list_archetypes', () => {
    it('lists registered archetypes', () => {
      const result = handleToolCall(engine, 'render_list_archetypes', {});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.length).toBeGreaterThan(0);
      const names = parsed.map((a: any) => a.name);
      expect(names).toContain('test-dash');
    });
  });

  describe('tool definitions', () => {
    it('all tools have valid schemas', () => {
      for (const tool of RENDER_TOOLS) {
        expect(tool.name).toBeTruthy();
        expect(tool.description).toBeTruthy();
        expect(tool.inputSchema.type).toBe('object');
      }
    });

    it('has exactly 6 tools', () => {
      expect(RENDER_TOOLS).toHaveLength(6);
    });
  });
});
