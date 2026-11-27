/**
 * Persistent SVG DOM builder and minimal imperative attribute/text patcher.
 * Mounts the entire HA-10-R2 card diagram once per element instance and updates
 * ONLY mutated attributes/textContent without ever rebuilding innerHTML.
 */

import type { ResolvedEntityMap } from '../mapping/types';
import type { CardViewModel } from '../normalize/view-model';
import { t } from '../i18n/i18n';
import { CHEVRON_POOL_SIZE, CHEVRON_UNIT_PATH, SVG_NS } from './chevron-shape';
import {
  CHANNEL_CURVES,
  COLORS,
  type FlowChannelId,
  SVG_CONSTANTS,
  clamp,
  computeSocColor,
} from './geometry';

export type HitTargetId = 'solar' | 'grid' | 'battery' | 'home' | 'inverter' | 'alarm';

export interface HitTargetCallback {
  (target: HitTargetId): void;
}

export interface ChannelDomRefs {
  readonly outerStroke: SVGPathElement;
  readonly innerCenterline: SVGPathElement;
  readonly chevronGroup: SVGGElement;
  readonly chevronPool: readonly SVGPathElement[];
}

export interface PersistentSvgRefs {
  readonly uid: string;
  readonly rootSvg: SVGSVGElement;
  readonly glowFilterId: string;
  readonly channels: Record<FlowChannelId, ChannelDomRefs>;
  readonly linkCircle: SVGCircleElement;
  readonly linkArcA: SVGPathElement;
  readonly linkArcB: SVGPathElement;
  readonly hubCircle: SVGCircleElement;
  readonly hubLabel: SVGTextElement;
  readonly pvRing: SVGCircleElement;
  readonly pvIconGroup: SVGGElement;
  readonly pvVoltText: SVGTextElement;
  readonly pvPowText: SVGTextElement;
  readonly gridVoltText: SVGTextElement;
  readonly gridPowText: SVGTextElement;
  readonly batRing: SVGCircleElement;
  readonly batFillRect: SVGRectElement;
  readonly batSocText: SVGTextElement;
  readonly batVoltText: SVGTextElement;
  readonly batPowText: SVGTextElement;
  readonly homeVoltText: SVGTextElement;
  readonly homePowText: SVGTextElement;
  readonly hitCircles: Record<HitTargetId, SVGCircleElement>;
  readonly alarmFocusRing: SVGCircleElement;
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function createTextBlock(
  x: number,
  yCircle: number,
  dy: number,
): { voltText: SVGTextElement; powText: SVGTextElement } {
  const y0 = yCircle - SVG_CONSTANTS.R_NODE - 13 + dy;
  const voltText = el('text', {
    x,
    y: y0 + 6,
    'text-anchor': 'middle',
    class: 'uif-label-v',
  });
  const powText = el('text', {
    x,
    y: y0 + 12,
    'text-anchor': 'middle',
    class: 'uif-label-p',
  });
  return { voltText, powText };
}

function buildPvIcon(cx: number, cy: number): SVGGElement {
  const g = el('g', {
    transform: `translate(${cx} ${cy}) scale(${SVG_CONSTANTS.ICON_SCALE})`,
    opacity: '0.95',
    class: 'uif-pv-icon',
  });
  g.append(
    el('rect', {
      x: -8.5,
      y: -6,
      width: 17,
      height: 12,
      rx: 2.2,
      fill: 'rgba(255,255,255,0.08)',
      stroke: 'rgba(255,255,255,0.40)',
      'stroke-width': 0.9,
    }),
    el('line', { x1: -8.5, y1: -2, x2: 8.5, y2: -2, stroke: 'rgba(255,255,255,0.38)', 'stroke-width': 0.8 }),
    el('line', { x1: -8.5, y1: 2, x2: 8.5, y2: 2, stroke: 'rgba(255,255,255,0.38)', 'stroke-width': 0.8 }),
    el('line', { x1: -2.8, y1: -6, x2: -2.8, y2: 6, stroke: 'rgba(255,255,255,0.38)', 'stroke-width': 0.8 }),
    el('line', { x1: 2.8, y1: -6, x2: 2.8, y2: 6, stroke: 'rgba(255,255,255,0.38)', 'stroke-width': 0.8 }),
  );
  return g;
}

function buildGridIcon(cx: number, cy: number): SVGGElement {
  const g = el('g', {
    transform: `translate(${cx} ${cy}) scale(${SVG_CONSTANTS.ICON_SCALE})`,
    opacity: '0.95',
  });
  g.append(
    el('polygon', {
      points: '0,-8 4,-1 2,-1 6,8 0,2 -6,8 -2,-1 -4,-1',
      fill: 'rgba(255,255,255,0.42)',
    }),
    el('line', { x1: -8, y1: 8.2, x2: 8, y2: 8.2, stroke: 'rgba(255,255,255,0.40)', 'stroke-width': 1 }),
  );
  return g;
}

function buildHomeIcon(cx: number, cy: number): SVGGElement {
  const g = el('g', {
    transform: `translate(${cx} ${cy}) scale(${SVG_CONSTANTS.ICON_SCALE})`,
    opacity: '0.95',
  });
  g.append(
    el('polygon', {
      points: '-7,1 0,-8 7,1',
      fill: 'rgba(255,255,255,0.22)',
      stroke: 'rgba(255,255,255,0.42)',
      'stroke-width': 0.9,
    }),
    el('rect', {
      x: -6.5,
      y: 1,
      width: 13,
      height: 7.5,
      fill: 'rgba(255,255,255,0.18)',
      stroke: 'rgba(255,255,255,0.42)',
      'stroke-width': 0.9,
    }),
    el('rect', { x: -2.0, y: 3.5, width: 4.0, height: 5.0, fill: 'rgba(255,255,255,0.35)' }),
  );
  return g;
}

function wireHitTarget(
  circle: SVGCircleElement,
  target: HitTargetId,
  onHit: HitTargetCallback,
): void {
  circle.addEventListener('click', (ev) => {
    ev.stopPropagation();
    onHit(target);
  });
  circle.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      ev.stopPropagation();
      onHit(target);
    }
  });
}

export function createPersistentSvg(
  uid: string,
  onHit: HitTargetCallback,
): PersistentSvgRefs {
  const glowFilterId = `uif-${uid}-glow`;
  const arrowGlowId = `uif-${uid}-arrowGlow`;
  const batClipId = `uif-${uid}-batClip`;

  const rootSvg = el('svg', {
    viewBox: '0 0 100 100',
    preserveAspectRatio: 'xMidYMid meet',
    class: 'uif-svg',
    part: 'canvas',
  });

  // <defs>
  const defs = el('defs');
  const glowFilter = el('filter', { id: glowFilterId, x: '-60%', y: '-60%', width: '220%', height: '220%' });
  glowFilter.append(el('feGaussianBlur', { stdDeviation: 1.2, result: 'blur' }));
  const glowMerge = el('feMerge');
  glowMerge.append(el('feMergeNode', { in: 'blur' }), el('feMergeNode', { in: 'SourceGraphic' }));
  glowFilter.append(glowMerge);

  const arrowGlowFilter = el('filter', { id: arrowGlowId, x: '-80%', y: '-80%', width: '260%', height: '260%' });
  arrowGlowFilter.append(el('feGaussianBlur', { stdDeviation: 0.9, result: 'blur' }));
  const arrowMerge = el('feMerge');
  arrowMerge.append(el('feMergeNode', { in: 'blur' }), el('feMergeNode', { in: 'SourceGraphic' }));
  arrowGlowFilter.append(arrowMerge);

  const batClip = el('clipPath', { id: batClipId });
  batClip.append(el('rect', { x: -5.9, y: -7.0, width: 11.8, height: 14.3, rx: 1.8 }));

  defs.append(glowFilter, arrowGlowFilter, batClip);
  rootSvg.append(defs);

  // Top-right Link / Alarm badge (outside SHIFT_Y group, matching HA-10-R2 exact coords)
  const linkGroup = el('g', {
    transform: `translate(${SVG_CONSTANTS.LINK_X} ${SVG_CONSTANTS.LINK_Y})`,
    opacity: '0.95',
  });
  const linkCircle = el('circle', {
    cx: 0,
    cy: 0,
    r: SVG_CONSTANTS.LINK_R,
    fill: 'rgba(0,0,0,0.25)',
    stroke: COLORS.LINK_OK,
    'stroke-width': 0.8,
  });
  const linkArcA = el('path', {
    d: 'M -1.5 0.2 c 0.0 -0.9 0.6 -1.5 1.5 -1.5 h 0.7 c 0.9 0 1.5 0.6 1.5 1.5 c 0.0 0.9 -0.6 1.5 -1.5 1.5 h -0.2',
    fill: 'none',
    stroke: COLORS.LINK_OK,
    'stroke-width': 0.7,
    'stroke-linecap': 'round',
  });
  const linkArcB = el('path', {
    d: 'M 1.5 -0.2 c 0.0 0.9 -0.6 1.5 -1.5 1.5 h -0.7 c -0.9 0 -1.5 -0.6 -1.5 -1.5 c 0.0 -0.9 0.6 -1.5 1.5 -1.5 h 0.2',
    fill: 'none',
    stroke: COLORS.LINK_OK,
    'stroke-width': 0.7,
    'stroke-linecap': 'round',
  });
  linkGroup.append(linkCircle, linkArcA, linkArcB);
  rootSvg.append(linkGroup);

  // Main shifted layer (SHIFT_Y = 6)
  const mainGroup = el('g', { transform: `translate(0 ${SVG_CONSTANTS.SHIFT_Y})` });

  // Build 4 flow channels + chevron pools underneath nodes
  const channels = {} as Record<FlowChannelId, ChannelDomRefs>;
  const channelOrder: FlowChannelId[] = ['pv', 'grid', 'battery', 'home'];
  const chevronLayer = el('g', { class: 'uif-chevron-layer' });
  const pathLayer = el('g', { class: 'uif-channel-layer' });

  for (const chId of channelOrder) {
    const def = CHANNEL_CURVES[chId];
    const outerStroke = el('path', {
      d: def.d,
      fill: 'none',
      stroke: COLORS.CHANNEL_BASE,
      'stroke-width': 6.0,
      'stroke-linecap': 'round',
      opacity: '0.20',
      'vector-effect': 'non-scaling-stroke',
      'data-channel-outer': chId,
    });
    const innerCenterline = el('path', {
      d: def.d,
      fill: 'none',
      stroke: COLORS.CHANNEL_INACTIVE_HI,
      'stroke-width': 2.8,
      'stroke-linecap': 'round',
      opacity: '0.09',
      'vector-effect': 'non-scaling-stroke',
      'data-channel-inner': chId,
    });
    pathLayer.append(outerStroke, innerCenterline);

    const chevronGroup = el('g', {
      opacity: '0',
      display: 'none',
      'data-channel-chevrons': chId,
    });
    const chevronPool: SVGPathElement[] = [];
    for (let i = 0; i < CHEVRON_POOL_SIZE; i++) {
      const p = el('path', {
        d: CHEVRON_UNIT_PATH,
        'paint-order': 'stroke',
        display: 'none',
        'data-chevron-index': i,
      });
      chevronGroup.append(p);
      chevronPool.push(p);
    }
    chevronLayer.append(chevronGroup);

    channels[chId] = {
      outerStroke,
      innerCenterline,
      chevronGroup,
      chevronPool,
    };
  }

  mainGroup.append(pathLayer, chevronLayer);

  // Central Inverter / ATS hub (covers inner channel endpoints cleanly)
  const hubCircle = el('circle', {
    cx: SVG_CONSTANTS.X_C,
    cy: SVG_CONSTANTS.Y_C,
    r: SVG_CONSTANTS.R_DC,
    fill: '#0d3c50',
    stroke: COLORS.DC_OK,
    'stroke-width': 1.1,
    'stroke-opacity': 0.5,
    filter: `url(#${arrowGlowId})`,
    class: 'uif-hub-ring',
  });
  const hubLabel = el('text', {
    x: SVG_CONSTANTS.X_C,
    y: SVG_CONSTANTS.Y_C + 2,
    'text-anchor': 'middle',
    fill: '#ffffff',
    'font-size': 6.8,
    'font-weight': 900,
    class: 'uif-hub-label',
  });
  mainGroup.append(hubCircle, hubLabel);

  // PV Node
  const pvRing = el('circle', {
    cx: SVG_CONSTANTS.X_L,
    cy: SVG_CONSTANTS.Y_T,
    r: SVG_CONSTANTS.R_NODE,
    fill: '#0d0f14',
    stroke: COLORS.PV_INACTIVE_RING,
    'stroke-width': 2,
  });
  const pvIconGroup = buildPvIcon(SVG_CONSTANTS.X_L, SVG_CONSTANTS.Y_T);
  const { voltText: pvVoltText, powText: pvPowText } = createTextBlock(
    SVG_CONSTANTS.X_PV_TX,
    SVG_CONSTANTS.Y_T,
    SVG_CONSTANTS.TOP_DROP,
  );
  mainGroup.append(pvRing, pvIconGroup, pvVoltText, pvPowText);

  // Grid Node
  const gridRing = el('circle', {
    cx: SVG_CONSTANTS.X_R,
    cy: SVG_CONSTANTS.Y_T,
    r: SVG_CONSTANTS.R_NODE,
    fill: '#0d0f14',
    stroke: COLORS.GRID,
    'stroke-width': 2,
  });
  const gridIcon = buildGridIcon(SVG_CONSTANTS.X_R, SVG_CONSTANTS.Y_T);
  const { voltText: gridVoltText, powText: gridPowText } = createTextBlock(
    SVG_CONSTANTS.X_GRID_TX,
    SVG_CONSTANTS.Y_T,
    SVG_CONSTANTS.TOP_DROP,
  );
  mainGroup.append(gridRing, gridIcon, gridVoltText, gridPowText);

  // Battery Node + SOC fill
  const batRing = el('circle', {
    cx: SVG_CONSTANTS.X_L,
    cy: SVG_CONSTANTS.Y_B,
    r: SVG_CONSTANTS.R_NODE,
    fill: '#0d0f14',
    stroke: COLORS.BAT_IDLE,
    'stroke-width': 2,
  });
  const batGroup = el('g', {
    transform: `translate(${SVG_CONSTANTS.X_L} ${SVG_CONSTANTS.Y_B}) scale(${SVG_CONSTANTS.ICON_SCALE})`,
    opacity: '0.95',
  });
  const batClipGroup = el('g', { 'clip-path': `url(#${batClipId})` });
  const batFillRect = el('rect', {
    x: -5.9,
    y: 7.3,
    width: 11.8,
    height: 0,
    rx: 1.8,
    fill: COLORS.BAT_IDLE,
    opacity: '0.55',
  });
  batClipGroup.append(batFillRect);
  const batSocText = el('text', {
    x: 0,
    y: 2.0,
    'text-anchor': 'middle',
    class: 'uif-soc-text',
  });
  batGroup.append(
    el('rect', {
      x: -7.2,
      y: -9,
      width: 14.4,
      height: 18,
      rx: 2.4,
      fill: 'rgba(255,255,255,0.08)',
      stroke: 'rgba(255,255,255,0.42)',
      'stroke-width': 0.9,
    }),
    el('rect', { x: -2.8, y: -11, width: 5.6, height: 2.6, rx: 1.0, fill: 'rgba(255,255,255,0.42)' }),
    batClipGroup,
    batSocText,
  );
  const { voltText: batVoltText, powText: batPowText } = createTextBlock(
    SVG_CONSTANTS.X_BAT_TX,
    SVG_CONSTANTS.Y_B,
    -SVG_CONSTANTS.BOT_LIFT,
  );
  mainGroup.append(batRing, batGroup, batVoltText, batPowText);

  // Home Node
  const homeRing = el('circle', {
    cx: SVG_CONSTANTS.X_R,
    cy: SVG_CONSTANTS.Y_B,
    r: SVG_CONSTANTS.R_NODE,
    fill: '#0d0f14',
    stroke: COLORS.HOME,
    'stroke-width': 2,
  });
  const homeIcon = buildHomeIcon(SVG_CONSTANTS.X_R, SVG_CONSTANTS.Y_B);
  const { voltText: homeVoltText, powText: homePowText } = createTextBlock(
    SVG_CONSTANTS.X_HOME_TX,
    SVG_CONSTANTS.Y_B,
    -SVG_CONSTANTS.BOT_LIFT,
  );
  mainGroup.append(homeRing, homeIcon, homeVoltText, homePowText);

  rootSvg.append(mainGroup);

  // All 6 accessible interactive hit targets in outer viewBox space (matching SHIFT_Y = 6)
  const hitLayer = el('g', { class: 'uif-hit-layer' });
  const makeHit = (id: HitTargetId, cx: number, cy: number, r: number): SVGCircleElement => {
    const circle = el('circle', {
      cx,
      cy,
      r,
      role: 'button',
      tabindex: '0',
      'data-hit-target': id,
      class: 'uif-hit-target',
    });
    wireHitTarget(circle, id, onHit);
    hitLayer.append(circle);
    return circle;
  };

  const hitCircles: Record<HitTargetId, SVGCircleElement> = {
    solar: makeHit('solar', SVG_CONSTANTS.X_L, SVG_CONSTANTS.Y_T + SVG_CONSTANTS.SHIFT_Y, SVG_CONSTANTS.HIT_R_NODE),
    grid: makeHit('grid', SVG_CONSTANTS.X_R, SVG_CONSTANTS.Y_T + SVG_CONSTANTS.SHIFT_Y, SVG_CONSTANTS.HIT_R_NODE),
    battery: makeHit('battery', SVG_CONSTANTS.X_L, SVG_CONSTANTS.Y_B + SVG_CONSTANTS.SHIFT_Y, SVG_CONSTANTS.HIT_R_NODE),
    home: makeHit('home', SVG_CONSTANTS.X_R, SVG_CONSTANTS.Y_B + SVG_CONSTANTS.SHIFT_Y, SVG_CONSTANTS.HIT_R_NODE),
    inverter: makeHit('inverter', SVG_CONSTANTS.X_C, SVG_CONSTANTS.Y_C + SVG_CONSTANTS.SHIFT_Y, SVG_CONSTANTS.HIT_R_DC),
    alarm: makeHit('alarm', SVG_CONSTANTS.LINK_X, SVG_CONSTANTS.LINK_Y, SVG_CONSTANTS.HIT_R_LINK),
  };
  const alarmFocusRing = el('circle', {
    cx: SVG_CONSTANTS.LINK_X,
    cy: SVG_CONSTANTS.LINK_Y,
    r: SVG_CONSTANTS.LINK_FOCUS_R,
    'pointer-events': 'none',
    'aria-hidden': 'true',
    class: 'uif-alarm-focus-ring',
  });
  hitLayer.append(alarmFocusRing);
  rootSvg.append(hitLayer);

  return {
    uid,
    rootSvg,
    glowFilterId,
    channels,
    linkCircle,
    linkArcA,
    linkArcB,
    hubCircle,
    hubLabel,
    pvRing,
    pvIconGroup,
    pvVoltText,
    pvPowText,
    gridVoltText,
    gridPowText,
    batRing,
    batFillRect,
    batSocText,
    batVoltText,
    batPowText,
    homeVoltText,
    homePowText,
    hitCircles,
    alarmFocusRing,
  };
}

function setAttrIfChanged(node: SVGElement, attr: string, value: string): void {
  if (node.getAttribute(attr) !== value) {
    node.setAttribute(attr, value);
  }
}

function setTextIfChanged(node: SVGTextElement, value: string): void {
  if (node.textContent !== value) {
    node.textContent = value;
  }
}

function formatVoltageLabel(volts: number | null, naText: string): string {
  if (volts === null || !Number.isFinite(volts)) {
    return naText;
  }
  return `${volts.toFixed(1)} V`;
}

function resolveBatteryRingColor(vm: CardViewModel): string {
  if (vm.battery.socPercent !== null && vm.battery.socPercent <= 15) {
    return COLORS.BAT_LOW_SOC;
  }
  if (vm.battery.direction === 'charging') {
    return COLORS.BAT_CHARGE;
  }
  if (vm.battery.direction === 'discharging') {
    return COLORS.BAT_DISCHARGE;
  }
  return COLORS.BAT_IDLE;
}

/**
 * Patches ONLY changed attributes and text nodes onto the persistent SVG tree.
 */
export function applyViewModelToSvg(
  refs: PersistentSvgRefs,
  vm: CardViewModel,
  _map: ResolvedEntityMap | undefined,
  maxThroughputW: number,
  debugHit: boolean,
): void {
  const naText = t('card.not_available', vm.locale);
  const isAlarm = vm.alarm.liveAlarmActive === 'on';
  const showCenterline = vm.showFlowCenterline;
  const glowUrl = `url(#${refs.glowFilterId})`;

  // 1. Link / Alarm badge
  const linkColor = isAlarm ? COLORS.ALARM : COLORS.LINK_OK;
  setAttrIfChanged(refs.linkCircle, 'stroke', linkColor);
  setAttrIfChanged(refs.linkArcA, 'stroke', linkColor);
  setAttrIfChanged(refs.linkArcB, 'stroke', linkColor);
  refs.linkCircle.classList.toggle('is-alarm', isAlarm);
  refs.linkArcA.classList.toggle('is-alarm', isAlarm);
  refs.linkArcB.classList.toggle('is-alarm', isAlarm);

  // 2. Central Hub pulse metrics + mode text
  const dcStroke = isAlarm ? COLORS.ALARM : COLORS.DC_OK;
  setAttrIfChanged(refs.hubCircle, 'stroke', dcStroke);
  setTextIfChanged(
    refs.hubLabel,
    vm.supplyModeConfigured ? vm.supplyModeLabel : t('supply_mode.inverter', vm.locale),
  );

  const tDc = clamp(vm.totalThroughputW / Math.max(1, maxThroughputW), 0, 1);
  const dcDur = (2.8 - 1.6 * tDc).toFixed(2);
  const dcSwMin = (1.1 + 0.4 * tDc).toFixed(2);
  const dcSwMax = (1.2 + 1.8 * tDc).toFixed(2);
  const dcOpMin = (0.5 + 0.15 * tDc).toFixed(2);
  const dcOpMax = (0.85 + 0.15 * tDc).toFixed(2);
  refs.hubCircle.style.setProperty('--dc-dur', `${dcDur}s`);
  refs.hubCircle.style.setProperty('--dc-sw-min', dcSwMin);
  refs.hubCircle.style.setProperty('--dc-sw-max', dcSwMax);
  refs.hubCircle.style.setProperty('--dc-op-min', dcOpMin);
  refs.hubCircle.style.setProperty('--dc-op-max', dcOpMax);

  // 3. Battery color + SOC fill height & ramp
  const batColor = resolveBatteryRingColor(vm);
  const socColor = computeSocColor(vm.battery.socPercent);
  setAttrIfChanged(refs.batRing, 'stroke', batColor);

  const yTop = -7.0;
  const yBot = 7.3;
  const maxH = yBot - yTop;
  const socValid = vm.battery.socPercent !== null && Number.isFinite(vm.battery.socPercent);
  const socPct = socValid ? clamp(vm.battery.socPercent as number, 0, 100) : 0;
  const fillH = socValid ? maxH * (socPct / 100) : 0;
  const fillY = yBot - fillH;

  setAttrIfChanged(refs.batFillRect, 'y', fillY.toFixed(2));
  setAttrIfChanged(refs.batFillRect, 'height', fillH.toFixed(2));
  setAttrIfChanged(refs.batFillRect, 'fill', socValid ? batColor : COLORS.BAT_IDLE);
  refs.batFillRect.classList.toggle('is-active', vm.battery.active && socValid);
  setAttrIfChanged(refs.batSocText, 'fill', socValid ? socColor : COLORS.BAT_IDLE);
  setTextIfChanged(refs.batSocText, socValid ? `${Math.round(socPct)}%` : naText);

  // 4. Channel paths + centerline visibility
  const isBypass = vm.supplyMode === 'ats_bypass' || vm.supplyMode === 'internal_bypass';
  const showGridChannel = isBypass || vm.grid.active;

  const channelAppearance: Record<
    FlowChannelId,
    { visible: boolean; active: boolean; color: string }
  > = {
    pv: { visible: true, active: vm.solar.active, color: COLORS.PV },
    grid: { visible: showGridChannel, active: vm.grid.active, color: COLORS.GRID },
    battery: { visible: true, active: vm.battery.active, color: batColor },
    home: { visible: true, active: vm.home.active, color: COLORS.HOME },
  };

  for (const chId of ['pv', 'grid', 'battery', 'home'] as FlowChannelId[]) {
    const ch = refs.channels[chId];
    const spec = channelAppearance[chId];

    setAttrIfChanged(ch.outerStroke, 'display', spec.visible ? '' : 'none');

    // show_flow_centerline hides ONLY the thin inner stroke (2.8 width) while preserving outer channel & chevron motion path
    const showInner = spec.visible && showCenterline;
    setAttrIfChanged(ch.innerCenterline, 'display', showInner ? '' : 'none');
    if (showInner) {
      setAttrIfChanged(
        ch.innerCenterline,
        'stroke',
        spec.active ? spec.color : COLORS.CHANNEL_INACTIVE_HI,
      );
      setAttrIfChanged(ch.innerCenterline, 'opacity', spec.active ? '0.22' : '0.09');
    }
  }

  // 5. PV ring + icon + labels
  setAttrIfChanged(refs.pvRing, 'stroke', vm.solar.active ? COLORS.PV : COLORS.PV_INACTIVE_RING);
  refs.pvIconGroup.classList.toggle('is-active', vm.solar.active);
  setTextIfChanged(refs.pvVoltText, formatVoltageLabel(vm.solar.voltageV, naText));
  setTextIfChanged(refs.pvPowText, vm.solar.displayLabel);
  setAttrIfChanged(
    refs.pvPowText,
    'fill',
    vm.solar.active ? COLORS.PV : COLORS.LABEL_POWER_INACTIVE,
  );
  setAttrIfChanged(refs.pvPowText, 'filter', vm.solar.active ? glowUrl : 'none');

  // 6. Grid labels
  setTextIfChanged(refs.gridVoltText, formatVoltageLabel(vm.grid.voltageV, naText));
  setTextIfChanged(refs.gridPowText, vm.grid.displayLabel);
  setAttrIfChanged(
    refs.gridPowText,
    'fill',
    vm.grid.active ? COLORS.GRID : COLORS.LABEL_POWER_INACTIVE,
  );
  setAttrIfChanged(refs.gridPowText, 'filter', vm.grid.active ? glowUrl : 'none');

  // 7. Battery labels
  setTextIfChanged(refs.batVoltText, formatVoltageLabel(vm.battery.voltageV, naText));
  setTextIfChanged(refs.batPowText, vm.battery.displayLabel);
  setAttrIfChanged(
    refs.batPowText,
    'fill',
    vm.battery.active ? batColor : COLORS.LABEL_POWER_INACTIVE,
  );
  setAttrIfChanged(refs.batPowText, 'filter', vm.battery.active ? glowUrl : 'none');

  // 8. Home labels
  setTextIfChanged(refs.homeVoltText, formatVoltageLabel(vm.home.voltageV, naText));
  setTextIfChanged(refs.homePowText, vm.home.displayLabel);
  setAttrIfChanged(
    refs.homePowText,
    'fill',
    vm.home.active ? COLORS.HOME : COLORS.LABEL_POWER_INACTIVE,
  );
  setAttrIfChanged(refs.homePowText, 'filter', vm.home.active ? glowUrl : 'none');

  // 9. Accessible hit target labels & optional debug visibility
  const ariaMap: Record<HitTargetId, string> = {
    solar: `${t('nodes.solar', vm.locale)}: ${vm.solar.displayLabel}`,
    grid: `${t('nodes.grid', vm.locale)}: ${vm.grid.displayLabel}`,
    battery: `${t('nodes.battery', vm.locale)}: ${vm.battery.displayLabel}`,
    home: `${t('nodes.home', vm.locale)}: ${vm.home.displayLabel}`,
    inverter: vm.supplyModeConfigured
      ? `${t('nodes.inverter', vm.locale)}: ${vm.supplyModeLabel} (${vm.inverterStatusLabel})`
      : `${t('nodes.inverter', vm.locale)}: ${vm.inverterStatusLabel}`,
    alarm: `${t('nodes.alarm', vm.locale)}: ${vm.alarm.displayLabel}`,
  };
  for (const id of Object.keys(refs.hitCircles) as HitTargetId[]) {
    const c = refs.hitCircles[id];
    setAttrIfChanged(c, 'aria-label', ariaMap[id]);
    c.classList.toggle('is-debug', debugHit);
  }
}
