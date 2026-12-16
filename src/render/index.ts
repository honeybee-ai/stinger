/**
 * @honeybee-ai/render — Streaming JSONL → progressive UI renderer
 *
 * Usage:
 *   import { HiveRender } from '@honeybee-ai/render';
 *   const renderer = HiveRender.create('#app');
 *   renderer.stream(response.body);
 *
 * Or manually:
 *   renderer.apply('{"pass":"skeleton","archetype":"dashboard-sidebar"}');
 *   renderer.apply('{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k"}');
 */

export { RenderEngine, registerArchetype, getArchetype, listArchetypes, computeThemeVars } from './engine.js';
export type { ScanFn, RenderEngineOptions } from './engine.js';
export { parseLine, extractSlotData, createLineSplitter } from './parser.js';
export { createStreamSplitter } from './stream-splitter.js';
export type { StreamSplitterOptions, StreamSplitterCallbacks } from './stream-splitter.js';
export { createGuard, createGuardSync } from './guard.js';
export { RenderTelemetry } from './telemetry.js';
export type { RenderTelemetryEvent, TelemetrySink } from './telemetry.js';

export type {
  PassType,
  RenderLine,
  SkeletonLine,
  ThemeLine,
  SlotLine,
  VariantLine,
  DeltaLine,
  ThemeState,
  VariantState,
  RenderState,
  ArchetypeDefinition,
  SlotDefinition,
  HiveRenderer,
  ThreatEvent,
  RenderCallbacks,
  NavSlot,
  MetricSlot,
  ChartSlot,
  TableSlot,
  HeroSlot,
  FeatureSlot,
  CtaSlot,
  FieldSlot,
  ActionSlot,
  ColumnSlot,
  CardSlot,
  MessageSlot,
  InputSlot,
  TestimonialSlot,
  SectionSlot,
  StepSlot,
  FilterSlot,
  SidebarSlot,
  SlotData,
} from './types.js';
export { DEFAULT_THEME } from './types.js';

import { RenderEngine, registerArchetype } from './engine.js';
import type { RenderEngineOptions } from './engine.js';
import { createGuard } from './guard.js';
import { RenderTelemetry } from './telemetry.js';
import type { TelemetrySink } from './telemetry.js';

// ── HiveRender facade ──────────────────────────────────────────────

export interface HiveRenderOptions {
  /** Enable scanning (default: true when the optional @honeybee-ai/carapace package is resolvable) */
  scan?: boolean;
  /** Custom scan function (overrides Carapace) */
  scanFn?: RenderEngineOptions['scan'];
  /** Enable telemetry (default: false) */
  telemetry?: boolean | TelemetrySink;
  /** DOM element or selector to render into (browser only) */
  target?: string | HTMLElement;
}

export class HiveRender {
  readonly engine: RenderEngine;
  readonly telemetry: RenderTelemetry;
  private target: HTMLElement | null = null;

  private constructor(engine: RenderEngine, telemetry: RenderTelemetry, target?: HTMLElement | null) {
    this.engine = engine;
    this.telemetry = telemetry;
    this.target = target || null;

    // Wire telemetry to engine events
    this.engine.onLine((line) => this.telemetry.recordLine(line));
    this.engine.onThreat(() => this.telemetry.recordBlock());
  }

  /**
   * Create a HiveRender instance.
   * In browser: pass a DOM selector or element to render into.
   * In Node: omit target for headless mode (MCP server, testing, SSR).
   */
  static async create(options: HiveRenderOptions | string = {}): Promise<HiveRender> {
    const opts: HiveRenderOptions = typeof options === 'string' ? { target: options } : options;

    // Resolve scan function
    let scanFn = opts.scanFn;
    if (!scanFn && opts.scan !== false) {
      scanFn = await createGuard();
    }

    const telemetry = new RenderTelemetry();
    if (opts.telemetry) {
      if (typeof opts.telemetry === 'object') {
        telemetry.enable(opts.telemetry);
      }
      // If telemetry === true, caller must call renderer.telemetry.enable(sink) later
    }

    // Resolve DOM target (browser only)
    let targetEl: HTMLElement | null = null;
    if (typeof opts.target === 'string' && typeof document !== 'undefined') {
      targetEl = document.querySelector(opts.target);
    } else if (typeof HTMLElement !== 'undefined' && opts.target instanceof HTMLElement) {
      targetEl = opts.target;
    }

    const engine = new RenderEngine({
      scan: scanFn,
      onRender: targetEl ? (_variant, _idx) => {
        // DOM rendering delegated to Stinger (Web Components layer)
      } : undefined,
    });

    return new HiveRender(engine, telemetry, targetEl);
  }

  /**
   * Synchronous create for environments where async isn't needed
   * (no Carapace auto-detection, no DOM target resolution).
   */
  static createSync(options: Omit<HiveRenderOptions, 'target'> & { scanFn?: RenderEngineOptions['scan'] } = {}): HiveRender {
    const telemetry = new RenderTelemetry();
    if (options.telemetry && typeof options.telemetry === 'object') {
      telemetry.enable(options.telemetry);
    }

    const engine = new RenderEngine({ scan: options.scanFn });
    return new HiveRender(engine, telemetry);
  }

  // ── Delegate to engine ───────────────────────────────────────────

  apply(jsonLine: string): void { this.engine.apply(jsonLine); }
  async stream(readable: ReadableStream<Uint8Array>): Promise<void> { await this.engine.stream(readable); }
  reset(): void {
    this.telemetry.recordReset();
    this.engine.reset();
  }
  getState() { return this.engine.getState(); }
  getVariant(index?: number) { return this.engine.getVariant(index); }
  getSlot(id: string, variantIndex?: number) { return this.engine.getSlot(id, variantIndex); }
  getFilledSlotIds(variantIndex?: number) { return this.engine.getFilledSlotIds(variantIndex); }
  getRemainingSlotIds(variantIndex?: number) { return this.engine.getRemainingSlotIds(variantIndex); }

  onPass(pass: any, callback: any) { return this.engine.onPass(pass, callback); }
  onThreat(callback: any) { return this.engine.onThreat(callback); }
  onError(callback: any) { return this.engine.onError(callback); }

  async destroy(): Promise<void> {
    await this.telemetry.flushSessionSummary();
    this.engine.destroy();
  }
}
