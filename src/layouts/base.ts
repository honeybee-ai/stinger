import { StingerElement } from '../components/base.js';

/**
 * Base class for Stinger layout components.
 *
 * Layouts define CSS Grid templates with data-slot containers
 * where the bridge mounts slot components.
 *
 * Layout shadow DOM uses [data-slot="type"] for single slots
 * and [data-slot-indexed="type"] for indexed slot containers.
 */
export abstract class StingerLayout extends StingerElement {
  /**
   * Find the container element for a given slot type.
   * For indexed slots, returns the container that holds all instances.
   */
  getSlotContainer(slotType: string): HTMLElement | null {
    return (
      this.shadowRoot!.querySelector(`[data-slot="${slotType}"]`) ||
      this.shadowRoot!.querySelector(`[data-slot-indexed="${slotType}"]`)
    );
  }

  /**
   * Check if a slot type is indexed (multiple instances).
   */
  isIndexedSlot(slotType: string): boolean {
    return !!this.shadowRoot!.querySelector(`[data-slot-indexed="${slotType}"]`);
  }

  /**
   * Get all slot containers in this layout.
   */
  getSlotContainers(): Array<{ type: string; element: HTMLElement; indexed: boolean }> {
    const containers: Array<{ type: string; element: HTMLElement; indexed: boolean }> = [];

    this.shadowRoot!.querySelectorAll('[data-slot]').forEach(el => {
      containers.push({
        type: (el as HTMLElement).dataset.slot!,
        element: el as HTMLElement,
        indexed: false,
      });
    });

    this.shadowRoot!.querySelectorAll('[data-slot-indexed]').forEach(el => {
      containers.push({
        type: (el as HTMLElement).dataset.slotIndexed!,
        element: el as HTMLElement,
        indexed: true,
      });
    });

    return containers;
  }
}
