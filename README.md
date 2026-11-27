# Universal Inverter Flow (`0.1.0-alpha.1`)

Standalone, manufacturer-independent Home Assistant Lovelace energy flow card displaying **Solar**, **Battery**, **Grid**, **Household Load**, **Inverter Status**, and **Alarm / Link Diagnostics** without requiring `custom:button-card`, `browser_mod`, or any manufacturer-specific backend package.

> **Alpha Pre-Release Notice:** Version `0.1.0-alpha.1` has completed local unit and Chrome/Edge automated verification through `UF-04-R7B`, as well as controlled physical Home Assistant QA on live Anenji inverter telemetry (`UF-04-R7` / `UF-04-R7A` observed scope). Physical Home Assistant verification of `UF-04-R7B` responsive sizing, natural physical power/fault transitions, long-duration operational stability, SRNE inverter testing, and HACS publication remain **pending** (see [Release Status & Known Limitations](#release-status--known-limitations)). Licensed under the [MIT License](LICENSE).

---

## Live Demonstration

![Universal Inverter Flow Demo](docs/images/universal-inverter-flow-demo.gif)

---

## Hardware & Inverter Integration Guides

Universal Inverter Flow is hardware-agnostic on the frontend and works through configurable Home Assistant entity mappings. If you are building the physical **RS485 → ESPHome → Home Assistant** telemetry bridge:

- **[Documentation Hub](docs/README.md)** — Hardware guides, configuration examples, and validation status overview.
- **[Illustrated Hardware Bill of Materials](docs/hardware/bill-of-materials.md)** — Shopping guide separating **required production hardware**, **initial setup equipment**, and **optional bench equipment**, with official manufacturer links.
- **[SRNE `SPI-16K-UP` Installation Guide](docs/inverters/srne-spi-16k-up.md)** *(Synthetic Bench-Tested Only · Physical Inverter Validation Pending)* — Proposed production architecture, WiFi Port 1 RJ45 pinout & continuity checks, and Waveshare `ESP32-S3-RS485-CAN-U` (`SKU 34781`) terminals & termination jumpers (`#16`/`#17`).
- **[SRNE Configuration Examples](docs/examples/srne/README.md)** *(Synthetic Bench-Tested Only · Physical Inverter Validation Pending)* — Complete read-only [ESPHome example](docs/examples/srne/srne-esp32-esphome.yaml) and split-phase [Universal Inverter Flow card example](docs/examples/srne/srne-universal-inverter-flow.yaml).
- **[Anenji 12 kW Split-Phase Guide](https://github.com/quky/Anenji-12KW-48V-Hybrid-split-phas)** *(Physically Validated — External Repository)* — Separate reference repository for Anenji 12 kW Modbus RTU / ESPHome wiring.

---

## Key Capabilities

- **Strictly Read-Only:** Never calls `hass.callService`, never toggles switches, and never writes inverter registers. Emits only `config-changed` (visual editor) and native `hass-more-info` drill-downs.
- **Zero External Runtime Dependencies:** Built as a single self-contained Lit v3 ES module ([`dist/universal-inverter-flow.js`](dist/universal-inverter-flow.js)); third-party bundled notices are preserved in [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
- **Responsive Square Default Sizing (`UF-04-R7B`):**
  - Renders with fluid `1:1` CSS `aspect-ratio` (`width: 100%; height: 100%;`) without fixed pixel dimensions, eliminating excessive vertical space in narrow containers (including Home Assistant Card Picker previews) and scaling proportionally across mobile, tablet, and desktop views.
  - Declares Home Assistant Sections defaults via `getGridOptions()` (`columns: 12`, `rows: 'auto'`, `min_columns: 4`, `max_columns: 12`, `min_rows: 4`) and Masonry estimate `getCardSize(): 7` so newly added cards use automatic row sizing without manual Layout adjustment.
  - Preserves explicit user-defined `grid_options` overrides cleanly while keeping the internal `<svg viewBox="0 0 100 100">` diagram unstretched (`preserveAspectRatio="xMidYMid meet"`).
- **Two First-Class Configuration Modes:**
  1. **Universal Adapter Mode** — Auto-discovers standard `uf_<slug>_*` entities (optional adapter package) while supporting partial `overrides.*` and resolving optional `grid.topology` / `grid.ac_voltage_reference` consistently between YAML and live adapter metadata.
  2. **Manual Entity Mapping Mode** — Maps directly to existing Home Assistant `sensor`, `binary_sensor`, and `switch` entities from any solar/inverter integration.
- **Exclusive Accordion Visual Configuration Editor (`UF-04-R5` – `UF-04-R7A`):**
  - 8 collapsible Lovelace UI sections (`General`, `Solar`, `Battery`, `Grid`, `Home`, `Inverter`, `Appearance`, `Advanced`) enforcing single-open exclusive accordion behavior, manual close of the active section, preserved open section across live telemetry ticks and edits, and zero spurious `config-changed` events.
  - Prioritizes compatible measurement units and device classes in pickers without hiding unannotated sensors or erasing unavailable entities.
- **English & Spanish Localization (`en` / `es`):**
  - Full card, diagnostic popup, validation message, and custom editor localization (`language: auto | en | es`), including battery operating states, Spanish grid confirmation terminology, recognized alarm/disagreement identifiers, and multiline ESPHome historical provenance records with preserved raw technical IDs.
  - **Native HA Selector Placeholder Behavior:** When rendering inside Home Assistant, the native `<ha-selector>` entity picker's `"Select an entity"` placeholder follows the **Home Assistant user profile language** rather than the card-level `language` option; native selector behavior is preserved intentionally without Shadow DOM workarounds.
- **Standalone Built-in Diagnostic Popups:** Accessible top-layer native `<dialog>` details on every node and alarm indicator, or configurable `more_info` / `none`.

---

## Manual Installation (Home Assistant)

1. Copy the single compiled bundle [`dist/universal-inverter-flow.js`](dist/universal-inverter-flow.js) to your Home Assistant `www` directory (matching your chosen Lovelace resource path):
   ```text
   /config/www/universal-inverter-flow/universal-inverter-flow.js
   ```
2. Add the Lovelace JavaScript module resource in Home Assistant (**Settings → Dashboards → Resources → Add Resource**):
   - **URL:** `/local/universal-inverter-flow/universal-inverter-flow.js?v=0.1.0-alpha.1` *(bump or update the query parameter after replacing the file to bypass browser cache)*
   - **Resource type:** `JavaScript Module`
3. Reload the browser and add **Universal Inverter Flow** from the dashboard **Add Card** dialog (`type: custom:universal-inverter-flow`).

*(HACS metadata in [`hacs.json`](hacs.json) is prepared for future release packaging, but HACS installation and public publication are not yet completed or verified.)*

---

## Configuration Reference & Examples

### 1. Automatic Adapter Mode

```yaml
type: custom:universal-inverter-flow
mode: adapter
adapter_instance: uf_site_a
title: Main Solar Flow
appearance:
  chevron_width_scale: 0.60
  show_flow_centerline: false
  popup_mode: builtin
```

### 2. Manual Mode — Single-Phase Signed Net Grid Sensor (`frontend_hysteresis`)

```yaml
type: custom:universal-inverter-flow
mode: manual
title: Home Solar
solar:
  power_entity: sensor.inverter_pv_power
  voltage_entity: sensor.inverter_pv1_voltage
  voltage_strategy: primary_mppt
battery:
  soc_entity: sensor.bms_soc
  power_mode: signed_positive_discharge
  power_entity: sensor.bms_power
  voltage_entity: sensor.bms_voltage
grid:
  topology: single_phase
  ac_voltage_reference: l_n
  power_mode: signed_positive_import
  power_entity: sensor.grid_net_power
  confirmation_mode: frontend_hysteresis
  hysteresis:
    enter_w: 120
    exit_w: 60
    import_confirm_s: 4
    export_confirm_s: 24
home:
  power_entity: sensor.house_load_power
appearance:
  chevron_width_scale: 0.60
  show_flow_centerline: false
  popup_mode: builtin
  max_power_w: 3200
  throughput_max_w: 6000
  idle_threshold_w: 25
```

### 3. Manual Mode — Split-Phase with Separate Import & Export Sensors

```yaml
type: custom:universal-inverter-flow
mode: manual
battery:
  soc_entity: sensor.battery_soc
  power_mode: signed_positive_charge
  power_entity: sensor.battery_power
grid:
  topology: split_phase
  ac_voltage_reference: l_l
  power_mode: split_import_export
  import_power_entity: sensor.grid_import_w
  export_power_entity: sensor.grid_export_w
  confirmation_mode: frontend_hysteresis
  l1_voltage_entity: sensor.grid_l1_voltage
  l1_current_entity: sensor.grid_l1_current
  l2_voltage_entity: sensor.grid_l2_voltage
  l2_current_entity: sensor.grid_l2_current
solar:
  power_entity: sensor.pv_total_w
  voltage_strategy: max_active_mppt
  mppt1_voltage_entity: sensor.pv1_voltage
  mppt2_voltage_entity: sensor.pv2_voltage
home:
  power_entity: sensor.home_total_w
  phase_l1_power_entity: sensor.home_l1_w
  phase_l2_power_entity: sensor.home_l2_w
```

### 4. Optional Explicit Dashboard Layout Override (Home Assistant Sections)

Default sizing uses `columns: 12` and `rows: 'auto'` automatically—no `grid_options` block is required. If you want an explicit fixed Sections layout (for example via the **Layout** tab or YAML), user-defined `grid_options` are preserved without stretching the SVG:

```yaml
type: custom:universal-inverter-flow
mode: adapter
adapter_instance: uf_site_a
grid_options:
  columns: 12
  rows: 4
```

### 5. Advanced Diagnostics (`advanced.show_advanced_diagnostics`)

By default (`false`), built-in node popups focus on production essentials so everyday dashboards remain concise and readable:

- **Always Visible in Normal Mode:** Electrical power, voltage, current, SOC (including low-SOC warnings), temperatures, inverter operating status, confirmed supply mode (when configured), rated active power, serial number, firmware version, unknown alarm telemetry alerts, and **all confirmed active alarms** (including active fault descriptions, fault codes, and associated reliability warnings).
- **Hidden Until Enabled (`show_advanced_diagnostics: true`):** Internal grid confirmation diagnostics (`Confirmation Owner`, `Raw Candidate`, confirmed flags), battery active telemetry source, positive/negative DC bus voltages, low-level hardware version strings, raw alarm register bitfields, non-blocking source discrepancies, `Raw ID` technical identifiers, and non-blocking historical fault records.

Enabling or disabling Advanced Diagnostics is per card, works identically in both Adapter and Manual modes, and **never alters calculations, alarm detection, grid confirmation, state machines, or power flow animations**.

- **Visual Editor:** Open the **Advanced** section and toggle **Show Advanced Diagnostics**.
- **YAML Example:**

```yaml
type: custom:universal-inverter-flow
mode: manual
advanced:
  show_advanced_diagnostics: true
```

### 6. Battery Sign Convention Reference

The card **never guesses battery polarity** from sensor names. Always pick the matching `battery.power_mode`:

| Mode | Positive (`+ W`) | Negative (`- W`) |
|---|---|---|
| `signed_positive_discharge` | Battery **Discharging** | Battery **Charging** |
| `signed_positive_charge` | Battery **Charging** | Battery **Discharging** |
| `split_charge_discharge` | Uses separate `charge_power_entity` + `discharge_power_entity` magnitudes | — |

### 7. Approved Visual & Layout Defaults

| Parameter / API | Default | Notes |
|---|---|---|
| `getGridOptions()` | `columns: 12, rows: 'auto', min_columns: 4, max_columns: 12, min_rows: 4` | Responsive Sections default (`1:1` square via CSS `aspect-ratio`) |
| `getCardSize()` | `7` | Masonry column height estimate (`~350 px`) |
| `appearance.chevron_width_scale` | `0.60` | Range `0.40–1.00` (visual only) |
| `appearance.show_flow_centerline` | `false` | Optional geometric guide |
| `appearance.popup_mode` | `builtin` | `builtin` \| `more_info` \| `none` |
| `appearance.max_power_w` | `3200` | Visual scaling reference only |
| `appearance.throughput_max_w` | `6000` | Visual scaling maximum only |
| `appearance.idle_threshold_w` | `25` | Idle deadband (W) |
| `advanced.flow_smooth_tau_ms` | `650` | Animation smoothing constant (ms) |
| `advanced.flow_speed_curve` | `0.72` | Animation speed gamma exponent |
| `advanced.debug_hit` | `false` | Hit target overlay debug aid |
| `advanced.show_advanced_diagnostics` | `false` | Show developer/commissioning diagnostics in popups |
| `grid.hysteresis` | `120 / 60 W, 4s / 24s` | Manual raw sensor confirmation |

---

## Development, Build & Testing

All commands run from the `universal-inverter-flow` repository root:

```bash
npm install
npm run typecheck
npm test
npm run build
```

### Automated Browser Verification Scripts (Playwright)

After running `npm run build`, browser verification suites test [`dist/universal-inverter-flow.js`](dist/universal-inverter-flow.js) in real headless **Google Chrome** and **Microsoft Edge**:

- `npm run test:browser` — SVG geometric chevron alignment (`<= 0.25 CSS px`), offscreen suspension/resume, reduced-motion, and scenario captures.
- `npm run test:popups` — All 6 built-in diagnostic popups, live updates, focus trap, and multi-instance cleanup.
- `npm run test:editor` — 8-section visual configuration editor, discovery, validation, Spanish localization, and `375 px` mobile layout.
- `npm run test:r6` — Compatible entity prioritization, unselected sign placeholders, missing/unavailable telemetry distinction, and wrapped historical alarm records.
- `npm run test:r6a` — Frontend hysteresis grid confirmation status synchronization (`24 s` export / `4 s` import) between card and editor.
- `npm run test:r7a` — Exclusive accordion behavior, Adapter Mode topology consistency, Spanish diagnostic translations, and multiline alarm layout.
- `npm run test:r7b` — Responsive `1:1` sizing across `320`, `375`, `480`, `600`, `768 px`, simulated Card Picker (`240 × 240 px`), Sections default (`480 × 480 px`), explicit `grid_options`, and multi-instance grids.

> **Windows Browser Path Limitation:** The `tests/browser/verify-*.mjs` scripts currently reference fixed Windows executable paths (`C:\Program Files\Google\Chrome\Application\chrome.exe` and `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`). On non-Windows hosts or custom browser installations, these executable paths must be adjusted before running `test:*` Playwright scripts. Generated verification images in `preview/screenshots/` and local backup bundles in `backups/` are excluded from Git via [`.gitignore`](.gitignore).

---

## Troubleshooting & Limitations

- **Unavailable or Missing Sensors:** Displayed explicitly as `N/A` in the card/popups and flagged with warnings in the visual editor without deleting your configured entity IDs or silently coercing missing sensors to `0 W`. Valid `0 W` telemetry always remains distinct from `unavailable`.
- **Ambiguous Battery or Grid Sign Errors:** Occur if a single power entity is selected without choosing `battery.power_mode` or `grid.power_mode`. Select the explicit polarity matching your sensor (check the editor's live interpretation badge).
- **Representative PV Voltage:** Never sum independent MPPT voltages. Use a dedicated PV voltage entity or `voltage_strategy: max_active_mppt` / `primary_mppt`.
- **Independent Home Power:** Inverter AC output may exclude bypass or grid-mixed household loads—map an independent whole-home CT/load sensor where available.
- **Native `<ha-selector>` Entity Picker Placeholder Language:** Home Assistant renders the `"Select an entity"` placeholder inside `<ha-selector>` from the Home Assistant user profile locale (`hass.localize`) rather than card-level `language` settings.
- **Home Assistant `hui-card-picker` Outer Framing:** While the card renders at `1:1` proportions (`UF-04-R7B`), outer tile framing/scaling inside Home Assistant's native **Add Card** picker dialog is controlled by Home Assistant frontend.

---

## Release Status & Known Limitations

### Completed Local & Physical Validation Scope
- **Local Automated Suite (Through `UF-04-R7B`):** TypeScript strict typecheck (`0` errors), Vitest unit suite (`62 / 62` across `11` files), and headless Chrome + Edge browser suites (`test:browser`, `test:popups`, `test:editor`, `test:r6`, `test:r6a`, `test:r7a`, `test:r7b`).
- **Controlled Physical Home Assistant QA (`UF-04-R7` / `UF-04-R7A` Observed Scope):** Verified on live Anenji telemetry (`uf_anenji_main`, `12/12` entities matched, Split Phase `L1/L2`, native `<ha-selector>`, manual mapping, config warnings, mode switching, exclusive accordion, visual/YAML editors, two card instances, all 6 built-in popups, English/Spanish diagnostics, multiline historical records, Fahrenheit display, and `Auto (Home Assistant)` restoration).

### Pending / Unverified Scenarios *(Not Claimed as Passed)*
- **Physical Home Assistant validation of `UF-04-R7B` responsive default sizing** (Card Picker preview, Sections `rows: 'auto'`, Masonry, and mobile Companion App)
- **Natural grid import/export transitions** under physical utility conditions
- **ATS bypass and return transitions**
- **Unavailable telemetry drops and recovery** on live hardware
- **Simultaneous nonzero active MPPT inputs (`MPPT 1` + `MPPT 2`)**
- **Long-duration operational stability**
- **HACS installation and public repository publication**
- **Physical SRNE inverter compatibility**

---

## License

This project is licensed under the **MIT License** — see [`LICENSE`](LICENSE) for the full text (`Copyright (c) 2026 Hidroilio Perez`).

Third-party runtime dependencies bundled into [`dist/universal-inverter-flow.js`](dist/universal-inverter-flow.js) (`lit`, `lit-html`, `lit-element`, `@lit/reactive-element`) are licensed under the **BSD 3-Clause License** — see [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
