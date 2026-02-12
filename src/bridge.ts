import type { RenderEngine, ThemeState } from './render/index.js';
import { applyTheme } from './theme.js';
import { getComponent, getLegacyAdapter, getLayout } from './registry.js';
import type { SlotMount } from './types.js';
import { StingerLayout } from './layouts/base.js';

/**
 * StingerBridge subscribes to RenderEngine events and performs DOM operations.
 *
 * Engine Event → Bridge Action:
 *   skeleton(archetype) → Mount <stinger-layout-{archetype}> in target
 *   theme(state)        → Apply CSS vars to target
 *   slot({ id, data })  → Create/update component in layout
 *   variant(title)      → Clear layout, prepare for next skeleton
 *   delta(update)       → Merge update into existing component or theme
 */
export class StingerBridge {
  private target: HTMLElement;
  private engine: RenderEngine;
  private layout: StingerLayout | null = null;
  private mountedSlots = new Map<string, SlotMount>();
  private unsubscribers: Array<() => void> = [];
  private frozen = false;
  private barrierCount = 0;
  private mutationQueue: Array<() => void> = [];

  constructor(engine: RenderEngine, target: HTMLElement) {
    this.engine = engine;
    this.target = target;
    this.subscribe();
  }

  /**
   * Freeze the bridge — DOM mutations queue instead of applying.
   * Engine still processes lines (validation, state), but nothing paints.
   *
   * @param sources — Number of sources that must call release() before auto-thaw.
   *                  If 0 (default), caller must call thaw() manually.
   */
  freeze(sources = 0): void {
    this.frozen = true;
    this.barrierCount = sources;
    this.mutationQueue = [];
  }

  /**
   * Signal that one source has finished streaming.
   * When all sources have released, thaw automatically.
   */
  release(): void {
    if (!this.frozen || this.barrierCount <= 0) return;
    this.barrierCount--;
    if (this.barrierCount === 0) {
      this.thaw();
    }
  }

  /**
   * Thaw the bridge — flush all queued mutations in a single animation frame.
   * The entire UI appears at once.
   */
  thaw(): void {
    if (!this.frozen) return;
    this.frozen = false;
    const queue = this.mutationQueue;
    this.mutationQueue = [];
    // Apply all queued mutations synchronously. The browser won't paint
    // until JS yields, so this is already a single-frame swap.
    for (const mutation of queue) mutation();
  }

  /** Whether the bridge is currently frozen. */
  get isFrozen(): boolean {
    return this.frozen;
  }

  private enqueueOrRun(fn: () => void): void {
    if (this.frozen) {
      this.mutationQueue.push(fn);
    } else {
      fn();
    }
  }

  private subscribe(): void {
    this.unsubscribers.push(
      this.engine.onPass('skeleton', (archetype: unknown) => {
        this.enqueueOrRun(() => this.handleSkeleton(archetype as string));
      }),
      this.engine.onPass('theme', (theme: unknown) => {
        this.enqueueOrRun(() => this.handleTheme(theme as ThemeState));
      }),
      this.engine.onPass('slot', (data: unknown) => {
        const { id, data: slotData } = data as { id: string; data: Record<string, unknown> };
        this.enqueueOrRun(() => this.handleSlot(id, slotData));
      }),
      this.engine.onPass('variant', (_title: unknown) => {
        this.enqueueOrRun(() => this.handleVariant());
      }),
      this.engine.onPass('delta', (data: unknown) => {
        const delta = data as { target: string; data: Record<string, unknown> };
        this.enqueueOrRun(() => this.handleDelta(delta));
      }),
    );
  }

  private handleSkeleton(archetype: string): void {
    // Clear existing layout
    this.clear();

    // Look up layout component
    const reg = getLayout(archetype);
    if (!reg) {
      // No layout registered for this archetype — create a plain container
      const container = document.createElement('div');
      container.dataset.archetype = archetype;
      this.target.appendChild(container);
      return;
    }

    // Create and mount layout element
    const layoutEl = document.createElement(reg.tagName);
    if (layoutEl instanceof StingerLayout) {
      this.layout = layoutEl;
      layoutEl.setData({ archetype });
    }
    this.target.appendChild(layoutEl);
  }

  private handleTheme(theme: ThemeState): void {
    applyTheme(this.target, theme);
  }

  private handleSlot(id: string, data: Record<string, unknown>): void {
    const { type, index } = parseSlotId(id);

    // Check if already mounted — update data
    const existing = this.mountedSlots.get(id);
    if (existing) {
      this.setSlotData(existing.element, type, data);
      return;
    }

    // Create new slot element
    const element = this.createSlotElement(type, data);
    if (!element) return;

    element.setAttribute('slot-id', id);

    // Mount into layout container or directly into target
    const container = this.findContainer(type);
    if (container) {
      container.appendChild(element);
    } else {
      this.target.appendChild(element);
    }

    this.mountedSlots.set(id, { element, slotId: id, slotType: type });
  }

  private handleVariant(): void {
    this.clear();
  }

  private handleDelta(delta: { target: string; data: Record<string, unknown> }): void {
    if (delta.target === 'slot' && delta.data.id) {
      const id = delta.data.id as string;
      const existing = this.mountedSlots.get(id);
      if (existing) {
        const { type } = parseSlotId(id);
        // Get current data from engine
        const slotData = this.engine.getSlot(id);
        if (slotData) {
          this.setSlotData(existing.element, type, slotData);
        }
      }
    }
    // Theme deltas are handled by the theme pass callback
  }

  private createSlotElement(type: string, data: Record<string, unknown>): HTMLElement | null {
    // Try built-in component
    const reg = getComponent(type);
    if (reg) {
      const el = document.createElement(reg.tagName);
      if ('setData' in el && typeof (el as any).setData === 'function') {
        (el as any).setData(data);
      }
      return el;
    }

    // Try legacy adapter
    const legacy = getLegacyAdapter(type);
    if (legacy) {
      const el = document.createElement(legacy.tagName);
      legacy.adapter.setData(el, data);
      return el;
    }

    return null;
  }

  private setSlotData(element: HTMLElement, type: string, data: Record<string, unknown>): void {
    // Built-in component
    if ('setData' in element && typeof (element as any).setData === 'function') {
      (element as any).setData(data);
      return;
    }

    // Legacy adapter
    const legacy = getLegacyAdapter(type);
    if (legacy) {
      legacy.adapter.setData(element, data);
    }
  }

  private findContainer(slotType: string): HTMLElement | null {
    if (this.layout) {
      return this.layout.getSlotContainer(slotType);
    }
    return null;
  }

  /**
   * Clear all mounted elements and reset state.
   */
  clear(): void {
    for (const { element } of this.mountedSlots.values()) {
      element.remove();
    }
    this.mountedSlots.clear();
    if (this.layout) {
      this.layout.remove();
      this.layout = null;
    }
    // Clear target children that bridge created
    this.target.innerHTML = '';
  }

  /**
   * Get all mounted slot elements.
   */
  getMountedSlots(): Map<string, SlotMount> {
    return new Map(this.mountedSlots);
  }

  /**
   * Destroy the bridge, unsubscribe from engine events.
   */
  destroy(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];
    this.clear();
  }
}

/**
 * Parse a slot ID like "metric.0" into { type: "metric", index: 0 }.
 */
export function parseSlotId(id: string): { type: string; index: number | null } {
  const dotIndex = id.lastIndexOf('.');
  if (dotIndex === -1) {
    return { type: id, index: null };
  }
  const maybeName = id.slice(0, dotIndex);
  const maybeIndex = id.slice(dotIndex + 1);
  const num = parseInt(maybeIndex, 10);
  if (!isNaN(num) && String(num) === maybeIndex) {
    return { type: maybeName, index: num };
  }
  return { type: id, index: null };
}
