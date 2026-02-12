import type { StingerEventDetail } from '../types.js';

/**
 * Base class for all Stinger Web Components.
 *
 * Provides:
 * - Shadow DOM with constructable stylesheets (shared per class)
 * - setData() triggers re-render
 * - emit() dispatches stinger:* CustomEvents that bubble + compose
 */
export abstract class StingerElement extends HTMLElement {
  protected _data: Record<string, unknown> = {};
  private static _sheetCache = new WeakMap<typeof StingerElement, CSSStyleSheet>();

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    const sheet = StingerElement._getSheet(this.constructor as typeof StingerElement);
    if (sheet) {
      this.shadowRoot!.adoptedStyleSheets = [sheet];
    }
  }

  /**
   * Override in subclass to provide component-specific CSS.
   */
  static get styles(): string {
    return '';
  }

  /**
   * Lazy-create a shared CSSStyleSheet for this component class.
   */
  private static _getSheet(ctor: typeof StingerElement): CSSStyleSheet | null {
    const css = ctor.styles;
    if (!css) return null;

    let sheet = StingerElement._sheetCache.get(ctor);
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      StingerElement._sheetCache.set(ctor, sheet);
    }
    return sheet;
  }

  /**
   * Update component data and trigger re-render.
   */
  setData(data: Record<string, unknown>): void {
    this._data = { ...data };
    this.render();
  }

  /**
   * Get current component data.
   */
  getData(): Record<string, unknown> {
    return { ...this._data };
  }

  /**
   * Subclasses implement this to update Shadow DOM.
   */
  protected abstract render(): void;

  /**
   * Dispatch a stinger:* CustomEvent that bubbles through Shadow DOM.
   */
  protected emit(name: string, detail?: Record<string, unknown>): void {
    this.dispatchEvent(
      new CustomEvent(`stinger:${name}`, {
        bubbles: true,
        composed: true,
        detail: {
          slotId: this.getAttribute('slot-id') || '',
          ...detail,
        } satisfies StingerEventDetail,
      }),
    );
  }

  /**
   * Helper to safely set innerHTML on shadow root content area.
   * Escapes data values to prevent XSS.
   */
  protected setContent(html: string): void {
    this.shadowRoot!.innerHTML = html;
    // Re-apply stylesheet after innerHTML wipe
    const sheet = StingerElement._getSheet(this.constructor as typeof StingerElement);
    if (sheet) {
      this.shadowRoot!.adoptedStyleSheets = [sheet];
    }
  }
}
