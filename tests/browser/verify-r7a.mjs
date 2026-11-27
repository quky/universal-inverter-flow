/**
 * Real-browser (Chrome & Edge) verification for UF-04-R7A Physical HA QA Corrections:
 * 1. Exclusive single-open accordion across all 8 sections, manual close, persistence across live hass ticks/edits,
 *    and zero spurious config-changed emissions.
 * 2. Adapter Mode topology consistency (explicit grid.topology: split_phase and live ac_voltage phase_topology
 *    attribute reflection without silent config mutation).
 * 3. Spanish localization corrections: Battery operating states (Discharging -> Descargando, etc.),
 *    Grid terminology (Fase partida, Origen de la confirmación, Confirmado por el servidor,
 *    Estado previo a la confirmación, Indicadores confirmados),
 *    Alarm/Diagnostics identifiers + ESPHome P09 (0xCF08-0xD0F8) provenance translation + raw ID preservation,
 *    and readable multiline layout (data-multiline="true") with zero horizontal overflow on desktop & 375px mobile.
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

async function verifyR7AInBrowser(browserName, executablePath, baseUrl, captureScreenshots) {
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

    // 1. Exclusive accordion behavior across all 8 sections & persistence across live hass ticks / setConfig
    const startEmits = await page.evaluate(() => window.__uifEditorHarness.getStats().emitCount);
    const sectionOrder = ['general', 'solar', 'battery', 'grid', 'home', 'inverter', 'appearance', 'advanced'];

    // Starts with only General open
    const initialExpanded = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return Array.from(ed.shadowRoot.querySelectorAll('[data-section-toggle]'))
        .filter((b) => b.getAttribute('aria-expanded') === 'true')
        .map((b) => b.getAttribute('data-section-toggle'));
    });
    assert.deepEqual(initialExpanded, ['general'], `${browserName}: General must initially be the only open section`);

    for (const sec of sectionOrder.slice(1)) {
      await page.evaluate((id) => {
        const ed = document.querySelector('universal-inverter-flow-editor');
        ed.shadowRoot.querySelector(`[data-section-toggle="${id}"]`).click();
      }, sec);
      await page.waitForTimeout(40);
      const openList = await page.evaluate(() => {
        const ed = document.querySelector('universal-inverter-flow-editor');
        return Array.from(ed.shadowRoot.querySelectorAll('[data-section-toggle]'))
          .filter((b) => b.getAttribute('aria-expanded') === 'true')
          .map((b) => b.getAttribute('data-section-toggle'));
      });
      assert.deepEqual(openList, [sec], `${browserName}: Opening ${sec} must close all other sections`);
    }

    // Live hass tick preserves open section ('advanced')
    await page.locator('#batSimRange').evaluate((el) => {
      el.value = '600';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(40);
    const openAfterTick = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return Array.from(ed.shadowRoot.querySelectorAll('[data-section-toggle]'))
        .filter((b) => b.getAttribute('aria-expanded') === 'true')
        .map((b) => b.getAttribute('data-section-toggle'));
    });
    assert.deepEqual(openAfterTick, ['advanced'], `${browserName}: Live telemetry must preserve open accordion section`);

    // Clicking open section closes it cleanly (0 open) & emits 0 config-changed events
    await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      ed.shadowRoot.querySelector('[data-section-toggle="advanced"]').click();
    });
    await page.waitForTimeout(40);
    const zeroOpen = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      return Array.from(ed.shadowRoot.querySelectorAll('[data-section-toggle]'))
        .filter((b) => b.getAttribute('aria-expanded') === 'true')
        .map((b) => b.getAttribute('data-section-toggle'));
    });
    assert.deepEqual(zeroOpen, [], `${browserName}: Clicking active open section must close it`);
    const endEmits = await page.evaluate(() => window.__uifEditorHarness.getStats().emitCount);
    assert.equal(endEmits, startEmits, `${browserName}: Accordion interaction must never emit config-changed`);

    // 2. Topology consistency in Adapter Mode (explicit YAML + live attribute fallback without mutation)
    await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      ed.shadowRoot.querySelector('[data-section-toggle="general"]').click();
      window.__uifEditorHarness.setConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        language: 'es',
        grid: { topology: 'split_phase', ac_voltage_reference: 'l_l' },
        appearance: { chevron_width_scale: 0.6, show_flow_centerline: false, popup_mode: 'builtin' },
      });
    });
    await page.waitForTimeout(80);
    const yamlTopology = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const card = document.querySelector('universal-inverter-flow');
      const sel = ed.shadowRoot.querySelector('select[data-config-path="grid.topology"]');
      return {
        editorVal: sel?.value,
        selectedText: sel?.options[sel.selectedIndex]?.textContent,
        cardTopology: card.getViewModel()?.diagnostics?.grid?.topology,
      };
    });
    assert.equal(yamlTopology.editorVal, 'split_phase', `${browserName}: General editor must display YAML split_phase`);
    assert.equal(yamlTopology.selectedText, 'Fase partida (L1 / L2)', `${browserName}: Expected Spanish Fase partida option`);
    assert.equal(yamlTopology.cardTopology, 'split_phase', `${browserName}: Card ViewModel topology must match split_phase`);
    if (captureScreenshots) {
      await savePng(page.locator('#workbench'), 'r7a_01_exclusive_accordion_split_phase.png');
    }

    // Live ac_voltage attribute reflection when grid.topology omitted from YAML (must NOT silently mutate config)
    const emitsBeforeAttrCheck = await page.evaluate(() => window.__uifEditorHarness.getStats().emitCount);
    await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const card = document.querySelector('universal-inverter-flow');
      const clonedHass = structuredClone(ed.hass);
      clonedHass.states['sensor.uf_anenji_main_ac_voltage'].attributes.phase_topology = 'split_phase';
      ed.hass = clonedHass;
      card.hass = clonedHass;
      window.__uifEditorHarness.setConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        language: 'es',
      });
    });
    await page.waitForTimeout(80);
    const attrTopology = await page.evaluate(() => {
      const ed = document.querySelector('universal-inverter-flow-editor');
      const sel = ed.shadowRoot.querySelector('select[data-config-path="grid.topology"]');
      return {
        editorVal: sel?.value,
        savedGridTopology: ed.getConfig().grid?.topology ?? null,
        emitCount: window.__uifEditorHarness.getStats().emitCount,
      };
    });
    assert.equal(attrTopology.editorVal, 'split_phase');
    assert.equal(attrTopology.savedGridTopology, null, `${browserName}: Attribute fallback must not mutate saved config`);
    assert.equal(attrTopology.emitCount, emitsBeforeAttrCheck);

    // 3. Spanish popups: Battery operating state, Grid terminology, Alarm diagnostics + P09 provenance + multiline
    await page.evaluate(() => {
      const card = document.querySelector('universal-inverter-flow');
      const h = structuredClone(card.hass);
      h.states['sensor.uf_anenji_main_battery_operating_mode'] = {
        entity_id: 'sensor.uf_anenji_main_battery_operating_mode',
        state: 'Discharging',
        attributes: {},
      };
      h.states['binary_sensor.uf_anenji_main_alarm_active'].attributes = {
        ...h.states['binary_sensor.uf_anenji_main_alarm_active'].attributes,
        alarm_classification: 'no_primary_fault_asserted',
        raw_fault_alarm: 'OK',
        alarm_word_3_raw: 0,
        historical_fault_text: 'Fault 49: BMS Communication Error (signature)',
        historical_fault_latest: '0x0049 (raw register 759F)',
        historical_fault_provenance: 'reconstructed_from_live_ram_unverified_not_p09_memory',
      };
      h.states['sensor.uf_anenji_main_alarm_code'] = {
        entity_id: 'sensor.uf_anenji_main_alarm_code',
        state: '0x0049',
        attributes: {
          record_role: 'historical_reconstructed_display',
          is_reconstructed_from_live_telemetry: true,
          reads_inverter_p09_fault_memory: false,
          reliability_warning:
            'Reconstructed by ESPHome from live RAM when Count/Pointer changed; does not read P09 (0xCF08-0xD0F8) inverter fault memory and may contain empirical Fault 49 signature text.',
        },
      };
      h.states['binary_sensor.uf_anenji_main_alarm_source_disagreement'] = {
        entity_id: 'binary_sensor.uf_anenji_main_alarm_source_disagreement',
        state: 'on',
        attributes: {
          disagreement_reasons: [
            'legacy_aggregate_active_while_primary_clear',
            'empirical_signature_active_while_primary_clear',
          ],
        },
      };
      card.hass = h;
      card.setConfig({
        type: 'custom:universal-inverter-flow',
        mode: 'adapter',
        adapter_instance: 'uf_anenji_main',
        language: 'es',
        grid: { topology: 'split_phase' },
        advanced: { show_advanced_diagnostics: true },
      });
    });
    await page.waitForTimeout(80);

    // Battery Spanish popup check
    await page.evaluate(() => {
      document.querySelector('universal-inverter-flow')
        .shadowRoot.querySelector('[data-hit-target="battery"]')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForTimeout(60);
    const batVal = await page.evaluate(() =>
      document.querySelector('universal-inverter-flow')
        .shadowRoot.querySelector('[data-row-id="bat_state"] .uif-popup-val')?.textContent,
    );
    assert.equal(batVal, 'Descargando', `${browserName}: Battery operating mode Discharging must render Descargando`);
    await page.evaluate(() => document.querySelector('universal-inverter-flow').closePopup());

    // Grid Spanish popup check
    await page.evaluate(() => {
      document.querySelector('universal-inverter-flow')
        .shadowRoot.querySelector('[data-hit-target="grid"]')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForTimeout(80);
    const gridDlgCheck = await page.evaluate(() => {
      const dlg = document.querySelector('universal-inverter-flow').shadowRoot.querySelector('dialog.uif-popup-dialog');
      const body = dlg.querySelector('.uif-popup-body');
      return {
        text: dlg.textContent,
        overflowX: body.scrollWidth - body.clientWidth,
      };
    });
    for (const term of ['Fase partida', 'Origen de la confirmación', 'Confirmado por el servidor', 'Estado previo a la confirmación', 'Indicadores confirmados']) {
      assert.ok(gridDlgCheck.text.includes(term), `${browserName}: Grid popup missing Spanish term "${term}"`);
    }
    assert.ok(gridDlgCheck.overflowX <= 1, `${browserName}: Grid popup horizontal overflow=${gridDlgCheck.overflowX}`);
    if (captureScreenshots) {
      await savePng(page.locator('universal-inverter-flow').locator('dialog.uif-popup-dialog'), 'r7a_02_es_grid_popup.png');
    }
    await page.evaluate(() => document.querySelector('universal-inverter-flow').closePopup());

    // Alarm Spanish popup + multiline + P09 provenance + raw ID preservation + 375px mobile check
    await page.evaluate(() => {
      document.querySelector('universal-inverter-flow')
        .shadowRoot.querySelector('[data-hit-target="alarm"]')
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForTimeout(80);
    const alarmCheck = await page.evaluate(() => {
      const dlg = document.querySelector('universal-inverter-flow').shadowRoot.querySelector('dialog.uif-popup-dialog');
      const body = dlg.querySelector('.uif-popup-body');
      const histRawRow = dlg.querySelector('[data-row-id="hist_raw"]');
      const almRawRow = dlg.querySelector('[data-row-id="alm_raw"]');
      const codeNote = dlg.querySelector('[data-row-id="alm_code"] .uif-popup-note')?.textContent ?? '';
      const provNote = dlg.querySelector('[data-row-id="hist_prov"] .uif-popup-note')?.textContent ?? '';
      return {
        text: dlg.textContent,
        histRawMultiline: histRawRow?.getAttribute('data-multiline'),
        almRawMultiline: almRawRow?.getAttribute('data-multiline'),
        codeNote,
        provNote,
        overflowX: body.scrollWidth - body.clientWidth,
      };
    });
    assert.ok(alarmCheck.text.includes('Sin falla primaria activa'));
    assert.ok(alarmCheck.text.includes('Registros e indicadores sin procesar'));
    assert.ok(alarmCheck.text.includes('Código histórico sin procesar'));
    assert.ok(alarmCheck.codeNote.includes('Reconstruido por ESPHome desde la RAM en vivo'));
    assert.ok(alarmCheck.codeNote.includes('P09 (0xCF08-0xD0F8)'));
    assert.ok(alarmCheck.provNote.includes('reconstructed_from_live_ram_unverified_not_p09_memory'));
    assert.equal(alarmCheck.histRawMultiline, 'true');
    assert.equal(alarmCheck.almRawMultiline, 'true');
    assert.ok(alarmCheck.overflowX <= 1, `${browserName}: Alarm popup desktop horizontal overflow=${alarmCheck.overflowX}`);
    if (captureScreenshots) {
      await savePng(page.locator('universal-inverter-flow').locator('dialog.uif-popup-dialog'), 'r7a_03_es_alarm_multiline_popup.png');
    }

    // Mobile 375px zero horizontal overflow check on alarm popup
    await page.setViewportSize({ width: 375, height: 820 });
    await page.waitForTimeout(80);
    const mobilePopupOverflow = await page.evaluate(() => {
      const body = document.querySelector('universal-inverter-flow').shadowRoot.querySelector('.uif-popup-body');
      return body.scrollWidth - body.clientWidth;
    });
    assert.ok(mobilePopupOverflow <= 1, `${browserName}: Mobile 375px alarm popup overflow=${mobilePopupOverflow}`);

    assert.equal(errors.length, 0, `${browserName} R7A browser errors: ${errors.join(' | ')}`);
    console.log(`[PASS] ${browserName} UF-04-R7A browser verification`);
  } finally {
    await browser.close();
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyR7AInBrowser('Chrome', CHROME_PATH, baseUrl, true);
    await verifyR7AInBrowser('Edge', EDGE_PATH, baseUrl, false);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
