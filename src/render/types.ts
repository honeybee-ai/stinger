// ── Wire Format Types ──────────────────────────────────────────────

export type PassType = 'skeleton' | 'theme' | 'slot' | 'variant' | 'delta';

export interface SkeletonLine {
  pass: 'skeleton';
  archetype: string;
  channel?: string;
}

export interface ThemeLine {
  pass: 'theme';
  mode?: 'dark' | 'light';
  accent?: string;
  radius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  font?: 'sans' | 'mono' | 'serif';
  spacing?: 'compact' | 'normal' | 'relaxed';
  channel?: string;
}

export interface SlotLine {
  pass: 'slot';
  id: string;
  channel?: string;
  [key: string]: unknown;
}

export interface VariantLine {
  pass: 'variant';
  title: string;
  archetype?: string;
  channel?: string;
}

export interface DeltaLine {
  pass: 'delta';
  target: 'theme' | 'slot';
  id?: string;
  channel?: string;
  [key: string]: unknown;
}

export type RenderLine = SkeletonLine | ThemeLine | SlotLine | VariantLine | DeltaLine;

// ── Theme State ────────────────────────────────────────────────────

export interface ThemeState {
  mode: 'dark' | 'light';
  accent: string;
  radius: 'none' | 'sm' | 'md' | 'lg' | 'full';
  font: 'sans' | 'mono' | 'serif';
  spacing: 'compact' | 'normal' | 'relaxed';
}

export const DEFAULT_THEME: ThemeState = {
  mode: 'light',
  accent: '#6366f1',
  radius: 'md',
  font: 'sans',
  spacing: 'normal',
};

// ── Slot Types ─────────────────────────────────────────────────────

export interface NavSlot {
  items: Array<string | { label: string; href?: string; icon?: string; active?: boolean }>;
}

export interface MetricSlot {
  label: string;
  value: string;
  trend?: string;
  trendDirection?: 'up' | 'down' | 'flat';
  icon?: string;
  description?: string;
}

export interface ChartSlot {
  type: 'line' | 'bar' | 'pie' | 'area' | 'donut';
  title: string;
  data: number[] | Array<{ label: string; value: number }>;
  labels?: string[];
  color?: string;
}

export interface TableSlot {
  columns: Array<{ key: string; label: string; sortable?: boolean }>;
  rows: Array<Record<string, string | number>>;
  pageSize?: number;
}

export interface HeroSlot {
  title: string;
  subtitle?: string;
  image?: string;
  background?: string;
}

export interface FeatureSlot {
  icon?: string;
  title: string;
  description: string;
}

export interface CtaSlot {
  label: string;
  href?: string;
  variant?: 'primary' | 'secondary' | 'outline';
}

export interface FieldSlot {
  type: 'text' | 'email' | 'password' | 'number' | 'select' | 'textarea' | 'checkbox' | 'radio';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  section?: string;
}

export interface ActionSlot {
  label: string;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  href?: string;
}

export interface ColumnSlot {
  title: string;
  color?: string;
}

export interface CardSlot {
  column: string;
  title: string;
  description?: string;
  tags?: string[];
  assignee?: string;
}

export interface MessageSlot {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

export interface InputSlot {
  placeholder?: string;
  disabled?: boolean;
}

export interface TestimonialSlot {
  quote: string;
  author: string;
  role?: string;
  avatar?: string;
}

export interface SectionSlot {
  title: string;
  icon?: string;
  description?: string;
}

export interface StepSlot {
  title: string;
  description?: string;
  fields?: string[];
}

export interface FilterSlot {
  key: string;
  type: 'text' | 'select' | 'date' | 'range';
  label: string;
  options?: string[];
}

export interface SidebarSlot {
  title: string;
  items: Array<string | { label: string; active?: boolean }>;
}

export type SlotData =
  | NavSlot
  | MetricSlot
  | ChartSlot
  | TableSlot
  | HeroSlot
  | FeatureSlot
  | CtaSlot
  | FieldSlot
  | ActionSlot
  | ColumnSlot
  | CardSlot
  | MessageSlot
  | InputSlot
  | TestimonialSlot
  | SectionSlot
  | StepSlot
  | FilterSlot
  | SidebarSlot;

// ── Archetype Definition ───────────────────────────────────────────

export interface SlotDefinition {
  id: string;
  type: string;
  required?: boolean;
  indexed?: boolean;
  description?: string;
}

export interface ArchetypeDefinition {
  name: string;
  description: string;
  slots: SlotDefinition[];
  defaultTheme?: Partial<ThemeState>;
}

// ── Render State ───────────────────────────────────────────────────

export interface VariantState {
  title: string;
  archetype: string | null;
  theme: ThemeState;
  slots: Map<string, Record<string, unknown>>;
}

export interface RenderState {
  variants: VariantState[];
  activeVariantIndex: number;
  linesProcessed: number;
  linesBlocked: number;
  errors: string[];
}

// ── Event Callbacks ────────────────────────────────────────────────

export type PassCallback<T = unknown> = (data: T) => void;

export interface ThreatEvent {
  line: string;
  scanResult: { score: number; action: string; findings: unknown[] };
}

export interface RenderCallbacks {
  onSkeleton?: PassCallback<string>;
  onTheme?: PassCallback<ThemeState>;
  onSlot?: PassCallback<{ id: string; data: Record<string, unknown> }>;
  onVariant?: PassCallback<string>;
  onDelta?: PassCallback<{ target: string; data: Record<string, unknown> }>;
  onThreat?: PassCallback<ThreatEvent>;
  onError?: PassCallback<string>;
  onLine?: PassCallback<RenderLine>;
}

// ── Renderer Interface ─────────────────────────────────────────────

export interface HiveRenderer {
  apply(jsonLine: string): void;
  stream(readable: ReadableStream<Uint8Array>): Promise<void>;
  reset(): void;
  getState(): RenderState;
  getVariant(index?: number): VariantState | null;
  getSlot(id: string, variantIndex?: number): Record<string, unknown> | null;
  getFilledSlotIds(variantIndex?: number): string[];
  getRemainingSlotIds(variantIndex?: number): string[];

  onPass(pass: PassType, callback: PassCallback): () => void;
  onThreat(callback: PassCallback<ThreatEvent>): () => void;
  onError(callback: PassCallback<string>): () => void;

  destroy(): void;
}
