import { describe, expect, it } from 'vitest';
import { validateAndNormalizeConfig } from '../../src/config/validator';
import { discoverAdapterInstances } from '../../src/mapping/adapter-discovery';
import { mapAdapterEntities } from '../../src/mapping/adapter-mapper';
import type { HassEntity, HomeAssistant } from '../../src/types/hass';

function makeEntity(
  entity_id: string,
  state = '0',
  attributes: Record<string, unknown> = {},
): HassEntity {
  return { entity_id, state, attributes };
}

/** Exact deployed Anenji entity suffixes from packages/uf_adapter_anenji_main.yaml (excluding absent grid_voltage/grid_l3_voltage/home_voltage) */
const ANENJI_DEPLOYED_SENSORS = [
  'pv_power', 'pv_voltage', 'grid_import_power', 'grid_export_power',
  'battery_power', 'battery_voltage', 'battery_soc', 'home_power',
  'ac_voltage', 'supply_mode', 'inverter_status', 'grid_raw_candidate',
  'grid_flow_direction_latch', 'grid_flow_direction', 'grid_flow_power',
  'pv1_power', 'pv1_voltage', 'pv1_current', 'pv2_power', 'pv2_voltage', 'pv2_current',
  'battery_current', 'battery_operating_mode', 'grid_power_signed',
  'grid_l1_voltage', 'grid_l2_voltage', 'grid_l1_current', 'grid_l2_current',
  'home_phase_l1_power', 'home_phase_l2_power', 'pv_temp', 'inverter_temp',
  'transformer_temp', 'ambient_temp', 'bus_voltage_pos', 'bus_voltage_neg',
  'rated_power', 'serial_number', 'firmware_version', 'alarm_summary',
  'alarm_code', 'fault_record_count', 'fault_record_pointer',
];

const ANENJI_DEPLOYED_BINARY_SENSORS = [
  'alarm_active', 'alarm_source_disagreement', 'grid_both_low',
  'grid_import_confirmed', 'grid_export_confirmed',
];

function buildDeployedAnenjiHass(): HomeAssistant {
  const states: Record<string, HassEntity> = {};
  for (const s of ANENJI_DEPLOYED_SENSORS) {
    const eid = `sensor.uf_anenji_main_${s}`;
    const attrs =
      s === 'ac_voltage'
        ? { phase_topology: 'single_phase', ac_voltage_reference: 'l_n', unit_of_measurement: 'V' }
        : s === 'grid_export_power'
          ? { export_supported: true, unit_of_measurement: 'W' }
          : {};
    states[eid] = makeEntity(eid, '0', attrs);
  }
  for (const b of ANENJI_DEPLOYED_BINARY_SENSORS) {
    const eid = `binary_sensor.uf_anenji_main_${b}`;
    states[eid] = makeEntity(eid, 'off');
  }
  return { states };
}

describe('Adapter Discovery & Mapping', () => {
  it('discovers uf_anenji_main cleanly and detects complete core + grid_sm contract', () => {
    const hass = buildDeployedAnenjiHass();
    // Add partial second instance
    hass.states['sensor.uf_srne_main_pv_power'] = makeEntity('sensor.uf_srne_main_pv_power', '500');

    const instances = discoverAdapterInstances(hass);
    expect(instances).toHaveLength(2);

    const anenji = instances.find((i) => i.instancePrefix === 'uf_anenji_main')!;
    expect(anenji.isCompleteCore).toBe(true);
    expect(anenji.isCompleteGridSm).toBe(true);
    expect(anenji.missingRequiredEntities).toEqual([]);
    expect(anenji.optionalPresentKeys).not.toContain('grid_voltage');
    expect(anenji.optionalPresentKeys).not.toContain('home_voltage');

    const srne = instances.find((i) => i.instancePrefix === 'uf_srne_main')!;
    expect(srne.isCompleteCore).toBe(false);
    expect(srne.requiredPresent).toBe(1);
  });

  it('validates actual optional suffixes rather than blindly assuming missing entities exist', () => {
    const hass = buildDeployedAnenjiHass();
    const cfg = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    }).normalized;

    const map = mapAdapterEntities(cfg, hass);
    expect(map.gridConfirmationOwner).toBe('backend');
    expect(map.solar.powerEntity).toBe('sensor.uf_anenji_main_pv_power');
    expect(map.grid.directionEntity).toBe('sensor.uf_anenji_main_grid_flow_direction');
    expect(map.grid.powerEntity).toBe('sensor.uf_anenji_main_grid_flow_power');
    expect(map.inverter.alarmDisagreementEntity).toBe(
      'binary_sensor.uf_anenji_main_alarm_source_disagreement',
    );
    // Optional suffixes NOT present on Anenji remain undefined while ac_voltage fallback binds
    expect(map.grid.voltageEntity).toBeUndefined();
    expect(map.grid.l3VoltageEntity).toBeUndefined();
    expect(map.home.voltageEntity).toBeUndefined();
    expect(map.inverter.acVoltageFallbackEntity).toBe('sensor.uf_anenji_main_ac_voltage');
    expect(map.missingRequiredEntities).toHaveLength(0);
  });

  it('applies valid explicit adapter overrides cleanly', () => {
    const hass = buildDeployedAnenjiHass();
    hass.states['sensor.custom_home_meter'] = makeEntity('sensor.custom_home_meter', '1200');
    const cfg = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      overrides: { home_power: 'sensor.custom_home_meter' },
    }).normalized;

    const map = mapAdapterEntities(cfg, hass);
    expect(map.home.powerEntity).toBe('sensor.custom_home_meter');
    expect(map.subscribedEntities).toContain('sensor.custom_home_meter');
  });
});
