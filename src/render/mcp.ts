/**
 * MCP server for Hive Render introspection.
 *
 * Allows connected LLMs to:
 * - Apply JSONL render lines
 * - Inspect current render state
 * - Query individual slots
 * - List available archetypes
 * - Reset the renderer
 *
 * This enables closed-loop rendering: generate → inspect → fix → iterate.
 */

import { RenderEngine, listArchetypes } from './engine.js';
import type { ArchetypeDefinition, VariantState, RenderState } from './types.js';

// ── MCP Tool Definitions ───────────────────────────────────────────

export interface McpTool {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export const RENDER_TOOLS: McpTool[] = [
  {
    name: 'render_apply',
    description: 'Apply one or more JSONL render lines to the current renderer. Each line should be a complete JSON object with a "pass" field. Lines are processed in order.',
    inputSchema: {
      type: 'object',
      properties: {
        jsonl: {
          type: 'string',
          description: 'One or more JSONL lines (newline-separated). Each line is a render operation.',
        },
      },
      required: ['jsonl'],
    },
  },
  {
    name: 'render_inspect',
    description: 'Get the full current render state: all variants, their archetypes, themes, and filled slots.',
    inputSchema: {
      type: 'object',
      properties: {
        variantIndex: {
          type: 'number',
          description: 'Optional: inspect a specific variant by index. Omit to get all variants.',
        },
      },
    },
  },
  {
    name: 'render_inspect_slot',
    description: 'Get the data for a specific slot in the current (or specified) variant.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Slot ID to inspect (e.g. "metric.0", "nav", "hero")',
        },
        variantIndex: {
          type: 'number',
          description: 'Optional: variant index (default: active variant)',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'render_reset',
    description: 'Clear the renderer state. All variants, slots, and themes are removed.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'render_list_archetypes',
    description: 'List all available archetypes with their descriptions and slot schemas.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'render_get_state',
    description: 'Get a serialized snapshot of the full render state, including all variants and slot data.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

// ── Tool Handler ───────────────────────────────────────────────────

function serializeVariant(v: VariantState): Record<string, unknown> {
  return {
    title: v.title,
    archetype: v.archetype,
    theme: v.theme,
    slots: Object.fromEntries(v.slots),
    filledSlotCount: v.slots.size,
  };
}

function serializeState(state: RenderState): Record<string, unknown> {
  return {
    variantCount: state.variants.length,
    activeVariantIndex: state.activeVariantIndex,
    linesProcessed: state.linesProcessed,
    linesBlocked: state.linesBlocked,
    errorCount: state.errors.length,
    variants: state.variants.map(serializeVariant),
  };
}

export function handleToolCall(
  engine: RenderEngine,
  toolName: string,
  args: Record<string, unknown>
): { content: Array<{ type: 'text'; text: string }> } {
  switch (toolName) {
    case 'render_apply': {
      const jsonl = args.jsonl;
      if (typeof jsonl !== 'string') {
        return text('Error: "jsonl" must be a string');
      }
      const lines = jsonl.split('\n').filter(l => l.trim() !== '');
      const errorsBefore = engine.getState().errors.length;
      for (const line of lines) {
        engine.apply(line);
      }
      const state = engine.getState();
      const newErrors = state.errors.slice(errorsBefore);
      const variant = engine.getVariant();
      return text(JSON.stringify({
        ok: newErrors.length === 0,
        linesApplied: lines.length,
        errors: newErrors,
        state: {
          archetype: variant?.archetype || null,
          slotsFilled: variant ? Array.from(variant.slots.keys()) : [],
          slotsRemaining: engine.getRemainingSlotIds(),
          variantCount: state.variants.length,
        },
      }, null, 2));
    }

    case 'render_inspect': {
      const state = engine.getState();
      const variantIndex = typeof args.variantIndex === 'number' ? args.variantIndex : undefined;
      if (variantIndex !== undefined) {
        const variant = engine.getVariant(variantIndex);
        if (!variant) return text(`Error: No variant at index ${variantIndex}`);
        return text(JSON.stringify(serializeVariant(variant), null, 2));
      }
      return text(JSON.stringify(serializeState(state), null, 2));
    }

    case 'render_inspect_slot': {
      const id = args.id;
      if (typeof id !== 'string') return text('Error: "id" must be a string');
      const variantIndex = typeof args.variantIndex === 'number' ? args.variantIndex : undefined;
      const data = engine.getSlot(id, variantIndex);
      if (!data) return text(JSON.stringify({ id, found: false, data: null }));
      return text(JSON.stringify({ id, found: true, data }, null, 2));
    }

    case 'render_reset':
      engine.reset();
      return text(JSON.stringify({ ok: true }));

    case 'render_list_archetypes': {
      const archetypes = listArchetypes();
      return text(JSON.stringify(archetypes.map((a: ArchetypeDefinition) => ({
        name: a.name,
        description: a.description,
        slots: a.slots,
        defaultTheme: a.defaultTheme,
      })), null, 2));
    }

    case 'render_get_state':
      return text(JSON.stringify(serializeState(engine.getState()), null, 2));

    default:
      return text(`Error: Unknown tool "${toolName}"`);
  }
}

function text(content: string): { content: Array<{ type: 'text'; text: string }> } {
  return { content: [{ type: 'text', text: content }] };
}

// ── MCP Server (stdio) ────────────────────────────────────────────

/**
 * Run as an MCP stdio server.
 * Reads JSON-RPC messages from stdin, writes responses to stdout.
 */
export async function startMcpServer(engine?: RenderEngine): Promise<void> {
  const renderEngine = engine || new RenderEngine();
  const toolMap = new Map(RENDER_TOOLS.map(t => [t.name, t]));

  process.stdin.setEncoding('utf-8');
  let buffer = '';

  process.stdin.on('data', (chunk: string) => {
    buffer += chunk;
    let newlineIdx: number;
    while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, newlineIdx);
      buffer = buffer.slice(newlineIdx + 1);
      if (line.trim()) {
        handleMessage(renderEngine, toolMap, line.trim());
      }
    }
  });

  process.stdin.on('end', () => {
    process.exit(0);
  });
}

function handleMessage(
  engine: RenderEngine,
  toolMap: Map<string, McpTool>,
  raw: string
): void {
  let msg: { id?: number | string; method?: string; params?: Record<string, unknown> };
  try {
    msg = JSON.parse(raw);
  } catch {
    sendResponse({ error: { code: -32700, message: 'Parse error' } });
    return;
  }

  const id = msg.id;

  switch (msg.method) {
    case 'initialize':
      sendResponse({
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'hive-render', version: '0.1.0' },
        },
      });
      break;

    case 'tools/list':
      sendResponse({
        id,
        result: { tools: RENDER_TOOLS },
      });
      break;

    case 'tools/call': {
      const params = msg.params || {};
      const toolName = params.name as string;
      const args = (params.arguments || {}) as Record<string, unknown>;
      if (!toolMap.has(toolName)) {
        sendResponse({
          id,
          result: { content: [{ type: 'text', text: `Unknown tool: ${toolName}` }], isError: true },
        });
      } else {
        const result = handleToolCall(engine, toolName, args);
        sendResponse({ id, result });
      }
      break;
    }

    case 'notifications/initialized':
      // Client acknowledged — no response needed
      break;

    default:
      if (id !== undefined) {
        sendResponse({ id, error: { code: -32601, message: `Method not found: ${msg.method}` } });
      }
  }
}

function sendResponse(msg: Record<string, unknown>): void {
  const out = JSON.stringify({ jsonrpc: '2.0', ...msg });
  process.stdout.write(out + '\n');
}
