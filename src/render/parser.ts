import type { RenderLine, PassType } from './types.js';

const VALID_PASSES = new Set<PassType>(['skeleton', 'theme', 'slot', 'variant', 'delta']);

/**
 * Parse a single JSONL line into a typed RenderLine.
 * Returns null if the line is invalid (empty, unparseable, missing pass field).
 */
export function parseLine(raw: string): { line: RenderLine; error: null } | { line: null; error: string } {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return { line: null, error: 'Empty line' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { line: null, error: `Invalid JSON: ${trimmed.slice(0, 100)}` };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { line: null, error: 'Line must be a JSON object' };
  }

  const obj = parsed as Record<string, unknown>;

  if (typeof obj.pass !== 'string') {
    return { line: null, error: 'Missing or non-string "pass" field' };
  }

  if (!VALID_PASSES.has(obj.pass as PassType)) {
    return { line: null, error: `Unknown pass type: ${obj.pass}` };
  }

  // Validate required fields per pass type
  switch (obj.pass) {
    case 'skeleton':
      if (typeof obj.archetype !== 'string' || obj.archetype === '') {
        return { line: null, error: 'skeleton pass requires non-empty "archetype" string' };
      }
      break;
    case 'slot':
      if (typeof obj.id !== 'string' || obj.id === '') {
        return { line: null, error: 'slot pass requires non-empty "id" string' };
      }
      break;
    case 'variant':
      if (typeof obj.title !== 'string' || obj.title === '') {
        return { line: null, error: 'variant pass requires non-empty "title" string' };
      }
      break;
    case 'delta':
      if (obj.target !== 'theme' && obj.target !== 'slot') {
        return { line: null, error: 'delta pass requires "target" to be "theme" or "slot"' };
      }
      if (obj.target === 'slot' && (typeof obj.id !== 'string' || obj.id === '')) {
        return { line: null, error: 'delta with target "slot" requires non-empty "id" string' };
      }
      break;
    // theme has no required fields beyond pass
  }

  // Validate channel if present
  if (obj.channel !== undefined && typeof obj.channel !== 'string') {
    return { line: null, error: '"channel" must be a string if present' };
  }

  return { line: obj as unknown as RenderLine, error: null };
}

/**
 * Extract slot data from a SlotLine or DeltaLine, stripping protocol fields.
 */
export function extractSlotData(line: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(line)) {
    if (key !== 'pass' && key !== 'id' && key !== 'channel' && key !== 'target') {
      data[key] = value;
    }
  }
  return data;
}

/**
 * Create a line splitter for streaming. Handles partial lines across chunks.
 */
export function createLineSplitter(): {
  push(chunk: string): string[];
  flush(): string[];
} {
  let buffer = '';

  return {
    push(chunk: string): string[] {
      buffer += chunk;
      const lines: string[] = [];
      let newlineIdx: number;
      while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIdx);
        buffer = buffer.slice(newlineIdx + 1);
        if (line.trim() !== '') {
          lines.push(line);
        }
      }
      return lines;
    },
    flush(): string[] {
      const remaining = buffer.trim();
      buffer = '';
      return remaining !== '' ? [remaining] : [];
    },
  };
}
