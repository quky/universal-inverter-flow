import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import {
  CHEVRON_WIDTH_SCALE_MAX,
  CHEVRON_WIDTH_SCALE_MIN,
} from '../config/defaults';
import type {
  ConfigMode,
  ConfigValidationResult,
  UniversalInverterFlowUserConfig,
} from '../config/schema';
import { validateAndNormalizeConfig } from '../config/validator';
import { formatValidationIssue, resolveLocale, t, type SupportedLocale } from '../i18n/i18n';
import {
  discoverAdapterInstances,
  type DiscoveredAdapterInstance,
} from '../mapping/adapter-discovery';
import { buildAdapterEntityId } from '../mapping/contract';
import { mapManualEntities } from '../mapping/manual-mapper';
import { normalizeBatteryPower, normalizeGridInputs } from '../normalize/sign-normalizer';
import { normalizePowerW } from '../normalize/unit-normalizer';
import { computeGridSmSignature, gridConfirmationRegistry } from '../state/grid-status-bus';
import type { HomeAssistant } from '../types/hass';
import {
  collectDomainEntities,
  deepClone,
  type EntityCompatibilityHint,
  getAtPath,
  setAtPath,
  stableConfigEquals,
  switchConfigMode,
} from './config-patch';
import {
  detectHaPickerCapabilities,
  ensureHaCardHelpersLoaded,
  getEntityAvailabilityStatus,
  type HaPickerCapabilities,
} from './ha-loader';

export const EDITOR_TAG = 'universal-inverter-flow-editor';

export type EditorSectionId =
  | 'general'
  | 'solar'
  | 'battery'
  | 'grid'
  | 'home'
  | 'inverter'
  | 'appearance'
  | 'advanced';

const SECTION_IDS: readonly EditorSectionId[] = [
  'general',
  'solar',
  'battery',
  'grid',
  'home',
  'inverter',
  'appearance',
  'advanced',
];

const KNOWN_TOP_LEVEL_KEYS = new Set([
  'type',
  'mode',
  'title',
  'language',
  'adapter_instance',
  'overrides',
  'solar',
  'battery',
  'grid',
  'home',
  'inverter',
  'appearance',
  'advanced',
]);

interface SelectOption {
  readonly value: string;
  readonly label: string;
}

/**
 * Native Lovelace visual configuration editor for `custom:universal-inverter-flow`.
 * Strictly read-only (zero `callService`), preserves unknown YAML keys,
 * avoids spurious `config-changed` loops on `hass` updates, and gracefully
 * uses native HA `<ha-selector>` / `<ha-entity-picker>` when registered or a
 * searchable accessible combobox fallback when running standalone.
 */
export class UniversalInverterFlowEditor extends LitElement {
  public hass?: HomeAssistant;
  public statusSourceCardUid?: string;
  private _unsubscribeGridStatus?: () => void;
  private _currentGridSmSignature?: string;
  private _config: UniversalInverterFlowUserConfig = {
    type: 'custom:universal-inverter-flow',
    mode: 'adapter',
  };
  private _expanded: Record<EditorSectionId, boolean> = {
    general: true,
    solar: false,
    battery: false,
    grid: false,
    home: false,
    inverter: false,
    appearance: false,
    advanced: false,
  };
  private _openPickerKey: string | null = null;
  private _pickerSearch: Record<string, string> = {};
  private _pickerMode: HaPickerCapabilities['mode'] = 'fallback';

  public static properties = {
    hass: { attribute: false },
    _config: { state: true },
    _expanded: { state: true },
    _openPickerKey: { state: true },
    _pickerSearch: { state: true },
    _pickerMode: { state: true },
  };

  public static styles = css`
    :host {
      display: block;
      box-sizing: border-box;
      width: 100%;
      max-width: 100%;
      overflow-x: clip;
      color: var(--primary-text-color, #e6edf3);
      font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, sans-serif);
      font-size: 13px;
      line-height: 1.4;
    }

    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }

    .editor-root {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
    }

    .summary-banner {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      font-size: 12px;
    }

    .summary-banner.status-ok {
      border-color: var(--success-color, rgba(63, 185, 80, 0.55));
    }

    .summary-banner.status-warn {
      border-color: var(--warning-color, rgba(210, 153, 34, 0.7));
    }

    .summary-banner.status-error {
      border-color: var(--error-color, rgba(248, 81, 73, 0.85));
    }

    .summary-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-weight: 600;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.16));
      background: var(--card-background-color, rgba(0, 0, 0, 0.18));
    }

    .badge.ok {
      color: var(--success-color, #3fb950);
    }

    .badge.warn {
      color: var(--warning-color, #d29922);
    }

    .badge.error {
      color: var(--error-color, #f85149);
    }

    .issue-list {
      margin: 0;
      padding-left: 18px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      font-size: 12px;
    }

    .section-card {
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      border-radius: 10px;
      background: var(--card-background-color, rgba(22, 27, 34, 0.72));
      overflow: visible;
    }

    .section-toggle {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 13px;
      background: transparent;
      border: none;
      color: inherit;
      font: inherit;
      font-weight: 600;
      font-size: 13.5px;
      text-align: left;
      cursor: pointer;
      border-radius: 10px;
    }

    .section-toggle:hover {
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.05));
    }

    .section-toggle:focus-visible,
    button:focus-visible,
    input:focus-visible,
    select:focus-visible {
      outline: 2px solid var(--primary-color, #58a6ff);
      outline-offset: 2px;
    }

    .section-chevron {
      font-size: 12px;
      opacity: 0.8;
      transition: transform 0.15s ease;
    }

    .section-chevron.expanded {
      transform: rotate(90deg);
    }

    .section-body {
      padding: 4px 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      border-top: 1px solid var(--divider-color, rgba(255, 255, 255, 0.1));
    }

    .section-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 12px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .field label,
    .field-label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #9ba7b4);
    }

    input[type='text'],
    input[type='number'],
    select {
      width: 100%;
      min-width: 0;
      padding: 7px 9px;
      border-radius: 7px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--secondary-background-color, rgba(13, 17, 23, 0.85));
      color: var(--primary-text-color, #e6edf3);
      font: inherit;
      font-size: 12.5px;
    }

    input[type='range'] {
      width: 100%;
      accent-color: var(--primary-color, #58a6ff);
    }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 2px;
      cursor: pointer;
      font-size: 12.5px;
    }

    .checkbox-row input[type='checkbox'] {
      width: 16px;
      height: 16px;
      accent-color: var(--primary-color, #58a6ff);
      flex: 0 0 auto;
    }

    .callout {
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      line-height: 1.4;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.14));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
    }

    .callout.info {
      border-left: 3px solid var(--primary-color, #58a6ff);
    }

    .callout.warn {
      border-left: 3px solid var(--warning-color, #d29922);
    }

    .callout.error {
      border-left: 3px solid var(--error-color, #f85149);
    }

    .live-pill {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.16));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.05));
    }

    .entity-picker-wrap {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .combobox-row {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
    }

    .combobox-input {
      flex: 1 1 auto;
    }

    .icon-btn {
      flex: 0 0 auto;
      padding: 6px 8px;
      border-radius: 7px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.2));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.06));
      color: inherit;
      cursor: pointer;
      font-size: 12px;
      line-height: 1;
    }

    .icon-btn:hover {
      border-color: var(--primary-color, #58a6ff);
    }

    .entity-dropdown {
      position: absolute;
      left: 0;
      right: 0;
      top: calc(100% - 2px);
      z-index: 40;
      max-height: 210px;
      overflow-y: auto;
      overflow-x: hidden;
      border-radius: 8px;
      border: 1px solid var(--primary-color, #58a6ff);
      background: var(--card-background-color, #161b22);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.42) rgba(255, 255, 255, 0.04);
    }

    .entity-dropdown::-webkit-scrollbar {
      width: 8px;
    }

    .entity-dropdown::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 999px;
    }

    .entity-dropdown::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.36);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: content-box;
    }

    .entity-dropdown::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.58);
      border: 2px solid transparent;
      background-clip: content-box;
    }

    .entity-option {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      width: 100%;
      min-width: 0;
      padding: 7px 10px;
      border: none;
      border-bottom: 1px solid var(--divider-color, rgba(255, 255, 255, 0.08));
      background: transparent;
      color: inherit;
      text-align: left;
      cursor: pointer;
      font: inherit;
    }

    .entity-option:hover,
    .entity-option[aria-selected='true'] {
      background: var(--secondary-background-color, rgba(88, 166, 255, 0.14));
    }

    .entity-option-title {
      display: flex;
      width: 100%;
      min-width: 0;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
    }

    .entity-option-name {
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }

    .entity-option-meta {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 11px;
    }

    .match-chip {
      padding: 1px 5px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      color: var(--success-color, #3fb950);
      border: 1px solid rgba(63, 185, 80, 0.45);
      background: rgba(63, 185, 80, 0.12);
    }

    .entity-option-id {
      font-size: 11px;
      color: var(--secondary-text-color, #9ba7b4);
      max-width: 100%;
      overflow-wrap: anywhere;
      word-break: break-all;
    }

    .issue-path {
      font-size: 10.5px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      color: var(--secondary-text-color, #9ba7b4);
      opacity: 0.85;
      margin-left: 4px;
    }

    .field-help {
      font-size: 11.5px;
      line-height: 1.35;
      color: var(--secondary-text-color, #9ba7b4);
    }

    .field-warn {
      font-size: 11px;
      color: var(--warning-color, #d29922);
      word-break: break-word;
    }

    .sub-group {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 9px 10px;
      border-radius: 8px;
      border: 1px dashed var(--divider-color, rgba(255, 255, 255, 0.15));
    }

    .sub-group-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--primary-text-color, #e6edf3);
    }

    .adapter-card-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .adapter-card-btn {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.18));
      background: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
      color: inherit;
      cursor: pointer;
      text-align: left;
      font: inherit;
    }

    .adapter-card-btn.selected {
      border-color: var(--primary-color, #58a6ff);
      background: rgba(88, 166, 255, 0.12);
    }

    .action-btn {
      align-self: flex-start;
      padding: 6px 10px;
      border-radius: 7px;
      border: 1px solid var(--primary-color, #58a6ff);
      background: rgba(88, 166, 255, 0.14);
      color: inherit;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .range-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 64px;
      align-items: center;
      gap: 8px;
    }

    .range-val {
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      font-size: 12px;
    }

    @media (max-width: 520px) {
      .grid-2 {
        grid-template-columns: minmax(0, 1fr);
      }

      .section-toggle {
        padding: 10px;
      }

      .section-body {
        padding: 4px 10px 12px;
      }
    }
  `;

  public setConfig(config: UniversalInverterFlowUserConfig): void {
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error('Configuration must be an object.');
    }
    this._config = deepClone(config);
    this.requestUpdate();
  }

  public getConfig(): UniversalInverterFlowUserConfig {
    return deepClone(this._config);
  }

  public expandSection(section: EditorSectionId): void {
    const next: Record<EditorSectionId, boolean> = { ...this._expanded };
    for (const id of SECTION_IDS) {
      next[id] = id === section;
    }
    this._expanded = next;
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this._pickerMode = detectHaPickerCapabilities().mode;
    void ensureHaCardHelpersLoaded().then((caps) => {
      if (caps.mode !== this._pickerMode) {
        this._pickerMode = caps.mode;
      }
    });
    if (!this._unsubscribeGridStatus) {
      this._unsubscribeGridStatus = gridConfirmationRegistry.subscribe((changedSigs) => {
        if (this._currentGridSmSignature && changedSigs.includes(this._currentGridSmSignature)) {
          this.requestUpdate();
        }
      });
    }
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._unsubscribeGridStatus) {
      this._unsubscribeGridStatus();
      this._unsubscribeGridStatus = undefined;
    }
  }

  private getLocale(): SupportedLocale {
    return resolveLocale(this._config.language, this.hass?.locale);
  }

  private emitConfig(nextConfig: UniversalInverterFlowUserConfig): void {
    const cloned = deepClone(nextConfig);
    if (!cloned.type) {
      cloned.type = 'custom:universal-inverter-flow';
    }
    if (stableConfigEquals(this._config, cloned)) {
      return;
    }
    this._config = cloned;
    this.dispatchEvent(
      new CustomEvent<{ config: UniversalInverterFlowUserConfig }>('config-changed', {
        detail: { config: deepClone(cloned) },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private updatePath(path: readonly string[], value: unknown): void {
    const next = setAtPath(
      this._config as Record<string, unknown>,
      path,
      value,
    ) as UniversalInverterFlowUserConfig;
    this.emitConfig(next);
  }

  private toggleSection(id: EditorSectionId): void {
    const willOpen = !this._expanded[id];
    const next: Record<EditorSectionId, boolean> = { ...this._expanded };
    for (const secId of SECTION_IDS) {
      next[secId] = willOpen && secId === id;
    }
    this._expanded = next;
    this._openPickerKey = null;
  }

  private getAdapterAcVoltageAttributes(
    norm: ConfigValidationResult['normalized'],
  ): Record<string, unknown> | undefined {
    if (norm.mode !== 'adapter' || !this.hass?.states) {
      return undefined;
    }
    const entityId =
      norm.overrides.ac_voltage ??
      (norm.adapter_instance ? buildAdapterEntityId(norm.adapter_instance, 'ac_voltage') : undefined);
    return entityId ? this.hass.states[entityId]?.attributes : undefined;
  }

  private resolveEffectiveTopology(
    norm: ConfigValidationResult['normalized'],
  ): 'single_phase' | 'split_phase' | 'three_phase' {
    if (norm.grid.topology) {
      return norm.grid.topology;
    }
    const rawTop = this.getAdapterAcVoltageAttributes(norm)?.phase_topology;
    if (rawTop === 'split_phase' || rawTop === 'three_phase' || rawTop === 'single_phase') {
      return rawTop;
    }
    return 'single_phase';
  }

  private resolveEffectiveAcVoltageReference(
    norm: ConfigValidationResult['normalized'],
  ): 'l_n' | 'l_l' {
    if (norm.grid.ac_voltage_reference) {
      return norm.grid.ac_voltage_reference;
    }
    const rawRef = this.getAdapterAcVoltageAttributes(norm)?.ac_voltage_reference;
    if (rawRef === 'l_l' || rawRef === 'l_n') {
      return rawRef;
    }
    return 'l_n';
  }

  private handleModeChange(nextMode: ConfigMode): void {
    const discovered = discoverAdapterInstances(this.hass);
    const next = switchConfigMode(
      this._config as Record<string, unknown>,
      nextMode,
      discovered[0]?.instancePrefix,
    ) as UniversalInverterFlowUserConfig;
    this.emitConfig(next);
  }

  private collectConfiguredEntities(validation: ConfigValidationResult): string[] {
    const entities = new Set<string>();
    const norm = validation.normalized;
    const scanObj = (obj: Record<string, unknown> | undefined) => {
      if (!obj) return;
      for (const [key, val] of Object.entries(obj)) {
        if (
          typeof val === 'string' &&
          val.includes('.') &&
          (key.endsWith('_entity') || norm.mode === 'adapter')
        ) {
          entities.add(val);
        }
      }
    };
    scanObj(norm.overrides as Record<string, unknown>);
    scanObj(norm.solar as unknown as Record<string, unknown>);
    scanObj(norm.battery as unknown as Record<string, unknown>);
    scanObj(norm.grid as unknown as Record<string, unknown>);
    scanObj(norm.home as unknown as Record<string, unknown>);
    scanObj(norm.inverter as unknown as Record<string, unknown>);
    return Array.from(entities);
  }

  private findUnavailableEntities(validation: ConfigValidationResult): string[] {
    if (!this.hass) {
      return [];
    }
    return this.collectConfiguredEntities(validation).filter((entityId) => {
      const st = getEntityAvailabilityStatus(this.hass, entityId);
      return st === 'unavailable' || st === 'unknown' || st === 'missing';
    });
  }

  private renderValidationBanner(
    validation: ConfigValidationResult,
    unavailableEntities: string[],
    locale: SupportedLocale,
  ): TemplateResult {
    const hasErrors = validation.errors.length > 0;
    const hasWarnings = validation.warnings.length > 0 || unavailableEntities.length > 0;
    const statusClass = hasErrors ? 'status-error' : hasWarnings ? 'status-warn' : 'status-ok';

    return html`
      <div class="summary-banner ${statusClass}" role="status" aria-live="polite" data-testid="validation-banner">
        <div class="summary-header">
          <span>
            ${hasErrors
        ? `${t('editor.validation_errors', locale)} (${validation.errors.length})`
        : hasWarnings
          ? `${t('editor.validation_warnings', locale)} (${validation.warnings.length + unavailableEntities.length})`
          : t('editor.validation_ok', locale)}
          </span>
          <span class="badge ${this._pickerMode === 'fallback' ? '' : 'ok'}">
            ${this._pickerMode === 'fallback'
        ? t('editor.ha_fallback_picker', locale)
        : t('editor.ha_native_picker', locale)}
          </span>
        </div>
        ${validation.errors.length > 0 || validation.warnings.length > 0 || unavailableEntities.length > 0
        ? html`
              <ul class="issue-list">
                ${validation.errors.map(
          (err) => html`<li data-issue-code=${err.code}>
                    ${formatValidationIssue(err, locale)}${err.path ? html`<span class="issue-path">(${err.path})</span>` : nothing}
                  </li>`,
        )}
                ${validation.warnings.map(
          (warn) => html`<li data-issue-code=${warn.code}>
                    ${formatValidationIssue(warn, locale)}${warn.path ? html`<span class="issue-path">(${warn.path})</span>` : nothing}
                  </li>`,
        )}
                ${unavailableEntities.map(
          (eid) =>
            html`<li>${t('editor.unavailable_warning_prefix', locale)} <code>${eid}</code></li>`,
        )}
              </ul>
              ${validation.errors.some((err) => err.code === 'ADAPTER_FORBIDS_FRONTEND_CONFIRMATION')
            ? html`
                    <button
                      type="button"
                      class="action-btn"
                      data-action="clear-adapter-manual-confirm"
                      @click=${() => this.updatePath(['grid', 'confirmation_mode'], undefined)}
                    >
                      ${t('editor.clear_manual_confirm_for_adapter', locale)}
                    </button>
                  `
            : nothing}
            `
        : nothing}
      </div>
    `;
  }

  private renderSelectField(
    id: string,
    label: string,
    path: readonly string[],
    value: string,
    options: readonly SelectOption[],
    onChange?: (val: string) => void,
  ): TemplateResult {
    const inputId = `field-${id}`;
    return html`
      <div class="field">
        <label for=${inputId}>${label}</label>
        <select
          id=${inputId}
          data-config-path=${path.join('.')}
          .value=${value}
          @change=${(e: Event) => {
        const nextVal = (e.target as HTMLSelectElement).value;
        if (onChange) {
          onChange(nextVal);
        } else {
          this.updatePath(path, nextVal);
        }
      }}
        >
          ${options.map(
        (opt) => html`<option value=${opt.value} ?selected=${opt.value === value}>${opt.label}</option>`,
      )}
        </select>
      </div>
    `;
  }

  private renderNumberField(
    id: string,
    label: string,
    path: readonly string[],
    value: number,
    opts: { min?: number; max?: number; step?: number; helpText?: string },
  ): TemplateResult {
    const inputId = `field-${id}`;
    return html`
      <div class="field">
        <label for=${inputId}>${label}</label>
        <input
          id=${inputId}
          type="number"
          data-config-path=${path.join('.')}
          min=${opts.min ?? 0}
          max=${opts.max ?? 999999}
          step=${opts.step ?? 1}
          .value=${String(value)}
          @change=${(e: Event) => {
        const parsed = Number((e.target as HTMLInputElement).value);
        if (Number.isFinite(parsed)) {
          this.updatePath(path, parsed);
        }
      }}
        />
        ${opts.helpText ? html`<div class="field-help">${opts.helpText}</div>` : nothing}
      </div>
    `;
  }

  private renderCheckboxField(
    id: string,
    label: string,
    path: readonly string[],
    checked: boolean,
    helpText?: string,
  ): TemplateResult {
    return html`
      <div class="field">
        <label class="checkbox-row" for=${`field-${id}`}>
          <input
            id=${`field-${id}`}
            type="checkbox"
            data-config-path=${path.join('.')}
            .checked=${checked}
            @change=${(e: Event) => {
        this.updatePath(path, (e.target as HTMLInputElement).checked);
      }}
          />
          <span>${label}</span>
        </label>
        ${helpText ? html`<div class="field-help">${helpText}</div>` : nothing}
      </div>
    `;
  }

  private renderEntityField(
    key: string,
    label: string,
    path: readonly string[],
    domains: readonly string[],
    currentValue: string | undefined,
    locale: SupportedLocale,
    compatibilityHint: EntityCompatibilityHint = 'generic',
  ): TemplateResult {
    const value = typeof currentValue === 'string' ? currentValue : '';
    const status = getEntityAvailabilityStatus(this.hass, value);
    const unavailableHint =
      status === 'unavailable' || status === 'unknown' || status === 'missing'
        ? html`<div class="field-warn" data-entity-warning=${key}>
            ${t('editor.picker_unavailable_badge', locale)}: <code>${value}</code> (${status})
          </div>`
        : nothing;

    if (this._pickerMode === 'ha-selector') {
      const selectorDef = {
        entity: {
          domain: domains.length === 1 ? domains[0] : [...domains],
        },
      };
      return html`
        <div class="entity-picker-wrap" data-picker-key=${key}>
          <ha-selector
            .hass=${this.hass}
            .selector=${selectorDef}
            .value=${value}
            .label=${label}
            .required=${false}
            data-config-path=${path.join('.')}
            @value-changed=${(e: CustomEvent<{ value?: unknown }>) => {
          const nextVal = typeof e.detail?.value === 'string' ? e.detail.value : '';
          this.updatePath(path, nextVal || undefined);
        }}
          ></ha-selector>
          ${unavailableHint}
        </div>
      `;
    }

    if (this._pickerMode === 'ha-entity-picker') {
      return html`
        <div class="entity-picker-wrap" data-picker-key=${key}>
          <ha-entity-picker
            .hass=${this.hass}
            .includeDomains=${[...domains]}
            .value=${value}
            .label=${label}
            .placeholder=${t('editor.select_entity_placeholder', locale)}
            .allowCustomEntity=${true}
            data-config-path=${path.join('.')}
            @value-changed=${(e: CustomEvent<{ value?: unknown }>) => {
          const nextVal = typeof e.detail?.value === 'string' ? e.detail.value : '';
          this.updatePath(path, nextVal || undefined);
        }}
          ></ha-entity-picker>
          ${unavailableHint}
        </div>
      `;
    }

    const inputId = `entity-${key}`;
    const isOpen = this._openPickerKey === key;
    const searchQuery = isOpen
      ? (this._pickerSearch[key] ?? '')
      : value;
    const options = collectDomainEntities(this.hass, domains, value, compatibilityHint);
    const queryLower = (this._pickerSearch[key] ?? '').trim().toLowerCase();
    const filtered = isOpen && queryLower
      ? options.filter(
        (opt) =>
          opt.entityId.toLowerCase().includes(queryLower) ||
          opt.friendlyName.toLowerCase().includes(queryLower),
      )
      : options;

    return html`
      <div class="entity-picker-wrap" data-picker-key=${key}>
        <label class="field-label" for=${inputId}>${label}</label>
        <div class="combobox-row">
          <input
            id=${inputId}
            class="combobox-input"
            type="text"
            role="combobox"
            aria-expanded=${isOpen ? 'true' : 'false'}
            aria-autocomplete="list"
            autocomplete="off"
            data-config-path=${path.join('.')}
            placeholder=${t('editor.search_entity_placeholder', locale)}
            .value=${searchQuery}
            @focus=${() => {
        this._pickerSearch = { ...this._pickerSearch, [key]: '' };
        this._openPickerKey = key;
      }}
            @input=${(e: Event) => {
        const txt = (e.target as HTMLInputElement).value;
        this._pickerSearch = { ...this._pickerSearch, [key]: txt };
        this._openPickerKey = key;
      }}
            @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          this._openPickerKey = null;
        } else if (e.key === 'Enter') {
          const typed = (this._pickerSearch[key] ?? '').trim();
          if (typed.includes('.')) {
            this.updatePath(path, typed);
            this._openPickerKey = null;
          } else if (filtered.length > 0) {
            this.updatePath(path, filtered[0]!.entityId);
            this._openPickerKey = null;
          }
        }
      }}
            @blur=${(e: FocusEvent) => {
        const nextTarget = e.relatedTarget as HTMLElement | null;
        if (nextTarget && nextTarget.closest(`[data-picker-key="${key}"]`)) {
          return;
        }
        const typed = (this._pickerSearch[key] ?? '').trim();
        if (this._openPickerKey === key) {
          if (typed.includes('.') && typed !== value) {
            this.updatePath(path, typed);
          }
          this._openPickerKey = null;
        }
      }}
          />
          ${value
        ? html`
                <button
                  type="button"
                  class="icon-btn"
                  title=${t('editor.clear_entity', locale)}
                  aria-label="${t('editor.clear_entity', locale)} ${label}"
                  data-clear-key=${key}
                  @click=${() => {
            this._pickerSearch = { ...this._pickerSearch, [key]: '' };
            this._openPickerKey = null;
            this.updatePath(path, undefined);
          }}
                >
                  ✕
                </button>
              `
        : nothing}
        </div>
        ${isOpen
        ? html`
              <div class="entity-dropdown" role="listbox" aria-label=${label}>
                ${filtered.length === 0
            ? html`<div class="entity-option">${t('editor.picker_no_matches', locale)}</div>`
            : filtered.slice(0, 60).map(
              (opt) => html`
                        <button
                          type="button"
                          class="entity-option"
                          role="option"
                          aria-selected=${opt.entityId === value ? 'true' : 'false'}
                          data-option-entity=${opt.entityId}
                          @mousedown=${(ev: MouseEvent) => ev.preventDefault()}
                          @click=${() => {
                  this.updatePath(path, opt.entityId);
                  this._openPickerKey = null;
                  this._pickerSearch = { ...this._pickerSearch, [key]: '' };
                }}
                        >
                          <span class="entity-option-title">
                            <span class="entity-option-name">${opt.friendlyName}</span>
                            <span class="entity-option-meta">
                              ${compatibilityHint !== 'generic' && opt.compatible && !opt.missingFromHass
                  ? html`<span class="match-chip">${t('editor.compatible_match_badge', locale)}</span>`
                  : nothing}
                              <span>
                                ${opt.unavailable
                  ? t('editor.picker_unavailable_badge', locale)
                  : `${opt.state}${opt.unit ? ` ${opt.unit}` : ''}`}
                              </span>
                            </span>
                          </span>
                          <span class="entity-option-id">${opt.entityId}</span>
                        </button>
                      `,
            )}
              </div>
            `
        : nothing}
        ${unavailableHint}
      </div>
    `;
  }

  private renderAdapterMappingHint(
    contractKey: string,
    adapterPrefix: string | undefined,
    locale: SupportedLocale,
  ): TemplateResult | typeof nothing {
    if (!adapterPrefix) {
      return nothing;
    }
    const entityId = buildAdapterEntityId(adapterPrefix, contractKey);
    const entity = this.hass?.states?.[entityId];
    const st = entity ? `${entity.state}${entity.attributes?.unit_of_measurement ? ` ${String(entity.attributes.unit_of_measurement)}` : ''}` : 'unregistered';
    return html`<div class="callout info">${t('editor.adapter_auto_mapped', locale)}: <code>${entityId}</code> (${st})</div>`;
  }

  private renderGeneralSection(
    norm: ConfigValidationResult['normalized'],
    discovered: readonly DiscoveredAdapterInstance[],
    locale: SupportedLocale,
  ): TemplateResult {
    const modeOptions: SelectOption[] = [
      { value: 'adapter', label: t('editor.mode_adapter', locale) },
      { value: 'manual', label: t('editor.mode_manual', locale) },
    ];
    const langOptions: SelectOption[] = [
      { value: 'auto', label: t('editor.language_auto', locale) },
      { value: 'en', label: t('editor.language_en', locale) },
      { value: 'es', label: t('editor.language_es', locale) },
    ];
    const topologyOptions: SelectOption[] = [
      { value: 'single_phase', label: t('editor.topology_single_phase', locale) },
      { value: 'split_phase', label: t('editor.topology_split_phase', locale) },
      { value: 'three_phase', label: t('editor.topology_three_phase', locale) },
    ];
    const acRefOptions: SelectOption[] = [
      { value: 'l_n', label: t('editor.ac_ref_l_n', locale) },
      { value: 'l_l', label: t('editor.ac_ref_l_l', locale) },
    ];
    const tempUnitOptions: SelectOption[] = [
      { value: 'auto', label: t('editor.temp_unit_auto', locale) },
      { value: 'C', label: t('editor.temp_unit_c', locale) },
      { value: 'F', label: t('editor.temp_unit_f', locale) },
    ];

    return html`
      <div class="section-stack">
        ${this.renderSelectField(
      'mode',
      t('editor.mode', locale),
      ['mode'],
      norm.mode,
      modeOptions,
      (val) => this.handleModeChange(val as ConfigMode),
    )}
        <div class="callout info">${t('editor.mode_note', locale)}</div>

        ${norm.mode === 'adapter'
        ? html`
              <div class="sub-group">
                <div class="sub-group-title">${t('editor.adapter_discovered', locale)}</div>
                ${discovered.length === 0
            ? html`<div class="callout warn">${t('editor.adapter_none_found', locale)}</div>`
            : html`
                      <div class="adapter-card-list">
                        ${discovered.map(
              (inst) => html`
                            <button
                              type="button"
                              class="adapter-card-btn ${norm.adapter_instance === inst.instancePrefix ? 'selected' : ''}"
                              data-adapter-select=${inst.instancePrefix}
                              @click=${() => this.updatePath(['adapter_instance'], inst.instancePrefix)}
                            >
                              <span><code>${inst.instancePrefix}</code></span>
                              <span class="badge ${inst.isCompleteCore ? 'ok' : 'warn'}">
                                ${inst.requiredPresent}/${inst.requiredTotal} ${t('editor.adapter_entities_matched', locale)}
                              </span>
                            </button>
                          `,
            )}
                      </div>
                    `}
                <div class="field">
                  <label for="field-adapter_instance">${t('editor.adapter_prefix_custom', locale)}</label>
                  <input
                    id="field-adapter_instance"
                    type="text"
                    data-config-path="adapter_instance"
                    .value=${this._config.adapter_instance ?? ''}
                    @change=${(e: Event) => {
            const val = (e.target as HTMLInputElement).value.trim();
            this.updatePath(['adapter_instance'], val || undefined);
          }}
                  />
                </div>
              </div>
            `
        : nothing}

        <div class="grid-2">
          <div class="field">
            <label for="field-title">${t('editor.title', locale)}</label>
            <input
              id="field-title"
              type="text"
              data-config-path="title"
              .value=${this._config.title ?? ''}
              @change=${(e: Event) => {
        const val = (e.target as HTMLInputElement).value.trim();
        this.updatePath(['title'], val || undefined);
      }}
            />
          </div>
          ${this.renderSelectField(
        'language',
        t('editor.language', locale),
        ['language'],
        norm.language,
        langOptions,
      )}
          ${this.renderSelectField(
        'topology',
        t('editor.topology', locale),
        ['grid', 'topology'],
        this.resolveEffectiveTopology(norm),
        topologyOptions,
      )}
          ${this.renderSelectField(
        'ac_voltage_reference',
        t('editor.ac_voltage_reference', locale),
        ['grid', 'ac_voltage_reference'],
        this.resolveEffectiveAcVoltageReference(norm),
        acRefOptions,
      )}
          ${this.renderSelectField(
        'temperature_unit',
        t('editor.temperature_unit', locale),
        ['appearance', 'temperature_unit'],
        norm.appearance.temperature_unit,
        tempUnitOptions,
      )}
        </div>
      </div>
    `;
  }

  private renderSolarSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const powerUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'W', label: 'W' },
      { value: 'kW', label: 'kW' },
      { value: 'MW', label: 'MW' },
    ];
    const voltageUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'V', label: 'V' },
      { value: 'mV', label: 'mV' },
      { value: 'kV', label: 'kV' },
    ];
    const strategies: SelectOption[] = [
      { value: 'primary_mppt', label: t('editor.strategy_primary_mppt', locale) },
      { value: 'max_active_mppt', label: t('editor.strategy_max_active_mppt', locale) },
    ];

    if (norm.mode === 'adapter') {
      return html`
        <div class="callout info">${t('editor.solar_voltage_guidance', locale)}</div>
        ${this.renderAdapterMappingHint('pv_power', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('pv_voltage', norm.adapter_instance, locale)}
        <div class="sub-group">
          <div class="sub-group-title">${t('editor.adapter_overrides_title', locale)}</div>
          <div class="grid-2">
            ${this.renderEntityField('ovr_pv_power', t('editor.solar_power_entity', locale), ['overrides', 'pv_power'], ['sensor'], this._config.overrides?.pv_power, locale, 'power')}
            ${this.renderEntityField('ovr_pv_voltage', t('editor.solar_voltage_entity', locale), ['overrides', 'pv_voltage'], ['sensor'], this._config.overrides?.pv_voltage, locale, 'voltage')}
          </div>
          ${this.renderSelectField(
        'solar_voltage_strategy_adapter',
        t('editor.solar_voltage_strategy', locale),
        ['solar', 'voltage_strategy'],
        norm.solar.voltage_strategy ?? 'primary_mppt',
        strategies,
      )}
        </div>
      `;
    }

    return html`
      <div class="callout info">${t('editor.solar_voltage_guidance', locale)}</div>
      <div class="grid-2">
        ${this.renderEntityField('solar_power', t('editor.solar_power_entity', locale), ['solar', 'power_entity'], ['sensor'], this._config.solar?.power_entity, locale, 'power')}
        ${this.renderSelectField('solar_power_unit', t('editor.power_unit', locale), ['solar', 'power_unit'], norm.solar.power_unit ?? 'auto', powerUnits)}
        ${this.renderEntityField('solar_voltage', t('editor.solar_voltage_entity', locale), ['solar', 'voltage_entity'], ['sensor'], this._config.solar?.voltage_entity, locale, 'voltage')}
        ${this.renderSelectField('solar_voltage_unit', t('editor.voltage_unit', locale), ['solar', 'voltage_unit'], norm.solar.voltage_unit ?? 'auto', voltageUnits)}
        ${this.renderSelectField('solar_voltage_strategy', t('editor.solar_voltage_strategy', locale), ['solar', 'voltage_strategy'], norm.solar.voltage_strategy ?? 'primary_mppt', strategies)}
      </div>

      <div class="sub-group">
        <div class="sub-group-title">${t('editor.mppt1_group', locale)}</div>
        <div class="grid-2">
          ${this.renderEntityField('mppt1_power', t('editor.mppt1_power', locale), ['solar', 'mppt1_power_entity'], ['sensor'], this._config.solar?.mppt1_power_entity, locale, 'power')}
          ${this.renderEntityField('mppt1_voltage', t('editor.mppt1_voltage', locale), ['solar', 'mppt1_voltage_entity'], ['sensor'], this._config.solar?.mppt1_voltage_entity, locale, 'voltage')}
          ${this.renderEntityField('mppt1_current', t('editor.mppt1_current', locale), ['solar', 'mppt1_current_entity'], ['sensor'], this._config.solar?.mppt1_current_entity, locale, 'current')}
        </div>
      </div>

      <div class="sub-group">
        <div class="sub-group-title">${t('editor.mppt2_group', locale)}</div>
        <div class="grid-2">
          ${this.renderEntityField('mppt2_power', t('editor.mppt2_power', locale), ['solar', 'mppt2_power_entity'], ['sensor'], this._config.solar?.mppt2_power_entity, locale, 'power')}
          ${this.renderEntityField('mppt2_voltage', t('editor.mppt2_voltage', locale), ['solar', 'mppt2_voltage_entity'], ['sensor'], this._config.solar?.mppt2_voltage_entity, locale, 'voltage')}
          ${this.renderEntityField('mppt2_current', t('editor.mppt2_current', locale), ['solar', 'mppt2_current_entity'], ['sensor'], this._config.solar?.mppt2_current_entity, locale, 'current')}
        </div>
      </div>
    `;
  }

  private renderBatteryInterpretationPill(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult | typeof nothing {
    if (norm.mode !== 'manual') {
      return nothing;
    }
    const batMode = norm.battery.power_mode;
    if (!batMode) {
      return html`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${t('editor.battery_live_interpretation', locale)}:</span>
          ${norm.battery.power_entity
          ? html`<span class="badge warn">${t('editor.battery_sign_required', locale)}</span>`
          : html`<span class="badge">${t('editor.battery_not_configured', locale)}</span>`}
        </div>
      `;
    }

    const hasRequiredEntities =
      batMode === 'split_charge_discharge'
        ? Boolean(norm.battery.charge_power_entity || norm.battery.discharge_power_entity)
        : Boolean(norm.battery.power_entity);
    if (!hasRequiredEntities) {
      return html`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${t('editor.battery_live_interpretation', locale)}:</span>
          <span class="badge">${t('editor.battery_not_configured', locale)}</span>
        </div>
      `;
    }

    const batNorm = normalizeBatteryPower(
      this.hass,
      {
        powerMode: batMode,
        powerEntity: norm.battery.power_entity,
        powerUnit: norm.battery.power_unit,
        chargePowerEntity: norm.battery.charge_power_entity,
        dischargePowerEntity: norm.battery.discharge_power_entity,
      },
      norm.appearance.idle_threshold_w,
    );

    if (batNorm.status !== 'valid') {
      return html`
        <div class="live-pill" data-testid="battery-live-pill">
          <span>${t('editor.battery_live_interpretation', locale)}:</span>
          <span class="badge warn">${t('editor.battery_unavailable_telemetry', locale)}</span>
        </div>
      `;
    }

    const rawEntity = norm.battery.power_entity ? this.hass?.states?.[norm.battery.power_entity] : undefined;
    const rawWMeas = normalizePowerW(rawEntity, norm.battery.power_unit ?? 'auto');
    const rawW = rawWMeas.status === 'valid' ? rawWMeas.value : null;
    const chgMeas = normalizePowerW(
      norm.battery.charge_power_entity ? this.hass?.states?.[norm.battery.charge_power_entity] : undefined,
      norm.battery.power_unit ?? 'auto',
    );
    const disMeas = normalizePowerW(
      norm.battery.discharge_power_entity ? this.hass?.states?.[norm.battery.discharge_power_entity] : undefined,
      norm.battery.power_unit ?? 'auto',
    );
    const rawDisplay =
      batMode === 'split_charge_discharge'
        ? `${chgMeas.value !== null ? Math.round(chgMeas.value) : 0} W / ${disMeas.value !== null ? Math.round(disMeas.value) : 0} W`
        : rawW !== null
          ? `${Math.round(rawW)} W`
          : '—';
    const dirLabel =
      batNorm.direction === 'charging'
        ? t('editor.battery_charging', locale)
        : batNorm.direction === 'discharging'
          ? t('editor.battery_discharging', locale)
          : t('editor.battery_idle', locale);

    return html`
      <div class="live-pill" data-testid="battery-live-pill">
        <span>${t('editor.battery_live_interpretation', locale)}:</span>
        <span>${rawDisplay} → ${dirLabel}</span>
      </div>
    `;
  }

  private renderBatterySection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const powerModes: SelectOption[] = [
      { value: '', label: t('editor.select_sign_convention_placeholder', locale) },
      { value: 'signed_positive_discharge', label: t('editor.battery_mode_pos_discharge', locale) },
      { value: 'signed_positive_charge', label: t('editor.battery_mode_pos_charge', locale) },
      { value: 'split_charge_discharge', label: t('editor.battery_mode_separate', locale) },
    ];
    const powerUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'W', label: 'W' },
      { value: 'kW', label: 'kW' },
      { value: 'MW', label: 'MW' },
    ];
    const voltageUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'V', label: 'V' },
      { value: 'mV', label: 'mV' },
    ];
    const currentUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'A', label: 'A' },
      { value: 'mA', label: 'mA' },
    ];

    if (norm.mode === 'adapter') {
      return html`
        ${this.renderAdapterMappingHint('battery_soc', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('battery_power', norm.adapter_instance, locale)}
        <div class="sub-group">
          <div class="sub-group-title">${t('editor.adapter_overrides_title', locale)}</div>
          <div class="grid-2">
            ${this.renderEntityField('ovr_bat_soc', t('editor.battery_soc_entity', locale), ['overrides', 'battery_soc'], ['sensor'], this._config.overrides?.battery_soc, locale, 'soc')}
            ${this.renderEntityField('ovr_bat_pow', t('editor.battery_power_entity', locale), ['overrides', 'battery_power'], ['sensor'], this._config.overrides?.battery_power, locale, 'power')}
            ${this.renderEntityField('ovr_bat_v', t('editor.battery_voltage_entity', locale), ['overrides', 'battery_voltage'], ['sensor'], this._config.overrides?.battery_voltage, locale, 'voltage')}
            ${this.renderEntityField('ovr_bat_i', t('editor.battery_current_entity', locale), ['overrides', 'battery_current'], ['sensor'], this._config.overrides?.battery_current, locale, 'current')}
            ${this.renderEntityField('ovr_bat_op', t('editor.override_battery_op_mode', locale), ['overrides', 'battery_operating_mode'], ['sensor'], this._config.overrides?.battery_operating_mode, locale, 'generic')}
          </div>
        </div>
      `;
    }

    const activeBatMode = norm.battery.power_mode ?? '';

    return html`
      ${this.renderBatteryInterpretationPill(norm, locale)}
      <div class="grid-2">
        ${this.renderEntityField('bat_soc', t('editor.battery_soc_entity', locale), ['battery', 'soc_entity'], ['sensor'], this._config.battery?.soc_entity, locale, 'soc')}
        ${this.renderSelectField(
      'bat_power_mode',
      t('editor.battery_power_mode', locale),
      ['battery', 'power_mode'],
      activeBatMode,
      powerModes,
      (val) => this.updatePath(['battery', 'power_mode'], val || undefined),
    )}
      </div>

      ${activeBatMode === 'split_charge_discharge'
        ? html`
            <div class="grid-2">
              ${this.renderEntityField('bat_chg_pow', t('editor.battery_charge_power_entity', locale), ['battery', 'charge_power_entity'], ['sensor'], this._config.battery?.charge_power_entity, locale, 'power')}
              ${this.renderEntityField('bat_dis_pow', t('editor.battery_discharge_power_entity', locale), ['battery', 'discharge_power_entity'], ['sensor'], this._config.battery?.discharge_power_entity, locale, 'power')}
              ${this.renderSelectField('bat_power_unit', t('editor.power_unit', locale), ['battery', 'power_unit'], norm.battery.power_unit ?? 'auto', powerUnits)}
            </div>
          `
        : html`
            <div class="grid-2">
              ${this.renderEntityField('bat_pow', t('editor.battery_power_entity', locale), ['battery', 'power_entity'], ['sensor'], this._config.battery?.power_entity, locale, 'power')}
              ${this.renderSelectField('bat_power_unit', t('editor.power_unit', locale), ['battery', 'power_unit'], norm.battery.power_unit ?? 'auto', powerUnits)}
            </div>
          `}

      <div class="grid-2">
        ${this.renderEntityField('bat_v', t('editor.battery_voltage_entity', locale), ['battery', 'voltage_entity'], ['sensor'], this._config.battery?.voltage_entity, locale, 'voltage')}
        ${this.renderSelectField('bat_v_unit', t('editor.voltage_unit', locale), ['battery', 'voltage_unit'], norm.battery.voltage_unit ?? 'auto', voltageUnits)}
        ${this.renderEntityField('bat_i', t('editor.battery_current_entity', locale), ['battery', 'current_entity'], ['sensor'], this._config.battery?.current_entity, locale, 'current')}
        ${this.renderSelectField('bat_i_unit', t('editor.current_unit', locale), ['battery', 'current_unit'], norm.battery.current_unit ?? 'auto', currentUnits)}
        ${this.renderEntityField('bat_op_mode', t('editor.battery_operating_mode_entity', locale), ['battery', 'operating_mode_entity'], ['sensor'], this._config.battery?.operating_mode_entity, locale, 'generic')}
        ${this.renderEntityField('bat_temp', t('editor.battery_temp_entity', locale), ['battery', 'temp_entity'], ['sensor'], this._config.battery?.temp_entity, locale, 'temperature')}
      </div>
    `;
  }

  private renderGridInterpretationPill(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult | typeof nothing {
    if (norm.mode !== 'manual') {
      return nothing;
    }
    const gridPowerMode = norm.grid.power_mode;
    if (!gridPowerMode) {
      return html`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${t('editor.grid_live_interpretation', locale)}:</span>
          ${norm.grid.power_entity
          ? html`<span class="badge warn">${t('editor.grid_sign_required', locale)}</span>`
          : html`<span class="badge">${t('editor.grid_not_configured', locale)}</span>`}
        </div>
      `;
    }

    const hasRequiredGridEntities =
      gridPowerMode === 'split_import_export'
        ? Boolean(norm.grid.import_power_entity && (norm.grid.export_supported === false || norm.grid.export_power_entity))
        : gridPowerMode === 'backend_confirmed'
          ? Boolean(norm.grid.direction_entity && norm.grid.power_entity)
          : Boolean(norm.grid.power_entity);
    if (!hasRequiredGridEntities) {
      return html`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${t('editor.grid_live_interpretation', locale)}:</span>
          <span class="badge">${t('editor.grid_not_configured', locale)}</span>
        </div>
      `;
    }

    const gridNorm = normalizeGridInputs(this.hass, {
      powerMode: gridPowerMode,
      powerEntity: norm.grid.power_entity,
      powerUnit: norm.grid.power_unit,
      importPowerEntity: norm.grid.import_power_entity,
      exportPowerEntity: norm.grid.export_power_entity,
      directionEntity: norm.grid.direction_entity,
      exportSupported: norm.grid.export_supported !== false,
    });

    if (gridNorm.status !== 'valid') {
      return html`
        <div class="live-pill" data-testid="grid-live-pill">
          <span>${t('editor.grid_live_interpretation', locale)}:</span>
          <span class="badge warn">${t('editor.grid_unavailable_telemetry', locale)}</span>
        </div>
      `;
    }

    const impW = gridNorm.importWatts ?? 0;
    const expW = gridNorm.exportWatts ?? 0;
    const netW = impW - expW;
    const rawEntity = norm.grid.power_entity ? this.hass?.states?.[norm.grid.power_entity] : undefined;
    const rawWMeas = normalizePowerW(rawEntity, norm.grid.power_unit ?? 'auto');
    const rawW = rawWMeas.status === 'valid' && rawWMeas.value !== null ? rawWMeas.value : netW;
    const confirmMode = norm.grid.confirmation_mode ?? 'frontend_hysteresis';

    let dirLabel = t('editor.grid_idle', locale);
    if (gridNorm.backendConfirmedDirection === 'import') {
      dirLabel = t('editor.grid_importing', locale);
    } else if (gridNorm.backendConfirmedDirection === 'export') {
      dirLabel = t('editor.grid_exporting', locale);
    } else if (gridNorm.backendConfirmedDirection === 'idle') {
      dirLabel = t('editor.grid_idle', locale);
    } else if (confirmMode === 'frontend_hysteresis') {
      const { enter_w, import_confirm_s, export_confirm_s } = norm.grid.hysteresis;
      const authoritative = this._currentGridSmSignature
        ? gridConfirmationRegistry.getLatestForSignature(
          this._currentGridSmSignature,
          this.statusSourceCardUid,
        )
        : undefined;

      if (authoritative) {
        if (
          authoritative.direction === 'unavailable' ||
          authoritative.direction === 'unknown' ||
          authoritative.direction === 'missing'
        ) {
          return html`
            <div class="live-pill" data-testid="grid-live-pill">
              <span>${t('editor.grid_live_interpretation', locale)}:</span>
              <span class="badge warn">${t('editor.grid_unavailable_telemetry', locale)}</span>
            </div>
          `;
        }
        if (authoritative.direction === 'export') {
          dirLabel =
            authoritative.pendingTimerActive && authoritative.pendingTarget === 'import'
              ? `${t('editor.grid_exporting', locale)} → ${t('editor.grid_importing', locale)} (${t('editor.grid_pending_suffix', locale)} ${import_confirm_s}s)`
              : t('editor.grid_exporting', locale);
        } else if (authoritative.direction === 'import') {
          dirLabel =
            authoritative.pendingTimerActive && authoritative.pendingTarget === 'export'
              ? `${t('editor.grid_importing', locale)} → ${t('editor.grid_exporting', locale)} (${t('editor.grid_pending_suffix', locale)} ${export_confirm_s}s)`
              : t('editor.grid_importing', locale);
        } else if (authoritative.pendingTimerActive && authoritative.pendingTarget === 'export') {
          dirLabel =
            export_confirm_s > 0
              ? `${t('editor.grid_exporting', locale)} (${t('editor.grid_pending_suffix', locale)} ${export_confirm_s}s)`
              : t('editor.grid_exporting', locale);
        } else if (authoritative.pendingTimerActive && authoritative.pendingTarget === 'import') {
          dirLabel =
            import_confirm_s > 0
              ? `${t('editor.grid_importing', locale)} (${t('editor.grid_pending_suffix', locale)} ${import_confirm_s}s)`
              : t('editor.grid_importing', locale);
        } else {
          dirLabel = t('editor.grid_idle', locale);
        }
      } else if (impW >= enter_w && impW >= expW) {
        dirLabel =
          import_confirm_s > 0
            ? `${t('editor.grid_importing', locale)} (${t('editor.grid_pending_suffix', locale)} ${import_confirm_s}s)`
            : t('editor.grid_importing', locale);
      } else if (expW >= enter_w && expW > impW) {
        dirLabel =
          export_confirm_s > 0
            ? `${t('editor.grid_exporting', locale)} (${t('editor.grid_pending_suffix', locale)} ${export_confirm_s}s)`
            : t('editor.grid_exporting', locale);
      }
    } else if (Math.abs(netW) >= norm.appearance.idle_threshold_w) {
      dirLabel = netW > 0 ? t('editor.grid_importing', locale) : t('editor.grid_exporting', locale);
    }

    return html`
      <div class="live-pill" data-testid="grid-live-pill">
        <span>${t('editor.grid_live_interpretation', locale)}:</span>
        <span>${rawW !== null ? `${Math.round(rawW)} W` : '—'} → ${dirLabel}</span>
      </div>
    `;
  }

  private renderGridSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const topology = this.resolveEffectiveTopology(norm);
    const powerUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'W', label: 'W' },
      { value: 'kW', label: 'kW' },
      { value: 'MW', label: 'MW' },
    ];
    const voltageUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'V', label: 'V' },
      { value: 'mV', label: 'mV' },
    ];

    if (norm.mode === 'adapter') {
      return html`
        <div class="callout info">${t('editor.adapter_grid_override_note', locale)}</div>
        ${this.renderAdapterMappingHint('grid_flow_direction', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('grid_flow_power', norm.adapter_instance, locale)}
        <div class="sub-group">
          <div class="sub-group-title">${t('editor.adapter_overrides_title', locale)}</div>
          <div class="grid-2">
            ${this.renderEntityField('ovr_grid_dir', t('editor.grid_direction_entity', locale), ['overrides', 'grid_flow_direction'], ['sensor', 'binary_sensor'], this._config.overrides?.grid_flow_direction, locale, 'generic')}
            ${this.renderEntityField('ovr_grid_pow', t('editor.grid_power_entity', locale), ['overrides', 'grid_flow_power'], ['sensor'], this._config.overrides?.grid_flow_power, locale, 'power')}
            ${this.renderEntityField('ovr_grid_imp', t('editor.grid_import_power_entity', locale), ['overrides', 'grid_import_power'], ['sensor'], this._config.overrides?.grid_import_power, locale, 'power')}
            ${this.renderEntityField('ovr_grid_exp', t('editor.grid_export_power_entity', locale), ['overrides', 'grid_export_power'], ['sensor'], this._config.overrides?.grid_export_power, locale, 'power')}
            ${this.renderEntityField('ovr_grid_sgn', t('editor.override_grid_signed', locale), ['overrides', 'grid_power_signed'], ['sensor'], this._config.overrides?.grid_power_signed, locale, 'power')}
            ${this.renderEntityField('ovr_ac_v', t('editor.grid_voltage_entity', locale), ['overrides', 'ac_voltage'], ['sensor'], this._config.overrides?.ac_voltage, locale, 'voltage')}
          </div>
          ${this.renderCheckboxField('grid_export_supported_adapter', t('editor.grid_export_supported', locale), ['grid', 'export_supported'], norm.grid.export_supported !== false)}
        </div>
      `;
    }

    const powerModes: SelectOption[] = [
      { value: '', label: t('editor.select_grid_mapping_placeholder', locale) },
      { value: 'signed_positive_import', label: t('editor.grid_mode_pos_import', locale) },
      { value: 'signed_negative_import', label: t('editor.grid_mode_neg_import', locale) },
      { value: 'split_import_export', label: t('editor.grid_mode_separate', locale) },
      { value: 'backend_confirmed', label: t('editor.grid_mode_confirmed_backend', locale) },
    ];
    const confirmModes: SelectOption[] = [
      { value: 'frontend_hysteresis', label: t('editor.grid_confirm_frontend', locale) },
      { value: 'backend_entity', label: t('editor.grid_confirm_backend', locale) },
      { value: 'none', label: t('editor.grid_confirm_immediate', locale) },
    ];

    const gridPowerMode = norm.grid.power_mode ?? '';
    const gridConfirmMode = norm.grid.confirmation_mode ?? 'frontend_hysteresis';
    const hasDoubleConfirmConflict =
      gridPowerMode === 'backend_confirmed' && gridConfirmMode !== 'backend_entity';

    return html`
      ${this.renderGridInterpretationPill(norm, locale)}
      <div class="callout info">${t('editor.grid_sensor_type_guidance', locale)}</div>

      ${hasDoubleConfirmConflict
        ? html`
            <div class="callout error" data-testid="double-confirm-warning">
              <div>${t('editor.grid_double_confirm_warning', locale)}</div>
              <button
                type="button"
                class="action-btn"
                data-action="fix-backend-confirmation"
                @click=${() => this.updatePath(['grid', 'confirmation_mode'], 'backend_entity')}
              >
                ${t('editor.grid_fix_backend_confirm', locale)}
              </button>
            </div>
          `
        : nothing}

      <div class="grid-2">
        ${this.renderSelectField(
          'grid_power_mode',
          t('editor.grid_power_mode', locale),
          ['grid', 'power_mode'],
          gridPowerMode,
          powerModes,
          (nextPowerMode) => {
            let next = setAtPath(
              this._config as Record<string, unknown>,
              ['grid', 'power_mode'],
              nextPowerMode || undefined,
            );
            if (nextPowerMode === 'backend_confirmed') {
              next = setAtPath(next, ['grid', 'confirmation_mode'], 'backend_entity');
            } else if (getAtPath(next, ['grid', 'confirmation_mode']) === 'backend_entity') {
              next = setAtPath(next, ['grid', 'confirmation_mode'], 'frontend_hysteresis');
            }
            this.emitConfig(next as UniversalInverterFlowUserConfig);
          },
        )}
        ${this.renderSelectField(
          'grid_confirmation_mode',
          t('editor.grid_confirmation_mode', locale),
          ['grid', 'confirmation_mode'],
          gridConfirmMode,
          gridPowerMode === 'backend_confirmed'
            ? confirmModes.filter((opt) => opt.value === 'backend_entity')
            : confirmModes.filter((opt) => opt.value !== 'backend_entity'),
        )}
      </div>

      ${gridPowerMode === 'split_import_export'
        ? html`
            <div class="grid-2">
              ${this.renderEntityField('grid_imp_pow', t('editor.grid_import_power_entity', locale), ['grid', 'import_power_entity'], ['sensor'], this._config.grid?.import_power_entity, locale, 'power')}
              ${this.renderEntityField('grid_exp_pow', t('editor.grid_export_power_entity', locale), ['grid', 'export_power_entity'], ['sensor'], this._config.grid?.export_power_entity, locale, 'power')}
              ${this.renderSelectField('grid_power_unit', t('editor.power_unit', locale), ['grid', 'power_unit'], norm.grid.power_unit ?? 'auto', powerUnits)}
            </div>
          `
        : gridPowerMode === 'backend_confirmed'
          ? html`
              <div class="grid-2">
                ${this.renderEntityField('grid_dir', t('editor.grid_direction_entity', locale), ['grid', 'direction_entity'], ['sensor', 'binary_sensor'], this._config.grid?.direction_entity, locale, 'generic')}
                ${this.renderEntityField('grid_pow', t('editor.grid_power_entity', locale), ['grid', 'power_entity'], ['sensor'], this._config.grid?.power_entity, locale, 'power')}
                ${this.renderSelectField('grid_power_unit', t('editor.power_unit', locale), ['grid', 'power_unit'], norm.grid.power_unit ?? 'auto', powerUnits)}
              </div>
            `
          : html`
              <div class="grid-2">
                ${this.renderEntityField('grid_pow', t('editor.grid_power_entity', locale), ['grid', 'power_entity'], ['sensor'], this._config.grid?.power_entity, locale, 'power')}
                ${this.renderSelectField('grid_power_unit', t('editor.power_unit', locale), ['grid', 'power_unit'], norm.grid.power_unit ?? 'auto', powerUnits)}
              </div>
            `}

      ${gridConfirmMode === 'frontend_hysteresis' && gridPowerMode !== 'backend_confirmed'
        ? html`
            <div class="sub-group" data-testid="grid-hysteresis-controls">
              <div class="sub-group-title">${t('editor.grid_confirm_frontend', locale)}</div>
              <div class="grid-2">
                ${this.renderNumberField('hyst_enter_w', t('editor.grid_hysteresis_enter_w', locale), ['grid', 'hysteresis', 'enter_w'], norm.grid.hysteresis.enter_w, { min: 1, max: 5000, step: 5 })}
                ${this.renderNumberField('hyst_exit_w', t('editor.grid_hysteresis_exit_w', locale), ['grid', 'hysteresis', 'exit_w'], norm.grid.hysteresis.exit_w, { min: 0, max: 5000, step: 5 })}
                ${this.renderNumberField('hyst_imp_s', t('editor.grid_hysteresis_import_s', locale), ['grid', 'hysteresis', 'import_confirm_s'], norm.grid.hysteresis.import_confirm_s, { min: 0, max: 300, step: 1 })}
                ${this.renderNumberField('hyst_exp_s', t('editor.grid_hysteresis_export_s', locale), ['grid', 'hysteresis', 'export_confirm_s'], norm.grid.hysteresis.export_confirm_s, { min: 0, max: 300, step: 1 })}
              </div>
            </div>
          `
        : nothing}

      <div class="grid-2">
        ${this.renderEntityField('grid_v', t('editor.grid_voltage_entity', locale), ['grid', 'voltage_entity'], ['sensor'], this._config.grid?.voltage_entity, locale, 'voltage')}
        ${this.renderSelectField('grid_v_unit', t('editor.voltage_unit', locale), ['grid', 'voltage_unit'], norm.grid.voltage_unit ?? 'auto', voltageUnits)}
      </div>
      ${this.renderCheckboxField('grid_export_supported', t('editor.grid_export_supported', locale), ['grid', 'export_supported'], norm.grid.export_supported !== false)}

      ${topology !== 'single_phase'
        ? html`
            <div class="sub-group" data-testid="grid-phase-controls">
              <div class="sub-group-title">${t('editor.grid_phase_diagnostics', locale)} (${topology})</div>
              <div class="grid-2">
                ${this.renderEntityField('grid_l1_v', t('editor.l1_voltage', locale), ['grid', 'l1_voltage_entity'], ['sensor'], this._config.grid?.l1_voltage_entity, locale, 'voltage')}
                ${this.renderEntityField('grid_l1_i', t('editor.l1_current', locale), ['grid', 'l1_current_entity'], ['sensor'], this._config.grid?.l1_current_entity, locale, 'current')}
                ${this.renderEntityField('grid_l2_v', t('editor.l2_voltage', locale), ['grid', 'l2_voltage_entity'], ['sensor'], this._config.grid?.l2_voltage_entity, locale, 'voltage')}
                ${this.renderEntityField('grid_l2_i', t('editor.l2_current', locale), ['grid', 'l2_current_entity'], ['sensor'], this._config.grid?.l2_current_entity, locale, 'current')}
                ${topology === 'three_phase'
            ? html`
                      ${this.renderEntityField('grid_l3_v', t('editor.l3_voltage', locale), ['grid', 'l3_voltage_entity'], ['sensor'], this._config.grid?.l3_voltage_entity, locale, 'voltage')}
                      ${this.renderEntityField('grid_l3_i', t('editor.l3_current', locale), ['grid', 'l3_current_entity'], ['sensor'], this._config.grid?.l3_current_entity, locale, 'current')}
                    `
            : nothing}
              </div>
            </div>
          `
        : nothing}
    `;
  }

  private renderHomeSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const topology = this.resolveEffectiveTopology(norm);
    const powerUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'W', label: 'W' },
      { value: 'kW', label: 'kW' },
      { value: 'MW', label: 'MW' },
    ];
    const voltageUnits: SelectOption[] = [
      { value: 'auto', label: t('editor.unit_auto', locale) },
      { value: 'V', label: 'V' },
      { value: 'mV', label: 'mV' },
    ];

    if (norm.mode === 'adapter') {
      return html`
        <div class="callout info">${t('editor.home_guidance', locale)}</div>
        ${this.renderAdapterMappingHint('home_power', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('ac_voltage', norm.adapter_instance, locale)}
        <div class="sub-group">
          <div class="sub-group-title">${t('editor.adapter_overrides_title', locale)}</div>
          <div class="grid-2">
            ${this.renderEntityField('ovr_home_pow', t('editor.home_power_entity', locale), ['overrides', 'home_power'], ['sensor'], this._config.overrides?.home_power, locale, 'power')}
            ${this.renderEntityField('ovr_home_v', t('editor.home_voltage_entity', locale), ['overrides', 'ac_voltage'], ['sensor'], this._config.overrides?.ac_voltage, locale, 'voltage')}
          </div>
        </div>
      `;
    }

    return html`
      <div class="callout info">${t('editor.home_guidance', locale)}</div>
      <div class="grid-2">
        ${this.renderEntityField('home_pow', t('editor.home_power_entity', locale), ['home', 'power_entity'], ['sensor'], this._config.home?.power_entity, locale, 'power')}
        ${this.renderSelectField('home_pow_unit', t('editor.power_unit', locale), ['home', 'power_unit'], norm.home.power_unit ?? 'auto', powerUnits)}
        ${this.renderEntityField('home_v', t('editor.home_voltage_entity', locale), ['home', 'voltage_entity'], ['sensor'], this._config.home?.voltage_entity, locale, 'voltage')}
        ${this.renderSelectField('home_v_unit', t('editor.voltage_unit', locale), ['home', 'voltage_unit'], norm.home.voltage_unit ?? 'auto', voltageUnits)}
        ${this.renderEntityField('home_va', t('editor.home_apparent_power_entity', locale), ['home', 'apparent_power_entity'], ['sensor'], this._config.home?.apparent_power_entity, locale, 'apparent_power')}
        ${this.renderEntityField('home_load_pct', t('editor.home_load_percent_entity', locale), ['home', 'load_percent_entity'], ['sensor'], this._config.home?.load_percent_entity, locale, 'percent')}
      </div>

      ${topology !== 'single_phase'
        ? html`
            <div class="sub-group">
              <div class="sub-group-title">${t('editor.home_phase_power', locale)}</div>
              <div class="grid-2">
                ${this.renderEntityField('home_l1_p', t('editor.l1_power', locale), ['home', 'phase_l1_power_entity'], ['sensor'], this._config.home?.phase_l1_power_entity, locale, 'power')}
                ${this.renderEntityField('home_l2_p', t('editor.l2_power', locale), ['home', 'phase_l2_power_entity'], ['sensor'], this._config.home?.phase_l2_power_entity, locale, 'power')}
                ${topology === 'three_phase'
            ? this.renderEntityField('home_l3_p', t('editor.l3_power', locale), ['home', 'phase_l3_power_entity'], ['sensor'], this._config.home?.phase_l3_power_entity, locale, 'power')
            : nothing}
              </div>
            </div>
          `
        : nothing}
    `;
  }

  private renderInverterSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const supplyTypes: SelectOption[] = [
      { value: 'none', label: t('editor.supply_none', locale) },
      { value: 'binary_switch', label: t('editor.supply_binary', locale) },
      { value: 'enum_sensor', label: t('editor.supply_enum', locale) },
    ];

    if (norm.mode === 'adapter') {
      return html`
        ${this.renderAdapterMappingHint('supply_mode', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('inverter_status', norm.adapter_instance, locale)}
        ${this.renderAdapterMappingHint('alarm_summary', norm.adapter_instance, locale)}
        <div class="sub-group">
          <div class="sub-group-title">${t('editor.adapter_overrides_title', locale)}</div>
          <div class="grid-2">
            ${this.renderEntityField('ovr_supply', t('editor.inverter_supply_mode_entity', locale), ['overrides', 'supply_mode'], ['sensor', 'binary_sensor', 'switch'], this._config.overrides?.supply_mode, locale)}
            ${this.renderEntityField('ovr_inv_st', t('editor.inverter_operating_state_entity', locale), ['overrides', 'inverter_status'], ['sensor'], this._config.overrides?.inverter_status, locale)}
            ${this.renderEntityField('ovr_alarm_act', t('editor.inverter_alarm_active_entity', locale), ['overrides', 'alarm_active'], ['binary_sensor', 'sensor'], this._config.overrides?.alarm_active, locale)}
            ${this.renderEntityField('ovr_alarm_sum', t('editor.inverter_alarm_summary_entity', locale), ['overrides', 'alarm_summary'], ['sensor'], this._config.overrides?.alarm_summary, locale)}
            ${this.renderEntityField('ovr_alarm_dis', t('editor.override_alarm_disagreement', locale), ['overrides', 'alarm_source_disagreement'], ['binary_sensor', 'sensor'], this._config.overrides?.alarm_source_disagreement, locale)}
          </div>
        </div>
      `;
    }

    const supplySourceType = norm.inverter.supply_mode_type ?? 'none';

    return html`
      <div class="grid-2">
        ${this.renderSelectField('inv_supply_type', t('editor.inverter_supply_source', locale), ['inverter', 'supply_mode_type'], supplySourceType, supplyTypes)}
        ${supplySourceType !== 'none'
        ? this.renderEntityField(
          'inv_supply_ent',
          t('editor.inverter_supply_mode_entity', locale),
          ['inverter', 'supply_entity'],
          supplySourceType === 'binary_switch' ? ['binary_sensor', 'switch', 'sensor'] : ['sensor'],
          this._config.inverter?.supply_entity,
          locale,
        )
        : nothing}
        ${this.renderEntityField('inv_status', t('editor.inverter_operating_state_entity', locale), ['inverter', 'status_entity'], ['sensor'], this._config.inverter?.status_entity, locale)}
        ${this.renderEntityField('inv_alarm_active', t('editor.inverter_alarm_active_entity', locale), ['inverter', 'alarm_active_entity'], ['binary_sensor', 'sensor'], this._config.inverter?.alarm_active_entity, locale)}
        ${this.renderEntityField('inv_alarm_summary', t('editor.inverter_alarm_summary_entity', locale), ['inverter', 'alarm_summary_entity'], ['sensor'], this._config.inverter?.alarm_summary_entity, locale)}
        ${this.renderEntityField('inv_alarm_code', t('editor.inverter_alarm_code_entity', locale), ['inverter', 'alarm_code_entity'], ['sensor'], this._config.inverter?.alarm_code_entity, locale)}
        ${this.renderEntityField('inv_alarm_dis', t('editor.inverter_alarm_disagreement_entity', locale), ['inverter', 'alarm_disagreement_entity'], ['binary_sensor', 'sensor'], this._config.inverter?.alarm_disagreement_entity, locale)}
        ${this.renderEntityField('inv_fault_cnt', t('editor.inverter_fault_count_entity', locale), ['inverter', 'fault_count_entity'], ['sensor'], this._config.inverter?.fault_count_entity, locale)}
        ${this.renderEntityField('inv_fault_ptr', t('editor.inverter_fault_pointer_entity', locale), ['inverter', 'fault_pointer_entity'], ['sensor'], this._config.inverter?.fault_pointer_entity, locale)}
        ${this.renderEntityField('inv_pv_temp', t('editor.inverter_pv_temp_entity', locale), ['inverter', 'pv_temp_entity'], ['sensor'], this._config.inverter?.pv_temp_entity, locale, 'temperature')}
        ${this.renderEntityField('inv_temp', t('editor.inverter_temp_entity', locale), ['inverter', 'inverter_temp_entity'], ['sensor'], this._config.inverter?.inverter_temp_entity, locale, 'temperature')}
        ${this.renderEntityField('inv_tx_temp', t('editor.inverter_transformer_temp_entity', locale), ['inverter', 'transformer_temp_entity'], ['sensor'], this._config.inverter?.transformer_temp_entity, locale, 'temperature')}
        ${this.renderEntityField('inv_amb_temp', t('editor.inverter_ambient_temp_entity', locale), ['inverter', 'ambient_temp_entity'], ['sensor'], this._config.inverter?.ambient_temp_entity, locale, 'temperature')}
        ${this.renderEntityField('inv_bus_pos', t('editor.inverter_bus_pos_entity', locale), ['inverter', 'bus_pos_voltage_entity'], ['sensor'], this._config.inverter?.bus_pos_voltage_entity, locale, 'voltage')}
        ${this.renderEntityField('inv_bus_neg', t('editor.inverter_bus_neg_entity', locale), ['inverter', 'bus_neg_voltage_entity'], ['sensor'], this._config.inverter?.bus_neg_voltage_entity, locale, 'voltage')}
        ${this.renderEntityField('inv_rated_pow', t('editor.inverter_rated_power_entity', locale), ['inverter', 'rated_power_entity'], ['sensor'], this._config.inverter?.rated_power_entity, locale, 'power')}
        ${this.renderEntityField('inv_serial', t('editor.inverter_serial_entity', locale), ['inverter', 'serial_entity'], ['sensor'], this._config.inverter?.serial_entity, locale)}
        ${this.renderEntityField('inv_fw', t('editor.inverter_firmware_entity', locale), ['inverter', 'firmware_entity'], ['sensor'], this._config.inverter?.firmware_entity, locale)}
      </div>
    `;
  }

  private renderAppearanceSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const popupModes: SelectOption[] = [
      { value: 'builtin', label: t('editor.popup_builtin', locale) },
      { value: 'more_info', label: t('editor.popup_more_info', locale) },
      { value: 'none', label: t('editor.popup_none', locale) },
    ];
    const widthPct = Math.round(norm.appearance.chevron_width_scale * 100);

    return html`
      <div class="section-stack">
        ${this.renderSelectField('app_popup_mode', t('editor.popup_mode', locale), ['appearance', 'popup_mode'], norm.appearance.popup_mode, popupModes)}

        <div class="field">
          <label for="field-chevron_width_scale">${t('editor.chevron_width_scale', locale)} (${widthPct}%)</label>
          <div class="range-row">
            <input
              id="field-chevron_width_scale"
              type="range"
              data-config-path="appearance.chevron_width_scale"
              min=${CHEVRON_WIDTH_SCALE_MIN}
              max=${CHEVRON_WIDTH_SCALE_MAX}
              step="0.05"
              .value=${String(norm.appearance.chevron_width_scale)}
              @input=${(e: Event) => {
        const val = Number((e.target as HTMLInputElement).value);
        if (Number.isFinite(val)) {
          this.updatePath(['appearance', 'chevron_width_scale'], Number(val.toFixed(2)));
        }
      }}
            >
            <span class="range-val">${norm.appearance.chevron_width_scale.toFixed(2)}</span>
          </div>
        </div>

        ${this.renderCheckboxField('app_centerline', t('editor.show_flow_centerline', locale), ['appearance', 'show_flow_centerline'], norm.appearance.show_flow_centerline)}

        <div class="callout info" data-testid="appearance-safety-note">${t('editor.appearance_safety_note', locale)}</div>

        <div class="grid-2">
          ${this.renderNumberField('app_max_w', t('editor.max_power_w', locale), ['appearance', 'max_power_w'], norm.appearance.max_power_w, { min: 100, max: 200000, step: 100, helpText: t('editor.help_max_power_w', locale) })}
          ${this.renderNumberField('app_throughput_w', t('editor.throughput_max_w', locale), ['appearance', 'throughput_max_w'], norm.appearance.throughput_max_w, { min: 100, max: 400000, step: 100, helpText: t('editor.help_throughput_max_w', locale) })}
          ${this.renderNumberField('app_idle_w', t('editor.idle_threshold_w', locale), ['appearance', 'idle_threshold_w'], norm.appearance.idle_threshold_w, { min: 0, max: 500, step: 5, helpText: t('editor.help_idle_threshold_w', locale) })}
        </div>
      </div>
    `;
  }

  private renderAdvancedSection(
    norm: ConfigValidationResult['normalized'],
    locale: SupportedLocale,
  ): TemplateResult {
    const unknownKeys = Object.keys(this._config).filter((k) => !KNOWN_TOP_LEVEL_KEYS.has(k));

    return html`
      <div class="section-stack">
        <div class="grid-2">
          ${this.renderNumberField('adv_tau_ms', t('editor.flow_smooth_tau_ms', locale), ['advanced', 'flow_smooth_tau_ms'], norm.advanced.flow_smooth_tau_ms, { min: 0, max: 5000, step: 50, helpText: t('editor.help_flow_smooth_tau_ms', locale) })}
          ${this.renderNumberField('adv_speed_curve', t('editor.flow_speed_curve', locale), ['advanced', 'flow_speed_curve'], norm.advanced.flow_speed_curve, { min: 0.2, max: 2.0, step: 0.02, helpText: t('editor.help_flow_speed_curve', locale) })}
        </div>
        ${this.renderCheckboxField('adv_diagnostics', t('editor.show_advanced_diagnostics', locale), ['advanced', 'show_advanced_diagnostics'], norm.advanced.show_advanced_diagnostics, t('editor.help_show_advanced_diagnostics', locale))}
        ${this.renderCheckboxField('adv_debug_hit', t('editor.debug_hit', locale), ['advanced', 'debug_hit'], norm.advanced.debug_hit, t('editor.help_debug_hit', locale))}
        ${unknownKeys.length > 0
        ? html`
              <div class="callout info" data-testid="unknown-keys-info">
                ${t('editor.unknown_keys_preserved', locale)}: <code>${unknownKeys.join(', ')}</code>
              </div>
            `
        : nothing}
      </div>
    `;
  }

  private renderSectionContent(
    id: EditorSectionId,
    norm: ConfigValidationResult['normalized'],
    discovered: readonly DiscoveredAdapterInstance[],
    locale: SupportedLocale,
  ): TemplateResult {
    switch (id) {
      case 'general':
        return this.renderGeneralSection(norm, discovered, locale);
      case 'solar':
        return this.renderSolarSection(norm, locale);
      case 'battery':
        return this.renderBatterySection(norm, locale);
      case 'grid':
        return this.renderGridSection(norm, locale);
      case 'home':
        return this.renderHomeSection(norm, locale);
      case 'inverter':
        return this.renderInverterSection(norm, locale);
      case 'appearance':
        return this.renderAppearanceSection(norm, locale);
      case 'advanced':
        return this.renderAdvancedSection(norm, locale);
    }
  }

  public render(): TemplateResult {
    const locale = this.getLocale();
    const validation = validateAndNormalizeConfig(this._config);
    const unavailableEntities = this.findUnavailableEntities(validation);
    const discovered = discoverAdapterInstances(this.hass);
    const norm = validation.normalized;
    if (
      validation.valid &&
      norm.mode === 'manual' &&
      norm.grid.confirmation_mode === 'frontend_hysteresis' &&
      norm.grid.power_mode &&
      norm.grid.power_mode !== 'backend_confirmed'
    ) {
      this._currentGridSmSignature = computeGridSmSignature(norm, mapManualEntities(norm));
    } else {
      this._currentGridSmSignature = undefined;
    }

    return html`
      <div class="editor-root" data-locale=${locale}>
        ${this.renderValidationBanner(validation, unavailableEntities, locale)}

        ${SECTION_IDS.map((sectionId) => {
      const isExpanded = Boolean(this._expanded[sectionId]);
      const bodyId = `section-body-${sectionId}`;
      return html`
            <section class="section-card" data-section=${sectionId}>
              <button
                type="button"
                class="section-toggle"
                aria-expanded=${isExpanded ? 'true' : 'false'}
                aria-controls=${bodyId}
                data-section-toggle=${sectionId}
                @click=${() => this.toggleSection(sectionId)}
              >
                <span>${t(`editor.${sectionId}`, locale)}</span>
                <span class="section-chevron ${isExpanded ? 'expanded' : ''}" aria-hidden="true">▸</span>
              </button>
              ${isExpanded
          ? html`
                    <div id=${bodyId} class="section-body">
                      ${this.renderSectionContent(sectionId, norm, discovered, locale)}
                    </div>
                  `
          : nothing}
            </section>
          `;
    })}
      </div>
    `;
  }
}
