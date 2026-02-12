#!/usr/bin/env node

/**
 * Cerebras Predicted Outputs benchmark for JSONL render protocol.
 *
 * Tests three scenarios:
 *   1. Baseline — normal generation, no prediction
 *   2. Template prediction — archetype template as predicted output
 *   3. Update prediction — previous output as prediction, small change requested
 *
 * Usage: node cerebras-predicted.mjs
 * Requires: CEREBRAS_API_KEY env var (sourced from ~/.secrets/cerebras.env)
 */

import { RenderEngine, registerArchetype, createLineSplitter } from '../dist/render/index.js';
import { ALL_ARCHETYPES } from '../dist/render/archetypes/types.js';
import { SYSTEM_PROMPT } from './render-prompt.mjs';

for (const a of ALL_ARCHETYPES) registerArchetype(a);

const API_KEY = process.env.CEREBRAS_API_KEY;
if (!API_KEY) {
  console.error('CEREBRAS_API_KEY not set. Source ~/.secrets/cerebras.env first.');
  process.exit(1);
}

const API_URL = 'https://api.cerebras.ai/v1/chat/completions';
const MODEL = 'gpt-oss-120b';

// ── Templates for predicted output ──────────────────────────────────

const TEMPLATES = {
  'dashboard-sidebar': [
    '{"pass":"skeleton","archetype":"dashboard-sidebar"}',
    '{"pass":"theme","mode":"dark","accent":"#6366f1","radius":"md","font":"sans","spacing":"normal"}',
    '{"pass":"slot","id":"nav","items":["Overview","Analytics","Reports","Settings"]}',
    '{"pass":"slot","id":"metric.0","label":"Total Revenue","value":"$48,200","trend":"+12%","trendDirection":"up"}',
    '{"pass":"slot","id":"metric.1","label":"Active Users","value":"2,847","trend":"+5.2%","trendDirection":"up"}',
    '{"pass":"slot","id":"metric.2","label":"Conversion Rate","value":"3.2%","trend":"-0.4%","trendDirection":"down"}',
    '{"pass":"slot","id":"chart.0","type":"bar","title":"Monthly Revenue","data":[12400,18200,15800,22100,19500,24800],"labels":["Jul","Aug","Sep","Oct","Nov","Dec"]}',
  ].join('\n'),

  'kanban-board': [
    '{"pass":"skeleton","archetype":"kanban-board"}',
    '{"pass":"theme","mode":"dark","accent":"#f59e0b","radius":"md","font":"sans","spacing":"normal"}',
    '{"pass":"slot","id":"column.0","title":"To Do","color":"#64748b"}',
    '{"pass":"slot","id":"column.1","title":"In Progress","color":"#3b82f6"}',
    '{"pass":"slot","id":"column.2","title":"Done","color":"#22c55e"}',
    '{"pass":"slot","id":"card.0","column":"To Do","title":"Design landing page","description":"Create wireframes and mockups","tags":["Design","P1"],"assignee":"Alice"}',
    '{"pass":"slot","id":"card.1","column":"In Progress","title":"Fix payment bug","description":"Stripe webhook failing on retry","tags":["Bug","Urgent"],"assignee":"Bob"}',
    '{"pass":"slot","id":"card.2","column":"Done","title":"Deploy v2.0","description":"Production release with new features","tags":["DevOps"],"assignee":"Carol"}',
  ].join('\n'),

  'chat-interface': [
    '{"pass":"skeleton","archetype":"chat-interface"}',
    '{"pass":"theme","mode":"dark","accent":"#8b5cf6","radius":"lg","font":"sans","spacing":"normal"}',
    '{"pass":"slot","id":"sidebar.0","title":"Conversations","items":["General","Support","Random"]}',
    '{"pass":"slot","id":"message.0","role":"user","content":"Hello, how can I get started?","timestamp":"2:30 PM"}',
    '{"pass":"slot","id":"message.1","role":"assistant","content":"Welcome! I can help you set up your account. What would you like to do first?","timestamp":"2:31 PM"}',
    '{"pass":"slot","id":"input","placeholder":"Type a message..."}',
  ].join('\n'),
};

// ── API call ────────────────────────────────────────────────────────

async function callCerebras({ messages, prediction = null, temperature = 0 }) {
  const body = {
    model: MODEL,
    messages,
    temperature,
    max_tokens: 2048,
    stream: false,
  };

  if (prediction) {
    body.prediction = { type: 'content', content: prediction };
  }

  const t0 = performance.now();
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Cerebras ${res.status}: ${err.slice(0, 300)}`);
  }

  const elapsed = performance.now() - t0;
  const data = await res.json();

  const choice = data.choices?.[0];
  const usage = data.usage || {};
  const predictionDetails = usage.completion_tokens_details || {};

  return {
    content: choice?.message?.content || '',
    elapsed: Math.round(elapsed),
    promptTokens: usage.prompt_tokens || 0,
    completionTokens: usage.completion_tokens || 0,
    acceptedPrediction: predictionDetails.accepted_prediction_tokens || 0,
    rejectedPrediction: predictionDetails.rejected_prediction_tokens || 0,
    totalTokens: usage.total_tokens || 0,
  };
}

// ── Validate output ─────────────────────────────────────────────────

function validateOutput(content) {
  const engine = new RenderEngine();
  const lines = content.split('\n').filter(l => l.trim());
  let valid = 0, errors = 0;

  for (const line of lines) {
    try {
      engine.apply(line.trim());
      valid++;
    } catch {
      errors++;
    }
  }

  const v = engine.getVariant();
  return {
    totalLines: lines.length,
    valid,
    errors,
    archetype: v?.archetype || 'none',
    slots: [...(v?.slots.keys() || [])],
  };
}

// ── Print result ────────────────────────────────────────────────────

function printResult(label, result, validation) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  ${label}`);
  console.log('═'.repeat(60));
  console.log(`  Time:            ${result.elapsed}ms`);
  console.log(`  Prompt tokens:   ${result.promptTokens}`);
  console.log(`  Output tokens:   ${result.completionTokens}`);

  if (result.acceptedPrediction > 0 || result.rejectedPrediction > 0) {
    const total = result.acceptedPrediction + result.rejectedPrediction;
    const ratio = total > 0 ? ((result.acceptedPrediction / total) * 100).toFixed(1) : '0';
    console.log(`  Accepted pred:   ${result.acceptedPrediction} (${ratio}% match)`);
    console.log(`  Rejected pred:   ${result.rejectedPrediction}`);
  }

  console.log(`  Valid lines:     ${validation.valid}/${validation.totalLines}`);
  console.log(`  Archetype:       ${validation.archetype}`);
  console.log(`  Slots:           ${validation.slots.join(', ')}`);

  // Show effective tok/s
  const tokPerSec = result.completionTokens / (result.elapsed / 1000);
  console.log(`  Effective speed: ${tokPerSec.toFixed(0)} tok/s`);
}

// ── Run tests ───────────────────────────────────────────────────────

async function main() {
  const prompt = 'a sales analytics dashboard with revenue metrics and a chart';

  console.log('Cerebras Predicted Outputs — JSONL Render Protocol Benchmark');
  console.log(`Model: ${MODEL}`);
  console.log(`Prompt: "${prompt}"`);

  // ── Test 1: Baseline (no prediction) ──
  console.log('\n⏳ Test 1: Baseline (no prediction)...');
  const baseline = await callCerebras({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Generate a UI for: ${prompt}` },
    ],
  });
  const baselineVal = validateOutput(baseline.content);
  printResult('TEST 1: Baseline (no prediction)', baseline, baselineVal);

  // ── Test 2: Template prediction ──
  // Use dashboard-sidebar template since the prompt is about analytics
  console.log('\n⏳ Test 2: Template prediction (dashboard-sidebar)...');
  const templatePred = await callCerebras({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Generate a UI for: ${prompt}` },
    ],
    prediction: TEMPLATES['dashboard-sidebar'],
  });
  const templateVal = validateOutput(templatePred.content);
  printResult('TEST 2: Template prediction', templatePred, templateVal);

  // ── Test 3: Update prediction (use baseline output, ask for change) ──
  console.log('\n⏳ Test 3: Update prediction (change accent + add metric)...');
  const updatePred = await callCerebras({
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Generate a UI for: ${prompt}` },
      { role: 'assistant', content: baseline.content },
      { role: 'user', content: 'Update: change the accent color to #ef4444 (red) and add a metric for "Churn Rate" at 2.1% trending down' },
    ],
    prediction: baseline.content,
  });
  const updateVal = validateOutput(updatePred.content);
  printResult('TEST 3: Update (previous output as prediction)', updatePred, updateVal);

  // ── Summary ──
  console.log(`\n${'═'.repeat(60)}`);
  console.log('  SUMMARY');
  console.log('═'.repeat(60));

  const t1Speed = baseline.completionTokens / (baseline.elapsed / 1000);
  const t2Speed = templatePred.completionTokens / (templatePred.elapsed / 1000);
  const t3Speed = updatePred.completionTokens / (updatePred.elapsed / 1000);

  console.log(`  Baseline:   ${baseline.elapsed}ms  ${t1Speed.toFixed(0)} tok/s`);
  console.log(`  Template:   ${templatePred.elapsed}ms  ${t2Speed.toFixed(0)} tok/s  (${templatePred.acceptedPrediction} accepted / ${templatePred.acceptedPrediction + templatePred.rejectedPrediction} predicted)`);
  console.log(`  Update:     ${updatePred.elapsed}ms  ${t3Speed.toFixed(0)} tok/s  (${updatePred.acceptedPrediction} accepted / ${updatePred.acceptedPrediction + updatePred.rejectedPrediction} predicted)`);

  if (templatePred.acceptedPrediction > 0) {
    const speedup = (baseline.elapsed / templatePred.elapsed).toFixed(2);
    console.log(`\n  Template speedup: ${speedup}x vs baseline`);
  }
  if (updatePred.acceptedPrediction > 0) {
    const speedup = (baseline.elapsed / updatePred.elapsed).toFixed(2);
    console.log(`  Update speedup:   ${speedup}x vs baseline`);
  }
}

main().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
