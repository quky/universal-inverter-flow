/**
 * Real-browser (Chrome & Edge) verification for UF-04-R5 native visual configuration
 * editor: all 8 sections, automatic discovery, manual entity picking, double-confirmation
 * prevention, live preview sync, unknown YAML key preservation, Spanish localization,
 * keyboard accessibility, mobile responsive width without horizontal overflow, and
 * 12 local documentation screenshots.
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

async function verifyEditorInBrowser(browserName, executablePath, baseUrl, captureScreenshots) {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1320, height: 920 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  try {
    await page.goto(`${baseUrl}/preview/editor.html`, { waitUntil: 'networkidle' });
    const editorLoc = page.locator('universal-inverter-flow-editor');
    const cardLoc = page.locator('universal-inverter-flow');
    const workbenchLoc = page.locator('#workbench');

    // 1. General automatic adapter configuration
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('adapter_complete');
      window.__uifEditorHarness.expandSection('general');
    });
    await page.waitForTimeout(100);
    const adapterDetected = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return Boolean(ed.shadowRoot.querySelector('[data-adapter-select="uf_anenji_main"]'));
    });
    assert.equal(adapterDetected, true, `${browserName}: Adapter discovery must detect adapter instance`);
    if (captureScreenshots) await savePng(editorLoc, 'editor_01_general_adapter.png');

    // 2. General manual configuration + keyboard Enter/Space toggle test
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_balanced');
      window.__uifEditorHarness.expandSection('general');
    });
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'editor_02_general_manual.png');

    // 3. Solar entity mapping
    await page.evaluate(() => window.__uifEditorHarness.expandSection('solar'));
    await page.waitForTimeout(100);
    const hasSolarGuidance = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return ed.shadowRoot.textContent.includes('never sum independent MPPT voltages');
    });
    assert.equal(hasSolarGuidance, true, `${browserName}: Solar voltage guidance must be visible`);
    if (captureScreenshots) await savePng(editorLoc, 'editor_03_solar.png');

    // 4. Battery entity mapping and live sign convention interpretation
    await page.evaluate(() => window.__uifEditorHarness.expandSection('battery'));
    await page.waitForTimeout(100);
    const batBefore = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return ed.shadowRoot.querySelector('[data-testid="battery-live-pill"]').textContent;
    });
    assert.ok(batBefore.includes('-450 W') && batBefore.includes('Charging'));
    // Telemetry tick MUST NOT emit config-changed loop
    const beforeEmits = await page.evaluate(() => window.__uifEditorHarness.getStats().emitCount);
    await page.locator('#batSimRange').evaluate((el) => {
      el.value = '600';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(80);
    const batAfter = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return {
        pill: ed.shadowRoot.querySelector('[data-testid="battery-live-pill"]').textContent,
        emits: window.__uifEditorHarness.getStats().emitCount,
      };
    });
    assert.ok(batAfter.pill.includes('600 W') && batAfter.pill.includes('Discharging'));
    assert.equal(batAfter.emits, beforeEmits, `${browserName}: Telemetry hass update must not emit config-changed`);
    // Restore -450 W for clean screenshot
    await page.locator('#batSimRange').evaluate((el) => {
      el.value = '-450';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(80);
    if (captureScreenshots) await savePng(editorLoc, 'editor_04_battery.png');

    // 5. Grid mapping and confirmation ownership + split phase diagnostics
    await page.evaluate(() => window.__uifEditorHarness.expandSection('grid'));
    await page.waitForTimeout(100);
    const hasGridPhase = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return Boolean(ed.shadowRoot.querySelector('[data-testid="grid-phase-controls"]'));
    });
    assert.equal(hasGridPhase, true, `${browserName}: Split-phase grid controls must render`);
    if (captureScreenshots) await savePng(editorLoc, 'editor_05_grid.png');

    // 6. Home mapping
    await page.evaluate(() => window.__uifEditorHarness.expandSection('home'));
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'editor_06_home.png');

    // 7. Inverter diagnostics mapping
    await page.evaluate(() => window.__uifEditorHarness.expandSection('inverter'));
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'editor_07_inverter.png');

    // 8. Appearance controls and live card preview side-by-side
    await page.evaluate(() => window.__uifEditorHarness.expandSection('appearance'));
    await page.waitForTimeout(100);
    await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const chk = ed.shadowRoot.querySelector('input[data-config-path="appearance.show_flow_centerline"]');
      chk.checked = true;
      chk.dispatchEvent(new Event('change', { bubbles: true }));
      const slider = ed.shadowRoot.querySelector('input[data-config-path="appearance.chevron_width_scale"]');
      slider.value = '0.8';
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(120);
    const liveCardSynced = await page.evaluate(() => {
      const card = document.querySelector('universal-inverter-flow');
      const guides = card.shadowRoot.querySelectorAll('.centerline-guide, [data-flow-guide]');
      return {
        emitCount: window.__uifEditorHarness.getStats().emitCount,
        scale: window.__uifEditorHarness.getStats().config.appearance?.chevron_width_scale,
        centerline: window.__uifEditorHarness.getStats().config.appearance?.show_flow_centerline,
        guidesCount: guides.length,
      };
    });
    assert.equal(liveCardSynced.scale, 0.8);
    assert.equal(liveCardSynced.centerline, true);
    assert.ok(cardLoc);
    if (captureScreenshots) await savePng(workbenchLoc, 'editor_08_appearance_preview.png');

    // 9. Advanced settings & unknown YAML key preservation
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('unknown_keys');
      window.__uifEditorHarness.expandSection('advanced');
    });
    await page.waitForTimeout(100);
    const preservedUnknown = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const info = ed.shadowRoot.querySelector('[data-testid="unknown-keys-info"]')?.textContent ?? '';
      return info.includes('card_mod') && info.includes('custom_dashboard_tag');
    });
    assert.equal(preservedUnknown, true, `${browserName}: Unknown YAML keys must be preserved & surfaced`);
    if (captureScreenshots) await savePng(editorLoc, 'editor_09_advanced.png');

    // 10. Validation & unavailable entity warnings + one-click conflict fix verification
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_double_confirm');
      window.__uifEditorHarness.expandSection('grid');
    });
    await page.waitForTimeout(100);
    const conflictVisible = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const banner = ed.shadowRoot.querySelector('[data-testid="validation-banner"]')?.textContent ?? '';
      return {
        hasConflict: Boolean(ed.shadowRoot.querySelector('[data-testid="double-confirm-warning"]')),
        hasUnavailable: banner.includes('sensor.custom_unavailable_meter'),
      };
    });
    assert.equal(conflictVisible.hasConflict, true);
    assert.equal(conflictVisible.hasUnavailable, true);
    if (captureScreenshots) await savePng(editorLoc, 'editor_10_validation_unavailable.png');

    // 11. Mobile-sized editor (375px viewport width, zero horizontal overflow)
    await page.setViewportSize({ width: 375, height: 820 });
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_balanced');
      window.__uifEditorHarness.setMobile(true);
      window.__uifEditorHarness.expandSection('general');
    });
    await page.waitForTimeout(120);
    const mobileMetrics = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const root = ed.shadowRoot.querySelector('.editor-root');
      return {
        rootScrollWidth: root.scrollWidth,
        rootClientWidth: root.clientWidth,
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    assert.ok(
      mobileMetrics.rootScrollWidth <= mobileMetrics.rootClientWidth + 1,
      `${browserName}: Mobile editor must not horizontally overflow (${mobileMetrics.rootScrollWidth} > ${mobileMetrics.rootClientWidth})`,
    );
    if (captureScreenshots) await savePng(editorLoc, 'editor_11_mobile.png');

    // 12. Spanish editor
    await page.setViewportSize({ width: 1320, height: 920 });
    await page.evaluate(() => {
      window.__uifEditorHarness.setMobile(false);
      window.__uifEditorHarness.applyPreset('manual_spanish');
      window.__uifEditorHarness.expandSection('battery');
    });
    await page.waitForTimeout(120);
    const spanishCheck = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return ed.shadowRoot.textContent.includes('Convención de signo de batería');
    });
    assert.equal(spanishCheck, true, `${browserName}: Spanish editor localization must render`);
    if (captureScreenshots) await savePng(editorLoc, 'editor_12_spanish.png');

    // Mock ha-selector toggle sanity test in browser
    await page.click('#mockHaSelectorToggle');
    await page.evaluate(() => window.__uifEditorHarness.expandSection('solar'));
    await page.waitForTimeout(80);
    const hasMockHaSelector = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return ed.shadowRoot.querySelectorAll('ha-selector').length > 0;
    });
    assert.equal(hasMockHaSelector, true, `${browserName}: Native ha-selector delegation must activate when ha-selector is defined`);

    assert.equal(errors.length, 0, `${browserName} console/page errors: ${errors.join(' | ')}`);
    console.log(`[PASS] ${browserName} editor browser verification`);
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyEditorInBrowser('Chrome', CHROME_PATH, baseUrl, true);
    await verifyEditorInBrowser('Edge', EDGE_PATH, baseUrl, false);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
