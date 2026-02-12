import { describe, it, expect, beforeEach } from 'vitest';
import { applyTheme, clearTheme } from '../theme.js';
import type { ThemeState } from '../render/index.js';
import { DEFAULT_THEME } from '../render/index.js';

describe('applyTheme', () => {
  let target: HTMLElement;

  beforeEach(() => {
    target = document.createElement('div');
  });

  it('sets --hr-* CSS variables on target', () => {
    applyTheme(target, DEFAULT_THEME);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('light');
    expect(target.style.getPropertyValue('--hr-accent')).toBe('#6366f1');
    expect(target.style.getPropertyValue('--hr-bg')).toBe('#ffffff');
    expect(target.style.getPropertyValue('--hr-text')).toBe('#0f172a');
    expect(target.style.getPropertyValue('--hr-font')).toContain('system-ui');
  });

  it('applies dark mode variables', () => {
    const dark: ThemeState = { ...DEFAULT_THEME, mode: 'dark' };
    applyTheme(target, dark);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('dark');
    expect(target.style.getPropertyValue('--hr-bg')).toBe('#0f0f23');
    expect(target.style.getPropertyValue('--hr-text')).toBe('#e2e8f0');
  });

  it('applies custom accent color', () => {
    const custom: ThemeState = { ...DEFAULT_THEME, accent: '#ef4444' };
    applyTheme(target, custom);
    expect(target.style.getPropertyValue('--hr-accent')).toBe('#ef4444');
    // Hover should be darker
    expect(target.style.getPropertyValue('--hr-accent-hover')).not.toBe('#ef4444');
  });

  it('applies radius scale', () => {
    const none: ThemeState = { ...DEFAULT_THEME, radius: 'none' };
    applyTheme(target, none);
    expect(target.style.getPropertyValue('--hr-radius-md')).toBe('0');

    const full: ThemeState = { ...DEFAULT_THEME, radius: 'full' };
    applyTheme(target, full);
    expect(target.style.getPropertyValue('--hr-radius-lg')).toBe('9999px');
  });

  it('applies spacing scale', () => {
    const compact: ThemeState = { ...DEFAULT_THEME, spacing: 'compact' };
    applyTheme(target, compact);
    expect(target.style.getPropertyValue('--hr-spacing-md')).toBe('0.5rem');

    const relaxed: ThemeState = { ...DEFAULT_THEME, spacing: 'relaxed' };
    applyTheme(target, relaxed);
    expect(target.style.getPropertyValue('--hr-spacing-md')).toBe('1.25rem');
  });

  it('applies font stack', () => {
    const mono: ThemeState = { ...DEFAULT_THEME, font: 'mono' };
    applyTheme(target, mono);
    expect(target.style.getPropertyValue('--hr-font')).toContain('monospace');
  });
});

describe('clearTheme', () => {
  it('removes all --hr-* CSS variables', () => {
    const target = document.createElement('div');
    applyTheme(target, DEFAULT_THEME);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('light');

    clearTheme(target);
    expect(target.style.getPropertyValue('--hr-mode')).toBe('');
    expect(target.style.getPropertyValue('--hr-accent')).toBe('');
    expect(target.style.getPropertyValue('--hr-bg')).toBe('');
  });

  it('preserves non --hr-* styles', () => {
    const target = document.createElement('div');
    target.style.setProperty('color', 'red');
    applyTheme(target, DEFAULT_THEME);
    clearTheme(target);
    expect(target.style.getPropertyValue('color')).toBe('red');
  });
});
