/**
 * Configuration validator & normalizer for custom:universal-inverter-flow.
 * Pure, side-effect-free, never mutates caller-supplied config objects.
 */

import {
  ADAPTER_INSTANCE_PATTERN,
  ADAPTER_SLUG_PATTERN,
  CHEVRON_WIDTH_SCALE_DEFAULT,
  CHEVRON_WIDTH_SCALE_MAX,
  CHEVRON_WIDTH_SCALE_MIN,
  FLOW_SMOOTH_TAU_MS_DEFAULT,
  FLOW_SPEED_CURVE_DEFAULT,
  GRID_ENTER_W_DEFAULT,
  GRID_EXIT_W_DEFAULT,
  GRID_EXPORT_CONFIRM_S_DEFAULT,
  GRID_IMPORT_CONFIRM_S_DEFAULT,
  IDLE_THRESHOLD_W_DEFAULT,
  MANUAL_GRID_CONFIRMATION_DEFAULT,
  MAX_POWER_W_DEFAULT,
  POPUP_MODE_DEFAULT,
  SHOW_ADVANCED_DIAGNOSTICS_DEFAULT,
  SHOW_FLOW_CENTERLINE_DEFAULT,
  THROUGHPUT_MAX_W_DEFAULT,
} from './defaults';
import type {
  ConfigMode,
  ConfigValidationResult,
  GridConfirmationMode,
  GridPowerMode,
  NormalizedFlowConfig,
  UniversalInverterFlowUserConfig,
  ValidationIssue,
} from './schema';

const VALID_BATTERY_POWER_MODES: ReadonlySet<string> = new Set([
  'signed_positive_discharge',
  'signed_positive_charge',
  'split_charge_discharge',
]);

const VALID_GRID_POWER_MODES: ReadonlySet<string> = new Set([
  'signed_negative_import',
  'signed_positive_import',
  'split_import_export',
  'backend_confirmed',
]);

const VALID_GRID_CONFIRM_MODES: ReadonlySet<string> = new Set([
  'none',
  'frontend_hysteresis',
  'backend_entity',
]);

function normalizeEntityString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeAdapterSlug(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) {
    return undefined;
  }
  if (ADAPTER_INSTANCE_PATTERN.test(trimmed)) {
    return trimmed;
  }
  if (ADAPTER_SLUG_PATTERN.test(trimmed)) {
    return `uf_${trimmed}`;
  }
  return undefined;
}

function isFinitePositive(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n > 0;
}

function isFiniteNonNegative(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= 0;
}

export function validateAndNormalizeConfig(
  rawConfig: unknown,
): ConfigValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    errors.push({
      code: 'INVALID_CONFIG_OBJECT',
      path: '',
      message: 'Configuration must be a non-null mapping object.',
    });
    return {
      valid: false,
      partial: false,
      errors,
      warnings,
      normalized: buildEmptyNormalizedConfig('adapter'),
    };
  }

  const raw = rawConfig as UniversalInverterFlowUserConfig;
  const rawMode = raw.mode;
  let mode: ConfigMode = 'adapter';
  if (rawMode !== undefined) {
    if (rawMode === 'adapter' || rawMode === 'manual') {
      mode = rawMode;
    } else {
      errors.push({
        code: 'INVALID_MODE',
        path: 'mode',
        message: `Unsupported mode "${String(rawMode)}". Expected "adapter" or "manual".`,
      });
    }
  } else if (raw.solar || raw.battery || raw.grid || raw.home) {
    mode = 'manual';
  }

  const normalized = buildEmptyNormalizedConfig(mode);
  if (typeof raw.type === 'string' && raw.type.trim()) {
    normalized.type = raw.type.trim();
  }
  if (typeof raw.title === 'string' && raw.title.trim()) {
    normalized.title = raw.title.trim();
  }
  if (raw.language === 'auto' || raw.language === 'en' || raw.language === 'es') {
    normalized.language = raw.language;
  }

  // Appearance & Advanced defaults
  const app = raw.appearance ?? {};
  const validWidthScale =
    typeof app.chevron_width_scale === 'number' &&
    Number.isFinite(app.chevron_width_scale) &&
    app.chevron_width_scale >= CHEVRON_WIDTH_SCALE_MIN &&
    app.chevron_width_scale <= CHEVRON_WIDTH_SCALE_MAX;

  if (app.chevron_width_scale !== undefined && !validWidthScale) {
    errors.push({
      code: 'INVALID_APPEARANCE_NUMBER',
      path: 'appearance.chevron_width_scale',
      message: `appearance.chevron_width_scale must be between ${CHEVRON_WIDTH_SCALE_MIN.toFixed(2)} and ${CHEVRON_WIDTH_SCALE_MAX.toFixed(2)}.`,
    });
  }

  normalized.appearance = {
    show_flow_centerline:
      typeof app.show_flow_centerline === 'boolean'
        ? app.show_flow_centerline
        : SHOW_FLOW_CENTERLINE_DEFAULT,
    chevron_width_scale: validWidthScale
      ? (app.chevron_width_scale as number)
      : CHEVRON_WIDTH_SCALE_DEFAULT,
    popup_mode:
      app.popup_mode === 'builtin' || app.popup_mode === 'more_info' || app.popup_mode === 'none'
        ? app.popup_mode
        : POPUP_MODE_DEFAULT,
    max_power_w: isFinitePositive(app.max_power_w) ? app.max_power_w : MAX_POWER_W_DEFAULT,
    throughput_max_w: isFinitePositive(app.throughput_max_w)
      ? app.throughput_max_w
      : THROUGHPUT_MAX_W_DEFAULT,
    idle_threshold_w: isFiniteNonNegative(app.idle_threshold_w)
      ? app.idle_threshold_w
      : IDLE_THRESHOLD_W_DEFAULT,
    temperature_unit:
      app.temperature_unit === 'C' || app.temperature_unit === 'F' || app.temperature_unit === 'auto'
        ? app.temperature_unit
        : 'auto',
  };

  if (app.max_power_w !== undefined && !isFinitePositive(app.max_power_w)) {
    errors.push({
      code: 'INVALID_APPEARANCE_NUMBER',
      path: 'appearance.max_power_w',
      message: 'appearance.max_power_w must be a positive finite number.',
    });
  }
  if (app.idle_threshold_w !== undefined && !isFiniteNonNegative(app.idle_threshold_w)) {
    errors.push({
      code: 'INVALID_APPEARANCE_NUMBER',
      path: 'appearance.idle_threshold_w',
      message: 'appearance.idle_threshold_w must be zero or positive.',
    });
  }

  const adv = raw.advanced ?? {};
  normalized.advanced = {
    flow_smooth_tau_ms: isFiniteNonNegative(adv.flow_smooth_tau_ms)
      ? adv.flow_smooth_tau_ms
      : FLOW_SMOOTH_TAU_MS_DEFAULT,
    flow_speed_curve: isFinitePositive(adv.flow_speed_curve)
      ? adv.flow_speed_curve
      : FLOW_SPEED_CURVE_DEFAULT,
    debug_hit: adv.debug_hit === true,
    show_advanced_diagnostics: adv.show_advanced_diagnostics === true,
  };

  if (mode === 'adapter') {
    validateAdapterSection(raw, normalized, errors, warnings);
  } else {
    validateManualSection(raw, normalized, errors, warnings);
  }

  const partial = errors.length === 0 && warnings.length > 0;
  return {
    valid: errors.length === 0,
    partial,
    errors,
    warnings,
    normalized,
  };
}

function validateAdapterSection(
  raw: UniversalInverterFlowUserConfig,
  normalized: NormalizedFlowConfig,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  if (raw.adapter_instance === undefined || raw.adapter_instance === '') {
    warnings.push({
      code: 'ADAPTER_INSTANCE_MISSING',
      path: 'adapter_instance',
      message: 'No adapter_instance selected yet (preview mode).',
    });
  } else {
    const slug = normalizeAdapterSlug(raw.adapter_instance);
    if (!slug) {
      errors.push({
        code: 'INVALID_ADAPTER_INSTANCE',
        path: 'adapter_instance',
        message: `Invalid adapter_instance "${String(raw.adapter_instance)}". Expected lowercase identifier such as "uf_anenji_main".`,
      });
    } else {
      normalized.adapter_instance = slug;
    }
  }

  // Preserve optional topology, AC voltage reference, export flag, and PV strategy metadata in Adapter Mode
  if (raw.grid && typeof raw.grid === 'object') {
    if (
      raw.grid.topology === 'single_phase' ||
      raw.grid.topology === 'split_phase' ||
      raw.grid.topology === 'three_phase'
    ) {
      normalized.grid.topology = raw.grid.topology;
    }
    if (
      raw.grid.ac_voltage_reference === 'l_n' ||
      raw.grid.ac_voltage_reference === 'l_l'
    ) {
      normalized.grid.ac_voltage_reference = raw.grid.ac_voltage_reference;
    }
    if (typeof raw.grid.export_supported === 'boolean') {
      normalized.grid.export_supported = raw.grid.export_supported;
    }
  }
  if (
    raw.solar &&
    typeof raw.solar === 'object' &&
    (raw.solar.voltage_strategy === 'primary_mppt' ||
      raw.solar.voltage_strategy === 'max_active_mppt')
  ) {
    normalized.solar.voltage_strategy = raw.solar.voltage_strategy;
  }

  // Adapter mode strictly forbids frontend hysteresis timers (zero double confirmation)
  if (
    raw.grid?.confirmation_mode !== undefined &&
    raw.grid.confirmation_mode !== 'backend_entity'
  ) {
    errors.push({
      code: 'ADAPTER_FORBIDS_FRONTEND_CONFIRMATION',
      path: 'grid.confirmation_mode',
      message:
        'Adapter Mode consumes backend-confirmed grid flow directly and prohibits duplicate frontend grid confirmation.',
    });
  }

  // Validate overrides & prevent inconsistent grid direction/power overrides
  const cleanOverrides: Record<string, string> = {};
  if (raw.overrides && typeof raw.overrides === 'object') {
    for (const [k, v] of Object.entries(raw.overrides)) {
      const entity = normalizeEntityString(v);
      if (entity) {
        cleanOverrides[k] = entity;
      } else if (v !== undefined && v !== '') {
        errors.push({
          code: 'INVALID_OVERRIDE_ENTITY',
          path: `overrides.${k}`,
          message: `Override for "${k}" must be a valid entity_id string.`,
        });
      }
    }
  }
  normalized.overrides = cleanOverrides;

  const hasDirOverride = Boolean(cleanOverrides.grid_flow_direction);
  const hasPowerOverride = Boolean(cleanOverrides.grid_flow_power);
  if (hasDirOverride !== hasPowerOverride) {
    errors.push({
      code: 'INCONSISTENT_ADAPTER_GRID_OVERRIDE',
      path: 'overrides',
      message:
        'Adapter overrides for grid_flow_direction and grid_flow_power must be specified together to prevent mismatched grid direction and power sources.',
    });
  }
  const hasRawGridOverride =
    Boolean(cleanOverrides.grid_import_power) || Boolean(cleanOverrides.grid_export_power);
  if (hasRawGridOverride && !hasDirOverride && !hasPowerOverride) {
    errors.push({
      code: 'INCONSISTENT_ADAPTER_RAW_GRID_OVERRIDE',
      path: 'overrides',
      message:
        'Overriding grid_import_power or grid_export_power without overriding grid_flow_direction and grid_flow_power causes state-machine mismatch.',
    });
  }
}

function validateManualSection(
  raw: UniversalInverterFlowUserConfig,
  normalized: NormalizedFlowConfig,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  const solar = { ...(raw.solar ?? {}) };
  const battery = { ...(raw.battery ?? {}) };
  const gridRaw = raw.grid ?? {};
  const home = { ...(raw.home ?? {}) };
  const inverter = { ...(raw.inverter ?? {}) };

  normalized.solar = solar;
  normalized.battery = battery;
  normalized.home = home;
  normalized.inverter = inverter;

  const hystRaw = gridRaw.hysteresis ?? {};
  const hyst = {
    enter_w:
      typeof hystRaw.enter_w === 'number' ? hystRaw.enter_w : GRID_ENTER_W_DEFAULT,
    exit_w:
      typeof hystRaw.exit_w === 'number' ? hystRaw.exit_w : GRID_EXIT_W_DEFAULT,
    import_confirm_s:
      typeof hystRaw.import_confirm_s === 'number'
        ? hystRaw.import_confirm_s
        : GRID_IMPORT_CONFIRM_S_DEFAULT,
    export_confirm_s:
      typeof hystRaw.export_confirm_s === 'number'
        ? hystRaw.export_confirm_s
        : GRID_EXPORT_CONFIRM_S_DEFAULT,
  };

  if (
    !Number.isFinite(hyst.enter_w) ||
    !Number.isFinite(hyst.exit_w) ||
    hyst.enter_w <= 0 ||
    hyst.exit_w < 0 ||
    hyst.enter_w <= hyst.exit_w
  ) {
    errors.push({
      code: 'INVALID_HYSTERESIS_THRESHOLDS',
      path: 'grid.hysteresis',
      message: 'Hysteresis thresholds require enter_w > exit_w >= 0.',
    });
  }
  if (
    !Number.isFinite(hyst.import_confirm_s) ||
    !Number.isFinite(hyst.export_confirm_s) ||
    hyst.import_confirm_s < 0 ||
    hyst.export_confirm_s < 0
  ) {
    errors.push({
      code: 'INVALID_HYSTERESIS_TIMERS',
      path: 'grid.hysteresis',
      message: 'Hysteresis confirmation delays must be >= 0 seconds.',
    });
  }

  // Validate required Solar entity (partial warning if unmapped yet)
  if (!normalizeEntityString(solar.power_entity)) {
    warnings.push({
      code: 'MISSING_SOLAR_POWER_ENTITY',
      path: 'solar.power_entity',
      message: 'solar.power_entity is not configured yet.',
    });
  }

  // Validate Battery mapping & guard against ambiguous unsigned single-sensor measurement
  if (battery.power_mode !== undefined && !VALID_BATTERY_POWER_MODES.has(battery.power_mode)) {
    errors.push({
      code: 'INVALID_BATTERY_POWER_MODE',
      path: 'battery.power_mode',
      message: `Invalid battery.power_mode "${String(battery.power_mode)}".`,
    });
  } else if (battery.power_mode === 'split_charge_discharge') {
    const hasChg = Boolean(normalizeEntityString(battery.charge_power_entity));
    const hasDis = Boolean(normalizeEntityString(battery.discharge_power_entity));
    if (!hasChg && !hasDis) {
      warnings.push({
        code: 'MISSING_BATTERY_SPLIT_ENTITIES',
        path: 'battery',
        message: 'Select charge_power_entity and discharge_power_entity for split battery mode.',
      });
    } else if (hasChg !== hasDis) {
      errors.push({
        code: 'INCOMPLETE_BATTERY_SPLIT_PAIR',
        path: 'battery',
        message:
          'split_charge_discharge requires both charge_power_entity and discharge_power_entity.',
      });
    }
  } else if (normalizeEntityString(battery.power_entity) && !battery.power_mode) {
    errors.push({
      code: 'AMBIGUOUS_BATTERY_SIGN',
      path: 'battery.power_mode',
      message:
        'Ambiguous unsigned battery power_entity: specify signed_positive_discharge or signed_positive_charge.',
    });
  } else if (!normalizeEntityString(battery.power_entity)) {
    warnings.push({
      code: 'MISSING_BATTERY_POWER_ENTITY',
      path: 'battery.power_entity',
      message: 'Battery power entity is not configured yet.',
    });
  }

  if (!normalizeEntityString(battery.soc_entity)) {
    warnings.push({
      code: 'MISSING_BATTERY_SOC_ENTITY',
      path: 'battery.soc_entity',
      message: 'battery.soc_entity is not configured yet.',
    });
  }

  // Validate Grid mapping, sign convention & explicit confirmation ownership
  const gridPowerMode = gridRaw.power_mode as GridPowerMode | undefined;
  let effectiveConfirmMode = gridRaw.confirmation_mode as GridConfirmationMode | undefined;

  if (gridPowerMode !== undefined && !VALID_GRID_POWER_MODES.has(gridPowerMode)) {
    errors.push({
      code: 'INVALID_GRID_POWER_MODE',
      path: 'grid.power_mode',
      message: `Invalid grid.power_mode "${String(gridRaw.power_mode)}".`,
    });
  }

  if (effectiveConfirmMode !== undefined && !VALID_GRID_CONFIRM_MODES.has(effectiveConfirmMode)) {
    errors.push({
      code: 'INVALID_GRID_CONFIRMATION_MODE',
      path: 'grid.confirmation_mode',
      message: `Invalid grid.confirmation_mode "${String(effectiveConfirmMode)}".`,
    });
  }

  if (gridPowerMode === 'backend_confirmed') {
    if (effectiveConfirmMode === 'frontend_hysteresis' || effectiveConfirmMode === 'none') {
      errors.push({
        code: 'DOUBLE_CONFIRMATION_CONFLICT',
        path: 'grid.confirmation_mode',
        message:
          'grid.power_mode "backend_confirmed" requires confirmation_mode "backend_entity" and cannot be combined with frontend confirmation.',
      });
    }
    effectiveConfirmMode = effectiveConfirmMode ?? 'backend_entity';
    const hasDir = Boolean(normalizeEntityString(gridRaw.direction_entity));
    const hasPow = Boolean(normalizeEntityString(gridRaw.power_entity));
    if (hasDir !== hasPow) {
      errors.push({
        code: 'INCOMPLETE_BACKEND_GRID_PAIR',
        path: 'grid',
        message:
          'backend_confirmed grid mode requires both direction_entity and power_entity.',
      });
    } else if (!hasDir && !hasPow) {
      warnings.push({
        code: 'MISSING_GRID_BACKEND_ENTITIES',
        path: 'grid',
        message: 'Select grid direction_entity and power_entity.',
      });
    }
  } else {
    if (effectiveConfirmMode === 'backend_entity') {
      errors.push({
        code: 'CONFLICTING_BACKEND_CONFIRMATION',
        path: 'grid.confirmation_mode',
        message:
          'confirmation_mode "backend_entity" requires grid.power_mode to be "backend_confirmed".',
      });
    }
    if (gridPowerMode === 'split_import_export') {
      const hasImp = Boolean(normalizeEntityString(gridRaw.import_power_entity));
      const hasExp = Boolean(normalizeEntityString(gridRaw.export_power_entity));
      const exportSupported = gridRaw.export_supported !== false;
      if (!hasImp && !hasExp) {
        warnings.push({
          code: 'MISSING_GRID_SPLIT_ENTITIES',
          path: 'grid',
          message: 'Grid import/export entities are not configured yet.',
        });
      } else if (!hasImp || (exportSupported && !hasExp)) {
        errors.push({
          code: 'INCOMPLETE_GRID_SPLIT_PAIR',
          path: 'grid',
          message:
            'split_import_export requires import_power_entity and export_power_entity (unless export_supported is false).',
        });
      }
    } else if (normalizeEntityString(gridRaw.power_entity) && !gridPowerMode) {
      errors.push({
        code: 'AMBIGUOUS_GRID_SIGN',
        path: 'grid.power_mode',
        message:
          'Ambiguous unsigned grid power_entity: specify signed_negative_import, signed_positive_import, split_import_export, or backend_confirmed.',
      });
    } else if (!normalizeEntityString(gridRaw.power_entity)) {
      warnings.push({
        code: 'MISSING_GRID_POWER_ENTITY',
        path: 'grid.power_entity',
        message: 'Grid power mapping is not configured yet.',
      });
    }
    // Manual raw grid sensors default to frontend_hysteresis
    effectiveConfirmMode = effectiveConfirmMode ?? MANUAL_GRID_CONFIRMATION_DEFAULT;
  }

  normalized.grid = {
    ...gridRaw,
    confirmation_mode: effectiveConfirmMode,
    hysteresis: hyst,
  };

  if (!normalizeEntityString(home.power_entity)) {
    warnings.push({
      code: 'MISSING_HOME_POWER_ENTITY',
      path: 'home.power_entity',
      message: 'home.power_entity is not configured yet.',
    });
  }
}

function buildEmptyNormalizedConfig(mode: ConfigMode): NormalizedFlowConfig {
  return {
    type: 'custom:universal-inverter-flow',
    mode,
    language: 'auto',
    overrides: {},
    solar: {},
    battery: {},
    grid: {
      confirmation_mode:
        mode === 'adapter' ? 'backend_entity' : MANUAL_GRID_CONFIRMATION_DEFAULT,
      hysteresis: {
        enter_w: GRID_ENTER_W_DEFAULT,
        exit_w: GRID_EXIT_W_DEFAULT,
        import_confirm_s: GRID_IMPORT_CONFIRM_S_DEFAULT,
        export_confirm_s: GRID_EXPORT_CONFIRM_S_DEFAULT,
      },
    },
    home: {},
    inverter: {},
    appearance: {
      show_flow_centerline: SHOW_FLOW_CENTERLINE_DEFAULT,
      chevron_width_scale: CHEVRON_WIDTH_SCALE_DEFAULT,
      popup_mode: POPUP_MODE_DEFAULT,
      max_power_w: MAX_POWER_W_DEFAULT,
      throughput_max_w: THROUGHPUT_MAX_W_DEFAULT,
      idle_threshold_w: IDLE_THRESHOLD_W_DEFAULT,
      temperature_unit: 'auto',
    },
    advanced: {
      flow_smooth_tau_ms: FLOW_SMOOTH_TAU_MS_DEFAULT,
      flow_speed_curve: FLOW_SPEED_CURVE_DEFAULT,
      debug_hit: false,
      show_advanced_diagnostics: SHOW_ADVANCED_DIAGNOSTICS_DEFAULT,
    },
  };
}
