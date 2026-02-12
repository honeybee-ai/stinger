#!/usr/bin/env node

/**
 * Headless Ollama → RenderEngine benchmark.
 * Tests all available Ollama models for JSONL render protocol compliance.
 *
 * Usage: node examples/ollama-headless.mjs [model-filter]
 *   node examples/ollama-headless.mjs                # all chat models
 *   node examples/ollama-headless.mjs qwen           # only models matching "qwen"
 *   node examples/ollama-headless.mjs gemma2:9b      # specific model
 */

import { RenderEngine, registerArchetype, createLineSplitter } from '../dist/render/index.js';
import { ALL_ARCHETYPES } from '../dist/render/archetypes/types.js';
import { SYSTEM_PROMPT, buildUserPrompt } from './render-prompt.mjs';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const FILTER = process.argv[2] || '';

// Embedding models can't chat
const SKIP_MODELS = new Set(['snowflake-arctic-embed:latest', 'nomic-embed-text:latest']);

// Register all archetypes
for (const arch of ALL_ARCHETYPES) {
  registerArchetype(arch);
}

// ── Helpers ───────────────────────────────────────────────────────────

async function listModels() {
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  const data = await res.json();
  return data.models
    .map(m => m.name)
    .filter(n => !SKIP_MODELS.has(n))
    .filter(n => !FILTER || n.includes(FILTER));
}

async function streamChat(model, prompt) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      stream: true,
      options: { temperature: 0.3, num_predict: 2048 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama ${res.status}: ${await res.text()}`);
  }

  return res.body;
}

/**
 * Read Ollama NDJSON stream, accumulate tokens, split into complete lines.
 * Returns { lines, rawOutput, tokensPerSec, totalTokens, durationMs }.
 */
async function collectLines(stream) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const splitter = createLineSplitter();
  const ndjsonSplitter = createLineSplitter(); // for Ollama's NDJSON chunks

  let rawOutput = '';
  let totalTokens = 0;
  let durationMs = 0;
  const allLines = [];
  const start = Date.now();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    const ndjsonLines = ndjsonSplitter.push(chunk);

    for (const ndjsonLine of ndjsonLines) {
      let parsed;
      try {
        parsed = JSON.parse(ndjsonLine);
      } catch {
        continue;
      }

      if (parsed.done) {
        totalTokens = parsed.eval_count || totalTokens;
        durationMs = parsed.eval_duration ? parsed.eval_duration / 1e6 : Date.now() - start;
        continue;
      }

      const token = parsed.message?.content || '';
      rawOutput += token;

      const lines = splitter.push(token);
      allLines.push(...lines);
    }
  }

  // Flush remaining
  const remaining = ndjsonSplitter.flush();
  for (const ndjsonLine of remaining) {
    try {
      const parsed = JSON.parse(ndjsonLine);
      if (parsed.message?.content) {
        rawOutput += parsed.message.content;
        allLines.push(...splitter.push(parsed.message.content));
      }
    } catch { /* skip */ }
  }
  allLines.push(...splitter.flush());

  const tokensPerSec = durationMs > 0 ? (totalTokens / (durationMs / 1000)).toFixed(1) : '?';

  return { lines: allLines, rawOutput, tokensPerSec, totalTokens, durationMs: Math.round(durationMs) };
}

/**
 * Benchmark a single model.
 */
async function benchmarkModel(model) {
  const engine = new RenderEngine();
  const prompt = buildUserPrompt('A project management dashboard with task metrics, team progress chart, and recent activity table');

  const stream = await streamChat(model, prompt);
  const { lines, rawOutput, tokensPerSec, totalTokens, durationMs } = await collectLines(stream);

  const results = {
    model,
    totalLines: lines.length,
    validLines: 0,
    errors: [],
    archetype: null,
    slotsSet: [],
    tokensPerSec,
    totalTokens,
    durationMs,
    skeletonFirst: false,
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Check if it looks like JSON
    if (!line.startsWith('{')) {
      results.errors.push(`Line ${i}: not JSON: "${line.slice(0, 60)}"`);
      continue;
    }

    try {
      engine.apply(line);
      results.validLines++;
    } catch (e) {
      results.errors.push(`Line ${i}: engine error: ${e.message}`);
    }
  }

  // Check engine state
  const state = engine.getState();
  if (state.errors.length > 0) {
    // Some lines parsed as JSON but were rejected by engine
    results.validLines -= state.errors.length;
    results.errors.push(...state.errors.map(e => `Engine: ${e}`));
  }

  const variant = engine.getVariant();
  if (variant) {
    results.archetype = variant.archetype;
    results.slotsSet = Array.from(variant.slots.keys());
    results.skeletonFirst = results.archetype !== null;
  }

  // Check if raw output has non-JSON garbage
  const nonJsonLines = rawOutput.split('\n').filter(l => {
    const t = l.trim();
    return t && !t.startsWith('{');
  });
  if (nonJsonLines.length > 0) {
    results.errors.push(`${nonJsonLines.length} non-JSON lines in output`);
  }

  return results;
}

// ── Main ──────────────────────────────────────────────────────────────

async function main() {
  const models = await listModels();

  if (models.length === 0) {
    console.error('No models found. Is Ollama running?');
    process.exit(1);
  }

  console.log(`\nBenchmarking ${models.length} models against Hive Render Protocol\n`);
  console.log('Prompt: "A project management dashboard with task metrics, team progress chart, and recent activity table"\n');
  console.log('─'.repeat(100));

  const allResults = [];

  for (const model of models) {
    process.stdout.write(`Testing ${model.padEnd(30)} `);

    try {
      const result = await benchmarkModel(model);
      allResults.push(result);

      const pct = result.totalLines > 0
        ? Math.round((result.validLines / result.totalLines) * 100)
        : 0;
      const status = pct === 100 ? '\x1b[32mPASS\x1b[0m' : pct >= 80 ? '\x1b[33mPART\x1b[0m' : '\x1b[31mFAIL\x1b[0m';

      console.log(
        `${status}  ${String(result.validLines).padStart(2)}/${String(result.totalLines).padStart(2)} valid (${String(pct).padStart(3)}%)  ` +
        `arch=${(result.archetype || 'none').padEnd(20)} ` +
        `slots=${String(result.slotsSet.length).padStart(2)}  ` +
        `${String(result.tokensPerSec).padStart(6)} tok/s  ` +
        `${String(result.durationMs).padStart(5)}ms`
      );

      if (result.errors.length > 0 && result.errors.length <= 5) {
        for (const err of result.errors) {
          console.log(`      \x1b[90m${err}\x1b[0m`);
        }
      } else if (result.errors.length > 5) {
        for (const err of result.errors.slice(0, 3)) {
          console.log(`      \x1b[90m${err}\x1b[0m`);
        }
        console.log(`      \x1b[90m...and ${result.errors.length - 3} more errors\x1b[0m`);
      }
    } catch (e) {
      console.log(`\x1b[31mERROR\x1b[0m  ${e.message}`);
      allResults.push({ model, error: e.message });
    }
  }

  // Summary
  console.log('\n' + '─'.repeat(100));
  console.log('\nSummary:');

  const perfect = allResults.filter(r => r.validLines > 0 && r.validLines === r.totalLines);
  const partial = allResults.filter(r => r.validLines > 0 && r.validLines < r.totalLines);
  const failed = allResults.filter(r => r.error || (r.validLines === 0 && !r.error));

  console.log(`  ${perfect.length} models with 100% valid output: ${perfect.map(r => r.model).join(', ') || 'none'}`);
  console.log(`  ${partial.length} models with partial output: ${partial.map(r => r.model).join(', ') || 'none'}`);
  console.log(`  ${failed.length} models failed: ${failed.map(r => r.model).join(', ') || 'none'}`);

  // Best model per tier
  const scored = allResults
    .filter(r => r.validLines > 0)
    .sort((a, b) => {
      const pctA = a.validLines / a.totalLines;
      const pctB = b.validLines / b.totalLines;
      if (pctA !== pctB) return pctB - pctA;
      return b.slotsSet?.length - a.slotsSet?.length;
    });

  if (scored.length > 0) {
    console.log(`\n  Best overall: ${scored[0].model} (${scored[0].validLines}/${scored[0].totalLines} valid, ${scored[0].slotsSet?.length} slots)`);
    const fast = scored.filter(r => parseFloat(r.tokensPerSec) > 50);
    if (fast.length > 0) {
      console.log(`  Best fast (>50 tok/s): ${fast[0].model}`);
    }
  }

  console.log('');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
