/**
 * Authoritative UF v1 contract field definitions verified against
 * schemas/uf_contract_v1.json and packages/uf_adapter_anenji_main.yaml.
 */

export type EntityDomain = 'sensor' | 'binary_sensor';
export type ContractTier = 'required' | 'grid_sm' | 'optional' | 'popup_diagnostic';

export interface ContractFieldSpec {
  readonly key: string;
  readonly domain: EntityDomain;
  readonly tier: ContractTier;
}

export const UF_CONTRACT_FIELDS: readonly ContractFieldSpec[] = [
  // Required Core (12 entities)
  { key: 'pv_power', domain: 'sensor', tier: 'required' },
  { key: 'pv_voltage', domain: 'sensor', tier: 'required' },
  { key: 'grid_import_power', domain: 'sensor', tier: 'required' },
  { key: 'grid_export_power', domain: 'sensor', tier: 'required' },
  { key: 'battery_power', domain: 'sensor', tier: 'required' },
  { key: 'battery_voltage', domain: 'sensor', tier: 'required' },
  { key: 'battery_soc', domain: 'sensor', tier: 'required' },
  { key: 'home_power', domain: 'sensor', tier: 'required' },
  { key: 'ac_voltage', domain: 'sensor', tier: 'required' },
  { key: 'supply_mode', domain: 'sensor', tier: 'required' },
  { key: 'inverter_status', domain: 'sensor', tier: 'required' },
  { key: 'alarm_active', domain: 'binary_sensor', tier: 'required' },

  // Backend Grid State Machine Outputs & Telemetry (6 entities)
  { key: 'grid_flow_direction', domain: 'sensor', tier: 'grid_sm' },
  { key: 'grid_flow_power', domain: 'sensor', tier: 'grid_sm' },
  { key: 'grid_raw_candidate', domain: 'sensor', tier: 'grid_sm' },
  { key: 'grid_both_low', domain: 'binary_sensor', tier: 'grid_sm' },
  { key: 'grid_import_confirmed', domain: 'binary_sensor', tier: 'grid_sm' },
  { key: 'grid_export_confirmed', domain: 'binary_sensor', tier: 'grid_sm' },
  { key: 'grid_flow_direction_latch', domain: 'sensor', tier: 'grid_sm' },

  // Optional & Diagnostic Contract Entities (checked against actual HA state existence)
  { key: 'pv1_power', domain: 'sensor', tier: 'optional' },
  { key: 'pv1_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'pv1_current', domain: 'sensor', tier: 'optional' },
  { key: 'pv2_power', domain: 'sensor', tier: 'optional' },
  { key: 'pv2_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'pv2_current', domain: 'sensor', tier: 'optional' },
  { key: 'battery_current', domain: 'sensor', tier: 'optional' },
  { key: 'battery_operating_mode', domain: 'sensor', tier: 'optional' },
  { key: 'grid_power_signed', domain: 'sensor', tier: 'optional' },
  { key: 'grid_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l1_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l2_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l3_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l1_current', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l2_current', domain: 'sensor', tier: 'optional' },
  { key: 'grid_l3_current', domain: 'sensor', tier: 'optional' },
  { key: 'home_voltage', domain: 'sensor', tier: 'optional' },
  { key: 'home_phase_l1_power', domain: 'sensor', tier: 'optional' },
  { key: 'home_phase_l2_power', domain: 'sensor', tier: 'optional' },
  { key: 'home_phase_l3_power', domain: 'sensor', tier: 'optional' },
  { key: 'pv_temp', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'inverter_temp', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'transformer_temp', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'ambient_temp', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'bus_voltage_pos', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'bus_voltage_neg', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'rated_power', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'serial_number', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'firmware_version', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'alarm_summary', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'alarm_code', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'alarm_source_disagreement', domain: 'binary_sensor', tier: 'popup_diagnostic' },
  { key: 'fault_record_count', domain: 'sensor', tier: 'popup_diagnostic' },
  { key: 'fault_record_pointer', domain: 'sensor', tier: 'popup_diagnostic' },
] as const;

export const UF_CONTRACT_BY_KEY: ReadonlyMap<string, ContractFieldSpec> = new Map(
  UF_CONTRACT_FIELDS.map((spec) => [spec.key, spec]),
);

export const REQUIRED_CORE_KEYS = UF_CONTRACT_FIELDS
  .filter((f) => f.tier === 'required')
  .map((f) => f.key);

export const REQUIRED_BACKEND_GRID_KEYS = ['grid_flow_direction', 'grid_flow_power'] as const;

export function buildAdapterEntityId(instancePrefix: string, fieldKey: string): string {
  const spec = UF_CONTRACT_BY_KEY.get(fieldKey);
  const domain: EntityDomain = spec?.domain ?? 'sensor';
  return `${domain}.${instancePrefix}_${fieldKey}`;
}
