/**
 * Canonical native SVG geometric chevron definition centered strictly at (0, 0)
 * in local shape space with zero dependency on OS fonts or glyph metrics.
 */

/**
 * Symmetric polygonal chevron pointing right (+X).
 * Exact vertical bounding symmetry at 1.00 width: ymin = -0.50, ymax = +0.50 -> yCenter = 0.0000.
 * Width span = 0.60, height span = 1.00 — scaled dynamically by font-size equivalent `fs` (5.2..7.8).
 */
export const CHEVRON_UNIT_PATH =
  'M -0.26 -0.50 L -0.02 -0.50 L 0.28 0 L -0.02 0.50 L -0.26 0.50 L 0.04 0 Z' as const;

/**
 * Builds a symmetric chevron path with transverse width scaled perpendicular to flow
 * direction (`widthScale` in [0.40, 1.00]), keeping longitudinal X coords and spacing fixed.
 * Calling `buildChevronPath(1.0)` restores the exact `CHEVRON_UNIT_PATH` baseline.
 */
export function buildChevronPath(widthScale = 1.0): string {
  const s = Math.max(0.4, Math.min(1.0, Number.isFinite(widthScale) ? widthScale : 1.0));
  if (Math.abs(s - 1.0) < 1e-6) {
    return CHEVRON_UNIT_PATH;
  }
  const y = (0.5 * s).toFixed(4).replace(/\.?0+$/, '');
  return `M -0.26 -${y} L -0.02 -${y} L 0.28 0 L -0.02 ${y} L -0.26 ${y} L 0.04 0 Z`;
}

/** Fixed persistent `<path>` pool size allocated once per active channel */
export const CHEVRON_POOL_SIZE = 10 as const;

export const SVG_NS = 'http://www.w3.org/2000/svg' as const;

/**
 * Precomputed arc-length opacity fade inside opaque node/hub radii so chevrons
 * emerge smoothly from circle edges without visual pop-in at wrap boundaries.
 */
export function computeChannelEdgeFade(s: number): number {
  if (s < 0.08) {
    return 0;
  }
  if (s < 0.20) {
    return (s - 0.08) / 0.12;
  }
  if (s > 0.92) {
    return 0;
  }
  if (s > 0.80) {
    return (0.92 - s) / 0.12;
  }
  return 1;
}
