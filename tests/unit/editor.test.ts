import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  registerCustomCard,
  UniversalInverterFlowCard,
  UniversalInverterFlowEditor,
  EDITOR_TAG,
  validateAndNormalizeConfig,
  switchConfigMode,
  setAtPath,
  deepClone,
  collectDomainEntities,
  detectHaPickerCapabilities,
  ensureHaCardHelpersLoaded,
  type HomeAssistant,
  type UniversalInverterFlowUserConfig,
} from '../../src/index';

function buildMockHass(overrides: Record<string, { state: string; attributes?: Record<string, unknown> }> = {}): HomeAssistant {
  const states: HomeAssistant['states'] = {
    // Generic discovered universal adapter instance (non-Anenji name to ensure zero hardcoding)
    'sensor.uf_site_a_pv_power': { entity_id: 'sensor.uf_site_a_pv_power', state: '2450', attributes: { unit_of_measurement: 'W', device_class: 'power', friendly_name: 'Site A PV Power' } },
    'sensor.uf_site_a_pv_voltage': { entity_id: 'sensor.uf_site_a_pv_voltage', state: '312', attributes: { unit_of_measurement: 'V', device_class: 'voltage' } },
    'sensor.uf_site_a_pv1_power': { entity_id: 'sensor.uf_site_a_pv1_power', state: '1300', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_pv1_voltage': { entity_id: 'sensor.uf_site_a_pv1_voltage', state: '310', attributes: { unit_of_measurement: 'V' } },
    'sensor.uf_site_a_pv1_current': { entity_id: 'sensor.uf_site_a_pv1_current', state: '4.2', attributes: { unit_of_measurement: 'A' } },
    'sensor.uf_site_a_pv2_power': { entity_id: 'sensor.uf_site_a_pv2_power', state: '1150', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_pv2_voltage': { entity_id: 'sensor.uf_site_a_pv2_voltage', state: '312', attributes: { unit_of_measurement: 'V' } },
    'sensor.uf_site_a_pv2_current': { entity_id: 'sensor.uf_site_a_pv2_current', state: '3.7', attributes: { unit_of_measurement: 'A' } },
    'sensor.uf_site_a_battery_power': { entity_id: 'sensor.uf_site_a_battery_power', state: '-620', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_battery_voltage': { entity_id: 'sensor.uf_site_a_battery_voltage', state: '52.8', attributes: { unit_of_measurement: 'V' } },
    'sensor.uf_site_a_battery_soc': { entity_id: 'sensor.uf_site_a_battery_soc', state: '81', attributes: { unit_of_measurement: '%' } },
    'sensor.uf_site_a_battery_current': { entity_id: 'sensor.uf_site_a_battery_current', state: '-11.7', attributes: { unit_of_measurement: 'A' } },
    'sensor.uf_site_a_grid_import_power': { entity_id: 'sensor.uf_site_a_grid_import_power', state: '0', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_grid_export_power': { entity_id: 'sensor.uf_site_a_grid_export_power', state: '310', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_grid_flow_direction': { entity_id: 'sensor.uf_site_a_grid_flow_direction', state: 'Exporting', attributes: {} },
    'sensor.uf_site_a_grid_flow_power': { entity_id: 'sensor.uf_site_a_grid_flow_power', state: '310', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_home_power': { entity_id: 'sensor.uf_site_a_home_power', state: '1520', attributes: { unit_of_measurement: 'W' } },
    'sensor.uf_site_a_ac_voltage': { entity_id: 'sensor.uf_site_a_ac_voltage', state: '230', attributes: { unit_of_measurement: 'V' } },
    'sensor.uf_site_a_supply_mode': { entity_id: 'sensor.uf_site_a_supply_mode', state: 'Solar + Battery', attributes: {} },
    'sensor.uf_site_a_inverter_status': { entity_id: 'sensor.uf_site_a_inverter_status', state: 'Normal', attributes: {} },
    'binary_sensor.uf_site_a_alarm_active': { entity_id: 'binary_sensor.uf_site_a_alarm_active', state: 'off', attributes: {} },
    'sensor.uf_site_a_alarm_summary': { entity_id: 'sensor.uf_site_a_alarm_summary', state: 'OK', attributes: {} },

    // Raw manual entities (deliberately including one WITHOUT device_class)
    'sensor.custom_solar_total': { entity_id: 'sensor.custom_solar_total', state: '1850', attributes: { unit_of_measurement: 'W', friendly_name: 'Custom Solar Total' } },
    'sensor.custom_pv_voltage': { entity_id: 'sensor.custom_pv_voltage', state: '298', attributes: { unit_of_measurement: 'V', friendly_name: 'Custom PV Voltage' } },
    'sensor.custom_battery_soc': { entity_id: 'sensor.custom_battery_soc', state: '74', attributes: { unit_of_measurement: '%', friendly_name: 'Custom Battery SOC' } },
    'sensor.custom_battery_power': { entity_id: 'sensor.custom_battery_power', state: '-450', attributes: { unit_of_measurement: 'W', friendly_name: 'Custom Battery Power' } },
    'sensor.custom_grid_power': { entity_id: 'sensor.custom_grid_power', state: '420', attributes: { unit_of_measurement: 'W', friendly_name: 'Custom Grid Power' } },
    'sensor.custom_home_power': { entity_id: 'sensor.custom_home_power', state: '1650', attributes: { unit_of_measurement: 'W', friendly_name: 'Custom Home Power' } },
    'binary_sensor.custom_alarm': { entity_id: 'binary_sensor.custom_alarm', state: 'off', attributes: { friendly_name: 'Custom Inverter Alarm' } },
    'sensor.offline_sensor': { entity_id: 'sensor.offline_sensor', state: 'unavailable', attributes: { friendly_name: 'Offline Test Sensor' } },
  };

  for (const [eid, spec] of Object.entries(overrides)) {
    states[eid] = {
      entity_id: eid,
      state: spec.state,
      attributes: spec.attributes ?? {},
    };
  }

  return {
    states,
    locale: { language: 'en' },
  };
}

describe('UF-04-R5 UniversalInverterFlowEditor', () => {
  beforeEach(() => {
    registerCustomCard();
    document.body.innerHTML = '';
  });

  it('exposes getConfigElement, getStubConfig, and registers editor element', () => {
    const el = UniversalInverterFlowCard.getConfigElement();
    expect(el).toBeInstanceOf(UniversalInverterFlowEditor);
    expect(el.tagName.toLowerCase()).toBe(EDITOR_TAG);

    const stubWithAdapter = UniversalInverterFlowCard.getStubConfig(buildMockHass());
    expect(stubWithAdapter.mode).toBe('adapter');
    expect(stubWithAdapter.adapter_instance).toBe('uf_site_a');

    const stubManual = UniversalInverterFlowCard.getStubConfig({ states: {} });
    expect(stubManual.mode).toBe('manual');
    expect(stubManual.grid?.confirmation_mode).toBe('frontend_hysteresis');
  });

  it('renders all 8 collapsible sections and enforces keyboard/ARIA accordion state', async () => {
    const editor = UniversalInverterFlowCard.getConfigElement() as UniversalInverterFlowEditor;
    editor.hass = buildMockHass();
    editor.setConfig({ type: 'custom:universal-inverter-flow', mode: 'manual' });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const toggles = editor.shadowRoot!.querySelectorAll<HTMLButtonElement>('[data-section-toggle]');
    expect(toggles.length).toBe(8);
    expect(Array.from(toggles).map((b) => b.getAttribute('data-section-toggle'))).toEqual([
      'general',
      'solar',
      'battery',
      'grid',
      'home',
      'inverter',
      'appearance',
      'advanced',
    ]);

    expect(toggles[0]!.getAttribute('aria-expanded')).toBe('true');
    toggles[2]!.click(); // Battery
    await editor.updateComplete;
    expect(toggles[2]!.getAttribute('aria-expanded')).toBe('true');
  });

  it('discovers generic adapters dynamically and switches modes without wiping user work or unknown YAML keys', async () => {
    const editor = new UniversalInverterFlowEditor();
    const hass = buildMockHass();
    editor.hass = hass;

    const initialConfig: UniversalInverterFlowUserConfig = {
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      custom_note: 'preserve-me',
      card_mod: { style: 'ha-card { border-radius: 14px; }' },
      solar: { power_entity: 'sensor.custom_solar_total' },
      battery: { power_mode: 'signed_positive_discharge', power_entity: 'sensor.custom_battery_power' },
      appearance: { chevron_width_scale: 0.6, show_flow_centerline: false, popup_mode: 'builtin' },
    };
    const frozenSnapshot = deepClone(initialConfig);

    editor.setConfig(initialConfig);
    document.body.appendChild(editor);
    await editor.updateComplete;

    const emitted: UniversalInverterFlowUserConfig[] = [];
    editor.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
    });

    // Updating hass telemetry MUST NOT emit config-changed loops
    editor.hass = buildMockHass({ 'sensor.custom_solar_total': { state: '2100', attributes: { unit_of_measurement: 'W' } } });
    await editor.updateComplete;
    expect(emitted.length).toBe(0);

    // Switch to Adapter mode
    const modeSelect = editor.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="mode"]')!;
    modeSelect.value = 'adapter';
    modeSelect.dispatchEvent(new Event('change'));
    await editor.updateComplete;

    expect(emitted.length).toBe(1);
    expect(emitted[0]!.mode).toBe('adapter');
    expect(emitted[0]!.adapter_instance).toBe('uf_site_a');
    expect(emitted[0]!.solar?.power_entity).toBe('sensor.custom_solar_total');
    expect((emitted[0] as Record<string, unknown>).custom_note).toBe('preserve-me');
    expect((emitted[0] as Record<string, unknown>).card_mod).toEqual({ style: 'ha-card { border-radius: 14px; }' });

    // Input config reference remains completely unmutated
    expect(initialConfig).toEqual(frozenSnapshot);
  });

  it('filters pickers by domain only (preserving sensors without device_class) and preserves unavailable entities', async () => {
    const hass = buildMockHass();
    const entities = collectDomainEntities(hass, ['sensor'], 'sensor.ghost_missing_entity');
    expect(entities.some((e) => e.entityId === 'sensor.custom_solar_total')).toBe(true);
    expect(entities.some((e) => e.entityId === 'sensor.ghost_missing_entity' && e.missingFromHass)).toBe(true);

    const editor = new UniversalInverterFlowEditor();
    editor.hass = hass;
    editor.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.ghost_missing_entity' },
    });
    editor.expandSection('solar');
    document.body.appendChild(editor);
    await editor.updateComplete;

    expect(editor.shadowRoot!.querySelector('[data-entity-warning="solar_power"]')).not.toBeNull();
    expect(editor.getConfig().solar?.power_entity).toBe('sensor.ghost_missing_entity');

    // Clear selection explicitly via clear button
    const emitted: UniversalInverterFlowUserConfig[] = [];
    editor.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
    });
    const clearBtn = editor.shadowRoot!.querySelector<HTMLButtonElement>('[data-clear-key="solar_power"]')!;
    clearBtn.click();
    await editor.updateComplete;
    expect(emitted.at(-1)!.solar?.power_entity).toBeUndefined();
  });

  it('displays live battery sign interpretation and prevents grid double confirmation', async () => {
    const editor = new UniversalInverterFlowEditor();
    editor.hass = buildMockHass();
    editor.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      battery: {
        soc_entity: 'sensor.custom_battery_soc',
        power_mode: 'signed_positive_discharge',
        power_entity: 'sensor.custom_battery_power', // -450 W -> Charging
      },
      grid: {
        power_mode: 'backend_confirmed',
        confirmation_mode: 'frontend_hysteresis', // conflict to detect + fix
        direction_entity: 'sensor.uf_site_a_grid_flow_direction',
        power_entity: 'sensor.uf_site_a_grid_flow_power',
      },
    });
    editor.expandSection('battery');
    document.body.appendChild(editor);
    await editor.updateComplete;

    const batPill = editor.shadowRoot!.querySelector('[data-testid="battery-live-pill"]')!.textContent!;
    expect(batPill).toContain('-450 W');
    expect(batPill).toContain('Charging');

    editor.expandSection('grid');
    await editor.updateComplete;
    const conflictBanner = editor.shadowRoot!.querySelector('[data-testid="double-confirm-warning"]');
    expect(conflictBanner).not.toBeNull();
    // Frontend hysteresis thresholds must be hidden when power_mode is backend_confirmed
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-hysteresis-controls"]')).toBeNull();

    const emitted: UniversalInverterFlowUserConfig[] = [];
    editor.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
    });
    editor.shadowRoot!.querySelector<HTMLButtonElement>('[data-action="fix-backend-confirmation"]')!.click();
    await editor.updateComplete;
    expect(emitted.at(-1)!.grid?.confirmation_mode).toBe('backend_entity');
    expect(validateAndNormalizeConfig(emitted.at(-1)!).valid).toBe(true);
  });

  it('handles asynchronous native ha-selector / loadCardHelpers gracefully and translates into Spanish', async () => {
    const loadMock = vi.fn(async () => {
      if (!customElements.get('ha-selector-test-unused')) {
        // simulate helper load without polluting ha-selector globally unless needed
      }
    });
    (window as unknown as { loadCardHelpers?: () => Promise<void> }).loadCardHelpers = loadMock;
    const caps = await ensureHaCardHelpersLoaded();
    expect(loadMock).toHaveBeenCalled();
    expect(['fallback', 'ha-selector', 'ha-entity-picker']).toContain(caps.mode);
    expect(detectHaPickerCapabilities().mode).toBe(caps.mode);
    delete (window as unknown as { loadCardHelpers?: () => Promise<void> }).loadCardHelpers;

    const edA = new UniversalInverterFlowEditor();
    const edB = new UniversalInverterFlowEditor();
    edA.hass = buildMockHass();
    edB.hass = buildMockHass();
    edA.setConfig({ type: 'custom:universal-inverter-flow', mode: 'manual', language: 'es' });
    edB.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', language: 'en' });
    document.body.append(edA, edB);
    await Promise.all([edA.updateComplete, edB.updateComplete]);

    expect(edA.shadowRoot!.querySelector('[data-locale="es"]')).not.toBeNull();
    expect(edA.shadowRoot!.querySelector('[data-section-toggle="battery"]')!.textContent).toContain('Batería');
    expect(edB.shadowRoot!.querySelector('[data-locale="en"]')).not.toBeNull();
    expect(edB.shadowRoot!.querySelector('[data-section-toggle="battery"]')!.textContent).toContain('Battery');

    // Pure immutability helpers test
    const base = { type: 'custom:universal-inverter-flow', mode: 'manual' as const, extra: 42 };
    const updated = setAtPath(base, ['appearance', 'chevron_width_scale'], 0.75);
    expect(base).toEqual({ type: 'custom:universal-inverter-flow', mode: 'manual', extra: 42 });
    expect((updated as Record<string, unknown>).extra).toBe(42);
    const switched = switchConfigMode(updated, 'adapter', 'uf_site_a');
    expect(switched.mode).toBe('adapter');
    expect(switched.adapter_instance).toBe('uf_site_a');
  });

  it('contains zero callService calls and zero external runtime imports in src/editor', async () => {
    const sources = (
      import.meta as unknown as {
        glob: (pattern: string, opts: { eager: boolean; query: string; import: string }) => Record<string, string>;
      }
    ).glob('../../src/editor/**/*.ts', {
      eager: true,
      query: '?raw',
      import: 'default',
    });

    const files = Object.keys(sources);
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const [filePath, content] of Object.entries(sources)) {
      expect(content, `${filePath} must not call callService`).not.toMatch(/callService\s*\(/);
      expect(content, `${filePath} must not hardcode uf_anenji_main`).not.toContain('uf_anenji_main');
      expect(content, `${filePath} must not import external HTTP URLs`).not.toMatch(/from\s+['"]https?:/);
    }
  });

  it('UF-04-R6: leaves battery sign convention unselected initially, prioritizes compatible entities without hiding unannotated sensors, and distinguishes missing/unavailable/pending grid states', async () => {
    const hass = buildMockHass({
      'sensor.alpha_temperature': { state: '31', attributes: { unit_of_measurement: '°C', device_class: 'temperature', friendly_name: 'Alpha Ambient' } },
      'sensor.zebra_power': { state: '900', attributes: { unit_of_measurement: 'W', device_class: 'power', friendly_name: 'Zebra Power' } },
      'sensor.bare_sensor_no_meta': { state: '555', attributes: { friendly_name: 'Bare Metadata-less Sensor' } },
    });

    // Prioritization check: Zebra Power (unit W / device_class power) ranks BEFORE Alpha Ambient (C / temp), while Bare Metadata-less stays present
    const powerList = collectDomainEntities(hass, ['sensor'], undefined, 'power');
    const idxZebra = powerList.findIndex((e) => e.entityId === 'sensor.zebra_power');
    const idxAlpha = powerList.findIndex((e) => e.entityId === 'sensor.alpha_temperature');
    const idxBare = powerList.findIndex((e) => e.entityId === 'sensor.bare_sensor_no_meta');
    expect(idxZebra).toBeGreaterThanOrEqual(0);
    expect(idxBare).toBeGreaterThanOrEqual(0);
    expect(idxZebra).toBeLessThan(idxAlpha);

    // Unselected battery sign convention placeholder & friendly warnings
    const editor = new UniversalInverterFlowEditor();
    editor.hass = hass;
    editor.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
    });
    editor.expandSection('battery');
    document.body.appendChild(editor);
    await editor.updateComplete;

    const signSel = editor.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="battery.power_mode"]')!;
    expect(signSel.value).toBe('');
    expect(editor.shadowRoot!.querySelector('[data-testid="battery-live-pill"]')!.textContent).toContain('Not configured');
    expect(editor.shadowRoot!.querySelector('[data-testid="validation-banner"]')!.textContent).toContain('Select a total solar power entity.');

    // Missing vs pending vs valid-zero grid telemetry distinction
    editor.expandSection('grid');
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Not configured');

    editor.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      grid: { power_mode: 'signed_negative_import', power_entity: 'sensor.offline_sensor' },
    });
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Unavailable or invalid');

    editor.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      grid: { power_mode: 'signed_positive_import', confirmation_mode: 'frontend_hysteresis', power_entity: 'sensor.custom_grid_power' },
    });
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation');

    // Appearance safety note
    editor.expandSection('appearance');
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="appearance-safety-note"]')!.textContent).toContain('never modify inverter operating limits');
  });

  it('UF-04-R7A: enforces exclusive accordion across all 8 sections, preserves open section on live ticks/edits, and emits zero config-changed on toggle', async () => {
    const editor = new UniversalInverterFlowEditor();
    editor.hass = buildMockHass();
    editor.setConfig({ type: 'custom:universal-inverter-flow', mode: 'manual' });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const emitted: UniversalInverterFlowUserConfig[] = [];
    editor.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
    });

    const getExpandedIds = () =>
      Array.from(editor.shadowRoot!.querySelectorAll<HTMLButtonElement>('[data-section-toggle]'))
        .filter((btn) => btn.getAttribute('aria-expanded') === 'true')
        .map((btn) => btn.getAttribute('data-section-toggle'));

    expect(getExpandedIds()).toEqual(['general']);

    // Opening every subsequent section closes the previous one
    const sections = ['solar', 'battery', 'grid', 'home', 'inverter', 'appearance', 'advanced'] as const;
    for (const sec of sections) {
      editor.shadowRoot!.querySelector<HTMLButtonElement>(`[data-section-toggle="${sec}"]`)!.click();
      await editor.updateComplete;
      expect(getExpandedIds()).toEqual([sec]);
    }

    // Live hass tick preserves open section ('advanced')
    editor.hass = buildMockHass({ 'sensor.custom_solar_total': { state: '2500', attributes: { unit_of_measurement: 'W' } } });
    await editor.updateComplete;
    expect(getExpandedIds()).toEqual(['advanced']);

    // Manual edit while 'grid' is open preserves open section ('grid')
    editor.shadowRoot!.querySelector<HTMLButtonElement>('[data-section-toggle="grid"]')!.click();
    await editor.updateComplete;
    expect(getExpandedIds()).toEqual(['grid']);

    expect(emitted.length).toBe(0);
    editor.setConfig({ type: 'custom:universal-inverter-flow', mode: 'manual', title: 'Updated' });
    await editor.updateComplete;
    expect(getExpandedIds()).toEqual(['grid']);

    // Clicking the currently open section closes it manually (0 open)
    editor.shadowRoot!.querySelector<HTMLButtonElement>('[data-section-toggle="grid"]')!.click();
    await editor.updateComplete;
    expect(getExpandedIds()).toEqual([]);
    expect(emitted.length).toBe(0);
  });

  it('UF-04-R7A: resolves Adapter Mode topology consistently between YAML, ac_voltage attributes, General editor, and Grid popup without silent mutation', async () => {
    const hass = buildMockHass({
      'sensor.uf_site_a_ac_voltage': {
        state: '240.0',
        attributes: { phase_topology: 'split_phase', ac_voltage_reference: 'l_l', unit_of_measurement: 'V' },
      },
    });

    // Case 1: Adapter Mode with explicit grid.topology in YAML overrides or preserves split_phase cleanly even if attribute differs
    const hassSingleAttr = buildMockHass({
      'sensor.uf_site_a_ac_voltage': {
        state: '240.0',
        attributes: { phase_topology: 'single_phase', ac_voltage_reference: 'l_n', unit_of_measurement: 'V' },
      },
    });
    const edYaml = new UniversalInverterFlowEditor();
    edYaml.hass = hassSingleAttr;
    const yamlCfg: UniversalInverterFlowUserConfig = {
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_site_a',
      grid: { topology: 'split_phase', ac_voltage_reference: 'l_l' },
    };
    edYaml.setConfig(yamlCfg);
    document.body.appendChild(edYaml);
    await edYaml.updateComplete;

    const topSelYaml = edYaml.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="grid.topology"]')!;
    const refSelYaml = edYaml.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="grid.ac_voltage_reference"]')!;
    expect(topSelYaml.value).toBe('split_phase');
    expect(refSelYaml.value).toBe('l_l');

    const cardYaml = new UniversalInverterFlowCard();
    cardYaml.setConfig(yamlCfg);
    cardYaml.hass = hassSingleAttr;
    expect(cardYaml.getViewModel()!.diagnostics.grid.topology).toBe('split_phase');
    expect(cardYaml.getViewModel()!.diagnostics.grid.acVoltageReference).toBe('l_l');

    // Case 2: Adapter Mode without grid.topology reflects live attribute phase_topology without silently mutating saved config
    const edAttr = new UniversalInverterFlowEditor();
    edAttr.hass = hass;
    const cleanCfg: UniversalInverterFlowUserConfig = {
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_site_a',
    };
    const emitted: UniversalInverterFlowUserConfig[] = [];
    edAttr.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: UniversalInverterFlowUserConfig }>).detail.config);
    });
    edAttr.setConfig(cleanCfg);
    document.body.appendChild(edAttr);
    await edAttr.updateComplete;

    const topSelAttr = edAttr.shadowRoot!.querySelector<HTMLSelectElement>('select[data-config-path="grid.topology"]')!;
    expect(topSelAttr.value).toBe('split_phase');
    expect(edAttr.getConfig().grid?.topology).toBeUndefined();
    expect(emitted).toHaveLength(0);
  });
});
