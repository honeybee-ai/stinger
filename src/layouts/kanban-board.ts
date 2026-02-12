import { StingerLayout } from './base.js';

export class KanbanBoardLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; overflow-x: auto; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); }
      .columns { display: flex; gap: var(--hr-spacing-md, 1rem); padding: var(--hr-spacing-md, 1rem); min-width: max-content; }
      .cards { display: flex; gap: var(--hr-spacing-md, 1rem); padding: 0 var(--hr-spacing-md, 1rem) var(--hr-spacing-md, 1rem); min-width: max-content; }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="columns" data-slot-indexed="column"></div><div class="cards" data-slot-indexed="card"></div></div>`);
  }
}
