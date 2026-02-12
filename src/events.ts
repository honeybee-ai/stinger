import type { StingerEventDetail } from './types.js';

/**
 * Create a relay that forwards all stinger:* events to a transport function.
 * Typically used to relay user interactions back to agents via WebSocket.
 *
 * @param target — The DOM element to listen on (typically the StingerApp target)
 * @param send — Transport function receiving event name and detail
 * @returns Cleanup function to stop relaying
 */
export function createEventRelay(
  target: HTMLElement,
  send: (name: string, detail: StingerEventDetail) => void,
): () => void {
  const handler = (e: Event) => {
    const ce = e as CustomEvent<StingerEventDetail>;
    // Extract the event name after 'stinger:' prefix
    const fullType = ce.type;
    if (!fullType.startsWith('stinger:')) return;
    const name = fullType.slice('stinger:'.length);
    send(name, ce.detail);
  };

  // Listen for all stinger:* events using a capturing listener on the target
  // Since we can't wildcardlisten, we use a trick: listen on the target itself
  // Components emit with bubbles:true + composed:true, so events reach the target
  const events = [
    'stinger:cta-click',
    'stinger:nav-click',
    'stinger:action-click',
    'stinger:field-input',
    'stinger:field-change',
    'stinger:filter-change',
    'stinger:input-submit',
  ];

  for (const event of events) {
    target.addEventListener(event, handler);
  }

  return () => {
    for (const event of events) {
      target.removeEventListener(event, handler);
    }
  };
}

/**
 * Create a WebSocket event relay.
 * Forwards stinger:* events as JSON messages over a WebSocket.
 *
 * @param target — DOM element to listen on
 * @param ws — WebSocket instance
 * @returns Cleanup function
 */
export function createWsRelay(
  target: HTMLElement,
  ws: { send(data: string): void },
): () => void {
  return createEventRelay(target, (name, detail) => {
    ws.send(JSON.stringify({ type: 'stinger_event', event: name, detail }));
  });
}
