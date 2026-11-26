import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  registerCustomCard,
  UniversalInverterFlowCard,
  UniversalInverterFlowEditor,
  gridConfirmationRegistry,
  type HomeAssistant,
  type UniversalInverterFlowUserConfig,
} from '../../src/index';

function buildGridHass(gridRawState: string, overrides: Record<string, string> = {}): HomeAssistant {
  const states: HomeAssistant['states'] = {
    'sensor.pv': { entity_id: 'sensor.pv', state: '2000', attributes: { unit_of_measurement: 'W' } },
    'sensor.bat_soc': { entity_id: 'sensor.bat_soc', state: '75', attributes: { unit_of_measurement: '%' } },
    'sensor.bat_w': { entity_id: 'sensor.bat_w', state: '0', attributes: { unit_of_measurement: 'W' } },
    'sensor.custom_grid_net_power': {
      entity_id: 'sensor.custom_grid_net_power',
      state: gridRawState,
      attributes: { unit_of_measurement: 'W', device_class: 'power' },
    },
    'sensor.home_a': { entity_id: 'sensor.home_a', state: '800', attributes: { unit_of_measurement: 'W' } },
    'sensor.home_b': { entity_id: 'sensor.home_b', state: '850', attributes: { unit_of_measurement: 'W' } },
    'sensor.other_grid': { entity_id: 'sensor.other_grid', state: '-600', attributes: { unit_of_measurement: 'W' } },
  };
  for (const [k, v] of Object.entries(overrides)) {
    states[k] = { entity_id: k, state: v, attributes: { unit_of_measurement: 'W' } };
  }
  return { states, locale: { language: 'en' } };
}

function buildOwnerConfig(): UniversalInverterFlowUserConfig {
  return {
    type: 'custom:universal-inverter-flow',
    mode: 'manual',
    solar: { power_entity: 'sensor.pv' },
    battery: {
      soc_entity: 'sensor.bat_soc',
      power_mode: 'signed_positive_discharge',
      power_entity: 'sensor.bat_w',
    },
    grid: {
      power_mode: 'signed_negative_import',
      confirmation_mode: 'frontend_hysteresis',
      power_entity: 'sensor.custom_grid_net_power',
      hysteresis: {
        enter_w: 120,
        exit_w: 60,
        import_confirm_s: 4,
        export_confirm_s: 24,
      },
    },
    home: { power_entity: 'sensor.home_a' },
  };
}

describe('UF-04-R6A Authoritative Grid Confirmation Status Synchronization', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    registerCustomCard();
    gridConfirmationRegistry.clear();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    gridConfirmationRegistry.clear();
    vi.useRealTimers();
  });

  it('reproduces owner scenario (+420 W signed_negative_import): editor clears pending suffix after 24s with zero hass updates and zero config-changed events', async () => {
    const cfg = buildOwnerConfig();
    const hass = buildGridHass('420');

    const card = new UniversalInverterFlowCard();
    const editor = new UniversalInverterFlowEditor();
    const configChangedSpy = vi.fn();
    editor.addEventListener('config-changed', configChangedSpy);

    card.setConfig(cfg);
    card.hass = hass;
    editor.hass = hass;
    editor.setConfig(cfg);
    editor.expandSection('grid');
    document.body.append(card, editor);
    await Promise.all([card.updateComplete, editor.updateComplete]);

    // t = 0..23.999s -> card is idle, editor shows Pending confirmation 24s
    expect(card.getViewModel()?.grid.direction).toBe('idle');
    const pendingText = editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent!;
    expect(pendingText).toContain('420 W');
    expect(pendingText).toContain('Export');
    expect(pendingText).toContain('Pending confirmation 24s');

    vi.advanceTimersByTime(23_999);
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('idle');
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 24s');

    // t = 24.000s -> ZERO further hass updates or config edits
    vi.advanceTimersByTime(1);
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('export');
    expect(card.getViewModel()?.grid.flowPowerW).toBe(420);

    const confirmedText = editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent!;
    expect(confirmedText).toContain('420 W');
    expect(confirmedText).toContain('Export');
    expect(confirmedText).not.toContain('Pending confirmation');
    expect(configChangedSpy).not.toHaveBeenCalled();

    // Preserves confirmed export and active animation across unrelated configuration edit
    const svgMountsBefore = card.getPerformanceMetrics().svgMountCount;
    const edited = { ...cfg, home: { power_entity: 'sensor.home_b' }, appearance: { chevron_width_scale: 0.7 } };
    card.setConfig(edited);
    editor.setConfig(edited);
    await Promise.all([card.updateComplete, editor.updateComplete]);

    expect(card.getViewModel()?.grid.direction).toBe('export');
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).not.toContain('Pending confirmation');
    expect(card.getPerformanceMetrics().svgMountCount).toBe(svgMountsBefore);
    expect(configChangedSpy).not.toHaveBeenCalled();
  });

  it('synchronizes equivalent 4s import confirmation, cancellation, reversal, valid zero, missing, and unavailable states cleanly', async () => {
    const cfg = buildOwnerConfig();
    const card = new UniversalInverterFlowCard();
    const editor = new UniversalInverterFlowEditor();
    const configChangedSpy = vi.fn();
    editor.addEventListener('config-changed', configChangedSpy);

    // Import (-300 W under signed_negative_import)
    const impHass = buildGridHass('-300');
    card.setConfig(cfg);
    card.hass = impHass;
    editor.hass = impHass;
    editor.setConfig(cfg);
    editor.expandSection('grid');
    document.body.append(card, editor);
    await Promise.all([card.updateComplete, editor.updateComplete]);

    vi.advanceTimersByTime(3999);
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 4s');

    vi.advanceTimersByTime(1);
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('import');
    const impConfirmed = editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent!;
    expect(impConfirmed).toContain('-300 W');
    expect(impConfirmed).toContain('Import');
    expect(impConfirmed).not.toContain('Pending confirmation');

    // Reversal: import -> export candidate (+420 W) clears only after full 24s export confirmation
    const revHass = buildGridHass('420');
    card.hass = revHass;
    editor.hass = revHass;
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('import');
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 24s');

    // Unrelated edit mid-countdown must preserve pending reversal timer!
    vi.advanceTimersByTime(10_000);
    const homeEdit = { ...cfg, home: { power_entity: 'sensor.home_b' } };
    card.setConfig(homeEdit);
    editor.setConfig(homeEdit);
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('import');
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 24s');

    vi.advanceTimersByTime(14_000);
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('export');
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).not.toContain('Pending confirmation');

    // Valid zero power -> drops below exit_w -> Idle / Zero Export
    const zeroHass = buildGridHass('0');
    card.hass = zeroHass;
    editor.hass = zeroHass;
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(card.getViewModel()?.grid.direction).toBe('idle');
    const zeroPill = editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent!;
    expect(zeroPill).toContain('0 W');
    expect(zeroPill).toContain('Idle');
    expect(zeroPill).not.toContain('Pending confirmation');

    // Candidate cancellation before timer completes
    const cancelCandHass = buildGridHass('-280');
    card.hass = cancelCandHass;
    editor.hass = cancelCandHass;
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 4s');
    vi.advanceTimersByTime(2000);
    card.hass = zeroHass;
    editor.hass = zeroHass;
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).not.toContain('Pending confirmation');

    // Unavailable telemetry
    const unavailHass = buildGridHass('unavailable');
    card.hass = unavailHass;
    editor.hass = unavailHass;
    await Promise.all([card.updateComplete, editor.updateComplete]);
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Unavailable or invalid');

    // Missing entity config
    const noGridEntityCfg = { ...cfg, grid: { ...cfg.grid, power_entity: undefined } };
    card.setConfig(noGridEntityCfg);
    editor.setConfig(noGridEntityCfg);
    await editor.updateComplete;
    expect(editor.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Not configured');

    expect(configChangedSpy).not.toHaveBeenCalled();
  });

  it('prevents cross-instance state leakage and ensures editor contains zero independent state machines', async () => {
    const hass = buildGridHass('420');
    const cfgA = buildOwnerConfig();
    const cfgB: UniversalInverterFlowUserConfig = {
      ...buildOwnerConfig(),
      grid: {
        power_mode: 'signed_negative_import',
        confirmation_mode: 'frontend_hysteresis',
        power_entity: 'sensor.other_grid',
      },
    };

    const cardA = new UniversalInverterFlowCard();
    const editorA = new UniversalInverterFlowEditor();
    const cardB = new UniversalInverterFlowCard();
    const editorB = new UniversalInverterFlowEditor();

    cardA.setConfig(cfgA);
    cardA.hass = hass;
    editorA.hass = hass;
    editorA.setConfig(cfgA);
    editorA.expandSection('grid');

    cardB.setConfig(cfgB);
    cardB.hass = hass;
    editorB.hass = hass;
    editorB.setConfig(cfgB);
    editorB.expandSection('grid');

    document.body.append(cardA, editorA, cardB, editorB);
    await Promise.all([cardA.updateComplete, editorA.updateComplete, cardB.updateComplete, editorB.updateComplete]);

    // At t = 4s: B (importing -600 W) confirms Import while A (exporting 420 W, 24s delay) stays Pending!
    vi.advanceTimersByTime(4000);
    await Promise.all([cardA.updateComplete, editorA.updateComplete, cardB.updateComplete, editorB.updateComplete]);

    expect(cardB.getViewModel()?.grid.direction).toBe('import');
    expect(editorB.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).not.toContain('Pending confirmation');

    expect(cardA.getViewModel()?.grid.direction).toBe('idle');
    expect(editorA.shadowRoot!.querySelector('[data-testid="grid-live-pill"]')!.textContent).toContain('Pending confirmation 24s');

    // Static architecture assertion: src/editor/* must NOT instantiate ManualGridStateMachine
    const editorSources = (
      import.meta as unknown as {
        glob: (pattern: string, opts: { eager: boolean; query: string; import: string }) => Record<string, string>;
      }
    ).glob('../../src/editor/**/*.ts', { eager: true, query: '?raw', import: 'default' });
    for (const [filePath, src] of Object.entries(editorSources)) {
      expect(src, `${filePath} must not create a second confirmation state machine`).not.toContain('ManualGridStateMachine');
    }
  });
});
