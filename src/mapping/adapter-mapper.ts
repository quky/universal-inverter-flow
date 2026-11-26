/**
 * Universal Adapter Entity Mapper (Mode A).
 * Validates actual contract fields against hass.states rather than assuming
 * every optional suffix exists, and preserves overrides while avoiding duplicate delays.
 */

import type {
  AcVoltageReference,
  NormalizedFlowConfig,
  PhaseTopology,
} from '../config/schema';
import type { HomeAssistant } from '../types/hass';
import {
  REQUIRED_BACKEND_GRID_KEYS,
  REQUIRED_CORE_KEYS,
  UF_CONTRACT_FIELDS,
  buildAdapterEntityId,
} from './contract';
import type { ResolvedEntityMap } from './types';

function collectNonEmpty(values: Array<string | undefined>): string[] {
  const unique = new Set<string>();
  for (const v of values) {
    if (v && v.trim().length > 0) {
      unique.add(v.trim());
    }
  }
  return Array.from(unique);
}

export function mapAdapterEntities(
  config: NormalizedFlowConfig,
  hass: HomeAssistant | undefined,
): ResolvedEntityMap {
  const prefix = config.adapter_instance;
  const overrides = config.overrides;
  const states = hass?.states;

  const presentFields: string[] = [];
  const missingRequiredEntities: string[] = [];

  const resolveField = (
    fieldKey: string,
    required: boolean,
  ): string | undefined => {
    const override = overrides[fieldKey];
    if (override) {
      presentFields.push(fieldKey);
      return override;
    }
    if (!prefix) {
      return undefined;
    }
    const candidateId = buildAdapterEntityId(prefix, fieldKey);
    if (!states) {
      // Without HA states yet (e.g., initial setConfig), bind required contract keys cleanly
      return required ? candidateId : undefined;
    }
    if (states[candidateId] !== undefined) {
      presentFields.push(fieldKey);
      return candidateId;
    }
    if (required) {
      missingRequiredEntities.push(candidateId);
      // Keep canonical entity ID bound so availability & error reporting remain accurate
      return candidateId;
    }
    return undefined;
  };

  // Validate required & backend grid SM fields first
  const requiredSet = new Set<string>([
    ...REQUIRED_CORE_KEYS,
    ...REQUIRED_BACKEND_GRID_KEYS,
  ]);
  const resolved: Record<string, string | undefined> = {};
  for (const spec of UF_CONTRACT_FIELDS) {
    resolved[spec.key] = resolveField(spec.key, requiredSet.has(spec.key));
  }

  // Resolve topology & AC reference: explicit config override wins, then live ac_voltage attribute, else default
  const acVoltageEntity = resolved.ac_voltage && states ? states[resolved.ac_voltage] : undefined;
  const rawTopology = acVoltageEntity?.attributes?.phase_topology;
  const liveTopology: PhaseTopology | undefined =
    rawTopology === 'split_phase' || rawTopology === 'three_phase' || rawTopology === 'single_phase'
      ? rawTopology
      : undefined;
  const topology: PhaseTopology =
    config.grid.topology ?? liveTopology ?? 'single_phase';

  const rawRef = acVoltageEntity?.attributes?.ac_voltage_reference;
  const liveRef: AcVoltageReference | undefined =
    rawRef === 'l_l' || rawRef === 'l_n'
      ? rawRef
      : undefined;
  const acVoltageReference: AcVoltageReference =
    config.grid.ac_voltage_reference ?? liveRef ?? 'l_n';

  const exportEntity =
    resolved.grid_export_power && states ? states[resolved.grid_export_power] : undefined;
  const exportSupported =
    typeof exportEntity?.attributes?.export_supported === 'boolean'
      ? exportEntity.attributes.export_supported
      : (config.grid.export_supported ?? true);

  const subscribedEntities = collectNonEmpty(Object.values(resolved));

  return {
    mode: 'adapter',
    adapterInstance: prefix,
    gridConfirmationOwner: 'backend',
    topology,
    acVoltageReference,
    exportSupported,
    hystParams: config.grid.hysteresis,

    solar: {
      powerEntity: resolved.pv_power,
      powerUnit: 'auto',
      voltageEntity: resolved.pv_voltage,
      voltageUnit: 'auto',
      voltageStrategy: config.solar.voltage_strategy ?? 'primary_mppt',
      mppt1PowerEntity: resolved.pv1_power,
      mppt1VoltageEntity: resolved.pv1_voltage,
      mppt1CurrentEntity: resolved.pv1_current,
      mppt2PowerEntity: resolved.pv2_power,
      mppt2VoltageEntity: resolved.pv2_voltage,
      mppt2CurrentEntity: resolved.pv2_current,
    },

    battery: {
      socEntity: resolved.battery_soc,
      // Canonical UF adapter sign convention: +discharge / -charge
      powerMode: 'signed_positive_discharge',
      powerEntity: resolved.battery_power,
      powerUnit: 'auto',
      voltageEntity: resolved.battery_voltage,
      voltageUnit: 'auto',
      currentEntity: resolved.battery_current,
      currentUnit: 'auto',
      operatingModeEntity: resolved.battery_operating_mode,
    },

    grid: {
      powerMode: 'backend_confirmed',
      powerEntity: resolved.grid_flow_power,
      powerUnit: 'auto',
      importPowerEntity: resolved.grid_import_power,
      exportPowerEntity: resolved.grid_export_power,
      directionEntity: resolved.grid_flow_direction,
      signedPowerEntity: resolved.grid_power_signed,
      rawCandidateEntity: resolved.grid_raw_candidate,
      bothLowEntity: resolved.grid_both_low,
      importConfirmedEntity: resolved.grid_import_confirmed,
      exportConfirmedEntity: resolved.grid_export_confirmed,
      voltageEntity: resolved.grid_voltage,
      voltageUnit: 'auto',
      l1VoltageEntity: resolved.grid_l1_voltage,
      l1CurrentEntity: resolved.grid_l1_current,
      l2VoltageEntity: resolved.grid_l2_voltage,
      l2CurrentEntity: resolved.grid_l2_current,
      l3VoltageEntity: resolved.grid_l3_voltage,
      l3CurrentEntity: resolved.grid_l3_current,
    },

    home: {
      powerEntity: resolved.home_power,
      powerUnit: 'auto',
      voltageEntity: resolved.home_voltage,
      voltageUnit: 'auto',
      phaseL1PowerEntity: resolved.home_phase_l1_power,
      phaseL2PowerEntity: resolved.home_phase_l2_power,
      phaseL3PowerEntity: resolved.home_phase_l3_power,
    },

    inverter: {
      statusEntity: resolved.inverter_status,
      supplyModeType: 'enum_sensor',
      supplyEntity: resolved.supply_mode,
      inverterValues: ['inverter', 'inv'],
      bypassValues: ['ats_bypass', 'internal_bypass', 'ats', 'bypass', 'grid_tie'],
      acVoltageFallbackEntity: resolved.ac_voltage,
      alarmActiveEntity: resolved.alarm_active,
      alarmSummaryEntity: resolved.alarm_summary,
      alarmCodeEntity: resolved.alarm_code,
      alarmDisagreementEntity: resolved.alarm_source_disagreement,
      faultCountEntity: resolved.fault_record_count,
      faultPointerEntity: resolved.fault_record_pointer,
      pvTempEntity: resolved.pv_temp,
      inverterTempEntity: resolved.inverter_temp,
      transformerTempEntity: resolved.transformer_temp,
      ambientTempEntity: resolved.ambient_temp,
      busPosVoltageEntity: resolved.bus_voltage_pos,
      busNegVoltageEntity: resolved.bus_voltage_neg,
      ratedPowerEntity: resolved.rated_power,
      serialEntity: resolved.serial_number,
      firmwareEntity: resolved.firmware_version,
    },

    subscribedEntities,
    presentFields,
    missingRequiredEntities,
  };
}
