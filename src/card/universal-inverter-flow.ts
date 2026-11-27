/**
 * Standalone custom:universal-inverter-flow LitElement host integrating
 * UF-04-R2 ViewModel/State Machine with UF-04-R3 Persistent SVG Renderer &
 * Geometric FlowAnimationController.
 */

import { LitElement, css, html, nothing } from 'lit';
import { CARD_TYPE } from '../config/defaults';
import type {
  ConfigValidationResult,
  UniversalInverterFlowUserConfig,
} from '../config/schema';
import { validateAndNormalizeConfig } from '../config/validator';
import { formatValidationIssue, resolveLocale, t } from '../i18n/i18n';
import { discoverAdapterInstances } from '../mapping/adapter-discovery';
import { mapAdapterEntities } from '../mapping/adapter-mapper';
import { mapManualEntities } from '../mapping/manual-mapper';
import type { ResolvedEntityMap } from '../mapping/types';
import { normalizeGridInputs, normalizeSupplyMode } from '../normalize/sign-normalizer';
import { type CardViewModel, buildCardViewModel } from '../normalize/view-model';
import { computeGridSmSignature, gridConfirmationRegistry } from '../state/grid-status-bus';
import { type GridSmSnapshot, ManualGridStateMachine } from '../state/manual-grid-sm';
import { type AnimatorDebugMetrics, FlowAnimationController } from '../svg/flow-animator';
import {
  type HitTargetId,
  type PersistentSvgRefs,
  applyViewModelToSvg,
  createPersistentSvg,
} from '../svg/svg-renderer';
import { FlowPopupDialog } from '../popups/flow-popup-dialog';
import { buildPopupModel } from '../popups/popup-definitions';
import type { HomeAssistant, LovelaceGridOptions } from '../types/hass';

let nextCardUid = 1;

export interface CardPerformanceMetrics {
  readonly dirtySkipCount: number;
  readonly dirtySkipAvgMs: number;
  readonly activeUpdateCount: number;
  readonly activeUpdateAvgMs: number;
  readonly activeUpdateLastMs: number;
  readonly svgMountCount: number;
}

export class UniversalInverterFlowCard extends LitElement {
  public static properties = {
    hass: { attribute: false },
    _validation: { state: true },
    _gridSmTick: { state: true },
  };

  public static styles = css`
    :host {
      display: block;
      width: 100%;
      height: 100%;
      box-sizing: border-box;
    }
    ha-card.uif-card {
      box-sizing: border-box;
      position: relative;
      padding: 0;
      margin: 0;
      width: 100%;
      height: 100%;
      aspect-ratio: 1 / 1;
      border-radius: 28px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: none;
      background-color: rgba(7, 10, 12, 0.96);
      background-image: radial-gradient(
        circle at 50% 40%,
        rgba(160, 220, 230, 0.35) 0%,
        rgba(10, 16, 18, 0.92) 55%,
        rgba(7, 10, 12, 0.96) 100%
      );
      background-repeat: no-repeat;
      background-size: cover;
      --ha-card-background: rgba(0, 0, 0, 0);
      --card-background-color: rgba(0, 0, 0, 0);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .uif-svg-stage {
      width: 100%;
      height: 100%;
      min-width: 0;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    svg.uif-svg {
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      display: block;
      shape-rendering: geometricPrecision;
      text-rendering: geometricPrecision;
    }
    .uif-label-v {
      fill: rgba(255, 255, 255, 0.66);
      font-size: 4.8px;
      font-weight: 900;
    }
    .uif-label-p {
      font-size: 4.4px;
      font-weight: 900;
    }
    .uif-soc-text {
      font-size: 5.2px;
      font-weight: 900;
    }
    .uif-hub-ring {
      animation: dcPulse var(--dc-dur, 2.8s) ease-in-out infinite;
    }
    .uif-pv-icon.is-active {
      animation: pulseSoft 3.6s ease-in-out infinite;
    }
    rect.is-active {
      animation: pulseFill 3.2s ease-in-out infinite;
    }
    circle.is-alarm {
      animation: alarmBlink 0.9s infinite;
    }
    path.is-alarm {
      animation: alarmBlinkStroke 0.9s infinite;
    }
    .uif-hit-target {
      fill: transparent;
      opacity: 0.001;
      cursor: pointer;
      outline: none;
      -webkit-tap-highlight-color: transparent;
    }
    .uif-hit-target:focus-visible {
      opacity: 1;
      stroke: rgba(255, 255, 255, 0.55);
      stroke-width: 0.7;
    }
    .uif-hit-target[data-hit-target='alarm']:focus-visible {
      stroke: none;
    }
    .uif-hit-target[data-hit-target='alarm']:not(.is-debug):focus-visible {
      opacity: 0.001;
    }
    .uif-alarm-focus-ring {
      fill: none;
      stroke: none;
      opacity: 0;
      pointer-events: none;
    }
    .uif-hit-target[data-hit-target='alarm']:focus-visible + .uif-alarm-focus-ring {
      opacity: 1;
      stroke: rgba(255, 255, 255, 0.55);
      stroke-width: 0.7;
    }
    .uif-hit-target.is-debug {
      fill: rgba(255, 0, 0, 0.45);
      opacity: 1;
    }
    .uif-hit-target.is-disabled {
      cursor: default;
    }
    /* Built-in native top-layer <dialog> matching HA-10-R2 dark popup styling */
    dialog.uif-popup-dialog {
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 26px;
      padding: 0;
      margin: auto;
      width: min(440px, calc(100vw - 24px));
      max-width: min(440px, calc(100vw - 24px));
      max-height: min(76vh, 620px);
      background: rgba(15, 20, 24, 0.96);
      color: rgba(255, 255, 255, 0.92);
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.65);
      overflow: hidden;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    dialog.uif-popup-dialog::backdrop {
      background: rgba(4, 7, 10, 0.72);
      backdrop-filter: blur(4px);
    }
    .uif-popup-surface {
      display: flex;
      flex-direction: column;
      max-height: min(76vh, 620px);
    }
    .uif-popup-header {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      padding: 14px 44px 12px 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(15, 20, 24, 0.98);
    }
    .uif-popup-title {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 800;
      color: #ffffff;
      text-align: center;
    }
    .uif-popup-close {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: 32px;
      height: 32px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.06);
      color: rgba(255, 255, 255, 0.9);
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .uif-popup-close:hover,
    .uif-popup-close:focus-visible {
      background: rgba(255, 255, 255, 0.16);
      outline: 2px solid #2aa7c7;
      outline-offset: 1px;
    }
    .uif-popup-body {
      padding: 12px 16px 16px 16px;
      overflow-y: auto;
      overflow-x: hidden;
      display: flex;
      flex-direction: column;
      gap: 12px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.42) rgba(255, 255, 255, 0.04);
    }
    .uif-popup-body::-webkit-scrollbar {
      width: 8px;
      height: 8px;
    }
    .uif-popup-body::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 999px;
    }
    .uif-popup-body::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.36);
      border-radius: 999px;
      border: 2px solid transparent;
      background-clip: content-box;
    }
    .uif-popup-body::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.58);
      border: 2px solid transparent;
      background-clip: content-box;
    }
    .uif-popup-section-title {
      font-size: 0.75rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: rgba(160, 220, 230, 0.85);
      margin-bottom: 6px;
      padding-left: 4px;
    }
    .uif-popup-list {
      background: rgba(255, 255, 255, 0.04);
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.06);
    }
    .uif-popup-row {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 14px;
      border: none;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      background: transparent;
      color: inherit;
      text-align: left;
      font: inherit;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }
    .uif-popup-row:last-child {
      border-bottom: none;
    }
    button.uif-popup-row.is-interactive {
      cursor: pointer;
    }
    button.uif-popup-row.is-interactive:hover,
    button.uif-popup-row.is-interactive:focus-visible {
      background: rgba(255, 255, 255, 0.08);
      outline: none;
    }
    .uif-popup-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      width: 100%;
      min-width: 0;
    }
    .uif-popup-row[data-multiline='true'] .uif-popup-main {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
    .uif-popup-row[data-multiline='true'] .uif-popup-val {
      text-align: left;
      font-size: 0.82rem;
      line-height: 1.4;
      width: 100%;
    }
    .uif-popup-label {
      font-size: 0.84rem;
      color: rgba(255, 255, 255, 0.78);
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-popup-val {
      font-size: 0.88rem;
      font-weight: 700;
      color: rgba(255, 255, 255, 0.94);
      text-align: right;
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-popup-val[data-tone='ok'] {
      color: #34d3c6;
    }
    .uif-popup-val[data-tone='warn'] {
      color: #f5a623;
    }
    .uif-popup-val[data-tone='fault'] {
      color: #ff453a;
    }
    .uif-popup-val[data-tone='muted'] {
      color: rgba(255, 255, 255, 0.62);
      font-weight: 600;
    }
    .uif-popup-note {
      font-size: 0.74rem;
      color: rgba(255, 214, 10, 0.82);
      line-height: 1.3;
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .uif-error-overlay {
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      padding: 20px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      color: rgba(255, 255, 255, 0.92);
    }
    .uif-error-title {
      font-weight: 800;
      font-size: 1rem;
      margin-bottom: 10px;
      color: #ff6b63;
    }
    .uif-error-body {
      padding: 12px;
      border-radius: 14px;
      font-size: 0.85rem;
      background: rgba(255, 59, 48, 0.18);
      border: 1px solid rgba(255, 59, 48, 0.55);
    }
    .uif-loading {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgba(255, 255, 255, 0.65);
      font-weight: 700;
    }
    @keyframes pulseSoft {
      0%, 100% { opacity: 0.6; }
      50% { opacity: 0.95; }
    }
    @keyframes pulseFill {
      0%, 100% { opacity: 0.45; }
      50% { opacity: 0.8; }
    }
    @keyframes dcPulse {
      0%, 100% {
        stroke-width: var(--dc-sw-min, 1.1);
        stroke-opacity: var(--dc-op-min, 0.5);
      }
      50% {
        stroke-width: var(--dc-sw-max, 1.2);
        stroke-opacity: var(--dc-op-max, 0.85);
      }
    }
    @keyframes alarmBlink {
      0%, 100% {
        opacity: 0.25;
        stroke-width: 0.8;
        filter: drop-shadow(0 0 0px #ff3b30);
      }
      50% {
        opacity: 1;
        stroke-width: 1.6;
        filter: drop-shadow(0 0 6px #ff3b30);
      }
    }
    @keyframes alarmBlinkStroke {
      0%, 100% {
        opacity: 0.35;
        filter: drop-shadow(0 0 0px #ff3b30);
      }
      50% {
        opacity: 1;
        filter: drop-shadow(0 0 6px #ff3b30);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .uif-hub-ring,
      .uif-pv-icon.is-active,
      rect.is-active,
      circle.is-alarm,
      path.is-alarm {
        animation: none !important;
      }
    }
  `;

  private readonly _uid = String(nextCardUid++);
  private _hass?: HomeAssistant;
  private _rawConfig?: UniversalInverterFlowUserConfig;
  private _validation?: ConfigValidationResult;
  private _entityMap?: ResolvedEntityMap;
  private _gridSm?: ManualGridStateMachine;
  private _lastGridSmSignature?: string;
  private _lastGridSnapshot?: GridSmSnapshot;
  private _gridSmTick = 0;

  private _svgRefs?: PersistentSvgRefs;
  private _animator?: FlowAnimationController;
  private _popupDialog?: FlowPopupDialog;
  private _lastViewModel?: CardViewModel;
  private _lastHassFingerprint?: string;

  private _dirtySkipCount = 0;
  private _dirtySkipTotalMs = 0;
  private _activeUpdateCount = 0;
  private _activeUpdateTotalMs = 0;
  private _activeUpdateLastMs = 0;
  private _svgMountCount = 0;

  public get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  public set hass(value: HomeAssistant | undefined) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const oldVal = this._hass;
    this._hass = value;

    const nextFingerprint = this.computeSubscribedFingerprint(value);
    if (
      nextFingerprint !== undefined &&
      this._lastHassFingerprint !== undefined &&
      nextFingerprint === this._lastHassFingerprint
    ) {
      const dt = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
      this._dirtySkipCount += 1;
      this._dirtySkipTotalMs += dt;
      return;
    }

    this._lastHassFingerprint = nextFingerprint;
    this.syncEntityMapAndSm(false);
    this.syncSvgPresentation();
    this.requestUpdate('hass', oldVal);

    const dt = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
    this._activeUpdateCount += 1;
    this._activeUpdateTotalMs += dt;
    this._activeUpdateLastMs = dt;
  }

  public static getConfigElement(): HTMLElement {
    return document.createElement('universal-inverter-flow-editor');
  }

  public static getStubConfig(
    hass?: HomeAssistant,
  ): UniversalInverterFlowUserConfig {
    const adapters = discoverAdapterInstances(hass);
    if (adapters.length > 0) {
      return {
        type: CARD_TYPE,
        mode: 'adapter',
        adapter_instance: adapters[0].instancePrefix,
        appearance: {
          show_flow_centerline: false,
          popup_mode: 'builtin',
        },
      };
    }

    return {
      type: CARD_TYPE,
      mode: 'manual',
      grid: {
        confirmation_mode: 'frontend_hysteresis',
      },
      appearance: {
        show_flow_centerline: false,
        popup_mode: 'builtin',
      },
    };
  }

  public setConfig(config: UniversalInverterFlowUserConfig): void {
    if (!config || typeof config !== 'object' || Array.isArray(config)) {
      throw new Error('Configuration must be an object.');
    }

    this._rawConfig = structuredClone(config);
    this._validation = validateAndNormalizeConfig(this._rawConfig);
    this._lastHassFingerprint = undefined;
    this.syncEntityMapAndSm(true);
    if (this._validation.normalized.appearance.popup_mode !== 'builtin') {
      this._popupDialog?.close();
    }
    this.syncSvgPresentation();
    this.requestUpdate();
  }

  public getCardSize(): number {
    return 7;
  }

  public getGridOptions(): LovelaceGridOptions {
    return {
      columns: 12,
      min_columns: 4,
      max_columns: 12,
      rows: 'auto',
      min_rows: 4,
    };
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this.syncEntityMapAndSm(true);
    if (this._svgRefs && !this._animator && this._validation?.valid) {
      this._animator = new FlowAnimationController(this._svgRefs, this._validation.normalized);
      this._animator.attach(this);
    }
    this.ensurePersistentSvgMounted();
    this.syncSvgPresentation();
    this.requestUpdate();
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._gridSm) {
      this._gridSm.dispose();
      this._gridSm = undefined;
    }
    this._lastGridSmSignature = undefined;
    gridConfirmationRegistry.unpublish(this._uid);
    if (this._animator) {
      this._animator.dispose();
      this._animator = undefined;
    }
    if (this._popupDialog) {
      this._popupDialog.dispose();
      this._popupDialog = undefined;
    }
    this._lastGridSnapshot = undefined;
  }

  public getCardUid(): string {
    return this._uid;
  }

  public getValidationResult(): ConfigValidationResult | undefined {
    return this._validation;
  }

  public getResolvedEntityMap(): ResolvedEntityMap | undefined {
    return this._entityMap;
  }

  public getViewModel(): CardViewModel | undefined {
    if (!this._validation?.valid || !this._entityMap) {
      return undefined;
    }
    const locale = resolveLocale(
      this._validation.normalized.language,
      this._hass?.locale,
    );
    return buildCardViewModel(
      this._validation.normalized,
      this._entityMap,
      this._hass,
      locale,
      this._lastGridSnapshot,
    );
  }

  public getAnimatorMetrics(): AnimatorDebugMetrics | undefined {
    return this._animator?.getDebugMetrics();
  }

  public getOpenPopupTarget(): HitTargetId | undefined {
    return this._popupDialog?.getOpenTarget();
  }

  public closePopup(): void {
    this._popupDialog?.close();
  }

  public setAnimationPhaseForTest(phase: number): void {
    this._animator?.setPhaseForTest(phase);
  }

  public getPerformanceMetrics(): CardPerformanceMetrics {
    return {
      dirtySkipCount: this._dirtySkipCount,
      dirtySkipAvgMs:
        this._dirtySkipCount > 0 ? this._dirtySkipTotalMs / this._dirtySkipCount : 0,
      activeUpdateCount: this._activeUpdateCount,
      activeUpdateAvgMs:
        this._activeUpdateCount > 0 ? this._activeUpdateTotalMs / this._activeUpdateCount : 0,
      activeUpdateLastMs: this._activeUpdateLastMs,
      svgMountCount: this._svgMountCount,
    };
  }

  /**
   * Read-only diagnostic drill-down helper permitted alongside config-changed.
   */
  public dispatchMoreInfo(entityId: string): void {
    this.dispatchEvent(
      new CustomEvent('hass-more-info', {
        detail: { entityId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handleHitTarget(target: HitTargetId): void {
    const popupMode = this._validation?.normalized.appearance.popup_mode ?? 'builtin';
    const primaryEntityId = this.resolvePrimaryEntityForHit(target);

    if (popupMode === 'none') {
      return;
    }

    this.dispatchEvent(
      new CustomEvent('uif-hit-target', {
        detail: { target, primaryEntityId, popupMode },
        bubbles: true,
        composed: true,
      }),
    );

    if (popupMode === 'more_info') {
      if (primaryEntityId) {
        this.dispatchMoreInfo(primaryEntityId);
      }
      return;
    }

    // popupMode === 'builtin'
    const vm = this._lastViewModel ?? this.getViewModel();
    if (!vm || !this._entityMap || !this._popupDialog) {
      return;
    }
    const triggerEl = this._svgRefs?.hitCircles[target] ?? null;
    this._popupDialog.open(buildPopupModel(target, vm, this._entityMap), triggerEl);
  }

  private resolvePrimaryEntityForHit(target: HitTargetId): string | undefined {
    const map = this._entityMap;
    if (!map) return undefined;
    switch (target) {
      case 'solar':
        return map.solar.powerEntity;
      case 'grid':
        return map.grid.signedPowerEntity ?? map.grid.powerEntity ?? map.grid.importPowerEntity;
      case 'battery':
        return map.battery.powerEntity ?? map.battery.socEntity;
      case 'home':
        return map.home.powerEntity;
      case 'inverter':
        return map.inverter.statusEntity ?? map.inverter.supplyEntity;
      case 'alarm':
        return map.inverter.alarmActiveEntity ?? map.inverter.alarmSummaryEntity;
    }
  }

  private computeSubscribedFingerprint(hass: HomeAssistant | undefined): string | undefined {
    if (!hass?.states || !this._entityMap) {
      return undefined;
    }
    const lang = hass.locale?.language ?? '';
    const tempUnit = hass.config?.unit_system?.temperature ?? '';
    const parts: string[] = [
      this._validation?.normalized.mode ?? '',
      lang,
      tempUnit,
    ];
    for (const eid of this._entityMap.subscribedEntities) {
      const ent = hass.states[eid];
      const uom = ent?.attributes?.unit_of_measurement ?? '';
      const topo = ent?.attributes?.phase_topology ?? '';
      const expSup = ent?.attributes?.export_supported ?? '';
      parts.push(`${eid}=${ent?.state ?? '∅'}|${String(uom)}|${String(topo)}|${String(expSup)}`);
    }
    return parts.join(';');
  }

  private syncEntityMapAndSm(forceReconfigure: boolean): void {
    if (!this._validation || !this._validation.valid) {
      if (this._gridSm) {
        this._gridSm.dispose();
        this._gridSm = undefined;
        this._lastGridSnapshot = undefined;
      }
      this._lastGridSmSignature = undefined;
      gridConfirmationRegistry.unpublish(this._uid);
      this._entityMap = undefined;
      return;
    }

    const cfg = this._validation.normalized;
    this._entityMap =
      cfg.mode === 'adapter'
        ? mapAdapterEntities(cfg, this._hass)
        : mapManualEntities(cfg);

    if (this._entityMap.gridConfirmationOwner === 'frontend_hysteresis') {
      void forceReconfigure;
      const nextSig = computeGridSmSignature(cfg, this._entityMap);
      const shouldReconfigure =
        this._lastGridSmSignature === undefined || this._lastGridSmSignature !== nextSig;

      const handleTransition = (snapshot: GridSmSnapshot) => {
        this._lastGridSnapshot = snapshot;
        this._gridSmTick += 1;
        if (this._lastGridSmSignature) {
          gridConfirmationRegistry.publish(this._uid, this._lastGridSmSignature, snapshot);
        }
        this.syncSvgPresentation();
      };

      if (!this._gridSm) {
        this._gridSm = new ManualGridStateMachine({
          hysteresis: this._entityMap.hystParams,
          idleThresholdW: cfg.appearance.idle_threshold_w,
          onTransition: handleTransition,
        });
        this._lastGridSmSignature = nextSig;
      } else if (shouldReconfigure) {
        this._gridSm.reconfigure({
          hysteresis: this._entityMap.hystParams,
          idleThresholdW: cfg.appearance.idle_threshold_w,
          onTransition: handleTransition,
        });
        this._lastGridSmSignature = nextSig;
      }

      const gridInputs = normalizeGridInputs(this._hass, {
        powerMode: this._entityMap.grid.powerMode,
        powerEntity: this._entityMap.grid.powerEntity,
        powerUnit: this._entityMap.grid.powerUnit,
        importPowerEntity: this._entityMap.grid.importPowerEntity,
        exportPowerEntity: this._entityMap.grid.exportPowerEntity,
        directionEntity: this._entityMap.grid.directionEntity,
        exportSupported: this._entityMap.exportSupported,
      });
      const supplyMode = normalizeSupplyMode(this._hass, {
        supplyModeType: this._entityMap.inverter.supplyModeType,
        supplyEntity: this._entityMap.inverter.supplyEntity,
        inverterValues: this._entityMap.inverter.inverterValues,
        bypassValues: this._entityMap.inverter.bypassValues,
      });
      this._lastGridSnapshot = this._gridSm.update(gridInputs, supplyMode);
      if (this._lastGridSmSignature) {
        gridConfirmationRegistry.publish(
          this._uid,
          this._lastGridSmSignature,
          this._lastGridSnapshot,
        );
      }
    } else if (this._gridSm) {
      this._gridSm.dispose();
      this._gridSm = undefined;
      this._lastGridSnapshot = undefined;
      this._lastGridSmSignature = undefined;
      gridConfirmationRegistry.unpublish(this._uid);
    } else {
      this._lastGridSmSignature = undefined;
      gridConfirmationRegistry.unpublish(this._uid);
    }
  }

  private ensurePersistentSvgMounted(): void {
    const stage = this.renderRoot?.querySelector('.uif-svg-stage');
    if (!stage || !this._validation?.valid) {
      return;
    }

    if (!this._svgRefs) {
      this._svgRefs = createPersistentSvg(this._uid, (target) => this.handleHitTarget(target));
      this._svgMountCount += 1;
    }

    if (this._svgRefs.rootSvg.parentElement !== stage) {
      stage.appendChild(this._svgRefs.rootSvg);
    }

    if (!this._animator) {
      this._animator = new FlowAnimationController(this._svgRefs, this._validation.normalized);
      if (this.isConnected) {
        this._animator.attach(this);
      }
    }

    const cardHost = this.renderRoot?.querySelector('ha-card.uif-card');
    if (cardHost) {
      if (!this._popupDialog) {
        this._popupDialog = new FlowPopupDialog({
          onMoreInfo: (entityId) => this.dispatchMoreInfo(entityId),
        });
      }
      if (this._popupDialog.element.parentElement !== cardHost) {
        cardHost.appendChild(this._popupDialog.element);
      }
    }
  }

  private syncSvgPresentation(): void {
    if (!this._validation?.valid || !this._svgRefs) {
      return;
    }
    const vm = this.getViewModel();
    if (!vm) {
      return;
    }
    this._lastViewModel = vm;
    applyViewModelToSvg(
      this._svgRefs,
      vm,
      this._entityMap,
      this._validation.normalized.appearance.throughput_max_w,
      this._validation.normalized.advanced.debug_hit,
    );
    this._animator?.syncFromViewModel(vm, this._validation.normalized);

    const disableHits = vm.popupMode === 'none';
    for (const c of Object.values(this._svgRefs.hitCircles)) {
      c.classList.toggle('is-disabled', disableHits);
      c.setAttribute('tabindex', disableHits ? '-1' : '0');
      if (disableHits) {
        c.setAttribute('aria-disabled', 'true');
      } else {
        c.removeAttribute('aria-disabled');
      }
    }

    const openTarget = this._popupDialog?.getOpenTarget();
    if (openTarget && this._entityMap) {
      this._popupDialog?.update(buildPopupModel(openTarget, vm, this._entityMap));
    }
  }

  protected updated(): void {
    this.ensurePersistentSvgMounted();
    this.syncSvgPresentation();
  }

  protected render() {
    void this._gridSmTick;
    void this._lastViewModel;
    const validation = this._validation;
    const locale = resolveLocale(validation?.normalized.language, this._hass?.locale);

    if (!validation) {
      return html`
        <ha-card class="uif-card">
          <div class="uif-loading">${t('card.loading', locale)}</div>
        </ha-card>
      `;
    }

    if (!validation.valid) {
      return html`
        <ha-card class="uif-card">
          <div class="uif-error-overlay">
            <div class="uif-error-title">${t('card.config_error', locale)}</div>
            <div class="uif-error-body">
              ${validation.errors.map((err) => html`<div>${formatValidationIssue(err, locale)}</div>`)}
            </div>
          </div>
        </ha-card>
      `;
    }

    return html`
      <ha-card class="uif-card">
        <div class="uif-svg-stage"></div>
        ${nothing}
      </ha-card>
    `;
  }
}
