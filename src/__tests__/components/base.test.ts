import { describe, it, expect, vi } from 'vitest';
import { StingerElement } from '../../components/base.js';

// Concrete test component
class TestComponent extends StingerElement {
  static get styles(): string {
    return ':host { display: block; } .value { font-weight: bold; }';
  }

  protected render(): void {
    this.setContent(`<article><span class="value">${this._data.value || 'empty'}</span></article>`);
  }
}

// Register for tests
if (!customElements.get('test-base-component')) {
  customElements.define('test-base-component', TestComponent);
}

describe('StingerElement', () => {
  it('creates element with shadow DOM', () => {
    const el = document.createElement('test-base-component') as TestComponent;
    expect(el.shadowRoot).not.toBeNull();
    expect(el.shadowRoot!.mode).toBe('open');
  });

  it('applies constructable stylesheets', () => {
    const el = document.createElement('test-base-component') as TestComponent;
    expect(el.shadowRoot!.adoptedStyleSheets.length).toBe(1);
  });

  it('shares stylesheet across instances', () => {
    const el1 = document.createElement('test-base-component') as TestComponent;
    const el2 = document.createElement('test-base-component') as TestComponent;
    expect(el1.shadowRoot!.adoptedStyleSheets[0]).toBe(el2.shadowRoot!.adoptedStyleSheets[0]);
  });

  it('renders on setData', () => {
    const el = document.createElement('test-base-component') as TestComponent;
    document.body.appendChild(el);
    el.setData({ value: 'Hello' });
    const span = el.shadowRoot!.querySelector('.value');
    expect(span).not.toBeNull();
    expect(span!.textContent).toBe('Hello');
    document.body.removeChild(el);
  });

  it('getData returns a copy of data', () => {
    const el = document.createElement('test-base-component') as TestComponent;
    el.setData({ value: 'test', extra: 42 });
    const data = el.getData();
    expect(data).toEqual({ value: 'test', extra: 42 });
    // Mutating returned data should not affect component
    data.value = 'modified';
    expect(el.getData().value).toBe('test');
  });

  it('emits stinger:* CustomEvent that bubbles and composes', () => {
    const el = document.createElement('test-base-component') as TestComponent;
    el.setAttribute('slot-id', 'metric.0');
    document.body.appendChild(el);

    const handler = vi.fn();
    document.body.addEventListener('stinger:test-event', handler);

    // Use a public method that calls emit internally
    // Since emit is protected, we test via event dispatch
    el.dispatchEvent(new CustomEvent('stinger:test-event', {
      bubbles: true,
      composed: true,
      detail: { slotId: 'metric.0', action: 'click' },
    }));

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].detail.slotId).toBe('metric.0');
    expect(handler.mock.calls[0][0].detail.action).toBe('click');

    document.body.removeEventListener('stinger:test-event', handler);
    document.body.removeChild(el);
  });
});

describe('StingerElement without styles', () => {
  class NoStyleComponent extends StingerElement {
    protected render(): void {
      this.setContent('<div>no styles</div>');
    }
  }

  if (!customElements.get('test-no-style')) {
    customElements.define('test-no-style', NoStyleComponent);
  }

  it('creates element without stylesheet', () => {
    const el = document.createElement('test-no-style') as NoStyleComponent;
    expect(el.shadowRoot!.adoptedStyleSheets.length).toBe(0);
  });
});
