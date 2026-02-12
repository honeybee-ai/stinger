import { describe, it, expect } from 'vitest';
import { DashboardTopnavLayout } from '../../layouts/dashboard-topnav.js';
import { LandingMinimalLayout } from '../../layouts/landing-minimal.js';
import { FormWizardLayout } from '../../layouts/form-wizard.js';
import { FormSingleLayout } from '../../layouts/form-single.js';
import { ChatInterfaceLayout } from '../../layouts/chat-interface.js';
import { KanbanBoardLayout } from '../../layouts/kanban-board.js';
import { DataTableLayout } from '../../layouts/data-table.js';
import { SettingsPageLayout } from '../../layouts/settings-page.js';

const layouts: [string, typeof DashboardTopnavLayout, string[]][] = [
  ['rl-topnav', DashboardTopnavLayout, ['nav', 'metric', 'chart', 'action']],
  ['rl-minimal', LandingMinimalLayout, ['hero', 'cta']],
  ['rl-wizard', FormWizardLayout, ['step', 'field', 'action']],
  ['rl-single', FormSingleLayout, ['field', 'action']],
  ['rl-chat', ChatInterfaceLayout, ['message', 'input', 'sidebar']],
  ['rl-kanban', KanbanBoardLayout, ['column', 'card']],
  ['rl-datatable', DataTableLayout, ['filter', 'action', 'column']],
  ['rl-settings', SettingsPageLayout, ['section', 'field']],
];

for (const [tag, cls] of layouts) {
  if (!customElements.get(tag)) customElements.define(tag, cls);
}

describe.each(layouts)('Layout %s', (tag, _cls, expectedSlots) => {
  it('creates element with shadow DOM', () => {
    const el = document.createElement(tag);
    (el as any).setData({ archetype: tag });
    expect(el.shadowRoot).not.toBeNull();
  });

  it(`has all expected slot containers: ${expectedSlots.join(', ')}`, () => {
    const el = document.createElement(tag) as InstanceType<typeof _cls>;
    el.setData({ archetype: tag });
    for (const slotType of expectedSlots) {
      const container = el.getSlotContainer(slotType);
      expect(container, `Missing container for slot type "${slotType}"`).not.toBeNull();
    }
  });
});
