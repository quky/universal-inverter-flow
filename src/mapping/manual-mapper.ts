/**
 * Manual Entity Mapper (Mode B).
 * Works with arbitrary Home Assistant entity IDs from ESPHome, MQTT, Modbus,
 * SolarAssistant, or custom templates with zero manufacturer assumptions.
 */

import type { NormalizedFlowConfig } from '../config/schema';
import type { GridConfirmationOwner, ResolvedEntityMap } from './types';

function collectDefined(values: Array<string | undefined>): string[] {
  const unique = new Set<string>();
  for (const val of values) {
    if (val && val.trim().length > 0) {
      unique.add(val.trim());
    }
  }
  return Array.from(unique);
}

export function mapManualEntities(config: NormalizedFlowConfig): ResolvedEntityMap {
  const { solar, battery, grid, home, inverter } = config;

  let gridConfirmationOwner: GridConfirmationOwner = 'frontend_hysteresis';
  if (grid.confirmation_mode === 'backend_entity' || grid.power_mode === 'backend_confirmed') {
    gridConfirmationOwner = 'backend';
  } else if (grid.confirmation_mode === 'none') {
    gridConfirmationOwner = 'immediate';
  }

  const subscribedEntities = collectDefined([
    solar.power_entity,
    solar.voltage_entity,
    solar.mppt1_power_entity,
    solar.mppt1_voltage_entity,
    solar.mppt1_current_entity,
    solar.mppt2_power_entity,
    solar.mppt2_voltage_entity,
    solar.mppt2_current_entity,
    battery.soc_entity,
    battery.power_entity,
    battery.charge_power_entity,
    battery.discharge_power_entity,
    battery.voltage_entity,
    battery.current_entity,
    battery.operating_mode_entity,
    battery.temp_entity,
    grid.power_entity,
    grid.import_power_entity,
    grid.export_power_entity,
    grid.direction_entity,
    grid.voltage_entity,
    grid.l1_voltage_entity,
    grid.l1_current_entity,
    grid.l2_voltage_entity,
    grid.l2_current_entity,
    grid.l3_voltage_entity,
    grid.l3_current_entity,
    home.power_entity,
    home.voltage_entity,
    home.phase_l1_power_entity,
    home.phase_l2_power_entity,
    home.phase_l3_power_entity,
    home.apparent_power_entity,
    home.load_percent_entity,
    inverter.status_entity,
    inverter.supply_entity,
    inverter.alarm_active_entity,
    inverter.alarm_summary_entity,
    inverter.alarm_code_entity,
    inverter.alarm_disagreement_entity,
    inverter.fault_count_entity,
    inverter.fault_pointer_entity,
    inverter.pv_temp_entity,
    inverter.inverter_temp_entity,
    inverter.transformer_temp_entity,
    inverter.ambient_temp_entity,
    inverter.bus_pos_voltage_entity,
    inverter.bus_neg_voltage_entity,
    inverter.rated_power_entity,
    inverter.serial_entity,
    inverter.firmware_entity,
  ]);

  const missingRequiredEntities: string[] = [];
  if (!solar.power_entity) missingRequiredEntities.push('solar.power_entity');
  if (!battery.soc_entity) missingRequiredEntities.push('battery.soc_entity');
  if (battery.power_mode === 'split_charge_discharge') {
    if (!battery.charge_power_entity) missingRequiredEntities.push('battery.charge_power_entity');
    if (!battery.discharge_power_entity) missingRequiredEntities.push('battery.discharge_power_entity');
  } else if (!battery.power_entity) {
    missingRequiredEntities.push('battery.power_entity');
  }
  if (grid.power_mode === 'split_import_export') {
    if (!grid.import_power_entity) missingRequiredEntities.push('grid.import_power_entity');
    if (grid.export_supported !== false && !grid.export_power_entity) {
      missingRequiredEntities.push('grid.export_power_entity');
    }
  } else if (grid.power_mode === 'backend_confirmed') {
    if (!grid.direction_entity) missingRequiredEntities.push('grid.direction_entity');
    if (!grid.power_entity) missingRequiredEntities.push('grid.power_entity');
  } else if (!grid.power_entity) {
    missingRequiredEntities.push('grid.power_entity');
  }
  if (!home.power_entity) missingRequiredEntities.push('home.power_entity');

  return {
    mode: 'manual',
    gridConfirmationOwner,
    topology: grid.topology ?? 'single_phase',
    acVoltageReference: grid.ac_voltage_reference ?? 'l_n',
    exportSupported: grid.export_supported !== false,
    hystParams: grid.hysteresis,

    solar: {
      powerEntity: solar.power_entity,
      powerUnit: solar.power_unit ?? 'auto',
      voltageEntity: solar.voltage_entity,
      voltageUnit: solar.voltage_unit ?? 'auto',
      voltageStrategy: solar.voltage_strategy ?? 'primary_mppt',
      mppt1PowerEntity: solar.mppt1_power_entity,
      mppt1VoltageEntity: solar.mppt1_voltage_entity,
      mppt1CurrentEntity: solar.mppt1_current_entity,
      mppt2PowerEntity: solar.mppt2_power_entity,
      mppt2VoltageEntity: solar.mppt2_voltage_entity,
      mppt2CurrentEntity: solar.mppt2_current_entity,
    },

    battery: {
      socEntity: battery.soc_entity,
      powerMode: battery.power_mode,
      powerEntity: battery.power_entity,
      powerUnit: battery.power_unit ?? 'auto',
      chargePowerEntity: battery.charge_power_entity,
      dischargePowerEntity: battery.discharge_power_entity,
      voltageEntity: battery.voltage_entity,
      voltageUnit: battery.voltage_unit ?? 'auto',
      currentEntity: battery.current_entity,
      currentUnit: battery.current_unit ?? 'auto',
      operatingModeEntity: battery.operating_mode_entity,
      tempEntity: battery.temp_entity,
    },

    grid: {
      powerMode: grid.power_mode,
      powerEntity: grid.power_entity,
      powerUnit: grid.power_unit ?? 'auto',
      importPowerEntity: grid.import_power_entity,
      exportPowerEntity: grid.export_power_entity,
      directionEntity: grid.direction_entity,
      voltageEntity: grid.voltage_entity,
      voltageUnit: grid.voltage_unit ?? 'auto',
      l1VoltageEntity: grid.l1_voltage_entity,
      l1CurrentEntity: grid.l1_current_entity,
      l2VoltageEntity: grid.l2_voltage_entity,
      l2CurrentEntity: grid.l2_current_entity,
      l3VoltageEntity: grid.l3_voltage_entity,
      l3CurrentEntity: grid.l3_current_entity,
    },

    home: {
      powerEntity: home.power_entity,
      powerUnit: home.power_unit ?? 'auto',
      voltageEntity: home.voltage_entity,
      voltageUnit: home.voltage_unit ?? 'auto',
      phaseL1PowerEntity: home.phase_l1_power_entity,
      phaseL2PowerEntity: home.phase_l2_power_entity,
      phaseL3PowerEntity: home.phase_l3_power_entity,
      apparentPowerEntity: home.apparent_power_entity,
      loadPercentEntity: home.load_percent_entity,
    },

    inverter: {
      statusEntity: inverter.status_entity,
      supplyModeType: inverter.supply_mode_type ?? 'none',
      supplyEntity: inverter.supply_entity,
      inverterValues: inverter.inverter_values ?? ['inverter', 'inv', 'off'],
      bypassValues: inverter.bypass_values ?? ['ats_bypass', 'internal_bypass', 'ats', 'bypass', 'on'],
      alarmActiveEntity: inverter.alarm_active_entity,
      alarmSummaryEntity: inverter.alarm_summary_entity,
      alarmCodeEntity: inverter.alarm_code_entity,
      alarmDisagreementEntity: inverter.alarm_disagreement_entity,
      faultCountEntity: inverter.fault_count_entity,
      faultPointerEntity: inverter.fault_pointer_entity,
      pvTempEntity: inverter.pv_temp_entity,
      inverterTempEntity: inverter.inverter_temp_entity,
      transformerTempEntity: inverter.transformer_temp_entity,
      ambientTempEntity: inverter.ambient_temp_entity,
      busPosVoltageEntity: inverter.bus_pos_voltage_entity,
      busNegVoltageEntity: inverter.bus_neg_voltage_entity,
      ratedPowerEntity: inverter.rated_power_entity,
      serialEntity: inverter.serial_entity,
      firmwareEntity: inverter.firmware_entity,
    },

    subscribedEntities,
    presentFields: subscribedEntities,
    missingRequiredEntities,
  };
}
