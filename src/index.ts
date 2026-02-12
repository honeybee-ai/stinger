/**
 * @honeybee-ai/stinger — LLM-native Web Components
 *
 * Usage:
 *   const app = await StingerApp.create('#app');
 *   await app.stream(response.body);
 *   app.on('cta-click', (detail) => { ... });
 *   app.destroy();
 */

import { HiveRender } from './render/index.js';
import { registerAllArchetypes } from './render/archetypes/index.js';
import { StingerBridge } from './bridge.js';
import { registerBuiltins } from './components/index.js';
import { registerAllLayouts } from './layouts/index.js';
import type { StingerAppOptions, StingerEventDetail, WorkerMessage, ConnectWorkerOptions } from './types.js';

export { StingerBridge, parseSlotId } from './bridge.js';
export { StingerElement } from './components/base.js';
export { StingerLayout } from './layouts/base.js';
export {
  registerComponent,
  adoptComponent,
  registerLayout,
  getComponent,
  getLegacyAdapter,
  getLayout,
  listComponents,
  listLayouts,
  clearRegistry,
} from './registry.js';
export { applyTheme, clearTheme } from './theme.js';
export { createEventRelay, createWsRelay } from './events.js';
export { connectWorker } from './worker.js';
export { registerBuiltins } from './components/index.js';
export { registerAllLayouts } from './layouts/index.js';
export { createStreamSplitter } from './render/index.js';
export type { StreamSplitterOptions, StreamSplitterCallbacks } from './render/index.js';
export type {
  ComponentRegistration,
  LegacyAdapter,
  LegacyRegistration,
  LayoutRegistration,
  SlotMount,
  StingerAppOptions,
  StingerEventDetail,
  WorkerMessage,
  WorkerRenderMessage,
  WorkerDoneMessage,
  WorkerResetMessage,
  ConnectWorkerOptions,
} from './types.js';

/**
 * StingerApp — One-liner setup for JSONL → DOM rendering.
 *
 * Wraps HiveRender (headless protocol) + StingerBridge (DOM).
 * Registers all built-in components and layouts.
 */
export class StingerApp {
  readonly renderer: HiveRender;
  readonly bridge: StingerBridge;
  private target: HTMLElement;
  private eventHandlers = new Map<string, Set<(detail: StingerEventDetail) => void>>();
  private workerCleanups: Array<() => void> = [];

  private constructor(renderer: HiveRender, bridge: StingerBridge, target: HTMLElement) {
    this.renderer = renderer;
    this.bridge = bridge;
    this.target = target;
  }

  /**
   * Create a StingerApp instance.
   *
   * @param target — CSS selector or HTMLElement to render into
   * @param options — Configuration options
   */
  static async create(
    target: string | HTMLElement,
    options: StingerAppOptions = {},
  ): Promise<StingerApp> {
    // Resolve target element
    let targetEl: HTMLElement;
    if (typeof target === 'string') {
      const found = document.querySelector(target);
      if (!found) throw new Error(`Stinger: target "${target}" not found`);
      targetEl = found as HTMLElement;
    } else {
      targetEl = target;
    }

    // Register built-in archetypes, components, and layouts
    registerAllArchetypes();
    if (options.registerBuiltins !== false) {
      registerBuiltins();
      registerAllLayouts();
    }

    // Create headless renderer
    const renderer = await HiveRender.create({ scan: options.scan });

    // Create bridge connecting engine to DOM
    const bridge = new StingerBridge(renderer.engine, targetEl);

    return new StingerApp(renderer, bridge, targetEl);
  }

  /**
   * Apply a single JSONL render line.
   */
  apply(jsonLine: string): void {
    this.renderer.apply(jsonLine);
  }

  /**
   * Stream a ReadableStream of JSONL lines.
   */
  async stream(readable: ReadableStream<Uint8Array>): Promise<void> {
    await this.renderer.stream(readable);
  }

  /**
   * Reset all state and clear DOM.
   */
  reset(): void {
    this.renderer.reset();
    this.bridge.clear();
  }

  /**
   * Freeze rendering — engine still processes lines, but DOM doesn't update.
   * Call thaw() to swap the complete UI in at once (double buffering).
   *
   * @param sources — Number of sources that must call release() before auto-thaw.
   *                  If 0 (default), call thaw() manually when done.
   */
  freeze(sources = 0): void {
    this.bridge.freeze(sources);
  }

  /**
   * Signal that one streaming source has finished.
   * When all sources have released, the UI appears automatically.
   */
  release(): void {
    this.bridge.release();
  }

  /**
   * Thaw the bridge — flush all queued mutations as a single DOM swap.
   */
  thaw(): void {
    this.bridge.thaw();
  }

  /** Whether rendering is currently frozen (buffering). */
  get isFrozen(): boolean {
    return this.bridge.isFrozen;
  }

  /**
   * Subscribe to stinger:* events from components.
   *
   * @param eventName — Event name without 'stinger:' prefix (e.g., 'cta-click')
   * @param handler — Event handler receiving the detail object
   * @returns Unsubscribe function
   */
  on(eventName: string, handler: (detail: StingerEventDetail) => void): () => void {
    if (!this.eventHandlers.has(eventName)) {
      this.eventHandlers.set(eventName, new Set());
    }
    this.eventHandlers.get(eventName)!.add(handler);

    const listener = (e: Event) => {
      handler((e as CustomEvent).detail);
    };
    this.target.addEventListener(`stinger:${eventName}`, listener);

    return () => {
      this.eventHandlers.get(eventName)?.delete(handler);
      this.target.removeEventListener(`stinger:${eventName}`, listener);
    };
  }

  /**
   * Connect a Web Worker that posts JSONL render lines.
   *
   * In stream mode (default): lines render to DOM immediately.
   * In buffered mode: DOM freezes on first render line, thaws on 'done' message.
   *   The entire UI appears in one frame when the worker finishes.
   *
   * Workers post: { type: 'render', line } | { type: 'done' } | { type: 'reset' }
   *
   * @param worker — Web Worker instance
   * @param options — { buffered: true } for double-buffer mode
   * @returns Cleanup function to disconnect
   */
  connectWorker(worker: Worker, options: ConnectWorkerOptions = {}): () => void {
    const buffered = options.buffered === true;
    let generationActive = false;

    const handler = (e: MessageEvent<WorkerMessage>) => {
      if (!e.data?.type) return;

      if (e.data.type === 'render' && 'line' in e.data && typeof e.data.line === 'string') {
        // Auto-freeze on first render line in buffered mode
        if (buffered && !generationActive) {
          generationActive = true;
          this.freeze();
        }
        this.apply(e.data.line);
      } else if (e.data.type === 'done') {
        // Thaw on done — UI pops in
        if (buffered && generationActive) {
          generationActive = false;
          this.thaw();
        }
      } else if (e.data.type === 'reset') {
        if (buffered && generationActive) {
          generationActive = false;
          // Thaw before reset so queued mutations don't leak
          this.thaw();
        }
        this.reset();
      }
    };
    worker.addEventListener('message', handler);

    const cleanup = () => {
      worker.removeEventListener('message', handler);
      // Clean up if worker disconnects mid-generation
      if (buffered && generationActive) {
        generationActive = false;
        this.thaw();
      }
    };
    this.workerCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Destroy the app, clean up all resources.
   */
  async destroy(): Promise<void> {
    for (const cleanup of this.workerCleanups) {
      cleanup();
    }
    this.workerCleanups = [];
    this.eventHandlers.clear();
    this.bridge.destroy();
    await this.renderer.destroy();
  }
}
