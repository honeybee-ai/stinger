import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createEventRelay, createWsRelay } from '../events.js';

describe('createEventRelay', () => {
  let target: HTMLElement;

  beforeEach(() => {
    target = document.createElement('div');
    document.body.appendChild(target);
  });

  it('forwards stinger:cta-click events', () => {
    const send = vi.fn();
    const cleanup = createEventRelay(target, send);

    target.dispatchEvent(new CustomEvent('stinger:cta-click', {
      bubbles: true, composed: true,
      detail: { slotId: 'cta', label: 'Sign Up' },
    }));

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith('cta-click', { slotId: 'cta', label: 'Sign Up' });

    cleanup();
    document.body.removeChild(target);
  });

  it('forwards stinger:nav-click events', () => {
    const send = vi.fn();
    const cleanup = createEventRelay(target, send);

    target.dispatchEvent(new CustomEvent('stinger:nav-click', {
      bubbles: true, composed: true,
      detail: { slotId: 'nav', index: 2 },
    }));

    expect(send).toHaveBeenCalledWith('nav-click', { slotId: 'nav', index: 2 });
    cleanup();
    document.body.removeChild(target);
  });

  it('stops forwarding after cleanup', () => {
    const send = vi.fn();
    const cleanup = createEventRelay(target, send);
    cleanup();

    target.dispatchEvent(new CustomEvent('stinger:cta-click', {
      bubbles: true, composed: true,
      detail: { slotId: 'cta' },
    }));

    expect(send).not.toHaveBeenCalled();
    document.body.removeChild(target);
  });
});

describe('createWsRelay', () => {
  it('sends JSON messages over WebSocket', () => {
    const target = document.createElement('div');
    const ws = { send: vi.fn() };
    const cleanup = createWsRelay(target, ws);

    target.dispatchEvent(new CustomEvent('stinger:action-click', {
      bubbles: true, composed: true,
      detail: { slotId: 'action.0', label: 'Submit' },
    }));

    expect(ws.send).toHaveBeenCalledTimes(1);
    const msg = JSON.parse(ws.send.mock.calls[0][0]);
    expect(msg.type).toBe('stinger_event');
    expect(msg.event).toBe('action-click');
    expect(msg.detail.label).toBe('Submit');

    cleanup();
  });
});
