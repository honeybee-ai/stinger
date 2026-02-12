/**
 * Stream Splitter — progressive JSONL render protocol middleware.
 *
 * Sits between raw LLM token output and RenderEngine.apply().
 * Instead of waiting for a complete JSON line before rendering,
 * emits early slot lines with partial data + delta lines as more
 * fields complete. Every emitted line triggers a visible DOM change.
 *
 * Token flow:
 *   LLM tokens → splitter.push(token) → callback(jsonLine) → engine.apply()
 *
 * Strategy:
 *   - skeleton/theme lines are small (~30 chars), emit on \n as normal
 *   - slot lines can be large (~200 chars). For these:
 *     1. Detect {"pass":"slot","id":"X" early → emit minimal slot
 *     2. As each subsequent key:value pair completes → emit delta
 *     3. On \n → emit nothing (already fully streamed via deltas)
 */

export interface StreamSplitterOptions {
  /** Minimum token count in buffer before attempting early emission. Default: 20 */
  minTokensForEarly?: number;
  /** Enable delta streaming for slot lines. Default: true */
  enableDeltas?: boolean;
}

export interface StreamSplitterCallbacks {
  /** Called with each complete render line (may be early slot, delta, or full line) */
  onLine: (jsonLine: string) => void;
  /** Called when a line fails to parse */
  onError?: (error: string) => void;
}

interface PendingSlot {
  id: string;
  emittedFields: Set<string>;
  lastEmittedJson: string;
}

/**
 * Create a stream splitter.
 *
 * Usage:
 *   const splitter = createStreamSplitter({
 *     onLine: (line) => engine.apply(line),
 *     onError: (err) => console.warn(err),
 *   });
 *   // Feed tokens as they arrive:
 *   splitter.push(token);
 *   // When stream ends:
 *   splitter.flush();
 */
export function createStreamSplitter(
  callbacks: StreamSplitterCallbacks,
  options: StreamSplitterOptions = {},
): { push(token: string): void; flush(): void; reset(): void } {
  const minTokens = options.minTokensForEarly ?? 20;
  const enableDeltas = options.enableDeltas !== false;

  let buffer = '';
  let tokensSinceLastLine = 0;
  let pending: PendingSlot | null = null;

  function emit(line: string): void {
    callbacks.onLine(line);
  }

  function emitError(err: string): void {
    callbacks.onError?.(err);
  }

  /**
   * Try to extract pass type and id from a partial JSON buffer.
   * Uses simple string scanning — no full JSON parse needed.
   */
  function extractPassAndId(partial: string): { pass: string | null; id: string | null } {
    let pass: string | null = null;
    let id: string | null = null;

    const passMatch = partial.match(/"pass"\s*:\s*"([^"]+)"/);
    if (passMatch) pass = passMatch[1];

    const idMatch = partial.match(/"id"\s*:\s*"([^"]+)"/);
    if (idMatch) id = idMatch[1];

    return { pass, id };
  }

  /**
   * Extract complete key-value pairs from partial JSON.
   * Returns pairs where the value is fully formed (string closed, number ended, etc.)
   */
  function extractCompleteFields(partial: string): Record<string, unknown> {
    // Try to make it parseable by closing any open braces/brackets
    let attempt = partial.trim();

    // Strip trailing comma if present
    if (attempt.endsWith(',')) {
      attempt = attempt.slice(0, -1);
    }

    // Close any unclosed structures
    const openBraces = (attempt.match(/\{/g) || []).length;
    const closeBraces = (attempt.match(/\}/g) || []).length;
    const openBrackets = (attempt.match(/\[/g) || []).length;
    const closeBrackets = (attempt.match(/\]/g) || []).length;

    // Add closing brackets/braces
    for (let i = 0; i < openBrackets - closeBrackets; i++) attempt += ']';
    for (let i = 0; i < openBraces - closeBraces; i++) attempt += '}';

    try {
      const parsed = JSON.parse(attempt);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // Can't parse yet — try truncating at last complete value
      // Find the last complete key:"value" or key:number before a comma
      const lastComma = partial.lastIndexOf(',');
      if (lastComma > 0) {
        return extractCompleteFields(partial.slice(0, lastComma));
      }
    }

    return {};
  }

  /**
   * Attempt early emission of a slot line with whatever fields are complete.
   */
  function tryEarlyEmission(): void {
    if (!enableDeltas) return;

    const trimmed = buffer.trim();
    if (!trimmed.startsWith('{')) return;

    const { pass, id } = extractPassAndId(trimmed);

    // Only do early emission for slot lines
    if (pass !== 'slot' || !id) return;

    // skeleton and theme are small — let them emit normally on \n

    const fields = extractCompleteFields(trimmed);
    if (!fields.pass || !fields.id) return;

    const fieldKeys = new Set(Object.keys(fields).filter(k => k !== 'pass' && k !== 'id'));
    if (fieldKeys.size === 0) return;

    if (!pending || pending.id !== id) {
      // First emission for this slot — emit as a slot line
      pending = { id, emittedFields: new Set(), lastEmittedJson: '' };
      const line = JSON.stringify(fields);
      if (line !== pending.lastEmittedJson) {
        pending.lastEmittedJson = line;
        for (const k of fieldKeys) pending.emittedFields.add(k);
        emit(line);
      }
    } else {
      // Subsequent emission — emit delta for new fields only
      const newFields: Record<string, unknown> = {};
      let hasNew = false;

      for (const k of fieldKeys) {
        if (!pending.emittedFields.has(k)) {
          newFields[k] = fields[k];
          pending.emittedFields.add(k);
          hasNew = true;
        } else {
          // Check if value changed (e.g., array grew)
          const oldLine = pending.lastEmittedJson;
          const newVal = JSON.stringify(fields[k]);
          if (!oldLine.includes(`"${k}":${newVal}`) && !oldLine.includes(`"${k}": ${newVal}`)) {
            newFields[k] = fields[k];
            hasNew = true;
          }
        }
      }

      if (hasNew) {
        const delta = { pass: 'delta' as const, target: 'slot' as const, id, ...newFields };
        const line = JSON.stringify(delta);
        pending.lastEmittedJson = JSON.stringify(fields);
        emit(line);
      }
    }
  }

  function processCompleteLine(rawLine: string): void {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    if (!trimmed.startsWith('{')) {
      emitError(`Not JSON: ${trimmed.slice(0, 60)}`);
      return;
    }

    // If we already emitted this slot via early/delta, skip the full line
    if (pending) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.pass === 'slot' && parsed.id === pending.id) {
          // We already streamed this slot's fields progressively.
          // Emit a final delta with any remaining fields we missed.
          const finalFields: Record<string, unknown> = {};
          let hasNew = false;
          for (const [k, v] of Object.entries(parsed)) {
            if (k === 'pass' || k === 'id') continue;
            if (!pending.emittedFields.has(k)) {
              finalFields[k] = v;
              hasNew = true;
            }
          }
          if (hasNew) {
            emit(JSON.stringify({ pass: 'delta', target: 'slot', id: pending.id, ...finalFields }));
          }
          pending = null;
          return;
        }
      } catch {
        // Fall through to normal emission
      }
      pending = null;
    }

    // Normal emission — full line
    emit(trimmed);
  }

  return {
    push(token: string): void {
      buffer += token;
      tokensSinceLastLine++;

      // Check for complete lines
      let newlineIdx: number;
      while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, newlineIdx);
        buffer = buffer.slice(newlineIdx + 1);
        tokensSinceLastLine = 0;
        processCompleteLine(line);
      }

      // Try early emission if we've accumulated enough tokens
      if (enableDeltas && tokensSinceLastLine >= minTokens && buffer.trim().length > 0) {
        tryEarlyEmission();
      }
    },

    flush(): void {
      if (buffer.trim()) {
        processCompleteLine(buffer);
      }
      buffer = '';
      tokensSinceLastLine = 0;
      pending = null;
    },

    reset(): void {
      buffer = '';
      tokensSinceLastLine = 0;
      pending = null;
    },
  };
}
