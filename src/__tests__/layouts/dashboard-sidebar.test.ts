import { describe, it, expect, beforeAll } from 'vitest';
import { DashboardSidebarLayout } from '../../layouts/dashboard-sidebar.js';

if (!customElements.get('test-layout-ds')) {
  customElements.define('test-layout-ds', DashboardSidebarLayout);
}

describe('DashboardSidebarLayout', () => {
  it('creates element with shadow DOM', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    expect(el.shadowRoot).not.toBeNull();
  });

  it('has nav slot container', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    const container = el.getSlotContainer('nav');
    expect(container).not.toBeNull();
    expect(container?.dataset.slot).toBe('nav');
  });

  it('has indexed metric slot container', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    const container = el.getSlotContainer('metric');
    expect(container).not.toBeNull();
    expect(container?.dataset.slotIndexed).toBe('metric');
    expect(el.isIndexedSlot('metric')).toBe(true);
  });

  it('has indexed chart and table containers', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    expect(el.getSlotContainer('chart')).not.toBeNull();
    expect(el.getSlotContainer('table')).not.toBeNull();
  });

  it('lists all slot containers', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    const containers = el.getSlotContainers();
    const types = containers.map(c => c.type);
    expect(types).toContain('nav');
    expect(types).toContain('metric');
    expect(types).toContain('chart');
    expect(types).toContain('table');
  });

  it('correctly identifies indexed vs non-indexed slots', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    expect(el.isIndexedSlot('nav')).toBe(false);
    expect(el.isIndexedSlot('metric')).toBe(true);
  });

  it('uses CSS grid layout', () => {
    const el = document.createElement('test-layout-ds') as DashboardSidebarLayout;
    el.setData({ archetype: 'dashboard-sidebar' });
    const grid = el.shadowRoot!.querySelector('.layout');
    expect(grid).not.toBeNull();
  });
});
