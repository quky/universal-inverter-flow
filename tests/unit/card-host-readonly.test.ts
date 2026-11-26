import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  UniversalInverterFlowCard,
  UniversalInverterFlowEditor,
  registerCustomCard,
} from '../../src/index';
import type { HomeAssistant } from '../../src/types/hass';

describe('Custom Card Host, Registration & Read-Only Invariant', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    registerCustomCard();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('registers custom element and window.customCards entry without duplicates', () => {
    expect(customElements.get('universal-inverter-flow')).toBe(UniversalInverterFlowCard);
    registerCustomCard();
    const matches = (window.customCards ?? []).filter(
      (c) => c.type === 'universal-inverter-flow',
    );
    expect(matches).toHaveLength(1);
    expect(matches[0].preview).toBe(true);
  });

  it('builds smart getStubConfig depending on adapter discovery', () => {
    const emptyStub = UniversalInverterFlowCard.getStubConfig(undefined);
    expect(emptyStub.type).toBe('custom:universal-inverter-flow');
    expect(emptyStub.mode).toBe('manual');
    expect((emptyStub.appearance as { show_flow_centerline: boolean }).show_flow_centerline).toBe(false);

    const withAdapter: HomeAssistant = {
      states: {
        'sensor.uf_anenji_main_pv_power': {
          entity_id: 'sensor.uf_anenji_main_pv_power',
          state: '450',
          attributes: { unit_of_measurement: 'W' },
        },
      },
    };
    const adapterStub = UniversalInverterFlowCard.getStubConfig(withAdapter);
    expect(adapterStub.mode).toBe('adapter');
    expect(adapterStub.adapter_instance).toBe('uf_anenji_main');
  });

  it('confirms manual grid plateau autonomously on host element and cleans up on disconnect', async () => {
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.pv' },
      battery: {
        soc_entity: 'sensor.soc',
        power_mode: 'signed_positive_discharge',
        power_entity: 'sensor.bat',
      },
      grid: {
        power_mode: 'signed_negative_import',
        power_entity: 'sensor.grid',
        confirmation_mode: 'frontend_hysteresis',
      },
      home: { power_entity: 'sensor.home' },
    });
    document.body.appendChild(card);

    card.hass = {
      states: {
        'sensor.pv': { entity_id: 'sensor.pv', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.soc': { entity_id: 'sensor.soc', state: '50', attributes: { unit_of_measurement: '%' } },
        'sensor.bat': { entity_id: 'sensor.bat', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.grid': { entity_id: 'sensor.grid', state: '-400', attributes: { unit_of_measurement: 'W' } },
        'sensor.home': { entity_id: 'sensor.home', state: '400', attributes: { unit_of_measurement: 'W' } },
      },
    };
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('idle');

    // Plateau completes without any further hass updates
    vi.advanceTimersByTime(4000);
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('import');
    expect(card.getViewModel()?.grid.flowPowerW).toBe(400);

    // Disconnecting cleans up internal state machine safely
    card.remove();
    expect(card.getCardSize()).toBe(7);
  });

  it('handles partial draft config cleanly and emits only permitted read-only hass-more-info events', async () => {
    const card = new UniversalInverterFlowCard();
    card.setConfig({ type: 'custom:universal-inverter-flow', mode: 'manual' });
    document.body.appendChild(card);
    await card.updateComplete;

    const events: string[] = [];
    card.addEventListener('hass-more-info', (ev) => {
      events.push((ev as CustomEvent<{ entityId: string }>).detail.entityId);
    });
    card.dispatchMoreInfo('sensor.uf_anenji_main_pv_power');
    expect(events).toEqual(['sensor.uf_anenji_main_pv_power']);
  });

  it('verifies statically that zero source files invoke hass.callService', () => {
    const rawModules = (
      import.meta as unknown as {
        glob: (pattern: string, opts: { query: string; import: string; eager: boolean }) => Record<string, string>;
      }
    ).glob('../../src/**/*.ts', {
      query: '?raw',
      import: 'default',
      eager: true,
    });
    const entries = Object.entries(rawModules);
    expect(entries.length).toBeGreaterThan(10);
    for (const [, text] of entries) {
      expect(text).not.toMatch(/\bcallService\s*\(/);
    }
  });

  it('preserves confirmed grid direction and pending confirmation timer across unrelated setConfig edits, resetting only on grid/safety changes', async () => {
    const card = new UniversalInverterFlowCard();
    const baseHass: HomeAssistant = {
      states: {
        'sensor.pv': { entity_id: 'sensor.pv', state: '1800', attributes: { unit_of_measurement: 'W' } },
        'sensor.bat': { entity_id: 'sensor.bat', state: '0', attributes: { unit_of_measurement: 'W' } },
        'sensor.soc': { entity_id: 'sensor.soc', state: '80', attributes: { unit_of_measurement: '%' } },
        'sensor.grid_net': { entity_id: 'sensor.grid_net', state: '-420', attributes: { unit_of_measurement: 'W' } },
        'sensor.home_a': { entity_id: 'sensor.home_a', state: '900', attributes: { unit_of_measurement: 'W' } },
        'sensor.home_b': { entity_id: 'sensor.home_b', state: '950', attributes: { unit_of_measurement: 'W' } },
      },
    };
    const baseCfg = {
      type: 'custom:universal-inverter-flow',
      mode: 'manual' as const,
      solar: { power_entity: 'sensor.pv' },
      battery: { soc_entity: 'sensor.soc', power_mode: 'signed_positive_discharge' as const, power_entity: 'sensor.bat' },
      grid: { power_mode: 'signed_positive_import' as const, confirmation_mode: 'frontend_hysteresis' as const, power_entity: 'sensor.grid_net' },
    };

    card.setConfig(baseCfg);
    card.hass = baseHass;
    document.body.appendChild(card);
    await card.updateComplete;

    // 10s into 24s export confirmation: unrelated home mapping must preserve in-flight timer!
    vi.advanceTimersByTime(10_000);
    expect(card.getViewModel()?.grid.direction).toBe('idle');
    card.setConfig({ ...baseCfg, home: { power_entity: 'sensor.home_a' } });
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('idle');

    // Advancing the remaining 14s confirms export smoothly on original schedule
    vi.advanceTimersByTime(14_100);
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('export');
    expect(card.getViewModel()?.grid.flowPowerW).toBe(420);

    // Another unrelated edit (changing home entity + chevron width) must keep confirmed 420 W export
    card.setConfig({
      ...baseCfg,
      home: { power_entity: 'sensor.home_b' },
      appearance: { chevron_width_scale: 0.75 },
    });
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('export');
    expect(card.getViewModel()?.grid.flowPowerW).toBe(420);

    // Relevant change (switching hysteresis threshold) MUST reset state machine cleanly
    card.setConfig({
      ...baseCfg,
      home: { power_entity: 'sensor.home_b' },
      grid: {
        ...baseCfg.grid,
        hysteresis: { enter_w: 150, exit_w: 60, import_confirm_s: 4, export_confirm_s: 24 },
      },
    });
    await card.updateComplete;
    expect(card.getViewModel()?.grid.direction).toBe('idle');
  });

  it('UF-04-R7B: exposes responsive square defaults via getGridOptions/CSS while preserving explicit user grid_options and multi-instance isolation', async () => {
    const cardA = new UniversalInverterFlowCard();
    const cardB = new UniversalInverterFlowCard();

    expect(cardA.getGridOptions()).toEqual({
      columns: 12,
      min_columns: 4,
      max_columns: 12,
      rows: 'auto',
      min_rows: 4,
    });
    expect(cardB.getGridOptions()).toEqual(cardA.getGridOptions());
    expect(cardA.getCardSize()).toBe(7);

    // getStubConfig must not hardcode grid_options so Home Assistant applies getGridOptions() dynamically
    const stub = UniversalInverterFlowCard.getStubConfig(undefined);
    expect((stub as Record<string, unknown>).grid_options).toBeUndefined();

    // Host & ha-card stylesheet enforces fluid 1:1 aspect-ratio without fixed 420px / 92vw constraints
    const cssText = UniversalInverterFlowCard.styles.cssText;
    expect(cssText).toContain('aspect-ratio: 1 / 1');
    expect(cssText).not.toContain('max-width: 420px');
    expect(cssText).not.toContain('height: min(420px, 92vw)');

    // Explicit user-defined grid_options are preserved untouched across card & editor config round-trips
    const userCfg = {
      type: 'custom:universal-inverter-flow',
      mode: 'adapter' as const,
      adapter_instance: 'uf_anenji_main',
      grid_options: { columns: 8, rows: 5 },
    };
    cardA.setConfig(userCfg);
    cardB.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    document.body.append(cardA, cardB);
    await Promise.all([cardA.updateComplete, cardB.updateComplete]);

    const editor = new UniversalInverterFlowEditor();
    editor.setConfig(userCfg);
    document.body.appendChild(editor);
    await editor.updateComplete;

    const emitted: Array<Record<string, unknown>> = [];
    editor.addEventListener('config-changed', (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: Record<string, unknown> }>).detail.config);
    });
    const titleInput = editor.shadowRoot!.querySelector<HTMLInputElement>('input[data-config-path="title"]')!;
    titleInput.value = 'Garage Inverter';
    titleInput.dispatchEvent(new Event('change'));
    await editor.updateComplete;

    expect(emitted).toHaveLength(1);
    expect(emitted[0].grid_options).toEqual({ columns: 8, rows: 5 });
    expect(cardA.getGridOptions().rows).toBe('auto');
  });
});
