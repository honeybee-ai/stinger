import { registerLayout } from '../registry.js';
import { DashboardSidebarLayout } from './dashboard-sidebar.js';
import { DashboardTopnavLayout } from './dashboard-topnav.js';
import { LandingHeroLayout } from './landing-hero.js';
import { LandingMinimalLayout } from './landing-minimal.js';
import { FormWizardLayout } from './form-wizard.js';
import { FormSingleLayout } from './form-single.js';
import { ChatInterfaceLayout } from './chat-interface.js';
import { KanbanBoardLayout } from './kanban-board.js';
import { DataTableLayout } from './data-table.js';
import { SettingsPageLayout } from './settings-page.js';

export { StingerLayout } from './base.js';
export { DashboardSidebarLayout } from './dashboard-sidebar.js';
export { DashboardTopnavLayout } from './dashboard-topnav.js';
export { LandingHeroLayout } from './landing-hero.js';
export { LandingMinimalLayout } from './landing-minimal.js';
export { FormWizardLayout } from './form-wizard.js';
export { FormSingleLayout } from './form-single.js';
export { ChatInterfaceLayout } from './chat-interface.js';
export { KanbanBoardLayout } from './kanban-board.js';
export { DataTableLayout } from './data-table.js';
export { SettingsPageLayout } from './settings-page.js';

/**
 * Register all 10 built-in layout components.
 * Called by StingerApp.create() unless registerBuiltins: false.
 */
export function registerAllLayouts(): void {
  registerLayout('dashboard-sidebar', 'stinger-layout-dashboard-sidebar', DashboardSidebarLayout);
  registerLayout('dashboard-topnav', 'stinger-layout-dashboard-topnav', DashboardTopnavLayout);
  registerLayout('landing-hero', 'stinger-layout-landing-hero', LandingHeroLayout);
  registerLayout('landing-minimal', 'stinger-layout-landing-minimal', LandingMinimalLayout);
  registerLayout('form-wizard', 'stinger-layout-form-wizard', FormWizardLayout);
  registerLayout('form-single', 'stinger-layout-form-single', FormSingleLayout);
  registerLayout('chat-interface', 'stinger-layout-chat-interface', ChatInterfaceLayout);
  registerLayout('kanban-board', 'stinger-layout-kanban-board', KanbanBoardLayout);
  registerLayout('data-table', 'stinger-layout-data-table', DataTableLayout);
  registerLayout('settings-page', 'stinger-layout-settings-page', SettingsPageLayout);
}
