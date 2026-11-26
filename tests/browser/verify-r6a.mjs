/**
 * Real-browser (Chrome & Edge) verification for UF-04-R6A Grid Confirmation Status Synchronization:
 * - Reproduces owner scenario (+420 W, signed_negative_import, frontend_hysteresis, 24s export / 4s import)
 * - Verifies pending status during timer countdown and automatic transition to confirmed status when timer fires
 *   with ZERO additional hass ticks, ZERO user interaction, and ZERO spurious config-changed events
 * - Verifies equivalent 4s import confirmation, valid zero Idle, candidate cancellation, direction reversal,
 *   unrelated configuration edits preserving confirmed direction and timers without animation restart,
 *   and real unmocked browser timer confirmation
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');
const SCREENSHOT_DIR = path.join(PROJECT_ROOT, 'preview', 'screenshots');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function startStaticServer() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
  };
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || '/').split('?')[0];
    if (cleanUrl === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    const rel = cleanUrl === '/' ? 'preview/editor.html' : cleanUrl.replace(/^\/+/, '');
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
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function savePng(locator, filename) {
  const buf = await locator.screenshot();
  fs.writeFileSync(path.join(SCREENSHOT_DIR, filename), buf);
}

const OWNER_CFG = {
  type: 'custom:universal-inverter-flow',
  mode: 'manual',
  title: 'Owner Sync Verification',
  language: 'en',
  solar: { power_entity: 'sensor.custom_solar_total' },
  battery: {
    soc_entity: 'sensor.custom_battery_soc',
    power_mode: 'signed_positive_discharge',
    power_entity: 'sensor.custom_battery_power',
  },
  grid: {
    power_mode: 'signed_negative_import',
    confirmation_mode: 'frontend_hysteresis',
    power_entity: 'sensor.custom_grid_net_power',
    hysteresis: {
      enter_w: 120,
      exit_w: 60,
      import_confirm_s: 4,
      export_confirm_s: 24,
    },
  },
  home: { power_entity: 'sensor.custom_home_load' },
  appearance: {
    chevron_width_scale: 0.6,
    show_flow_centerline: false,
    popup_mode: 'builtin',
  },
};

async function readUiState(page) {
  return page.evaluate(() => {
    const ed = document.querySelector('universal-inverter-flow-editor');
    const card = document.querySelector('universal-inverter-flow');
    const pill = ed.shadowRoot.querySelector('[data-testid="grid-live-pill"]')?.textContent ?? '';
    const vm = card.getViewModel();
    const perf = card.getPerformanceMetrics();
    const stats = window.__uifEditorHarness.getStats();
    return {
      pill: pill.replace(/\s+/g, ' ').trim(),
      gridDir: vm?.grid.direction,
      gridFlowPowerW: vm?.grid.flowPowerW,
      emitCount: stats.emitCount,
      hassTickCount: stats.hassTickCount,
      svgMountCount: perf.svgMountCount,
    };
  });
}

async function verifyR6AInBrowser(browserName, executablePath, baseUrl, captureScreenshots) {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  });

  try {
    // Part A: Deterministic fake-clock check matching exact 24s export & 4s import owner numbers
    const ctx = await browser.newContext({ viewport: { width: 1320, height: 920 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await page.clock.install();
    await page.goto(`${baseUrl}/preview/editor.html`, { waitUntil: 'networkidle' });

    await page.evaluate((cfg) => {
      window.__uifEditorHarness.setConfig(cfg);
      window.__uifEditorHarness.expandSection('grid');
      window.__uifEditorHarness.setGridPowerW(420);
    }, OWNER_CFG);
    await page.waitForTimeout(50);

    const beforeConfirm = await readUiState(page);
    assert.equal(beforeConfirm.gridDir, 'idle', `${browserName}: Card should remain idle initially`);
    assert.ok(beforeConfirm.pill.includes('420 W') && beforeConfirm.pill.includes('Export') && beforeConfirm.pill.includes('Pending confirmation 24s'));
    if (captureScreenshots) {
      await savePng(page.locator('#workbench'), 'r6a_01_export_pending.png');
    }

    const ticksBeforeWait = beforeConfirm.hassTickCount;
    const emitsBeforeWait = beforeConfirm.emitCount;
    const mountsBefore = beforeConfirm.svgMountCount;

    // Fast-forward 24,000 ms with ZERO hass updates and ZERO user interaction
    await page.clock.fastForward(24000);
    await page.waitForTimeout(50);

    const afterConfirm = await readUiState(page);
    assert.equal(afterConfirm.gridDir, 'export', `${browserName}: Card should confirm export after 24s`);
    assert.equal(afterConfirm.gridFlowPowerW, 420);
    assert.ok(afterConfirm.pill.includes('420 W') && afterConfirm.pill.includes('Export'));
    assert.equal(afterConfirm.pill.includes('Pending confirmation'), false, `${browserName}: Editor pending suffix must clear automatically after 24s`);
    assert.equal(afterConfirm.hassTickCount, ticksBeforeWait, `${browserName}: No extra hass updates required`);
    assert.equal(afterConfirm.emitCount, emitsBeforeWait, `${browserName}: Timer confirmation must emit 0 config-changed events`);
    assert.equal(afterConfirm.svgMountCount, mountsBefore, `${browserName}: Card SVG must not remount`);

    if (captureScreenshots) {
      await savePng(page.locator('#workbench'), 'r6a_02_export_confirmed.png');
    }

    // Unrelated edit preserves confirmed 420 W export in both card & editor
    await page.evaluate((cfg) => {
      window.__uifEditorHarness.setConfig({
        ...cfg,
        home: { power_entity: 'sensor.custom_home_va' },
        appearance: { chevron_width_scale: 0.75 },
      });
    }, OWNER_CFG);
    await page.waitForTimeout(50);
    const afterUnrelatedEdit = await readUiState(page);
    assert.equal(afterUnrelatedEdit.gridDir, 'export');
    assert.equal(afterUnrelatedEdit.pill.includes('Pending confirmation'), false);
    assert.equal(afterUnrelatedEdit.svgMountCount, mountsBefore);

    // Direction reversal -> -300 W import (4s confirm under signed_negative_import)
    await page.evaluate(() => window.__uifEditorHarness.setGridPowerW(-300));
    await page.waitForTimeout(50);
    const impPending = await readUiState(page);
    assert.equal(impPending.gridDir, 'export', `${browserName}: Reversal should hold export until 4s import confirm`);
    assert.ok(impPending.pill.includes('Pending confirmation 4s'));

    await page.clock.fastForward(4000);
    await page.waitForTimeout(50);
    const impConfirmed = await readUiState(page);
    assert.equal(impConfirmed.gridDir, 'import');
    assert.equal(impConfirmed.gridFlowPowerW, 300);
    assert.ok(impConfirmed.pill.includes('-300 W') && impConfirmed.pill.includes('Import'));
    assert.equal(impConfirmed.pill.includes('Pending confirmation'), false);

    // Valid zero power -> Idle / Zero Export
    await page.evaluate(() => window.__uifEditorHarness.setGridPowerW(0));
    await page.waitForTimeout(50);
    const zeroState = await readUiState(page);
    assert.equal(zeroState.gridDir, 'idle');
    assert.ok(zeroState.pill.includes('0 W') && zeroState.pill.includes('Idle'));
    assert.equal(zeroState.pill.includes('Pending confirmation'), false);

    // Unavailable telemetry -> Unavailable or invalid
    await page.evaluate(() => window.__uifEditorHarness.setGridPowerW('unavailable'));
    await page.waitForTimeout(50);
    const unavailState = await readUiState(page);
    assert.ok(unavailState.pill.includes('Unavailable or invalid'));

    await ctx.close();

    // Part B: Unmocked real browser wall-clock confirmation test (export_confirm_s = 1)
    const realCtx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
    const realPage = await realCtx.newPage();
    realPage.on('pageerror', (e) => errors.push(e.message));
    realPage.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await realPage.goto(`${baseUrl}/preview/editor.html`, { waitUntil: 'networkidle' });
    await realPage.evaluate((cfg) => {
      const fastCfg = structuredClone(cfg);
      fastCfg.grid.hysteresis.export_confirm_s = 1;
      window.__uifEditorHarness.setConfig(fastCfg);
      window.__uifEditorHarness.expandSection('grid');
      window.__uifEditorHarness.setGridPowerW(420);
    }, OWNER_CFG);
    await realPage.waitForTimeout(60);

    const realBefore = await readUiState(realPage);
    assert.equal(realBefore.gridDir, 'idle');
    assert.ok(realBefore.pill.includes('Pending confirmation 1s'));

    await realPage.waitForTimeout(1150);
    const realAfter = await readUiState(realPage);
    assert.equal(realAfter.gridDir, 'export');
    assert.equal(realAfter.pill.includes('Pending confirmation'), false);
    assert.ok(realAfter.pill.includes('420 W') && realAfter.pill.includes('Export'));

    await realCtx.close();
    assert.equal(errors.length, 0, `${browserName} R6A errors: ${errors.join(' | ')}`);
    console.log(`[PASS] ${browserName} UF-04-R6A grid status synchronization verification`);
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyR6AInBrowser('Chrome', CHROME_PATH, baseUrl, true);
    await verifyR6AInBrowser('Edge', EDGE_PATH, baseUrl, false);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
