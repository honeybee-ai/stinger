import type {
  RenderLine,
  ThemeState,
  VariantState,
  RenderState,
  ArchetypeDefinition,
  PassType,
  PassCallback,
  ThreatEvent,
  RenderCallbacks,
  HiveRenderer,
} from './types.js';
import { DEFAULT_THEME } from './types.js';
import { parseLine, extractSlotData, createLineSplitter } from './parser.js';

// ── Archetype Registry ─────────────────────────────────────────────

const archetypeRegistry = new Map<string, ArchetypeDefinition>();

export function registerArchetype(def: ArchetypeDefinition): void {
  archetypeRegistry.set(def.name, def);
}

export function getArchetype(name: string): ArchetypeDefinition | undefined {
  return archetypeRegistry.get(name);
}

export function listArchetypes(): ArchetypeDefinition[] {
  return Array.from(archetypeRegistry.values());
}

// ── Theme Computation ──────────────────────────────────────────────

const RADIUS_SCALE: Record<string, { sm: string; md: string; lg: string }> = {
  none: { sm: '0', md: '0', lg: '0' },
  sm: { sm: '0.125rem', md: '0.25rem', lg: '0.375rem' },
  md: { sm: '0.25rem', md: '0.5rem', lg: '0.75rem' },
  lg: { sm: '0.375rem', md: '0.75rem', lg: '1rem' },
  full: { sm: '0.5rem', md: '1rem', lg: '9999px' },
};

const SPACING_SCALE: Record<string, { xs: string; sm: string; md: string; lg: string; xl: string }> = {
  compact: { xs: '0.125rem', sm: '0.25rem', md: '0.5rem', lg: '0.75rem', xl: '1rem' },
  normal: { xs: '0.25rem', sm: '0.5rem', md: '1rem', lg: '1.5rem', xl: '2rem' },
  relaxed: { xs: '0.375rem', sm: '0.75rem', md: '1.25rem', lg: '2rem', xl: '3rem' },
};

const FONT_SCALE: Record<string, string> = {
  sans: 'system-ui, -apple-system, sans-serif',
  mono: 'ui-monospace, "Cascadia Code", "Fira Code", monospace',
  serif: 'Georgia, Cambria, "Times New Roman", serif',
};

/**
 * Compute derived color values from accent.
 * Simple approach: darken for hover, lighten for muted.
 */
function hexToHsl(hex: string): [number, number, number] | null {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return null;
  let r = parseInt(match[1], 16) / 255;
  let g = parseInt(match[2], 16) / 255;
  let b = parseInt(match[3], 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function computeThemeVars(theme: ThemeState): Record<string, string> {
  const isDark = theme.mode === 'dark';
  const radius = RADIUS_SCALE[theme.radius] || RADIUS_SCALE.md;
  const spacing = SPACING_SCALE[theme.spacing] || SPACING_SCALE.normal;
  const font = FONT_SCALE[theme.font] || FONT_SCALE.sans;

  let accentHover = theme.accent;
  let accentMuted = theme.accent;
  const hsl = hexToHsl(theme.accent);
  if (hsl) {
    accentHover = hslToHex(hsl[0], hsl[1], Math.max(0, hsl[2] - 10));
    accentMuted = hslToHex(hsl[0], Math.max(0, hsl[1] - 20), Math.min(100, hsl[2] + 20));
  }

  return {
    '--hr-mode': theme.mode,
    '--hr-accent': theme.accent,
    '--hr-accent-hover': accentHover,
    '--hr-accent-muted': accentMuted,
    '--hr-bg': isDark ? '#0f0f23' : '#ffffff',
    '--hr-bg-secondary': isDark ? '#1a1a2e' : '#f8fafc',
    '--hr-bg-card': isDark ? '#16213e' : '#ffffff',
    '--hr-text': isDark ? '#e2e8f0' : '#0f172a',
    '--hr-text-muted': isDark ? '#94a3b8' : '#64748b',
    '--hr-border': isDark ? '#2d3748' : '#e2e8f0',
    '--hr-radius-sm': radius.sm,
    '--hr-radius-md': radius.md,
    '--hr-radius-lg': radius.lg,
    '--hr-font': font,
    '--hr-spacing-xs': spacing.xs,
    '--hr-spacing-sm': spacing.sm,
    '--hr-spacing-md': spacing.md,
    '--hr-spacing-lg': spacing.lg,
    '--hr-spacing-xl': spacing.xl,
  };
}

// ── Deep Merge ─────────────────────────────────────────────────────

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      typeof result[key] === 'object' &&
      result[key] !== null &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      result[key] = value;
    }
  }
  return result;
}

// ── Scan Gate (pluggable) ──────────────────────────────────────────

export type ScanFn = (text: string) => { action: string; score: number; findings: unknown[] };

// ── Render Engine ──────────────────────────────────────────────────

export interface RenderEngineOptions {
  scan?: ScanFn;
  onRender?: (variant: VariantState, variantIndex: number) => void;
}

export class RenderEngine implements HiveRenderer {
  private state: RenderState;
  private listeners = new Map<string, Set<PassCallback>>();
  private threatListeners = new Set<PassCallback<ThreatEvent>>();
  private errorListeners = new Set<PassCallback<string>>();
  private lineListeners = new Set<PassCallback<RenderLine>>();
  private scanFn: ScanFn | null;
  private onRender: ((variant: VariantState, variantIndex: number) => void) | null;

  constructor(options: RenderEngineOptions = {}) {
    this.scanFn = options.scan || null;
    this.onRender = options.onRender || null;
    this.state = this.createInitialState();
  }

  private createInitialState(): RenderState {
    return {
      variants: [],
      activeVariantIndex: -1,
      linesProcessed: 0,
      linesBlocked: 0,
      errors: [],
    };
  }

  private activeVariant(): VariantState | null {
    if (this.state.activeVariantIndex < 0) return null;
    return this.state.variants[this.state.activeVariantIndex] || null;
  }

  private ensureVariant(): VariantState {
    if (this.state.activeVariantIndex < 0) {
      // Auto-create default variant
      const variant: VariantState = {
        title: 'Default',
        archetype: null,
        theme: { ...DEFAULT_THEME },
        slots: new Map(),
      };
      this.state.variants.push(variant);
      this.state.activeVariantIndex = 0;
    }
    return this.state.variants[this.state.activeVariantIndex];
  }

  // ── Core apply ───────────────────────────────────────────────────

  apply(jsonLine: string): void {
    const { line, error } = parseLine(jsonLine);
    if (error) {
      this.state.errors.push(error);
      this.emit('error', error);
      return;
    }
    if (!line) return;

    // Carapace scan gate
    if (this.scanFn) {
      const result = this.scanFn(jsonLine);
      if (result.action === 'BLOCK') {
        this.state.linesBlocked++;
        const threat: ThreatEvent = { line: jsonLine, scanResult: result };
        for (const cb of this.threatListeners) cb(threat);
        return;
      }
    }

    this.state.linesProcessed++;
    for (const cb of this.lineListeners) cb(line);

    switch (line.pass) {
      case 'skeleton':
        this.applySkeleton(line.archetype);
        break;
      case 'theme':
        this.applyTheme(line as unknown as Record<string, unknown>);
        break;
      case 'slot':
        this.applySlot(line.id, extractSlotData(line as unknown as Record<string, unknown>));
        break;
      case 'variant':
        this.applyVariant(line.title, line.archetype);
        break;
      case 'delta':
        this.applyDelta(line);
        break;
    }
  }

  private applySkeleton(archetype: string): void {
    const variant = this.ensureVariant();
    variant.archetype = archetype;
    variant.slots.clear();

    // Apply archetype default theme if defined
    const def = archetypeRegistry.get(archetype);
    if (def?.defaultTheme) {
      variant.theme = { ...variant.theme, ...def.defaultTheme };
    }

    this.emit('skeleton', archetype);
    this.notifyRender();
  }

  private applyTheme(line: Record<string, unknown>): void {
    const variant = this.ensureVariant();
    if (line.mode !== undefined && (line.mode === 'dark' || line.mode === 'light')) {
      variant.theme.mode = line.mode;
    }
    if (typeof line.accent === 'string') variant.theme.accent = line.accent;
    if (typeof line.radius === 'string') variant.theme.radius = line.radius as ThemeState['radius'];
    if (typeof line.font === 'string') variant.theme.font = line.font as ThemeState['font'];
    if (typeof line.spacing === 'string') variant.theme.spacing = line.spacing as ThemeState['spacing'];

    this.emit('theme', { ...variant.theme });
    this.notifyRender();
  }

  private applySlot(id: string, data: Record<string, unknown>): void {
    const variant = this.ensureVariant();
    if (!variant.archetype) {
      this.state.errors.push(`Slot "${id}" received before skeleton`);
      this.emit('error', `Slot "${id}" received before skeleton`);
      return;
    }
    variant.slots.set(id, data);
    this.emit('slot', { id, data });
    this.notifyRender();
  }

  private applyVariant(title: string, archetype?: string): void {
    const variant: VariantState = {
      title,
      archetype: archetype || null,
      theme: { ...DEFAULT_THEME },
      slots: new Map(),
    };
    this.state.variants.push(variant);
    this.state.activeVariantIndex = this.state.variants.length - 1;

    // If archetype provided, apply it as implicit skeleton
    if (archetype) {
      const def = archetypeRegistry.get(archetype);
      if (def?.defaultTheme) {
        variant.theme = { ...variant.theme, ...def.defaultTheme };
      }
    }

    this.emit('variant', title);
    if (archetype) {
      this.emit('skeleton', archetype);
    }
    this.notifyRender();
  }

  private applyDelta(line: Record<string, unknown>): void {
    const variant = this.activeVariant();
    if (!variant) {
      this.state.errors.push('Delta received with no active variant');
      this.emit('error', 'Delta received with no active variant');
      return;
    }

    if (line.target === 'theme') {
      const themeUpdates: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(line)) {
        if (key !== 'pass' && key !== 'target' && key !== 'channel') {
          themeUpdates[key] = value;
        }
      }
      this.applyTheme({ ...themeUpdates, pass: 'theme' });
    } else if (line.target === 'slot' && typeof line.id === 'string') {
      const existing = variant.slots.get(line.id) || {};
      const deltaData = extractSlotData(line);
      const merged = deepMerge(existing, deltaData);
      variant.slots.set(line.id, merged);
      this.emit('delta', { target: 'slot', data: { id: line.id, ...merged } });
      this.notifyRender();
    }
  }

  private notifyRender(): void {
    if (this.onRender && this.state.activeVariantIndex >= 0) {
      this.onRender(this.state.variants[this.state.activeVariantIndex], this.state.activeVariantIndex);
    }
  }

  // ── Stream processing ────────────────────────────────────────────

  async stream(readable: ReadableStream<Uint8Array>): Promise<void> {
    const reader = readable.getReader();
    const decoder = new TextDecoder();
    const splitter = createLineSplitter();

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        const lines = splitter.push(text);
        for (const line of lines) {
          this.apply(line);
        }
      }
      // Flush remaining
      const remaining = splitter.flush();
      for (const line of remaining) {
        this.apply(line);
      }
    } finally {
      reader.releaseLock();
    }
  }

  // ── State queries ────────────────────────────────────────────────

  reset(): void {
    this.state = this.createInitialState();
  }

  getState(): RenderState {
    return {
      ...this.state,
      variants: this.state.variants.map(v => ({
        ...v,
        slots: new Map(v.slots),
      })),
    };
  }

  getVariant(index?: number): VariantState | null {
    const idx = index ?? this.state.activeVariantIndex;
    return this.state.variants[idx] || null;
  }

  getSlot(id: string, variantIndex?: number): Record<string, unknown> | null {
    const variant = this.getVariant(variantIndex);
    if (!variant) return null;
    return variant.slots.get(id) || null;
  }

  getFilledSlotIds(variantIndex?: number): string[] {
    const variant = this.getVariant(variantIndex);
    if (!variant) return [];
    return Array.from(variant.slots.keys());
  }

  getRemainingSlotIds(variantIndex?: number): string[] {
    const variant = this.getVariant(variantIndex);
    if (!variant || !variant.archetype) return [];
    const def = archetypeRegistry.get(variant.archetype);
    if (!def) return [];
    const filled = new Set(variant.slots.keys());
    return def.slots
      .filter(s => !s.indexed && !filled.has(s.id))
      .map(s => s.id);
  }

  // ── Event system ─────────────────────────────────────────────────

  onPass(pass: PassType, callback: PassCallback): () => void {
    if (!this.listeners.has(pass)) {
      this.listeners.set(pass, new Set());
    }
    this.listeners.get(pass)!.add(callback);
    return () => { this.listeners.get(pass)?.delete(callback); };
  }

  onThreat(callback: PassCallback<ThreatEvent>): () => void {
    this.threatListeners.add(callback);
    return () => { this.threatListeners.delete(callback); };
  }

  onError(callback: PassCallback<string>): () => void {
    this.errorListeners.add(callback);
    return () => { this.errorListeners.delete(callback); };
  }

  onLine(callback: PassCallback<RenderLine>): () => void {
    this.lineListeners.add(callback);
    return () => { this.lineListeners.delete(callback); };
  }

  private emit(event: string, data: unknown): void {
    const listeners = this.listeners.get(event);
    if (listeners) {
      for (const cb of listeners) cb(data);
    }
    if (event === 'error') {
      for (const cb of this.errorListeners) cb(data as string);
    }
  }

  destroy(): void {
    this.listeners.clear();
    this.threatListeners.clear();
    this.errorListeners.clear();
    this.lineListeners.clear();
    this.state = this.createInitialState();
  }
}
