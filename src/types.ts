import type { ThemeState, ArchetypeDefinition } from './render/index.js';

// ── Component Registry Types ──────────────────────────────────────

export interface ComponentRegistration {
  slotType: string;
  tagName: string;
  elementClass: CustomElementConstructor;
}

export interface LegacyAdapter {
  setData(el: HTMLElement, data: Record<string, unknown>): void;
  getEvents?(el: HTMLElement): Array<{ event: string; handler: string }>;
}

export interface LegacyRegistration {
  slotType: string;
  tagName: string;
  adapter: LegacyAdapter;
}

// ── Layout Types ──────────────────────────────────────────────────

export interface LayoutRegistration {
  archetype: string;
  tagName: string;
  elementClass: CustomElementConstructor;
}

// ── Bridge Types ──────────────────────────────────────────────────

export interface SlotMount {
  element: HTMLElement;
  slotId: string;
  slotType: string;
}

// ── StingerApp Options ────────────────────────────────────────────

export interface StingerAppOptions {
  scan?: boolean;
  target?: string | HTMLElement;
  registerBuiltins?: boolean;
}

// ── Event Types ───────────────────────────────────────────────────

export interface StingerEventDetail {
  slotId: string;
  [key: string]: unknown;
}

// ── Worker Message Types ──────────────────────────────────────────

export interface WorkerRenderMessage {
  type: 'render';
  line: string;
  channel?: string;
}

export interface WorkerDoneMessage {
  type: 'done';
  stats?: Record<string, unknown>;
}

export interface WorkerResetMessage {
  type: 'reset';
}

export type WorkerMessage = WorkerRenderMessage | WorkerDoneMessage | WorkerResetMessage;

// ── Worker Connection Options ────────────────────────────────────

export interface ConnectWorkerOptions {
  /**
   * Buffer mode: freeze on first render line, thaw on 'done' message.
   * The entire UI appears in one frame when the worker finishes.
   */
  buffered?: boolean;
}
