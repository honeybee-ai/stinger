/**
 * Archetype library — pre-built layout components for the Hive Render protocol.
 *
 * Each archetype is registered into the engine's archetype registry.
 * In browser environments, archetypes can render into DOM elements.
 * In headless mode (MCP server, testing), archetypes provide slot schemas
 * and validation without DOM rendering.
 */

export { ALL_ARCHETYPES } from './types.js';
export {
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
} from './types.js';

import { registerArchetype } from '../engine.js';
import { ALL_ARCHETYPES } from './types.js';

/**
 * Register all built-in archetypes into the render engine.
 * Call this once at startup.
 */
export function registerAllArchetypes(): void {
  for (const archetype of ALL_ARCHETYPES) {
    registerArchetype(archetype);
  }
}
