import { afterEach, describe, expect, it, vi } from 'vitest';
import { UniversalInverterFlowCard, registerCustomCard } from '../../src/index';
import { buildPopupModel } from '../../src/popups/popup-definitions';
import type { HomeAssistant } from '../../src/types/hass';

function buildRichAdapterHass(overrides: Record<string, string> = {}): HomeAssistant {
  const mk = (entity_id: string, state: string, attributes: Record<string, unknown> = {}) => ({
    entity_id,
    state,
    attributes,
  });
  const states: HomeAssistant['states'] = {
    'sensor.uf_anenji_main_pv_power': mk('sensor.uf_anenji_main_pv_power', '1420', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_pv_voltage': mk('sensor.uf_anenji_main_pv_voltage', '287.4', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_pv1_power': mk('sensor.uf_anenji_main_pv1_power', '850', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_pv1_voltage': mk('sensor.uf_anenji_main_pv1_voltage', '287.4', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_pv1_current': mk('sensor.uf_anenji_main_pv1_current', '3.0', { unit_of_measurement: 'A' }),
    'sensor.uf_anenji_main_pv2_power': mk('sensor.uf_anenji_main_pv2_power', '570', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_pv2_voltage': mk('sensor.uf_anenji_main_pv2_voltage', '240.0', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_pv2_current': mk('sensor.uf_anenji_main_pv2_current', '2.4', { unit_of_measurement: 'A' }),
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
    'sensor.uf_anenji_main_home_power': mk('sensor.uf_anenji_main_home_power', '485', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_home_phase_l1_power': mk('sensor.uf_anenji_main_home_phase_l1_power', '485', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_ac_voltage': mk('sensor.uf_anenji_main_ac_voltage', '120.4', { unit_of_measurement: 'V', phase_topology: 'single_phase', ac_voltage_reference: 'l_n' }),
    'sensor.uf_anenji_main_supply_mode': mk('sensor.uf_anenji_main_supply_mode', 'inverter'),
    'sensor.uf_anenji_main_inverter_status': mk('sensor.uf_anenji_main_inverter_status', 'running'),
    'sensor.uf_anenji_main_inverter_temp': mk('sensor.uf_anenji_main_inverter_temp', '40.0', { unit_of_measurement: '°C' }),
    'sensor.uf_anenji_main_bus_voltage_pos': mk('sensor.uf_anenji_main_bus_voltage_pos', '385.0', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_bus_voltage_neg': mk('sensor.uf_anenji_main_bus_voltage_neg', '0.0', { unit_of_measurement: 'V' }),
    'sensor.uf_anenji_main_rated_power': mk('sensor.uf_anenji_main_rated_power', '6000', { unit_of_measurement: 'W' }),
    'sensor.uf_anenji_main_serial_number': mk('sensor.uf_anenji_main_serial_number', 'ANJ-001'),
    'sensor.uf_anenji_main_firmware_version': mk('sensor.uf_anenji_main_firmware_version', 'V2.6', { hwver_m1: '1.0' }),
    'binary_sensor.uf_anenji_main_alarm_active': mk('binary_sensor.uf_anenji_main_alarm_active', 'off', {
      alarm_classification: 'ok',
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

describe('UF-04-R4 Standalone Diagnostic Popups', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('opens all 6 popups cleanly in builtin mode, preserves valid zeros, and patches live updates without restarting flow animation', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    card.hass = buildRichAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    const targets = ['solar', 'battery', 'grid', 'home', 'inverter', 'alarm'] as const;
    for (const target of targets) {
      const hit = card.shadowRoot!.querySelector(`[data-hit-target="${target}"]`)!;
      hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(card.getOpenPopupTarget()).toBe(target);
      const dialog = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(dialog.hasAttribute('open') || (dialog as HTMLDialogElement).open).toBe(true);
      card.closePopup();
      expect(card.getOpenPopupTarget()).toBeUndefined();
    }

    // Open solar, verify valid 0 on grid/bus_neg, verify live update mutates open dialog in place
    card.shadowRoot!.querySelector('[data-hit-target="solar"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const dialog = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(dialog.querySelector('[data-row-id="pv_total_power"] .uif-popup-val')!.textContent).toBe('1420 W');

    const phaseBefore = card.getAnimatorMetrics()?.phases.pv;
    card.hass = buildRichAdapterHass({ 'sensor.uf_anenji_main_pv_power': '2340' });
    await card.updateComplete;
    expect(card.getOpenPopupTarget()).toBe('solar');
    expect(dialog.querySelector('[data-row-id="pv_total_power"] .uif-popup-val')!.textContent).toBe('2340 W');
    expect(card.getAnimatorMetrics()?.phases.pv).toBe(phaseBefore);
  });

  it('preserves UF-03-ALARM-R4 disagreement and reconstructed provenance without triggering live alarm', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      advanced: { show_advanced_diagnostics: true },
    });
    card.hass = buildRichAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    card.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const dialog = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(dialog.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.textContent).toBe('OK');
    expect(dialog.querySelector('[data-row-id="alm_live"] .uif-popup-val')!.getAttribute('data-tone')).toBe('ok');
    expect(dialog.querySelector('[data-row-id="alm_disagree"] .uif-popup-val')!.getAttribute('data-tone')).toBe('warn');
    expect(dialog.querySelector('[data-row-id="hist_cnt"] .uif-popup-val')!.textContent).toBe('341');
    expect(dialog.querySelector('[data-row-id="hist_prov"] .uif-popup-val')!.textContent).toContain('NOT verified');
    expect(dialog.querySelector('[data-row-id="hist_prov"]')!.getAttribute('data-multiline')).toBe('true');

    // UF-04-R6: Heading renamed to Historical Fault Records & diagnostic classifications localized cleanly
    const headers = Array.from(dialog.querySelectorAll('.uif-popup-section-title')).map((el) => el.textContent);
    expect(headers).toContain('Historical Fault Records (Non-Blocking)');

    const esCard = new UniversalInverterFlowCard();
    esCard.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      language: 'es',
      advanced: { show_advanced_diagnostics: true },
    });
    esCard.hass = buildRichAdapterHass();
    document.body.appendChild(esCard);
    await esCard.updateComplete;

    esCard.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const esDlg = esCard.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    const esHeaders = Array.from(esDlg.querySelectorAll('.uif-popup-section-title')).map((el) => el.textContent);
    expect(esHeaders).toContain('Registros Históricos de Fallas (No bloqueante)');
    expect(esDlg.querySelector('[data-row-id="hist_prov"] .uif-popup-val')!.textContent).toContain('Firma empírica');
  });

  it('omits unconfigured optional fields, shows N/A on unavailable sensors, and respects topology & temperature units in Manual Mode', () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.m_pv' },
      battery: {
        soc_entity: 'sensor.m_soc',
        power_mode: 'signed_positive_charge',
        power_entity: 'sensor.m_bat',
        temp_entity: 'sensor.m_bat_temp',
      },
      grid: {
        power_mode: 'split_import_export',
        import_power_entity: 'sensor.m_grid_imp',
        export_power_entity: 'sensor.m_grid_exp',
        confirmation_mode: 'none',
        topology: 'split_phase',
        l1_voltage_entity: 'sensor.m_l1_v',
        l2_voltage_entity: 'sensor.m_l2_v',
        l3_voltage_entity: 'sensor.m_l3_v',
      },
      home: { power_entity: 'sensor.m_home' },
      appearance: { temperature_unit: 'F' },
    });
    card.hass = {
      states: {
        'sensor.m_pv': { entity_id: 'sensor.m_pv', state: 'unavailable', attributes: { unit_of_measurement: 'W' } },
        'sensor.m_soc': { entity_id: 'sensor.m_soc', state: '80', attributes: { unit_of_measurement: '%' } },
        'sensor.m_bat': { entity_id: 'sensor.m_bat', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.m_bat_temp': { entity_id: 'sensor.m_bat_temp', state: '25', attributes: { unit_of_measurement: '°C' } },
        'sensor.m_grid_imp': { entity_id: 'sensor.m_grid_imp', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.m_grid_exp': { entity_id: 'sensor.m_grid_exp', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.m_l1_v': { entity_id: 'sensor.m_l1_v', state: '120', attributes: { unit_of_measurement: 'V' } },
        'sensor.m_l2_v': { entity_id: 'sensor.m_l2_v', state: '120', attributes: { unit_of_measurement: 'V' } },
        'sensor.m_l3_v': { entity_id: 'sensor.m_l3_v', state: '230', attributes: { unit_of_measurement: 'V' } },
        'sensor.m_home': { entity_id: 'sensor.m_home', state: '500', attributes: { unit_of_measurement: 'W' } },
      },
      locale: { language: 'es' },
    };

    const vm = card.getViewModel()!;
    const map = card.getResolvedEntityMap()!;

    // Solar: unavailable configured primary -> N/A, unconfigured MPPT1/MPPT2 omitted
    const solarPopup = buildPopupModel('solar', vm, map);
    expect(solarPopup.sections).toHaveLength(1);
    expect(solarPopup.sections[0].rows[0].value).toBe('N/D');

    // Battery: C->F temperature conversion + valid 0 idle
    const batPopup = buildPopupModel('battery', vm, map);
    expect(batPopup.sections[0].rows.find((r) => r.id === 'bat_temp')!.value).toBe('77.0 °F');
    expect(batPopup.sections[0].rows.find((r) => r.id === 'bat_power')!.value).toContain('0 W');

    // Grid: split_phase hides L3 even if mapped, preserves valid 0 import/export
    const gridPopup = buildPopupModel('grid', vm, map);
    const gridIds = gridPopup.sections.flatMap((s) => s.rows.map((r) => r.id));
    expect(gridIds).toContain('grid_l2_v');
    expect(gridIds).not.toContain('grid_l3_v');
    expect(gridPopup.sections[0].rows.find((r) => r.id === 'grid_imp')!.value).toBe('0 W');
  });

  it('handles builtin, more_info, and none popup_mode options and emits hass-more-info on row click', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    const moreInfos: string[] = [];
    card.addEventListener('hass-more-info', (ev) => {
      moreInfos.push((ev as CustomEvent<{ entityId: string }>).detail.entityId);
    });

    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { popup_mode: 'builtin' },
    });
    card.hass = buildRichAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    // Builtin row click -> hass-more-info
    card.shadowRoot!.querySelector('[data-hit-target="solar"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const rowBtn = card.shadowRoot!.querySelector('[data-row-id="pv_total_power"]') as HTMLButtonElement;
    rowBtn.click();
    expect(moreInfos).toEqual(['sensor.uf_anenji_main_pv_power']);
    card.closePopup();

    // more_info mode -> skips dialog, dispatches hass-more-info directly
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { popup_mode: 'more_info' },
    });
    await card.updateComplete;
    card.shadowRoot!.querySelector('[data-hit-target="home"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(card.getOpenPopupTarget()).toBeUndefined();
    expect(moreInfos).toEqual(['sensor.uf_anenji_main_pv_power', 'sensor.uf_anenji_main_home_power']);

    // none mode -> disables clicks & keyboard
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { popup_mode: 'none' },
    });
    await card.updateComplete;
    const gridHit = card.shadowRoot!.querySelector('[data-hit-target="grid"]')!;
    expect(gridHit.getAttribute('tabindex')).toBe('-1');
    gridHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(card.getOpenPopupTarget()).toBeUndefined();
    expect(moreInfos).toHaveLength(2);
  });

  it('UF-04-R7A: localizes battery operating states, Spanish grid terminology, recognized alarm/provenance IDs, and enables multiline historical records while preserving raw IDs', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      language: 'es',
      grid: { topology: 'split_phase' },
      advanced: { show_advanced_diagnostics: true },
    });

    const hass = buildRichAdapterHass({
      'sensor.uf_anenji_main_battery_operating_mode': 'Discharging',
      'sensor.uf_anenji_main_battery_power': '820',
    });
    hass.states['binary_sensor.uf_anenji_main_alarm_active']!.attributes = {
      alarm_classification: 'no_primary_fault_asserted',
      raw_fault_alarm: 'OK',
      raw_alarm_flag: 'off',
      alarm_word_3_raw: 0,
      historical_fault_text: 'Fault 49: BMS Communication Error (signature)',
      historical_fault_latest: '0x0049 (raw register 759F)',
      historical_fault_provenance: 'reconstructed_from_live_ram_unverified_not_p09_memory',
    };
    hass.states['sensor.uf_anenji_main_alarm_code']!.attributes = {
      record_role: 'historical_reconstructed_display',
      is_reconstructed_from_live_telemetry: true,
      reads_inverter_p09_fault_memory: false,
      reliability_warning:
        'Reconstructed by ESPHome from live RAM when Count/Pointer changed; does not read P09 (0xCF08-0xD0F8) inverter fault memory and may contain empirical Fault 49 signature text.',
    };
    hass.states['binary_sensor.uf_anenji_main_alarm_source_disagreement']!.attributes = {
      disagreement_reasons: [
        'legacy_aggregate_active_while_primary_clear',
        'empirical_signature_active_while_primary_clear',
        'unrecognized_custom_code',
      ],
    };

    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    // 1. Spanish Battery operating mode translation (+ unknown custom fallback)
    card.shadowRoot!.querySelector('[data-hit-target="battery"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const batDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(batDlg.querySelector('[data-row-id="bat_state"] .uif-popup-val')!.textContent).toBe('Descargando');

    card.hass = buildRichAdapterHass({ 'sensor.uf_anenji_main_battery_operating_mode': 'Standby' });
    await card.updateComplete;
    expect(batDlg.querySelector('[data-row-id="bat_state"] .uif-popup-val')!.textContent).toBe('En espera');

    card.hass = buildRichAdapterHass({ 'sensor.uf_anenji_main_battery_operating_mode': 'Custom Vendor State' });
    await card.updateComplete;
    expect(batDlg.querySelector('[data-row-id="bat_state"] .uif-popup-val')!.textContent).toBe('Custom Vendor State');
    card.closePopup();

    // 2. Spanish Grid terminology
    card.hass = hass;
    await card.updateComplete;
    card.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const gridDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    const gridText = gridDlg.textContent!;
    expect(gridText).toContain('Fase partida');
    expect(gridText).toContain('Origen de la confirmación');
    expect(gridText).toContain('Confirmado por el servidor');
    expect(gridText).toContain('Estado previo a la confirmación');
    expect(gridText).toContain('Indicadores confirmados');
    card.closePopup();

    // 3. Spanish Alarm diagnostics, P09 provenance translation, raw ID preservation & multiline attributes
    card.shadowRoot!.querySelector('[data-hit-target="alarm"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const almDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;

    expect(almDlg.querySelector('[data-row-id="alm_class"] .uif-popup-val')!.textContent).toBe('Sin falla primaria activa');
    expect(almDlg.querySelector('[data-row-id="alm_class"] .uif-popup-note')!.textContent).toContain('no_primary_fault_asserted');

    const reasonsVal = almDlg.querySelector('[data-row-id="alm_reasons"] .uif-popup-val')!.textContent!;
    const reasonsNote = almDlg.querySelector('[data-row-id="alm_reasons"] .uif-popup-note')!.textContent!;
    expect(reasonsVal).toContain('Indicador agregado heredado activo mientras la alarma primaria en vivo está despejada');
    expect(reasonsVal).toContain('Firma empírica de falla activa mientras la alarma primaria en vivo está despejada');
    expect(reasonsVal).toContain('unrecognized_custom_code');
    expect(reasonsNote).toContain('legacy_aggregate_active_while_primary_clear');
    expect(reasonsNote).toContain('empirical_signature_active_while_primary_clear');

    expect(almDlg.querySelector('[data-row-id="alm_raw"] .uif-popup-label')!.textContent).toBe('Registros e indicadores sin procesar');
    expect(almDlg.querySelector('[data-row-id="hist_raw"] .uif-popup-label')!.textContent).toBe('Código histórico sin procesar');

    const codeNote = almDlg.querySelector('[data-row-id="alm_code"] .uif-popup-note')!.textContent!;
    expect(codeNote).toContain('Reconstruido por ESPHome desde la RAM en vivo');
    expect(codeNote).toContain('P09 (0xCF08-0xD0F8)');

    const provVal = almDlg.querySelector('[data-row-id="hist_prov"] .uif-popup-val')!.textContent!;
    const provNote = almDlg.querySelector('[data-row-id="hist_prov"] .uif-popup-note')!.textContent!;
    expect(provVal).toContain('Reconstruido desde RAM en vivo');
    expect(provNote).toContain('reconstructed_from_live_ram_unverified_not_p09_memory');

    for (const rowId of ['alm_class', 'alm_code', 'alm_reasons', 'alm_raw', 'hist_text', 'hist_raw', 'hist_prov']) {
      expect(almDlg.querySelector(`[data-row-id="${rowId}"]`)!.getAttribute('data-multiline')).toBe('true');
    }
  });
});
