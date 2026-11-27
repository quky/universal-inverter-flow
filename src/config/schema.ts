/**
 * Configuration schema interfaces for custom:universal-inverter-flow.
 */

import type { LovelaceCardConfig } from '../types/hass';

export type ConfigMode = 'adapter' | 'manual';
export type PowerUnitOverride = 'auto' | 'W' | 'kW' | 'MW';
export type VoltageUnitOverride = 'auto' | 'V' | 'mV' | 'kV';
export type CurrentUnitOverride = 'auto' | 'A' | 'mA';
export type TemperatureUnitPreference = 'auto' | 'C' | 'F';

export type BatteryPowerMode =
  | 'signed_positive_discharge'
  | 'signed_positive_charge'
  | 'split_charge_discharge';

export type GridPowerMode =
  | 'signed_negative_import'
  | 'signed_positive_import'
  | 'split_import_export'
  | 'backend_confirmed';

export type GridConfirmationMode =
  | 'none'
  | 'frontend_hysteresis'
  | 'backend_entity';

export type PhaseTopology = 'single_phase' | 'split_phase' | 'three_phase';
export type AcVoltageReference = 'l_n' | 'l_l';
export type PvVoltageStrategy = 'primary_mppt' | 'max_active_mppt';
export type SupplyModeSourceType = 'none' | 'binary_switch' | 'enum_sensor';
export type PopupMode = 'builtin' | 'more_info' | 'none';
export type LanguagePreference = 'auto' | 'en' | 'es';

export interface GridHysteresisConfig {
  enter_w: number;
  exit_w: number;
  import_confirm_s: number;
  export_confirm_s: number;
}

export interface AppearanceConfig {
  show_flow_centerline: boolean;
  chevron_width_scale: number;
  popup_mode: PopupMode;
  max_power_w: number;
  throughput_max_w: number;
  idle_threshold_w: number;
  temperature_unit: TemperatureUnitPreference;
}

export interface AdvancedConfig {
  flow_smooth_tau_ms: number;
  flow_speed_curve: number;
  debug_hit: boolean;
  show_advanced_diagnostics: boolean;
}

export interface AdapterOverridesConfig {
  pv_power?: string;
  pv_voltage?: string;
  grid_import_power?: string;
  grid_export_power?: string;
  grid_flow_direction?: string;
  grid_flow_power?: string;
  grid_power_signed?: string;
  battery_power?: string;
  battery_voltage?: string;
  battery_soc?: string;
  battery_current?: string;
  battery_operating_mode?: string;
  home_power?: string;
  ac_voltage?: string;
  supply_mode?: string;
  inverter_status?: string;
  alarm_active?: string;
  alarm_summary?: string;
  alarm_source_disagreement?: string;
  [field: string]: string | undefined;
}

export interface ManualSolarConfig {
  power_entity?: string;
  power_unit?: PowerUnitOverride;
  voltage_entity?: string;
  voltage_unit?: VoltageUnitOverride;
  voltage_strategy?: PvVoltageStrategy;
  mppt1_power_entity?: string;
  mppt1_voltage_entity?: string;
  mppt1_current_entity?: string;
  mppt2_power_entity?: string;
  mppt2_voltage_entity?: string;
  mppt2_current_entity?: string;
}

export interface ManualBatteryConfig {
  soc_entity?: string;
  power_mode?: BatteryPowerMode;
  power_entity?: string;
  power_unit?: PowerUnitOverride;
  charge_power_entity?: string;
  discharge_power_entity?: string;
  voltage_entity?: string;
  voltage_unit?: VoltageUnitOverride;
  current_entity?: string;
  current_unit?: CurrentUnitOverride;
  operating_mode_entity?: string;
  temp_entity?: string;
}

export interface ManualGridConfig {
  power_mode?: GridPowerMode;
  power_entity?: string;
  power_unit?: PowerUnitOverride;
  import_power_entity?: string;
  export_power_entity?: string;
  direction_entity?: string;
  confirmation_mode?: GridConfirmationMode;
  hysteresis?: Partial<GridHysteresisConfig>;
  export_supported?: boolean;
  voltage_entity?: string;
  voltage_unit?: VoltageUnitOverride;
  topology?: PhaseTopology;
  ac_voltage_reference?: AcVoltageReference;
  l1_voltage_entity?: string;
  l1_current_entity?: string;
  l2_voltage_entity?: string;
  l2_current_entity?: string;
  l3_voltage_entity?: string;
  l3_current_entity?: string;
}

export interface ManualHomeConfig {
  power_entity?: string;
  power_unit?: PowerUnitOverride;
  voltage_entity?: string;
  voltage_unit?: VoltageUnitOverride;
  phase_l1_power_entity?: string;
  phase_l2_power_entity?: string;
  phase_l3_power_entity?: string;
  apparent_power_entity?: string;
  load_percent_entity?: string;
}

export interface ManualInverterConfig {
  status_entity?: string;
  supply_mode_type?: SupplyModeSourceType;
  supply_entity?: string;
  inverter_values?: string[];
  bypass_values?: string[];
  alarm_active_entity?: string;
  alarm_summary_entity?: string;
  alarm_code_entity?: string;
  alarm_disagreement_entity?: string;
  fault_count_entity?: string;
  fault_pointer_entity?: string;
  pv_temp_entity?: string;
  inverter_temp_entity?: string;
  transformer_temp_entity?: string;
  ambient_temp_entity?: string;
  bus_pos_voltage_entity?: string;
  bus_neg_voltage_entity?: string;
  rated_power_entity?: string;
  serial_entity?: string;
  firmware_entity?: string;
}

export interface UniversalInverterFlowUserConfig extends LovelaceCardConfig {
  mode?: ConfigMode;
  title?: string;
  language?: LanguagePreference;
  adapter_instance?: string;
  overrides?: AdapterOverridesConfig;
  solar?: ManualSolarConfig;
  battery?: ManualBatteryConfig;
  grid?: ManualGridConfig;
  home?: ManualHomeConfig;
  inverter?: ManualInverterConfig;
  appearance?: Partial<AppearanceConfig>;
  advanced?: Partial<AdvancedConfig>;
}

export interface NormalizedFlowConfig {
  type: string;
  mode: ConfigMode;
  title?: string;
  language: LanguagePreference;
  adapter_instance?: string;
  overrides: Record<string, string>;
  solar: ManualSolarConfig;
  battery: ManualBatteryConfig;
  grid: Omit<ManualGridConfig, 'hysteresis'> & {
    hysteresis: GridHysteresisConfig;
  };
  home: ManualHomeConfig;
  inverter: ManualInverterConfig;
  appearance: AppearanceConfig;
  advanced: AdvancedConfig;
}

export interface ValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface ConfigValidationResult {
  valid: boolean;
  partial: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  normalized: NormalizedFlowConfig;
}
