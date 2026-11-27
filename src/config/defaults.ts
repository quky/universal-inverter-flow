/**
 * Authoritative configuration defaults matching UF-02 Data Contract & UF-04-R1 Architecture.
 */

export const CARD_TYPE = 'custom:universal-inverter-flow' as const;
export const CARD_REGISTRY_TYPE = 'universal-inverter-flow' as const;
export const CARD_TAG = 'universal-inverter-flow' as const;
export const CARD_VERSION = '0.1.0-alpha.1' as const;

export const ADAPTER_INSTANCE_PATTERN = /^uf_[a-z][a-z0-9_]{1,23}$/;
export const ADAPTER_SLUG_PATTERN = /^[a-z][a-z0-9_]{1,23}$/;
export const ADAPTER_DISCOVERY_PV_REGEX = /^sensor\.uf_([a-z][a-z0-9_]{1,23})_pv_power$/;

export const SHOW_FLOW_CENTERLINE_DEFAULT = false as const;
export const SHOW_ADVANCED_DIAGNOSTICS_DEFAULT = false as const;
export const POPUP_MODE_DEFAULT = 'builtin' as const;
export const DIALOG_MECHANISM_DEFAULT = 'native_dialog' as const;

export const MAX_POWER_W_DEFAULT = 3200;
export const MIN_POWER_W_DEFAULT = 40;
export const THROUGHPUT_MAX_W_DEFAULT = 6000;
export const IDLE_THRESHOLD_W_DEFAULT = 25;

export const FLOW_SPEED_CURVE_DEFAULT = 0.72;
export const FLOW_SMOOTH_TAU_MS_DEFAULT = 650;

export const CHEVRON_WIDTH_SCALE_DEFAULT = 0.6;
export const CHEVRON_WIDTH_SCALE_MIN = 0.4;
export const CHEVRON_WIDTH_SCALE_MAX = 1.0;

export const GRID_ENTER_W_DEFAULT = 120;
export const GRID_EXIT_W_DEFAULT = 60;
export const GRID_IMPORT_CONFIRM_S_DEFAULT = 4;
export const GRID_EXPORT_CONFIRM_S_DEFAULT = 24;

export const MANUAL_GRID_CONFIRMATION_DEFAULT = 'frontend_hysteresis' as const;
