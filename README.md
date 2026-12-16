# stinger

[![quality](https://github.com/honeybee-ai/stinger/actions/workflows/quality.yml/badge.svg)](https://github.com/honeybee-ai/stinger/actions/workflows/quality.yml)
[![license](https://img.shields.io/github/license/honeybee-ai/stinger)](LICENSE)

Stinger is an early experiment in agent-driven interfaces: agents that output a UI instead of text. The model emits one JSON object per line (a skeleton, a theme, then slot fills and deltas), and each line is mounted as real Web Components while the model is still writing. Events go the other way: clicks, input and navigation in that UI can be passed straight to an agent, which answers with more lines and so controls the interface's state and routes. The wire format is specified in [protocol.md](protocol.md).

## Status

Built in February 2026 and not maintained. It is not published to npm: install it from a clone. The test suite (204 tests) runs under happy-dom. The demos in `examples/` need a model endpoint (Ollama, Cerebras or WebLLM) and are not exercised by CI.

## Use

```bash
git clone https://github.com/honeybee-ai/stinger.git
cd stinger
pnpm install
pnpm build
pnpm test
pnpm bundle   # dist/stinger.browser.js for the browser demos
```

In a browser, mount into an element and feed it a stream of JSONL lines:

```js
import { StingerApp } from './dist/stinger.browser.js';

const app = await StingerApp.create('#app');
app.apply('{"pass":"skeleton","archetype":"landing-hero"}');
app.apply('{"pass":"theme","mode":"dark"}');
// or: await app.stream(response.body);
app.on('cta-click', (detail) => console.log(detail));
```

The headless engine runs in Node with no DOM, which is how the MCP tools and the Ollama benchmark use it:

```js
import { HiveRender } from './dist/render/index.js';
import { registerAllArchetypes } from './dist/render/archetypes/index.js';

registerAllArchetypes();
const render = await HiveRender.create();
render.apply('{"pass":"skeleton","archetype":"landing-hero"}');
console.log(render.getRemainingSlotIds()); // [ 'hero', 'cta' ]
```

## Events back to the agent

`createEventRelay` listens on the app's root element and hands every `stinger:*` event (`action-click`, `input-submit`, `nav-click`, `filter-change`, `field-change` and others) to a function you supply. `createWsRelay` sends the same events over a WebSocket.

```js
import { createEventRelay } from './dist/stinger.browser.js';

createEventRelay(document.querySelector('#app'), async (name, detail) => {
  const lines = await agent.decide(name, detail); // your agent: returns JSONL lines
  for (const line of lines) app.apply(line);      // a skeleton changes the route, a delta changes the state
});
```

No agent ships with the repo: `agent.decide` stands for yours.

## Layouts

`dashboard-sidebar`, `dashboard-topnav`, `landing-hero`, `landing-minimal`, `form-single`, `form-wizard`, `data-table`, `kanban-board`, `chat-interface`, `settings-page`. Each declares the slots a model may fill; `examples/render-prompt.mjs` holds the system prompt that teaches a model the format.

## Scan hook

Every line can pass through a scan function before it touches the DOM. Pass your own with `scanFn`, or install a scanner package named `@honeybee-ai/carapace` (not published on npm) and it is picked up automatically. With neither, nothing is scanned and every line passes.

## Files

| Path | Contents |
|---|---|
| `protocol.md` | JSONL wire format: pass types, slots, deltas, theme variables |
| `src/render/` | headless engine, parser, stream splitter, archetypes, MCP tools |
| `src/components/`, `src/layouts/` | the Web Components |
| `src/bridge.ts` | connects engine state to the DOM |
| `examples/` | Node benchmarks and browser demos |
| `bundle.js` | builds the browser bundle with esbuild |

## Commands

| Command | Does |
|---|---|
| `pnpm build` | compiles `src/` to `dist/` with tsc |
| `pnpm test` | runs the vitest suite |
| `pnpm bundle` | builds `dist/stinger.browser.js` (run after `build`) |
| `node examples/test-splitter.mjs` | streams sample tokens through the line splitter (run after `build`) |

This repository does not accept outside contributions; issues are welcome.

By [ellyseum](https://github.com/ellyseum).
