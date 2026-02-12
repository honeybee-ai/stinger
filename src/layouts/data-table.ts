import { StingerLayout } from './base.js';

export class DataTableLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); padding: var(--hr-spacing-md, 1rem); }
      .toolbar { display: flex; gap: var(--hr-spacing-sm, 0.5rem); align-items: center; margin-bottom: var(--hr-spacing-md, 1rem); flex-wrap: wrap; }
      .filters { display: flex; gap: var(--hr-spacing-sm, 0.5rem); flex: 1; }
      .actions { display: flex; gap: var(--hr-spacing-sm, 0.5rem); }
      .table-area { overflow-x: auto; }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="toolbar"><div class="filters" data-slot-indexed="filter"></div><div class="actions" data-slot-indexed="action"></div></div><div class="table-area" data-slot-indexed="column"></div></div>`);
  }
}
