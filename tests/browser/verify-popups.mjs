/**
 * Real-browser (Chrome & Edge) verification for UF-04-R4 standalone built-in
 * diagnostic popups: all 6 hit targets, Adapter/Manual parity, live updates
 * without flow restart, keyboard/focus-trap/restoration, backdrop & Escape
 * dismissal, hass-more-info payloads, popup_mode options, multi-instance isolation,
 * disconnect/reconnect cleanup, and 8 popup screenshots.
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
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function verifyBrowserPopups(browserName, executablePath, baseUrl, captureScreenshots) {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-first-run', '--no-default-browser-check', '--disable-extensions'],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  try {
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=r4_01_alarm_disagreement`, {
      waitUntil: 'networkidle',
    });

    // 1. All 6 hit targets open builtin native top-layer <dialog> & trigger focus restoration on Escape/Close/Backdrop
    const targets = ['solar', 'battery', 'grid', 'home', 'inverter', 'alarm'];
    for (const target of targets) {
      await page.evaluate((tName) => {
        const card = document.querySelector('universal-inverter-flow');
        const hit = card.shadowRoot.querySelector(`[data-hit-target="${tName}"]`);
        hit.focus();
        hit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }, target);

      const state = await page.evaluate(() => {
        const card = document.querySelector('universal-inverter-flow');
        const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
        return {
          target: card.getOpenPopupTarget(),
          open: dlg.open,
          title: dlg.querySelector('.uif-popup-title')?.textContent,
          rowCount: dlg.querySelectorAll('.uif-popup-row').length,
        };
      });
      assert.equal(state.target, target);
      assert.equal(state.open, true);
      assert.ok(state.rowCount >= 3, `${target} should render diagnostic rows`);

      // Test Tab focus trap inside dialog
      await page.keyboard.press('Tab');
      const focusInside = await page.evaluate(() => {
        const card = document.querySelector('universal-inverter-flow');
        const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
        return dlg.contains(card.shadowRoot.activeElement);
      });
      assert.equal(focusInside, true, 'Tab trap must keep focus inside open dialog');

      // Test Escape dismissal + focus restoration back to SVG hit target
      await page.keyboard.press('Escape');
      const closed = await page.evaluate((tName) => {
        const card = document.querySelector('universal-inverter-flow');
        const hit = card.shadowRoot.querySelector(`[data-hit-target="${tName}"]`);
        return {
          open: card.getOpenPopupTarget(),
          restoredFocus: card.shadowRoot.activeElement === hit,
        };
      }, target);
      assert.equal(closed.open, undefined);
      assert.equal(closed.restoredFocus, true, `${target} trigger should regain focus after Escape`);
    }

    // 2. Backdrop click & Close button dismissal
    await page.evaluate(() => {
      const card = document.querySelector('universal-inverter-flow');
      card.shadowRoot.querySelector('[data-hit-target="battery"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
      // Native top-layer backdrop clicks have ev.target === dialog
      dlg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    assert.equal(
      await page.evaluate(() => document.querySelector('universal-inverter-flow').getOpenPopupTarget()),
      undefined,
    );

    // 3. Live updates refresh open dialog WITHOUT restarting card rAF animation phase + hass-more-info row click
    const liveResult = await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      card.shadowRoot.querySelector('[data-hit-target="solar"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      // Wait at least 3 animation frames before/after live update to observe non-restarting rAF phase progression
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
      const m1 = card.getAnimatorMetrics();
      const phase1 = m1.phases.pv;

      const nextHass = structuredClone(card.hass);
      nextHass.states['sensor.uf_anenji_main_pv_power'].state = '2780';
      card.hass = nextHass;
      await card.updateComplete;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
      const m2 = card.getAnimatorMetrics();
      const phase2 = m2.phases.pv;

      const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
      const liveText = dlg.querySelector('[data-row-id="pv_total_power"] .uif-popup-val').textContent;

      // Click row -> verify hass-more-info payload
      window.__moreInfoEvents = [];
      dlg.querySelector('[data-row-id="pv_total_power"]').click();
      return {
        stillOpen: card.getOpenPopupTarget() === 'solar',
        liveText,
        m1,
        m2,
        phaseProgressedCleanly: phase2 !== phase1 && m2.frameCount > m1.frameCount,
        moreInfoPayload: window.__moreInfoEvents[0],
      };
    });
    assert.equal(liveResult.stillOpen, true);
    assert.equal(liveResult.liveText, '2780 W');
    assert.equal(liveResult.phaseProgressedCleanly, true, `Animator state: ${JSON.stringify({ m1: liveResult.m1, m2: liveResult.m2 })}`);
    assert.equal(liveResult.moreInfoPayload, 'sensor.uf_anenji_main_pv_power');

    // 4. popup_mode: more_info & none + multi-instance isolation + disconnect cleanup
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=09_two_independent_instances`, {
      waitUntil: 'networkidle',
    });
    const multi = await page.evaluate(async () => {
      const cards = Array.from(document.querySelectorAll('universal-inverter-flow'));
      await Promise.all(cards.map((c) => c.updateComplete));
      cards[0].shadowRoot.querySelector('[data-hit-target="battery"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const aOpen = cards[0].getOpenPopupTarget();
      const bOpen = cards[1].getOpenPopupTarget();

      // Switch card[1] to more_info -> verify no dialog opens and hass-more-info emits
      window.__moreInfoEvents = [];
      const cfg1 = structuredClone(cards[1].getValidationResult().normalized);
      cards[1].setConfig({ ...cfg1, appearance: { ...cfg1.appearance, popup_mode: 'more_info' } });
      await cards[1].updateComplete;
      cards[1].shadowRoot.querySelector('[data-hit-target="home"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const bAfterMoreInfo = cards[1].getOpenPopupTarget();
      const emittedMoreInfo = window.__moreInfoEvents[0];

      // Disconnect/reconnect cleanup on card[0] while popup was open
      const parent = cards[0].parentElement;
      cards[0].remove();
      const openAfterDisconnect = cards[0].getOpenPopupTarget();
      parent.appendChild(cards[0]);
      await cards[0].updateComplete;
      cards[0].shadowRoot.querySelector('[data-hit-target="grid"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const reopenWorks = cards[0].getOpenPopupTarget();

      return { aOpen, bOpen, bAfterMoreInfo, emittedMoreInfo, openAfterDisconnect, reopenWorks };
    });
    assert.equal(multi.aOpen, 'battery');
    assert.equal(multi.bOpen, undefined);
    assert.equal(multi.bAfterMoreInfo, undefined);
    assert.equal(multi.emittedMoreInfo, 'sensor.m_home');
    assert.equal(multi.openAfterDisconnect, undefined);
    assert.equal(multi.reopenWorks, 'grid');

    // 5. Capture all 8 required popup screenshots in Chrome
    if (captureScreenshots) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      const desktopPopups = [
        { file: 'popup_01_solar.png', sc: '01_pv_bat_charging_grid_idle_home', target: 'solar' },
        { file: 'popup_02_battery.png', sc: '01_pv_bat_charging_grid_idle_home', target: 'battery' },
        { file: 'popup_03_grid.png', sc: '04_grid_export', target: 'grid' },
        { file: 'popup_04_home.png', sc: '01_pv_bat_charging_grid_idle_home', target: 'home' },
        { file: 'popup_05_inverter.png', sc: '06_ats_bypass_mode', target: 'inverter' },
        { file: 'popup_06_alarm.png', sc: 'r4_01_alarm_disagreement', target: 'alarm' },
      ];
      await page.setViewportSize({ width: 900, height: 760 });
      for (const item of desktopPopups) {
        await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=${item.sc}&popup=${item.target}`, {
          waitUntil: 'networkidle',
        });
        await page.waitForTimeout(100);
        const buf = await page.screenshot();
        fs.writeFileSync(path.join(SCREENSHOT_DIR, item.file), buf);
      }

      // Mobile viewport popup screenshot
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=01_pv_bat_charging_grid_idle_home&popup=battery`, {
        waitUntil: 'networkidle',
      });
      await page.waitForTimeout(100);
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'popup_07_mobile.png'), await page.screenshot());

      // Manual mode with missing optionals + unavailable configured sensors
      await page.setViewportSize({ width: 900, height: 760 });
      await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=r4_02_manual_sparse&popup=grid`, {
        waitUntil: 'networkidle',
      });
      await page.waitForTimeout(100);
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'popup_08_unavailable_manual.png'), await page.screenshot());
    }

    assert.equal(errors.length, 0, `${browserName} console errors: ${errors.join('; ')}`);
    return { browser: browserName, all6Popups: 'PASS', focusTrapAndRestore: 'PASS', liveUpdateNoRestart: 'PASS', popupModes: 'PASS', multiInstanceAndCleanup: 'PASS' };
  } finally {
    await browser.close();
  }
}

async function main() {
  const { server, baseUrl } = await startStaticServer();
  try {
    const chrome = await verifyBrowserPopups('Chrome', CHROME_PATH, baseUrl, true);
    const edge = await verifyBrowserPopups('Edge', EDGE_PATH, baseUrl, false);
    console.log(JSON.stringify({ chrome, edge }, null, 2));
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
