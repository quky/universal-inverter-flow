import { afterEach, describe, expect, it, vi } from 'vitest';
import { UniversalInverterFlowCard, registerCustomCard } from '../../src/index';
import { resolveLocale } from '../../src/i18n/i18n';
import { validateAndNormalizeConfig } from '../../src/config/validator';
import { mapAdapterEntities } from '../../src/mapping/adapter-mapper';
import { mapManualEntities } from '../../src/mapping/manual-mapper';
import { normalizeInverterStatus, normalizeSupplyMode } from '../../src/normalize/sign-normalizer';
import { buildCardViewModel } from '../../src/normalize/view-model';
import type { HassEntity, HomeAssistant, UniversalInverterFlowUserConfig } from '../../src/index';

function e(
  entity_id: string,
  state: string,
  attributes: Record<string, unknown> = {},
): HassEntity {
  return { entity_id, state, attributes };
}

function makeHass(states: Record<string, HassEntity>, language = 'en'): HomeAssistant {
  return {
    states,
    locale: { language },
  };
}

function buildSrneManualConfig(overrides?: Partial<UniversalInverterFlowUserConfig>): UniversalInverterFlowUserConfig {
  return {
    type: 'custom:universal-inverter-flow',
    mode: 'manual',
    language: 'en',
    solar: {
      power_entity: 'sensor.srne_pv_power',
      voltage_entity: 'sensor.srne_pv_voltage',
    },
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
      hysteresis: {
        enter_w: 120,
        exit_w: 60,
        import_confirm_s: 4,
        export_confirm_s: 24,
      },
      voltage_entity: 'sensor.srne_grid_voltage',
      topology: 'single_phase',
    },
    home: {
      power_entity: 'sensor.srne_home_power',
      voltage_entity: 'sensor.srne_home_voltage',
    },
    inverter: {
      status_entity: 'sensor.srne_operating_status',
      supply_mode_type: 'none',
      alarm_active_entity: 'binary_sensor.srne_alarm',
    },
    ...overrides,
  };
}

function buildSrneHass(opts?: {
  status?: string;
  alarm?: string;
  supplyState?: string;
  supplyEntityId?: string;
  gridPower?: string;
  homePower?: string;
  pvPower?: string;
  soc?: string;
  language?: string;
}): HomeAssistant {
  const states: Record<string, HassEntity> = {
    'sensor.srne_pv_power': e('sensor.srne_pv_power', opts?.pvPower ?? '1200', { unit_of_measurement: 'W' }),
    'sensor.srne_pv_voltage': e('sensor.srne_pv_voltage', '260.0', { unit_of_measurement: 'V' }),
    'sensor.srne_battery_soc': e('sensor.srne_battery_soc', opts?.soc ?? '75', { unit_of_measurement: '%' }),
    'sensor.srne_battery_power': e('sensor.srne_battery_power', '0', { unit_of_measurement: 'W' }),
    'sensor.srne_battery_voltage': e('sensor.srne_battery_voltage', '52.4', { unit_of_measurement: 'V' }),
    'sensor.srne_grid_power': e('sensor.srne_grid_power', opts?.gridPower ?? '0', { unit_of_measurement: 'W' }),
    'sensor.srne_grid_voltage': e('sensor.srne_grid_voltage', '120.0', { unit_of_measurement: 'V' }),
    'sensor.srne_home_power': e('sensor.srne_home_power', opts?.homePower ?? '450', { unit_of_measurement: 'W' }),
    'sensor.srne_home_voltage': e('sensor.srne_home_voltage', '120.0', { unit_of_measurement: 'V' }),
    'sensor.srne_operating_status': e('sensor.srne_operating_status', opts?.status ?? 'Inverter operation'),
    'binary_sensor.srne_alarm': e('binary_sensor.srne_alarm', opts?.alarm ?? 'off'),
  };
  if (opts?.supplyEntityId && opts.supplyState !== undefined) {
    states[opts.supplyEntityId] = e(opts.supplyEntityId, opts.supplyState);
  }
  return makeHass(states, opts?.language ?? 'en');
}

function buildViewModelFromConfig(config: UniversalInverterFlowUserConfig, hass: HomeAssistant) {
  const validation = validateAndNormalizeConfig(config);
  expect(validation.valid).toBe(true);
  const map =
    validation.normalized.mode === 'adapter'
      ? mapAdapterEntities(validation.normalized, hass)
      : mapManualEntities(validation.normalized);
  const locale = resolveLocale(validation.normalized.language, hass.locale);
  return buildCardViewModel(validation.normalized, map, hass, locale);
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('UIF-SRNE-01E supply mode and operating status regression suite', () => {
  it('Scenario 1: supply_mode_type none + Standby returns internal unknown, preserves neutral INV badge, hides Supply Mode rows, and keeps home load active', async () => {
    const config = buildSrneManualConfig();
    const hass = buildSrneHass({ status: 'Standby', homePower: '450', pvPower: '0', gridPower: '0' });

    const vm = buildViewModelFromConfig(config, hass);
    expect(vm.supplyModeConfigured).toBe(false);
    expect(vm.supplyMode).toBe('unknown');
    expect(vm.inverterStatus).toBe('standby');
    expect(vm.inverterStatusLabel).toBe('Standby');
    expect(vm.home.powerW).toBe(450);
    expect(vm.home.active).toBe(true);

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: Standby',
    );
    expect(card.shadowRoot!.querySelector('[data-channel-chevrons="home"]')!.getAttribute('display')).toBe('');

    for (const [target, omittedRow] of [
      ['grid', 'grid_supply'],
      ['home', 'home_supply'],
      ['inverter', 'inv_supply'],
    ] as const) {
      card.shadowRoot!
        .querySelector(`[data-hit-target="${target}"]`)!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const dlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
      expect(dlg.querySelector(`[data-row-id="${omittedRow}"]`)).toBeNull();
      if (target === 'inverter') {
        expect(dlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.textContent).toBe('Standby');
        expect(dlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.getAttribute('data-tone')).toBe('normal');
      }
      card.closePopup();
    }
  });

  it('Scenario 2: supply_mode_type none + Inverter operation + confirmed live alarm prioritizes Fault while keeping INV badge, omitting Supply Mode rows, and keeping home power active', async () => {
    const config = buildSrneManualConfig();
    const hass = buildSrneHass({ status: 'Inverter operation', alarm: 'on', homePower: '600' });

    const vm = buildViewModelFromConfig(config, hass);
    expect(vm.supplyModeConfigured).toBe(false);
    expect(vm.supplyMode).toBe('unknown');
    expect(vm.inverterStatus).toBe('fault');
    expect(vm.home.powerW).toBe(600);
    expect(vm.home.active).toBe(true);

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: Fault',
    );
    expect(card.shadowRoot!.querySelector('[data-channel-chevrons="home"]')!.getAttribute('display')).toBe('');

    card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const invDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(invDlg.querySelector('[data-row-id="inv_supply"]')).toBeNull();
    expect(invDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.textContent).toBe('Fault');
    expect(invDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.getAttribute('data-tone')).toBe('fault');
    card.closePopup();
  });

  it('Scenario 3: supports all documented SRNE operating states and canonical strings with EN/ES parity and without inferring bypass from Utility operation', async () => {
    const cases = [
      { raw: 'Initialization', expected: 'initializing', en: 'Initializing', es: 'Inicializando' },
      { raw: 'initializing', expected: 'initializing', en: 'Initializing', es: 'Inicializando' },
      { raw: 'Standby', expected: 'standby', en: 'Standby', es: 'En espera' },
      { raw: 'Utility operation', expected: 'utility', en: 'Utility Operation', es: 'Operación en red' },
      { raw: 'utility', expected: 'utility', en: 'Utility Operation', es: 'Operación en red' },
      { raw: 'Inverter operation', expected: 'running', en: 'Running', es: 'En operación' },
      { raw: 'Unknown', expected: 'unknown', en: 'Unknown', es: 'Desconocido' },
      { raw: 'Unavailable', expected: 'offline', en: 'Offline', es: 'Desconectado' },
    ] as const;

    for (const c of cases) {
      expect(normalizeInverterStatus(e('sensor.op', c.raw), 'off')).toBe(c.expected);
      const vmEn = buildViewModelFromConfig(
        buildSrneManualConfig({ language: 'en' }),
        buildSrneHass({ status: c.raw, language: 'en' }),
      );
      expect(vmEn.inverterStatus).toBe(c.expected);
      expect(vmEn.inverterStatusLabel).toBe(c.en);

      const vmEs = buildViewModelFromConfig(
        buildSrneManualConfig({ language: 'es' }),
        buildSrneHass({ status: c.raw, language: 'es' }),
      );
      expect(vmEs.inverterStatus).toBe(c.expected);
      expect(vmEs.inverterStatusLabel).toBe(c.es);
    }

    // Utility operation is not bypass when supply_mode_type is none and grid power is 0
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(buildSrneManualConfig({ language: 'en' }));
    card.hass = buildSrneHass({ status: 'Utility operation', gridPower: '0' });
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: Utility Operation',
    );
    expect(card.shadowRoot!.querySelector('[data-channel-outer="grid"]')!.getAttribute('display')).toBe('none');
  });

  it('Scenario 4: confirmed live fault overrides all six SRNE operating states and missing status entity', () => {
    const states = ['Initialization', 'Standby', 'Utility operation', 'Inverter operation', 'Unknown', 'Unavailable'];
    for (const raw of states) {
      expect(normalizeInverterStatus(e('sensor.op', raw), 'on')).toBe('fault');
    }
    expect(normalizeInverterStatus(undefined, 'on')).toBe('fault');
  });

  it('Scenario 5: external ATS binary_switch maps off/on/unavailable accurately while keeping supplyModeConfigured true', async () => {
    const config = buildSrneManualConfig({
      inverter: {
        status_entity: 'sensor.srne_operating_status',
        supply_mode_type: 'binary_switch',
        supply_entity: 'binary_sensor.external_ats',
        alarm_active_entity: 'binary_sensor.srne_alarm',
      },
    });

    const offVm = buildViewModelFromConfig(
      config,
      buildSrneHass({ status: 'Inverter operation', supplyEntityId: 'binary_sensor.external_ats', supplyState: 'off' }),
    );
    expect(offVm.supplyModeConfigured).toBe(true);
    expect(offVm.supplyMode).toBe('inverter');
    expect(offVm.supplyModeLabel).toBe('INV');

    const onVm = buildViewModelFromConfig(
      config,
      buildSrneHass({ status: 'Utility operation', supplyEntityId: 'binary_sensor.external_ats', supplyState: 'on' }),
    );
    expect(onVm.supplyMode).toBe('ats_bypass');
    expect(onVm.supplyModeLabel).toBe('ATS');

    const unavailVm = buildViewModelFromConfig(
      config,
      buildSrneHass({
        status: 'Inverter operation',
        supplyEntityId: 'binary_sensor.external_ats',
        supplyState: 'unavailable',
      }),
    );
    expect(unavailVm.supplyMode).toBe('unknown');

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = buildSrneHass({
      status: 'Utility operation',
      supplyEntityId: 'binary_sensor.external_ats',
      supplyState: 'on',
    });
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('ATS');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: ATS (Utility Operation)',
    );
  });

  it('Scenario 6: internal_bypass enum sensor shows BYP hub, keeps Grid channel active, shows Supply Mode popup rows, and recognizes Bypass status', async () => {
    expect(normalizeInverterStatus(e('sensor.op', 'Bypass'), 'off')).toBe('bypass');

    const config = buildSrneManualConfig({
      inverter: {
        status_entity: 'sensor.srne_operating_status',
        supply_mode_type: 'enum_sensor',
        supply_entity: 'sensor.supply_enum',
        alarm_active_entity: 'binary_sensor.srne_alarm',
      },
    });
    const hass = buildSrneHass({
      status: 'Bypass',
      supplyEntityId: 'sensor.supply_enum',
      supplyState: 'internal_bypass',
      gridPower: '0',
    });

    const vm = buildViewModelFromConfig(config, hass);
    expect(vm.supplyModeConfigured).toBe(true);
    expect(vm.supplyMode).toBe('internal_bypass');
    expect(vm.supplyModeLabel).toBe('BYP');
    expect(vm.inverterStatus).toBe('bypass');

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('BYP');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: BYP (Bypass)',
    );
    expect(card.shadowRoot!.querySelector('[data-channel-outer="grid"]')!.getAttribute('display')).toBe('');

    card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const dlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(dlg.querySelector('[data-row-id="inv_supply"] .uif-popup-val')!.textContent).toBe('BYP');
    card.closePopup();
  });

  it('Scenario 7: preserves Anenji adapter mode behavior, Supply Mode popup rows, and SVG labels across INV/ATS/BYP', async () => {
    const prefix = 'uf_anenji_test';
    const adapterStates: Record<string, HassEntity> = {
      [`sensor.${prefix}_pv_power`]: e(`sensor.${prefix}_pv_power`, '1500', { unit_of_measurement: 'W' }),
      [`sensor.${prefix}_battery_power`]: e(`sensor.${prefix}_battery_power`, '300', { unit_of_measurement: 'W' }),
      [`sensor.${prefix}_battery_soc`]: e(`sensor.${prefix}_battery_soc`, '80', { unit_of_measurement: '%' }),
      [`sensor.${prefix}_home_power`]: e(`sensor.${prefix}_home_power`, '900', { unit_of_measurement: 'W' }),
      [`sensor.${prefix}_grid_flow_direction`]: e(`sensor.${prefix}_grid_flow_direction`, 'idle'),
      [`sensor.${prefix}_grid_flow_power`]: e(`sensor.${prefix}_grid_flow_power`, '0', { unit_of_measurement: 'W' }),
      [`sensor.${prefix}_supply_mode`]: e(`sensor.${prefix}_supply_mode`, 'inverter'),
      [`sensor.${prefix}_inverter_status`]: e(`sensor.${prefix}_inverter_status`, 'running'),
      [`binary_sensor.${prefix}_alarm_active`]: e(`binary_sensor.${prefix}_alarm_active`, 'off'),
    };

    const config: UniversalInverterFlowUserConfig = {
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      language: 'en',
      adapter_instance: prefix,
    };

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = makeHass(adapterStates, 'en');
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
    expect(card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.getAttribute('aria-label')).toBe(
      'Inverter: INV (Running)',
    );
    card.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(
      card.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_supply"] .uif-popup-val')!.textContent,
    ).toBe('INV');
    card.closePopup();

    // Switch adapter supply mode to ats_bypass -> ATS
    card.hass = makeHass(
      {
        ...adapterStates,
        [`sensor.${prefix}_supply_mode`]: e(`sensor.${prefix}_supply_mode`, 'ats_bypass'),
      },
      'en',
    );
    await card.updateComplete;
    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('ATS');
  });

  it('Scenario 8: handles communication loss unavailable -> offline/unknown/N/A and recovers cleanly to running', async () => {
    const config = buildSrneManualConfig({
      inverter: {
        status_entity: 'sensor.srne_operating_status',
        supply_mode_type: 'enum_sensor',
        supply_entity: 'sensor.srne_supply_mode',
        alarm_active_entity: 'binary_sensor.srne_alarm',
      },
    });
    const unavailHass = buildSrneHass({
      status: 'Unavailable',
      soc: 'unavailable',
      supplyEntityId: 'sensor.srne_supply_mode',
      supplyState: 'unavailable',
    });

    const vmDown = buildViewModelFromConfig(config, unavailHass);
    expect(vmDown.inverterStatus).toBe('offline');
    expect(vmDown.supplyModeConfigured).toBe(true);
    expect(vmDown.supplyMode).toBe('unknown');

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = unavailHass;
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-soc-text')!.textContent).toBe('N/A');
    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('UNK');
    card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const downDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(downDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.textContent).toBe('Offline');
    expect(downDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.getAttribute('data-tone')).toBe('muted');
    card.closePopup();

    // Recovery
    card.hass = buildSrneHass({
      status: 'Inverter operation',
      soc: '82',
      supplyEntityId: 'sensor.srne_supply_mode',
      supplyState: 'inverter',
    });
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('.uif-soc-text')!.textContent).toBe('82%');
    expect(card.shadowRoot!.querySelector('.uif-hub-label')!.textContent).toBe('INV');
    card.shadowRoot!.querySelector('[data-hit-target="inverter"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const upDlg = card.shadowRoot!.querySelector('dialog.uif-popup-dialog')!;
    expect(upDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.textContent).toBe('Running');
    expect(upDlg.querySelector('[data-row-id="inv_status"] .uif-popup-val')!.getAttribute('data-tone')).toBe('ok');
    card.closePopup();
  });

  it('Scenario 9: preserves confirmed manual grid direction during SRNE operating status transitions when supply_mode_type is none', async () => {
    vi.useFakeTimers();
    const config = buildSrneManualConfig();

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig(config);
    card.hass = buildSrneHass({ status: 'Inverter operation', gridPower: '-300' });
    document.body.appendChild(card);
    await card.updateComplete;

    // Wait >4s import confirmation
    vi.advanceTimersByTime(4500);
    await card.updateComplete;

    card.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(
      card.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_direction"] .uif-popup-val')!.textContent,
    ).toBe('Imp (300 W)');
    expect(card.getViewModel()!.grid.direction).toBe('import');
    card.closePopup();

    // Operating status transitions through Utility operation -> Standby -> Initialization while import stays between exit(60) and enter(120)
    for (const nextStatus of ['Utility operation', 'Standby', 'Initialization']) {
      card.hass = buildSrneHass({ status: nextStatus, gridPower: '-90' });
      await card.updateComplete;
      expect(card.getViewModel()!.supplyMode).toBe('unknown');
      expect(card.getViewModel()!.grid.direction).toBe('import');
      card.shadowRoot!.querySelector('[data-hit-target="grid"]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(
        card.shadowRoot!.querySelector('dialog.uif-popup-dialog [data-row-id="grid_direction"] .uif-popup-val')!.textContent,
      ).toBe('Imp (90 W)');
      card.closePopup();
    }
  });

  it('Scenario 10: trims whitespace/mixed-case custom inverter_values and bypass_values while supplyModeType none ignores them and returns unknown', () => {
    const customHass = makeHass({
      'sensor.custom_supply': e('sensor.custom_supply', '  Custom Inv  '),
      'sensor.custom_byp': e('sensor.custom_byp', ' LINE BYPASS '),
    });

    expect(
      normalizeSupplyMode(customHass, {
        supplyModeType: 'enum_sensor',
        supplyEntity: 'sensor.custom_supply',
        inverterValues: [' custom inv '],
        bypassValues: [' line bypass '],
      }),
    ).toBe('inverter');

    expect(
      normalizeSupplyMode(customHass, {
        supplyModeType: 'enum_sensor',
        supplyEntity: 'sensor.custom_byp',
        inverterValues: [' custom inv '],
        bypassValues: [' line bypass '],
      }),
    ).toBe('ats_bypass');

    expect(
      normalizeSupplyMode(customHass, {
        supplyModeType: 'none',
        supplyEntity: 'sensor.custom_supply',
        inverterValues: [' custom inv '],
        bypassValues: [' line bypass '],
      }),
    ).toBe('unknown');
  });
});
