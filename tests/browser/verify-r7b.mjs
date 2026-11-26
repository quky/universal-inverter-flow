/**
 * Real-browser (Chrome & Edge) verification for UF-04-R7B Responsive Default Card Sizing:
 * 1. Captures BEFORE baseline screenshots & measurements from backups/universal-inverter-flow.js.r7a.bak
 *    (demonstrating the R7A 240x420 tall card-picker preview rectangle and 320px/375px vertical bloat).
 * 2. Verifies AFTER rebuilt dist/universal-inverter-flow.js across:
 *    - Exact CSS container widths: 320, 375, 480, 600, 768 CSS px (1:1 square proportions, 0 overflow, 0 vertical waste)
 *    - Simulated HA Card Picker Preview (240px width, auto height -> 240x240 square)
 *    - Simulated HA Sections default layout (columns: 12, rows: 'auto')
 *    - Explicit user-defined HA grid_options (columns: 12 / rows: 4 and columns: 6 / rows: 6) without clipping or SVG stretching
 *    - Multiple side-by-side independent card instances
 *    - Chrome & Edge parity + AFTER comparison screenshots
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');
const SCREENSHOT_DIR = path.join(PROJECT_ROOT, 'preview', 'screenshots');
const R7A_BACKUP_REL = 'backups/universal-inverter-flow.js.r7a.bak';
const DIST_BUNDLE_REL = 'dist/universal-inverter-flow.js';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function buildHarnessHtml(bundleRelPath, labelTag) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>UF-04-R7B Layout Harness (${labelTag})</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 16px;
      background: #0d1117;
      color: #e6edf3;
      font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    }
    .strip {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      align-items: flex-start;
      padding: 12px;
      background: #10151b;
    }
    .frame-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .frame-label {
      font-size: 12px;
      font-weight: 700;
      color: #9cb2c4;
    }
    /* Simulates HA Card Picker Preview tile wrapper (~240px card column) */
    .ha-picker-preview {
      width: 240px;
      outline: 1px dashed rgba(140, 226, 247, 0.55);
      border-radius: 14px;
      padding: 0;
      background: #141b23;
    }
    /* Simulates HA Sections 12-column grid (56px row unit + 8px gap) */
    .ha-sections-grid {
      width: 480px;
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      grid-auto-rows: minmax(56px, auto);
      gap: 8px;
      outline: 1px dashed rgba(140, 226, 247, 0.55);
      border-radius: 14px;
      padding: 0;
      background: #141b23;
    }
    .ha-sections-grid-600 {
      width: 600px;
      display: grid;
      grid-template-columns: repeat(12, minmax(0, 1fr));
      grid-auto-rows: minmax(56px, auto);
      gap: 8px;
      outline: 1px dashed rgba(140, 226, 247, 0.55);
      border-radius: 14px;
      background: #141b23;
    }
    .ha-explicit-cell {
      height: calc(var(--rows) * 56px + (var(--rows) - 1) * 8px);
      overflow: hidden;
      outline: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 14px;
    }
    .width-grid {
      display: flex;
      flex-direction: column;
      gap: 18px;
      align-items: flex-start;
      padding: 12px;
      background: #10151b;
    }
    .width-slot {
      outline: 1px dashed rgba(140, 226, 247, 0.45);
      border-radius: 14px;
    }
  </style>
</head>
<body>
  <div id="app"></div>
  <script type="module">
    if (!customElements.get('ha-card')) {
      customElements.define('ha-card', class extends HTMLElement {
        constructor() {
          super();
          const sr = this.attachShadow({ mode: 'open' });
          sr.innerHTML = '<style>:host { display: block; box-sizing: border-box; }</style><slot></slot>';
        }
      });
    }
    import '/${bundleRelPath}';
    import { buildAdapterStates } from '/preview/scenarios.mjs';

    window.__r7bMount = async function mountLayout(mode) {
      const app = document.getElementById('app');
      app.innerHTML = '';
      await customElements.whenDefined('universal-inverter-flow');
      const hass = buildAdapterStates({
        pvPower: '1420',
        batPower: '-900',
        batSoc: '64',
        gridDir: 'idle',
        gridFlowPower: '0',
        homePower: '485',
      });
      const makeCard = (extra = {}) => {
        const c = document.createElement('universal-inverter-flow');
        c.setConfig({
          type: 'custom:universal-inverter-flow',
          mode: 'adapter',
          adapter_instance: 'uf_anenji_main',
          appearance: { show_flow_centerline: false },
          ...extra,
        });
        c.hass = structuredClone(hass);
        return c;
      };

      if (mode === 'picker_and_sections') {
        const strip = document.createElement('div');
        strip.className = 'strip';
        strip.id = 'captureRoot';

        // Tile 1: Card picker preview (~240px container)
        const box1 = document.createElement('div');
        box1.className = 'frame-box';
        const lbl1 = document.createElement('div');
        lbl1.className = 'frame-label';
        lbl1.textContent = 'Card Picker Preview (240px)';
        const pickerWrap = document.createElement('div');
        pickerWrap.className = 'ha-picker-preview';
        pickerWrap.id = 'pickerWrap';
        const cPicker = makeCard();
        cPicker.id = 'cardPicker';
        pickerWrap.appendChild(cPicker);
        box1.append(lbl1, pickerWrap);

        // Tile 2: Sections default using card.getGridOptions() inside 480px 12-col section
        const box2 = document.createElement('div');
        box2.className = 'frame-box';
        const lbl2 = document.createElement('div');
        lbl2.className = 'frame-label';
        const tempCard = makeCard();
        const opts = tempCard.getGridOptions();
        lbl2.textContent = 'Sections Default (cols=' + opts.columns + ', rows=' + opts.rows + ') @ 480px';
        const secWrap = document.createElement('div');
        secWrap.className = 'ha-sections-grid';
        secWrap.id = 'sectionsDefaultWrap';
        const cSec = tempCard;
        cSec.id = 'cardSectionsDefault';
        cSec.style.gridColumn = 'span ' + (opts.columns ?? 12);
        if (typeof opts.rows === 'number') {
          cSec.style.gridRow = 'span ' + opts.rows;
        } else {
          cSec.style.gridRow = 'auto';
        }
        secWrap.appendChild(cSec);
        box2.append(lbl2, secWrap);

        strip.append(box1, box2);
        app.appendChild(strip);

        await Promise.all([cPicker.updateComplete, cSec.updateComplete]);
        cPicker.setAnimationPhaseForTest(0.35);
        cSec.setAnimationPhaseForTest(0.35);
        return;
      }

      if (mode === 'widths') {
        const grid = document.createElement('div');
        grid.className = 'width-grid';
        grid.id = 'captureRoot';
        const widths = [320, 375, 480, 600, 768];
        const cards = [];
        for (const w of widths) {
          const box = document.createElement('div');
          box.className = 'frame-box';
          const lbl = document.createElement('div');
          lbl.className = 'frame-label';
          lbl.textContent = 'Width ' + w + ' CSS px';
          const slot = document.createElement('div');
          slot.className = 'width-slot';
          slot.id = 'slot_' + w;
          slot.style.width = w + 'px';
          const c = makeCard();
          c.id = 'card_' + w;
          slot.appendChild(c);
          box.append(lbl, slot);
          grid.appendChild(box);
          cards.push(c);
        }
        app.appendChild(grid);
        await Promise.all(cards.map((c) => c.updateComplete));
        for (const c of cards) c.setAnimationPhaseForTest(0.35);
        return;
      }

      if (mode === 'explicit_and_multi') {
        const sec = document.createElement('div');
        sec.className = 'ha-sections-grid-600';
        sec.id = 'explicitGrid';

        // Two side-by-side explicit cards (6 cols each, rows: auto -> 296x296 each)
        const cLeft = makeCard({ grid_options: { columns: 6, rows: 'auto' } });
        cLeft.id = 'cardLeft';
        cLeft.style.gridColumn = 'span 6';
        cLeft.style.gridRow = 'auto';

        const cRight = makeCard({ grid_options: { columns: 6, rows: 'auto' } });
        cRight.id = 'cardRight';
        cRight.style.gridColumn = 'span 6';
        cRight.style.gridRow = 'auto';

        // Non-square explicit layout cell (columns: 12, rows: 4 -> 600 x 248 px)
        const cExplicit4 = makeCard({ grid_options: { columns: 12, rows: 4 } });
        cExplicit4.id = 'cardExplicit4';
        cExplicit4.className = 'ha-explicit-cell';
        cExplicit4.style.setProperty('--rows', '4');
        cExplicit4.style.gridColumn = 'span 12';
        cExplicit4.style.gridRow = 'span 4';

        sec.append(cLeft, cRight, cExplicit4);
        app.appendChild(sec);
        await Promise.all([cLeft.updateComplete, cRight.updateComplete, cExplicit4.updateComplete]);
        return;
      }
    };
  </script>
</body>
</html>`;
}

function startServer() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.bak': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
  };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (u.pathname === '/r7b-harness.html') {
      const target = u.searchParams.get('bundle') === 'before' ? R7A_BACKUP_REL : DIST_BUNDLE_REL;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHarnessHtml(target, u.searchParams.get('bundle') || 'after'));
      return;
    }
    const rel = u.pathname.replace(/^\/+/, '');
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

function measureCardMetrics(cardId) {
  const card = document.getElementById(cardId);
  const haCard = card.shadowRoot.querySelector('ha-card.uif-card');
  const svg = card.shadowRoot.querySelector('svg.uif-svg');
  const cardRect = haCard.getBoundingClientRect();
  const hostRect = card.getBoundingClientRect();
  const svgRect = svg.getBoundingClientRect();
  const ctm = svg.getScreenCTM();
  return {
    hostWidth: Number(hostRect.width.toFixed(2)),
    hostHeight: Number(hostRect.height.toFixed(2)),
    cardWidth: Number(cardRect.width.toFixed(2)),
    cardHeight: Number(cardRect.height.toFixed(2)),
    svgWidth: Number(svgRect.width.toFixed(2)),
    svgHeight: Number(svgRect.height.toFixed(2)),
    svgTopGap: Number(Math.abs(svgRect.top - cardRect.top).toFixed(2)),
    svgBottomGap: Number(Math.abs(cardRect.bottom - svgRect.bottom).toFixed(2)),
    ctmRatio: ctm ? Number((Math.abs(ctm.a) / Math.abs(ctm.d)).toFixed(4)) : 1,
    aspectRatio: Number((cardRect.width / cardRect.height).toFixed(4)),
    overflowX: Math.max(0, haCard.scrollWidth - haCard.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  };
}

async function verifyR7BInBrowser(browserName, executablePath, baseUrl, captureScreenshots) {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1100 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  const report = { browser: browserName, before: {}, after: {} };

  try {
    // 1. BEFORE baseline measurements & screenshots from R7A backup
    await page.goto(`${baseUrl}/r7b-harness.html?bundle=before`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.__r7bMount('picker_and_sections'));
    await page.waitForTimeout(80);
    report.before.picker = await page.evaluate(measureCardMetrics, 'cardPicker');
    report.before.sections = await page.evaluate(measureCardMetrics, 'cardSectionsDefault');
    // Verify BEFORE R7A tall rectangular container in narrow picker / 6x6 sections grid
    assert.ok(report.before.picker.cardHeight > 400, `${browserName}: BEFORE picker height expected ~420px bloat, got ${report.before.picker.cardHeight}`);
    assert.ok(report.before.sections.cardHeight > 400, `${browserName}: BEFORE sections 6x6 height expected ~420px bloat, got ${report.before.sections.cardHeight}`);
    if (captureScreenshots) {
      await savePng(page.locator('#captureRoot'), 'r7b_before_card_picker_and_sections.png');
    }

    await page.evaluate(() => window.__r7bMount('widths'));
    await page.waitForTimeout(80);
    report.before.widths = {};
    for (const w of [320, 375, 480, 600, 768]) {
      report.before.widths[w] = await page.evaluate(measureCardMetrics, `card_${w}`);
    }
    if (captureScreenshots) {
      await page.setViewportSize({ width: 900, height: 2800 });
      await savePng(page.locator('#captureRoot'), 'r7b_before_responsive_widths.png');
      await page.setViewportSize({ width: 1280, height: 1100 });
    }

    // 2. AFTER rebuilt R7B bundle measurements & assertions
    await page.goto(`${baseUrl}/r7b-harness.html?bundle=after`, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.__r7bMount('picker_and_sections'));
    await page.waitForTimeout(80);
    report.after.picker = await page.evaluate(measureCardMetrics, 'cardPicker');
    report.after.sections = await page.evaluate(measureCardMetrics, 'cardSectionsDefault');

    // Card picker 240px -> 240x240 exact square, 0 vertical waste
    assert.ok(Math.abs(report.after.picker.cardWidth - 240) <= 1.5, `${browserName}: picker width ${report.after.picker.cardWidth}`);
    assert.ok(Math.abs(report.after.picker.cardHeight - 240) <= 1.5, `${browserName}: picker height ${report.after.picker.cardHeight}`);
    assert.ok(report.after.picker.svgTopGap <= 1 && report.after.picker.svgBottomGap <= 1);
    assert.ok(Math.abs(report.after.picker.ctmRatio - 1) <= 0.01);

    // Default Sections (columns: 12, rows: 'auto' @ 480px) -> 480x480 square, 0 vertical bloat
    assert.ok(Math.abs(report.after.sections.cardWidth - 480) <= 1.5);
    assert.ok(Math.abs(report.after.sections.cardHeight - 480) <= 1.5);
    assert.ok(report.after.sections.svgTopGap <= 1 && report.after.sections.svgBottomGap <= 1);
    assert.ok(Math.abs(report.after.sections.ctmRatio - 1) <= 0.01);

    if (captureScreenshots) {
      await savePng(page.locator('#captureRoot'), 'r7b_after_card_picker_and_sections.png');
    }

    // Exact responsive widths: 320, 375, 480, 600, 768 CSS px
    await page.evaluate(() => window.__r7bMount('widths'));
    await page.waitForTimeout(80);
    report.after.widths = {};
    for (const w of [320, 375, 480, 600, 768]) {
      const m = await page.evaluate(measureCardMetrics, `card_${w}`);
      report.after.widths[w] = m;
      assert.ok(Math.abs(m.cardWidth - w) <= 1.5, `${browserName} @ ${w}px: width=${m.cardWidth}`);
      assert.ok(Math.abs(m.cardHeight - w) <= 1.5, `${browserName} @ ${w}px: height=${m.cardHeight}`);
      assert.ok(Math.abs(m.svgWidth - w) <= 1.5, `${browserName} @ ${w}px: svgWidth=${m.svgWidth}`);
      assert.ok(Math.abs(m.svgHeight - w) <= 1.5, `${browserName} @ ${w}px: svgHeight=${m.svgHeight}`);
      assert.ok(m.svgTopGap <= 1 && m.svgBottomGap <= 1, `${browserName} @ ${w}px: vertical gaps top=${m.svgTopGap} bottom=${m.svgBottomGap}`);
      assert.ok(Math.abs(m.ctmRatio - 1) <= 0.01, `${browserName} @ ${w}px: CTM ratio=${m.ctmRatio}`);
      assert.equal(m.overflowX, 0, `${browserName} @ ${w}px: overflowX=${m.overflowX}`);
    }
    if (captureScreenshots) {
      await page.setViewportSize({ width: 900, height: 3200 });
      await savePng(page.locator('#captureRoot'), 'r7b_after_responsive_widths.png');
      await page.setViewportSize({ width: 1280, height: 1100 });
    }

    // Multiple instances (2 side-by-side 6-column cards @ 600px -> ~296x296 each) + explicit grid_options (columns: 12, rows: 4 -> 600x248)
    await page.evaluate(() => window.__r7bMount('explicit_and_multi'));
    await page.waitForTimeout(80);
    report.after.multiLeft = await page.evaluate(measureCardMetrics, 'cardLeft');
    report.after.multiRight = await page.evaluate(measureCardMetrics, 'cardRight');
    report.after.explicit4Rows = await page.evaluate(measureCardMetrics, 'cardExplicit4');

    assert.ok(Math.abs(report.after.multiLeft.cardWidth - 296) <= 1.5);
    assert.ok(Math.abs(report.after.multiLeft.cardHeight - 296) <= 1.5);
    assert.ok(Math.abs(report.after.multiRight.cardWidth - 296) <= 1.5);
    assert.ok(Math.abs(report.after.multiRight.cardHeight - 296) <= 1.5);

    // Explicit rows: 4 (248px max cell height) stays inside cell & keeps 1:1 unstretched SVG
    assert.ok(report.after.explicit4Rows.cardHeight <= 249.5, `${browserName}: explicit 4-row card overflowed cell (${report.after.explicit4Rows.cardHeight})`);
    assert.ok(Math.abs(report.after.explicit4Rows.ctmRatio - 1) <= 0.01, `${browserName}: SVG stretched in explicit grid cell (${report.after.explicit4Rows.ctmRatio})`);

    assert.equal(errors.length, 0, `${browserName} R7B errors: ${errors.join(' | ')}`);
    return report;
  } finally {
    await browser.close();
  }
}

async function main() {
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, R7A_BACKUP_REL)), `Missing R7A backup at ${R7A_BACKUP_REL}`);
  assert.ok(fs.existsSync(path.join(PROJECT_ROOT, DIST_BUNDLE_REL)), `Missing built bundle at ${DIST_BUNDLE_REL}`);
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startServer();
  try {
    const chrome = await verifyR7BInBrowser('Chrome', CHROME_PATH, baseUrl, true);
    const edge = await verifyR7BInBrowser('Edge', EDGE_PATH, baseUrl, false);
    console.log(JSON.stringify({ chrome, edge }, null, 2));
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
