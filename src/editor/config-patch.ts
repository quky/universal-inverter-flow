import type { HomeAssistant } from '../types/hass';
import type { ConfigMode } from '../config/schema';

export type EntityCompatibilityHint =
  | 'power'
  | 'voltage'
  | 'current'
  | 'soc'
  | 'temperature'
  | 'apparent_power'
  | 'percent'
  | 'generic';

export interface EntityOption {
  readonly entityId: string;
  readonly friendlyName: string;
  readonly domain: string;
  readonly state: string;
  readonly unit: string;
  readonly deviceClass: string;
  readonly unavailable: boolean;
  readonly missingFromHass: boolean;
  readonly compatible: boolean;
  readonly compatibilityRank: number;
}

/** Deep clones plain JSON-compatible config values without mutating originals. */
export function deepClone<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => deepClone(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = deepClone(v);
      }
    }
    return out as T;
  }
  return value;
}

/** Reads a nested property path from a config object safely. */
export function getAtPath(obj: Record<string, unknown>, path: readonly string[]): unknown {
  let cursor: unknown = obj;
  for (const key of path) {
    if (cursor === null || typeof cursor !== 'object' || Array.isArray(cursor)) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return cursor;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Immutably sets or deletes a nested property path in a config object.
 * Preserves all sibling keys, unknown YAML keys, and explicit `false`/`0` values.
 * Deleting a leaf prunes newly emptied nested containers above level 0.
 */
export function setAtPath<T extends Record<string, unknown>>(
  config: T,
  path: readonly string[],
  value: unknown,
): T {
  const clone = deepClone(config) as Record<string, unknown>;
  if (path.length === 0) {
    return clone as T;
  }

  const stack: Array<{ parent: Record<string, unknown>; key: string }> = [];
  let cursor: Record<string, unknown> = clone;

  for (let i = 0; i < path.length - 1; i++) {
    const segment = path[i]!;
    const nextVal = cursor[segment];
    if (!isPlainObject(nextVal)) {
      if (value === undefined) {
        return clone as T;
      }
      cursor[segment] = {};
    }
    stack.push({ parent: cursor, key: segment });
    cursor = cursor[segment] as Record<string, unknown>;
  }

  const leafKey = path[path.length - 1]!;
  if (value === undefined || (typeof value === 'string' && value.trim() === '')) {
    delete cursor[leafKey];
    for (let i = stack.length - 1; i >= 0; i--) {
      const frame = stack[i]!;
      const child = frame.parent[frame.key];
      if (isPlainObject(child) && Object.keys(child).length === 0) {
        delete frame.parent[frame.key];
      } else {
        break;
      }
    }
  } else {
    cursor[leafKey] = deepClone(value);
  }

  return clone as T;
}

/**
 * Switches between `'adapter'` and `'manual'` mode non-destructively, preserving
 * both adapter fields (`adapter_instance`, `overrides`) and all manual mappings,
 * appearance, advanced, and unknown YAML keys.
 */
export function switchConfigMode(
  config: Record<string, unknown>,
  nextMode: ConfigMode,
  discoveredAdapterPrefix?: string,
): Record<string, unknown> {
  let next = setAtPath(config, ['mode'], nextMode);
  if (nextMode === 'adapter') {
    const existingPrefix = typeof next.adapter_instance === 'string' ? next.adapter_instance.trim() : '';
    if (!existingPrefix && discoveredAdapterPrefix) {
      next = setAtPath(next, ['adapter_instance'], discoveredAdapterPrefix);
    }
  }
  return next;
}

/** Deterministic deep equality ignoring object key insertion order. */
export function stableConfigEquals(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (a === null || b === null || typeof a !== typeof b) {
    return false;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!stableConfigEquals(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    const aKeys = Object.keys(aObj).filter((k) => aObj[k] !== undefined);
    const bKeys = Object.keys(bObj).filter((k) => bObj[k] !== undefined);
    if (aKeys.length !== bKeys.length) {
      return false;
    }
    for (const k of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(bObj, k)) {
        return false;
      }
      if (!stableConfigEquals(aObj[k], bObj[k])) {
        return false;
      }
    }
    return true;
  }
  return false;
}

function isCompatibleEntity(
  hint: EntityCompatibilityHint,
  deviceClass: string,
  unit: string,
): boolean {
  if (hint === 'generic') {
    return true;
  }
  const dc = deviceClass.trim().toLowerCase();
  const u = unit.trim().toLowerCase();
  switch (hint) {
    case 'power':
      return dc === 'power' || u === 'w' || u === 'kw' || u === 'mw';
    case 'voltage':
      return dc === 'voltage' || u === 'v' || u === 'mv' || u === 'kv';
    case 'current':
      return dc === 'current' || u === 'a' || u === 'ma';
    case 'soc':
      return dc === 'battery' || u === '%';
    case 'temperature':
      return (
        dc === 'temperature' ||
        u === '°c' ||
        u === '°f' ||
        u === 'c' ||
        u === 'f' ||
        u === 'k'
      );
    case 'apparent_power':
      return dc === 'apparent_power' || u === 'va' || u === 'kva';
    case 'percent':
      return u === '%';
  }
}

/**
 * Collects entity options filtered ONLY by entity domain (`sensor`, `binary_sensor`, etc.),
 * never hiding sensors that lack a `device_class` or `unit_of_measurement`.
 * Prioritizes entities matching `compatibilityHint` (`rank 0`) ahead of unhinted/other entities (`rank 1`),
 * and always preserves `selectedEntityId` first even when unavailable or missing.
 */
export function collectDomainEntities(
  hass: HomeAssistant | undefined,
  allowedDomains: readonly string[],
  selectedEntityId?: string,
  compatibilityHint: EntityCompatibilityHint = 'generic',
): EntityOption[] {
  const states = hass?.states ?? {};
  const domainSet = new Set(allowedDomains);
  const options: EntityOption[] = [];
  const seen = new Set<string>();

  for (const [entityId, entity] of Object.entries(states)) {
    const dot = entityId.indexOf('.');
    const domain = dot > 0 ? entityId.slice(0, dot) : '';
    if (!domainSet.has(domain)) {
      continue;
    }
    seen.add(entityId);
    const rawState = String(entity?.state ?? '');
    const unavailable = rawState === 'unavailable' || rawState === 'unknown';
    const attrs = (entity?.attributes ?? {}) as Record<string, unknown>;
    const unit = typeof attrs.unit_of_measurement === 'string' ? attrs.unit_of_measurement : '';
    const deviceClass = typeof attrs.device_class === 'string' ? attrs.device_class : '';
    const compatible = isCompatibleEntity(compatibilityHint, deviceClass, unit);
    options.push({
      entityId,
      friendlyName: typeof attrs.friendly_name === 'string' && attrs.friendly_name.trim()
        ? attrs.friendly_name.trim()
        : entityId,
      domain,
      state: rawState,
      unit,
      deviceClass,
      unavailable,
      missingFromHass: false,
      compatible,
      compatibilityRank: compatibilityHint === 'generic' ? 0 : compatible ? 0 : 1,
    });
  }

  const trimmedSelected = typeof selectedEntityId === 'string' ? selectedEntityId.trim() : '';
  if (trimmedSelected && !seen.has(trimmedSelected)) {
    const dot = trimmedSelected.indexOf('.');
    const domain = dot > 0 ? trimmedSelected.slice(0, dot) : 'sensor';
    options.push({
      entityId: trimmedSelected,
      friendlyName: trimmedSelected,
      domain,
      state: 'unavailable',
      unit: '',
      deviceClass: '',
      unavailable: true,
      missingFromHass: true,
      compatible: true,
      compatibilityRank: 0,
    });
  }

  options.sort((a, b) => {
    if (a.entityId === trimmedSelected && b.entityId !== trimmedSelected) return -1;
    if (b.entityId === trimmedSelected && a.entityId !== trimmedSelected) return 1;
    if (a.compatibilityRank !== b.compatibilityRank) {
      return a.compatibilityRank - b.compatibilityRank;
    }
    const nameCmp = a.friendlyName.localeCompare(b.friendlyName);
    return nameCmp !== 0 ? nameCmp : a.entityId.localeCompare(b.entityId);
  });

  return options;
}
