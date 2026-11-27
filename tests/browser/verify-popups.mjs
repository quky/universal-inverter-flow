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

    // 1A. Default-disabled Advanced Diagnostics (show_advanced_diagnostics === false)
    const defaultDiag = await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      await card.updateComplete;
      const defaultEnabled = card.getValidationResult().normalized.advanced.show_advanced_diagnostics;
      const snapshotFor = (target) => {
        card.shadowRoot.querySelector(`[data-hit-target="${target}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
        const sections = Array.from(dlg.querySelectorAll('.uif-popup-section')).map((sec) => ({
          title: sec.querySelector('.uif-popup-section-title')?.textContent,
          rowIds: Array.from(sec.querySelectorAll('[data-row-id]')).map((r) => r.getAttribute('data-row-id')),
        }));
        const rowDetails = Object.fromEntries(
          Array.from(dlg.querySelectorAll('[data-row-id]')).map((r) => [
            r.getAttribute('data-row-id'),
            {
              val: r.querySelector('.uif-popup-val')?.textContent,
              tone: r.querySelector('.uif-popup-val')?.getAttribute('data-tone'),
              note: r.querySelector('.uif-popup-note')?.textContent ?? null,
            },
          ]),
        );
        card.closePopup();
        return { sections, rowDetails };
      };
      return {
        defaultEnabled,
        battery: snapshotFor('battery'),
        grid: snapshotFor('grid'),
        inverter: snapshotFor('inverter'),
        alarm: snapshotFor('alarm'),
      };
    });
    assert.equal(defaultDiag.defaultEnabled, false, `${browserName}: show_advanced_diagnostics must default to false`);
    for (const view of [defaultDiag.battery, defaultDiag.grid, defaultDiag.inverter, defaultDiag.alarm]) {
      assert.ok(view.sections.every((s) => s.rowIds.length > 0), `${browserName}: empty diagnostic sections must be omitted`);
    }
    assert.ok(!defaultDiag.battery.sections.flatMap((s) => s.rowIds).includes('bat_source'));
    assert.ok(!defaultDiag.grid.sections.some((s) => s.title === 'Confirmation Diagnostics'));
    assert.ok(!defaultDiag.grid.sections.flatMap((s) => s.rowIds).includes('grid_owner'));
    assert.ok(!defaultDiag.inverter.sections.some((s) => s.title === 'DC Bus & Rating'));
    assert.ok(!defaultDiag.inverter.sections.flatMap((s) => s.rowIds).includes('hw_info'));
    assert.ok(defaultDiag.inverter.sections.flatMap((s) => s.rowIds).includes('rated_w'));
    assert.equal(defaultDiag.alarm.sections.length, 1);
    assert.deepEqual(defaultDiag.alarm.sections[0].rowIds, ['alm_live', 'alm_summary']);
    assert.equal(defaultDiag.alarm.rowDetails.alm_live.val, 'OK');
    assert.equal(defaultDiag.alarm.rowDetails.alm_live.tone, 'ok');

    // 1B. Safety-critical active fault & unknown telemetry remain visible & distinct in BOTH false and true states
    const safetyStates = await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const origCfg = structuredClone(card.getValidationResult().normalized);
      const readAlarmPopup = () => {
        card.shadowRoot.querySelector('[data-hit-target="alarm"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
        const sections = Array.from(dlg.querySelectorAll('.uif-popup-section')).map((sec) => ({
          title: sec.querySelector('.uif-popup-section-title')?.textContent,
          rowIds: Array.from(sec.querySelectorAll('[data-row-id]')).map((r) => r.getAttribute('data-row-id')),
        }));
        const rows = Object.fromEntries(
          Array.from(dlg.querySelectorAll('[data-row-id]')).map((r) => [
            r.getAttribute('data-row-id'),
            {
              val: r.querySelector('.uif-popup-val')?.textContent,
              tone: r.querySelector('.uif-popup-val')?.getAttribute('data-tone'),
              note: r.querySelector('.uif-popup-note')?.textContent ?? null,
            },
          ]),
        );
        card.closePopup();
        return { sections, rows };
      };

      // Active fault with reconstructed fault code signature warning
      const faultHass = structuredClone(card.hass);
      faultHass.states['binary_sensor.uf_anenji_main_alarm_active'].state = 'on';
      faultHass.states['binary_sensor.uf_anenji_main_alarm_active'].attributes.alarm_classification = 'hardware_primary';
      faultHass.states['sensor.uf_anenji_main_alarm_summary'].state = 'Live Fault Active';
      card.hass = faultHass;
      card.setConfig({ ...origCfg, advanced: { ...origCfg.advanced, show_advanced_diagnostics: false } });
      await card.updateComplete;
      const faultOff = readAlarmPopup();

      card.setConfig({ ...origCfg, advanced: { ...origCfg.advanced, show_advanced_diagnostics: true } });
      await card.updateComplete;
      const faultOn = readAlarmPopup();

      // Unknown alarm telemetry must never present as OK
      const unkHass = structuredClone(card.hass);
      unkHass.states['binary_sensor.uf_anenji_main_alarm_active'].state = 'unavailable';
      unkHass.states['sensor.uf_anenji_main_alarm_summary'].state = 'unavailable';
      card.hass = unkHass;
      card.setConfig({ ...origCfg, advanced: { ...origCfg.advanced, show_advanced_diagnostics: false } });
      await card.updateComplete;
      const unkOff = readAlarmPopup();

      card.setConfig({ ...origCfg, advanced: { ...origCfg.advanced, show_advanced_diagnostics: true } });
      await card.updateComplete;
      const unkOn = readAlarmPopup();

      return { faultOff, faultOn, unkOff, unkOn };
    });

    for (const [label, snap] of [
      ['faultOff', safetyStates.faultOff],
      ['faultOn', safetyStates.faultOn],
    ]) {
      assert.ok(snap.sections.every((s) => s.rowIds.length > 0), `${browserName} ${label}: empty sections must be omitted`);
      assert.equal(snap.rows.alm_live.val, 'Live Fault Active');
      assert.equal(snap.rows.alm_live.tone, 'fault');
      assert.equal(snap.rows.alm_code.val, '0x0049');
      assert.ok(snap.rows.alm_code.note?.includes('759F/75B1'), `${browserName} ${label}: must preserve reliability warning on displayed reconstructed code`);
    }
    assert.deepEqual(safetyStates.faultOff.sections.map((s) => s.title), ['Confirmed Live Alarm']);
    assert.equal(safetyStates.faultOff.rows.alm_class.val, 'Primary hardware fault');
    assert.equal(safetyStates.faultOff.rows.alm_class.note, null);
    assert.ok(safetyStates.faultOn.rows.alm_disagree);
    assert.ok(safetyStates.faultOn.rows.hist_prov.val.includes('759F/75B1') || safetyStates.faultOn.rows.hist_prov.val.includes('Reconstructed'));

    for (const [label, snap] of [
      ['unkOff', safetyStates.unkOff],
      ['unkOn', safetyStates.unkOn],
    ]) {
      assert.equal(snap.rows.alm_live.val, 'Telemetry Unknown', `${browserName} ${label}: unavailable alarm must not show OK`);
      assert.equal(snap.rows.alm_live.tone, 'warn');
    }

    // 1C. Reload healthy scenario & explicitly enable show_advanced_diagnostics: true for full 6-popup diagnostic visibility checks
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=r4_01_alarm_disagreement`, {
      waitUntil: 'networkidle',
    });
    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const cfg = structuredClone(card.getValidationResult().normalized);
      card.setConfig({ ...cfg, advanced: { ...cfg.advanced, show_advanced_diagnostics: true } });
      await card.updateComplete;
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
        const sections = Array.from(dlg.querySelectorAll('.uif-popup-section'));
        return {
          target: card.getOpenPopupTarget(),
          open: dlg.open,
          title: dlg.querySelector('.uif-popup-title')?.textContent,
          rowCount: dlg.querySelectorAll('.uif-popup-row').length,
          emptySections: sections.filter((s) => s.querySelectorAll('[data-row-id]').length === 0).length,
          rowIds: Array.from(dlg.querySelectorAll('[data-row-id]')).map((r) => r.getAttribute('data-row-id')),
        };
      });
      assert.equal(state.target, target);
      assert.equal(state.open, true);
      assert.equal(state.emptySections, 0);
      assert.ok(state.rowCount >= 3, `${target} should render diagnostic rows`);
      if (target === 'battery') assert.ok(state.rowIds.includes('bat_source'));
      if (target === 'grid') assert.ok(state.rowIds.includes('grid_owner'));
      if (target === 'inverter') assert.ok(state.rowIds.includes('bus_pos') && state.rowIds.includes('hw_info'));
      if (target === 'alarm') assert.ok(state.rowIds.includes('alm_disagree') && state.rowIds.includes('hist_prov'));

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

    // 6. UIF-SRNE-02Q-R2: Alarm button boundary, rounded-corner containment, focus ring decoupling, debug_hit, & states
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`${baseUrl}/preview/index.html?headless=1&scenario=01_pv_bat_charging_grid_idle_home`, {
      waitUntil: 'networkidle',
    });

    // Inject longer Grid values to verify zero overlap with top-right alarm icon / focus ring
    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const h = structuredClone(card.hass);
      h.states['sensor.uf_anenji_main_ac_voltage'].state = '240.8';
      h.states['sensor.uf_anenji_main_grid_flow_direction'].state = 'export';
      h.states['sensor.uf_anenji_main_grid_flow_power'].state = '12450';
      h.states['sensor.uf_anenji_main_grid_export_power'].state = '12450';
      card.hass = h;
      await card.updateComplete;
    });

    const layoutCases = [
      { label: '240px', width: 240, height: 240 },
      { label: '320px', width: 320, height: 320 },
      { label: '375px', width: 375, height: 375 },
      { label: '420px', width: 420, height: 420 },
      { label: '480px', width: 480, height: 480 },
      { label: '600px', width: 600, height: 600 },
      { label: '768px', width: 768, height: 768 },
      { label: '600x248_explicit_non_square', width: 600, height: 248 },
    ];

    const responsiveMeasurements = [];
    for (const lc of layoutCases) {
      await page.evaluate(async ({ width, height }) => {
        const card = document.querySelector('universal-inverter-flow');
        card.style.display = 'block';
        card.style.width = `${width}px`;
        card.style.height = `${height}px`;
        const cfg = structuredClone(card.getValidationResult().normalized);
        cfg.advanced.debug_hit = false;
        card.setConfig(cfg);
        await card.updateComplete;
        card.shadowRoot.activeElement?.blur();
      }, lc);
      await page.waitForTimeout(30);

      // Focus alarm via realistic Click -> Escape dismissal
      const alarmPt = await page.evaluate(() => {
        const r = document.querySelector('universal-inverter-flow').shadowRoot.querySelector('[data-hit-target="alarm"]').getBoundingClientRect();
        return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      });
      await page.mouse.click(alarmPt.x, alarmPt.y);
      await page.waitForTimeout(40);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(40);

      const measureGeom = async () => page.evaluate(() => {
        const card = document.querySelector('universal-inverter-flow');
        const haCard = card.shadowRoot.querySelector('ha-card.uif-card');
        const svg = card.shadowRoot.querySelector('svg.uif-svg');
        const linkCircle = svg.querySelector('g[transform^="translate(90"] circle');
        const hitAlarm = svg.querySelector('[data-hit-target="alarm"]');
        const focusRing = svg.querySelector('.uif-alarm-focus-ring');
        const gridVolt = svg.querySelectorAll('.uif-label-v')[1];
        const gridPow = svg.querySelectorAll('.uif-label-p')[1];

        const cr = haCard.getBoundingClientRect();
        const sr = svg.getBoundingClientRect();
        const scale = Math.min(sr.width, sr.height) / 100;
        const br = parseFloat(getComputedStyle(haCard).borderTopRightRadius) || 0;

        const checkCircleContained = (elRect, strokeVb) => {
          const halfStrokePx = (strokeVb / 2) * scale;
          const cx = (elRect.left + elRect.right) / 2;
          const cy = (elRect.top + elRect.bottom) / 2;
          const r = (elRect.width / 2) + halfStrokePx;
          let worstTopOut = 0;
          let worstRightOut = 0;
          let worstCornerOut = -Infinity;
          for (let deg = 0; deg < 360; deg += 1) {
            const rad = (deg * Math.PI) / 180;
            const px = cx + r * Math.cos(rad);
            const py = cy + r * Math.sin(rad);
            worstTopOut = Math.max(worstTopOut, cr.top - py);
            worstRightOut = Math.max(worstRightOut, px - cr.right);
            if (px > cr.right - br && py < cr.top + br) {
              const dCorner = Math.hypot(px - (cr.right - br), py - (cr.top + br)) - br;
              worstCornerOut = Math.max(worstCornerOut, dCorner);
            }
          }
          return {
            containedRect: worstTopOut <= 0.1 && worstRightOut <= 0.1 && (cy + r) <= cr.bottom + 0.1 && (cx - r) >= cr.left - 0.1,
            containedCorner: worstCornerOut <= 0.1,
            topMarginPx: Number(((cy - r) - cr.top).toFixed(2)),
            rightMarginPx: Number((cr.right - (cx + r)).toFixed(2)),
            cornerClearancePx: Number((-worstCornerOut).toFixed(2)),
          };
        };

        const lr = linkCircle.getBoundingClientRect();
        const fr = focusRing.getBoundingClientRect();
        const hr = hitAlarm.getBoundingClientRect();
        const gvr = gridVolt.getBoundingClientRect();
        const gpr = gridPow.getBoundingClientRect();

        const boxesOverlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        const expandRect = (rect, padPx) => ({
          left: rect.left - padPx,
          right: rect.right + padPx,
          top: rect.top - padPx,
          bottom: rect.bottom + padPx,
        });
        const linkExpanded = expandRect(lr, (0.8 / 2) * scale);

        const measureInkBoxVb = (textEl) => {
          const cs = getComputedStyle(textEl);
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          const fontSizeVb = parseFloat(cs.fontSize) || 4.8;
          ctx.textAlign = 'center';
          ctx.font = `${cs.fontWeight} ${fontSizeVb * 10}px ${cs.fontFamily}`;
          const tm = ctx.measureText(textEl.textContent || '');
          const xVb = parseFloat(textEl.getAttribute('x') || '0');
          const yVb = parseFloat(textEl.getAttribute('y') || '0') + 6;
          return {
            l: xVb - tm.actualBoundingBoxLeft / 10,
            r: xVb + tm.actualBoundingBoxRight / 10,
            t: yVb - tm.actualBoundingBoxAscent / 10,
            b: yVb + tm.actualBoundingBoxDescent / 10,
          };
        };
        const focusGapToInkRectPx = (inkRect) => {
          const cx = 90;
          const cy = 7.5;
          const rOuter = 4.6 + 0.35;
          const nearX = Math.max(inkRect.l, Math.min(cx, inkRect.r));
          const nearY = Math.max(inkRect.t, Math.min(cy, inkRect.b));
          return Number(((Math.hypot(cx - nearX, cy - nearY) - rOuter) * scale).toFixed(2));
        };
        const focusToGridVoltInkGapPx = focusGapToInkRectPx(measureInkBoxVb(gridVolt));
        const focusToGridPowInkGapPx = focusGapToInkRectPx(measureInkBoxVb(gridPow));

        return {
          cardW: Number(cr.width.toFixed(1)),
          cardH: Number(cr.height.toFixed(1)),
          hitDiameterPx: Number(hr.width.toFixed(1)),
          hitFocusedMatches: hitAlarm.matches(':focus-visible'),
          hitStroke: getComputedStyle(hitAlarm).stroke,
          focusRingOpacity: getComputedStyle(focusRing).opacity,
          focusRingStrokeWidth: getComputedStyle(focusRing).strokeWidth,
          linkNormal: checkCircleContained(lr, 0.8),
          linkPeakAlarm: checkCircleContained(lr, 1.6),
          focusRing: checkCircleContained(fr, 0.7),
          hitDebugCircle: checkCircleContained(hr, 0),
          linkOverlapsGridRect: boxesOverlap(linkExpanded, gvr) || boxesOverlap(linkExpanded, gpr),
          focusToGridVoltInkGapPx,
          focusToGridPowInkGapPx,
          gridVoltText: gridVolt.textContent,
          gridPowText: gridPow.textContent,
        };
      });

      const m = await measureGeom();
      assert.equal(m.hitFocusedMatches, true, `${browserName} ${lc.label}: alarm should retain :focus-visible on Escape`);
      assert.equal(m.hitStroke, 'none', `${browserName} ${lc.label}: oversized hit target must not draw focus stroke`);
      assert.equal(m.focusRingOpacity, '1');
      assert.equal(m.focusRingStrokeWidth, '0.7px');
      assert.equal(m.linkNormal.containedRect, true, `${browserName} ${lc.label}: linkCircle outside card rect`);
      assert.equal(m.linkNormal.containedCorner, true, `${browserName} ${lc.label}: linkCircle outside corner arc`);
      assert.equal(m.linkPeakAlarm.containedRect, true, `${browserName} ${lc.label}: blinking peak alarm outside rect`);
      assert.equal(m.linkPeakAlarm.containedCorner, true, `${browserName} ${lc.label}: blinking peak alarm outside corner`);
      assert.equal(m.focusRing.containedRect, true, `${browserName} ${lc.label}: focusRing outside card rect`);
      assert.equal(m.focusRing.containedCorner, true, `${browserName} ${lc.label}: focusRing outside corner arc`);
      assert.equal(m.hitDebugCircle.containedRect, true, `${browserName} ${lc.label}: alarm hit circle outside rect`);
      assert.equal(m.hitDebugCircle.containedCorner, true, `${browserName} ${lc.label}: alarm hit circle outside corner arc`);
      assert.equal(m.linkOverlapsGridRect, false, `${browserName} ${lc.label}: linkCircle overlaps Grid label rect`);
      assert.ok(m.focusToGridVoltInkGapPx > 0, `${browserName} ${lc.label}: focusRing overlaps Grid volt ink (${m.gridVoltText}): ${m.focusToGridVoltInkGapPx}px`);
      assert.ok(m.focusToGridPowInkGapPx > 0, `${browserName} ${lc.label}: focusRing overlaps Grid pow ink (${m.gridPowText}): ${m.focusToGridPowInkGapPx}px`);

      if (captureScreenshots && (lc.label === '420px' || lc.label === '240px')) {
        await page.locator('universal-inverter-flow').screenshot({
          path: path.join(SCREENSHOT_DIR, `alarm_boundary_after_${lc.label}.png`),
        });
      }

      // Re-verify debug_hit: true overlay (including focus + debug visibility)
      await page.evaluate(async () => {
        const card = document.querySelector('universal-inverter-flow');
        const cfg = structuredClone(card.getValidationResult().normalized);
        cfg.advanced.debug_hit = true;
        card.setConfig(cfg);
        await card.updateComplete;
      });
      await page.waitForTimeout(30);
      const debugCheck = await page.evaluate(() => {
        const card = document.querySelector('universal-inverter-flow');
        const hitAlarm = card.shadowRoot.querySelector('[data-hit-target="alarm"]');
        const cs = getComputedStyle(hitAlarm);
        return {
          hasDebugClass: hitAlarm.classList.contains('is-debug'),
          opacity: cs.opacity,
          fill: cs.fill,
          stroke: cs.stroke,
        };
      });
      assert.equal(debugCheck.hasDebugClass, true);
      assert.equal(debugCheck.opacity, '1');
      assert.equal(debugCheck.stroke, 'none');
      if (captureScreenshots && lc.label === '240px') {
        await page.locator('universal-inverter-flow').screenshot({
          path: path.join(SCREENSHOT_DIR, 'alarm_boundary_after_debug_hit_240px.png'),
        });
      }

      responsiveMeasurements.push({
        label: lc.label,
        cardW: m.cardW,
        cardH: m.cardH,
        hitDiameterPx: m.hitDiameterPx,
        focusRingTopPx: m.focusRing.topMarginPx,
        focusRingRightPx: m.focusRing.rightMarginPx,
        focusRingCornerClearancePx: m.focusRing.cornerClearancePx,
        debugHitCornerClearancePx: m.hitDebugCircle.cornerClearancePx,
        focusToGridVoltInkGapPx: m.focusToGridVoltInkGapPx,
      });
    }

    // States matrix & keyboard accessibility verification at 420px
    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      card.style.width = '420px';
      card.style.height = '420px';
      const cfg = structuredClone(card.getValidationResult().normalized);
      cfg.advanced.debug_hit = false;
      cfg.advanced.show_advanced_diagnostics = false;
      card.setConfig(cfg);
      await card.updateComplete;
      card.shadowRoot.activeElement?.blur();
    });
    await page.waitForTimeout(30);

    const readAlarmUiState = async () => page.evaluate(() => {
      const card = document.querySelector('universal-inverter-flow');
      const svg = card.shadowRoot.querySelector('svg.uif-svg');
      const linkCircle = svg.querySelector('g[transform^="translate(90"] circle');
      const hitAlarm = svg.querySelector('[data-hit-target="alarm"]');
      const focusRing = svg.querySelector('.uif-alarm-focus-ring');
      return {
        focusRingOpacity: getComputedStyle(focusRing).opacity,
        focusRingPointerEvents: getComputedStyle(focusRing).pointerEvents,
        focusRingAriaHidden: focusRing.getAttribute('aria-hidden'),
        hitStroke: getComputedStyle(hitAlarm).stroke,
        linkStroke: linkCircle.getAttribute('stroke'),
        linkAnim: getComputedStyle(linkCircle).animationName,
        activeId: card.shadowRoot.activeElement?.getAttribute('data-hit-target') ?? null,
        openPopup: card.getOpenPopupTarget() ?? null,
      };
    });

    // Healthy, Active Fault, Unknown Telemetry, Pointer Hover -> focus ring stays hidden (opacity 0)
    const stHealthy = await readAlarmUiState();
    assert.equal(stHealthy.focusRingOpacity, '0');
    assert.equal(stHealthy.focusRingPointerEvents, 'none');
    assert.equal(stHealthy.focusRingAriaHidden, 'true');

    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const h = structuredClone(card.hass);
      h.states['binary_sensor.uf_anenji_main_alarm_active'].state = 'on';
      card.hass = h;
      await card.updateComplete;
    });
    const stFault = await readAlarmUiState();
    assert.equal(stFault.focusRingOpacity, '0');
    assert.equal(stFault.linkStroke, '#ff3b30');
    assert.equal(stFault.linkAnim, 'alarmBlink');

    await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const h = structuredClone(card.hass);
      h.states['binary_sensor.uf_anenji_main_alarm_active'].state = 'unavailable';
      card.hass = h;
      await card.updateComplete;
    });
    const stUnk = await readAlarmUiState();
    assert.equal(stUnk.focusRingOpacity, '0');

    const alarmPt420 = await page.evaluate(async () => {
      const card = document.querySelector('universal-inverter-flow');
      const h = structuredClone(card.hass);
      h.states['binary_sensor.uf_anenji_main_alarm_active'].state = 'off';
      card.hass = h;
      await card.updateComplete;
      const r = card.shadowRoot.querySelector('[data-hit-target="alarm"]').getBoundingClientRect();
      return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
    });
    await page.mouse.move(alarmPt420.x, alarmPt420.y);
    assert.equal((await readAlarmUiState()).focusRingOpacity, '0');

    // Mouse Click -> Close Button -> focus ring remains hidden
    await page.mouse.click(alarmPt420.x, alarmPt420.y);
    await page.waitForTimeout(40);
    await page.evaluate(() => document.querySelector('universal-inverter-flow').shadowRoot.querySelector('.uif-popup-close').click());
    await page.waitForTimeout(40);
    const stCloseBtn = await readAlarmUiState();
    assert.equal(stCloseBtn.activeId, 'alarm');
    assert.equal(stCloseBtn.focusRingOpacity, '0');

    // Keyboard Tab -> Enter open -> Escape close + focus ring visible & contained
    await page.evaluate(() => document.querySelector('universal-inverter-flow').shadowRoot.activeElement?.blur());
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      if ((await readAlarmUiState()).activeId === 'alarm') break;
    }
    const stTab = await readAlarmUiState();
    assert.equal(stTab.activeId, 'alarm');
    assert.equal(stTab.focusRingOpacity, '1');
    assert.equal(stTab.hitStroke, 'none');

    await page.keyboard.press('Enter');
    await page.waitForTimeout(40);
    assert.equal((await readAlarmUiState()).openPopup, 'alarm');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(40);
    const stEsc = await readAlarmUiState();
    assert.equal(stEsc.openPopup, null);
    assert.equal(stEsc.activeId, 'alarm');
    assert.equal(stEsc.focusRingOpacity, '1');

    // Space key activation
    await page.keyboard.press('Space');
    await page.waitForTimeout(40);
    assert.equal((await readAlarmUiState()).openPopup, 'alarm');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(40);

    // Other 5 hit targets retain unchanged geometry and still render :focus-visible ring
    const otherTargetsCheck = await page.evaluate(() => {
      const svg = document.querySelector('universal-inverter-flow').shadowRoot.querySelector('svg.uif-svg');
      const expected = {
        solar: { cx: '22', cy: '36', r: '14.3' },
        grid: { cx: '78', cy: '36', r: '14.3' },
        battery: { cx: '22', cy: '84', r: '14.3' },
        home: { cx: '78', cy: '84', r: '14.3' },
        inverter: { cx: '50', cy: '61', r: '13.5' },
      };
      return Object.entries(expected).every(([id, exp]) => {
        const el = svg.querySelector(`[data-hit-target="${id}"]`);
        return el.getAttribute('cx') === exp.cx && el.getAttribute('cy') === exp.cy && el.getAttribute('r') === exp.r;
      });
    });
    assert.equal(otherTargetsCheck, true, `${browserName}: Other 5 hit targets must retain exact geometry`);

    assert.equal(errors.length, 0, `${browserName} console errors: ${errors.join('; ')}`);
    return {
      browser: browserName,
      all6Popups: 'PASS',
      focusTrapAndRestore: 'PASS',
      liveUpdateNoRestart: 'PASS',
      popupModes: 'PASS',
      multiInstanceAndCleanup: 'PASS',
      alarmBoundaryAndFocusRing: 'PASS',
      responsiveMeasurements,
    };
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
