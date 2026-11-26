/**
 * Real-browser (Chrome & Edge) SVG geometric chevron alignment, lifecycle,
 * performance measurement, and 10-scenario visual screenshot verification suite.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');
const DIST_BUNDLE = path.join(PROJECT_ROOT, 'dist', 'universal-inverter-flow.js');
const SCREENSHOT_DIR = path.join(PROJECT_ROOT, 'preview', 'screenshots');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const CURVES = {
  pv: { p0: [22, 30], p1: [34, 38], p2: [40, 46], p3: [46, 52] },
  grid: { p0: [78, 30], p1: [66, 38], p2: [60, 46], p3: [54, 52] },
  battery: { p0: [22, 78], p1: [34, 70], p2: [40, 62], p3: [46, 58] },
  home: { p0: [54, 58], p1: [60, 62], p2: [66, 70], p3: [78, 78] },
};

// Minimal zero-dependency PNG decoder (supports standard 8-bit RGBA/RGB non-interlaced PNGs)
function decodePng(buffer) {
  const sig = buffer.subarray(0, 8);
  assert.equal(sig.toString('hex'), '89504e470d0a1a0a');
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idatChunks = [];
  while (offset < buffer.length) {
    const len = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buffer.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[pos++];
      const a = x >= bpp ? pixels[rowStart + x - bpp] : 0;
      const b = y > 0 ? pixels[rowStart - stride + x] : 0;
      const c = y > 0 && x >= bpp ? pixels[rowStart - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paeth(a, b, c)) & 0xff;
      pixels[rowStart + x] = recon;
    }
  }
  return { width, height, bpp, pixels };
}

function evalCubicAndTangent(def, t) {
  const mt = 1 - t;
  const x = mt ** 3 * def.p0[0] + 3 * mt ** 2 * t * def.p1[0] + 3 * mt * t ** 2 * def.p2[0] + t ** 3 * def.p3[0];
  const y = mt ** 3 * def.p0[1] + 3 * mt ** 2 * t * def.p1[1] + 3 * mt * t ** 2 * def.p2[1] + t ** 3 * def.p3[1];
  const dx = 3 * mt ** 2 * (def.p1[0] - def.p0[0]) + 6 * mt * t * (def.p2[0] - def.p1[0]) + 3 * t ** 2 * (def.p3[0] - def.p2[0]);
  const dy = 3 * mt ** 2 * (def.p1[1] - def.p0[1]) + 6 * mt * t * (def.p2[1] - def.p1[1]) + 3 * t ** 2 * (def.p3[1] - def.p2[1]);
  const len = Math.hypot(dx, dy);
  // SVG space includes SHIFT_Y = 6; unit normal is (-ty, tx)
  return { x, y: y + 6, nx: -dy / len, ny: dx / len };
}

/**
 * Measures perpendicular brightness-weighted centroid error in CSS px against
 * the exact analytical Bezier centerline from compositor screenshot pixels.
 */
function measureRasterCenterlineOffsetPx(pngBuffer, channelId, cardSizeCss, dpr) {
  const { width, bpp, pixels } = decodePng(pngBuffer);
  const def = CURVES[channelId];
  const curvePts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const pt = evalCubicAndTangent(def, t);
    curvePts.push({
      xPx: (pt.x / 100) * cardSizeCss * dpr,
      yPx: (pt.y / 100) * cardSizeCss * dpr,
      nx: pt.nx,
      ny: pt.ny,
      t,
    });
  }
  const minBx = Math.max(0, Math.floor(Math.min(...curvePts.map((c) => c.xPx)) - 14 * dpr));
  const maxBx = Math.min(width - 1, Math.ceil(Math.max(...curvePts.map((c) => c.xPx)) + 14 * dpr));
  const h = pixels.length / (width * bpp);
  const minBy = Math.max(0, Math.floor(Math.min(...curvePts.map((c) => c.yPx)) - 14 * dpr));
  const maxBy = Math.min(h - 1, Math.ceil(Math.max(...curvePts.map((c) => c.yPx)) + 14 * dpr));

  let sumWeightedOffset = 0;
  let sumWeight = 0;
  let pixelCount = 0;

  // Scan visible band strictly between node circle (r=10.6) and hub (r=14.0)
  const rNodePx = 11.2 * (cardSizeCss / 100) * dpr;
  const rHubPx = 14.6 * (cardSizeCss / 100) * dpr;
  const nodeCx = (def.p0[0] / 100) * cardSizeCss * dpr;
  const nodeCy = ((def.p0[1] + 6) / 100) * cardSizeCss * dpr;
  const hubCx = (50 / 100) * cardSizeCss * dpr;
  const hubCy = ((55 + 6) / 100) * cardSizeCss * dpr;

  for (let py = minBy; py <= maxBy; py++) {
    for (let px = minBx; px <= maxBx; px++) {
      const idx = (py * width + px) * bpp;
      const lum = Math.max(pixels[idx], pixels[idx + 1], pixels[idx + 2]);
      if (lum < 40) continue;

      const xC = px + 0.5;
      const yC = py + 0.5;
      if (Math.hypot(xC - nodeCx, yC - nodeCy) <= rNodePx) continue;
      if (Math.hypot(xC - hubCx, yC - hubCy) <= rHubPx) continue;

      let best = null;
      let bestDist2 = Infinity;
      for (const cp of curvePts) {
        const d2 = (xC - cp.xPx) ** 2 + (yC - cp.yPx) ** 2;
        if (d2 < bestDist2) {
          bestDist2 = d2;
          best = cp;
        }
      }
      if (!best || bestDist2 > (12 * dpr) ** 2) continue;

      const signedPerpCss = ((xC - best.xPx) * best.nx + (yC - best.yPx) * best.ny) / dpr;
      sumWeightedOffset += signedPerpCss * lum;
      sumWeight += lum;
      pixelCount += 1;
    }
  }

  assert.ok(pixelCount > 15, `Insufficient chevron pixels detected on ${channelId} (${pixelCount})`);
  return {
    offsetCssPx: Math.abs(sumWeightedOffset / sumWeight),
    pixelCount,
  };
}

function startStaticServer() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
  };
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    if (cleanUrl === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    const rel = cleanUrl === '/' ? 'preview/index.html' : cleanUrl.replace(/^\/+/, '');
    const full = path.resolve(PROJECT_ROOT, rel);
    if (!full.startsWith(PROJECT_ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function runBrowserSuite(browserName, executablePath, baseUrl, captureScreenshots) {
  console.error(`[${browserName}] launching browser...`);
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  });
  console.error(`[${browserName}] launched.`);
  const results = {
    browser: browserName,
    alignmentRecords: [],
    maxOffset420CssPx: 0,
    meanOffset420CssPx: 0,
    maxOffsetAllCssPx: 0,
    perfMetrics: null,
    checks: {},
  };

  try {
    // 1. Capture 10 comparison screenshots + verify visual DOM/interactive controls in standard context
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    if (captureScreenshots) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      const scenarios = [
        '01_pv_bat_charging_grid_idle_home',
        '02_pv_bat_discharging_grid_idle_home',
        '03_grid_import',
        '04_grid_export',
        '05_all_idle',
        '06_ats_bypass_mode',
        '07_unavailable_telemetry',
        '08_centerline_off_vs_on',
        '09_two_independent_instances',
        '10_mobile_sized_card',
        'r3a_01_width_compare_low_power',
        'r3a_02_width_compare_medium_power',
        'r3a_03_width_compare_high_power',
      ];
      for (const sc of scenarios) {
        if (sc === '10_mobile_sized_card') {
          await page.setViewportSize({ width: 390, height: 844 });
        } else if (sc.startsWith('r3a_')) {
          await page.setViewportSize({ width: 1780, height: 600 });
        } else {
          await page.setViewportSize({ width: 1280, height: 960 });
        }
        await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=${sc}`, { waitUntil: 'networkidle' });
        await page.evaluate(async () => {
          await document.fonts.ready;
          const cards = Array.from(document.querySelectorAll('universal-inverter-flow'));
          for (const c of cards) {
            await c.updateComplete;
            c.setAnimationPhaseForTest(0.35);
          }
        });
        await page.waitForTimeout(60);
        const box = page.locator('.capture-box');
        const shotBuf = await box.screenshot();
        fs.writeFileSync(path.join(SCREENSHOT_DIR, `${sc}.png`), shotBuf);
      }
      await page.setViewportSize({ width: 1280, height: 960 });
    }

    // 2. Functional, Lifecycle, Continuity & Performance checks
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=01_pv_bat_charging_grid_idle_home`, { waitUntil: 'networkidle' });
    const functional = await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      await card.updateComplete;

      // Verify 0 <textPath>
      const textPaths = card.shadowRoot.querySelectorAll('textPath').length;
      const hits = card.shadowRoot.querySelectorAll('[data-hit-target]').length;

      // Measure initial phase progression & live telemetry continuity (400W -> 1600W -> 3200W)
      const waitFrames = (ms) => new Promise((r) => setTimeout(r, ms));
      const p0 = card.getAnimatorMetrics().phases.battery;
      await waitFrames(180);
      const p1 = card.getAnimatorMetrics().phases.battery;
      const cloneHass = (batP, gridDir = 'idle', gridP = '0', pvP = '1420') => {
        const h = structuredClone(card.hass);
        h.states['sensor.uf_anenji_main_battery_power'].state = String(batP);
        h.states['sensor.uf_anenji_main_grid_flow_direction'].state = gridDir;
        h.states['sensor.uf_anenji_main_grid_flow_power'].state = String(gridP);
        h.states['sensor.uf_anenji_main_pv_power'].state = String(pvP);
        return h;
      };
      // Increase magnitude smoothly -> verify phase continues forward without resetting to 0
      card.hass = cloneHass(-2400);
      await card.updateComplete;
      const pAfterStep = card.getAnimatorMetrics().phases.battery;
      await waitFrames(120);
      const p2 = card.getAnimatorMetrics().phases.battery;
      const continuityOk = p1 !== p0 && pAfterStep >= Math.min(p1, 0.99) && (p2 !== pAfterStep);

      // Reverse direction check (charge -> discharge; grid import -> export)
      card.hass = cloneHass(1800, 'export', 1400);
      await card.updateComplete;
      card.setAnimationPhaseForTest(0.5);
      const expTransform = card.shadowRoot.querySelector('[data-channel-chevrons="grid"] path[display=""]').getAttribute('transform');
      card.hass = cloneHass(1800, 'import', 1400);
      await card.updateComplete;
      card.setAnimationPhaseForTest(0.5);
      const impTransform = card.shadowRoot.querySelector('[data-channel-chevrons="grid"] path[display=""]').getAttribute('transform');
      const degExp = Number(/rotate\(([-\d.]+)\)/.exec(expTransform)[1]);
      const degImp = Number(/rotate\(([-\d.]+)\)/.exec(impTransform)[1]);
      const reverseAngleDiff = Math.abs(Math.abs(degExp - degImp) - 180);

      // Unavailable telemetry suppression & recovery
      card.hass = cloneHass('unavailable', 'unavailable', 'unavailable', 'unavailable');
      await card.updateComplete;
      const pvHiddenWhenInvalid = card.shadowRoot.querySelector('[data-channel-chevrons="pv"]').getAttribute('display') === 'none';
      card.hass = cloneHass(-900, 'idle', '0', '1420');
      await card.updateComplete;
      const pvRestored = card.shadowRoot.querySelector('[data-channel-chevrons="pv"]').getAttribute('display') === '';

      // Centerline toggle check
      const innerOff = card.shadowRoot.querySelector('[data-channel-inner="pv"]').getAttribute('display');
      card.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: true } });
      await card.updateComplete;
      const innerOn = card.shadowRoot.querySelector('[data-channel-inner="pv"]').getAttribute('display');

      // Performance benchmark: 200 unrelated hass updates + 40 active updates
      const baseSnap = cloneHass(-900, 'idle', '0', '1420');
      for (let i = 0; i < 200; i++) {
        const h = structuredClone(baseSnap);
        h.states['sensor.unrelated_clock'] = { entity_id: 'sensor.unrelated_clock', state: String(i), attributes: {} };
        card.hass = h;
      }
      for (let i = 0; i < 40; i++) {
        card.hass = cloneHass(-900 - i, 'idle', '0', String(1400 + i));
      }
      await card.updateComplete;
      await waitFrames(150);
      const perf = card.getPerformanceMetrics();
      const animPerf = card.getAnimatorMetrics();

      // Disconnect & reconnect cleanup
      const parent = card.parentElement;
      card.remove();
      const stoppedAfterDisconnect = card.getAnimatorMetrics() === undefined;
      parent.appendChild(card);
      await card.updateComplete;
      await waitFrames(60);
      const restartedAfterReconnect = card.getAnimatorMetrics().running === true;

      return {
        textPaths,
        hits,
        continuityOk,
        reverseAngleDiff,
        pvHiddenWhenInvalid,
        pvRestored,
        innerOff,
        innerOn,
        perf,
        animPerf,
        stoppedAfterDisconnect,
        restartedAfterReconnect,
      };
    });

    assert.equal(errors.length, 0, `${browserName} console errors: ${errors.join('; ')}`);
    assert.equal(functional.textPaths, 0);
    assert.equal(functional.hits, 6);
    assert.equal(functional.continuityOk, true);
    assert.ok(functional.reverseAngleDiff < 1.0);
    assert.equal(functional.pvHiddenWhenInvalid, true);
    assert.equal(functional.pvRestored, true);
    assert.equal(functional.innerOff, 'none');
    assert.equal(functional.innerOn, '');
    assert.equal(functional.stoppedAfterDisconnect, true);
    assert.equal(functional.restartedAfterReconnect, true);

    results.checks.functionalAndContinuity = 'PASS';
    results.perfMetrics = {
      dirtySkipAvgMs: Number(functional.perf.dirtySkipAvgMs.toFixed(4)),
      activeUpdateAvgMs: Number(functional.perf.activeUpdateAvgMs.toFixed(4)),
      rafFrameCostMs: Number(functional.animPerf.lastFrameCostMs.toFixed(4)),
      svgMountCount: functional.perf.svgMountCount,
    };

    // 3. Off-screen IntersectionObserver suspension & resume check (same origin)
    await page.goto(`${baseUrl}/preview/index.html?headless=1`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      document.body.innerHTML = '<div style="height: 2200px">spacer</div><div id="mount"></div>';
      await customElements.whenDefined('universal-inverter-flow');
      const card = document.createElement('universal-inverter-flow');
      card.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main' });
      card.hass = {
        states: {
          'sensor.uf_anenji_main_pv_power': { entity_id: 'sensor.uf_anenji_main_pv_power', state: '1500', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_pv_voltage': { entity_id: 'sensor.uf_anenji_main_pv_voltage', state: '250', attributes: { unit_of_measurement: 'V' } },
          'sensor.uf_anenji_main_grid_import_power': { entity_id: 'sensor.uf_anenji_main_grid_import_power', state: '0', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_grid_export_power': { entity_id: 'sensor.uf_anenji_main_grid_export_power', state: '0', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_grid_flow_direction': { entity_id: 'sensor.uf_anenji_main_grid_flow_direction', state: 'idle' },
          'sensor.uf_anenji_main_grid_flow_power': { entity_id: 'sensor.uf_anenji_main_grid_flow_power', state: '0', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_battery_power': { entity_id: 'sensor.uf_anenji_main_battery_power', state: '-900', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_battery_voltage': { entity_id: 'sensor.uf_anenji_main_battery_voltage', state: '52', attributes: { unit_of_measurement: 'V' } },
          'sensor.uf_anenji_main_battery_soc': { entity_id: 'sensor.uf_anenji_main_battery_soc', state: '60', attributes: { unit_of_measurement: '%' } },
          'sensor.uf_anenji_main_home_power': { entity_id: 'sensor.uf_anenji_main_home_power', state: '400', attributes: { unit_of_measurement: 'W' } },
          'sensor.uf_anenji_main_ac_voltage': { entity_id: 'sensor.uf_anenji_main_ac_voltage', state: '120', attributes: { unit_of_measurement: 'V' } },
          'sensor.uf_anenji_main_supply_mode': { entity_id: 'sensor.uf_anenji_main_supply_mode', state: 'inverter' },
          'sensor.uf_anenji_main_inverter_status': { entity_id: 'sensor.uf_anenji_main_inverter_status', state: 'running' },
          'binary_sensor.uf_anenji_main_alarm_active': { entity_id: 'binary_sensor.uf_anenji_main_alarm_active', state: 'off' },
        },
      };
      document.getElementById('mount').appendChild(card);
      await card.updateComplete;
    });
    await page.waitForTimeout(80);
    const offscreenReason = await page.evaluate(() => document.querySelector('universal-inverter-flow').getAnimatorMetrics().suspendedReason);
    assert.equal(offscreenReason, 'offscreen');

    // Scroll into view -> verify resume without large jump
    await page.evaluate(() => document.querySelector('universal-inverter-flow').scrollIntoView());
    await page.waitForTimeout(100);
    const resumedState = await page.evaluate(() => {
      const m = document.querySelector('universal-inverter-flow').getAnimatorMetrics();
      return { running: m.running, reason: m.suspendedReason, pvPhase: m.phases.pv };
    });
    assert.equal(resumedState.running, true);
    assert.equal(resumedState.reason, 'none');
    assert.ok(resumedState.pvPhase < 0.25, 'Resume jumped abnormally far');
    results.checks.offscreenResume = 'PASS';

    // 4. Reduced motion check
    const rmCtx = await browser.newContext({ viewport: { width: 800, height: 800 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto(`${baseUrl}/preview/index.html?headless=1&scenario=01_pv_bat_charging_grid_idle_home`, { waitUntil: 'networkidle' });
    await rmPage.waitForTimeout(80);
    const rmState = await rmPage.evaluate(() => {
      const c = document.querySelector('universal-inverter-flow');
      const m = c.getAnimatorMetrics();
      const pvVisible = c.shadowRoot.querySelector('[data-channel-chevrons="pv"]').getAttribute('display') === '';
      return { running: m.running, reason: m.suspendedReason, reducedMotion: m.reducedMotion, pvVisible };
    });
    assert.equal(rmState.running, false);
    assert.equal(rmState.reducedMotion, true);
    assert.equal(rmState.reason, 'reduced_motion');
    assert.equal(rmState.pvVisible, true);
    results.checks.reducedMotion = 'PASS';
    await rmCtx.close();

    // 5. Real compositor pixel centerline deviation matrix across channels, directions, power, phase, sizes, DPRs
    const measureVectors = [];
    // Primary 420px matrix: all 6 directional flows x phases x power levels
    const dirs = [
      { channel: 'pv', label: 'pv_fwd', bat: 0, gridDir: 'idle', gridP: 0, pvP: 900, homeP: 0 },
      { channel: 'grid', label: 'grid_import', bat: 0, gridDir: 'import', gridP: 900, pvP: 0, homeP: 0 },
      { channel: 'grid', label: 'grid_export', bat: 0, gridDir: 'export', gridP: 900, pvP: 0, homeP: 0 },
      { channel: 'battery', label: 'bat_discharge', bat: 900, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 0 },
      { channel: 'battery', label: 'bat_charge', bat: -900, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 0 },
      { channel: 'home', label: 'home_fwd', bat: 0, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 900 },
    ];
    for (const d of dirs) {
      for (const phase of [0.0, 0.25, 0.5, 0.75]) {
        measureVectors.push({ ...d, watts: 900, phase, size: 420, dpr: 1 });
      }
    }
    for (const watts of [40, 250, 1600, 3200, 4500]) {
      measureVectors.push({ channel: 'battery', label: 'bat_charge', bat: -watts, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 0, watts, phase: 0.35, size: 420, dpr: 1, widthScale: 0.7 });
      measureVectors.push({ channel: 'grid', label: 'grid_export', bat: 0, gridDir: 'export', gridP: watts, pvP: 0, homeP: 0, watts, phase: 0.35, size: 420, dpr: 1, widthScale: 0.7 });
    }
    for (const widthScale of [0.6, 0.8, 1.0]) {
      measureVectors.push({ channel: 'battery', label: `bat_charge_w${Math.round(widthScale * 100)}`, bat: -900, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 0, watts: 900, phase: 0.35, size: 420, dpr: 1, widthScale });
      measureVectors.push({ channel: 'grid', label: `grid_export_w${Math.round(widthScale * 100)}`, bat: 0, gridDir: 'export', gridP: 900, pvP: 0, homeP: 0, watts: 900, phase: 0.35, size: 420, dpr: 1, widthScale });
    }
    for (const [size, dpr] of [[320, 1], [520, 1], [420, 2]]) {
      measureVectors.push({ channel: 'battery', label: 'bat_charge', bat: -1200, gridDir: 'idle', gridP: 0, pvP: 0, homeP: 0, watts: 1200, phase: 0.4, size, dpr, widthScale: 0.7 });
    }

    for (const dpr of [1, 2]) {
      console.error(`[${browserName}] starting alignment matrix dpr=${dpr}...`);
      const mCtx = await browser.newContext({ viewport: { width: 700, height: 700 }, deviceScaleFactor: dpr });
      const mPage = await mCtx.newPage();
      await mPage.goto(`${baseUrl}/preview/index.html?headless=1`, { waitUntil: 'networkidle' });
      await mPage.evaluate(async () => {
        document.body.style.cssText = 'margin:0;padding:0;background:#000';
        document.body.innerHTML = '<div id="host"></div>';
        await customElements.whenDefined('universal-inverter-flow');
        const card = document.createElement('universal-inverter-flow');
        card.setConfig({ type: 'custom:universal-inverter-flow', mode: 'adapter', adapter_instance: 'uf_anenji_main', appearance: { show_flow_centerline: false } });
        document.getElementById('host').appendChild(card);
        // Hide non-chevron SVG layers purely inside isolated measurement harness so only bright chevrons contribute to centroid
        const style = document.createElement('style');
        style.textContent = `
          ha-card { background: #000000 !important; box-shadow: none !important; border-radius: 0 !important; max-width: none !important; }
          svg g > circle, svg g > path[data-channel-outer], svg g > path[data-channel-inner], svg text, svg g.uif-pv-icon, svg > g:first-of-type, svg > g > g:not(.uif-chevron-layer) {
            opacity: 0 !important;
          }
          g[data-channel-chevrons] { opacity: 1 !important; }
          g[data-channel-chevrons] path { fill: #ffffff !important; stroke: none !important; filter: none !important; }
        `;
        card.shadowRoot.appendChild(style);
      });

      for (const vec of measureVectors.filter((v) => v.dpr === dpr)) {
        await mPage.evaluate((v) => {
          const card = document.querySelector('universal-inverter-flow');
          card.setConfig({
            type: 'custom:universal-inverter-flow',
            mode: 'adapter',
            adapter_instance: 'uf_anenji_main',
            appearance: { show_flow_centerline: false, chevron_width_scale: v.widthScale ?? 0.7 },
          });
          card.style.width = `${v.size}px`;
          card.style.height = `${v.size}px`;
          const hc = card.shadowRoot.querySelector('ha-card');
          hc.style.width = `${v.size}px`;
          hc.style.height = `${v.size}px`;
          const valFor = (ch, val) => (ch === 'pv' ? val : ch === 'bat' ? val : ch === 'grid' ? val : val);
          card.hass = {
            states: {
              'sensor.uf_anenji_main_pv_power': { entity_id: 'sensor.uf_anenji_main_pv_power', state: String(v.channel === 'pv' ? v.watts : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_pv_voltage': { entity_id: 'sensor.uf_anenji_main_pv_voltage', state: '200', attributes: { unit_of_measurement: 'V' } },
              'sensor.uf_anenji_main_grid_import_power': { entity_id: 'sensor.uf_anenji_main_grid_import_power', state: String(v.gridDir === 'import' ? v.watts : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_grid_export_power': { entity_id: 'sensor.uf_anenji_main_grid_export_power', state: String(v.gridDir === 'export' ? v.watts : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_grid_flow_direction': { entity_id: 'sensor.uf_anenji_main_grid_flow_direction', state: v.channel === 'grid' ? v.gridDir : 'idle' },
              'sensor.uf_anenji_main_grid_flow_power': { entity_id: 'sensor.uf_anenji_main_grid_flow_power', state: String(v.channel === 'grid' ? v.watts : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_battery_power': { entity_id: 'sensor.uf_anenji_main_battery_power', state: String(v.channel === 'battery' ? v.bat : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_battery_voltage': { entity_id: 'sensor.uf_anenji_main_battery_voltage', state: '52', attributes: { unit_of_measurement: 'V' } },
              'sensor.uf_anenji_main_battery_soc': { entity_id: 'sensor.uf_anenji_main_battery_soc', state: '50', attributes: { unit_of_measurement: '%' } },
              'sensor.uf_anenji_main_home_power': { entity_id: 'sensor.uf_anenji_main_home_power', state: String(v.channel === 'home' ? v.watts : 0), attributes: { unit_of_measurement: 'W' } },
              'sensor.uf_anenji_main_ac_voltage': { entity_id: 'sensor.uf_anenji_main_ac_voltage', state: '120', attributes: { unit_of_measurement: 'V' } },
              'sensor.uf_anenji_main_supply_mode': { entity_id: 'sensor.uf_anenji_main_supply_mode', state: 'inverter' },
              'sensor.uf_anenji_main_inverter_status': { entity_id: 'sensor.uf_anenji_main_inverter_status', state: 'running' },
              'binary_sensor.uf_anenji_main_alarm_active': { entity_id: 'binary_sensor.uf_anenji_main_alarm_active', state: 'off' },
            },
          };
          void valFor;
          return card.updateComplete.then(() => {
            card.setAnimationPhaseForTest(v.phase);
          });
        }, vec);

        const buf = await mPage.locator('#host').screenshot({ type: 'png', animations: 'disabled' });
        const m = measureRasterCenterlineOffsetPx(buf, vec.channel, vec.size, vec.dpr);
        results.alignmentRecords.push({
          label: vec.label,
          watts: vec.watts,
          phase: vec.phase,
          size: vec.size,
          dpr: vec.dpr,
          offsetCssPx: Number(m.offsetCssPx.toFixed(4)),
          pixelCount: m.pixelCount,
        });
      }
      await mCtx.close();
    }

    const r420 = results.alignmentRecords.filter((r) => r.size === 420 && r.dpr === 1);
    results.maxOffset420CssPx = Number(Math.max(...r420.map((r) => r.offsetCssPx)).toFixed(4));
    results.meanOffset420CssPx = Number(
      (r420.reduce((acc, r) => acc + r.offsetCssPx, 0) / r420.length).toFixed(4),
    );
    results.maxOffsetAllCssPx = Number(
      Math.max(...results.alignmentRecords.map((r) => r.offsetCssPx)).toFixed(4),
    );

    await ctx.close();
  } finally {
    await browser.close();
  }

  return results;
}

async function main() {
  assert.ok(fs.existsSync(DIST_BUNDLE), `Missing bundle at ${DIST_BUNDLE}`);
  const { server, baseUrl } = await startStaticServer();
  try {
    const chromeRes = await runBrowserSuite('Chrome', CHROME_PATH, baseUrl, true);
    const edgeRes = await runBrowserSuite('Edge', EDGE_PATH, baseUrl, false);

    console.log(JSON.stringify({
      chrome: {
        checks: chromeRes.checks,
        perfMetrics: chromeRes.perfMetrics,
        maxOffset420CssPx: chromeRes.maxOffset420CssPx,
        meanOffset420CssPx: chromeRes.meanOffset420CssPx,
        maxOffsetAllCssPx: chromeRes.maxOffsetAllCssPx,
        vectorCount: chromeRes.alignmentRecords.length,
        alignmentRecords: chromeRes.alignmentRecords,
      },
      edge: {
        checks: edgeRes.checks,
        perfMetrics: edgeRes.perfMetrics,
        maxOffset420CssPx: edgeRes.maxOffset420CssPx,
        meanOffset420CssPx: edgeRes.meanOffset420CssPx,
        maxOffsetAllCssPx: edgeRes.maxOffsetAllCssPx,
        vectorCount: edgeRes.alignmentRecords.length,
      },
    }, null, 2));

    assert.ok(chromeRes.maxOffset420CssPx <= 0.25, `Chrome 420px offset ${chromeRes.maxOffset420CssPx} > 0.25`);
    assert.ok(edgeRes.maxOffset420CssPx <= 0.25, `Edge 420px offset ${edgeRes.maxOffset420CssPx} > 0.25`);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
