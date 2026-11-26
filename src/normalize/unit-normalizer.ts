/**
 * Explicit telemetry parsing and physical unit normalization.
 * Strictly separates valid zero (0) from missing, unavailable, unknown, malformed, and out-of-range states.
 */

import type {
  CurrentUnitOverride,
  PowerUnitOverride,
  TemperatureUnitPreference,
  VoltageUnitOverride,
} from '../config/schema';
import type { HassEntity, HassUnitSystem } from '../types/hass';

export type MeasurementStatus =
  | 'valid'
  | 'missing'
  | 'unavailable'
  | 'unknown'
  | 'invalid';

export interface NormalizedMeasurement<T = number> {
  readonly status: MeasurementStatus;
  readonly value: T | null;
  readonly unit?: string;
  readonly reason?: string;
}

export interface NormalizedTemperature {
  readonly status: MeasurementStatus;
  readonly celsius: number | null;
  readonly displayValue: number | null;
  readonly displayUnit: '°C' | '°F';
  readonly sourceUnit?: '°C' | '°F' | 'K';
  readonly reason?: string;
}

const NUMERIC_TEXT_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

export function parseNumericEntityState(
  entity: HassEntity | undefined,
): NormalizedMeasurement<number> {
  if (!entity) {
    return { status: 'missing', value: null, reason: 'Entity missing from Home Assistant state table' };
  }

  const raw = entity.state;
  if (raw === undefined || raw === null) {
    return { status: 'unknown', value: null, reason: 'Null state' };
  }

  const trimmed = String(raw).trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'unavailable') {
    return { status: 'unavailable', value: null, reason: 'Entity unavailable' };
  }
  if (lower === 'unknown' || lower === 'none' || lower === 'null' || lower === '') {
    return { status: 'unknown', value: null, reason: `State "${trimmed}"` };
  }
  if (!NUMERIC_TEXT_REGEX.test(trimmed)) {
    return { status: 'invalid', value: null, reason: `Non-numeric state "${trimmed}"` };
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { status: 'invalid', value: null, reason: 'Non-finite number' };
  }

  return { status: 'valid', value: num };
}

export function normalizePowerW(
  entity: HassEntity | undefined,
  unitOverride: PowerUnitOverride = 'auto',
  allowNegative = true,
): NormalizedMeasurement<number> {
  const parsed = parseNumericEntityState(entity);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return parsed;
  }

  const unitAttr =
    unitOverride !== 'auto'
      ? unitOverride
      : (typeof entity?.attributes?.unit_of_measurement === 'string'
          ? entity.attributes.unit_of_measurement.trim()
          : 'W');

  let multiplier = 1;
  switch (unitAttr) {
    case '':
    case 'W':
    case 'w':
      multiplier = 1;
      break;
    case 'kW':
    case 'kw':
    case 'KW':
      multiplier = 1000;
      break;
    case 'MW':
      multiplier = 1_000_000;
      break;
    default:
      return {
        status: 'invalid',
        value: null,
        unit: 'W',
        reason: `Unsupported power unit "${unitAttr}"`,
      };
  }

  const watts = parsed.value * multiplier;
  if (!allowNegative && watts < 0) {
    return {
      status: 'invalid',
      value: null,
      unit: 'W',
      reason: `Negative magnitude (${watts} W) rejected when allowNegative=false`,
    };
  }

  return { status: 'valid', value: watts, unit: 'W' };
}

export function normalizeVoltageV(
  entity: HassEntity | undefined,
  unitOverride: VoltageUnitOverride = 'auto',
): NormalizedMeasurement<number> {
  const parsed = parseNumericEntityState(entity);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return parsed;
  }

  const unitAttr =
    unitOverride !== 'auto'
      ? unitOverride
      : (typeof entity?.attributes?.unit_of_measurement === 'string'
          ? entity.attributes.unit_of_measurement.trim()
          : 'V');

  let multiplier = 1;
  switch (unitAttr) {
    case '':
    case 'V':
    case 'v':
      multiplier = 1;
      break;
    case 'mV':
      multiplier = 0.001;
      break;
    case 'kV':
      multiplier = 1000;
      break;
    default:
      return {
        status: 'invalid',
        value: null,
        unit: 'V',
        reason: `Unsupported voltage unit "${unitAttr}"`,
      };
  }

  const volts = parsed.value * multiplier;
  if (volts < 0) {
    return {
      status: 'invalid',
      value: null,
      unit: 'V',
      reason: `Negative voltage (${volts} V) rejected`,
    };
  }

  return { status: 'valid', value: volts, unit: 'V' };
}

export function normalizeCurrentA(
  entity: HassEntity | undefined,
  unitOverride: CurrentUnitOverride = 'auto',
  allowNegative = true,
): NormalizedMeasurement<number> {
  const parsed = parseNumericEntityState(entity);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return parsed;
  }

  const unitAttr =
    unitOverride !== 'auto'
      ? unitOverride
      : (typeof entity?.attributes?.unit_of_measurement === 'string'
          ? entity.attributes.unit_of_measurement.trim()
          : 'A');

  let multiplier = 1;
  switch (unitAttr) {
    case '':
    case 'A':
    case 'a':
      multiplier = 1;
      break;
    case 'mA':
      multiplier = 0.001;
      break;
    default:
      return {
        status: 'invalid',
        value: null,
        unit: 'A',
        reason: `Unsupported current unit "${unitAttr}"`,
      };
  }

  const amps = parsed.value * multiplier;
  if (!allowNegative && amps < 0) {
    return {
      status: 'invalid',
      value: null,
      unit: 'A',
      reason: `Negative current (${amps} A) rejected`,
    };
  }

  return { status: 'valid', value: amps, unit: 'A' };
}

export function normalizeSocPercent(
  entity: HassEntity | undefined,
): NormalizedMeasurement<number> {
  const parsed = parseNumericEntityState(entity);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return parsed;
  }

  const unitAttr = entity?.attributes?.unit_of_measurement;
  if (typeof unitAttr === 'string' && unitAttr.trim() !== '' && unitAttr.trim() !== '%') {
    return {
      status: 'invalid',
      value: null,
      unit: '%',
      reason: `Unsupported SOC unit "${unitAttr}"`,
    };
  }

  const pct = parsed.value;
  if (pct < 0 || pct > 100) {
    return {
      status: 'invalid',
      value: null,
      unit: '%',
      reason: `Out-of-range SOC (${pct}%) rejected`,
    };
  }

  return { status: 'valid', value: pct, unit: '%' };
}

export function normalizeTemperature(
  entity: HassEntity | undefined,
  targetPref: TemperatureUnitPreference = 'auto',
  hassUnitSystem?: HassUnitSystem,
): NormalizedTemperature {
  const targetUnit: '°C' | '°F' =
    targetPref === 'F'
      ? '°F'
      : targetPref === 'C'
        ? '°C'
        : hassUnitSystem?.temperature === '°F' || hassUnitSystem?.temperature === 'F'
          ? '°F'
          : '°C';

  const parsed = parseNumericEntityState(entity);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return {
      status: parsed.status,
      celsius: null,
      displayValue: null,
      displayUnit: targetUnit,
      reason: parsed.reason,
    };
  }

  const rawUnit =
    typeof entity?.attributes?.unit_of_measurement === 'string'
      ? entity.attributes.unit_of_measurement.trim()
      : '°C';

  let celsius: number;
  let sourceUnit: '°C' | '°F' | 'K';

  if (rawUnit === '' || rawUnit === '°C' || rawUnit === 'C') {
    sourceUnit = '°C';
    celsius = parsed.value;
  } else if (rawUnit === '°F' || rawUnit === 'F') {
    sourceUnit = '°F';
    celsius = ((parsed.value - 32) * 5) / 9;
  } else if (rawUnit === 'K') {
    sourceUnit = 'K';
    celsius = parsed.value - 273.15;
  } else {
    return {
      status: 'invalid',
      celsius: null,
      displayValue: null,
      displayUnit: targetUnit,
      reason: `Unsupported temperature unit "${rawUnit}"`,
    };
  }

  const displayValue = targetUnit === '°F' ? (celsius * 9) / 5 + 32 : celsius;
  return {
    status: 'valid',
    celsius,
    displayValue,
    displayUnit: targetUnit,
    sourceUnit,
  };
}
