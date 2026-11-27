import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  UniversalInverterFlowCard,
  UniversalInverterFlowEditor,
  registerCustomCard,
} from '../../src/index';
import { t } from '../../src/i18n/i18n';
import enLocale from '../../src/i18n/locales/en.json';
import esLocale from '../../src/i18n/locales/es.json';
import type { UniversalInverterFlowUserConfig } from '../../src/index';
import type { HassEntity, HomeAssistant } from '../../src/types/hass';

function mk(
  entity_id: string,
  state: string,
  attributes: Record<string, unknown> = {},
): HassEntity {
  return { entity_id, state, attributes };
}

function buildRichAdapterHass(overrides: Record<string, string> = {}): HomeAssistant {
  const states: HomeAssistant['states'] = {
    'sensor.uf_anenji_main_pv_power': mk('sensor.uf_anenji_main_pv_power', '1420', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_pv_voltage': mk('sensor.uf_anenji_main_pv_voltage', '287.4', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_grid_import_power': mk('sensor.uf_anenji_main_grid_import_power', '0', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_grid_export_power': mk('sensor.uf_anenji_main_grid_export_power', '0', { unit_of_measurement: 'W', export_supported: true }),
    'sensor.uf_anenji_main_grid_flow_direction': mk('sensor.uf_anenji_main_grid_flow_direction', 'idle'),
    'sensor.uf_anenji_main_grid_flow_power': mk('sensor.uf_anenji_main_grid_flow_power', '0', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_grid_power_signed': mk('sensor.uf_anenji_main_grid_power_signed', '0', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_grid_raw_candidate': mk('sensor.uf_anenji_main_grid_raw_candidate', 'idle'),
    'binary_sensor.uf_anenji_main_grid_import_confirmed': mk('binary_sensor.uf_anenji_main_grid_import_confirmed', 'off'),
    'binary_sensor.uf_anenji_main_grid_export_confirmed': mk('binary_sensor.uf_anenji_main_grid_export_confirmed', 'off'),
    'binary_sensor.uf_anenji_main_grid_both_low': mk('binary_sensor.uf_anenji_main_grid_both_low', 'on'),
    'sensor.uf_anenji_main_grid_l1_voltage': mk('sensor.uf_anenji_main_grid_l1_voltage', '120.4', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_grid_l1_current': mk('sensor.uf_anenji_main_grid_l1_current', '0.5', { unit_of_measurement: 'A' }),
    'sensor.uf_anenji_main_battery_power': mk('sensor.uf_anenji_main_battery_power', '-900', { unit_of_measurement: 'W', active_source: 'inverter' }),
    'sensor.uf_anenji_main_battery_voltage': mk('sensor.uf_anenji_main_battery_voltage', '52.8', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_battery_current': mk('sensor.uf_anenji_main_battery_current', '17.0', { unit_of_measurement: 'A' }),
    'sensor.uf_anenji_main_battery_soc': mk('sensor.uf_anenji_main_battery_soc', '64', { unit_of_measurement: '%' }),
    'sensor.uf_anenji_main_battery_operating_mode': mk('sensor.uf_anenji_main_battery_operating_mode', 'Charging'),
    'sensor.uf_anenji_main_battery_temp': mk('sensor.uf_anenji_main_battery_temp', '26.5', { unit_of_measurement: '°C' }),
    'sensor.uf_anenji_main_home_power': mk('sensor.uf_anenji_main_home_power', '485', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_ac_voltage': mk('sensor.uf_anenji_main_ac_voltage', '120.4', { unit_of_measurement: 'V', phase_topology: 'single_phase', ac_voltage_reference: 'l_n' }),
    'sensor.uf_anenji_main_supply_mode': mk('sensor.uf_anenji_main_supply_mode', 'inverter'),
    'sensor.uf_anenji_main_inverter_status': mk('sensor.uf_anenji_main_inverter_status', 'running'),
    'sensor.uf_anenji_main_inverter_temp': mk('sensor.uf_anenji_main_inverter_temp', '40.0', { unit_of_measurement: '°C' }),
    'sensor.uf_anenji_main_bus_voltage_pos': mk('sensor.uf_anenji_main_bus_voltage_pos', '385.0', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_bus_voltage_neg': mk('sensor.uf_anenji_main_bus_voltage_neg', '0.0', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_rated_power': mk('sensor.uf_anenji_main_rated_power', '6000', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_serial_number': mk('sensor.uf_anenji_main_serial_number', 'ANJ-001'),
    'sensor.uf_anenji_main_firmware_version': mk('sensor.uf_anenji_main_firmware_version', 'V2.6', { hwver_m1: '1.0', libver: '3.2' }),
    'binary_sensor.uf_anenji_main_alarm_active': mk('binary_sensor.uf_anenji_main_alarm_active', 'off', {
      alarm_classification: 'no_primary_fault_asserted',
      raw_fault_alarm: 'OK',
      raw_alarm_flag: 'off',
      alarm_word_3_raw: 0,
      historical_fault_text: 'Fault 49 BMS Communication Error (signature)',
      historical_fault_latest: '0x0049',
      historical_fault_provenance: 'empirical_signature',
    }),
    'sensor.uf_anenji_main_alarm_summary': mk('sensor.uf_anenji_main_alarm_summary', 'OK'),
    'sensor.uf_anenji_main_alarm_code': mk('sensor.uf_anenji_main_alarm_code', '0x0049', {
      record_role: 'empirical_signature_record',
      is_reconstructed_from_live_telemetry: true,
      reads_inverter_p09_fault_memory: false,
      reliability_warning: 'Signature reconstruction only; not verified NVRAM',
    }),
    'binary_sensor.uf_anenji_main_alarm_source_disagreement': mk('binary_sensor.uf_anenji_main_alarm_source_disagreement', 'on', {
      disagreement_reasons: ['legacy_aggregate_on_without_live_fault'],
    }),
    'sensor.uf_anenji_main_fault_record_count': mk('sensor.uf_anenji_main_fault_record_count', '341'),
    'sensor.uf_anenji_main_fault_record_pointer': mk('sensor.uf_anenji_main_fault_record_pointer', '17'),
  };
  for (const [k, v] of Object.entries(overrides)) {
    if (states[k]) states[k].state = v;
  }
  return { states, locale: { language: 'en' } };
}

function buildSrneManualConfig(showAdv = false): UniversalInverterFlowUserConfig {
  return {
    type: 'custom:universal-inverter-flow',
    mode: 'manual',
    language: 'en',
    solar: { power_entity: 'sensor.srne_pv_power', voltage_entity: 'sensor.srne_pv_voltage' },
    battery: {
      soc_entity: 'sensor.srne_battery_soc',
      power_entity: 'sensor.srne_battery_power',
      power_mode: 'signed_positive_discharge',
      voltage_entity: 'sensor.srne_battery_voltage',
    },
    grid: {
      power_mode: 'signed_negative_import',
      power_entity: 'sensor.srne_grid_power',
      confirmation_mode: 'frontend_hysteresis',
      hysteresis: { enter_w: 120, exit_w: 60, import_confirm_s: 4, export_confirm_s: 24 },
      voltage_entity: 'sensor.srne_grid_voltage',
      topology: 'single_phase',
    },
    home: { power_entity: 'sensor.srne_home_power', voltage_entity: 'sensor.srne_home_voltage' },
    inverter: {
      status_entity: 'sensor.srne_operating_status',
      supply_mode_type: 'none',
      alarm_active_entity: 'binary_sensor.srne_alarm',
      alarm_summary_entity: 'sensor.srne_alarm_summary',
      alarm_code_entity: 'sensor.srne_alarm_code',
      rated_power_entity: 'sensor.srne_rated_power',
      serial_entity: 'sensor.srne_serial',
      firmware_entity: 'sensor.srne_firmware',
    },
    advanced: { show_advanced_diagnostics: showAdv },
  };
}

function buildSrneHass(overrides: Record<string, { state: string; attrs?: Record<string, unknown> }> = {}): HomeAssistant {
  const states: HomeAssistant['states'] = {
    'sensor.srne_pv_power': mk('sensor.srne_pv_power', '1200', { unit_of_measurement: 'W' }),
    'sensor.srne_pv_voltage': mk('sensor.srne_pv_voltage', '260.0', { unit_of_measurement: 'V' }),
    'sensor.srne_battery_soc': mk('sensor.srne_battery_soc', '75', { unit_of_measurement: '%' }),
    'sensor.srne_battery_power': mk('sensor.srne_battery_power', '0', { unit_of_measurement: 'W' }),
    'sensor.srne_battery_voltage': mk('sensor.srne_battery_voltage', '52.4', { unit_of_measurement: 'V' }),
    'sensor.srne_grid_power': mk('sensor.srne_grid_power', '-300', { unit_of_measurement: 'W' }),
    'sensor.srne_grid_voltage': mk('sensor.srne_grid_voltage', '120.0', { unit_of_measurement: 'V' }),
    'sensor.srne_home_power': mk('sensor.srne_home_power', '450', { unit_of_measurement: 'W' }),
    'sensor.srne_home_voltage': mk('sensor.srne_home_voltage', '120.0', { unit_of_measurement: 'V' }),
    'sensor.srne_operating_status': mk('sensor.srne_operating_status', 'Inverter operation'),
    'binary_sensor.srne_alarm': mk('binary_sensor.srne_alarm', 'off', { alarm_classification: 'no_primary_fault_asserted' }),
    'sensor.srne_alarm_summary': mk('sensor.srne_alarm_summary', 'OK'),
    'sensor.srne_alarm_code': mk('sensor.srne_alarm_code', '0'),
    'sensor.srne_rated_power': mk('sensor.srne_rated_power', '5000', { unit_of_measurement: 'W' }),
    'sensor.srne_serial': mk('sensor.srne_serial', 'SRNE-999'),
    'sensor.srne_firmware': mk('sensor.srne_firmware', 'V4.1'),
  };
  for (const [id, patch] of Object.entries(overrides)) {
    states[id] = mk(id, patch.state, patch.attrs ?? {});
  }
  return { states, locale: { language: 'en' } };
}

function getRowIds(dlg: Element): string[] {
  return Array.from(dlg.querySelectorAll('[data-row-id]')).map((n) => n.getAttribute('data-row-id')!);
}

function getSectionTitles(dlg: Element): string[] {
  return Array.from(dlg.querySelectorAll('.uif-popup-section-title')).map((n) => n.textContent!);
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('UIF-SRNE-02B Advanced Diagnostics regression matrix (T2-T9)', () => {
  it('T2 & T3: hides advanced diagnostics by default in Adapter Mode and exposes full diagnostics when enabled without inventing unconfigured entities', async () => {
    registerCustomCard();

    // T2: default (false)
    const prodCard = new UniversalInverterFlowCard();
    prodCard.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    prodCard.hass = buildRichAdapterHass({ 'sensor.uf_anenji_main_battery_soc': '12' });
    document.body.appendChild(prodCard);
    await prodCard.updateComplete;

    // Battery keeps measurements & low-SOC fault tone, hides bat_source
    prodCard.shadowRoot!.querySelector('[data-hit-target="battery"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const batDlg = prodCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getRowIds(batDlg)).toEqual(['bat_state', 'bat_soc', 'bat_power', 'bat_voltage', 'bat_current']);
    expect(batDlg.querySelector('[data-row-id="bat_soc"] .uif-popup-val')!.getAttribute('data-tone')).toBe('fault');
    expect(batDlg.querySelector('[data-row-id="bat_source"]')).toBeNull();
    prodCard.closePopup();

    // Grid keeps power/voltage/supply/phases, hides grid_sm section entirely
    prodCard.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const gridDlg = prodCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(gridDlg)).toEqual(['Grid Power & State', 'Grid Phases']);
    expect(getRowIds(gridDlg)).not.toContain('grid_owner');
    expect(getRowIds(gridDlg)).not.toContain('grid_cand');
    expect(getRowIds(gridDlg)).not.toContain('grid_flags');
    prodCard.closePopup();

    // Inverter keeps status, supply_mode, temp, rated_w (under Device Info), serial, firmware; hides bus_pos/bus_neg & hw_info
    prodCard.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const invDlg = prodCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(invDlg)).toEqual(['Overview', 'Temperatures', 'Device Info']);
    expect(getRowIds(invDlg)).toContain('rated_w');
    expect(getRowIds(invDlg)).toContain('serial');
    expect(getRowIds(invDlg)).toContain('firmware');
    expect(getRowIds(invDlg)).not.toContain('bus_pos');
    expect(getRowIds(invDlg)).not.toContain('bus_neg');
    expect(getRowIds(invDlg)).not.toContain('hw_info');
    prodCard.closePopup();

    // Alarm (healthy OK): shows only alm_live & alm_summary; hides alm_class, alm_code, alarm_diagnostics, alarm_history
    prodCard.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const almDlg = prodCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(almDlg)).toEqual(['Confirmed Live Alarm']);
    expect(getRowIds(almDlg)).toEqual(['alm_live', 'alm_summary']);
    prodCard.closePopup();

    // T3: enabled (true) restores all diagnostics while leaving unconfigured MPPT1/MPPT2 hidden
    const diagCard = new UniversalInverterFlowCard();
    diagCard.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      advanced: { show_advanced_diagnostics: true },
    });
    diagCard.hass = buildRichAdapterHass();
    document.body.appendChild(diagCard);
    await diagCard.updateComplete;

    // Solar does not reveal unconfigured MPPT1/MPPT2 even when Advanced Diagnostics is true
    diagCard.shadowRoot!.querySelector('[data-hit-target="solar"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const solDiagDlg = diagCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(solDiagDlg)).toEqual(['Overview']);
    diagCard.closePopup();

    diagCard.shadowRoot!.querySelector('[data-hit-target="battery"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(getRowIds(diagCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!)).toContain('bat_source');
    diagCard.closePopup();

    diagCard.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const gridDiagDlg = diagCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(gridDiagDlg)).toContain('Confirmation Diagnostics');
    expect(getRowIds(gridDiagDlg)).toEqual(expect.arrayContaining(['grid_owner', 'grid_cand', 'grid_flags']));
    diagCard.closePopup();

    diagCard.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const invDiagDlg = diagCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(invDiagDlg)).toContain('DC Bus & Rating');
    expect(getRowIds(invDiagDlg)).toEqual(expect.arrayContaining(['bus_pos', 'bus_neg', 'rated_w', 'hw_info']));
    diagCard.closePopup();

    diagCard.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const almDiagDlg = diagCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getSectionTitles(almDiagDlg)).toEqual([
      'Confirmed Live Alarm',
      'Raw & Disagreement Diagnostics',
      'Historical Fault Records (Non-Blocking)',
    ]);
    expect(almDiagDlg.querySelector('[data-row-id="alm_class"] .uif-popup-note')!.textContent).toContain('no_primary_fault_asserted');
    expect(almDiagDlg.querySelector('[data-row-id="alm_code"] .uif-popup-note')!.textContent).toContain('Signature reconstruction');
    expect(getRowIds(almDiagDlg)).toContain('hist_prov');
  });

  it('T4: Manual SRNE mode hides grid_owner when false, shows it when true, preserves neutral INV badge and hides unconfigured Supply Mode in both states', async () => {
    registerCustomCard();
    const hass = buildSrneHass();

    for (const showAdv of [false, true]) {
      const card = new UniversalInverterFlowCard();
      card.setConfig(buildSrneManualConfig(showAdv));
      card.hass = hass;
      document.body.appendChild(card);
      await card.updateComplete;

      expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
      expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
        'Inverter: Running',
      );

      card.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const gridDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(getRowIds(gridDlg)).not.toContain('grid_supply');
      if (showAdv) {
        expect(getRowIds(gridDlg)).toContain('grid_owner');
      } else {
        expect(getRowIds(gridDlg)).not.toContain('grid_owner');
        expect(getSectionTitles(gridDlg)).not.toContain('Confirmation Diagnostics');
      }
      card.closePopup();

      card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const invDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(getRowIds(invDlg)).toEqual(['inv_status', 'rated_w', 'serial', 'firmware']);
      card.closePopup();

      card.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const almDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(getSectionTitles(almDlg)).not.toContain('Raw & Disagreement Diagnostics');
      expect(getSectionTitles(almDlg)).not.toContain('Historical Fault Records (Non-Blocking)');
      card.closePopup();
    }
  });

  it('T5: preserves safety-critical confirmed active fault, active fault code reliability warning, and Telemetry Unknown distinction in both states', async () => {
    registerCustomCard();
    const faultHass = buildRichAdapterHass({
      'binary_sensor.uf_anenji_main_alarm_active': 'on',
      'sensor.uf_anenji_main_alarm_summary': 'Live Fault Active',
      'sensor.uf_anenji_main_inverter_status': 'fault',
      'sensor.uf_anenji_main_alarm_code': '0x0012 (Overvoltage)',
    });
    faultHass.states['binary_sensor.uf_anenji_main_alarm_active']!.attributes.alarm_classification = 'hardware_primary';

    // Default (false) with confirmed active fault
    const cardDefault = new UniversalInverterFlowCard();
    cardDefault.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    cardDefault.hass = faultHass;
    document.body.appendChild(cardDefault);
    await cardDefault.updateComplete;

    cardDefault.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const almFaultDlg = cardDefault.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(getRowIds(almFaultDlg)).toEqual(['alm_live', 'alm_summary', 'alm_class', 'alm_code']);
    expect(almFaultDlg.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.textContent).toBe('Live Fault Active');
    expect(almFaultDlg.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.getAttribute('data-tone')).toBe('fault');
    expect(almFaultDlg.querySelector('[data-row-id="alm_class"] .uif-popup-val')!.textContent).toBe('Primary hardware fault');
    expect(almFaultDlg.querySelector('[data-row-id="alm_class"] .uif-popup-note')).toBeNull();
    expect(almFaultDlg.querySelector('[data-row-id="alm_code"] .uif-popup-val')!.textContent).toBe('0x0012 (Overvoltage)');
    expect(almFaultDlg.querySelector('[data-row-id="alm_code"] .uif-popup-note')!.textContent).toContain('Signature reconstruction');
    expect(getSectionTitles(almFaultDlg)).toEqual(['Confirmed Live Alarm']);
    cardDefault.closePopup();

    cardDefault.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const invFaultDlg = cardDefault.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(invFaultDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.textContent).toBe('Fault');
    expect(invFaultDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.getAttribute('data-tone')).toBe('fault');
    cardDefault.closePopup();

    // Unknown telemetry remains clearly distinguishable from confirmed healthy OK in both toggle states
    for (const showAdv of [false, true]) {
      const unkCard = new UniversalInverterFlowCard();
      unkCard.setConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        advanced: { show_advanced_diagnostics: showAdv },
      });
      unkCard.hass = buildRichAdapterHass({
        'binary_sensor.uf_anenji_main_alarm_active': 'unavailable',
        'sensor.uf_anenji_main_alarm_summary': 'unavailable',
      });
      document.body.appendChild(unkCard);
      await unkCard.updateComplete;

      unkCard.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const unkDlg = unkCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(unkDlg.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.textContent).toBe('Telemetry Unknown');
      expect(unkDlg.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.getAttribute('data-tone')).toBe('warn');
      unkCard.closePopup();
    }
  });

  it('T6 & T9: isolates per-card config, live-updates open dialogs without resetting grid SM or flow phase, and keeps ViewModel invariance', async () => {
    vi.useFakeTimers();
    registerCustomCard();

    const cfgOff = buildSrneManualConfig(false);
    const cfgOn = buildSrneManualConfig(true);
    const hass = buildSrneHass();

    const cardA = new UniversalInverterFlowCard();
    const cardB = new UniversalInverterFlowCard();
    cardA.setConfig(cfgOff);
    cardB.setConfig(cfgOn);
    cardA.hass = hass;
    cardB.hass = hass;
    document.body.append(cardA, cardB);
    await Promise.all([cardA.updateComplete, cardB.updateComplete]);

    // T9: ViewModel measurements and status fields remain identical regardless of show_advanced_diagnostics
    const vmA = cardA.getViewModel()!;
    const vmB = cardB.getViewModel()!;
    expect(vmA.showAdvancedDiagnostics).toBe(false);
    expect(vmB.showAdvancedDiagnostics).toBe(true);
    expect(vmA.solar).toEqual(vmB.solar);
    expect(vmA.battery).toEqual(vmB.battery);
    expect(vmA.grid).toEqual(vmB.grid);
    expect(vmA.home).toEqual(vmB.home);
    expect(vmA.supplyModeConfigured).toBe(vmB.supplyModeConfigured);
    expect(vmA.supplyMode).toBe(vmB.supplyMode);
    expect(vmA.inverterStatus).toBe(vmB.inverterStatus);
    expect(vmA.alarm).toEqual(vmB.alarm);
    expect(vmA.totalThroughputW).toBe(vmB.totalThroughputW);
    expect(vmA.temperatures).toEqual(vmB.temperatures);

    // Confirm import direction on cardA (>4s at -300W)
    vi.advanceTimersByTime(4500);
    await cardA.updateComplete;
    expect(cardA.getViewModel()!.grid.direction).toBe('import');

    // Open Grid popup on cardA (off) and cardB (on) independently
    cardA.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(cardA.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_owner"]')).toBeNull();

    cardB.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(cardB.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_owner"]')).not.toBeNull();

    // T6: toggling cardA to true updates its open Grid dialog in-place without resetting confirmed import or phase
    const phaseBefore = cardA.getAnimatorMetrics()?.phases.pv;
    cardA.setConfig(cfgOn);
    await cardA.updateComplete;
    expect(cardA.getOpenPopupTarget()).toBe('grid');
    expect(cardA.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_owner"]')).not.toBeNull();
    expect(cardA.getViewModel()!.grid.direction).toBe('import');
    expect(cardA.getAnimatorMetrics()?.phases.pv).toBe(phaseBefore);
  });

  it('T7 & T8: Visual Editor exposes localized Show Advanced Diagnostics checkbox across adapter and manual modes and preserves unknown YAML & hysteresis', async () => {
    // T8: explicit locale check on new editor keys
    expect((enLocale.editor as Record<string, string>).show_advanced_diagnostics).toBeTruthy();
    expect((esLocale.editor as Record<string, string>).show_advanced_diagnostics).toBeTruthy();
    expect((enLocale.editor as Record<string, string>).help_show_advanced_diagnostics).toBeTruthy();
    expect((esLocale.editor as Record<string, string>).help_show_advanced_diagnostics).toBeTruthy();
    expect(t('editor.show_advanced_diagnostics', 'en')).not.toBe('editor.show_advanced_diagnostics');
    expect(t('editor.show_advanced_diagnostics', 'es')).not.toBe('editor.show_advanced_diagnostics');

    for (const mode of ['adapter', 'manual'] as const) {
      const editor = new UniversalInverterFlowEditor();
      const emitted: UniversalInverterFlowUserConfig[] = [];
      editor.addEventListener('config-changed', (ev: Event) => {
        emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
      });
      editor.hass = mode === 'adapter' ? buildRichAdapterHass() : buildSrneHass();
      editor.setConfig({
        ...(mode === 'adapter'
          ? { type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main' }
          : buildSrneManualConfig(false)),
        custom_vendor_key: 'keep_me',
      } as UniversalInverterFlowUserConfig);
      document.body.appendChild(editor);
      await editor.updateComplete;

      editor.expandSection('advanced');
      await editor.updateComplete;

      const checkbox = editor.shadowRoot!.querySelector<HTMLInputElement>(
        'input[data-config-path="advanced.show_advanced_diagnostics"]',
      )!;
      expect(checkbox).not.toBeNull();
      expect(checkbox.checked).toBe(false);

      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      await editor.updateComplete;

      expect(emitted.at(-1)?.advanced?.show_advanced_diagnostics).toBe(true);
      expect((emitted.at(-1) as Record<string, unknown>).custom_vendor_key).toBe('keep_me');

      checkbox.checked = false;
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      await editor.updateComplete;
      expect(emitted.at(-1)?.advanced?.show_advanced_diagnostics).toBe(false);

      // Verify manual grid hysteresis config & live confirmation pill remain intact
      if (mode === 'manual') {
        expect(emitted.at(-1)?.grid?.confirmation_mode).toBe('frontend_hysteresis');
        expect(emitted.at(-1)?.grid?.hysteresis).toEqual({
          enter_w: 120,
          exit_w: 60,
          import_confirm_s: 4,
          export_confirm_s: 24,
        });
        editor.expandSection('grid');
        await editor.updateComplete;
        expect(
          editor.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="grid.confirmation_mode"]')!.value,
        ).toBe('frontend_hysteresis');
        expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain(
          'Pending confirmation 4s',
        );
      }

      // Verify English & Spanish localized checkbox label
      editor.expandSection('advanced');
      await editor.updateComplete;
      expect(editor.shadowRoot!.querySelector('label[for="field-adv_diagnostics"]')!.textContent).toContain(
        'Show Advanced Diagnostics',
      );
      editor.setConfig({ ...editor.getConfig(), language: 'es' });
      await editor.updateComplete;
      expect(editor.shadowRoot!.querySelector('label[for="field-adv_diagnostics"]')!.textContent).toContain(
        'Mostrar diagnóstico avanzado',
      );
    }
  });
});
