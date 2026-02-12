import type { RenderLine, RenderState, ThemeState } from './types.js';

/**
 * Structural telemetry for the render library.
 * Captures ONLY structural metadata — never actual content.
 * Opt-in: must be explicitly enabled.
 */

export interface RenderTelemetryEvent {
  type: 'archetype_used' | 'slot_filled' | 'theme_applied' | 'variant_created'
    | 'delta_applied' | 'render_reset' | 'line_blocked' | 'session_summary';
  timestamp: number;
  data: Record<string, unknown>;
}

export interface TelemetrySink {
  record(event: RenderTelemetryEvent): void;
  flush(): Promise<void>;
}

export class RenderTelemetry {
  private sink: TelemetrySink | null = null;
  private sessionStart = Date.now();
  private archetypeCounts = new Map<string, number>();
  private slotFillCounts = new Map<string, number>();
  private themeCounts = new Map<string, number>();
  private variantCount = 0;
  private deltaCount = 0;
  private resetCount = 0;
  private blockCount = 0;
  private totalLines = 0;

  enable(sink: TelemetrySink): void {
    this.sink = sink;
  }

  disable(): void {
    this.sink = null;
  }

  get enabled(): boolean {
    return this.sink !== null;
  }

  recordLine(line: RenderLine): void {
    if (!this.sink) return;
    this.totalLines++;

    switch (line.pass) {
      case 'skeleton':
        this.archetypeCounts.set(line.archetype, (this.archetypeCounts.get(line.archetype) || 0) + 1);
        this.sink.record({
          type: 'archetype_used',
          timestamp: Date.now(),
          data: { archetype: line.archetype },
        });
        break;
      case 'slot': {
        // Only record slot type pattern (e.g. "metric.*"), not actual content
        const slotType = line.id.replace(/\.\d+$/, '.*');
        this.slotFillCounts.set(slotType, (this.slotFillCounts.get(slotType) || 0) + 1);
        this.sink.record({
          type: 'slot_filled',
          timestamp: Date.now(),
          data: { slotPattern: slotType },
        });
        break;
      }
      case 'theme':
        this.themeCounts.set(line.mode || 'light', (this.themeCounts.get(line.mode || 'light') || 0) + 1);
        this.sink.record({
          type: 'theme_applied',
          timestamp: Date.now(),
          data: { mode: line.mode || 'light', radius: line.radius, font: line.font },
        });
        break;
      case 'variant':
        this.variantCount++;
        this.sink.record({
          type: 'variant_created',
          timestamp: Date.now(),
          data: { hasArchetype: !!line.archetype },
        });
        break;
      case 'delta':
        this.deltaCount++;
        this.sink.record({
          type: 'delta_applied',
          timestamp: Date.now(),
          data: { target: line.target },
        });
        break;
    }
  }

  recordReset(): void {
    if (!this.sink) return;
    this.resetCount++;
    this.sink.record({
      type: 'render_reset',
      timestamp: Date.now(),
      data: {},
    });
  }

  recordBlock(): void {
    if (!this.sink) return;
    this.blockCount++;
    this.sink.record({
      type: 'line_blocked',
      timestamp: Date.now(),
      data: {},
    });
  }

  async flushSessionSummary(): Promise<void> {
    if (!this.sink) return;
    this.sink.record({
      type: 'session_summary',
      timestamp: Date.now(),
      data: {
        durationMs: Date.now() - this.sessionStart,
        totalLines: this.totalLines,
        archetypes: Object.fromEntries(this.archetypeCounts),
        slotPatterns: Object.fromEntries(this.slotFillCounts),
        themes: Object.fromEntries(this.themeCounts),
        variants: this.variantCount,
        deltas: this.deltaCount,
        resets: this.resetCount,
        blocks: this.blockCount,
      },
    });
    await this.sink.flush();
  }
}
