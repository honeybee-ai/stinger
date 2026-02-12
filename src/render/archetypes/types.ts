import type { ArchetypeDefinition } from '../types.js';

// ── Archetype Definitions ──────────────────────────────────────────

export const DASHBOARD_SIDEBAR: ArchetypeDefinition = {
  name: 'dashboard-sidebar',
  description: 'Dashboard with fixed left sidebar navigation and main content grid for metrics, charts, and tables',
  slots: [
    { id: 'nav', type: 'nav', required: true, description: 'Sidebar navigation items' },
    { id: 'metric', type: 'metric', indexed: true, description: 'Metric cards (metric.0, metric.1, ...)' },
    { id: 'chart', type: 'chart', indexed: true, description: 'Chart visualizations' },
    { id: 'table', type: 'table', indexed: true, description: 'Data tables' },
  ],
};

export const DASHBOARD_TOPNAV: ArchetypeDefinition = {
  name: 'dashboard-topnav',
  description: 'Dashboard with horizontal top navigation bar and content area for metrics, charts, and actions',
  slots: [
    { id: 'nav', type: 'nav', required: true, description: 'Top navigation items' },
    { id: 'metric', type: 'metric', indexed: true, description: 'Metric cards' },
    { id: 'chart', type: 'chart', indexed: true, description: 'Chart visualizations' },
    { id: 'action', type: 'action', indexed: true, description: 'Action buttons' },
  ],
};

export const LANDING_HERO: ArchetypeDefinition = {
  name: 'landing-hero',
  description: 'Landing page with hero section, feature grid, testimonials, and call-to-action',
  slots: [
    { id: 'hero', type: 'hero', required: true, description: 'Hero section with title and subtitle' },
    { id: 'feature', type: 'feature', indexed: true, description: 'Feature cards' },
    { id: 'cta', type: 'cta', description: 'Primary call-to-action button' },
    { id: 'testimonial', type: 'testimonial', indexed: true, description: 'Testimonial quotes' },
  ],
};

export const LANDING_MINIMAL: ArchetypeDefinition = {
  name: 'landing-minimal',
  description: 'Minimal landing page with full-page hero and single call-to-action',
  slots: [
    { id: 'hero', type: 'hero', required: true, description: 'Full-page hero section' },
    { id: 'cta', type: 'cta', description: 'Call-to-action button' },
  ],
};

export const FORM_WIZARD: ArchetypeDefinition = {
  name: 'form-wizard',
  description: 'Multi-step form wizard with step indicators, form fields, and navigation actions',
  slots: [
    { id: 'step', type: 'step', indexed: true, required: true, description: 'Form steps' },
    { id: 'field', type: 'field', indexed: true, description: 'Form fields' },
    { id: 'action', type: 'action', indexed: true, description: 'Navigation buttons (Next, Back, Submit)' },
  ],
};

export const FORM_SINGLE: ArchetypeDefinition = {
  name: 'form-single',
  description: 'Single-page form with fields and action buttons',
  slots: [
    { id: 'field', type: 'field', indexed: true, required: true, description: 'Form fields' },
    { id: 'action', type: 'action', indexed: true, description: 'Action buttons' },
  ],
};

export const CHAT_INTERFACE: ArchetypeDefinition = {
  name: 'chat-interface',
  description: 'Chat UI with message list, input area, and optional sidebar',
  slots: [
    { id: 'message', type: 'message', indexed: true, description: 'Chat messages' },
    { id: 'input', type: 'input', description: 'Message input field' },
    { id: 'sidebar', type: 'sidebar', indexed: true, description: 'Sidebar sections (conversations, settings)' },
  ],
};

export const KANBAN_BOARD: ArchetypeDefinition = {
  name: 'kanban-board',
  description: 'Kanban board with columns and draggable cards',
  slots: [
    { id: 'column', type: 'column', indexed: true, required: true, description: 'Board columns' },
    { id: 'card', type: 'card', indexed: true, description: 'Cards within columns' },
  ],
};

export const DATA_TABLE: ArchetypeDefinition = {
  name: 'data-table',
  description: 'Data table with column definitions, sortable headers, filters, and action buttons',
  slots: [
    { id: 'column', type: 'column', indexed: true, required: true, description: 'Table columns' },
    { id: 'filter', type: 'filter', indexed: true, description: 'Filter controls' },
    { id: 'action', type: 'action', indexed: true, description: 'Table action buttons' },
  ],
};

export const SETTINGS_PAGE: ArchetypeDefinition = {
  name: 'settings-page',
  description: 'Settings page with sidebar sections and grouped form fields',
  slots: [
    { id: 'section', type: 'section', indexed: true, required: true, description: 'Settings sections' },
    { id: 'field', type: 'field', indexed: true, description: 'Settings fields grouped by section' },
  ],
};

// ── Registry ───────────────────────────────────────────────────────

export const ALL_ARCHETYPES: ArchetypeDefinition[] = [
  DASHBOARD_SIDEBAR,
  DASHBOARD_TOPNAV,
  LANDING_HERO,
  LANDING_MINIMAL,
  FORM_WIZARD,
  FORM_SINGLE,
  CHAT_INTERFACE,
  KANBAN_BOARD,
  DATA_TABLE,
  SETTINGS_PAGE,
];
