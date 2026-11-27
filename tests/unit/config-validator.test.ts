import { describe, expect, it } from 'vitest';
import { validateAndNormalizeConfig } from '../../src/config/validator';

describe('Config Validator & Defaults', () => {
  it('applies owner-approved defaults for Adapter Mode', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'anenji_main',
    });

    expect(res.valid).toBe(true);
    expect(res.partial).toBe(false);
    expect(res.errors).toHaveLength(0);
    expect(res.normalized.adapter_instance).toBe('uf_anenji_main');
    expect(res.normalized.appearance.show_flow_centerline).toBe(false);
    expect(res.normalized.appearance.chevron_width_scale).toBe(0.6);
    expect(res.normalized.appearance.popup_mode).toBe('builtin');
    expect(res.normalized.appearance.max_power_w).toBe(3200);
    expect(res.normalized.appearance.idle_threshold_w).toBe(25);
    expect(res.normalized.grid.confirmation_mode).toBe('backend_entity');
  });

  it('defaults manual raw grid sensors to frontend_hysteresis', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: { power_entity: 'sensor.pv_w' },
      battery: {
        soc_entity: 'sensor.bat_soc',
        power_mode: 'signed_positive_discharge',
        power_entity: 'sensor.bat_w',
      },
      grid: {
        power_mode: 'signed_negative_import',
        power_entity: 'sensor.grid_w',
      },
      home: { power_entity: 'sensor.home_w' },
    });

    expect(res.valid).toBe(true);
    expect(res.partial).toBe(false);
    expect(res.normalized.grid.confirmation_mode).toBe('frontend_hysteresis');
    expect(res.normalized.grid.hysteresis).toEqual({
      enter_w: 120,
      exit_w: 60,
      import_confirm_s: 4,
      export_confirm_s: 24,
    });
  });

  it('allows partial/draft configs cleanly without crashing preview', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      solar: {},
    });

    expect(res.valid).toBe(true);
    expect(res.partial).toBe(true);
    expect(res.warnings.length).toBeGreaterThanOrEqual(4);
  });

  it('rejects frontend grid confirmation in Adapter Mode (double confirmation prevention)', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      grid: { confirmation_mode: 'frontend_hysteresis' },
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'ADAPTER_FORBIDS_FRONTEND_CONFIRMATION')).toBe(true);
  });

  it('rejects inconsistent adapter grid direction/power overrides', () => {
    const dirOnly = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      overrides: { grid_flow_direction: 'sensor.custom_dir' },
    });
    expect(dirOnly.valid).toBe(false);
    expect(dirOnly.errors.some((e) => e.code === 'INCONSISTENT_ADAPTER_GRID_OVERRIDE')).toBe(true);

    const rawOnly = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      overrides: { grid_import_power: 'sensor.custom_imp' },
    });
    expect(rawOnly.valid).toBe(false);
    expect(rawOnly.errors.some((e) => e.code === 'INCONSISTENT_ADAPTER_RAW_GRID_OVERRIDE')).toBe(true);

    const paired = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      overrides: {
        grid_flow_direction: 'sensor.custom_dir',
        grid_flow_power: 'sensor.custom_pow',
      },
    });
    expect(paired.valid).toBe(true);
  });

  it('rejects conflicting manual grid confirmation ownership', () => {
    const res1 = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      grid: {
        power_mode: 'backend_confirmed',
        confirmation_mode: 'frontend_hysteresis',
        direction_entity: 'sensor.dir',
        power_entity: 'sensor.pow',
      },
    });
    expect(res1.valid).toBe(false);
    expect(res1.errors.some((e) => e.code === 'DOUBLE_CONFIRMATION_CONFLICT')).toBe(true);

    const res2 = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      grid: {
        power_mode: 'signed_negative_import',
        confirmation_mode: 'backend_entity',
        power_entity: 'sensor.grid_w',
      },
    });
    expect(res2.valid).toBe(false);
    expect(res2.errors.some((e) => e.code === 'CONFLICTING_BACKEND_CONFIRMATION')).toBe(true);
  });

  it('rejects ambiguous unsigned battery or grid power without sign convention', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      battery: { soc_entity: 'sensor.soc', power_entity: 'sensor.bat_unsigned' },
      grid: { power_entity: 'sensor.grid_unsigned' },
    });

    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'AMBIGUOUS_BATTERY_SIGN')).toBe(true);
    expect(res.errors.some((e) => e.code === 'AMBIGUOUS_GRID_SIGN')).toBe(true);
  });

  it('validates hysteresis threshold and timer invariants', () => {
    const res = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
      grid: {
        power_mode: 'signed_negative_import',
        power_entity: 'sensor.grid_w',
        hysteresis: { enter_w: 50, exit_w: 80, import_confirm_s: -1, export_confirm_s: 24 },
      },
    });
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.code === 'INVALID_HYSTERESIS_THRESHOLDS')).toBe(true);
    expect(res.errors.some((e) => e.code === 'INVALID_HYSTERESIS_TIMERS')).toBe(true);
  });

  it('validates appearance.chevron_width_scale within [0.40, 1.00]', () => {
    const low = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { chevron_width_scale: 0.4 },
    });
    expect(low.valid).toBe(true);
    expect(low.normalized.appearance.chevron_width_scale).toBe(0.4);

    const high = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'adapter',
      adapter_instance: 'uf_anenji_main',
      appearance: { chevron_width_scale: 1.0 },
    });
    expect(high.valid).toBe(true);
    expect(high.normalized.appearance.chevron_width_scale).toBe(1.0);

    for (const bad of [0.39, 1.01, -0.5, Number.NaN]) {
      const res = validateAndNormalizeConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        appearance: { chevron_width_scale: bad },
      });
      expect(res.valid).toBe(false);
      expect(res.errors.some((e) => e.path === 'appearance.chevron_width_scale')).toBe(true);
    }
  });

  it('keeps missing entity warnings active across all grid and battery mapping modes while preserving all 14 defaults', () => {
    for (const gridMode of [
      'signed_positive_import',
      'signed_negative_import',
      'split_import_export',
      'backend_confirmed',
    ] as const) {
      const res = validateAndNormalizeConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'manual',
        grid: {
          power_mode: gridMode,
          ...(gridMode === 'backend_confirmed' ? { confirmation_mode: 'backend_entity' } : {}),
        },
      });
      expect(res.valid).toBe(true);
      expect(res.partial).toBe(true);
      expect(
        res.warnings.some((w) => w.path.startsWith('grid')),
        `Expected grid warning for mode "${gridMode}"`,
      ).toBe(true);
    }

    for (const batMode of ['signed_positive_discharge', 'signed_positive_charge'] as const) {
      const res = validateAndNormalizeConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'manual',
        battery: { power_mode: batMode },
      });
      expect(res.warnings.some((w) => w.code === 'MISSING_BATTERY_POWER_ENTITY')).toBe(true);
    }

    const defaultsCheck = validateAndNormalizeConfig({
      type: 'custom:universal-inverter-flow',
      mode: 'manual',
    });
    expect(defaultsCheck.normalized.appearance).toEqual({
      show_flow_centerline: false,
      chevron_width_scale: 0.6,
      popup_mode: 'builtin',
      max_power_w: 3200,
      throughput_max_w: 6000,
      idle_threshold_w: 25,
      temperature_unit: 'auto',
    });
    expect(defaultsCheck.normalized.advanced).toEqual({
      flow_smooth_tau_ms: 650,
      flow_speed_curve: 0.72,
      debug_hit: false,
      show_advanced_diagnostics: false,
    });
    expect(defaultsCheck.normalized.grid.hysteresis).toEqual({
      enter_w: 120,
      exit_w: 60,
      import_confirm_s: 4,
      export_confirm_s: 24,
    });
  });

  it('normalizes advanced.show_advanced_diagnostics defaulting to false and coercing non-booleans safely across modes', () => {
    for (const mode of ['adapter', 'manual'] as const) {
      const base =
        mode === 'adapter'
          ? { type: 'custom:universal-inverter-flow', mode, adapter_instance: 'uf_anenji_main' }
          : {
              type: 'custom:universal-inverter-flow',
              mode,
              solar: { power_entity: 'sensor.pv' },
              battery: { soc_entity: 'sensor.soc', power_mode: 'signed_positive_discharge', power_entity: 'sensor.bat' },
              grid: { power_mode: 'signed_negative_import', power_entity: 'sensor.grid' },
              home: { power_entity: 'sensor.home' },
            };

      const omitted = validateAndNormalizeConfig(base);
      expect(omitted.valid).toBe(true);
      expect(omitted.normalized.advanced.show_advanced_diagnostics).toBe(false);

      const enabled = validateAndNormalizeConfig({
        ...base,
        advanced: { show_advanced_diagnostics: true },
      });
      expect(enabled.valid).toBe(true);
      expect(enabled.normalized.advanced.show_advanced_diagnostics).toBe(true);

      const coerced = validateAndNormalizeConfig({
        ...base,
        advanced: { show_advanced_diagnostics: 'yes' as unknown as boolean },
      });
      expect(coerced.valid).toBe(true);
      expect(coerced.normalized.advanced.show_advanced_diagnostics).toBe(false);
    }
  });
});
