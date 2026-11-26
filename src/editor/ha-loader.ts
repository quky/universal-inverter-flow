import type { HomeAssistant } from '../types/hass';

export interface HaPickerCapabilities {
  readonly hasHaSelector: boolean;
  readonly hasHaEntityPicker: boolean;
  readonly mode: 'ha-selector' | 'ha-entity-picker' | 'fallback';
}

export type EntityAvailabilityStatus = 'empty' | 'ok' | 'unavailable' | 'unknown' | 'missing';

interface WindowWithCardHelpers extends Window {
  loadCardHelpers?: () => Promise<unknown>;
}

let helpersLoadPromise: Promise<void> | null = null;

/** Inspects currently registered Home Assistant frontend picker elements synchronously. */
export function detectHaPickerCapabilities(): HaPickerCapabilities {
  if (typeof customElements === 'undefined') {
    return {
      hasHaSelector: false,
      hasHaEntityPicker: false,
      mode: 'fallback',
    };
  }

  const hasHaSelector = Boolean(customElements.get('ha-selector'));
  const hasHaEntityPicker = Boolean(customElements.get('ha-entity-picker'));
  const mode: HaPickerCapabilities['mode'] = hasHaSelector
    ? 'ha-selector'
    : hasHaEntityPicker
      ? 'ha-entity-picker'
      : 'fallback';

  return { hasHaSelector, hasHaEntityPicker, mode };
}

/**
 * Lazily invokes Home Assistant's global `loadCardHelpers()` when running inside HA
 * so native `<ha-selector>` / `<ha-entity-picker>` elements finish registering cleanly
 * without bundling any HA frontend code. Safe no-op in standalone previews and tests.
 */
export async function ensureHaCardHelpersLoaded(): Promise<HaPickerCapabilities> {
  const initial = detectHaPickerCapabilities();
  if (initial.hasHaSelector) {
    return initial;
  }

  if (typeof window === 'undefined') {
    return initial;
  }

  const win = window as WindowWithCardHelpers;
  if (typeof win.loadCardHelpers === 'function') {
    if (!helpersLoadPromise) {
      helpersLoadPromise = win.loadCardHelpers().then(() => undefined).catch(() => undefined);
    }
    await helpersLoadPromise;
  }

  return detectHaPickerCapabilities();
}

/** Resolves the live availability status of a configured entity ID without altering config. */
export function getEntityAvailabilityStatus(
  hass: HomeAssistant | undefined,
  entityId: string | undefined,
): EntityAvailabilityStatus {
  const trimmed = typeof entityId === 'string' ? entityId.trim() : '';
  if (!trimmed) {
    return 'empty';
  }
  const stateObj = hass?.states?.[trimmed];
  if (!stateObj) {
    return hass ? 'missing' : 'ok';
  }
  if (stateObj.state === 'unavailable') {
    return 'unavailable';
  }
  if (stateObj.state === 'unknown') {
    return 'unknown';
  }
  return 'ok';
}
