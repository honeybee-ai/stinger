import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerComponent,
  adoptComponent,
  registerLayout,
  getComponent,
  getLegacyAdapter,
  getLayout,
  listComponents,
  listLayouts,
  clearRegistry,
} from '../registry.js';
import { StingerElement } from '../components/base.js';
import { StingerLayout } from '../layouts/base.js';

// Factory to create unique component classes (happy-dom requires unique constructors per define)
let classCounter = 0;
function makeComponent(): typeof StingerElement {
  const id = ++classCounter;
  return class extends StingerElement {
    static _id = id;
    protected render(): void {
      this.setContent(`<div>component-${id}</div>`);
    }
  };
}

function makeLayout(): typeof StingerLayout {
  const id = ++classCounter;
  return class extends StingerLayout {
    static _id = id;
    protected render(): void {
      this.setContent('<div data-slot="nav"></div><div data-slot-indexed="metric"></div>');
    }
  };
}

let tagCounter = 0;
function uniqueTag(prefix: string): string {
  return `${prefix}-${++tagCounter}`;
}

describe('Component Registry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('registers and retrieves a component', () => {
    const Comp = makeComponent();
    const tag = uniqueTag('test-reg');
    registerComponent('metric', tag, Comp);
    const reg = getComponent('metric');
    expect(reg).not.toBeNull();
    expect(reg!.slotType).toBe('metric');
    expect(reg!.tagName).toBe(tag);
    expect(reg!.elementClass).toBe(Comp);
  });

  it('returns null for unregistered component', () => {
    expect(getComponent('nonexistent')).toBeNull();
  });

  it('overwrites previous registration for same slot type', () => {
    const Comp1 = makeComponent();
    const Comp2 = makeComponent();
    registerComponent('metric', uniqueTag('test-ow1'), Comp1);
    const tag2 = uniqueTag('test-ow2');
    registerComponent('metric', tag2, Comp2);
    const reg = getComponent('metric');
    expect(reg!.tagName).toBe(tag2);
    expect(reg!.elementClass).toBe(Comp2);
  });

  it('defines custom element on registration', () => {
    const Comp = makeComponent();
    const tag = uniqueTag('test-def');
    registerComponent('metric', tag, Comp);
    expect(customElements.get(tag)).toBe(Comp);
  });

  it('does not throw when re-registering same tag', () => {
    const Comp = makeComponent();
    const tag = uniqueTag('test-redef');
    registerComponent('metric', tag, Comp);
    // Second registration with same tag should not throw
    expect(() => registerComponent('chart', tag, Comp)).not.toThrow();
  });
});

describe('Legacy Component Registry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('registers and retrieves a legacy adapter', () => {
    const adapter = {
      setData(el: HTMLElement, data: Record<string, unknown>) {
        el.textContent = String(data.value);
      },
    };
    adoptComponent('metric', 'legacy-metric', adapter);
    const reg = getLegacyAdapter('metric');
    expect(reg).not.toBeNull();
    expect(reg!.slotType).toBe('metric');
    expect(reg!.tagName).toBe('legacy-metric');
    expect(reg!.adapter).toBe(adapter);
  });

  it('returns null for unregistered legacy adapter', () => {
    expect(getLegacyAdapter('nonexistent')).toBeNull();
  });
});

describe('Layout Registry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('registers and retrieves a layout', () => {
    const Layout = makeLayout();
    const tag = uniqueTag('test-lay');
    registerLayout('dashboard-sidebar', tag, Layout);
    const reg = getLayout('dashboard-sidebar');
    expect(reg).not.toBeNull();
    expect(reg!.archetype).toBe('dashboard-sidebar');
    expect(reg!.tagName).toBe(tag);
  });

  it('returns null for unregistered layout', () => {
    expect(getLayout('nonexistent')).toBeNull();
  });
});

describe('List operations', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('lists built-in components', () => {
    registerComponent('metric', uniqueTag('test-list'), makeComponent());
    registerComponent('nav', uniqueTag('test-list'), makeComponent());
    expect(listComponents()).toEqual(['metric', 'nav']);
  });

  it('includes legacy components not shadowed by built-ins', () => {
    registerComponent('metric', uniqueTag('test-list'), makeComponent());
    adoptComponent('chart', 'legacy-chart-list', { setData() {} });
    adoptComponent('metric', 'legacy-metric-list', { setData() {} });
    const list = listComponents();
    expect(list).toContain('metric');
    expect(list).toContain('chart');
    // metric should appear once (built-in shadows legacy)
    expect(list.filter(c => c === 'metric')).toHaveLength(1);
  });

  it('lists layout archetypes', () => {
    registerLayout('dashboard-sidebar', uniqueTag('test-lay-list'), makeLayout());
    registerLayout('landing-hero', uniqueTag('test-lay-list'), makeLayout());
    expect(listLayouts()).toEqual(['dashboard-sidebar', 'landing-hero']);
  });

  it('clearRegistry empties all registries', () => {
    registerComponent('metric', uniqueTag('test-clear'), makeComponent());
    adoptComponent('chart', 'legacy-chart-clear', { setData() {} });
    registerLayout('dashboard-sidebar', uniqueTag('test-clear-lay'), makeLayout());
    clearRegistry();
    expect(listComponents()).toEqual([]);
    expect(listLayouts()).toEqual([]);
    expect(getComponent('metric')).toBeNull();
    expect(getLegacyAdapter('chart')).toBeNull();
    expect(getLayout('dashboard-sidebar')).toBeNull();
  });
});
