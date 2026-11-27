/**
 * Authoritative SVG coordinate constants, color ramps, cubic Bezier paths,
 * precomputed 128-sample arc-length lookup tables (LUTs), and HA-10-R2 power scaling.
 */

import type { NormalizedFlowConfig } from '../config/schema';

export type FlowChannelId = 'pv' | 'grid' | 'battery' | 'home';

export const SVG_CONSTANTS = {
  SHIFT_Y: 6,
  X_L: 22,
  X_R: 78,
  Y_T: 30,
  Y_B: 78,
  X_C: 50,
  Y_C: 55,
  R_NODE: 10.6,
  R_DC: 14.0,
  LINK_X: 90,
  LINK_Y: 7.5,
  LINK_R: 3.1,
  ICON_SCALE: 0.85,
  TOP_DROP: -2,
  BOT_LIFT: 2,
  X_PV_TX: 17,
  X_GRID_TX: 83,
  X_BAT_TX: 17,
  X_HOME_TX: 83,
  HIT_R_NODE: 14.3,
  HIT_R_DC: 13.5,
  HIT_R_LINK: 6.7,
  LINK_FOCUS_R: 4.6,
} as const;

export const COLORS = {
  PV: '#f5a623',
  PV_INACTIVE_RING: 'rgba(255,255,255,0.18)',
  GRID: '#4da3ff',
  HOME: '#34d3c6',
  BAT_LOW_SOC: '#ff3b30',
  BAT_IDLE: 'rgba(180,190,210,0.55)',
  BAT_CHARGE: '#2dd4bf',
  BAT_DISCHARGE: '#ff4ea1',
  ALARM: '#ff3b30',
  DC_OK: '#2aa7c7',
  LINK_OK: 'rgba(255,255,255,0.70)',
  CHANNEL_BASE: 'rgba(255,255,255,0.06)',
  CHANNEL_INACTIVE_HI: 'rgba(255,255,255,0.08)',
  LABEL_VOLTAGE: 'rgba(255,255,255,0.66)',
  LABEL_POWER_INACTIVE: 'rgba(255,255,255,0.92)',
} as const;

export interface CubicBezierDef {
  readonly id: FlowChannelId;
  readonly d: string;
  readonly p0: readonly [number, number];
  readonly p1: readonly [number, number];
  readonly p2: readonly [number, number];
  readonly p3: readonly [number, number];
  readonly baseDur: number;
}

/**
 * Exact canonical cubic Bezier channels from testing/anenji-flow-ui_HA-10-R2.yaml:
 * Forward direction moves along p0 -> p3.
 * Reverse direction (grid export, battery charge) traverses the identical LUT backward p3 -> p0.
 */
export const CHANNEL_CURVES: Record<FlowChannelId, CubicBezierDef> = {
  pv: {
    id: 'pv',
    d: 'M 22 30 C 34 38, 40 46, 46 52',
    p0: [22, 30],
    p1: [34, 38],
    p2: [40, 46],
    p3: [46, 52],
    baseDur: 3.6,
  },
  grid: {
    id: 'grid',
    d: 'M 78 30 C 66 38, 60 46, 54 52',
    p0: [78, 30],
    p1: [66, 38],
    p2: [60, 46],
    p3: [54, 52],
    baseDur: 2.8,
  },
  battery: {
    id: 'battery',
    d: 'M 22 78 C 34 70, 40 62, 46 58',
    p0: [22, 78],
    p1: [34, 70],
    p2: [40, 62],
    p3: [46, 58],
    baseDur: 2.2,
  },
  home: {
    id: 'home',
    d: 'M 54 58 C 60 62, 66 70, 78 78',
    p0: [54, 58],
    p1: [60, 62],
    p2: [66, 70],
    p3: [78, 78],
    baseDur: 2.4,
  },
};

export interface BezierSample {
  readonly x: number;
  readonly y: number;
  readonly tangentDeg: number;
}

export interface ArcLengthLut {
  readonly id: FlowChannelId;
  readonly totalLength: number;
  readonly samples: readonly BezierSample[];
}

const RAW_STEPS = 512;
const LUT_SAMPLES = 128;

function evalCubic(
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number],
  t: number,
): [number, number] {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x =
    mt2 * mt * p0[0] +
    3 * mt2 * t * p1[0] +
    3 * mt * t2 * p2[0] +
    t2 * t * p3[0];
  const y =
    mt2 * mt * p0[1] +
    3 * mt2 * t * p1[1] +
    3 * mt * t2 * p2[1] +
    t2 * t * p3[1];
  return [x, y];
}

function evalCubicDeriv(
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number],
  t: number,
): [number, number] {
  const mt = 1 - t;
  const dx =
    3 * mt * mt * (p1[0] - p0[0]) +
    6 * mt * t * (p2[0] - p1[0]) +
    3 * t * t * (p3[0] - p2[0]);
  const dy =
    3 * mt * mt * (p1[1] - p0[1]) +
    6 * mt * t * (p2[1] - p1[1]) +
    3 * t * t * (p3[1] - p2[1]);
  return [dx, dy];
}

function buildArcLengthLut(curve: CubicBezierDef): ArcLengthLut {
  const ts: number[] = [];
  const cumLen: number[] = [];
  let prev = curve.p0;
  let total = 0;

  for (let i = 0; i <= RAW_STEPS; i++) {
    const t = i / RAW_STEPS;
    const pt = evalCubic(curve.p0, curve.p1, curve.p2, curve.p3, t);
    if (i > 0) {
      total += Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
    }
    ts.push(t);
    cumLen.push(total);
    prev = pt;
  }

  const samples: BezierSample[] = [];
  let rawIdx = 0;
  for (let k = 0; k <= LUT_SAMPLES; k++) {
    const targetLen = (k / LUT_SAMPLES) * total;
    while (rawIdx < RAW_STEPS - 1 && cumLen[rawIdx + 1] < targetLen) {
      rawIdx++;
    }
    const lenA = cumLen[rawIdx];
    const lenB = cumLen[rawIdx + 1];
    const segSpan = lenB - lenA;
    const alpha = segSpan > 1e-9 ? (targetLen - lenA) / segSpan : 0;
    const tInterp = ts[rawIdx] + alpha * (ts[rawIdx + 1] - ts[rawIdx]);
    const [x, y] = evalCubic(curve.p0, curve.p1, curve.p2, curve.p3, tInterp);
    const [dx, dy] = evalCubicDeriv(curve.p0, curve.p1, curve.p2, curve.p3, tInterp);
    const tangentDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    samples.push({ x, y, tangentDeg });
  }

  return {
    id: curve.id,
    totalLength: total,
    samples,
  };
}

export const CHANNEL_LUTS: Record<FlowChannelId, ArcLengthLut> = {
  pv: buildArcLengthLut(CHANNEL_CURVES.pv),
  grid: buildArcLengthLut(CHANNEL_CURVES.grid),
  battery: buildArcLengthLut(CHANNEL_CURVES.battery),
  home: buildArcLengthLut(CHANNEL_CURVES.home),
};

function wrapAngleDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Samples uniform arc-length position & tangent angle at fraction s in [0, 1].
 * dir = 1 moves p0 -> p3; dir = -1 moves p3 -> p0 along identical curve geometry.
 */
export function sampleCurveAtFraction(
  channelId: FlowChannelId,
  s: number,
  dir: 1 | -1,
): BezierSample {
  const lut = CHANNEL_LUTS[channelId];
  const clamped = Math.max(0, Math.min(1, s));
  const scaled = clamped * LUT_SAMPLES;
  const idx0 = Math.min(LUT_SAMPLES - 1, Math.floor(scaled));
  const idx1 = idx0 + 1;
  const frac = scaled - idx0;

  const a = lut.samples[idx0];
  const b = lut.samples[idx1];

  const x = a.x + (b.x - a.x) * frac;
  const y = a.y + (b.y - a.y) * frac;

  const diffDeg = wrapAngleDeg(b.tangentDeg - a.tangentDeg);
  const fwdAngle = a.tangentDeg + diffDeg * frac;
  const tangentDeg = dir === 1 ? fwdAngle : wrapAngleDeg(fwdAngle + 180);

  return { x, y, tangentDeg };
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function lerpColor(c1: string, c2: string, t: number): string {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  const r = Math.round(a.r + (b.r - a.r) * t);
  const g = Math.round(a.g + (b.g - a.g) * t);
  const bl = Math.round(a.b + (b.b - a.b) * t);
  return `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function computeSocColor(socPercent: number | null): string {
  if (socPercent === null || !Number.isFinite(socPercent)) {
    return COLORS.BAT_IDLE;
  }
  const pct = clamp(socPercent, 0, 100);
  return pct <= 50
    ? lerpColor('#ff3b30', '#ffd60a', pct / 50)
    : lerpColor('#ffd60a', '#34c759', (pct - 50) / 50);
}

export interface FlowVisualParams {
  readonly t: number;
  readonly scale: number;
  readonly opacity: number;
  readonly durSec: number;
  readonly strokeWidth: number;
  readonly strokeAlpha: number;
  readonly glowPx: number;
  readonly glowAlpha: number;
  readonly chevronCount: number;
}

/**
 * Computes HA-10-R2 dynamic scaling parameters mapped cleanly onto native SVG chevron pools.
 */
export function computeFlowVisualParams(
  smoothWatts: number,
  baseDur: number,
  config: NormalizedFlowConfig,
): FlowVisualParams {
  const maxW = config.appearance.max_power_w || 3200;
  const minW = 40;
  const t0 = clamp((Math.abs(smoothWatts) - minW) / Math.max(1, maxW - minW), 0, 1);
  const t = Math.pow(t0, config.advanced.flow_speed_curve);

  const fs = 5.2 + 2.6 * t;
  const durMax = baseDur * 2.6;
  const durMin = 1.8;
  const durSec = Math.max(durMin, durMax - (durMax - durMin) * t);

  // Preserve visual density progression matching HA-10-R2 dynamic spacing while guaranteeing 0% train gaps
  const chevronCount = Math.round(7 + 3 * t);

  return {
    t,
    scale: fs,
    opacity: 0.12 + 0.38 * t,
    durSec,
    strokeWidth: (0.06 + 0.08 * t) / fs,
    strokeAlpha: 0.045 + 0.075 * t,
    glowPx: 0.3 + 0.5 * t,
    glowAlpha: 0.04 + 0.08 * t,
    chevronCount,
  };
}
