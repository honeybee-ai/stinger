/**
 * WebLLM Web Worker — runs LLM inference on GPU, posts JSONL render lines.
 *
 * Messages IN:
 *   { type: 'load', model: 'model-id' }    → download + load model
 *   { type: 'generate', prompt: '...' }     → stream completion
 *   { type: 'abort' }                       → cancel generation
 *
 * Messages OUT:
 *   { type: 'progress', text, progress }    → model download progress
 *   { type: 'ready' }                       → model loaded
 *   { type: 'render', line }                → complete JSONL render line
 *   { type: 'token', token }                → raw token (for stats)
 *   { type: 'done', stats }                 → generation complete
 *   { type: 'error', message }              → error
 */

import { CreateMLCEngine } from 'https://esm.run/@mlc-ai/web-llm@0.2.80';

let engine = null;
let abortController = null;

// ── Inline stream splitter (can't import stinger bundle in Worker — DOM deps) ──
function createWorkerSplitter(onLine, minTokens = 15) {
  let buffer = '';
  let tokensSinceLine = 0;
  let pending = null; // { id, emittedFields: Set, lastJson: string }

  function extractPassAndId(s) {
    const pm = s.match(/"pass"\s*:\s*"([^"]+)"/);
    const im = s.match(/"id"\s*:\s*"([^"]+)"/);
    return { pass: pm?.[1] ?? null, id: im?.[1] ?? null };
  }

  function tryParse(s) {
    let a = s.trim();
    if (a.endsWith(',')) a = a.slice(0, -1);
    const ob = (a.match(/\{/g) || []).length;
    const cb = (a.match(/\}/g) || []).length;
    const oq = (a.match(/\[/g) || []).length;
    const cq = (a.match(/\]/g) || []).length;
    for (let i = 0; i < oq - cq; i++) a += ']';
    for (let i = 0; i < ob - cb; i++) a += '}';
    try {
      const p = JSON.parse(a);
      return typeof p === 'object' && p && !Array.isArray(p) ? p : {};
    } catch {
      const lc = s.lastIndexOf(',');
      return lc > 0 ? tryParse(s.slice(0, lc)) : {};
    }
  }

  function tryEarly() {
    const t = buffer.trim();
    if (!t.startsWith('{')) return;
    const { pass, id } = extractPassAndId(t);
    if (pass !== 'slot' || !id) return;
    const fields = tryParse(t);
    if (!fields.pass || !fields.id) return;
    const fk = new Set(Object.keys(fields).filter(k => k !== 'pass' && k !== 'id'));
    if (fk.size === 0) return;

    if (!pending || pending.id !== id) {
      pending = { id, emittedFields: new Set(), lastJson: '' };
      const line = JSON.stringify(fields);
      if (line !== pending.lastJson) {
        pending.lastJson = line;
        for (const k of fk) pending.emittedFields.add(k);
        onLine(line);
      }
    } else {
      const nf = {};
      let hasNew = false;
      for (const k of fk) {
        if (!pending.emittedFields.has(k)) {
          nf[k] = fields[k]; pending.emittedFields.add(k); hasNew = true;
        } else {
          const nv = JSON.stringify(fields[k]);
          if (!pending.lastJson.includes(`"${k}":${nv}`) && !pending.lastJson.includes(`"${k}": ${nv}`)) {
            nf[k] = fields[k]; hasNew = true;
          }
        }
      }
      if (hasNew) {
        const line = JSON.stringify({ pass: 'delta', target: 'slot', id, ...nf });
        pending.lastJson = JSON.stringify(fields);
        onLine(line);
      }
    }
  }

  function processComplete(raw) {
    const t = raw.trim();
    if (!t || !t.startsWith('{')) return;
    if (pending) {
      try {
        const p = JSON.parse(t);
        if (p.pass === 'slot' && p.id === pending.id) {
          const nf = {};
          let hasNew = false;
          for (const [k, v] of Object.entries(p)) {
            if (k === 'pass' || k === 'id') continue;
            if (!pending.emittedFields.has(k)) { nf[k] = v; hasNew = true; }
          }
          if (hasNew) onLine(JSON.stringify({ pass: 'delta', target: 'slot', id: pending.id, ...nf }));
          pending = null;
          return;
        }
      } catch {}
      pending = null;
    }
    onLine(t);
  }

  return {
    push(token) {
      buffer += token;
      tokensSinceLine++;
      let ni;
      while ((ni = buffer.indexOf('\n')) !== -1) {
        processComplete(buffer.slice(0, ni));
        buffer = buffer.slice(ni + 1);
        tokensSinceLine = 0;
      }
      if (tokensSinceLine >= minTokens && buffer.trim().length > 0) tryEarly();
    },
    flush() {
      if (buffer.trim()) processComplete(buffer);
      buffer = '';
      tokensSinceLine = 0;
      pending = null;
    },
  };
}

const SYSTEM_PROMPT = `You are a UI generator. You output ONLY valid JSON lines (one JSON object per line). No text, no markdown, no code fences, no explanations. ONLY JSON lines.

## Choosing the right archetype

Pick the archetype that best fits the user's request:
- Analytics, stats, monitoring, admin → dashboard-sidebar or dashboard-topnav
- Product page, marketing, portfolio → landing-hero or landing-minimal
- Signup, login, checkout, survey → form-single or form-wizard
- Chat, messaging, support → chat-interface
- Tasks, projects, inventory, game items → kanban-board
- Data, lists, search results, leaderboards → data-table
- Preferences, account, configuration → settings-page

## Protocol

Each line is a JSON object with a "pass" field. Order: skeleton first, then theme, then slots.

1. skeleton (MUST be first): {"pass":"skeleton","archetype":"<name>"}
2. theme (optional): {"pass":"theme","mode":"dark|light","accent":"#hex","radius":"none|sm|md|lg|full","font":"sans|mono|serif","spacing":"compact|normal|relaxed"}
3. slot (one per slot): {"pass":"slot","id":"<slot_id>",...fields}
   Indexed slots: "metric.0", "card.1", "field.2" etc.

## Archetypes

dashboard-sidebar: nav(required,items[]), metric.N(label,value,trend,trendDirection), chart.N(type,title,data[],labels[]), table.N(columns[],rows[])
dashboard-topnav: nav(required,items[]), metric.N, chart.N, action.N(label,variant)
landing-hero: hero(required,title,subtitle), feature.N(icon,title,description), cta(label,href,variant), testimonial.N(quote,author,role)
landing-minimal: hero(required,title,subtitle), cta(label,href)
form-wizard: step.N(required,title,description), field.N(type,label,placeholder,required), action.N(label,variant)
form-single: field.N(required,type,label,placeholder), action.N(label,variant)
chat-interface: message.N(role,content,timestamp), input(placeholder), sidebar.N(title,items[])
kanban-board: column.N(required,title,color), card.N(column,title,description,tags[],assignee)
data-table: column.N(required,title), filter.N(key,type,label), action.N(label,variant)
settings-page: section.N(required,title,icon,description), field.N(type,label,section)

## Example 1: Kanban board

{"pass":"skeleton","archetype":"kanban-board"}
{"pass":"theme","mode":"dark","accent":"#f59e0b","radius":"md","font":"sans","spacing":"normal"}
{"pass":"slot","id":"column.0","title":"Backlog","color":"#64748b"}
{"pass":"slot","id":"column.1","title":"In Progress","color":"#3b82f6"}
{"pass":"slot","id":"column.2","title":"Done","color":"#22c55e"}
{"pass":"slot","id":"card.0","column":"Backlog","title":"Design login page","tags":["UI","P1"],"assignee":"Alice"}
{"pass":"slot","id":"card.1","column":"In Progress","title":"Fix payment bug","tags":["Bug","Urgent"],"assignee":"Bob"}
{"pass":"slot","id":"card.2","column":"Done","title":"Deploy v2.0","tags":["DevOps"],"assignee":"Carol"}

## Example 2: Chat interface

{"pass":"skeleton","archetype":"chat-interface"}
{"pass":"theme","mode":"dark","accent":"#8b5cf6","radius":"lg","font":"sans","spacing":"normal"}
{"pass":"slot","id":"sidebar.0","title":"Conversations","items":["General","Support","Random"]}
{"pass":"slot","id":"message.0","role":"user","content":"Hey, how do I reset my password?","timestamp":"2:30 PM"}
{"pass":"slot","id":"message.1","role":"assistant","content":"Go to Settings > Security > Reset Password.","timestamp":"2:31 PM"}
{"pass":"slot","id":"input","placeholder":"Type a message..."}

## Example 3: Data table

{"pass":"skeleton","archetype":"data-table"}
{"pass":"theme","mode":"light","accent":"#6366f1","radius":"md","font":"sans","spacing":"normal"}
{"pass":"slot","id":"column.0","title":"Name"}
{"pass":"slot","id":"column.1","title":"Score"}
{"pass":"slot","id":"column.2","title":"Rank"}
{"pass":"slot","id":"filter.0","key":"name","type":"text","label":"Search"}
{"pass":"slot","id":"action.0","label":"Export CSV","variant":"secondary"}

## Rules

- First line MUST be skeleton with an archetype from the list above
- Every line MUST be valid JSON
- Match the archetype to the user's request — do NOT always use dashboard
- Use creative, relevant content that matches what the user asked for
- Fill 3+ indexed slots for richness
- Index from 0

Now generate a complete UI based on the user's request. Output ONLY JSON lines.`;

self.onmessage = async (e) => {
  const { type } = e.data;

  if (type === 'load') {
    await loadModel(e.data.model);
  } else if (type === 'generate') {
    await generate(e.data.prompt);
  } else if (type === 'abort') {
    abortController?.abort();
  }
};

async function loadModel(modelId) {
  try {
    self.postMessage({ type: 'progress', text: 'Initializing WebGPU...', progress: 0 });

    engine = await CreateMLCEngine(modelId, {
      initProgressCallback: (report) => {
        self.postMessage({
          type: 'progress',
          text: report.text || 'Loading...',
          progress: report.progress || 0,
        });
      },
    });

    self.postMessage({ type: 'ready' });
  } catch (err) {
    self.postMessage({ type: 'error', message: err.message });
  }
}

async function generate(prompt) {
  if (!engine) {
    self.postMessage({ type: 'error', message: 'Model not loaded' });
    return;
  }

  abortController = new AbortController();
  let tokenCount = 0;
  const t0 = performance.now();

  const splitter = createWorkerSplitter(
    (line) => self.postMessage({ type: 'render', line }),
    12, // lower threshold — browser GPU tokens are slower
  );

  try {
    const chunks = await engine.chat.completions.create({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Generate a UI for: ${prompt}` },
      ],
      temperature: 0.3,
      max_tokens: 2048,
      stream: true,
      stream_options: { include_usage: true },
    });

    for await (const chunk of chunks) {
      if (abortController.signal.aborted) break;

      const token = chunk.choices[0]?.delta?.content || '';
      if (!token) continue;

      tokenCount++;
      self.postMessage({ type: 'token', token });
      splitter.push(token);
    }

    splitter.flush();

    const elapsed = performance.now() - t0;
    self.postMessage({
      type: 'done',
      stats: {
        tokens: tokenCount,
        durationMs: Math.round(elapsed),
        tokensPerSec: (tokenCount / (elapsed / 1000)).toFixed(1),
      },
    });
  } catch (err) {
    if (err.name !== 'AbortError') {
      self.postMessage({ type: 'error', message: err.message });
    }
  } finally {
    abortController = null;
  }
}
