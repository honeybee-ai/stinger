import { StingerElement } from './base.js';

/**
 * <stinger-table> — Data table
 *
 * Renders: <table><thead><tr><th>...</th></tr></thead><tbody>...</tbody></table>
 * Real table element with proper semantic structure.
 */
export class StingerTable extends StingerElement {
  static get styles(): string {
    return `
      :host { display: block; overflow-x: auto; }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.875rem;
        background: var(--hr-bg-card, #ffffff);
        border: 1px solid var(--hr-border, #e2e8f0);
        border-radius: var(--hr-radius-md, 0.5rem);
      }
      th {
        text-align: left;
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        background: var(--hr-bg-secondary, #f8fafc);
        color: var(--hr-text-muted, #64748b);
        font-weight: 600;
        border-bottom: 1px solid var(--hr-border, #e2e8f0);
        white-space: nowrap;
      }
      td {
        padding: var(--hr-spacing-sm, 0.5rem) var(--hr-spacing-md, 1rem);
        color: var(--hr-text, #0f172a);
        border-bottom: 1px solid var(--hr-border, #e2e8f0);
      }
      tr:last-child td { border-bottom: none; }
      tr:hover td { background: var(--hr-bg-secondary, #f8fafc); }
      .sortable { cursor: pointer; user-select: none; }
    `;
  }

  protected render(): void {
    const { columns, rows } = this._data as {
      columns?: Array<{ key: string; label: string; sortable?: boolean }>;
      rows?: Array<Record<string, string | number>>;
    };

    if (!columns?.length) {
      this.setContent('<table></table>');
      return;
    }

    const ths = columns.map(col => {
      const cls = col.sortable ? ' class="sortable"' : '';
      return `<th${cls}>${esc(col.label)}</th>`;
    }).join('');

    const trs = (rows || []).map(row => {
      const tds = columns.map(col => `<td>${esc(String(row[col.key] ?? ''))}</td>`).join('');
      return `<tr>${tds}</tr>`;
    }).join('');

    this.setContent(`
      <table>
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    `);
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
