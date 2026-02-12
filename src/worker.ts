import type { WorkerMessage, ConnectWorkerOptions } from './types.js';

/**
 * Connect a Web Worker that posts JSONL render lines to an apply function.
 *
 * Stream mode (default): apply() called immediately per line.
 * Buffered mode: lines queue via apply(), caller controls freeze/thaw.
 *   Posts 'done' event when worker signals completion.
 *
 * Worker messages: { type: 'render', line } | { type: 'done' } | { type: 'reset' }
 *
 * @param worker — Web Worker instance
 * @param apply — Function to call with each JSONL line
 * @param options — { buffered, onDone, onReset } callbacks
 * @returns Cleanup function to disconnect
 */
export function connectWorker(
  worker: Worker,
  apply: (line: string) => void,
  options: ConnectWorkerOptions & {
    onDone?: () => void;
    onReset?: () => void;
  } = {},
): () => void {
  const handler = (e: MessageEvent<WorkerMessage>) => {
    if (!e.data?.type) return;

    if (e.data.type === 'render') {
      const line = (e.data as { line?: string }).line;
      if (typeof line !== 'string') return;
      if (options.buffered) {
        apply(line);
      } else {
        queueMicrotask(() => apply(line));
      }
    } else if (e.data.type === 'done') {
      options.onDone?.();
    } else if (e.data.type === 'reset') {
      options.onReset?.();
    }
  };
  worker.addEventListener('message', handler);
  return () => worker.removeEventListener('message', handler);
}
