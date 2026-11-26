/**
 * Standalone entry point & Lovelace custom card registration for custom:universal-inverter-flow.
 */

import { UniversalInverterFlowCard } from './card/universal-inverter-flow';
import { CARD_REGISTRY_TYPE, CARD_TAG } from './config/defaults';
import { EDITOR_TAG, UniversalInverterFlowEditor } from './editor/flow-editor';
import type { CustomCardRegistryEntry } from './types/hass';

declare global {
  interface Window {
    customCards?: CustomCardRegistryEntry[];
  }
}

export function registerCustomCard(): void {
  if (typeof customElements !== 'undefined' && !customElements.get(CARD_TAG)) {
    customElements.define(CARD_TAG, UniversalInverterFlowCard);
  }
  if (typeof customElements !== 'undefined' && !customElements.get(EDITOR_TAG)) {
    customElements.define(EDITOR_TAG, UniversalInverterFlowEditor);
  }

  if (typeof window !== 'undefined') {
    window.customCards = window.customCards ?? [];
    const alreadyRegistered = window.customCards.some(
      (entry) => entry.type === CARD_REGISTRY_TYPE,
    );
    if (!alreadyRegistered) {
      window.customCards.push({
        type: CARD_REGISTRY_TYPE,
        name: 'Universal Inverter Flow',
        description:
          'Standalone solar, battery, grid, and home energy flow card supporting Universal Adapter Mode and Manual Entity Mapping.',
        preview: true,
      });
    }
  }
}

registerCustomCard();

export { UniversalInverterFlowCard, UniversalInverterFlowEditor };
export * from './config/defaults';
export * from './config/schema';
export * from './config/validator';
export * from './i18n/i18n';
export * from './editor/config-patch';
export * from './editor/flow-editor';
export * from './editor/ha-loader';
export * from './i18n/i18n';
export * from './mapping/adapter-discovery';
export * from './mapping/adapter-mapper';
export * from './mapping/contract';
export * from './mapping/manual-mapper';
export * from './mapping/types';
export * from './normalize/sign-normalizer';
export * from './normalize/unit-normalizer';
export * from './normalize/view-model';
export * from './popups/flow-popup-dialog';
export * from './popups/popup-definitions';
export * from './state/grid-status-bus';
export * from './state/manual-grid-sm';
export * from './svg/chevron-shape';
export * from './svg/flow-animator';
export * from './svg/geometry';
export * from './svg/svg-renderer';
export * from './types/hass';
