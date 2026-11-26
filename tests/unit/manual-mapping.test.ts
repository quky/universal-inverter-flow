import { describe, expect, it } from 'vitest';
import { validateAndNormalizeConfig } from '../../src/config/validator';
import { mapManualEntities } from '../../src/mapping/manual-mapper';

describe('Manual Entity Mapping', () => {
  it('supports arbitrary ESPHome/MQTT/SolarAssistant entities with zero UF naming assumptions', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: {
        power_entity: 'sensor.esphome_roof_solar_kw',
        voltage_strategy: 'max_active_mppt',
        mppt1_voltage_entity: 'sensor.mqtt_pv1_v',
        mppt2_voltage_entity: 'sensor.mqtt_pv2_v',
      },
      battery: {
        soc_entity: 'sensor.sa_bms_soc',
        power_mode: 'split_charge_discharge',
        charge_power_entity: 'sensor.sa_bat_chg_w',
        discharge_power_entity: 'sensor.sa_bat_dis_w',
      },
      grid: {
        power_mode: 'split_import_export',
        import_power_entity: 'sensor.shelly_grid_import_w',
        export_power_entity: 'sensor.shelly_grid_export_w',
        confirmation_mode: 'none',
        topology: 'split_phase',
      },
      home: {
        power_entity: 'sensor.em_house_load_w',
      },
      inverter: {
        supply_mode_type: 'binary_switch',
        supply_entity: 'switch.external_ats',
        alarm_active_entity: 'binary_sensor.inverter_fault',
      },
    });

    expect(res.valid).toBe(true);
    expect(res.partial).toBe(false);

    const map = mapManualEntities(res.normalized);
    expect(map.mode).toBe('manual');
    expect(map.gridConfirmationOwner).toBe('immediate');
    expect(map.topology).toBe('split_phase');
    expect(map.solar.powerEntity).toBe('sensor.esphome_roof_solar_kw');
    expect(map.battery.chargePowerEntity).toBe('sensor.sa_bat_chg_w');
    expect(map.battery.dischargePowerEntity).toBe('sensor.sa_bat_dis_w');
    expect(map.grid.importPowerEntity).toBe('sensor.shelly_grid_import_w');
    expect(map.inverter.supplyModeType).toBe('binary_switch');
    expect(map.missingRequiredEntities).toEqual([]);
  });

  it('tracks missing required fields cleanly for partially configured manual drafts', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.pv_only' },
    });

    expect(res.valid).toBe(true);
    expect(res.partial).toBe(true);
    const map = mapManualEntities(res.normalized);
    expect(map.missingRequiredEntities).toContain('battery.soc_entity');
    expect(map.missingRequiredEntities).toContain('battery.power_entity');
    expect(map.missingRequiredEntities).toContain('grid.power_entity');
    expect(map.missingRequiredEntities).toContain('home.power_entity');
  });
});
