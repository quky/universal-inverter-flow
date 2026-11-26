/**
 * Minimal read-only Home Assistant frontend interfaces for Lovelace custom cards.
 * Intentionally omits writable action helpers (`callService` is never invoked).
 */

export interface HassEntityAttributes {
  friendly_name?: string;
  unit_of_measurement?: string;
  device_class?: string;
  state_class?: string;
  [key: string]: unknown;
}

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: HassEntityAttributes;
  last_changed?: string;
  last_updated?: string;
}

export interface HassLocale {
  language?: string;
  number_format?: string;
  time_format?: string;
}

export interface HassUnitSystem {
  length?: string;
  mass?: string;
  temperature?: string;
  volume?: string;
}

export interface HassConfig {
  unit_system?: HassUnitSystem;
}

export interface HomeAssistant {
  states: Record<string, HassEntity | undefined>;
  locale?: HassLocale;
  config?: HassConfig;
  themes?: Record<string, unknown>;
}

export interface LovelaceCardConfig {
  type: string;
  [key: string]: unknown;
}

export interface LovelaceGridOptions {
  columns?: number | 'full';
  min_columns?: number;
  max_columns?: number;
  rows?: number | 'auto';
  min_rows?: number;
  max_rows?: number;
}

export interface CustomCardRegistryEntry {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
  documentationURL?: string;
}
