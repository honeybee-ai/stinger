import { StingerLayout } from './base.js';

export class DashboardTopnavLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; min-height: 100%; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); }
      .topnav { border-bottom: 1px solid var(--hr-border, #e2e8f0); padding: 0 var(--hr-spacing-lg, 1.5rem); }
      .main { padding: var(--hr-spacing-lg, 1.5rem); }
      .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--hr-spacing-md, 1rem); margin-bottom: var(--hr-spacing-lg, 1.5rem); }
      .charts-area { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: var(--hr-spacing-md, 1rem); margin-bottom: var(--hr-spacing-lg, 1.5rem); }
      .actions-bar { display: flex; gap: var(--hr-spacing-sm, 0.5rem); margin-bottom: var(--hr-spacing-md, 1rem); }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="topnav" data-slot="nav"></div><div class="main"><div class="actions-bar" data-slot-indexed="action"></div><div class="metrics-grid" data-slot-indexed="metric"></div><div class="charts-area" data-slot-indexed="chart"></div></div></div>`);
  }
}
