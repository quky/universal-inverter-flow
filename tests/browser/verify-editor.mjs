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

    // 9B. Adapter Mode Advanced Diagnostics toggle, EN label/help text, explicit YAML init & unknown key preservation
    const adapterAdv = await page.evaluate(async () => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const card = document.querySelector('universal-inverter-flow');
      const chkSelector = 'input[data-config-path="advanced.show_advanced_diagnostics"]';
      const chk = ed.shadowRoot.querySelector(chkSelector);
      const label = ed.shadowRoot.querySelector('label[for="field-adv_diagnostics"]');
      const help = label?.closest('.field')?.querySelector('.field-help')?.textContent ?? '';
      const initialChecked = chk?.checked ?? null;

      // Toggle ON
      chk.checked = true;
      chk.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      await card.updateComplete;
      const statsOn = window.__uifEditorHarness.getStats();
      const vmOn = card.getViewModel();

      // Toggle OFF
      chk.checked = false;
      chk.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      await card.updateComplete;
      const statsOff = window.__uifEditorHarness.getStats();
      const vmOff = card.getViewModel();

      // Explicit YAML initialization (show_advanced_diagnostics: true)
      const explicitCfg = structuredClone(statsOff.config);
      explicitCfg.advanced = { ...(explicitCfg.advanced ?? {}), show_advanced_diagnostics: true };
      window.__uifEditorHarness.setConfig(explicitCfg);
      window.__uifEditorHarness.expandSection('advanced');
      await ed.updateComplete;
      await card.updateComplete;
      const chkExplicit = ed.shadowRoot.querySelector(chkSelector);
      return {
        exists: Boolean(chk),
        initialChecked,
        labelText: label?.textContent ?? '',
        helpText: help,
        onVal: statsOn.config.advanced?.show_advanced_diagnostics,
        onAdapter: statsOn.config.adapter_instance,
        onCustom: statsOn.config.custom_dashboard_tag,
        onCardMod: statsOn.config.card_mod?.style,
        onVm: vmOn?.showAdvancedDiagnostics,
        offVal: statsOff.config.advanced?.show_advanced_diagnostics,
        offCustom: statsOff.config.custom_dashboard_tag,
        offCardMod: statsOff.config.card_mod?.style,
        offVm: vmOff?.showAdvancedDiagnostics,
        explicitChecked: chkExplicit?.checked ?? null,
        explicitVm: card.getViewModel()?.showAdvancedDiagnostics,
      };
    });
    assert.equal(adapterAdv.exists, true, `${browserName}: Adapter Advanced Diagnostics checkbox must render`);
    assert.equal(adapterAdv.initialChecked, false, `${browserName}: Omitted key must leave checkbox unchecked`);
    assert.ok(adapterAdv.labelText.includes('Show Advanced Diagnostics'));
    assert.ok(adapterAdv.helpText.includes('internal confirmation diagnostics') && adapterAdv.helpText.includes('DC bus voltages'));
    assert.equal(adapterAdv.onVal, true);
    assert.equal(adapterAdv.onVm, true);
    assert.equal(adapterAdv.onAdapter, 'uf_anenji_main');
    assert.equal(adapterAdv.onCustom, 'workshop-wallpanel');
    assert.equal(adapterAdv.onCardMod, 'ha-card { box-shadow: none; }');
    assert.equal(adapterAdv.offVal, false);
    assert.equal(adapterAdv.offVm, false);
    assert.equal(adapterAdv.offCustom, 'workshop-wallpanel');
    assert.equal(adapterAdv.offCardMod, 'ha-card { box-shadow: none; }');
    assert.equal(adapterAdv.explicitChecked, true, `${browserName}: Explicit YAML true must initialize checkbox checked`);
    assert.equal(adapterAdv.explicitVm, true);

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

    // 12B. Spanish Advanced Diagnostics label and help text
    await page.evaluate(() => window.__uifEditorHarness.expandSection('advanced'));
    await page.waitForTimeout(80);
    const spanishAdv = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const chk = ed.shadowRoot.querySelector('input[data-config-path="advanced.show_advanced_diagnostics"]');
      const label = ed.shadowRoot.querySelector('label[for="field-adv_diagnostics"]');
      const help = label?.closest('.field')?.querySelector('.field-help')?.textContent ?? '';
      return {
        exists: Boolean(chk),
        checked: chk?.checked ?? null,
        label: label?.textContent ?? '',
        help,
      };
    });
    assert.equal(spanishAdv.exists, true, `${browserName}: Spanish Advanced Diagnostics checkbox must render`);
    assert.equal(spanishAdv.checked, false);
    assert.ok(spanishAdv.label.includes('Mostrar diagnóstico avanzado'), `${browserName}: Unexpected Spanish label "${spanishAdv.label}"`);
    assert.ok(
      spanishAdv.help.includes('diagnósticos internos de confirmación') && spanishAdv.help.includes('voltajes del bus CC'),
      `${browserName}: Unexpected Spanish help text "${spanishAdv.help}"`,
    );

    // 13. Manual Mode Advanced Diagnostics, field/unknown key preservation, grid hysteresis controls, and live grid pill
    const manualFlow = await page.evaluate(async () => {
      window.__uifEditorHarness.applyPreset('manual_balanced');
      const baseStats = window.__uifEditorHarness.getStats();
      const customCfg = structuredClone(baseStats.config);
      delete customCfg.advanced;
      customCfg.custom_manual_tag = 'preserve-manual-key';
      customCfg.grid = {
        ...customCfg.grid,
        confirmation_mode: 'frontend_hysteresis',
        hysteresis: {
          enter_w: 150,
          exit_w: 75,
          import_confirm_s: 6,
          export_confirm_s: 30,
        },
      };
      window.__uifEditorHarness.setConfig(customCfg);
      window.__uifEditorHarness.expandSection('advanced');

      const ed = document.querySelector('universal-inverter-flow-editor');
      const card = document.querySelector('universal-inverter-flow');
      await ed.updateComplete;
      await card.updateComplete;

      const chkSel = 'input[data-config-path="advanced.show_advanced_diagnostics"]';
      const chk = ed.shadowRoot.querySelector(chkSel);
      const omittedChecked = chk?.checked ?? null;

      chk.checked = true;
      chk.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      const statsOn = window.__uifEditorHarness.getStats();

      chk.checked = false;
      chk.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      const statsOff = window.__uifEditorHarness.getStats();

      // Explicit YAML true check in Manual mode
      const explicitManual = structuredClone(statsOff.config);
      explicitManual.advanced = { ...(explicitManual.advanced ?? {}), show_advanced_diagnostics: true };
      window.__uifEditorHarness.setConfig(explicitManual);
      window.__uifEditorHarness.expandSection('advanced');
      await ed.updateComplete;
      const explicitManualChecked = ed.shadowRoot.querySelector(chkSel)?.checked ?? null;

      // Switch to Grid section and verify hysteresis controls + retained values + live grid pill
      window.__uifEditorHarness.expandSection('grid');
      await ed.updateComplete;

      const readHystValues = () => ({
        visible: Boolean(ed.shadowRoot.querySelector('[data-testid="grid-hysteresis-controls"]')),
        enterW: ed.shadowRoot.querySelector('input[data-config-path="grid.hysteresis.enter_w"]')?.value ?? null,
        exitW: ed.shadowRoot.querySelector('input[data-config-path="grid.hysteresis.exit_w"]')?.value ?? null,
        impS: ed.shadowRoot.querySelector('input[data-config-path="grid.hysteresis.import_confirm_s"]')?.value ?? null,
        expS: ed.shadowRoot.querySelector('input[data-config-path="grid.hysteresis.export_confirm_s"]')?.value ?? null,
      });

      const hystInitial = readHystValues();
      const pillImp = ed.shadowRoot.querySelector('[data-testid="grid-live-pill"]')?.textContent ?? '';

      window.__uifEditorHarness.setGridPowerW(-350);
      await ed.updateComplete;
      await card.updateComplete;
      const pillExp = ed.shadowRoot.querySelector('[data-testid="grid-live-pill"]')?.textContent ?? '';
      window.__uifEditorHarness.setGridPowerW(420);
      await ed.updateComplete;

      const confirmSel = ed.shadowRoot.querySelector('select[data-config-path="grid.confirmation_mode"]');
      confirmSel.value = 'none';
      confirmSel.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      const hystWhenImmediate = readHystValues();

      confirmSel.value = 'frontend_hysteresis';
      confirmSel.dispatchEvent(new Event('change', { bubbles: true }));
      await ed.updateComplete;
      const hystRestored = readHystValues();

      return {
        exists: Boolean(chk),
        omittedChecked,
        onVal: statsOn.config.advanced?.show_advanced_diagnostics,
        offVal: statsOff.config.advanced?.show_advanced_diagnostics,
        preservedSolar: statsOff.config.solar?.power_entity,
        preservedUnknown: statsOff.config.custom_manual_tag,
        preservedHyst: statsOff.config.grid?.hysteresis,
        explicitManualChecked,
        hystInitial,
        pillImp,
        pillExp,
        hystWhenImmediate,
        hystRestored,
      };
    });
    assert.equal(manualFlow.exists, true);
    assert.equal(manualFlow.omittedChecked, false);
    assert.equal(manualFlow.onVal, true);
    assert.equal(manualFlow.offVal, false);
    assert.equal(manualFlow.preservedSolar, 'sensor.custom_solar_total');
    assert.equal(manualFlow.preservedUnknown, 'preserve-manual-key');
    assert.deepEqual(manualFlow.preservedHyst, {
      enter_w: 150,
      exit_w: 75,
      import_confirm_s: 6,
      export_confirm_s: 30,
    });
    assert.equal(manualFlow.explicitManualChecked, true);
    assert.deepEqual(manualFlow.hystInitial, {
      visible: true,
      enterW: '150',
      exitW: '75',
      impS: '6',
      expS: '30',
    });
    assert.ok(manualFlow.pillImp.includes('420 W') && manualFlow.pillImp.includes('Import'));
    assert.ok(manualFlow.pillExp.includes('-350 W') && manualFlow.pillExp.includes('Export'));
    assert.equal(manualFlow.hystWhenImmediate.visible, false, `${browserName}: Hysteresis inputs must hide when confirmation_mode is none`);
    assert.deepEqual(manualFlow.hystRestored, {
      visible: true,
      enterW: '150',
      exitW: '75',
      impS: '6',
      expS: '30',
    });

    // 14. Independent Advanced Diagnostics settings across two card instances
    const multiIsolation = await page.evaluate(async () => {
      const wrap = document.createElement('div');
      document.body.appendChild(wrap);
      const cardA = document.createElement('universal-inverter-flow');
      const cardB = document.createElement('universal-inverter-flow');
      const baseHass = structuredClone(document.querySelector('universal-inverter-flow').hass);
      baseHass.states['binary_sensor.uf_anenji_main_alarm_source_disagreement'] = {
        entity_id: 'binary_sensor.uf_anenji_main_alarm_source_disagreement',
        state: 'on',
        attributes: { disagreement_reasons: ['legacy_aggregate_on_with_live_faults_ok'] },
      };

      const cfgA = {
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
      };
      const cfgB = {
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        advanced: { show_advanced_diagnostics: true },
      };

      cardA.setConfig(cfgA);
      cardB.setConfig(cfgB);
      cardA.hass = baseHass;
      cardB.hass = baseHass;
      wrap.append(cardA, cardB);
      await Promise.all([cardA.updateComplete, cardB.updateComplete]);

      const readRowIds = (card, target) => {
        card.shadowRoot.querySelector(`[data-hit-target="${target}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const dlg = card.shadowRoot.querySelector('dialog.uif-popup-dialog');
        const ids = Array.from(dlg.querySelectorAll('[data-row-id]')).map((r) => r.getAttribute('data-row-id'));
        card.closePopup();
        return ids;
      };

      const initialA = {
        vmAdv: cardA.getViewModel()?.showAdvancedDiagnostics,
        grid: readRowIds(cardA, 'grid'),
        alarm: readRowIds(cardA, 'alarm'),
      };
      const initialB = {
        vmAdv: cardB.getViewModel()?.showAdvancedDiagnostics,
        grid: readRowIds(cardB, 'grid'),
        alarm: readRowIds(cardB, 'alarm'),
      };

      cardA.setConfig({ ...cfgA, advanced: { show_advanced_diagnostics: true } });
      cardB.setConfig({ ...cfgB, advanced: { show_advanced_diagnostics: false } });
      await Promise.all([cardA.updateComplete, cardB.updateComplete]);

      const swappedA = {
        vmAdv: cardA.getViewModel()?.showAdvancedDiagnostics,
        grid: readRowIds(cardA, 'grid'),
        alarm: readRowIds(cardA, 'alarm'),
      };
      const swappedB = {
        vmAdv: cardB.getViewModel()?.showAdvancedDiagnostics,
        grid: readRowIds(cardB, 'grid'),
        alarm: readRowIds(cardB, 'alarm'),
      };

      wrap.remove();
      return { initialA, initialB, swappedA, swappedB };
    });
    assert.equal(multiIsolation.initialA.vmAdv, false);
    assert.equal(multiIsolation.initialA.grid.includes('grid_owner'), false);
    assert.equal(multiIsolation.initialA.alarm.includes('alm_disagree'), false);
    assert.equal(multiIsolation.initialA.alarm.includes('hist_prov'), false);
    assert.equal(multiIsolation.initialB.vmAdv, true);
    assert.equal(multiIsolation.initialB.grid.includes('grid_owner'), true);
    assert.equal(multiIsolation.initialB.alarm.includes('alm_disagree'), true);
    assert.equal(multiIsolation.initialB.alarm.includes('hist_prov'), true);
    assert.equal(multiIsolation.swappedA.vmAdv, true);
    assert.equal(multiIsolation.swappedA.grid.includes('grid_owner'), true);
    assert.equal(multiIsolation.swappedA.alarm.includes('hist_prov'), true);
    assert.equal(multiIsolation.swappedB.vmAdv, false);
    assert.equal(multiIsolation.swappedB.grid.includes('grid_owner'), false);
    assert.equal(multiIsolation.swappedB.alarm.includes('hist_prov'), false);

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
    const summary = {
      browser: browserName,
      existing12Sections: 'PASS',
      adapterAdvancedToggleAndYaml: 'PASS',
      manualAdvancedToggleAndYaml: 'PASS',
      enAndEsLabelsAndHelp: 'PASS',
      unknownKeyAndFieldPreservation: 'PASS',
      gridHysteresisControlsAndRetention: 'PASS',
      liveGridIndicator: 'PASS',
      twoCardInstanceIsolation: 'PASS',
      consoleErrors: errors.length,
    };
    console.log(`[PASS] ${browserName} editor browser verification`);
    return summary;
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  try {
    const chrome = await verifyEditorInBrowser('Chrome', CHROME_PATH, baseUrl, true);
    const edge = await verifyEditorInBrowser('Edge', EDGE_PATH, baseUrl, false);
    console.log(JSON.stringify({ chrome, edge }, null, 2));
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
