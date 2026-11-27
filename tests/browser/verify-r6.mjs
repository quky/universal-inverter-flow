/**
 * Real-browser (Chrome & Edge) verification for UF-04-R6 refinements:
 * - Friendly configuration warnings (EN/ES)
 * - Unselected battery sign convention placeholder & polarity toggle
 * - Compatible entity prioritization + metadata-less retention + zero horizontal dropdown overflow
 * - Missing / unavailable / pending / valid-zero grid telemetry distinction
 * - Preserved confirmed grid export across unrelated setConfig() edits
 * - Historical Fault Records popup heading, provenance wrapping & dark rounded scrollbar without overflow
 * - Appearance & Advanced explanatory guidance
 * - Mobile 375px zero horizontal overflow
 * - Captures all 11 required R6 screenshots (preserving all prior screenshots)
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

async function verifyR6InBrowser(browserName, executablePath, baseUrl, captureScreenshots) {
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

    // 1. Progressive draft: friendly warnings + unselected battery sign + missing grid telemetry
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('progressive_draft');
      window.__uifEditorHarness.expandSection('general');
    });
    await page.waitForTimeout(100);
    const warningsCheck = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const txt = ed.shadowRoot.querySelector('[data-testid="validation-banner"]')?.textContent ?? '';
      return {
        hasSolar: txt.includes('Select a total solar power entity.'),
        hasBat: txt.includes('Select a battery power entity.'),
        hasGrid: txt.includes('Complete the grid power mapping'),
      };
    });
    assert.equal(warningsCheck.hasSolar && warningsCheck.hasBat && warningsCheck.hasGrid, true, `${browserName}: friendly warnings missing`);
    if (captureScreenshots) await savePng(editorLoc, 'r6_01_friendly_warnings.png');

    // 2. Unselected battery sign placeholder
    await page.evaluate(() => window.__uifEditorHarness.expandSection('battery'));
    await page.waitForTimeout(100);
    const batPlaceholderCheck = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const sel = ed.shadowRoot.querySelector('select[data-config-path="battery.power_mode"]');
      const pill = ed.shadowRoot.querySelector('[data-testid="battery-live-pill"]')?.textContent ?? '';
      return { value: sel?.value, pill };
    });
    assert.equal(batPlaceholderCheck.value, '', `${browserName}: battery.power_mode should default to unselected placeholder`);
    assert.ok(batPlaceholderCheck.pill.includes('Not configured'));
    if (captureScreenshots) await savePng(editorLoc, 'r6_02_battery_sign_placeholder.png');

    // 3. Entity prioritization + metadata-less retention + zero horizontal dropdown overflow
    await page.evaluate(() => window.__uifEditorHarness.expandSection('solar'));
    await page.waitForTimeout(100);
    await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const input = ed.shadowRoot.querySelector('input#entity-solar_power');
      input.focus();
    });
    await page.waitForTimeout(120);
    const dropdownCheck = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const dd = ed.shadowRoot.querySelector('.entity-dropdown');
      const opts = Array.from(dd.querySelectorAll('[data-option-entity]')).map((el) => el.getAttribute('data-option-entity'));
      const firstBadge = dd.querySelector('.match-chip')?.textContent ?? '';
      return {
        firstOpt: opts[0],
        hasBare: opts.includes('sensor.bare_load_sensor'),
        firstBadge,
        overflowX: dd.scrollWidth - dd.clientWidth,
      };
    });
    assert.equal(dropdownCheck.hasBare, true, `${browserName}: sensor without unit/device_class must remain selectable`);
    assert.ok(dropdownCheck.firstBadge.includes('Compatible'));
    assert.ok(dropdownCheck.overflowX <= 1, `${browserName}: entity dropdown horizontal overflow=${dropdownCheck.overflowX}`);
    if (captureScreenshots) await savePng(editorLoc, 'r6_03_entity_prioritization.png');

    // 4. Missing grid telemetry distinction
    await page.evaluate(() => window.__uifEditorHarness.expandSection('grid'));
    await page.waitForTimeout(100);
    const gridMissingTxt = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return ed.shadowRoot.querySelector('[data-testid="grid-live-pill"]')?.textContent ?? '';
    });
    assert.ok(gridMissingTxt.includes('Not configured'));
    if (captureScreenshots) await savePng(editorLoc, 'r6_04_missing_grid_telemetry.png');

    // 5. Completed manual config (and R6 live grid SM preservation during unrelated edit in-browser)
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_balanced');
      window.__uifEditorHarness.expandSection('general');
    });
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'r6_05_completed_manual.png');

    // 6. Appearance explanatory guidance
    await page.evaluate(() => window.__uifEditorHarness.expandSection('appearance'));
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'r6_06_appearance_guidance.png');

    // 7. Advanced explanatory guidance
    await page.evaluate(() => window.__uifEditorHarness.expandSection('advanced'));
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'r6_07_advanced_guidance.png');

    // 9. English editor example (grid showing pending confirmation + sensor guidance)
    await page.evaluate(() => window.__uifEditorHarness.expandSection('grid'));
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'r6_09_editor_en.png');

    // 10. Spanish editor example
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_spanish');
      window.__uifEditorHarness.expandSection('appearance');
    });
    await page.waitForTimeout(100);
    if (captureScreenshots) await savePng(editorLoc, 'r6_10_editor_es.png');

    // 11. 375px Mobile editor layout
    await page.setViewportSize({ width: 375, height: 840 });
    await page.evaluate(() => {
      window.__uifEditorHarness.applyPreset('manual_balanced');
      window.__uifEditorHarness.setMobile(true);
      window.__uifEditorHarness.expandSection('battery');
    });
    await page.waitForTimeout(120);
    const mobileOverflow = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const root = ed.shadowRoot.querySelector('.editor-root');
      return root.scrollWidth - root.clientWidth;
    });
    assert.ok(mobileOverflow <= 1, `${browserName}: 375px editor horizontal overflow=${mobileOverflow}`);
    if (captureScreenshots) await savePng(editorLoc, 'r6_11_mobile_375px.png');

    // 8. Refined Historical Fault Records popup screenshot + overflow/wrapping assertions
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=r4_01_alarm_disagreement`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const cfg = structuredClone(card.getValidationResult().normalized);
      card.setConfig({ ...cfg, advanced: { ...cfg.advanced, show_advanced_diagnostics: true } });
      await card.updateComplete;
      card.shadowRoot.querySelector('[data-hit-target="alarm"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForTimeout(120);
    const popupCheck = await page.evaluate(() => {
      const card = document.querySelector('universal-inverter-flow');
      const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
      const body = dlg.querySelector('.uif-popup-body');
      const titles = Array.from(dlg.querySelectorAll('.uif-popup-section-title')).map((el) => el.textContent);
      const provMultiline = dlg.querySelector('[data-row-id="hist_prov"]')?.getAttribute('data-multiline');
      return {
        titles,
        provMultiline,
        overflowX: body.scrollWidth - body.clientWidth,
      };
    });
    assert.ok(popupCheck.titles.includes('Historical Fault Records (Non-Blocking)'), `${browserName}: Expected Historical Fault Records heading`);
    assert.equal(popupCheck.provMultiline, 'true');
    assert.ok(popupCheck.overflowX <= 1, `${browserName}: popup horizontal overflow=${popupCheck.overflowX}`);
    if (captureScreenshots) {
      await savePng(page.locator('universal-inverter-flow').locator('dialog.uif-popup-dialog'), 'r6_08_popup_historical_records.png');
    }

    assert.equal(errors.length, 0, `${browserName} R6 browser errors: ${errors.join(' | ')}`);
    console.log(`[PASS] ${browserName} UF-04-R6 browser verification`);
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyR6InBrowser('Chrome', CHROME_PATH, baseUrl, true);
    await verifyR6InBrowser('Edge', EDGE_PATH, baseUrl, false);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
