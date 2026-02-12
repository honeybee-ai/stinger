import { StingerLayout } from './base.js';

/**
 * <stinger-layout-dashboard-sidebar>
 *
 * Dashboard with fixed left sidebar navigation and main content grid.
 * Slot containers: nav (sidebar), metric (grid), chart (grid), table (full-width).
 */
export class DashboardSidebarLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; height: 100%; }
      .layout {
        display: grid;
        grid-template-columns: 240px 1fr;
        min-height: 100%;
        font-family: var(--hr-font, system-ui);
        background: var(--hr-bg, #ffffff);
        color: var(--hr-text, #0f172a);
      }
      .sidebar {
        background: var(--hr-bg-secondary, #f8fafc);
        border-right: 1px solid var(--hr-border, #e2e8f0);
        padding: var(--hr-spacing-md, 1rem) 0;
        overflow-y: auto;
      }
      .main {
        padding: var(--hr-spacing-lg, 1.5rem);
        overflow-y: auto;
      }
      .metrics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: var(--hr-spacing-md, 1rem);
        margin-bottom: var(--hr-spacing-lg, 1.5rem);
      }
      .charts-area {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: var(--hr-spacing-md, 1rem);
        margin-bottom: var(--hr-spacing-lg, 1.5rem);
      }
      .tables-area {
        display: flex;
        flex-direction: column;
        gap: var(--hr-spacing-md, 1rem);
      }
    `;
  }

  protected render(): void {
    this.setContent(`
      <div class="layout">
        <div class="sidebar" data-slot="nav"></div>
        <div class="main">
          <div class="metrics-grid" data-slot-indexed="metric"></div>
          <div class="charts-area" data-slot-indexed="chart"></div>
          <div class="tables-area" data-slot-indexed="table"></div>
        </div>
      </div>
    `);
  }
}
