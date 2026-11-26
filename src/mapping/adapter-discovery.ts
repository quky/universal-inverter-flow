/**
 * Discovers Universal Adapter instances in Home Assistant states cleanly without
 * assuming every optional contract suffix exists.
 */

import { ADAPTER_DISCOVERY_PV_REGEX } from '../config/defaults';
import type { HomeAssistant } from '../types/hass';
import {
  REQUIRED_BACKEND_GRID_KEYS,
  REQUIRED_CORE_KEYS,
  UF_CONTRACT_FIELDS,
  buildAdapterEntityId,
} from './contract';

export interface DiscoveredAdapterInstance {
  readonly instancePrefix: string;
  readonly slug: string;
  readonly requiredTotal: number;
  readonly requiredPresent: number;
  readonly gridSmTotal: number;
  readonly gridSmPresent: number;
  readonly optionalPresentKeys: readonly string[];
  readonly missingRequiredEntities: readonly string[];
  readonly isCompleteCore: boolean;
  readonly isCompleteGridSm: boolean;
}

export function discoverAdapterInstances(
  hass: HomeAssistant | undefined,
): DiscoveredAdapterInstance[] {
  if (!hass?.states) {
    return [];
  }

  const foundSlugs = new Set<string>();
  for (const entityId of Object.keys(hass.states)) {
    const match = ADAPTER_DISCOVERY_PV_REGEX.exec(entityId);
    if (match?.[1]) {
      foundSlugs.add(match[1]);
    }
  }

  const results: DiscoveredAdapterInstance[] = [];
  for (const slug of Array.from(foundSlugs).sort()) {
    const prefix = `uf_${slug}`;
    const missingRequired: string[] = [];
    let requiredPresent = 0;

    for (const key of REQUIRED_CORE_KEYS) {
      const eid = buildAdapterEntityId(prefix, key);
      if (hass.states[eid] !== undefined) {
        requiredPresent++;
      } else {
        missingRequired.push(eid);
      }
    }

    let gridSmPresent = 0;
    for (const key of REQUIRED_BACKEND_GRID_KEYS) {
      const eid = buildAdapterEntityId(prefix, key);
      if (hass.states[eid] !== undefined) {
        gridSmPresent++;
      } else {
        missingRequired.push(eid);
      }
    }

    const optionalPresentKeys: string[] = [];
    for (const spec of UF_CONTRACT_FIELDS) {
      if (spec.tier === 'optional' || spec.tier === 'popup_diagnostic') {
        const eid = buildAdapterEntityId(prefix, spec.key);
        if (hass.states[eid] !== undefined) {
          optionalPresentKeys.push(spec.key);
        }
      }
    }

    results.push({
      instancePrefix: prefix,
      slug,
      requiredTotal: REQUIRED_CORE_KEYS.length,
      requiredPresent,
      gridSmTotal: REQUIRED_BACKEND_GRID_KEYS.length,
      gridSmPresent,
      optionalPresentKeys,
      missingRequiredEntities: missingRequired,
      isCompleteCore: requiredPresent === REQUIRED_CORE_KEYS.length,
      isCompleteGridSm: gridSmPresent === REQUIRED_BACKEND_GRID_KEYS.length,
    });
  }

  return results;
}
