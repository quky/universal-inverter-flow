/**
 * Instance-scoped requestAnimationFrame flow animator driving native SVG geometric chevrons
 * along precomputed cubic Bezier arc-length LUTs.
 */

import type { NormalizedFlowConfig } from '../config/schema';
import type { CardViewModel } from '../normalize/view-model';
import { CHEVRON_POOL_SIZE, buildChevronPath, computeChannelEdgeFade } from './chevron-shape';
import {
  CHANNEL_CURVES,
  COLORS,
  type FlowChannelId,
  clamp,
  computeFlowVisualParams,
  sampleCurveAtFraction,
} from './geometry';
import type { PersistentSvgRefs } from './svg-renderer';

export type SuspensionReason =
  | 'none'
  | 'idle'
  | 'offscreen'
  | 'hidden'
  | 'reduced_motion'
  | 'disposed';

export interface ChannelAnimState {
  active: boolean;
  valid: boolean;
  dir: 1 | -1;
  targetWatts: number;
  smoothWatts: number;
  phase: number;
  color: string;
}

export interface AnimatorDebugMetrics {
  readonly running: boolean;
  readonly suspendedReason: SuspensionReason;
  readonly reducedMotion: boolean;
  readonly frameCount: number;
  readonly lastFrameCostMs: number;
  readonly phases: Record<FlowChannelId, number>;
  readonly smoothWatts: Record<FlowChannelId, number>;
}

const CHANNEL_IDS: readonly FlowChannelId[] = ['pv', 'grid', 'battery', 'home'];

export class FlowAnimationController {
  private readonly refs: PersistentSvgRefs;
  private config: NormalizedFlowConfig;

  private readonly state: Record<FlowChannelId, ChannelAnimState> = {
    pv: { active: false, valid: false, dir: 1, targetWatts: 0, smoothWatts: 0, phase: 0, color: COLORS.PV },
    grid: { active: false, valid: false, dir: 1, targetWatts: 0, smoothWatts: 0, phase: 0, color: COLORS.GRID },
    battery: { active: false, valid: false, dir: 1, targetWatts: 0, smoothWatts: 0, phase: 0, color: COLORS.BAT_IDLE },
    home: { active: false, valid: false, dir: 1, targetWatts: 0, smoothWatts: 0, phase: 0, color: COLORS.HOME },
  };

  private hostEl?: Element;
  private intersectionObs?: IntersectionObserver;
  private mediaQueryList?: MediaQueryList;
  private rafId: number | null = null;
  private lastTickMs: number | null = null;
  private isVisible = true;
  private isDocHidden = false;
  private reducedMotion = false;
  private disposed = false;
  private appliedWidthScale?: number;

  private frameCount = 0;
  private lastFrameCostMs = 0;

  private readonly onVisibilityChange = (): void => {
    this.isDocHidden = typeof document !== 'undefined' && document.hidden;
    if (this.isDocHidden) {
      this.stopRaf();
    } else {
      this.lastTickMs = null;
      this.reconcileAnimationLoop();
    }
  };

  private readonly onMotionChange = (ev: MediaQueryListEvent): void => {
    this.reducedMotion = ev.matches;
    if (this.reducedMotion) {
      this.stopRaf();
      this.renderStaticReducedMotionFrame();
    } else {
      this.lastTickMs = null;
      this.reconcileAnimationLoop();
    }
  };

  constructor(refs: PersistentSvgRefs, initialConfig: NormalizedFlowConfig) {
    this.refs = refs;
    this.config = initialConfig;
    this.syncChevronPathGeometry(initialConfig.appearance.chevron_width_scale);
  }

  public attach(hostElement: Element): void {
    this.disposed = false;
    this.hostEl = hostElement;

    if (typeof document !== 'undefined') {
      this.isDocHidden = document.hidden;
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQueryList = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.mediaQueryList.matches;
      this.mediaQueryList.addEventListener?.('change', this.onMotionChange);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObs = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          this.isVisible = entry.isIntersecting || entry.intersectionRatio > 0;
          if (!this.isVisible) {
            this.stopRaf();
          } else {
            this.lastTickMs = null;
            this.reconcileAnimationLoop();
          }
        },
        { threshold: 0.01 },
      );
      this.intersectionObs.observe(this.hostEl);
    }

    this.reconcileAnimationLoop();
  }

  public updateConfig(config: NormalizedFlowConfig): void {
    this.config = config;
    this.syncChevronPathGeometry(config.appearance.chevron_width_scale);
    this.reconcileAnimationLoop();
  }

  public syncFromViewModel(vm: CardViewModel, config: NormalizedFlowConfig): void {
    this.config = config;
    this.syncChevronPathGeometry(config.appearance.chevron_width_scale);

    // 1. PV
    const pvValid = vm.solar.status === 'valid' && vm.solar.powerW !== null;
    this.updateChannelTarget('pv', {
      valid: pvValid,
      active: pvValid && vm.solar.active,
      dir: 1,
      watts: pvValid ? Math.abs(vm.solar.powerW as number) : 0,
      color: COLORS.PV,
    });

    // 2. Grid (import -> fwd p0->p3, export -> rev p3->p0)
    const gridValid =
      (vm.grid.direction === 'import' ||
        vm.grid.direction === 'export' ||
        vm.grid.direction === 'idle') &&
      vm.grid.flowPowerW !== null;
    this.updateChannelTarget('grid', {
      valid: gridValid,
      active: gridValid && vm.grid.active,
      dir: vm.grid.direction === 'export' ? -1 : 1,
      watts: gridValid ? Math.abs(vm.grid.flowPowerW as number) : 0,
      color: COLORS.GRID,
    });

    // 3. Battery (discharging -> fwd p0->p3, charging -> rev p3->p0)
    const batValid =
      (vm.battery.direction === 'charging' ||
        vm.battery.direction === 'discharging' ||
        vm.battery.direction === 'idle') &&
      vm.battery.magnitudeWatts !== null;
    const batColor =
      vm.battery.socPercent !== null && vm.battery.socPercent <= 15
        ? COLORS.BAT_LOW_SOC
        : vm.battery.direction === 'charging'
          ? COLORS.BAT_CHARGE
          : vm.battery.direction === 'discharging'
            ? COLORS.BAT_DISCHARGE
            : COLORS.BAT_IDLE;
    this.updateChannelTarget('battery', {
      valid: batValid,
      active: batValid && vm.battery.active,
      dir: vm.battery.direction === 'charging' ? -1 : 1,
      watts: batValid ? (vm.battery.magnitudeWatts as number) : 0,
      color: batColor,
    });

    // 4. Home
    const homeValid = vm.home.status === 'valid' && vm.home.powerW !== null;
    this.updateChannelTarget('home', {
      valid: homeValid,
      active: homeValid && vm.home.active,
      dir: 1,
      watts: homeValid ? Math.abs(vm.home.powerW as number) : 0,
      color: COLORS.HOME,
    });

    // Hide inactive/invalid channels immediately so zero stale chevrons ever persist
    this.paintAllChannels();
    this.reconcileAnimationLoop();
  }

  private syncChevronPathGeometry(widthScale: number): void {
    if (this.appliedWidthScale === widthScale) {
      return;
    }
    this.appliedWidthScale = widthScale;
    const d = buildChevronPath(widthScale);
    for (const chId of CHANNEL_IDS) {
      for (const node of this.refs.channels[chId].chevronPool) {
        if (node.getAttribute('d') !== d) {
          node.setAttribute('d', d);
        }
      }
    }
  }

  private updateChannelTarget(
    chId: FlowChannelId,
    next: { valid: boolean; active: boolean; dir: 1 | -1; watts: number; color: string },
  ): void {
    const s = this.state[chId];
    const wasActive = s.active;
    s.valid = next.valid;
    s.active = next.active;
    s.dir = next.dir;
    s.color = next.color;

    if (!next.valid || !next.active) {
      s.targetWatts = 0;
      if (!next.valid) {
        // Invalid telemetry clears EMA smoothing immediately so recovery starts cleanly
        s.smoothWatts = 0;
      }
    } else {
      s.targetWatts = next.watts;
      if (!wasActive || s.smoothWatts <= 0) {
        s.smoothWatts = next.watts;
      }
    }
  }

  private hasAnyActiveChannel(): boolean {
    return CHANNEL_IDS.some((id) => this.state[id].active && this.state[id].valid);
  }

  public getSuspensionReason(): SuspensionReason {
    if (this.disposed) return 'disposed';
    if (this.reducedMotion) return 'reduced_motion';
    if (this.isDocHidden) return 'hidden';
    if (!this.isVisible) return 'offscreen';
    if (!this.hasAnyActiveChannel()) return 'idle';
    return 'none';
  }

  private reconcileAnimationLoop(): void {
    const reason = this.getSuspensionReason();
    if (reason === 'reduced_motion') {
      this.stopRaf();
      this.renderStaticReducedMotionFrame();
      return;
    }
    if (reason !== 'none') {
      this.stopRaf();
      this.paintAllChannels();
      return;
    }

    if (this.rafId === null && typeof requestAnimationFrame === 'function') {
      this.lastTickMs = null;
      this.rafId = requestAnimationFrame(this.stepFrame);
    }
  }

  private stopRaf(): void {
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.lastTickMs = null;
  }

  private readonly stepFrame = (nowMs: number): void => {
    this.rafId = null;
    if (this.getSuspensionReason() !== 'none') {
      return;
    }

    const tStart = typeof performance !== 'undefined' ? performance.now() : nowMs;
    const rawDtMs = this.lastTickMs === null ? 16.67 : Math.max(0, nowMs - this.lastTickMs);
    // Clamp delta to <= 50ms to prevent huge phase jumps on tab resume/freeze
    const dtMs = Math.min(50, rawDtMs);
    const dtSec = dtMs / 1000;
    this.lastTickMs = nowMs;

    const tauMs = this.config.advanced.flow_smooth_tau_ms;
    const alpha = tauMs > 0 ? 1 - Math.exp(-dtMs / tauMs) : 1;

    for (const chId of CHANNEL_IDS) {
      const s = this.state[chId];
      if (!s.active || !s.valid) continue;

      s.smoothWatts = s.smoothWatts + alpha * (s.targetWatts - s.smoothWatts);
      const vis = computeFlowVisualParams(
        s.smoothWatts,
        CHANNEL_CURVES[chId].baseDur,
        this.config,
      );
      const cycleRate = 1 / vis.durSec;
      s.phase = (s.phase + dtSec * cycleRate) % 1;
    }

    this.paintAllChannels();
    this.frameCount += 1;
    this.lastFrameCostMs =
      (typeof performance !== 'undefined' ? performance.now() : nowMs) - tStart;

    if (this.getSuspensionReason() === 'none') {
      this.rafId = requestAnimationFrame(this.stepFrame);
    }
  };

  /**
   * Deterministic test/reduced-motion helper: renders static directional chevrons
   * cleanly without advancing phase timers.
   */
  public renderStaticReducedMotionFrame(): void {
    for (const chId of CHANNEL_IDS) {
      const s = this.state[chId];
      if (s.active && s.valid) {
        s.smoothWatts = s.targetWatts;
        s.phase = 0.05;
      }
    }
    this.paintAllChannels();
  }

  /**
   * Sets exact animation phase on active channels for deterministic browser inspection.
   */
  public setPhaseForTest(phase: number): void {
    const p = clamp(phase, 0, 0.9999);
    for (const chId of CHANNEL_IDS) {
      const s = this.state[chId];
      if (s.active && s.valid) {
        s.phase = p;
        s.smoothWatts = s.targetWatts;
      }
    }
    this.paintAllChannels();
  }

  private paintAllChannels(): void {
    for (const chId of CHANNEL_IDS) {
      this.paintChannel(chId);
    }
  }

  private paintChannel(chId: FlowChannelId): void {
    const s = this.state[chId];
    const dom = this.refs.channels[chId];

    if (!s.active || !s.valid) {
      dom.chevronGroup.setAttribute('display', 'none');
      dom.chevronGroup.setAttribute('opacity', '0');
      for (const node of dom.chevronPool) {
        if (node.getAttribute('display') !== 'none') {
          node.setAttribute('display', 'none');
        }
      }
      return;
    }

    const vis = computeFlowVisualParams(
      s.smoothWatts,
      CHANNEL_CURVES[chId].baseDur,
      this.config,
    );

    dom.chevronGroup.setAttribute('display', '');
    dom.chevronGroup.setAttribute('opacity', vis.opacity.toFixed(3));

    const activeCount = clamp(vis.chevronCount, 1, CHEVRON_POOL_SIZE);
    const strokeStr = `rgba(255,255,255,${vis.strokeAlpha.toFixed(3)})`;
    const glowStr = `drop-shadow(0 0 ${vis.glowPx.toFixed(2)}px rgba(255,255,255,${vis.glowAlpha.toFixed(3)}))`;

    for (let i = 0; i < CHEVRON_POOL_SIZE; i++) {
      const node = dom.chevronPool[i];
      if (i >= activeCount) {
        if (node.getAttribute('display') !== 'none') {
          node.setAttribute('display', 'none');
        }
        continue;
      }

      // Advance phase monotonically from 0 -> 1 along selected direction
      const progress = (s.phase + i / activeCount) % 1;
      const curveFrac = s.dir === 1 ? progress : 1 - progress;
      const edgeFade = computeChannelEdgeFade(curveFrac);

      if (edgeFade <= 0.01) {
        if (node.getAttribute('display') !== 'none') {
          node.setAttribute('display', 'none');
        }
        continue;
      }

      const sample = sampleCurveAtFraction(chId, curveFrac, s.dir);
      node.setAttribute('display', '');
      node.setAttribute(
        'transform',
        `translate(${sample.x.toFixed(3)} ${sample.y.toFixed(3)}) rotate(${sample.tangentDeg.toFixed(2)}) scale(${vis.scale.toFixed(3)})`,
      );
      node.setAttribute('fill', s.color);
      node.setAttribute('stroke', strokeStr);
      node.setAttribute('stroke-width', vis.strokeWidth.toFixed(4));
      node.setAttribute('opacity', edgeFade.toFixed(3));
      node.style.filter = glowStr;
    }
  }

  public getDebugMetrics(): AnimatorDebugMetrics {
    return {
      running: this.rafId !== null,
      suspendedReason: this.getSuspensionReason(),
      reducedMotion: this.reducedMotion,
      frameCount: this.frameCount,
      lastFrameCostMs: this.lastFrameCostMs,
      phases: {
        pv: this.state.pv.phase,
        grid: this.state.grid.phase,
        battery: this.state.battery.phase,
        home: this.state.home.phase,
      },
      smoothWatts: {
        pv: this.state.pv.smoothWatts,
        grid: this.state.grid.smoothWatts,
        battery: this.state.battery.smoothWatts,
        home: this.state.home.smoothWatts,
      },
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.stopRaf();

    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    this.mediaQueryList?.removeEventListener?.('change', this.onMotionChange);
    this.mediaQueryList = undefined;
    this.intersectionObs?.disconnect();
    this.intersectionObs = undefined;
    this.hostEl = undefined;
  }
}
