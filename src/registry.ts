import type { ComponentRegistration, LegacyAdapter, LegacyRegistration, LayoutRegistration } from './types.js';

// ── Component Registry ────────────────────────────────────────────

const componentRegistry = new Map<string, ComponentRegistration>();
const legacyRegistry = new Map<string, LegacyRegistration>();
const layoutRegistry = new Map<string, LayoutRegistration>();

/**
 * Register a built-in or custom Stinger component for a slot type.
 * Defines the custom element if not already defined.
 */
export function registerComponent(
  slotType: string,
  tagName: string,
  elementClass: CustomElementConstructor,
): void {
  componentRegistry.set(slotType, { slotType, tagName, elementClass });
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    try {
      customElements.define(tagName, elementClass);
    } catch {
      // Constructor already used with another tag name — safe to ignore
    }
  }
}

/**
 * Register a legacy (non-Stinger) component with an adapter.
 * Creates a thin wrapper that mounts the legacy element and forwards data.
 */
export function adoptComponent(
  slotType: string,
  tagName: string,
  adapter: LegacyAdapter,
): void {
  legacyRegistry.set(slotType, { slotType, tagName, adapter });
}

/**
 * Register a layout component for an archetype.
 * Defines the custom element if not already defined.
 */
export function registerLayout(
  archetype: string,
  tagName: string,
  elementClass: CustomElementConstructor,
): void {
  layoutRegistry.set(archetype, { archetype, tagName, elementClass });
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    try {
      customElements.define(tagName, elementClass);
    } catch {
      // Constructor already used with another tag name — safe to ignore
    }
  }
}

/**
 * Look up the component registration for a slot type.
 * Checks built-in registry first, then legacy.
 */
export function getComponent(slotType: string): ComponentRegistration | null {
  return componentRegistry.get(slotType) || null;
}

/**
 * Look up the legacy adapter for a slot type.
 */
export function getLegacyAdapter(slotType: string): LegacyRegistration | null {
  return legacyRegistry.get(slotType) || null;
}

/**
 * Look up the layout registration for an archetype.
 */
export function getLayout(archetype: string): LayoutRegistration | null {
  return layoutRegistry.get(archetype) || null;
}

/**
 * List all registered slot types (built-in + legacy).
 */
export function listComponents(): string[] {
  return [
    ...Array.from(componentRegistry.keys()),
    ...Array.from(legacyRegistry.keys()).filter(k => !componentRegistry.has(k)),
  ];
}

/**
 * List all registered layout archetypes.
 */
export function listLayouts(): string[] {
  return Array.from(layoutRegistry.keys());
}

/**
 * Clear all registries. Used in tests.
 */
export function clearRegistry(): void {
  componentRegistry.clear();
  legacyRegistry.clear();
  layoutRegistry.clear();
}
