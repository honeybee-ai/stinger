import { describe, it, expect, vi } from 'vitest';
import { connectWorker } from '../worker.js';

// Mock Worker
function createMockWorker(): { worker: Worker; fire(data: unknown): void } {
  const handlers: Array<(e: MessageEvent) => void> = [];
  const worker = {
    addEventListener(event: string, handler: (e: MessageEvent) => void) {
      if (event === 'message') handlers.push(handler);
    },
    removeEventListener(event: string, handler: (e: MessageEvent) => void) {
      const idx = handlers.indexOf(handler);
      if (idx >= 0) handlers.splice(idx, 1);
    },
  } as unknown as Worker;

  return {
    worker,
    fire(data: unknown) {
      const event = { data } as MessageEvent;
      for (const h of [...handlers]) h(event);
    },
  };
}

describe('connectWorker', () => {
  it('forwards render messages to apply function', async () => {
    const apply = vi.fn();
    const { worker, fire } = createMockWorker();

    connectWorker(worker, apply);
    fire({ type: 'render', line: '{"pass":"skeleton","archetype":"dashboard-sidebar"}' });

    // queueMicrotask is used — need to wait for microtask queue
    await new Promise(resolve => queueMicrotask(resolve));

    expect(apply).toHaveBeenCalledTimes(1);
    expect(apply).toHaveBeenCalledWith('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
  });

  it('ignores non-render messages', async () => {
    const apply = vi.fn();
    const { worker, fire } = createMockWorker();

    connectWorker(worker, apply);
    fire({ type: 'status', data: 'ok' });
    fire({ type: 'render', line: 42 }); // line is not a string
    fire(null);
    fire('hello');

    await new Promise(resolve => queueMicrotask(resolve));
    expect(apply).not.toHaveBeenCalled();
  });

  it('stops forwarding after cleanup', async () => {
    const apply = vi.fn();
    const { worker, fire } = createMockWorker();

    const cleanup = connectWorker(worker, apply);
    cleanup();

    fire({ type: 'render', line: '{"pass":"skeleton","archetype":"test"}' });

    await new Promise(resolve => queueMicrotask(resolve));
    expect(apply).not.toHaveBeenCalled();
  });

  it('handles multiple workers', async () => {
    const apply = vi.fn();
    const w1 = createMockWorker();
    const w2 = createMockWorker();

    connectWorker(w1.worker, apply);
    connectWorker(w2.worker, apply);

    w1.fire({ type: 'render', line: '{"pass":"skeleton","archetype":"a"}' });
    w2.fire({ type: 'render', line: '{"pass":"theme","mode":"dark"}' });

    await new Promise(resolve => queueMicrotask(resolve));

    expect(apply).toHaveBeenCalledTimes(2);
  });

  it('buffered mode applies synchronously (no microtask)', () => {
    const apply = vi.fn();
    const { worker, fire } = createMockWorker();

    connectWorker(worker, apply, { buffered: true });
    fire({ type: 'render', line: '{"pass":"skeleton","archetype":"test"}' });

    // Synchronous — no microtask wait needed
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it('buffered mode calls onDone on done message', () => {
    const apply = vi.fn();
    const onDone = vi.fn();
    const { worker, fire } = createMockWorker();

    connectWorker(worker, apply, { buffered: true, onDone });

    fire({ type: 'render', line: '{"pass":"skeleton","archetype":"test"}' });
    fire({ type: 'done' });

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('calls onReset on reset message', () => {
    const apply = vi.fn();
    const onReset = vi.fn();
    const { worker, fire } = createMockWorker();

    connectWorker(worker, apply, { onReset });

    fire({ type: 'reset' });
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
