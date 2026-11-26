/**
 * Instance-scoped Frontend Grid Confirmation & Hysteresis State Machine.
 * Active ONLY in Manual Entity Mapping Mode when gridConfirmationOwner === 'frontend_hysteresis'.
 * Uses deterministic timers so unchanged sensor plateaus confirm on time without relying on hass updates or rAF.
 */

import type { GridHysteresisConfig } from '../config/schema';
import type { GridFlowDirection, NormalizedGridInputs, NormalizedSupplyMode } from '../normalize/sign-normalizer';

export type GridCandidateDirection = 'idle' | 'import' | 'export';

export interface GridSmSnapshot {
  readonly direction: GridFlowDirection;
  readonly rawCandidate: GridCandidateDirection | 'unavailable';
  readonly flowPowerW: number | null;
  readonly bothLow: boolean;
  readonly pendingTimerActive: boolean;
  readonly pendingTarget: 'import' | 'export' | null;
}

export interface GridSmScheduler {
  now: () => number;
  setTimeout: (cb: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (handle: ReturnType<typeof setTimeout>) => void;
}

const DEFAULT_SCHEDULER: GridSmScheduler = {
  now: () => Date.now(),
  setTimeout: (cb, ms) => globalThis.setTimeout(cb, ms),
  clearTimeout: (handle) => globalThis.clearTimeout(handle),
};

export interface GridSmOptions {
  hysteresis: GridHysteresisConfig;
  idleThresholdW: number;
  onTransition?: (snapshot: GridSmSnapshot) => void;
  scheduler?: GridSmScheduler;
}

export class ManualGridStateMachine {
  private hyst: GridHysteresisConfig;
  private idleThresholdW: number;
  private onTransition?: (snapshot: GridSmSnapshot) => void;
  private scheduler: GridSmScheduler;

  private confirmedDirection: GridFlowDirection = 'idle';
  private rawCandidate: GridCandidateDirection | 'unavailable' = 'idle';
  private lastImportW: number | null = null;
  private lastExportW: number | null = null;
  private bothLow = false;
  private lastSupplyMode?: NormalizedSupplyMode;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingTarget: 'import' | 'export' | null = null;
  private disposed = false;

  constructor(options: GridSmOptions) {
    this.hyst = { ...options.hysteresis };
    this.idleThresholdW = options.idleThresholdW;
    this.onTransition = options.onTransition;
    this.scheduler = options.scheduler ?? DEFAULT_SCHEDULER;
  }

  public reconfigure(options: Omit<GridSmOptions, 'scheduler'>): void {
    this.clearPendingTimer();
    this.hyst = { ...options.hysteresis };
    this.idleThresholdW = options.idleThresholdW;
    this.onTransition = options.onTransition;
    this.confirmedDirection = 'idle';
    this.rawCandidate = 'idle';
    this.lastImportW = null;
    this.lastExportW = null;
    this.bothLow = false;
    this.lastSupplyMode = undefined;
  }

  public update(
    inputs: NormalizedGridInputs,
    supplyMode: NormalizedSupplyMode,
  ): GridSmSnapshot {
    if (this.disposed) {
      return this.getSnapshot();
    }

    const supplyChanged =
      this.lastSupplyMode !== undefined && this.lastSupplyMode !== supplyMode;
    this.lastSupplyMode = supplyMode;

    if (
      inputs.status !== 'valid' ||
      inputs.importWatts === null ||
      inputs.exportWatts === null
    ) {
      this.clearPendingTimer();
      this.confirmedDirection =
        inputs.status === 'missing'
          ? 'missing'
          : inputs.status === 'unavailable'
            ? 'unavailable'
            : 'unknown';
      this.rawCandidate = 'unavailable';
      this.lastImportW = null;
      this.lastExportW = null;
      this.bothLow = false;
      return this.getSnapshot();
    }

    const imp = inputs.importWatts;
    const exp = inputs.exportWatts;
    this.lastImportW = imp;
    this.lastExportW = exp;

    // Recover from invalid state into confirmed idle before counting fresh confirmation
    if (
      this.confirmedDirection === 'unavailable' ||
      this.confirmedDirection === 'unknown' ||
      this.confirmedDirection === 'missing'
    ) {
      this.confirmedDirection = 'idle';
    }

    const { enter_w, exit_w } = this.hyst;
    let nextCandidate: GridCandidateDirection = 'idle';
    if (imp >= enter_w && imp >= exp) {
      nextCandidate = 'import';
    } else if (exp >= enter_w && exp > imp) {
      nextCandidate = 'export';
    }

    const bothLow = imp <= exit_w && exp <= exit_w;
    this.bothLow = bothLow;
    this.rawCandidate = nextCandidate;

    // On supply-mode/ATS switch transitions, clear conflicting confirmed direction immediately
    if (
      supplyChanged &&
      (this.confirmedDirection === 'import' || this.confirmedDirection === 'export') &&
      nextCandidate !== this.confirmedDirection
    ) {
      this.confirmedDirection = 'idle';
      this.clearPendingTimer();
    }

    if (this.confirmedDirection === 'idle') {
      this.syncCandidateTimer(nextCandidate);
    } else if (this.confirmedDirection === 'import') {
      if (bothLow && nextCandidate === 'idle') {
        this.confirmedDirection = 'idle';
        this.clearPendingTimer();
      } else if (nextCandidate === 'export') {
        this.syncCandidateTimer('export');
      } else {
        this.clearPendingTimer();
      }
    } else if (this.confirmedDirection === 'export') {
      if (bothLow && nextCandidate === 'idle') {
        this.confirmedDirection = 'idle';
        this.clearPendingTimer();
      } else if (nextCandidate === 'import') {
        this.syncCandidateTimer('import');
      } else {
        this.clearPendingTimer();
      }
    }

    return this.getSnapshot();
  }

  public getSnapshot(): GridSmSnapshot {
    let flowPowerW: number | null = null;
    if (this.confirmedDirection === 'import' && this.lastImportW !== null) {
      flowPowerW = this.lastImportW > this.idleThresholdW ? this.lastImportW : 0;
    } else if (this.confirmedDirection === 'export' && this.lastExportW !== null) {
      flowPowerW = this.lastExportW > this.idleThresholdW ? this.lastExportW : 0;
    } else if (this.confirmedDirection === 'idle') {
      flowPowerW = 0;
    }

    return {
      direction: this.confirmedDirection,
      rawCandidate: this.rawCandidate,
      flowPowerW,
      bothLow: this.bothLow,
      pendingTimerActive: this.activeTimer !== null,
      pendingTarget: this.pendingTarget,
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.clearPendingTimer();
  }

  private syncCandidateTimer(candidate: GridCandidateDirection): void {
    if (candidate === 'idle') {
      this.clearPendingTimer();
      return;
    }
    if (this.pendingTarget === candidate && this.activeTimer !== null) {
      // Preserve in-flight confirmation countdown across unchanged plateau updates
      return;
    }

    this.clearPendingTimer();
    const confirmMs =
      candidate === 'import'
        ? Math.round(this.hyst.import_confirm_s * 1000)
        : Math.round(this.hyst.export_confirm_s * 1000);

    if (confirmMs <= 0) {
      this.confirmedDirection = candidate;
      return;
    }

    this.pendingTarget = candidate;
    this.activeTimer = this.scheduler.setTimeout(() => {
      if (this.disposed || this.pendingTarget !== candidate) {
        return;
      }
      this.activeTimer = null;
      this.pendingTarget = null;
      this.confirmedDirection = candidate;
      this.onTransition?.(this.getSnapshot());
    }, confirmMs);
  }

  private clearPendingTimer(): void {
    if (this.activeTimer !== null) {
      this.scheduler.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this.pendingTarget = null;
  }
}
