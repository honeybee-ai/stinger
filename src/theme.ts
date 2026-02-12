import type { ThemeState } from './render/index.js';
import { computeThemeVars } from './render/index.js';

/**
 * Apply render's computed theme CSS variables to a DOM element.
 * CSS custom properties inherit through Shadow DOM automatically,
 * so setting them on a parent affects all Stinger components within.
 */
export function applyTheme(target: HTMLElement, theme: ThemeState): void {
  const vars = computeThemeVars(theme);
  for (const [prop, value] of Object.entries(vars)) {
    target.style.setProperty(prop, value);
  }
}

/**
 * Remove all --hr-* CSS variables from a DOM element.
 */
export function clearTheme(target: HTMLElement): void {
  const style = target.style;
  for (let i = style.length - 1; i >= 0; i--) {
    const prop = style[i];
    if (prop.startsWith('--hr-')) {
      style.removeProperty(prop);
    }
  }
}
