/**
 * Pure diagnostic popup content builders for all six hit targets
 * (solar, battery, grid, home, inverter, alarm).
 * Manufacturer-independent: zero hardcoded Anenji entity IDs, consumes normalized
 * CardViewModel + ResolvedEntityMap cleanly, and preserves UF-03-ALARM-R4 rules.
 */

import { type SupportedLocale, t } from '../i18n/i18n';
import type { ResolvedEntityMap } from '../mapping/types';
import type { NormalizedTemperature } from '../normalize/unit-normalizer';
import type {
  CardViewModel,
  DiagnosticSlot,
  DiagnosticTextSlot,
} from '../normalize/view-model';
import type { HitTargetId } from '../svg/svg-renderer';

export type PopupTone = 'normal' | 'ok' | 'warn' | 'fault' | 'muted';

export interface PopupRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly entityId?: string;
  readonly tone?: PopupTone;
  readonly note?: string;
  readonly multiline?: boolean;
}

export interface PopupSection {
  readonly title: string;
  readonly rows: readonly PopupRow[];
}

export interface PopupContentModel {
  readonly target: HitTargetId;
  readonly title: string;
  readonly closeAriaLabel: string;
  readonly moreInfoAriaLabel: string;
  readonly sections: readonly PopupSection[];
}

function tryTranslateKey(key: string, loc: SupportedLocale): string | undefined {
  const translated = t(key, loc);
  return translated !== key ? translated : undefined;
}

function normalizeDiagnosticKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function localizeAlarmClassification(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.classifications.${norm}`, loc) ?? raw;
}

function localizeAlarmSummary(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.alarm_summaries.${norm}`, loc) ?? raw;
}

function localizeProvenanceCode(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.provenance_codes.${norm}`, loc) ?? raw;
}

function localizeDisagreementReason(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.disagreement_reasons.${norm}`, loc) ?? raw;
}

function localizeTelemetrySource(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.telemetry_sources.${norm}`, loc) ?? raw;
}

function localizeBatteryOperatingMode(raw: string, loc: SupportedLocale): string {
  const norm = normalizeDiagnosticKey(raw);
  return tryTranslateKey(`popups.battery_modes.${norm}`, loc) ?? raw;
}

function localizeGridRawCandidate(raw: string, loc: SupportedLocale): string {
  const norm = raw.trim().toLowerCase();
  if (norm === 'import' || norm === 'importing') return t('flow.grid_import', loc);
  if (norm === 'export' || norm === 'exporting') return t('flow.grid_export', loc);
  if (norm === 'idle') return t('flow.idle', loc);
  if (norm === 'unavailable' || norm === 'unknown') return t('card.not_available', loc);
  return raw;
}

function localizeBinaryFlag(raw: string | null, loc: SupportedLocale, na: string): string {
  if (raw === null) return na;
  const norm = raw.trim().toLowerCase();
  if (norm === 'on' || norm === 'true') return t('popups.states.flag_on', loc);
  if (norm === 'off' || norm === 'false') return t('popups.states.flag_off', loc);
  return raw;
}

function fmtW(val: number | null, locale: SupportedLocale): string {
  if (val === null || !Number.isFinite(val)) return t('card.not_available', locale);
  return `${Math.round(val)} W`;
}

function fmtV(val: number | null, locale: SupportedLocale): string {
  if (val === null || !Number.isFinite(val)) return t('card.not_available', locale);
  return `${val.toFixed(1)} V`;
}

function fmtA(val: number | null, locale: SupportedLocale): string {
  if (val === null || !Number.isFinite(val)) return t('card.not_available', locale);
  return `${val.toFixed(1)} A`;
}

function fmtTemp(temp: NormalizedTemperature, locale: SupportedLocale): string {
  if (temp.status !== 'valid' || temp.displayValue === null) {
    return t('card.not_available', locale);
  }
  return `${temp.displayValue.toFixed(1)} ${temp.displayUnit}`;
}

function maybeSlotRow(
  id: string,
  label: string,
  slot: DiagnosticSlot<number>,
  formatter: (v: number | null, loc: SupportedLocale) => string,
  locale: SupportedLocale,
  tone: PopupTone = 'normal',
): PopupRow | null {
  if (!slot.configured) return null;
  return {
    id,
    label,
    value: slot.measurement.status === 'valid'
      ? formatter(slot.measurement.value, locale)
      : t('card.not_available', locale),
    entityId: slot.entityId,
    tone: slot.measurement.status === 'valid' ? tone : 'muted',
  };
}

function maybeTextSlotRow(
  id: string,
  label: string,
  slot: DiagnosticTextSlot,
  locale: SupportedLocale,
  tone: PopupTone = 'normal',
): PopupRow | null {
  if (!slot.configured) return null;
  return {
    id,
    label,
    value: slot.text ?? t('card.not_available', locale),
    entityId: slot.entityId,
    tone: slot.text !== null ? tone : 'muted',
  };
}

function compactRows(items: Array<PopupRow | null>): PopupRow[] {
  return items.filter((r): r is PopupRow => r !== null);
}

export function buildPopupModel(
  target: HitTargetId,
  vm: CardViewModel,
  map: ResolvedEntityMap,
): PopupContentModel {
  const loc = vm.locale;
  const na = t('card.not_available', loc);

  let sections: PopupSection[];
  switch (target) {
    case 'solar':
      sections = buildSolarSections(vm, map, loc, na);
      break;
    case 'battery':
      sections = buildBatterySections(vm, map, loc, na);
      break;
    case 'grid':
      sections = buildGridSections(vm, map, loc, na);
      break;
    case 'home':
      sections = buildHomeSections(vm, map, loc, na);
      break;
    case 'inverter':
      sections = buildInverterSections(vm, map, loc, na);
      break;
    case 'alarm':
      sections = buildAlarmSections(vm, map, loc, na);
      break;
  }

  // Filter out empty optional sections, keeping at least a clean notice if zero fields are mapped
  const nonEmpty = sections.filter((s) => s.rows.length > 0);
  if (nonEmpty.length === 0) {
    nonEmpty.push({
      title: t('popups.sections.summary', loc),
      rows: [{ id: 'empty', label: t(`nodes.${target}`, loc), value: t('popups.empty', loc), tone: 'muted' }],
    });
  }

  return {
    target,
    title: t(`popups.titles.${target}`, loc),
    closeAriaLabel: t('popups.close', loc),
    moreInfoAriaLabel: t('popups.open_more_info', loc),
    sections: nonEmpty,
  };
}

function buildSolarSections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  _na: string,
): PopupSection[] {
  const d = vm.diagnostics.solar;
  const summaryRows: PopupRow[] = [
    {
      id: 'pv_total_power',
      label: t('popups.rows.total_pv_power', loc),
      value: fmtW(vm.solar.powerW, loc),
      entityId: map.solar.powerEntity,
      tone: vm.solar.active ? 'ok' : 'normal',
    },
  ];
  const repVoltEntity =
    map.solar.voltageEntity ??
    (map.solar.voltageStrategy === 'primary_mppt'
      ? map.solar.mppt1VoltageEntity
      : undefined);
  if (repVoltEntity || vm.solar.voltageV !== null) {
    summaryRows.push({
      id: 'pv_rep_voltage',
      label: t('popups.rows.rep_pv_voltage', loc),
      value: fmtV(vm.solar.voltageV, loc),
      entityId: repVoltEntity,
      tone: vm.solar.voltageV !== null ? 'normal' : 'muted',
    });
  }

  const mppt1Rows = compactRows([
    maybeSlotRow('pv1_power', t('popups.rows.pv1_power', loc), d.mppt1.powerW, fmtW, loc),
    maybeSlotRow('pv1_voltage', t('popups.rows.pv1_voltage', loc), d.mppt1.voltageV, fmtV, loc),
    maybeSlotRow('pv1_current', t('popups.rows.pv1_current', loc), d.mppt1.currentA, fmtA, loc),
  ]);

  const mppt2Rows = compactRows([
    maybeSlotRow('pv2_power', t('popups.rows.pv2_power', loc), d.mppt2.powerW, fmtW, loc),
    maybeSlotRow('pv2_voltage', t('popups.rows.pv2_voltage', loc), d.mppt2.voltageV, fmtV, loc),
    maybeSlotRow('pv2_current', t('popups.rows.pv2_current', loc), d.mppt2.currentA, fmtA, loc),
  ]);

  return [
    { title: t('popups.sections.summary', loc), rows: summaryRows },
    { title: t('popups.sections.mppt1', loc), rows: mppt1Rows },
    { title: t('popups.sections.mppt2', loc), rows: mppt2Rows },
  ];
}

function buildBatterySections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  na: string,
): PopupSection[] {
  const b = vm.battery;
  const diag = vm.diagnostics.battery;

  const fallbackStateLabel =
    b.direction === 'charging'
      ? t('popups.states.battery_charging_state', loc)
      : b.direction === 'discharging'
        ? t('popups.states.battery_discharging_state', loc)
        : b.direction === 'idle'
          ? t('popups.states.battery_idle_state', loc)
          : na;

  const stateEntity = map.battery.operatingModeEntity ?? map.battery.powerEntity;
  const stateValue = diag.operatingMode.configured
    ? (diag.operatingMode.text !== null
      ? localizeBatteryOperatingMode(diag.operatingMode.text, loc)
      : na)
    : fallbackStateLabel;

  let powerText = na;
  if (b.netWatts !== null && Number.isFinite(b.netWatts)) {
    const rounded = Math.round(b.netWatts);
    const signStr = `${rounded > 0 ? '+' : ''}${rounded} W`;
    if (b.direction === 'charging') {
      powerText = `${signStr} (${t('popups.states.battery_charging_state', loc)})`;
    } else if (b.direction === 'discharging') {
      powerText = `${signStr} (${t('popups.states.battery_discharging_state', loc)})`;
    } else {
      powerText = `${signStr} (${t('popups.states.battery_idle_state', loc)})`;
    }
  }

  const rows: PopupRow[] = [
    {
      id: 'bat_state',
      label: t('popups.rows.battery_state', loc),
      value: stateValue,
      entityId: stateEntity,
      tone: b.direction === 'charging' ? 'ok' : b.direction === 'discharging' ? 'warn' : 'normal',
    },
    {
      id: 'bat_soc',
      label: t('popups.rows.battery_soc', loc),
      value: b.socPercent !== null ? `${Math.round(b.socPercent)}%` : na,
      entityId: map.battery.socEntity,
      tone: b.socPercent !== null && b.socPercent <= 15 ? 'fault' : 'normal',
    },
    {
      id: 'bat_power',
      label: t('popups.rows.battery_power_signed', loc),
      value: powerText,
      entityId: map.battery.powerEntity ?? map.battery.chargePowerEntity,
    },
  ];

  if (map.battery.voltageEntity || b.voltageV !== null) {
    rows.push({
      id: 'bat_voltage',
      label: t('popups.rows.battery_voltage', loc),
      value: fmtV(b.voltageV, loc),
      entityId: map.battery.voltageEntity,
      tone: b.voltageV !== null ? 'normal' : 'muted',
    });
  }
  if (map.battery.currentEntity || b.currentA !== null) {
    rows.push({
      id: 'bat_current',
      label: t('popups.rows.battery_current', loc),
      value: fmtA(b.currentA, loc),
      entityId: map.battery.currentEntity,
      tone: b.currentA !== null ? 'normal' : 'muted',
    });
  }
  if (map.battery.tempEntity) {
    rows.push({
      id: 'bat_temp',
      label: t('popups.rows.battery_temp', loc),
      value: fmtTemp(b.temperature, loc),
      entityId: map.battery.tempEntity,
      tone: b.temperature.status === 'valid' ? 'normal' : 'muted',
    });
  }
  if (vm.showAdvancedDiagnostics && diag.activeSource) {
    rows.push({
      id: 'bat_source',
      label: t('popups.rows.battery_source', loc),
      value: localizeTelemetrySource(diag.activeSource, loc),
      entityId: map.battery.powerEntity,
      tone: 'muted',
    });
  }

  return [{ title: t('popups.sections.battery', loc), rows }];
}

function buildGridSections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  na: string,
): PopupSection[] {
  const g = vm.diagnostics.grid;

  const dirLabel =
    vm.grid.direction === 'import'
      ? `${t('flow.grid_import', loc)} (${fmtW(vm.grid.flowPowerW, loc)})`
      : vm.grid.direction === 'export'
        ? `${t('flow.grid_export', loc)} (${fmtW(vm.grid.flowPowerW, loc)})`
        : vm.grid.direction === 'idle'
          ? t('flow.idle', loc)
          : na;

  const powerRows: PopupRow[] = [
    {
      id: 'grid_direction',
      label: t('popups.rows.grid_direction', loc),
      value: dirLabel,
      entityId: map.grid.directionEntity ?? map.grid.powerEntity,
      tone: vm.grid.active ? 'ok' : 'normal',
    },
  ];
  const signedRow = maybeSlotRow('grid_net', t('popups.rows.net_grid_power', loc), g.signedPowerW, fmtW, loc);
  if (signedRow) powerRows.push(signedRow);
  const impRow = maybeSlotRow('grid_imp', t('popups.rows.grid_import_power', loc), g.importPowerW, fmtW, loc);
  if (impRow) powerRows.push(impRow);
  const expRow = maybeSlotRow('grid_exp', t('popups.rows.grid_export_power', loc), g.exportPowerW, fmtW, loc);
  if (expRow) powerRows.push(expRow);

  if (map.grid.voltageEntity || map.inverter.acVoltageFallbackEntity || vm.grid.voltageV !== null) {
    powerRows.push({
      id: 'grid_disp_v',
      label: t('popups.rows.grid_voltage', loc),
      value: fmtV(vm.grid.voltageV, loc),
      entityId: map.grid.voltageEntity ?? map.inverter.acVoltageFallbackEntity,
      tone: vm.grid.voltageV !== null ? 'normal' : 'muted',
    });
  }
  if (vm.supplyModeConfigured) {
    powerRows.push({
      id: 'grid_supply',
      label: t('popups.rows.supply_mode', loc),
      value: vm.supplyModeLabel,
      entityId: map.inverter.supplyEntity,
    });
  }

  // Phase rows filtered strictly by AC topology
  const phaseItems: Array<PopupRow | null> = [
    {
      id: 'grid_topology',
      label: t('popups.rows.grid_topology', loc),
      value: t(`popups.states.topology_${g.topology}`, loc),
      tone: 'muted',
    },
    maybeSlotRow('grid_l1_v', t('popups.rows.grid_l1_v', loc), g.l1.voltageV, fmtV, loc),
    maybeSlotRow('grid_l1_a', t('popups.rows.grid_l1_a', loc), g.l1.currentA, fmtA, loc),
  ];
  if (g.topology === 'split_phase' || g.topology === 'three_phase') {
    phaseItems.push(
      maybeSlotRow('grid_l2_v', t('popups.rows.grid_l2_v', loc), g.l2.voltageV, fmtV, loc),
      maybeSlotRow('grid_l2_a', t('popups.rows.grid_l2_a', loc), g.l2.currentA, fmtA, loc),
    );
  }
  if (g.topology === 'three_phase') {
    phaseItems.push(
      maybeSlotRow('grid_l3_v', t('popups.rows.grid_l3_v', loc), g.l3.voltageV, fmtV, loc),
      maybeSlotRow('grid_l3_a', t('popups.rows.grid_l3_a', loc), g.l3.currentA, fmtA, loc),
    );
  }
  const phaseRows = compactRows(phaseItems);

  const ownerKey =
    map.gridConfirmationOwner === 'backend'
      ? 'modes.grid_owner_backend'
      : map.gridConfirmationOwner === 'frontend_hysteresis'
        ? 'modes.grid_owner_hysteresis'
        : 'modes.grid_owner_immediate';
  const smItems: Array<PopupRow | null> = [
    {
      id: 'grid_owner',
      label: t('popups.rows.grid_owner', loc),
      value: t(ownerKey, loc),
      tone: 'muted',
    },
    maybeTextSlotRow('grid_cand', t('popups.rows.grid_raw_candidate', loc), g.rawCandidate.configured ? { ...g.rawCandidate, text: g.rawCandidate.text !== null ? localizeGridRawCandidate(g.rawCandidate.text, loc) : null } : g.rawCandidate, loc),
  ];
  if (g.importConfirmed.configured || g.exportConfirmed.configured || g.bothLow.configured) {
    smItems.push({
      id: 'grid_flags',
      label: t('popups.rows.grid_confirmed_flags', loc),
      value: `${localizeBinaryFlag(g.importConfirmed.text, loc, na)} / ${localizeBinaryFlag(g.exportConfirmed.text, loc, na)} / ${localizeBinaryFlag(g.bothLow.text, loc, na)}`,
      entityId: g.rawCandidate.entityId,
      tone: 'muted',
    });
  }

  return [
    { title: t('popups.sections.grid_power', loc), rows: powerRows },
    { title: t('popups.sections.grid_phases', loc), rows: phaseRows.length > 1 ? phaseRows : [] },
    {
      title: t('popups.sections.grid_sm', loc),
      rows: vm.showAdvancedDiagnostics ? compactRows(smItems) : [],
    },
  ];
}

function buildHomeSections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  na: string,
): PopupSection[] {
  const h = vm.diagnostics.home;
  const top = vm.diagnostics.grid.topology;

  const mainRows: PopupRow[] = [
    {
      id: 'home_power',
      label: t('popups.rows.home_power', loc),
      value: fmtW(vm.home.powerW, loc),
      entityId: map.home.powerEntity,
      tone: vm.home.active ? 'ok' : 'normal',
    },
  ];
  if (map.home.voltageEntity || map.inverter.acVoltageFallbackEntity || vm.home.voltageV !== null) {
    mainRows.push({
      id: 'home_voltage',
      label: t('popups.rows.home_voltage', loc),
      value: fmtV(vm.home.voltageV, loc),
      entityId: map.home.voltageEntity ?? map.inverter.acVoltageFallbackEntity,
      tone: vm.home.voltageV !== null ? 'normal' : 'muted',
    });
  }
  if (vm.supplyModeConfigured) {
    mainRows.push({
      id: 'home_supply',
      label: t('popups.rows.supply_mode', loc),
      value: vm.supplyModeLabel,
      entityId: map.inverter.supplyEntity,
    });
  }
  if (h.apparentPowerVA.configured) {
    mainRows.push({
      id: 'home_va',
      label: t('popups.rows.home_apparent', loc),
      value:
        h.apparentPowerVA.measurement.status === 'valid' &&
          h.apparentPowerVA.measurement.value !== null
          ? `${Math.round(h.apparentPowerVA.measurement.value)} VA`
          : na,
      entityId: h.apparentPowerVA.entityId,
    });
  }
  if (h.loadPercent.configured) {
    mainRows.push({
      id: 'home_load_pct',
      label: t('popups.rows.home_load_pct', loc),
      value:
        h.loadPercent.measurement.status === 'valid' &&
          h.loadPercent.measurement.value !== null
          ? `${Math.round(h.loadPercent.measurement.value)}%`
          : na,
      entityId: h.loadPercent.entityId,
    });
  }

  const phaseItems: Array<PopupRow | null> = [
    maybeSlotRow('home_l1', t('popups.rows.home_l1_power', loc), h.phaseL1PowerW, fmtW, loc),
  ];
  if (top === 'split_phase' || top === 'three_phase') {
    phaseItems.push(
      maybeSlotRow('home_l2', t('popups.rows.home_l2_power', loc), h.phaseL2PowerW, fmtW, loc),
    );
  }
  if (top === 'three_phase') {
    phaseItems.push(
      maybeSlotRow('home_l3', t('popups.rows.home_l3_power', loc), h.phaseL3PowerW, fmtW, loc),
    );
  }

  return [
    { title: t('popups.sections.home_load', loc), rows: mainRows },
    { title: t('popups.sections.home_phases', loc), rows: compactRows(phaseItems) },
  ];
}

function buildInverterSections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  _na: string,
): PopupSection[] {
  const inv = vm.diagnostics.inverter;

  const summaryRows: PopupRow[] = [
    {
      id: 'inv_status',
      label: t('popups.rows.inverter_status', loc),
      value: vm.inverterStatusLabel,
      entityId: map.inverter.statusEntity,
      tone:
        vm.inverterStatus === 'fault'
          ? 'fault'
          : vm.inverterStatus === 'running'
            ? 'ok'
            : vm.inverterStatus === 'offline'
              ? 'muted'
              : 'normal',
    },
  ];
  if (vm.supplyModeConfigured) {
    summaryRows.push({
      id: 'inv_supply',
      label: t('popups.rows.supply_mode', loc),
      value: vm.supplyModeLabel,
      entityId: map.inverter.supplyEntity,
    });
  }

  const tempRows = compactRows([
    map.inverter.pvTempEntity
      ? {
        id: 't_pv',
        label: t('popups.rows.pv_temp', loc),
        value: fmtTemp(vm.temperatures.pv, loc),
        entityId: map.inverter.pvTempEntity,
      }
      : null,
    map.inverter.inverterTempEntity
      ? {
        id: 't_inv',
        label: t('popups.rows.inverter_temp', loc),
        value: fmtTemp(vm.temperatures.inverter, loc),
        entityId: map.inverter.inverterTempEntity,
      }
      : null,
    map.inverter.transformerTempEntity
      ? {
        id: 't_xfmr',
        label: t('popups.rows.transformer_temp', loc),
        value: fmtTemp(vm.temperatures.transformer, loc),
        entityId: map.inverter.transformerTempEntity,
      }
      : null,
    map.inverter.ambientTempEntity
      ? {
        id: 't_amb',
        label: t('popups.rows.ambient_temp', loc),
        value: fmtTemp(vm.temperatures.ambient, loc),
        entityId: map.inverter.ambientTempEntity,
      }
      : null,
  ]);

  const adv = vm.showAdvancedDiagnostics;
  const ratedRow = maybeSlotRow('rated_w', t('popups.rows.rated_power', loc), inv.ratedPowerW, fmtW, loc);
  const busRows = adv
    ? compactRows([
      maybeSlotRow('bus_pos', t('popups.rows.bus_pos', loc), inv.busPosVoltageV, fmtV, loc),
      maybeSlotRow('bus_neg', t('popups.rows.bus_neg', loc), inv.busNegVoltageV, fmtV, loc),
      ratedRow,
    ])
    : [];

  const deviceItems: Array<PopupRow | null> = [
    ...(adv ? [] : [ratedRow]),
    maybeTextSlotRow('serial', t('popups.rows.serial_number', loc), inv.serialNumber, loc),
    maybeTextSlotRow('firmware', t('popups.rows.firmware', loc), inv.firmwareVersion, loc),
  ];
  if (adv && inv.hardwareInfo) {
    const parts = [
      inv.hardwareInfo.hwverM1 ? `M1:${inv.hardwareInfo.hwverM1}` : null,
      inv.hardwareInfo.hwverM2 ? `M2:${inv.hardwareInfo.hwverM2}` : null,
      inv.hardwareInfo.hwverS1 ? `S1:${inv.hardwareInfo.hwverS1}` : null,
      inv.hardwareInfo.libver ? `Lib:${inv.hardwareInfo.libver}` : null,
    ].filter(Boolean);
    if (parts.length > 0) {
      deviceItems.push({
        id: 'hw_info',
        label: t('popups.rows.hw_versions', loc),
        value: parts.join(' '),
        entityId: map.inverter.firmwareEntity,
        tone: 'muted',
      });
    }
  }

  return [
    { title: t('popups.sections.summary', loc), rows: summaryRows },
    { title: t('popups.sections.temperatures', loc), rows: tempRows },
    { title: t('popups.sections.dc_bus', loc), rows: busRows },
    { title: t('popups.sections.device_info', loc), rows: compactRows(deviceItems) },
  ];
}

function buildAlarmSections(
  vm: CardViewModel,
  map: ResolvedEntityMap,
  loc: SupportedLocale,
  na: string,
): PopupSection[] {
  const a = vm.alarm;
  const adv = vm.showAdvancedDiagnostics;
  const isActiveFault = a.liveAlarmActive === 'on';

  const liveRows: PopupRow[] = [
    {
      id: 'alm_live',
      label: t('popups.rows.alarm_status', loc),
      value: a.displayLabel,
      entityId: map.inverter.alarmActiveEntity,
      tone: isActiveFault ? 'fault' : a.liveAlarmActive === 'off' ? 'ok' : 'warn',
    },
    {
      id: 'alm_summary',
      label: t('popups.rows.alarm_summary', loc),
      value: localizeAlarmSummary(a.alarmSummary, loc),
      entityId: map.inverter.alarmSummaryEntity ?? map.inverter.alarmActiveEntity,
      tone: isActiveFault ? 'fault' : 'normal',
    },
  ];
  if (a.alarmClassification && a.alarmClassification !== a.liveAlarmActive && (isActiveFault || adv)) {
    const localizedClass = localizeAlarmClassification(a.alarmClassification, loc);
    liveRows.push({
      id: 'alm_class',
      label: t('popups.rows.alarm_classification', loc),
      value: localizedClass,
      entityId: map.inverter.alarmActiveEntity,
      note: adv && localizedClass !== a.alarmClassification
        ? `${t('popups.rows.raw_identifier_prefix', loc)}: ${a.alarmClassification}`
        : undefined,
      multiline: true,
    });
  }
  if ((map.inverter.alarmCodeEntity || a.alarmCode !== undefined) && (isActiveFault || adv)) {
    liveRows.push({
      id: 'alm_code',
      label: t('popups.rows.alarm_code', loc),
      value: a.alarmCode ?? na,
      entityId: map.inverter.alarmCodeEntity,
      note: a.reliabilityWarning ? localizeProvenanceCode(a.reliabilityWarning, loc) : undefined,
      multiline: true,
    });
  }

  // Diagnostic disagreement & raw status rows (never misrepresented as confirmed active fault)
  const diagRows: PopupRow[] = [];
  if (adv) {
    if (map.inverter.alarmDisagreementEntity || a.sourceDisagreement) {
      diagRows.push({
        id: 'alm_disagree',
        label: t('popups.rows.alarm_disagreement', loc),
        value: a.sourceDisagreement
          ? t('popups.states.disagreement_yes', loc)
          : t('popups.states.disagreement_no', loc),
        entityId: map.inverter.alarmDisagreementEntity,
        tone: a.sourceDisagreement ? 'warn' : 'ok',
        multiline: a.sourceDisagreement,
      });
    }
    if (a.disagreementReasons.length > 0) {
      const localizedReasons = a.disagreementReasons.map((r) => localizeDisagreementReason(r, loc));
      const hasRawDifference = localizedReasons.some((val, idx) => val !== a.disagreementReasons[idx]);
      diagRows.push({
        id: 'alm_reasons',
        label: t('popups.rows.alarm_disagreement_reasons', loc),
        value: localizedReasons.join('; '),
        entityId: map.inverter.alarmDisagreementEntity,
        tone: 'warn',
        note: hasRawDifference
          ? `${t('popups.rows.raw_identifier_prefix', loc)}: ${a.disagreementReasons.join(', ')}`
          : undefined,
        multiline: true,
      });
    }
    if (a.rawFaultAlarm !== undefined || a.alarmWord3Raw !== undefined) {
      const rawParts = [
        a.rawFaultAlarm !== undefined ? `fault_alarm=${a.rawFaultAlarm}` : null,
        a.rawAlarmFlag !== undefined ? `flag=${a.rawAlarmFlag}` : null,
        a.alarmWord3Raw !== undefined ? `word3=${String(a.alarmWord3Raw)}` : null,
      ].filter(Boolean);
      diagRows.push({
        id: 'alm_raw',
        label: t('popups.rows.alarm_raw_bits', loc),
        value: rawParts.join(' | '),
        entityId: map.inverter.alarmActiveEntity,
        tone: 'muted',
        multiline: true,
      });
    }
  }

  // Historical fault section with explicit UF-03-ALARM-R4 non-blocking provenance
  const histRows: PopupRow[] = [];
  if (adv) {
    if (map.inverter.faultCountEntity) {
      histRows.push({
        id: 'hist_cnt',
        label: t('popups.rows.fault_count', loc),
        value:
          a.faultRecordCount.status === 'valid' && a.faultRecordCount.value !== null
            ? String(Math.round(a.faultRecordCount.value))
            : na,
        entityId: map.inverter.faultCountEntity,
        tone: 'muted',
      });
    }
    if (map.inverter.faultPointerEntity) {
      histRows.push({
        id: 'hist_ptr',
        label: t('popups.rows.fault_pointer', loc),
        value:
          a.faultRecordPointer.status === 'valid' && a.faultRecordPointer.value !== null
            ? String(Math.round(a.faultRecordPointer.value))
            : na,
        entityId: map.inverter.faultPointerEntity,
        tone: 'muted',
      });
    }
    if (a.historicalFaultText) {
      histRows.push({
        id: 'hist_text',
        label: t('popups.rows.historical_fault_text', loc),
        value: a.historicalFaultText,
        entityId: map.inverter.alarmCodeEntity ?? map.inverter.alarmActiveEntity,
        tone: 'muted',
        multiline: true,
      });
    }
    if (a.historicalFaultLatest) {
      histRows.push({
        id: 'hist_raw',
        label: t('popups.rows.historical_fault_raw', loc),
        value: a.historicalFaultLatest,
        entityId: map.inverter.alarmCodeEntity,
        tone: 'muted',
        multiline: true,
      });
    }
    if (
      a.historicalFaultText ||
      a.historicalFaultLatest ||
      a.historicalProvenance ||
      a.isReconstructedFromLiveTelemetry !== undefined
    ) {
      const provenanceDesc =
        a.isReconstructedFromLiveTelemetry || a.readsInverterFaultMemory === false
          ? t('popups.states.provenance_reconstructed', loc)
          : t('popups.states.provenance_nonblocking', loc);
      const localizedProv = a.historicalProvenance
        ? localizeProvenanceCode(a.historicalProvenance, loc)
        : undefined;
      const preserveRawProvNote =
        a.historicalProvenance && localizedProv && localizedProv !== a.historicalProvenance
          ? `${t('popups.rows.raw_identifier_prefix', loc)}: ${a.historicalProvenance}`
          : undefined;
      histRows.push({
        id: 'hist_prov',
        label: t('popups.rows.historical_provenance', loc),
        value: localizedProv
          ? `${localizedProv} — ${provenanceDesc}`
          : provenanceDesc,
        note: preserveRawProvNote,
        tone: 'muted',
        multiline: true,
      });
    }
  }

  return [
    { title: t('popups.sections.alarm_live', loc), rows: liveRows },
    { title: t('popups.sections.alarm_diagnostics', loc), rows: diagRows },
    { title: t('popups.sections.alarm_history', loc), rows: histRows },
  ];
}
