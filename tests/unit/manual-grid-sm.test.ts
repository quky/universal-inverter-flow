import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GridHysteresisConfig } from '../../src/config/schema';
import { ManualGridStateMachine } from '../../src/state/manual-grid-sm';

const HYST: GridHysteresisConfig = {
  enter_w: 120,
  exit_w: 60,
  import_confirm_s: 4,
  export_confirm_s: 24,
};

describe('ManualGridStateMachine Lifecycle & Deterministic Plateaus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('confirms steady 4s import and 24s export plateaus with ZERO intermediate hass updates', () => {
    const transitions: string[] = [];
    const sm = new ManualGridStateMachine({
      hysteresis: HYST,
      idleThresholdW: 25,
      onTransition: (snap) => transitions.push(`${snap.direction}:${snap.flowPowerW}`),
    });

    // Single plateau update >= 120 W import, then zero further calls
    const s0 = sm.update({ status: 'valid', importWatts: 250, exportWatts: 0 }, 'inverter');
    expect(s0.direction).toBe('idle');
    expect(s0.pendingTimerActive).toBe(true);

    vi.advanceTimersByTime(3999);
    expect(sm.getSnapshot().direction).toBe('idle');

    vi.advanceTimersByTime(1);
    expect(sm.getSnapshot().direction).toBe('import');
    expect(sm.getSnapshot().flowPowerW).toBe(250);
    expect(transitions).toEqual(['import:250']);

    // Hysteresis holds import above exit_w (80 W > 60 W)
    const hold = sm.update({ status: 'valid', importWatts: 80, exportWatts: 0 }, 'inverter');
    expect(hold.direction).toBe('import');

    // Drops to idle only when both directions <= exit_w (60 W)
    const drop = sm.update({ status: 'valid', importWatts: 55, exportWatts: 0 }, 'inverter');
    expect(drop.direction).toBe('idle');

    // 24s steady export plateau
    sm.update({ status: 'valid', importWatts: 0, exportWatts: 420 }, 'inverter');
    vi.advanceTimersByTime(23999);
    expect(sm.getSnapshot().direction).toBe('idle');
    vi.advanceTimersByTime(1);
    expect(sm.getSnapshot().direction).toBe('export');
    expect(sm.getSnapshot().flowPowerW).toBe(420);

    sm.dispose();
  });

  it('cancels pending candidate when plateau drops before timer fires and handles reversals', () => {
    const onTransition = vi.fn();
    const sm = new ManualGridStateMachine({
      hysteresis: HYST,
      idleThresholdW: 25,
      onTransition,
    });

    sm.update({ status: 'valid', importWatts: 180, exportWatts: 0 }, 'inverter');
    vi.advanceTimersByTime(2500);
    // Cancel back to idle before 4s
    const cancelled = sm.update({ status: 'valid', importWatts: 40, exportWatts: 0 }, 'inverter');
    expect(cancelled.pendingTimerActive).toBe(false);

    vi.advanceTimersByTime(5000);
    expect(sm.getSnapshot().direction).toBe('idle');
    expect(onTransition).not.toHaveBeenCalled();

    // Reverse directly from confirmed import -> export after 24s
    sm.update({ status: 'valid', importWatts: 200, exportWatts: 0 }, 'inverter');
    vi.advanceTimersByTime(4000);
    expect(sm.getSnapshot().direction).toBe('import');

    sm.update({ status: 'valid', importWatts: 0, exportWatts: 300 }, 'inverter');
    expect(sm.getSnapshot().direction).toBe('import');
    vi.advanceTimersByTime(24000);
    expect(sm.getSnapshot().direction).toBe('export');

    sm.dispose();
  });

  it('drops to unavailable immediately on invalid input and requires fresh confirm after recovery', () => {
    const sm = new ManualGridStateMachine({ hysteresis: HYST, idleThresholdW: 25 });

    sm.update({ status: 'valid', importWatts: 300, exportWatts: 0 }, 'inverter');
    vi.advanceTimersByTime(4000);
    expect(sm.getSnapshot().direction).toBe('import');

    const bad = sm.update({ status: 'unavailable', importWatts: null, exportWatts: null }, 'inverter');
    expect(bad.direction).toBe('unavailable');
    expect(bad.flowPowerW).toBeNull();

    // Recovering directly to 200 W starts fresh at idle until 4s completes
    const rec = sm.update({ status: 'valid', importWatts: 200, exportWatts: 0 }, 'inverter');
    expect(rec.direction).toBe('idle');
    vi.advanceTimersByTime(4000);
    expect(sm.getSnapshot().direction).toBe('import');

    sm.dispose();
  });

  it('clears conflicting direction on supply-mode transition and isolates independent instances', () => {
    const smA = new ManualGridStateMachine({ hysteresis: HYST, idleThresholdW: 25 });
    const smB = new ManualGridStateMachine({ hysteresis: HYST, idleThresholdW: 25 });

    smA.update({ status: 'valid', importWatts: 300, exportWatts: 0 }, 'inverter');
    vi.advanceTimersByTime(4000);
    expect(smA.getSnapshot().direction).toBe('import');
    expect(smB.getSnapshot().direction).toBe('idle');

    // Supply mode switches to ATS bypass while import dropped -> cleared immediately
    const atsSwitch = smA.update({ status: 'valid', importWatts: 80, exportWatts: 0 }, 'ats_bypass');
    expect(atsSwitch.direction).toBe('idle');

    // Disposing A does not affect B
    smA.dispose();
    smB.update({ status: 'valid', importWatts: 0, exportWatts: 500 }, 'inverter');
    vi.advanceTimersByTime(24000);
    expect(smB.getSnapshot().direction).toBe('export');
    smB.dispose();
  });

  it('clears active timers on reconfigure and dispose', () => {
    const onTransition = vi.fn();
    const sm = new ManualGridStateMachine({ hysteresis: HYST, idleThresholdW: 25, onTransition });

    sm.update({ status: 'valid', importWatts: 200, exportWatts: 0 }, 'inverter');
    sm.dispose();
    vi.advanceTimersByTime(10000);
    expect(onTransition).not.toHaveBeenCalled();
  });

  it('preserves confirmed grid direction when supplyMode remains unknown under supply_mode_type none', () => {
    const sm = new ManualGridStateMachine({ hysteresis: HYST, idleThresholdW: 25 });

    // Confirm import > 120W with supplyMode = unknown (supply_mode_type: 'none')
    sm.update({ status: 'valid', importWatts: 250, exportWatts: 0 }, 'unknown');
    vi.advanceTimersByTime(4000);
    expect(sm.getSnapshot().direction).toBe('import');

    // Operating status transitions externally do not change supplyMode ('unknown' -> 'unknown'),
    // so intermediate power above exit_w retains confirmed import
    const held = sm.update({ status: 'valid', importWatts: 90, exportWatts: 0 }, 'unknown');
    expect(held.direction).toBe('import');

    sm.dispose();
  });
});
