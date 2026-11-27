/**
 * Normalized, renderer-agnostic Card ViewModel.
 * Keeps canonical machine enums strictly separate from localized display strings.
 */

import type { AcVoltageReference, NormalizedFlowConfig, PhaseTopology } from '../config/schema';
import { type SupportedLocale, t } from '../i18n/i18n';
import type { GridConfirmationOwner, ResolvedEntityMap } from '../mapping/types';
import type { GridSmSnapshot } from '../state/manual-grid-sm';
import type { HassEntity, HomeAssistant } from '../types/hass';
import {
  type BatteryFlowDirection,
  type GridFlowDirection,
  type NormalizedAlarmState,
  type NormalizedInverterStatus,
  type NormalizedSupplyMode,
  normalizeAlarmAndProvenance,
  normalizeBatteryPower,
  normalizeGridInputs,
  normalizeHomePower,
  normalizeInverterStatus,
  normalizeSupplyMode,
  selectPvVoltage,
} from './sign-normalizer';
import {
  type MeasurementStatus,
  type NormalizedMeasurement,
  type NormalizedTemperature,
  normalizeCurrentA,
  normalizePowerW,
  normalizeSocPercent,
  normalizeTemperature,
  normalizeVoltageV,
  parseNumericEntityState,
} from './unit-normalizer';

export interface SolarViewModel {
  readonly status: MeasurementStatus;
  readonly powerW: number | null;
  readonly active: boolean;
  readonly voltageV: number | null;
  readonly displayLabel: string;
}

export interface BatteryViewModel {
  readonly direction: BatteryFlowDirection;
  readonly netWatts: number | null;
  readonly magnitudeWatts: number | null;
  readonly active: boolean;
  readonly socPercent: number | null;
  readonly voltageV: number | null;
  readonly currentA: number | null;
  readonly temperature: NormalizedTemperature;
  readonly displayLabel: string;
}

export interface GridViewModel {
  readonly confirmationOwner: GridConfirmationOwner;
  readonly direction: GridFlowDirection;
  readonly flowPowerW: number | null;
  readonly active: boolean;
  readonly voltageV: number | null;
  readonly displayLabel: string;
}

export interface HomeViewModel {
  readonly status: MeasurementStatus;
  readonly powerW: number | null;
  readonly active: boolean;
  readonly voltageV: number | null;
  readonly displayLabel: string;
}

export interface DiagnosticSlot<T = number> {
  readonly configured: boolean;
  readonly entityId?: string;
  readonly measurement: NormalizedMeasurement<T>;
}

export interface DiagnosticTextSlot {
  readonly configured: boolean;
  readonly entityId?: string;
  readonly text: string | null;
}

export interface MpptDiagnostics {
  readonly powerW: DiagnosticSlot<number>;
  readonly voltageV: DiagnosticSlot<number>;
  readonly currentA: DiagnosticSlot<number>;
}

export interface PhaseElectricalDiagnostics {
  readonly voltageV: DiagnosticSlot<number>;
  readonly currentA: DiagnosticSlot<number>;
}

export interface CardDiagnosticsViewModel {
  readonly solar: {
    readonly mppt1: MpptDiagnostics;
    readonly mppt2: MpptDiagnostics;
  };
  readonly battery: {
    readonly operatingMode: DiagnosticTextSlot;
    readonly activeSource?: string;
  };
  readonly grid: {
    readonly topology: PhaseTopology;
    readonly acVoltageReference: AcVoltageReference;
    readonly importPowerW: DiagnosticSlot<number>;
    readonly exportPowerW: DiagnosticSlot<number>;
    readonly signedPowerW: DiagnosticSlot<number>;
    readonly rawCandidate: DiagnosticTextSlot;
    readonly bothLow: DiagnosticTextSlot;
    readonly importConfirmed: DiagnosticTextSlot;
    readonly exportConfirmed: DiagnosticTextSlot;
    readonly l1: PhaseElectricalDiagnostics;
    readonly l2: PhaseElectricalDiagnostics;
    readonly l3: PhaseElectricalDiagnostics;
  };
  readonly home: {
    readonly phaseL1PowerW: DiagnosticSlot<number>;
    readonly phaseL2PowerW: DiagnosticSlot<number>;
    readonly phaseL3PowerW: DiagnosticSlot<number>;
    readonly apparentPowerVA: DiagnosticSlot<number>;
    readonly loadPercent: DiagnosticSlot<number>;
  };
  readonly inverter: {
    readonly busPosVoltageV: DiagnosticSlot<number>;
    readonly busNegVoltageV: DiagnosticSlot<number>;
    readonly ratedPowerW: DiagnosticSlot<number>;
    readonly serialNumber: DiagnosticTextSlot;
    readonly firmwareVersion: DiagnosticTextSlot;
    readonly hardwareInfo?: {
      readonly hwverM1?: string;
      readonly hwverM2?: string;
      readonly hwverS1?: string;
      readonly libver?: string;
    };
  };
}

export interface CardViewModel {
  readonly locale: SupportedLocale;
  readonly mode: NormalizedFlowConfig['mode'];
  readonly title: string;
  readonly hasHass: boolean;
  readonly showFlowCenterline: boolean;
  readonly popupMode: NormalizedFlowConfig['appearance']['popup_mode'];
  readonly showAdvancedDiagnostics: boolean;
  readonly solar: SolarViewModel;
  readonly battery: BatteryViewModel;
  readonly grid: GridViewModel;
  readonly home: HomeViewModel;
  readonly supplyModeConfigured: boolean;
  readonly supplyMode: NormalizedSupplyMode;
  readonly supplyModeLabel: string;
  readonly inverterStatus: NormalizedInverterStatus;
  readonly inverterStatusLabel: string;
  readonly alarm: NormalizedAlarmState & { readonly displayLabel: string };
  readonly totalThroughputW: number;
  readonly temperatures: {
    readonly pv: NormalizedTemperature;
    readonly inverter: NormalizedTemperature;
    readonly transformer: NormalizedTemperature;
    readonly ambient: NormalizedTemperature;
  };
  readonly diagnostics: CardDiagnosticsViewModel;
}

function getEntity(hass: HomeAssistant | undefined, entityId?: string): HassEntity | undefined {
  return hass?.states && entityId ? hass.states[entityId] : undefined;
}

function readTextSlot(hass: HomeAssistant | undefined, entityId?: string): DiagnosticTextSlot {
  if (!entityId) {
    return { configured: false, text: null };
  }
  const ent = getEntity(hass, entityId);
  if (!ent) {
    return { configured: true, entityId, text: null };
  }
  const raw = String(ent.state ?? '').trim();
  const lower = raw.toLowerCase();
  if (!raw || lower === 'unavailable' || lower === 'unknown' || lower === 'none' || lower === 'null') {
    return { configured: true, entityId, text: null };
  }
  return { configured: true, entityId, text: raw };
}

function slotPower(
  hass: HomeAssistant | undefined,
  entityId?: string,
  unit: NormalizedFlowConfig['solar']['power_unit'] = 'auto',
  allowNegative = true,
): DiagnosticSlot<number> {
  return {
    configured: Boolean(entityId),
    entityId,
    measurement: normalizePowerW(getEntity(hass, entityId), unit ?? 'auto', allowNegative),
  };
}

function slotVoltage(
  hass: HomeAssistant | undefined,
  entityId?: string,
  unit: NormalizedFlowConfig['solar']['voltage_unit'] = 'auto',
): DiagnosticSlot<number> {
  return {
    configured: Boolean(entityId),
    entityId,
    measurement: normalizeVoltageV(getEntity(hass, entityId), unit ?? 'auto'),
  };
}

function slotCurrent(
  hass: HomeAssistant | undefined,
  entityId?: string,
  unit: NormalizedFlowConfig['battery']['current_unit'] = 'auto',
  allowNegative = true,
): DiagnosticSlot<number> {
  return {
    configured: Boolean(entityId),
    entityId,
    measurement: normalizeCurrentA(getEntity(hass, entityId), unit ?? 'auto', allowNegative),
  };
}

function slotPercentOrApparent(
  hass: HomeAssistant | undefined,
  entityId?: string,
  unitLabel?: string,
): DiagnosticSlot<number> {
  const parsed = parseNumericEntityState(getEntity(hass, entityId));
  return {
    configured: Boolean(entityId),
    entityId,
    measurement: parsed.status === 'valid' ? { ...parsed, unit: unitLabel } : parsed,
  };
}

export function formatCompactWatts(watts: number): string {
  const absW = Math.abs(watts);
  if (absW >= 1000) {
    return `${(absW / 1000).toFixed(absW >= 10000 ? 0 : 1)}kW`;
  }
  return `${Math.round(absW)}W`;
}

export function buildCardViewModel(
  config: NormalizedFlowConfig,
  map: ResolvedEntityMap,
  hass: HomeAssistant | undefined,
  locale: SupportedLocale,
  gridSmSnapshot?: GridSmSnapshot,
): CardViewModel {
  const th = config.appearance.idle_threshold_w;
  const hassUnitSys = hass?.config?.unit_system;
  const tempPref = config.appearance.temperature_unit;

  // 1. Supply mode
  const supplyMode = normalizeSupplyMode(hass, {
    supplyModeType: map.inverter.supplyModeType,
    supplyEntity: map.inverter.supplyEntity,
    inverterValues: map.inverter.inverterValues,
    bypassValues: map.inverter.bypassValues,
  });

  // 2. Solar
  const pvPow = normalizePowerW(
    getEntity(hass, map.solar.powerEntity),
    map.solar.powerUnit,
    false,
  );
  const pvV = selectPvVoltage(hass, {
    voltageEntity: map.solar.voltageEntity,
    mppt1VoltageEntity: map.solar.mppt1VoltageEntity,
    mppt2VoltageEntity: map.solar.mppt2VoltageEntity,
    voltageUnit: map.solar.voltageUnit,
    strategy: map.solar.voltageStrategy,
  });
  const pvActive = pvPow.status === 'valid' && pvPow.value !== null && pvPow.value > th;

  // 3. Battery
  const batPow = normalizeBatteryPower(
    hass,
    {
      powerMode: map.battery.powerMode,
      powerEntity: map.battery.powerEntity,
      powerUnit: map.battery.powerUnit,
      chargePowerEntity: map.battery.chargePowerEntity,
      dischargePowerEntity: map.battery.dischargePowerEntity,
    },
    th,
  );
  const batSoc = normalizeSocPercent(getEntity(hass, map.battery.socEntity));
  const batV = normalizeVoltageV(getEntity(hass, map.battery.voltageEntity), map.battery.voltageUnit);
  const batA = normalizeCurrentA(getEntity(hass, map.battery.currentEntity), map.battery.currentUnit, true);
  const batTemp = normalizeTemperature(getEntity(hass, map.battery.tempEntity), tempPref, hassUnitSys);

  let batteryDisplayLabel: string;
  if (batPow.direction === 'charging' && batPow.magnitudeWatts !== null) {
    batteryDisplayLabel = `${t('flow.battery_charging', locale)} ${formatCompactWatts(batPow.magnitudeWatts)}`;
  } else if (batPow.direction === 'discharging' && batPow.magnitudeWatts !== null) {
    batteryDisplayLabel = `${t('flow.battery_discharging', locale)} ${formatCompactWatts(batPow.magnitudeWatts)}`;
  } else if (batPow.direction === 'idle') {
    batteryDisplayLabel = t('flow.idle', locale);
  } else {
    batteryDisplayLabel = t('card.not_available', locale);
  }

  // 4. Grid (explicit ownership: backend vs frontend_hysteresis vs immediate)
  const gridInputs = normalizeGridInputs(hass, {
    powerMode: map.grid.powerMode,
    powerEntity: map.grid.powerEntity,
    powerUnit: map.grid.powerUnit,
    importPowerEntity: map.grid.importPowerEntity,
    exportPowerEntity: map.grid.exportPowerEntity,
    directionEntity: map.grid.directionEntity,
    exportSupported: map.exportSupported,
  });

  let gridDirection: GridFlowDirection;
  let gridFlowPowerW: number | null;

  if (map.gridConfirmationOwner === 'backend') {
    gridDirection = gridInputs.backendConfirmedDirection ?? 'unknown';
    gridFlowPowerW = gridInputs.backendConfirmedPowerW ?? null;
  } else if (map.gridConfirmationOwner === 'frontend_hysteresis' && gridSmSnapshot) {
    gridDirection = gridSmSnapshot.direction;
    gridFlowPowerW = gridSmSnapshot.flowPowerW;
  } else {
    // Immediate threshold mode (confirmation_mode: 'none')
    if (gridInputs.status !== 'valid' || gridInputs.importWatts === null || gridInputs.exportWatts === null) {
      gridDirection =
        gridInputs.status === 'missing'
          ? 'missing'
          : gridInputs.status === 'unavailable'
            ? 'unavailable'
            : 'unknown';
      gridFlowPowerW = null;
    } else if (gridInputs.importWatts > th && gridInputs.importWatts >= gridInputs.exportWatts) {
      gridDirection = 'import';
      gridFlowPowerW = gridInputs.importWatts;
    } else if (gridInputs.exportWatts > th && gridInputs.exportWatts > gridInputs.importWatts) {
      gridDirection = 'export';
      gridFlowPowerW = gridInputs.exportWatts;
    } else {
      gridDirection = 'idle';
      gridFlowPowerW = 0;
    }
  }

  const gridActive =
    (gridDirection === 'import' || gridDirection === 'export') &&
    gridFlowPowerW !== null &&
    gridFlowPowerW > th;

  let gridDisplayLabel: string;
  if (gridDirection === 'import' && gridFlowPowerW !== null) {
    gridDisplayLabel = `${t('flow.grid_import', locale)} ${formatCompactWatts(gridFlowPowerW)}`;
  } else if (gridDirection === 'export' && gridFlowPowerW !== null) {
    gridDisplayLabel = `${t('flow.grid_export', locale)} ${formatCompactWatts(gridFlowPowerW)}`;
  } else if (gridDirection === 'idle') {
    gridDisplayLabel = t('flow.idle', locale);
  } else {
    gridDisplayLabel = t('card.not_available', locale);
  }

  // 5. Home (strictly independent measurement)
  const homePow = normalizeHomePower(
    getEntity(hass, map.home.powerEntity),
    map.home.powerUnit,
  );
  const homeActive = homePow.status === 'valid' && homePow.value !== null && homePow.value > th;

  // Voltages (ac_voltage fallback only when shared adapter contract fallback applies)
  const sharedAcV = normalizeVoltageV(
    getEntity(hass, map.inverter.acVoltageFallbackEntity),
    'auto',
  );
  const gridVExplicit = normalizeVoltageV(
    getEntity(hass, map.grid.voltageEntity),
    map.grid.voltageUnit,
  );
  const homeVExplicit = normalizeVoltageV(
    getEntity(hass, map.home.voltageEntity),
    map.home.voltageUnit,
  );

  const gridVoltageV =
    map.grid.voltageEntity
      ? gridVExplicit.value
      : sharedAcV.value;
  const homeVoltageV =
    map.home.voltageEntity
      ? homeVExplicit.value
      : sharedAcV.value;

  // 6. Alarm & Status
  const alarmBase = normalizeAlarmAndProvenance(hass, {
    alarmActiveEntity: map.inverter.alarmActiveEntity,
    alarmSummaryEntity: map.inverter.alarmSummaryEntity,
    alarmCodeEntity: map.inverter.alarmCodeEntity,
    alarmDisagreementEntity: map.inverter.alarmDisagreementEntity,
    faultCountEntity: map.inverter.faultCountEntity,
    faultPointerEntity: map.inverter.faultPointerEntity,
    faultCountUnitParsed: parseNumericEntityState(getEntity(hass, map.inverter.faultCountEntity)),
    faultPointerUnitParsed: parseNumericEntityState(getEntity(hass, map.inverter.faultPointerEntity)),
  });

  const inverterStatus = normalizeInverterStatus(
    getEntity(hass, map.inverter.statusEntity),
    alarmBase.liveAlarmActive,
  );

  const alarmDisplayLabel =
    alarmBase.liveAlarmActive === 'on'
      ? t('alarm.active', locale)
      : alarmBase.liveAlarmActive === 'off'
        ? t('alarm.ok', locale)
        : t('alarm.unknown', locale);

  const totalThroughputW =
    (pvPow.value ?? 0) +
    (gridFlowPowerW ?? 0) +
    (batPow.magnitudeWatts ?? 0) +
    (homePow.value ?? 0);

  return {
    locale,
    mode: config.mode,
    title: config.title ?? t('card.title_default', locale),
    hasHass: Boolean(hass?.states),
    showFlowCenterline: config.appearance.show_flow_centerline,
    popupMode: config.appearance.popup_mode,
    showAdvancedDiagnostics: config.advanced.show_advanced_diagnostics,
    solar: {
      status: pvPow.status,
      powerW: pvPow.value,
      active: pvActive,
      voltageV: pvV.value,
      displayLabel:
        pvPow.status === 'valid' && pvPow.value !== null
          ? `${Math.round(pvPow.value)} W`
          : t('card.not_available', locale),
    },
    battery: {
      direction: batPow.direction,
      netWatts: batPow.netWatts,
      magnitudeWatts: batPow.magnitudeWatts,
      active: batPow.direction === 'charging' || batPow.direction === 'discharging',
      socPercent: batSoc.value,
      voltageV: batV.value,
      currentA: batA.value,
      temperature: batTemp,
      displayLabel: batteryDisplayLabel,
    },
    grid: {
      confirmationOwner: map.gridConfirmationOwner,
      direction: gridDirection,
      flowPowerW: gridFlowPowerW,
      active: gridActive,
      voltageV: gridVoltageV,
      displayLabel: gridDisplayLabel,
    },
    home: {
      status: homePow.status,
      powerW: homePow.value,
      active: homeActive,
      voltageV: homeVoltageV,
      displayLabel:
        homePow.status === 'valid' && homePow.value !== null
          ? formatCompactWatts(homePow.value)
          : t('card.not_available', locale),
    },
    supplyModeConfigured: map.inverter.supplyModeType !== 'none',
    supplyMode,
    supplyModeLabel: t(`supply_mode.${supplyMode}`, locale),
    inverterStatus,
    inverterStatusLabel: t(`inverter_status.${inverterStatus}`, locale),
    alarm: {
      ...alarmBase,
      displayLabel: alarmDisplayLabel,
    },
    totalThroughputW,
    temperatures: {
      pv: normalizeTemperature(getEntity(hass, map.inverter.pvTempEntity), tempPref, hassUnitSys),
      inverter: normalizeTemperature(getEntity(hass, map.inverter.inverterTempEntity), tempPref, hassUnitSys),
      transformer: normalizeTemperature(getEntity(hass, map.inverter.transformerTempEntity), tempPref, hassUnitSys),
      ambient: normalizeTemperature(getEntity(hass, map.inverter.ambientTempEntity), tempPref, hassUnitSys),
    },
    diagnostics: (() => {
      const batEntity = getEntity(hass, map.battery.powerEntity);
      const fwEntity = getEntity(hass, map.inverter.firmwareEntity);
      const fwAttrs = fwEntity?.attributes ?? {};
      const activeSourceAttr = batEntity?.attributes?.active_source;

      return {
        solar: {
          mppt1: {
            powerW: slotPower(hass, map.solar.mppt1PowerEntity, map.solar.powerUnit, false),
            voltageV: slotVoltage(hass, map.solar.mppt1VoltageEntity, map.solar.voltageUnit),
            currentA: slotCurrent(hass, map.solar.mppt1CurrentEntity, 'auto', false),
          },
          mppt2: {
            powerW: slotPower(hass, map.solar.mppt2PowerEntity, map.solar.powerUnit, false),
            voltageV: slotVoltage(hass, map.solar.mppt2VoltageEntity, map.solar.voltageUnit),
            currentA: slotCurrent(hass, map.solar.mppt2CurrentEntity, 'auto', false),
          },
        },
        battery: {
          operatingMode: readTextSlot(hass, map.battery.operatingModeEntity),
          activeSource:
            typeof activeSourceAttr === 'string' && activeSourceAttr.trim()
              ? activeSourceAttr.trim()
              : undefined,
        },
        grid: {
          topology: map.topology,
          acVoltageReference: map.acVoltageReference,
          importPowerW: {
            configured: Boolean(map.grid.importPowerEntity || gridInputs.importWatts !== null),
            entityId: map.grid.importPowerEntity,
            measurement:
              map.grid.importPowerEntity
                ? normalizePowerW(getEntity(hass, map.grid.importPowerEntity), map.grid.powerUnit, false)
                : gridInputs.status === 'valid' && gridInputs.importWatts !== null
                  ? { status: 'valid', value: gridInputs.importWatts, unit: 'W' }
                  : { status: gridInputs.status, value: null, unit: 'W' },
          },
          exportPowerW: {
            configured: Boolean(map.grid.exportPowerEntity || gridInputs.exportWatts !== null),
            entityId: map.grid.exportPowerEntity,
            measurement:
              map.grid.exportPowerEntity
                ? normalizePowerW(getEntity(hass, map.grid.exportPowerEntity), map.grid.powerUnit, false)
                : gridInputs.status === 'valid' && gridInputs.exportWatts !== null
                  ? { status: 'valid', value: gridInputs.exportWatts, unit: 'W' }
                  : { status: gridInputs.status, value: null, unit: 'W' },
          },
          signedPowerW: (() => {
            const targetId =
              map.grid.signedPowerEntity ??
              (map.grid.powerMode === 'signed_negative_import' ||
                map.grid.powerMode === 'signed_positive_import'
                ? map.grid.powerEntity
                : undefined);
            if (targetId) {
              return slotPower(hass, targetId, map.grid.powerUnit, true);
            }
            if (gridInputs.status === 'valid' && gridInputs.exportWatts !== null && gridInputs.importWatts !== null) {
              return {
                configured: true,
                measurement: {
                  status: 'valid',
                  value: gridInputs.exportWatts - gridInputs.importWatts,
                  unit: 'W',
                },
              };
            }
            return { configured: false, measurement: { status: 'missing', value: null, unit: 'W' } };
          })(),
          rawCandidate: readTextSlot(hass, map.grid.rawCandidateEntity),
          bothLow: readTextSlot(hass, map.grid.bothLowEntity),
          importConfirmed: readTextSlot(hass, map.grid.importConfirmedEntity),
          exportConfirmed: readTextSlot(hass, map.grid.exportConfirmedEntity),
          l1: {
            voltageV: slotVoltage(hass, map.grid.l1VoltageEntity, map.grid.voltageUnit),
            currentA: slotCurrent(hass, map.grid.l1CurrentEntity, 'auto', true),
          },
          l2: {
            voltageV: slotVoltage(hass, map.grid.l2VoltageEntity, map.grid.voltageUnit),
            currentA: slotCurrent(hass, map.grid.l2CurrentEntity, 'auto', true),
          },
          l3: {
            voltageV: slotVoltage(hass, map.grid.l3VoltageEntity, map.grid.voltageUnit),
            currentA: slotCurrent(hass, map.grid.l3CurrentEntity, 'auto', true),
          },
        },
        home: {
          phaseL1PowerW: slotPower(hass, map.home.phaseL1PowerEntity, map.home.powerUnit, true),
          phaseL2PowerW: slotPower(hass, map.home.phaseL2PowerEntity, map.home.powerUnit, true),
          phaseL3PowerW: slotPower(hass, map.home.phaseL3PowerEntity, map.home.powerUnit, true),
          apparentPowerVA: slotPercentOrApparent(hass, map.home.apparentPowerEntity, 'VA'),
          loadPercent: slotPercentOrApparent(hass, map.home.loadPercentEntity, '%'),
        },
        inverter: {
          busPosVoltageV: slotVoltage(hass, map.inverter.busPosVoltageEntity, 'auto'),
          busNegVoltageV: slotVoltage(hass, map.inverter.busNegVoltageEntity, 'auto'),
          ratedPowerW: slotPower(hass, map.inverter.ratedPowerEntity, 'auto', false),
          serialNumber: readTextSlot(hass, map.inverter.serialEntity),
          firmwareVersion: readTextSlot(hass, map.inverter.firmwareEntity),
          hardwareInfo:
            fwAttrs.hwver_m1 || fwAttrs.hwver_m2 || fwAttrs.hwver_s1 || fwAttrs.libver
              ? {
                hwverM1: typeof fwAttrs.hwver_m1 === 'string' ? fwAttrs.hwver_m1 : undefined,
                hwverM2: typeof fwAttrs.hwver_m2 === 'string' ? fwAttrs.hwver_m2 : undefined,
                hwverS1: typeof fwAttrs.hwver_s1 === 'string' ? fwAttrs.hwver_s1 : undefined,
                libver: typeof fwAttrs.libver === 'string' ? fwAttrs.libver : undefined,
              }
              : undefined,
        },
      };
    })(),
  };
}
