#!/usr/bin/env node

/**
 * Test the stream splitter with simulated token-by-token input.
 */

import { createStreamSplitter } from '../dist/render/stream-splitter.js';
import { RenderEngine, registerArchetype } from '../dist/render/index.js';
import { ALL_ARCHETYPES } from '../dist/render/archetypes/types.js';

for (const a of ALL_ARCHETYPES) registerArchetype(a);
const engine = new RenderEngine();
const lines = [];

const splitter = createStreamSplitter({
  onLine: (line) => {
    lines.push(line);
    try {
      engine.apply(line);
    } catch (e) {
      console.log('APPLY ERR:', e.message);
    }
    const parsed = JSON.parse(line);
    const pass = parsed.pass;
    const id = parsed.id || parsed.archetype || '';
    const skip = new Set(['pass', 'id', 'target', 'archetype']);
    const keys = Object.keys(parsed).filter(k => !skip.has(k));
    console.log(`  EMIT [${pass}] ${id} fields=[${keys.join(',')}]`);
  },
  onError: (e) => console.log('  ERR:', e),
}, { minTokensForEarly: 10 });

// Simulate a full JSONL stream arriving character-by-character
const fullStream =
  '{"pass":"skeleton","archetype":"dashboard-sidebar"}\n' +
  '{"pass":"theme","mode":"dark","accent":"#10b981"}\n' +
  '{"pass":"slot","id":"metric.0","label":"Revenue","value":"$48.2k","trend":"+12%","trendDirection":"up"}\n' +
  '{"pass":"slot","id":"metric.1","label":"Active Users","value":"2,847","trend":"+5%","trendDirection":"up"}\n';

console.log('=== Character-by-character streaming ===\n');

for (const char of fullStream) {
  splitter.push(char);
}
splitter.flush();

console.log('\n--- Results ---');
console.log('Total emitted lines:', lines.length);

const v = engine.getVariant();
console.log('Archetype:', v?.archetype);
console.log('Slots filled:', [...(v?.slots.keys() || [])]);

const m0 = engine.getSlot('metric.0');
console.log('metric.0:', m0);

const m1 = engine.getSlot('metric.1');
console.log('metric.1:', m1);

// Test 2: Larger chunks (more realistic — tokens are ~4 chars)
console.log('\n=== Chunk-based streaming (4 chars per token) ===\n');

const engine2 = new RenderEngine();
for (const a of ALL_ARCHETYPES) registerArchetype(a);
const lines2 = [];

const splitter2 = createStreamSplitter({
  onLine: (line) => {
    lines2.push(line);
    try { engine2.apply(line); } catch {}
    const parsed = JSON.parse(line);
    const skip = new Set(['pass', 'id', 'target', 'archetype']);
    const keys = Object.keys(parsed).filter(k => !skip.has(k));
    console.log(`  EMIT [${parsed.pass}] ${parsed.id || parsed.archetype || ''} fields=[${keys.join(',')}]`);
  },
}, { minTokensForEarly: 5 }); // Lower threshold for chunk mode

const stream2 =
  '{"pass":"skeleton","archetype":"kanban-board"}\n' +
  '{"pass":"theme","mode":"dark","accent":"#f59e0b"}\n' +
  '{"pass":"slot","id":"column.0","title":"To Do","color":"#64748b"}\n' +
  '{"pass":"slot","id":"card.0","column":"To Do","title":"Design login page","description":"Create wireframes and mockups","tags":["UI","Design"],"assignee":"Alice"}\n';

// Feed in 4-char chunks
for (let i = 0; i < stream2.length; i += 4) {
  splitter2.push(stream2.slice(i, i + 4));
}
splitter2.flush();

console.log('\n--- Results ---');
console.log('Total emitted lines:', lines2.length);
const v2 = engine2.getVariant();
console.log('Archetype:', v2?.archetype);
console.log('Slots filled:', [...(v2?.slots.keys() || [])]);
console.log('card.0:', engine2.getSlot('card.0'));

// Were there early emissions + deltas?
const earlySlots = lines2.filter(l => {
  try { return JSON.parse(l).pass === 'slot'; } catch { return false; }
});
const deltas = lines2.filter(l => {
  try { return JSON.parse(l).pass === 'delta'; } catch { return false; }
});
console.log(`\nSlot lines: ${earlySlots.length}, Delta lines: ${deltas.length}`);
if (deltas.length > 0) {
  console.log('Progressive streaming working! Deltas emitted before line completion.');
} else {
  console.log('No deltas emitted — all lines completed before early threshold.');
}
