import { afterEach, describe, expect, it, vi } from 'vitest';
import { UniversalInverterFlowCard, registerCustomCard } from '../../src/index';
import { CHEVRON_UNIT_PATH, buildChevronPath } from '../../src/svg/chevron-shape';
import { CHANNEL_LUTS, SVG_CONSTANTS, sampleCurveAtFraction } from '../../src/svg/geometry';
import type { HomeAssistant } from '../../src/types/hass';

function buildFullAdapterHass(overrides: Record<string, string> = {}): HomeAssistant {
  const base: Record<string, { state: string; attrs?: Record<string, unknown> }> = {
    'sensor.uf_anenji_main_pv_power': { state: '1248', attrs: { unit_of_measurement: 'W' } },
    'sensor.uf_anenji_main_pv_voltage': { state: '287.4', attrs: { unit_of_measurement: 'V' } },
    'sensor.uf_anenji_main_grid_import_power': { state: '0', attrs: { unit_of_measurement: 'W' } },
    'sensor.uf_anenji_main_grid_export_power': { state: '0', attrs: { unit_of_measurement: 'W', export_supported: true } },
    'sensor.uf_anenji_main_grid_flow_direction': { state: 'idle' },
    'sensor.uf_anenji_main_grid_flow_power': { state: '0', attrs: { unit_of_measurement: 'W' } },
    'sensor.uf_anenji_main_battery_power': { state: '-900', attrs: { unit_of_measurement: 'W' } },
    'sensor.uf_anenji_main_battery_voltage': { state: '52.8', attrs: { unit_of_measurement: 'V' } },
    'sensor.uf_anenji_main_battery_soc': { state: '68', attrs: { unit_of_measurement: '%' } },
    'sensor.uf_anenji_main_home_power': { state: '310', attrs: { unit_of_measurement: 'W' } },
    'sensor.uf_anenji_main_ac_voltage': { state: '120.4', attrs: { unit_of_measurement: 'V', phase_topology: 'single_phase' } },
    'sensor.uf_anenji_main_supply_mode': { state: 'inverter' },
    'sensor.uf_anenji_main_inverter_status': { state: 'running' },
    'binary_sensor.uf_anenji_main_alarm_active': { state: 'off' },
  };
  for (const [k, v] of Object.entries(overrides)) {
    base[k] = { ...(base[k] ?? {}), state: v };
  }
  const states: HomeAssistant['states'] = {};
  for (const [eid, spec] of Object.entries(base)) {
    states[eid] = { entity_id: eid, state: spec.state, attributes: spec.attrs ?? {} };
  }
  return { states, locale: { language: 'en' } };
}

describe('SVG Geometry, Native Chevrons & Persistent Renderer', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('guarantees exact (0,0) vertical symmetry of CHEVRON_UNIT_PATH and LUT forward/reverse duality', () => {
    const tokens = CHEVRON_UNIT_PATH.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
    const ys: number[] = [];
    for (let i = 1; i < tokens.length; i += 2) {
      ys.push(tokens[i]);
    }
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    expect(minY).toBe(-0.5);
    expect(maxY).toBe(0.5);
    expect((minY + maxY) / 2).toBe(0);

    for (const ch of ['pv', 'grid', 'battery', 'home'] as const) {
      expect(CHANNEL_LUTS[ch].totalLength).toBeGreaterThan(25);
      const fwd = sampleCurveAtFraction(ch, 0.52, 1);
      const rev = sampleCurveAtFraction(ch, 0.52, -1);
      expect(rev.x).toBeCloseTo(fwd.x, 6);
      expect(rev.y).toBeCloseTo(fwd.y, 6);
      const delta = Math.abs(Math.abs(rev.tangentDeg - fwd.tangentDeg) - 180);
      expect(delta).toBeLessThan(1e-6);
    }
  });

  it('mounts persistent SVG once with ZERO textPath elements and patches updates without rebuilding SVG', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    card.hass = buildFullAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    const svg1 = card.shadowRoot!.querySelector('svg.uif-svg')!;
    expect(svg1).not.toBeNull();
    expect(svg1.querySelectorAll('textPath')).toHaveLength(0);
    expect(svg1.querySelectorAll('[data-hit-target]')).toHaveLength(6);
    expect(card.getPerformanceMetrics().svgMountCount).toBe(1);

    // Update power telemetry -> SVG node identity MUST stay identical
    card.hass = buildFullAdapterHass({ 'sensor.uf_anenji_main_battery_power': '-1450' });
    await card.updateComplete;
    const svg2 = card.shadowRoot!.querySelector('svg.uif-svg')!;
    expect(svg2).toBe(svg1);
    expect(card.getPerformanceMetrics().svgMountCount).toBe(1);

    // Unrelated entity update -> skipped via fingerprint without incrementing activeUpdateCount
    const prevActive = card.getPerformanceMetrics().activeUpdateCount;
    const prevSkip = card.getPerformanceMetrics().dirtySkipCount;
    const extra = buildFullAdapterHass({ 'sensor.uf_anenji_main_battery_power': '-1450' });
    extra.states['sensor.living_room_clock'] = {
      entity_id: 'sensor.living_room_clock',
      state: '10:00',
      attributes: {},
    };
    card.hass = extra;
    await card.updateComplete;
    expect(card.getPerformanceMetrics().activeUpdateCount).toBe(prevActive);
    expect(card.getPerformanceMetrics().dirtySkipCount).toBe(prevSkip + 1);
  });

  it('toggles ONLY the thin inner centerline on show_flow_centerline false vs true', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { show_flow_centerline: false },
    });
    card.hass = buildFullAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    const pvOuter = card.shadowRoot!.querySelector('[data-channel-outer="pv"]')!;
    const pvInner = card.shadowRoot!.querySelector('[data-channel-inner="pv"]')!;
    const pvChevs = card.shadowRoot!.querySelector('[data-channel-chevrons="pv"]')!;
    expect(pvOuter.getAttribute('display')).toBe('');
    expect(pvInner.getAttribute('display')).toBe('none');
    expect(pvChevs.getAttribute('display')).toBe('');

    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { show_flow_centerline: true },
    });
    await card.updateComplete;
    expect(pvOuter.getAttribute('display')).toBe('');
    expect(pvInner.getAttribute('display')).toBe('');
    expect(pvChevs.getAttribute('display')).toBe('');
  });

  it('suppresses chevrons immediately and shows N/A on invalid/unavailable telemetry', async () => {
    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    card.hass = buildFullAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('[data-channel-chevrons="pv"]')!.getAttribute('display')).toBe('');

    card.hass = buildFullAdapterHass({
      'sensor.uf_anenji_main_pv_power': 'unavailable',
      'sensor.uf_anenji_main_battery_power': 'unavailable',
      'sensor.uf_anenji_main_battery_soc': 'unavailable',
    });
    await card.updateComplete;

    expect(card.shadowRoot!.querySelector('[data-channel-chevrons="pv"]')!.getAttribute('display')).toBe('none');
    expect(card.shadowRoot!.querySelector('[data-channel-chevrons="battery"]')!.getAttribute('display')).toBe('none');
    expect(card.shadowRoot!.querySelector('.uif-soc-text')!.textContent).toBe('N/A');
  });

  it('isolates SVG <defs> IDs between instances and dispatches uif-hit-target for all 6 hit targets', async () => {
    registerCustomCard();
    const c1 = new UniversalInverterFlowCard();
    const c2 = new UniversalInverterFlowCard();
    c1.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main' });
    c2.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main' });
    c1.hass = buildFullAdapterHass();
    c2.hass = buildFullAdapterHass();
    document.body.append(c1, c2);
    await Promise.all([c1.updateComplete, c2.updateComplete]);

    const f1 = c1.shadowRoot!.querySelector('filter')!.id;
    const f2 = c2.shadowRoot!.querySelector('filter')!.id;
    expect(f1).not.toBe(f2);

    const hits: string[] = [];
    c1.addEventListener('uif-hit-target', (ev) => {
      hits.push((ev as CustomEvent<{ target: string }>).detail.target);
    });
    for (const node of c1.shadowRoot!.querySelectorAll('[data-hit-target]')) {
      node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    expect(hits).toEqual(['solar', 'grid', 'battery', 'home', 'inverter', 'alarm']);
  });

  it('scales chevron transverse width symmetrically while preserving X coords and live DOM paths', async () => {
    expect(buildChevronPath(1.0)).toBe(CHEVRON_UNIT_PATH);

    for (const scale of [0.4, 0.6, 0.7, 0.8, 1.0]) {
      const d = buildChevronPath(scale);
      const nums = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
      const xs: number[] = [];
      const ys: number[] = [];
      for (let i = 0; i < nums.length; i += 2) {
        xs.push(nums[i]);
        ys.push(nums[i + 1]);
      }
      // Longitudinal X span preserved identically
      expect(xs).toEqual([-0.26, -0.02, 0.28, -0.02, -0.26, 0.04]);
      // Transverse Y symmetry exact around 0
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      expect(minY + maxY).toBeCloseTo(0, 6);
      expect(maxY).toBeCloseTo(0.5 * scale, 4);
    }

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    card.hass = buildFullAdapterHass();
    document.body.appendChild(card);
    await card.updateComplete;

    // Default 0.60 applied across all 4 channels
    const defaultD = card.shadowRoot!.querySelector('[data-channel-chevrons="battery"] path')!.getAttribute('d');
    expect(defaultD).toBe(buildChevronPath(0.6));

    // Restoring 1.00 updates live DOM back to baseline CHEVRON_UNIT_PATH
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { chevron_width_scale: 1.0 },
    });
    await card.updateComplete;
    const restoredD = card.shadowRoot!.querySelector('[data-channel-chevrons="battery"] path')!.getAttribute('d');
    expect(restoredD).toBe(CHEVRON_UNIT_PATH);
  });

  it('UIF-SRNE-02Q-R2: keeps alarm hit target & dedicated focus ring inside SVG viewBox without altering other 5 targets or alarm blink', async () => {
    expect(SVG_CONSTANTS.LINK_X).toBe(90);
    expect(SVG_CONSTANTS.LINK_Y).toBe(7.5);
    expect(SVG_CONSTANTS.LINK_R).toBe(3.1);
    expect(SVG_CONSTANTS.HIT_R_LINK).toBe(6.7);
    expect(SVG_CONSTANTS.LINK_FOCUS_R).toBe(4.6);
    expect(SVG_CONSTANTS.LINK_Y - SVG_CONSTANTS.HIT_R_LINK).toBeGreaterThanOrEqual(0);
    expect(SVG_CONSTANTS.LINK_Y - (SVG_CONSTANTS.LINK_FOCUS_R + 0.35)).toBeGreaterThan(0);

    registerCustomCard();
    const card = new UniversalInverterFlowCard();
    card.setConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
    });
    card.hass = buildFullAdapterHass({ 'binary_sensor.uf_anenji_main_alarm_active': 'on' });
    document.body.appendChild(card);
    await card.updateComplete;

    const svg = card.shadowRoot!.querySelector('svg.uif-svg')!;
    const alarmHit = svg.querySelector('[data-hit-target="alarm"]')!;
    const focusRing = svg.querySelector('.uif-alarm-focus-ring')!;
    expect(alarmHit.getAttribute('cx')).toBe('90');
    expect(alarmHit.getAttribute('cy')).toBe('7.5');
    expect(alarmHit.getAttribute('r')).toBe('6.7');

    // Dedicated focus ring is immediately adjacent sibling, non-interactive, and excluded from accessibility tree
    expect(alarmHit.nextElementSibling).toBe(focusRing);
    expect(focusRing.getAttribute('cx')).toBe('90');
    expect(focusRing.getAttribute('cy')).toBe('7.5');
    expect(focusRing.getAttribute('r')).toBe('4.6');
    expect(focusRing.getAttribute('pointer-events')).toBe('none');
    expect(focusRing.getAttribute('aria-hidden')).toBe('true');
    expect(focusRing.hasAttribute('tabindex')).toBe(false);
    expect(focusRing.hasAttribute('role')).toBe(false);

    // Other 5 hit targets remain unchanged
    expect(svg.querySelector('[data-hit-target="solar"]')!.getAttribute('r')).toBe('14.3');
    expect(svg.querySelector('[data-hit-target="grid"]')!.getAttribute('r')).toBe('14.3');
    expect(svg.querySelector('[data-hit-target="battery"]')!.getAttribute('r')).toBe('14.3');
    expect(svg.querySelector('[data-hit-target="home"]')!.getAttribute('r')).toBe('14.3');
    expect(svg.querySelector('[data-hit-target="inverter"]')!.getAttribute('r')).toBe('13.5');

    // Active alarm blinking classes still applied to link badge + arcs
    const linkGroup = Array.from(svg.querySelectorAll('g[transform]')).find(
      (g) => g.getAttribute('transform') === 'translate(90 7.5)',
    )!;
    expect(linkGroup).toBeDefined();
    expect(linkGroup.querySelector('circle')!.classList.contains('is-alarm')).toBe(true);
    expect(linkGroup.querySelectorAll('path.is-alarm')).toHaveLength(2);

    // Enter / Space activation works on alarm target
    const hits: string[] = [];
    card.addEventListener('uif-hit-target', (ev) => {
      hits.push((ev as CustomEvent<{ target: string }>).detail.target);
    });
    alarmHit.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    card.closePopup();
    alarmHit.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    card.closePopup();
    expect(hits).toEqual(['alarm', 'alarm']);
  });
});
