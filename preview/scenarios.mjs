/**
 * Deterministic simulated telemetry scenarios for the UF-04-R3 local browser preview harness
 * and automated Chromium/Edge screenshot + alignment verification. Zero live HA dependency.
 */

function ent(entity_id, state, attributes = {}) {
  return { entity_id, state: String(state), attributes };
}

export function buildAdapterStates({
  pvPower = '1248',
  pvVolt = '287.4',
  batPower = '-900',
  batVolt = '52.8',
  batSoc = '68',
  gridDir = 'idle',
  gridFlowPower = '0',
  gridImp = '0',
  gridExp = '0',
  homePower = '310',
  acVolt = '120.4',
  supplyMode = 'inverter',
  invStatus = 'running',
  alarmActive = 'off',
  sourceDisagreement = 'off',
} = {}) {
  return {
    states: {
      'sensor.uf_anenji_main_pv_power': ent('sensor.uf_anenji_main_pv_power', pvPower, { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_pv_voltage': ent('sensor.uf_anenji_main_pv_voltage', pvVolt, { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_pv1_power': ent('sensor.uf_anenji_main_pv1_power', pvPower === 'unavailable' ? 'unavailable' : Math.round(Number(pvPower) * 0.6), { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_pv1_voltage': ent('sensor.uf_anenji_main_pv1_voltage', pvVolt, { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_pv1_current': ent('sensor.uf_anenji_main_pv1_current', pvPower === 'unavailable' ? 'unavailable' : '3.1', { unit_of_measurement: 'A' }),
      'sensor.uf_anenji_main_pv2_power': ent('sensor.uf_anenji_main_pv2_power', pvPower === 'unavailable' ? 'unavailable' : Math.round(Number(pvPower) * 0.4), { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_pv2_voltage': ent('sensor.uf_anenji_main_pv2_voltage', pvPower === 'unavailable' ? 'unavailable' : '242.0', { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_pv2_current': ent('sensor.uf_anenji_main_pv2_current', pvPower === 'unavailable' ? 'unavailable' : '2.3', { unit_of_measurement: 'A' }),
      'sensor.uf_anenji_main_grid_import_power': ent('sensor.uf_anenji_main_grid_import_power', gridImp, { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_grid_export_power': ent('sensor.uf_anenji_main_grid_export_power', gridExp, { unit_of_measurement: 'W', export_supported: true }),
      'sensor.uf_anenji_main_grid_flow_direction': ent('sensor.uf_anenji_main_grid_flow_direction', gridDir),
      'sensor.uf_anenji_main_grid_flow_power': ent('sensor.uf_anenji_main_grid_flow_power', gridFlowPower, { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_grid_power_signed': ent('sensor.uf_anenji_main_grid_power_signed', Number(gridExp) - Number(gridImp), { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_grid_raw_candidate': ent('sensor.uf_anenji_main_grid_raw_candidate', gridDir),
      'binary_sensor.uf_anenji_main_grid_import_confirmed': ent('binary_sensor.uf_anenji_main_grid_import_confirmed', gridDir === 'import' ? 'on' : 'off'),
      'binary_sensor.uf_anenji_main_grid_export_confirmed': ent('binary_sensor.uf_anenji_main_grid_export_confirmed', gridDir === 'export' ? 'on' : 'off'),
      'binary_sensor.uf_anenji_main_grid_both_low': ent('binary_sensor.uf_anenji_main_grid_both_low', gridDir === 'idle' ? 'on' : 'off'),
      'sensor.uf_anenji_main_grid_l1_voltage': ent('sensor.uf_anenji_main_grid_l1_voltage', acVolt, { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_grid_l1_current': ent('sensor.uf_anenji_main_grid_l1_current', gridDir === 'idle' ? '0.4' : '11.8', { unit_of_measurement: 'A' }),
      'sensor.uf_anenji_main_battery_power': ent('sensor.uf_anenji_main_battery_power', batPower, { unit_of_measurement: 'W', active_source: 'inverter' }),
      'sensor.uf_anenji_main_battery_voltage': ent('sensor.uf_anenji_main_battery_voltage', batVolt, { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_battery_current': ent('sensor.uf_anenji_main_battery_current', batPower === 'unavailable' ? 'unavailable' : (-Number(batPower) / 52.8).toFixed(1), { unit_of_measurement: 'A' }),
      'sensor.uf_anenji_main_battery_operating_mode': ent('sensor.uf_anenji_main_battery_operating_mode', Number(batPower) < -25 ? 'Charging' : Number(batPower) > 25 ? 'Discharging' : 'Idle'),
      'sensor.uf_anenji_main_battery_soc': ent('sensor.uf_anenji_main_battery_soc', batSoc, { unit_of_measurement: '%' }),
      'sensor.uf_anenji_main_home_power': ent('sensor.uf_anenji_main_home_power', homePower, { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_home_phase_l1_power': ent('sensor.uf_anenji_main_home_phase_l1_power', homePower, { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_ac_voltage': ent('sensor.uf_anenji_main_ac_voltage', acVolt, { unit_of_measurement: 'V', phase_topology: 'single_phase', ac_voltage_reference: 'l_n' }),
      'sensor.uf_anenji_main_supply_mode': ent('sensor.uf_anenji_main_supply_mode', supplyMode),
      'sensor.uf_anenji_main_inverter_status': ent('sensor.uf_anenji_main_inverter_status', invStatus),
      'sensor.uf_anenji_main_pv_temp': ent('sensor.uf_anenji_main_pv_temp', '36.2', { unit_of_measurement: '°C' }),
      'sensor.uf_anenji_main_inverter_temp': ent('sensor.uf_anenji_main_inverter_temp', '41.8', { unit_of_measurement: '°C' }),
      'sensor.uf_anenji_main_transformer_temp': ent('sensor.uf_anenji_main_transformer_temp', '39.4', { unit_of_measurement: '°C' }),
      'sensor.uf_anenji_main_ambient_temp': ent('sensor.uf_anenji_main_ambient_temp', '24.1', { unit_of_measurement: '°C' }),
      'sensor.uf_anenji_main_bus_voltage_pos': ent('sensor.uf_anenji_main_bus_voltage_pos', '384.0', { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_bus_voltage_neg': ent('sensor.uf_anenji_main_bus_voltage_neg', '0.0', { unit_of_measurement: 'V' }),
      'sensor.uf_anenji_main_rated_power': ent('sensor.uf_anenji_main_rated_power', '6000', { unit_of_measurement: 'W' }),
      'sensor.uf_anenji_main_serial_number': ent('sensor.uf_anenji_main_serial_number', 'ANJ-120V-00142'),
      'sensor.uf_anenji_main_firmware_version': ent('sensor.uf_anenji_main_firmware_version', 'V2.6.3', { hwver_m1: '1.02', hwver_m2: '1.00', libver: '2.63' }),
      'binary_sensor.uf_anenji_main_alarm_active': ent('binary_sensor.uf_anenji_main_alarm_active', alarmActive, {
        alarm_classification: alarmActive === 'on' ? 'fault' : 'ok',
        raw_fault_alarm: 'OK',
        alarm_word_3_raw: 0,
        historical_fault_text: 'Fault 49 BMS Communication Error (signature)',
        historical_fault_latest: '0x0049',
        historical_fault_provenance: 'empirical_signature',
      }),
      'sensor.uf_anenji_main_alarm_summary': ent('sensor.uf_anenji_main_alarm_summary', alarmActive === 'on' ? 'Live Fault' : 'OK'),
      'sensor.uf_anenji_main_alarm_code': ent('sensor.uf_anenji_main_alarm_code', '0x0049', {
        record_role: 'empirical_signature_record',
        is_reconstructed_from_live_telemetry: true,
        reads_inverter_p09_fault_memory: false,
        reliability_warning: 'Signature record from 759F/75B1; NOT verified NVRAM fault memory.',
      }),
      'binary_sensor.uf_anenji_main_alarm_source_disagreement': ent('binary_sensor.uf_anenji_main_alarm_source_disagreement', sourceDisagreement, {
        disagreement_reasons: sourceDisagreement === 'on' ? ['legacy_aggregate_on_with_live_faults_ok'] : [],
      }),
      'sensor.uf_anenji_main_fault_record_count': ent('sensor.uf_anenji_main_fault_record_count', '341'),
      'sensor.uf_anenji_main_fault_record_pointer': ent('sensor.uf_anenji_main_fault_record_pointer', '17'),
    },
    locale: { language: 'en' },
  };
}

export const PREVIEW_SCENARIOS = {
  '01_pv_bat_charging_grid_idle_home': {
    label: '1. PV Active, Battery Charging (~900W), Grid Idle, Home Active',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '1420', batPower: '-900', batSoc: '64', gridDir: 'idle', gridFlowPower: '0', homePower: '485' }),
  },
  '02_pv_bat_discharging_grid_idle_home': {
    label: '2. PV Active, Battery Discharging (1650W), Grid Idle, Home Active',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '640', batPower: '1650', batSoc: '42', gridDir: 'idle', gridFlowPower: '0', homePower: '2180' }),
  },
  '03_grid_import': {
    label: '3. Grid Import (1450W)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '0', pvVolt: '0', batPower: '0', batSoc: '14', gridDir: 'import', gridFlowPower: '1450', gridImp: '1450', homePower: '1420' }),
  },
  '04_grid_export': {
    label: '4. Grid Export (2100W)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '3150', pvVolt: '324.2', batPower: '-450', batSoc: '94', gridDir: 'export', gridFlowPower: '2100', gridExp: '2100', homePower: '540' }),
  },
  '05_all_idle': {
    label: '5. All Channels Idle (Valid Zero / Sub-Threshold)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '0', pvVolt: '12.4', batPower: '0', batSoc: '76', gridDir: 'idle', gridFlowPower: '0', homePower: '18' }),
  },
  '06_ats_bypass_mode': {
    label: '6. ATS / Bypass Mode (Grid Channel Visible + ATS Label)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '0', pvVolt: '0', batPower: '0', batSoc: '52', gridDir: 'idle', gridFlowPower: '0', homePower: '1120', supplyMode: 'ats_bypass', invStatus: 'bypass' }),
  },
  '07_unavailable_telemetry': {
    label: '7. Unavailable Telemetry (PV & Battery Offline -> N/A + Suppressed)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: 'unavailable', pvVolt: 'unavailable', batPower: 'unavailable', batVolt: 'unavailable', batSoc: 'unavailable', gridDir: 'import', gridFlowPower: '620', gridImp: '620', homePower: '610' }),
  },
  'r4_01_alarm_disagreement': {
    label: 'R4: Source Disagreement & Historical Provenance (Live OK)',
    config: { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } },
    hass: buildAdapterStates({ pvPower: '1420', batPower: '-900', batSoc: '64', gridDir: 'idle', homePower: '485', alarmActive: 'off', sourceDisagreement: 'on' }),
  },
  'r4_02_manual_sparse': {
    label: 'R4: Manual Mode (Split Phase + Missing Optionals + Unavailable Grid Imp)',
    config: {
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.m_pv', voltage_entity: 'sensor.m_pv_v' },
      battery: { soc_entity: 'sensor.m_soc', power_mode: 'signed_positive_charge', power_entity: 'sensor.m_bat', voltage_entity: 'sensor.m_bat_v', temp_entity: 'sensor.m_bat_temp' },
      grid: { power_mode: 'split_import_export', import_power_entity: 'sensor.m_grid_imp', export_power_entity: 'sensor.m_grid_exp', confirmation_mode: 'none', topology: 'split_phase', l1_voltage_entity: 'sensor.m_l1_v', l2_voltage_entity: 'sensor.m_l2_v' },
      home: { power_entity: 'sensor.m_home' },
    },
    hass: {
      states: {
        'sensor.m_pv': ent('sensor.m_pv', '2.1', { unit_of_measurement: 'kW' }),
        'sensor.m_pv_v': ent('sensor.m_pv_v', '265.0', { unit_of_measurement: 'V' }),
        'sensor.m_soc': ent('sensor.m_soc', '82', { unit_of_measurement: '%' }),
        'sensor.m_bat': ent('sensor.m_bat', '0', { unit_of_measurement: 'W' }),
        'sensor.m_bat_v': ent('sensor.m_bat_v', '53.4', { unit_of_measurement: 'V' }),
        'sensor.m_bat_temp': ent('sensor.m_bat_temp', '77', { unit_of_measurement: '°F' }),
        'sensor.m_grid_imp': ent('sensor.m_grid_imp', 'unavailable', { unit_of_measurement: 'W' }),
        'sensor.m_grid_exp': ent('sensor.m_grid_exp', '0', { unit_of_measurement: 'W' }),
        'sensor.m_l1_v': ent('sensor.m_l1_v', '121.0', { unit_of_measurement: 'V' }),
        'sensor.m_l2_v': ent('sensor.m_l2_v', '120.5', { unit_of_measurement: 'V' }),
        'sensor.m_home': ent('sensor.m_home', '1950', { unit_of_measurement: 'W' }),
      },
      locale: { language: 'en' },
      config: { unit_system: { temperature: '°F' } },
    },
  },
};
