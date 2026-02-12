import { describe, it, expect } from 'vitest';
import { parseLine, extractSlotData, createLineSplitter } from './parser.js';

describe('parseLine', () => {
  it('parses valid skeleton line', () => {
    const result = parseLine('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
    expect(result.error).toBeNull();
    expect(result.line).toEqual({ pass: 'skeleton', archetype: 'dashboard-sidebar' });
  });

  it('parses valid theme line', () => {
    const result = parseLine('{"pass":"theme","mode":"dark","accent":"#6366f1"}');
    expect(result.error).toBeNull();
    expect(result.line?.pass).toBe('theme');
  });

  it('parses valid slot line', () => {
    const result = parseLine('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k"}');
    expect(result.error).toBeNull();
    expect(result.line?.pass).toBe('slot');
  });

  it('parses valid variant line', () => {
    const result = parseLine('{"pass":"variant","title":"Concept B","archetype":"landing-hero"}');
    expect(result.error).toBeNull();
    expect(result.line?.pass).toBe('variant');
  });

  it('parses valid delta line', () => {
    const result = parseLine('{"pass":"delta","target":"theme","mode":"dark"}');
    expect(result.error).toBeNull();
    expect(result.line?.pass).toBe('delta');
  });

  it('parses line with channel', () => {
    const result = parseLine('{"pass":"slot","id":"nav","items":["a"],"channel":"nav-stream"}');
    expect(result.error).toBeNull();
    expect((result.line as any).channel).toBe('nav-stream');
  });

  it('rejects empty line', () => {
    expect(parseLine('').error).toBe('Empty line');
    expect(parseLine('   ').error).toBe('Empty line');
  });

  it('rejects invalid JSON', () => {
    expect(parseLine('{bad json').error).toMatch(/Invalid JSON/);
  });

  it('rejects non-object', () => {
    expect(parseLine('"string"').error).toBe('Line must be a JSON object');
    expect(parseLine('[1,2]').error).toBe('Line must be a JSON object');
  });

  it('rejects missing pass field', () => {
    expect(parseLine('{"archetype":"foo"}').error).toMatch(/Missing.*pass/);
  });

  it('rejects unknown pass type', () => {
    expect(parseLine('{"pass":"unknown"}').error).toMatch(/Unknown pass/);
  });

  it('rejects skeleton without archetype', () => {
    expect(parseLine('{"pass":"skeleton"}').error).toMatch(/archetype/);
  });

  it('rejects slot without id', () => {
    expect(parseLine('{"pass":"slot","label":"foo"}').error).toMatch(/id/);
  });

  it('rejects variant without title', () => {
    expect(parseLine('{"pass":"variant"}').error).toMatch(/title/);
  });

  it('rejects delta without valid target', () => {
    expect(parseLine('{"pass":"delta","target":"invalid"}').error).toMatch(/target/);
  });

  it('rejects delta slot without id', () => {
    expect(parseLine('{"pass":"delta","target":"slot"}').error).toMatch(/id/);
  });

  it('rejects non-string channel', () => {
    expect(parseLine('{"pass":"theme","channel":123}').error).toMatch(/channel/);
  });
});

describe('extractSlotData', () => {
  it('strips protocol fields', () => {
    const data = extractSlotData({ pass: 'slot', id: 'metric.0', label: 'MRR', value: '$12k', channel: 'main' });
    expect(data).toEqual({ label: 'MRR', value: '$12k' });
  });

  it('strips delta-specific fields', () => {
    const data = extractSlotData({ pass: 'delta', target: 'slot', id: 'nav', items: ['a', 'b'] });
    expect(data).toEqual({ items: ['a', 'b'] });
  });
});

describe('createLineSplitter', () => {
  it('splits complete lines', () => {
    const splitter = createLineSplitter();
    const lines = splitter.push('line1\nline2\n');
    expect(lines).toEqual(['line1', 'line2']);
  });

  it('buffers partial lines', () => {
    const splitter = createLineSplitter();
    expect(splitter.push('partial')).toEqual([]);
    expect(splitter.push(' line\n')).toEqual(['partial line']);
  });

  it('flushes remaining buffer', () => {
    const splitter = createLineSplitter();
    splitter.push('no newline');
    expect(splitter.flush()).toEqual(['no newline']);
  });

  it('skips empty lines', () => {
    const splitter = createLineSplitter();
    expect(splitter.push('a\n\n\nb\n')).toEqual(['a', 'b']);
  });

  it('handles multiple chunks', () => {
    const splitter = createLineSplitter();
    expect(splitter.push('{"pass":"ske')).toEqual([]);
    expect(splitter.push('leton","archetype":"dashboard-sidebar"}\n')).toEqual(['{"pass":"skeleton","archetype":"dashboard-sidebar"}']);
  });
});
