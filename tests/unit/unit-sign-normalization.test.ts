import { describe, expect, it } from 'vitest';
import {
  normalizeAlarmAndProvenance,
  normalizeBatteryPower,
  normalizeGridInputs,
  normalizeHomePower,
  selectPvVoltage,
} from '../../src/normalize/sign-normalizer';
import {
  normalizeCurrentA,
  normalizePowerW,
  normalizeSocPercent,
  normalizeTemperature,
  normalizeVoltageV,
} from '../../src/normalize/unit-normalizer';
import type { HassEntity, HomeAssistant } from '../../src/types/hass';

const e = (
  entity_id: string,
  state: string,
  attributes: Record<string, unknown> = {},
): HassEntity => ({ entity_id, state, attributes });

describe('Unit Normalization & Invalid Telemetry Guards', () => {
  it('distinguishes valid 0 from unavailable, unknown, missing, malformed, and NaN/Infinity', () => {
    expect(normalizePowerW(e('s.p', '0', { unit_of_measurement: 'W' }))).toEqual({
      status: 'valid',
      value: 0,
      unit: 'W',
    });
    expect(normalizePowerW(e('s.p', '0.0', { unit_of_measurement: 'kW' }))).toEqual({
      status: 'valid',
      value: 0,
      unit: 'W',
    });

    expect(normalizePowerW(undefined).status).toBe('missing');
    expect(normalizePowerW(e('s.p', 'unavailable')).status).toBe('unavailable');
    expect(normalizePowerW(e('s.p', 'unknown')).status).toBe('unknown');
    expect(normalizePowerW(e('s.p', '')).status).toBe('unknown');
    expect(normalizePowerW(e('s.p', 'abc')).status).toBe('invalid');
    expect(normalizePowerW(e('s.p', 'NaN')).status).toBe('invalid');
    expect(normalizePowerW(e('s.p', 'Infinity')).status).toBe('invalid');
  });

  it('converts W, kW, MW, V, mV, kV, A, mA, and rejects wrong units', () => {
    expect(normalizePowerW(e('s.p', '1.85', { unit_of_measurement: 'kW' })).value).toBe(1850);
    expect(normalizePowerW(e('s.p', '0.002', { unit_of_measurement: 'MW' })).value).toBe(2000);
    expect(normalizePowerW(e('s.p', '1.5', { unit_of_measurement: 'VA' })).status).toBe('invalid');

    expect(normalizeVoltageV(e('s.v', '52.4', { unit_of_measurement: 'V' })).value).toBe(52.4);
    expect(normalizeVoltageV(e('s.v', '52400', { unit_of_measurement: 'mV' })).value).toBeCloseTo(52.4);
    expect(normalizeVoltageV(e('s.v', '0.4', { unit_of_measurement: 'kV' })).value).toBe(400);
    expect(normalizeVoltageV(e('s.v', '-5', { unit_of_measurement: 'V' })).status).toBe('invalid');

    expect(normalizeCurrentA(e('s.c', '1500', { unit_of_measurement: 'mA' })).value).toBe(1.5);
  });

  it('validates SOC strictly within [0, 100]', () => {
    expect(normalizeSocPercent(e('s.soc', '0', { unit_of_measurement: '%' })).value).toBe(0);
    expect(normalizeSocPercent(e('s.soc', '100', { unit_of_measurement: '%' })).value).toBe(100);
    expect(normalizeSocPercent(e('s.soc', '-0.1', { unit_of_measurement: '%' })).status).toBe('invalid');
    expect(normalizeSocPercent(e('s.soc', '100.5', { unit_of_measurement: '%' })).status).toBe('invalid');
    expect(normalizeSocPercent(e('s.soc', 'unavailable')).status).toBe('unavailable');
  });

  it('normalizes Celsius <-> Fahrenheit temperatures accurately with display labels', () => {
    const cToF = normalizeTemperature(e('s.t', '25', { unit_of_measurement: '°C' }), 'F');
    expect(cToF.status).toBe('valid');
    expect(cToF.celsius).toBe(25);
    expect(cToF.displayValue).toBeCloseTo(77);
    expect(cToF.displayUnit).toBe('°F');

    const fToC = normalizeTemperature(e('s.t', '86', { unit_of_measurement: '°F' }), 'C');
    expect(fToC.status).toBe('valid');
    expect(fToC.celsius).toBeCloseTo(30);
    expect(fToC.displayValue).toBeCloseTo(30);
    expect(fToC.displayUnit).toBe('°C');
  });
});

describe('Sign Conventions, MPPT Safety, Home Integrity & Alarm Provenance', () => {
  it('never sums independent MPPT voltages (primary or max active only)', () => {
    const hass: HomeAssistant = {
      states: {
        'sensor.pv1_v': e('sensor.pv1_v', '185', { unit_of_measurement: 'V' }),
        'sensor.pv2_v': e('sensor.pv2_v', '210', { unit_of_measurement: 'V' }),
      },
    };
    const primary = selectPvVoltage(hass, {
      mppt1VoltageEntity: 'sensor.pv1_v',
      mppt2VoltageEntity: 'sensor.pv2_v',
      strategy: 'primary_mppt',
    });
    expect(primary.value).toBe(185);

    const maxActive = selectPvVoltage(hass, {
      mppt1VoltageEntity: 'sensor.pv1_v',
      mppt2VoltageEntity: 'sensor.pv2_v',
      strategy: 'max_active_mppt',
    });
    expect(maxActive.value).toBe(210);
  });

  it('normalizes all battery sign/split conventions and never treats invalid telemetry as Idle', () => {
    const hass: HomeAssistant = {
      states: {
        'sensor.bat_dis_pos': e('sensor.bat_dis_pos', '-900', { unit_of_measurement: 'W' }),
        'sensor.bat_chg_pos': e('sensor.bat_chg_pos', '900', { unit_of_measurement: 'W' }),
        'sensor.bat_split_chg': e('sensor.bat_split_chg', '1200', { unit_of_measurement: 'W' }),
        'sensor.bat_split_dis': e('sensor.bat_split_dis', '0', { unit_of_measurement: 'W' }),
        'sensor.bat_unavail': e('sensor.bat_unavail', 'unavailable', { unit_of_measurement: 'W' }),
      },
    };

    const r1 = normalizeBatteryPower(
      hass,
      { powerMode: 'signed_positive_discharge', powerEntity: 'sensor.bat_dis_pos' },
      25,
    );
    expect(r1.direction).toBe('charging');
    expect(r1.netWatts).toBe(-900);

    const r2 = normalizeBatteryPower(
      hass,
      { powerMode: 'signed_positive_charge', powerEntity: 'sensor.bat_chg_pos' },
      25,
    );
    expect(r2.direction).toBe('charging');
    expect(r2.netWatts).toBe(-900);

    const r3 = normalizeBatteryPower(
      hass,
      {
        powerMode: 'split_charge_discharge',
        chargePowerEntity: 'sensor.bat_split_chg',
        dischargePowerEntity: 'sensor.bat_split_dis',
      },
      25,
    );
    expect(r3.direction).toBe('charging');
    expect(r3.netWatts).toBe(-1200);

    const rBad = normalizeBatteryPower(
      hass,
      { powerMode: 'signed_positive_discharge', powerEntity: 'sensor.bat_unavail' },
      25,
    );
    expect(rBad.direction).toBe('unavailable');
    expect(rBad.direction).not.toBe('idle');
  });

  it('normalizes grid conventions and rejects invalid telemetry from becoming idle', () => {
    const hass: HomeAssistant = {
      states: {
        'sensor.g_neg_imp': e('sensor.g_neg_imp', '-450', { unit_of_measurement: 'W' }),
        'sensor.g_pos_imp': e('sensor.g_pos_imp', '-300', { unit_of_measurement: 'W' }),
        'sensor.g_dir': e('sensor.g_dir', 'unavailable'),
        'sensor.g_pow': e('sensor.g_pow', '0', { unit_of_measurement: 'W' }),
      },
    };

    const g1 = normalizeGridInputs(hass, {
      powerMode: 'signed_negative_import',
      powerEntity: 'sensor.g_neg_imp',
      exportSupported: true,
    });
    expect(g1.importWatts).toBe(450);
    expect(g1.exportWatts).toBe(0);

    const g2 = normalizeGridInputs(hass, {
      powerMode: 'signed_positive_import',
      powerEntity: 'sensor.g_pos_imp',
      exportSupported: true,
    });
    expect(g2.importWatts).toBe(0);
    expect(g2.exportWatts).toBe(300);

    const gBad = normalizeGridInputs(hass, {
      powerMode: 'backend_confirmed',
      directionEntity: 'sensor.g_dir',
      powerEntity: 'sensor.g_pow',
      exportSupported: true,
    });
    expect(gBad.status).toBe('unavailable');
    expect(gBad.backendConfirmedDirection).not.toBe('idle');
  });

  it('preserves independent home load measurement and UF-03-ALARM-R4 historical isolation', () => {
    expect(normalizeHomePower(e('sensor.home', '-4', { unit_of_measurement: 'W' })).value).toBe(0);
    expect(normalizeHomePower(e('sensor.home', 'unavailable')).status).toBe('unavailable');

    const hass: HomeAssistant = {
      states: {
        'binary_sensor.alarm': e('binary_sensor.alarm', 'off', {
          alarm_classification: 'ok',
          hardware_alarm_active: false,
          simulated_test_fault: false,
          historical_fault_text: 'Fault 49 BMS Communication Error (signature)',
          historical_fault_latest: '0x0049',
          historical_fault_provenance: 'nonvolatile_p09_fault_history',
        }),
        'binary_sensor.disagree': e('binary_sensor.disagree', 'on', {
          disagreement_reasons: ['legacy_aggregate_on_without_live_fault'],
        }),
        'sensor.summary': e('sensor.summary', 'OK'),
        'sensor.code': e('sensor.code', '0x0049', { record_role: 'historical_fault_record' }),
        'sensor.cnt': e('sensor.cnt', '341'),
        'sensor.ptr': e('sensor.ptr', '17'),
      },
    };

    const alarm = normalizeAlarmAndProvenance(hass, {
      alarmActiveEntity: 'binary_sensor.alarm',
      alarmSummaryEntity: 'sensor.summary',
      alarmCodeEntity: 'sensor.code',
      alarmDisagreementEntity: 'binary_sensor.disagree',
      faultCountEntity: 'sensor.cnt',
      faultPointerEntity: 'sensor.ptr',
      faultCountUnitParsed: { status: 'valid', value: 341 },
      faultPointerUnitParsed: { status: 'valid', value: 17 },
    });

    expect(alarm.liveAlarmActive).toBe('off');
    expect(alarm.sourceDisagreement).toBe(true);
    expect(alarm.historicalCanActivateAlarm).toBe(false);
    expect(alarm.historicalFaultText).toContain('Fault 49');
    expect(alarm.faultRecordCount.value).toBe(341);
    expect(alarm.faultRecordPointer.value).toBe(17);
  });
});
