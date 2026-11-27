/**
 * Explicit sign convention, MPPT voltage strategy, home power integrity,
 * and UF-03-ALARM-R4 alarm/historical provenance normalization.
 */

import type {
  BatteryPowerMode,
  GridPowerMode,
  PvVoltageStrategy,
  SupplyModeSourceType,
} from '../config/schema';
import type { HassEntity, HomeAssistant } from '../types/hass';
import {
  type MeasurementStatus,
  type NormalizedMeasurement,
  normalizePowerW,
  normalizeVoltageV,
} from './unit-normalizer';

export type BatteryFlowDirection =
  | 'charging'
  | 'discharging'
  | 'idle'
  | 'unavailable'
  | 'unknown'
  | 'missing';

export interface NormalizedBatteryFlow {
  readonly status: MeasurementStatus;
  /** Canonical sign convention: > 0 discharging, < 0 charging */
  readonly netWatts: number | null;
  readonly magnitudeWatts: number | null;
  readonly direction: BatteryFlowDirection;
  readonly reason?: string;
}

export type GridFlowDirection =
  | 'import'
  | 'export'
  | 'idle'
  | 'unavailable'
  | 'unknown'
  | 'missing';

export interface NormalizedGridInputs {
  readonly status: MeasurementStatus;
  readonly importWatts: number | null;
  readonly exportWatts: number | null;
  readonly backendConfirmedDirection?: GridFlowDirection;
  readonly backendConfirmedPowerW?: number | null;
  readonly reason?: string;
}

export type NormalizedSupplyMode =
  | 'inverter'
  | 'ats_bypass'
  | 'internal_bypass'
  | 'grid_tie'
  | 'off'
  | 'unknown';

export type NormalizedInverterStatus =
  | 'running'
  | 'initializing'
  | 'standby'
  | 'utility'
  | 'bypass'
  | 'fault'
  | 'offline'
  | 'unknown';

export interface NormalizedAlarmState {
  readonly liveAlarmActive: 'on' | 'off' | 'unknown' | 'unavailable';
  readonly alarmClassification: string;
  readonly hardwareAlarmActive: boolean;
  readonly simulatedTestFault: boolean;
  readonly sourceDisagreement: boolean;
  readonly disagreementReasons: readonly string[];
  readonly alarmSummary: string;
  readonly alarmCode?: string;
  readonly rawFaultAlarm?: string;
  readonly rawAlarmFlag?: string;
  readonly alarmWord3Raw?: string | number;
  readonly legacyAggregateAlarm?: boolean;
  readonly isReconstructedFromLiveTelemetry?: boolean;
  readonly readsInverterFaultMemory?: boolean;
  readonly containsEmpiricalSignature?: boolean;
  readonly reliabilityWarning?: string;
  readonly historicalFaultText?: string;
  readonly historicalFaultLatest?: string;
  readonly historicalProvenance?: string;
  /** Enforces UF-03-ALARM-R4 rule: historical fault memory can NEVER activate live alarm. */
  readonly historicalCanActivateAlarm: false;
  readonly faultRecordCount: NormalizedMeasurement<number>;
  readonly faultRecordPointer: NormalizedMeasurement<number>;
}

const UNAVAILABLE_STRINGS = new Set(['unavailable', 'unknown', 'none', 'null', '']);

function getState(hass: HomeAssistant | undefined, entityId?: string): HassEntity | undefined {
  if (!hass?.states || !entityId) {
    return undefined;
  }
  return hass.states[entityId];
}

export function normalizeBatteryPower(
  hass: HomeAssistant | undefined,
  opts: {
    powerMode?: BatteryPowerMode;
    powerEntity?: string;
    powerUnit?: 'auto' | 'W' | 'kW' | 'MW';
    chargePowerEntity?: string;
    dischargePowerEntity?: string;
  },
  idleThresholdW: number,
): NormalizedBatteryFlow {
  if (!opts.powerMode) {
    return {
      status: opts.powerEntity ? 'invalid' : 'missing',
      netWatts: null,
      magnitudeWatts: null,
      direction: opts.powerEntity ? 'unknown' : 'missing',
      reason: 'Missing explicit battery power_mode; ambiguous direction cannot be inferred',
    };
  }

  if (opts.powerMode === 'split_charge_discharge') {
    const chg = normalizePowerW(getState(hass, opts.chargePowerEntity), opts.powerUnit ?? 'auto', false);
    const dis = normalizePowerW(getState(hass, opts.dischargePowerEntity), opts.powerUnit ?? 'auto', false);

    if (chg.status !== 'valid' || dis.status !== 'valid' || chg.value === null || dis.value === null) {
      const worstStatus =
        chg.status === 'missing' || dis.status === 'missing'
          ? 'missing'
          : chg.status === 'unavailable' || dis.status === 'unavailable'
            ? 'unavailable'
            : chg.status === 'invalid' || dis.status === 'invalid'
              ? 'invalid'
              : 'unknown';
      return {
        status: worstStatus,
        netWatts: null,
        magnitudeWatts: null,
        direction:
          worstStatus === 'missing'
            ? 'missing'
            : worstStatus === 'unavailable'
              ? 'unavailable'
              : 'unknown',
        reason: chg.reason ?? dis.reason,
      };
    }

    // Canonical: positive = discharge, negative = charge
    const netWatts = dis.value - chg.value;
    const magnitudeWatts = Math.abs(netWatts);
    const direction: BatteryFlowDirection =
      netWatts < -idleThresholdW
        ? 'charging'
        : netWatts > idleThresholdW
          ? 'discharging'
          : 'idle';

    return { status: 'valid', netWatts, magnitudeWatts, direction };
  }

  const parsed = normalizePowerW(getState(hass, opts.powerEntity), opts.powerUnit ?? 'auto', true);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return {
      status: parsed.status,
      netWatts: null,
      magnitudeWatts: null,
      direction:
        parsed.status === 'missing'
          ? 'missing'
          : parsed.status === 'unavailable'
            ? 'unavailable'
            : 'unknown',
      reason: parsed.reason,
    };
  }

  const netWatts = opts.powerMode === 'signed_positive_charge' ? -parsed.value : parsed.value;
  const magnitudeWatts = Math.abs(netWatts);
  const direction: BatteryFlowDirection =
    netWatts < -idleThresholdW
      ? 'charging'
      : netWatts > idleThresholdW
        ? 'discharging'
        : 'idle';

  return { status: 'valid', netWatts, magnitudeWatts, direction };
}

export function normalizeGridInputs(
  hass: HomeAssistant | undefined,
  opts: {
    powerMode?: GridPowerMode;
    powerEntity?: string;
    powerUnit?: 'auto' | 'W' | 'kW' | 'MW';
    importPowerEntity?: string;
    exportPowerEntity?: string;
    directionEntity?: string;
    exportSupported: boolean;
  },
): NormalizedGridInputs {
  if (!opts.powerMode) {
    return {
      status: opts.powerEntity ? 'invalid' : 'missing',
      importWatts: null,
      exportWatts: null,
      reason: 'Missing explicit grid power_mode; ambiguous direction cannot be inferred',
    };
  }

  if (opts.powerMode === 'backend_confirmed') {
    const dirEntity = getState(hass, opts.directionEntity);
    const pow = normalizePowerW(getState(hass, opts.powerEntity), opts.powerUnit ?? 'auto', false);

    if (!dirEntity) {
      return {
        status: 'missing',
        importWatts: null,
        exportWatts: null,
        backendConfirmedDirection: 'missing',
        backendConfirmedPowerW: null,
      };
    }

    const dirRaw = String(dirEntity.state ?? '').trim().toLowerCase();
    let backendDir: GridFlowDirection;
    if (dirRaw === 'import' || dirRaw === 'export' || dirRaw === 'idle') {
      backendDir = dirRaw;
    } else if (dirRaw === 'unavailable') {
      backendDir = 'unavailable';
    } else {
      backendDir = 'unknown';
    }

    if (
      backendDir === 'unavailable' ||
      backendDir === 'unknown' ||
      pow.status !== 'valid' ||
      pow.value === null
    ) {
      return {
        status: backendDir === 'unavailable' || pow.status === 'unavailable' ? 'unavailable' : 'unknown',
        importWatts: null,
        exportWatts: null,
        backendConfirmedDirection: backendDir === 'idle' ? 'unknown' : backendDir,
        backendConfirmedPowerW: null,
        reason: pow.reason ?? `Backend grid direction "${dirRaw}" not ready`,
      };
    }

    return {
      status: 'valid',
      importWatts: backendDir === 'import' ? pow.value : 0,
      exportWatts: backendDir === 'export' ? pow.value : 0,
      backendConfirmedDirection: backendDir,
      backendConfirmedPowerW: backendDir === 'idle' ? 0 : pow.value,
    };
  }

  if (opts.powerMode === 'split_import_export') {
    const imp = normalizePowerW(getState(hass, opts.importPowerEntity), opts.powerUnit ?? 'auto', false);
    if (imp.status !== 'valid' || imp.value === null) {
      return { status: imp.status, importWatts: null, exportWatts: null, reason: imp.reason };
    }

    if (!opts.exportSupported && !opts.exportPowerEntity) {
      // Only treat unmapped export as valid 0 W when export_supported=false AND import telemetry is valid
      return { status: 'valid', importWatts: imp.value, exportWatts: 0 };
    }

    const exp = normalizePowerW(getState(hass, opts.exportPowerEntity), opts.powerUnit ?? 'auto', false);
    if (exp.status !== 'valid' || exp.value === null) {
      return { status: exp.status, importWatts: null, exportWatts: null, reason: exp.reason };
    }

    return { status: 'valid', importWatts: imp.value, exportWatts: exp.value };
  }

  // Signed grid modes
  const signed = normalizePowerW(getState(hass, opts.powerEntity), opts.powerUnit ?? 'auto', true);
  if (signed.status !== 'valid' || signed.value === null) {
    return { status: signed.status, importWatts: null, exportWatts: null, reason: signed.reason };
  }

  if (opts.powerMode === 'signed_negative_import') {
    return {
      status: 'valid',
      importWatts: signed.value < 0 ? Math.abs(signed.value) : 0,
      exportWatts: signed.value > 0 ? signed.value : 0,
    };
  }

  return {
    status: 'valid',
    importWatts: signed.value > 0 ? signed.value : 0,
    exportWatts: signed.value < 0 ? Math.abs(signed.value) : 0,
  };
}

/**
 * Selects PV DC voltage using either primary entity, primary MPPT, or max active MPPT.
 * Strictly NEVER sums independent MPPT voltages.
 */
export function selectPvVoltage(
  hass: HomeAssistant | undefined,
  opts: {
    voltageEntity?: string;
    mppt1VoltageEntity?: string;
    mppt2VoltageEntity?: string;
    voltageUnit?: 'auto' | 'V' | 'mV' | 'kV';
    strategy: PvVoltageStrategy;
  },
): NormalizedMeasurement<number> {
  if (opts.voltageEntity) {
    const direct = normalizeVoltageV(getState(hass, opts.voltageEntity), opts.voltageUnit ?? 'auto');
    if (direct.status === 'valid') {
      return direct;
    }
    if (!opts.mppt1VoltageEntity && !opts.mppt2VoltageEntity) {
      return direct;
    }
  }

  const v1 = normalizeVoltageV(getState(hass, opts.mppt1VoltageEntity), opts.voltageUnit ?? 'auto');
  const v2 = normalizeVoltageV(getState(hass, opts.mppt2VoltageEntity), opts.voltageUnit ?? 'auto');

  if (opts.strategy === 'max_active_mppt') {
    const candidates = [v1, v2].filter((x) => x.status === 'valid' && x.value !== null) as Array<
      NormalizedMeasurement<number> & { value: number }
    >;
    if (candidates.length > 0) {
      const maxVal = Math.max(...candidates.map((c) => c.value));
      return { status: 'valid', value: maxVal, unit: 'V' };
    }
    return v1.status !== 'missing' ? v1 : v2;
  }

  // primary_mppt
  if (v1.status === 'valid') {
    return v1;
  }
  return v1.status !== 'missing' ? v1 : v2;
}

/**
 * Preserves independent household power measurement.
 * Small negative CT noise (< 0) on an otherwise valid numeric reading is clamped to 0 W.
 */
export function normalizeHomePower(
  entity: HassEntity | undefined,
  unitOverride: 'auto' | 'W' | 'kW' | 'MW' = 'auto',
): NormalizedMeasurement<number> {
  const parsed = normalizePowerW(entity, unitOverride, true);
  if (parsed.status !== 'valid' || parsed.value === null) {
    return parsed;
  }
  return {
    status: 'valid',
    value: parsed.value < 0 ? 0 : parsed.value,
    unit: 'W',
  };
}

export function normalizeSupplyMode(
  hass: HomeAssistant | undefined,
  opts: {
    supplyModeType: SupplyModeSourceType;
    supplyEntity?: string;
    inverterValues: readonly string[];
    bypassValues: readonly string[];
  },
): NormalizedSupplyMode {
  if (opts.supplyModeType === 'none') {
    return 'unknown';
  }
  const ent = getState(hass, opts.supplyEntity);
  if (!ent) {
    return 'unknown';
  }
  const raw = String(ent.state ?? '').trim().toLowerCase();
  if (UNAVAILABLE_STRINGS.has(raw)) {
    return 'unknown';
  }

  if (opts.supplyModeType === 'binary_switch') {
    if (raw === 'on') return 'ats_bypass';
    if (raw === 'off') return 'inverter';
    return 'unknown';
  }

  if (raw === 'ats_bypass' || raw === 'ats' || raw === 'bypass') return 'ats_bypass';
  if (raw === 'internal_bypass') return 'internal_bypass';
  if (raw === 'grid_tie') return 'grid_tie';
  if (raw === 'off') return 'off';
  if (raw === 'inverter' || raw === 'inv') return 'inverter';

  if (opts.bypassValues.some((v) => v.trim().toLowerCase() === raw)) return 'ats_bypass';
  if (opts.inverterValues.some((v) => v.trim().toLowerCase() === raw)) return 'inverter';
  return 'unknown';
}

export function normalizeInverterStatus(
  ent: HassEntity | undefined,
  liveAlarmActive: 'on' | 'off' | 'unknown' | 'unavailable',
): NormalizedInverterStatus {
  if (liveAlarmActive === 'on') {
    return 'fault';
  }
  if (!ent) {
    return 'unknown';
  }
  const raw = String(ent.state ?? '').trim().toLowerCase();
  if (raw === 'running' || raw === 'normal' || raw === 'ok' || raw === 'online' || raw === 'inverter operation') {
    return 'running';
  }
  if (raw === 'initializing' || raw === 'initialization') return 'initializing';
  if (raw === 'standby' || raw === 'idle') return 'standby';
  if (raw === 'utility' || raw === 'utility operation') return 'utility';
  if (raw === 'bypass') return 'bypass';
  if (raw === 'fault' || raw === 'alarm' || raw === 'error') return 'fault';
  if (raw === 'offline' || raw === 'unavailable') return 'offline';
  return 'unknown';
}

/**
 * Preserves UF-03-ALARM-R4 alarm classification and historical provenance separation.
 * Historical NVRAM / empirical signature fields are surfaced read-only and never trigger live alarms.
 */
export function normalizeAlarmAndProvenance(
  hass: HomeAssistant | undefined,
  opts: {
    alarmActiveEntity?: string;
    alarmSummaryEntity?: string;
    alarmCodeEntity?: string;
    alarmDisagreementEntity?: string;
    faultCountEntity?: string;
    faultPointerEntity?: string;
    faultCountUnitParsed: NormalizedMeasurement<number>;
    faultPointerUnitParsed: NormalizedMeasurement<number>;
  },
): NormalizedAlarmState {
  const activeEnt = getState(hass, opts.alarmActiveEntity);
  const summaryEnt = getState(hass, opts.alarmSummaryEntity);
  const codeEnt = getState(hass, opts.alarmCodeEntity);
  const disagreeEnt = getState(hass, opts.alarmDisagreementEntity);

  const activeRaw = String(activeEnt?.state ?? '').trim().toLowerCase();
  let liveAlarmActive: 'on' | 'off' | 'unknown' | 'unavailable' = 'unknown';
  if (!activeEnt) {
    liveAlarmActive = 'unknown';
  } else if (activeRaw === 'on' || activeRaw === 'true') {
    liveAlarmActive = 'on';
  } else if (activeRaw === 'off' || activeRaw === 'false') {
    liveAlarmActive = 'off';
  } else if (activeRaw === 'unavailable') {
    liveAlarmActive = 'unavailable';
  }

  const attrs = activeEnt?.attributes ?? {};
  const disagreementAttrs = disagreeEnt?.attributes ?? {};
  const codeAttrs = codeEnt?.attributes ?? {};

  const sourceDisagreement =
    String(disagreeEnt?.state ?? '').trim().toLowerCase() === 'on' ||
    Boolean(attrs.source_disagreement);

  const rawReasons = disagreementAttrs.disagreement_reasons ?? attrs.disagreement_reasons;
  const disagreementReasons = Array.isArray(rawReasons)
    ? rawReasons.map((r) => String(r))
    : [];

  const alarmSummary = summaryEnt?.state
    ? String(summaryEnt.state)
    : liveAlarmActive === 'on'
      ? 'Live Fault Active'
      : liveAlarmActive === 'off'
        ? 'OK'
        : 'Unknown';

  return {
    liveAlarmActive,
    alarmClassification:
      typeof attrs.alarm_classification === 'string'
        ? attrs.alarm_classification
        : liveAlarmActive,
    hardwareAlarmActive: Boolean(attrs.hardware_alarm_active),
    simulatedTestFault: Boolean(attrs.simulated_test_fault),
    sourceDisagreement,
    disagreementReasons,
    alarmSummary,
    alarmCode: codeEnt?.state ? String(codeEnt.state) : undefined,
    rawFaultAlarm:
      attrs.raw_fault_alarm !== undefined ? String(attrs.raw_fault_alarm) : undefined,
    rawAlarmFlag:
      attrs.raw_alarm_flag !== undefined ? String(attrs.raw_alarm_flag) : undefined,
    alarmWord3Raw:
      typeof attrs.alarm_word_3_raw === 'string' || typeof attrs.alarm_word_3_raw === 'number'
        ? attrs.alarm_word_3_raw
        : undefined,
    legacyAggregateAlarm:
      typeof attrs.legacy_aggregate_alarm === 'boolean'
        ? attrs.legacy_aggregate_alarm
        : undefined,
    isReconstructedFromLiveTelemetry:
      typeof codeAttrs.is_reconstructed_from_live_telemetry === 'boolean'
        ? codeAttrs.is_reconstructed_from_live_telemetry
        : undefined,
    readsInverterFaultMemory:
      typeof codeAttrs.reads_inverter_p09_fault_memory === 'boolean'
        ? codeAttrs.reads_inverter_p09_fault_memory
        : undefined,
    containsEmpiricalSignature:
      typeof codeAttrs.contains_empirical_signature === 'boolean'
        ? codeAttrs.contains_empirical_signature
        : undefined,
    reliabilityWarning:
      typeof codeAttrs.reliability_warning === 'string'
        ? codeAttrs.reliability_warning
        : undefined,
    historicalFaultText:
      typeof attrs.historical_fault_text === 'string'
        ? attrs.historical_fault_text
        : undefined,
    historicalFaultLatest:
      typeof attrs.historical_fault_latest === 'string'
        ? attrs.historical_fault_latest
        : typeof codeAttrs.fault_history_latest_raw === 'string'
          ? codeAttrs.fault_history_latest_raw
          : undefined,
    historicalProvenance:
      typeof attrs.historical_fault_provenance === 'string'
        ? attrs.historical_fault_provenance
        : typeof codeAttrs.record_role === 'string'
          ? codeAttrs.record_role
          : undefined,
    historicalCanActivateAlarm: false,
    faultRecordCount: opts.faultCountUnitParsed,
    faultRecordPointer: opts.faultPointerUnitParsed,
  };
}
