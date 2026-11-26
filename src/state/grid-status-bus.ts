import type { NormalizedFlowConfig } from '../config/schema';
import type { ResolvedEntityMap } from '../mapping/types';
import type { GridSmSnapshot } from './manual-grid-sm';

export interface GridStatusRecord {
  readonly cardUid: string;
  readonly smSignature: string;
  readonly snapshot: GridSmSnapshot;
}

export type GridStatusListener = (changedSignatures: readonly string[]) => void;

/**
 * Computes a deterministic signature covering only the grid-confirmation and
 * safety-relevant configuration inputs. Unrelated edits (solar, battery, home,
 * appearance, etc.) produce the identical signature.
 */
export function computeGridSmSignature(
  cfg: NormalizedFlowConfig,
  map: ResolvedEntityMap,
): string {
  return JSON.stringify({
    mode: cfg.mode,
    owner: map.gridConfirmationOwner,
    powerMode: map.grid.powerMode,
    powerEntity: map.grid.powerEntity,
    importPowerEntity: map.grid.importPowerEntity,
    exportPowerEntity: map.grid.exportPowerEntity,
    directionEntity: map.grid.directionEntity,
    powerUnit: map.grid.powerUnit,
    exportSupported: map.exportSupported,
    hystParams: map.hystParams,
    idleThresholdW: cfg.appearance.idle_threshold_w,
    supplyModeType: map.inverter.supplyModeType,
    supplyEntity: map.inverter.supplyEntity,
    inverterValues: map.inverter.inverterValues,
    bypassValues: map.inverter.bypassValues,
  });
}

function snapshotsEqual(a: GridSmSnapshot, b: GridSmSnapshot): boolean {
  return (
    a.direction === b.direction &&
    a.rawCandidate === b.rawCandidate &&
    a.flowPowerW === b.flowPowerW &&
    a.bothLow === b.bothLow &&
    a.pendingTimerActive === b.pendingTimerActive &&
    a.pendingTarget === b.pendingTarget
  );
}

/**
 * Lightweight passive pub-sub bridge allowing Visual Editor instances to observe
 * authoritative ManualGridStateMachine snapshots published by matching card instances
 * without introducing a duplicate state machine inside the editor or causing cross-card leaks.
 */
export class GridConfirmationStatusRegistry {
  private readonly records = new Map<string, GridStatusRecord>();
  private readonly listeners = new Set<GridStatusListener>();

  public publish(
    cardUid: string,
    smSignature: string,
    snapshot: GridSmSnapshot,
  ): void {
    const prev = this.records.get(cardUid);
    if (
      prev &&
      prev.smSignature === smSignature &&
      snapshotsEqual(prev.snapshot, snapshot)
    ) {
      return;
    }

    this.records.set(cardUid, {
      cardUid,
      smSignature,
      snapshot: { ...snapshot },
    });

    const changed =
      prev && prev.smSignature !== smSignature
        ? [prev.smSignature, smSignature]
        : [smSignature];
    this.notify(changed);
  }

  public unpublish(cardUid: string): void {
    const prev = this.records.get(cardUid);
    if (!prev) {
      return;
    }
    this.records.delete(cardUid);
    this.notify([prev.smSignature]);
  }

  public getLatestForSignature(
    smSignature: string,
    preferredCardUid?: string,
  ): GridSmSnapshot | undefined {
    if (preferredCardUid) {
      const exact = this.records.get(preferredCardUid);
      if (exact && exact.smSignature === smSignature) {
        return exact.snapshot;
      }
      return undefined;
    }

    let matched: GridStatusRecord | undefined;
    for (const rec of this.records.values()) {
      if (rec.smSignature === smSignature) {
        matched = rec;
      }
    }
    return matched?.snapshot;
  }

  public subscribe(listener: GridStatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public clear(): void {
    const prevSigs = Array.from(
      new Set(Array.from(this.records.values(), (r) => r.smSignature)),
    );
    this.records.clear();
    if (prevSigs.length > 0) {
      this.notify(prevSigs);
    }
  }

  private notify(changedSignatures: readonly string[]): void {
    for (const listener of Array.from(this.listeners)) {
      listener(changedSignatures);
    }
  }
}

export const gridConfirmationRegistry = new GridConfirmationStatusRegistry();
