import { StingerLayout } from './base.js';

export class ChatInterfaceLayout extends StingerLayout {
  static get styles(): string {
    return `
      :host { display: block; height: 100%; }
      .layout { font-family: var(--hr-font, system-ui); background: var(--hr-bg, #fff); color: var(--hr-text, #0f172a); display: grid; grid-template-columns: 1fr 240px; grid-template-rows: 1fr auto; height: 100%; }
      .messages { grid-column: 1; grid-row: 1; overflow-y: auto; padding: var(--hr-spacing-md, 1rem); }
      .input-area { grid-column: 1; grid-row: 2; }
      .sidebar { grid-column: 2; grid-row: 1 / -1; border-left: 1px solid var(--hr-border, #e2e8f0); padding: var(--hr-spacing-md, 1rem); overflow-y: auto; }
    `;
  }
  protected render(): void {
    this.setContent(`<div class="layout"><div class="messages" data-slot-indexed="message"></div><div class="input-area" data-slot="input"></div><div class="sidebar" data-slot-indexed="sidebar"></div></div>`);
  }
}
