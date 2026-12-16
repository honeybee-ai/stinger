# Hive Render Protocol — JSONL Multi-Pass Streaming UI

**Version**: 0.1.0
**Status**: Draft

## Overview

The Hive Render Protocol defines a line-oriented JSON streaming format for progressive UI rendering. Any LLM generates structured slot data as JSONL; the client renders real UI in real time.

**Design goals**:
- First pixels in ~50ms (pre-built archetype layouts)
- Each JSON line is self-contained (no partial JSON, no buffering)
- Framework-agnostic consumer (the DOM layer is plain Web Components)
- Optional scan hook runs on every line before the DOM is touched

## Wire Format

One complete JSON object per line, delimited by `\n`. Every object has a `pass` field that determines processing.

```
<line> ::= <json-object> "\n"
<json-object> ::= '{"pass":' <pass-type> ',' <pass-fields> '}'
```

## Pass Types

### `skeleton` — Mount Layout

**Must be first line** (or first after a `variant`). Selects a pre-built archetype from the registry and mounts its DOM structure. All slots start empty.

```jsonl
{"pass":"skeleton","archetype":"dashboard-sidebar"}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `archetype` | `string` | Yes | Archetype name from the registry |

**Behavior**: Clears current render target. Mounts the archetype's DOM skeleton. All slot containers are present but empty (placeholder state). Fires `onPass('skeleton', archetype)`.

### `theme` — Apply Visual Theme

Updates CSS custom properties on the render root. **No DOM reflow** — colors, fonts, and spacing change via CSS variables only.

```jsonl
{"pass":"theme","mode":"dark","accent":"#6366f1","radius":"lg","font":"sans","spacing":"relaxed"}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `mode` | `'dark' \| 'light'` | No | `'light'` | Color scheme |
| `accent` | `string` (CSS color) | No | `'#6366f1'` | Primary accent color |
| `radius` | `'none' \| 'sm' \| 'md' \| 'lg' \| 'full'` | No | `'md'` | Border radius scale |
| `font` | `'sans' \| 'mono' \| 'serif'` | No | `'sans'` | Font family |
| `spacing` | `'compact' \| 'normal' \| 'relaxed'` | No | `'normal'` | Spacing scale |

**Behavior**: Updates CSS custom properties (`--hr-mode`, `--hr-accent`, etc.) on the render root element. Fires `onPass('theme', themeData)`.

### `slot` — Fill a Content Slot

Each line fills one named slot in the mounted archetype. Slots can arrive in any order. Repeated fills to the same slot ID replace previous content.

```jsonl
{"pass":"slot","id":"nav","items":["Overview","Analytics","Billing"]}
{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k","trend":"+8%"}
{"pass":"slot","id":"chart.0","type":"line","title":"Revenue","data":[100,120,115,140]}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Slot identifier (dot-notation for indexed slots: `metric.0`, `metric.1`) |
| `...` | `any` | Varies | Slot-specific fields defined by the archetype's slot schema |

**Slot ID conventions**:
- Simple slots: `nav`, `hero`, `cta`, `input`
- Indexed slots: `metric.0`, `metric.1`, `chart.0`, `column.0`
- Nested slots: `section.0.field.0` (for hierarchical archetypes)

**Behavior**: Finds the slot container in the mounted archetype. Hydrates with provided data. Transitions from placeholder to filled state (animated). Fires `onPass('slot', id, data)`.

### `variant` — Start New Concept

Begins a new render concept. The previous concept is preserved (displayed side-by-side or in tabs, depending on the client's layout mode). The next `skeleton` line applies to this new variant.

```jsonl
{"pass":"variant","title":"Concept B","archetype":"dashboard-topnav"}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | `string` | Yes | Human-readable concept label |
| `archetype` | `string` | No | If provided, acts as implicit `skeleton` (shorthand) |

**Behavior**: Creates a new variant container. If `archetype` is provided, immediately mounts it (equivalent to variant + skeleton). Fires `onPass('variant', title)`.

### `delta` — Patch Existing Slots

Used for refinement ("make it darker"). Patches specific slots or theme properties without full re-render.

```jsonl
{"pass":"delta","target":"theme","mode":"dark","accent":"#1e1b4b"}
{"pass":"delta","target":"slot","id":"metric.0","value":"$14.2k","trend":"+15%"}
{"pass":"delta","target":"slot","id":"nav","items":["Overview","Analytics","Billing","Settings"]}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `target` | `'theme' \| 'slot'` | Yes | What to patch |
| `id` | `string` | If target=slot | Which slot to patch |
| `...` | `any` | Varies | Fields to merge (deep merge for objects, replace for primitives) |

**Behavior**: Merges provided fields into existing state. For theme: updates only specified CSS properties. For slots: merges into existing slot data. Fires `onPass('delta', target, data)`.

## Channels — Parallel Streams

A single render target can receive lines from **N concurrent channels**. Each channel is an independent stream that progressively fills the same DOM. This maps directly to LLM parallel tool calls (e.g., Cerebras fires multiple `show_ui` calls simultaneously).

```jsonl
{"pass":"skeleton","archetype":"dashboard-sidebar","channel":"main"}
{"pass":"theme","mode":"dark","accent":"#6366f1","channel":"main"}
{"pass":"slot","id":"nav","items":["Overview","Analytics"],"channel":"nav-stream"}
{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k","channel":"metrics-stream"}
{"pass":"slot","id":"metric.1","label":"Users","value":"2,847","channel":"metrics-stream"}
{"pass":"slot","id":"chart.0","type":"line","title":"Revenue","data":[100,120],"channel":"charts-stream"}
```

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `channel` | `string` | No | `'default'` | Channel identifier for this line |

**Channel rules**:
- **Channels are implicit** — any new `channel` value creates a channel automatically.
- **No ordering between channels** — lines from different channels interleave freely.
- **Ordering within a channel** — lines from the same channel are processed in order.
- **`skeleton` sets the target** — all channels write to the same mounted archetype (within a variant).
- **`variant` scopes channels** — each variant has independent channel state. A channel in Concept A doesn't interfere with the same channel name in Concept B.
- **Channel omission** — if `channel` is absent, the line belongs to the `'default'` channel.

**Use cases**:
- **Parallel concept rendering**: Concept A and Concept B stream simultaneously from different tool calls, each on its own channel.
- **Progressive slot groups**: Metrics, charts, and table data arrive independently from parallel LLM tool calls. Whichever finishes first renders first.
- **Live data feeds**: A real-time data channel pushes slot updates while the initial render is still completing.
- **Multi-model**: Fast model (Cerebras) renders skeleton + theme instantly; slow model (Opus) fills complex slots on a separate channel.

**Merge semantics**: All channels write to the same DOM. Slot fills are idempotent — if two channels write to the same slot ID, the last write wins. Theme updates are merged (each channel can update different theme properties).

## Processing Rules

1. **`skeleton` MUST be the first line** (or first after a `variant`). A `slot` or `theme` line before any `skeleton` is an error.
2. **`theme` is optional**. Archetypes have default theme values.
3. **`slot` lines can arrive in any order**. The archetype renders whatever slots are filled.
4. **Unknown slot IDs are ignored** (logged as warnings, not errors).
5. **`variant` resets the render context**. Theme and slots for the new variant start fresh.
6. **`delta` requires prior state**. A `delta` targeting a slot that was never filled is treated as a `slot` fill.
7. **Lines are independent**. Each line is a complete operation. No line depends on buffering or combining with other lines.
8. **Channels interleave freely**. Lines from N concurrent channels can arrive in any order. The renderer processes each line as it arrives.
9. **Invalid JSON lines are skipped** (logged as errors, never crash the renderer).
10. **Security**: When a scan function is configured, every line is scanned before DOM manipulation. Blocked lines are skipped and fire `onThreat`.

## Archetype Catalog (v0)

| Archetype | Description | Key Slots |
|-----------|-------------|-----------|
| `dashboard-sidebar` | Fixed left nav + main grid | `nav`, `metric.*`, `chart.*`, `table.*` |
| `dashboard-topnav` | Horizontal nav + content | `nav`, `metric.*`, `chart.*`, `action.*` |
| `landing-hero` | Hero + features + CTA | `hero`, `feature.*`, `cta`, `testimonial.*` |
| `landing-minimal` | Full-page hero | `hero`, `cta` |
| `form-wizard` | Multi-step form | `step.*`, `field.*`, `action.*` |
| `form-single` | Single-page form | `field.*`, `action.*` |
| `chat-interface` | Message list + input | `message.*`, `input`, `sidebar.*` |
| `kanban-board` | Column-based board | `column.*`, `card.*` |
| `data-table` | Table with filters | `column.*`, `filter.*`, `action.*` |
| `settings-page` | Sidebar sections + forms | `section.*`, `field.*` |

## Slot Schemas

### Common Slot Types

```typescript
// Navigation
interface NavSlot {
  items: Array<string | { label: string; href?: string; icon?: string; active?: boolean }>;
}

// Metric card
interface MetricSlot {
  label: string;
  value: string;
  trend?: string;        // e.g. "+8%", "-3%"
  trendDirection?: 'up' | 'down' | 'flat';
  icon?: string;
  description?: string;
}

// Chart
interface ChartSlot {
  type: 'line' | 'bar' | 'pie' | 'area' | 'donut';
  title: string;
  data: number[] | Array<{ label: string; value: number }>;
  labels?: string[];
  color?: string;
}

// Table
interface TableSlot {
  columns: Array<{ key: string; label: string; sortable?: boolean }>;
  rows: Array<Record<string, string | number>>;
  pageSize?: number;
}

// Hero section
interface HeroSlot {
  title: string;
  subtitle?: string;
  image?: string;
  background?: string;
}

// Feature card
interface FeatureSlot {
  icon?: string;
  title: string;
  description: string;
}

// CTA button
interface CtaSlot {
  label: string;
  href?: string;
  variant?: 'primary' | 'secondary' | 'outline';
}

// Form field
interface FieldSlot {
  type: 'text' | 'email' | 'password' | 'number' | 'select' | 'textarea' | 'checkbox' | 'radio';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];        // for select/radio
  section?: string;          // for settings-page grouping
}

// Action button
interface ActionSlot {
  label: string;
  icon?: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  href?: string;
}

// Kanban column
interface ColumnSlot {
  title: string;
  color?: string;
}

// Kanban card
interface CardSlot {
  column: string;           // column ID this card belongs to
  title: string;
  description?: string;
  tags?: string[];
  assignee?: string;
}

// Message (chat)
interface MessageSlot {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

// Input (chat)
interface InputSlot {
  placeholder?: string;
  disabled?: boolean;
}

// Testimonial
interface TestimonialSlot {
  quote: string;
  author: string;
  role?: string;
  avatar?: string;
}

// Section (settings)
interface SectionSlot {
  title: string;
  icon?: string;
  description?: string;
}

// Step (form wizard)
interface StepSlot {
  title: string;
  description?: string;
  fields?: string[];        // field slot IDs in this step
}

// Filter (data table)
interface FilterSlot {
  key: string;
  type: 'text' | 'select' | 'date' | 'range';
  label: string;
  options?: string[];
}

// Sidebar item (chat)
interface SidebarSlot {
  title: string;
  items: Array<string | { label: string; active?: boolean }>;
}
```

## Theme Token Reference

CSS custom properties set by `pass:theme`:

| Property | Values | Default |
|----------|--------|---------|
| `--hr-mode` | `dark`, `light` | `light` |
| `--hr-accent` | Any CSS color | `#6366f1` |
| `--hr-accent-hover` | Computed from accent | auto |
| `--hr-accent-muted` | Computed from accent | auto |
| `--hr-bg` | Computed from mode | `#ffffff` / `#0f0f23` |
| `--hr-bg-secondary` | Computed from mode | `#f8fafc` / `#1a1a2e` |
| `--hr-bg-card` | Computed from mode | `#ffffff` / `#16213e` |
| `--hr-text` | Computed from mode | `#0f172a` / `#e2e8f0` |
| `--hr-text-muted` | Computed from mode | `#64748b` / `#94a3b8` |
| `--hr-border` | Computed from mode | `#e2e8f0` / `#2d3748` |
| `--hr-radius-sm` | From radius scale | `0.25rem` |
| `--hr-radius-md` | From radius scale | `0.5rem` |
| `--hr-radius-lg` | From radius scale | `0.75rem` |
| `--hr-font` | From font | `system-ui, sans-serif` |
| `--hr-spacing-xs` | From spacing | `0.25rem` |
| `--hr-spacing-sm` | From spacing | `0.5rem` |
| `--hr-spacing-md` | From spacing | `1rem` |
| `--hr-spacing-lg` | From spacing | `1.5rem` |
| `--hr-spacing-xl` | From spacing | `2rem` |

## Example: Complete Dashboard Render

```jsonl
{"pass":"skeleton","archetype":"dashboard-sidebar"}
{"pass":"theme","mode":"dark","accent":"#6366f1","radius":"lg","font":"sans"}
{"pass":"slot","id":"nav","items":["Overview","Analytics","Billing","Settings"]}
{"pass":"slot","id":"metric.0","label":"MRR","value":"$12.4k","trend":"+8%","trendDirection":"up"}
{"pass":"slot","id":"metric.1","label":"Active Users","value":"2,847","trend":"+12%","trendDirection":"up"}
{"pass":"slot","id":"metric.2","label":"Churn Rate","value":"2.1%","trend":"-0.3%","trendDirection":"down"}
{"pass":"slot","id":"metric.3","label":"NPS","value":"72","trend":"+5","trendDirection":"up"}
{"pass":"slot","id":"chart.0","type":"area","title":"Revenue","data":[8200,9100,8800,10200,11400,12400],"labels":["Jul","Aug","Sep","Oct","Nov","Dec"]}
{"pass":"slot","id":"table.0","columns":[{"key":"name","label":"Customer","sortable":true},{"key":"plan","label":"Plan"},{"key":"mrr","label":"MRR","sortable":true},{"key":"status","label":"Status"}],"rows":[{"name":"Acme Corp","plan":"Enterprise","mrr":"$2,400","status":"Active"},{"name":"Globex","plan":"Pro","mrr":"$800","status":"Active"}]}
```

## Example: Multi-Concept Landing Page

```jsonl
{"pass":"variant","title":"Concept A — Dark Minimal"}
{"pass":"skeleton","archetype":"landing-hero"}
{"pass":"theme","mode":"dark","accent":"#22d3ee","radius":"lg","font":"sans"}
{"pass":"slot","id":"hero","title":"Ship faster with AI agents","subtitle":"Coordinated fleets that build while you sleep"}
{"pass":"slot","id":"feature.0","icon":"zap","title":"Instant Deploy","description":"One YAML file to production"}
{"pass":"slot","id":"feature.1","icon":"users","title":"Team of Agents","description":"Frontend, backend, infra — all coordinated"}
{"pass":"slot","id":"feature.2","icon":"shield","title":"Secure by Default","description":"Every line is scanned before it renders"}
{"pass":"slot","id":"cta","label":"Start Building","variant":"primary"}
{"pass":"variant","title":"Concept B — Vibrant Cards"}
{"pass":"skeleton","archetype":"landing-hero"}
{"pass":"theme","mode":"light","accent":"#8b5cf6","radius":"full","font":"sans","spacing":"relaxed"}
{"pass":"slot","id":"hero","title":"Your AI dev team, ready in seconds","subtitle":"Tell Stigmergy what you want. Watch it materialize."}
{"pass":"slot","id":"feature.0","icon":"sparkles","title":"Visual Previews","description":"See your app before a single line of code"}
{"pass":"slot","id":"feature.1","icon":"bot","title":"Smart Agents","description":"Opus queens coordinate Haiku workers"}
{"pass":"slot","id":"cta","label":"Try Free","variant":"primary"}
```

## Example: Refinement (Delta Operations)

```jsonl
{"pass":"delta","target":"theme","mode":"dark","accent":"#1e1b4b"}
{"pass":"delta","target":"slot","id":"hero","subtitle":"Enterprise-grade agent orchestration"}
{"pass":"delta","target":"slot","id":"nav","items":["Dashboard","Analytics","Billing","Team","Settings"]}
```
