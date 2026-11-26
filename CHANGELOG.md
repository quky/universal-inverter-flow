# Changelog

All notable local milestones and fixes for `universal-inverter-flow` are recorded here.

## `0.1.0-alpha.1`

### Added (`UF-04-R2` – `UF-04-R8`)
- Standalone Home Assistant Lovelace card (`type: custom:universal-inverter-flow`) built with TypeScript and Lit v3 in a single self-contained ESM bundle (`0` external runtime imports).
- First-class **Universal Adapter Mode** with automatic `hass.states` discovery and optional `overrides.*` overrides.
- First-class **Manual Entity Mapping Mode** supporting raw signed net sensors, separate import/export sensors, separate battery charge/discharge sensors, representative PV voltage selection, and selectable grid confirmation ownership (`frontend_hysteresis` default for raw manual sensors, `backend_entity`, `none`).
- Native geometric SVG energy flow chevrons with configurable `chevron_width_scale` (`0.40–1.00`, default `0.60`), `show_flow_centerline` (`false` default), continuous arc-length parameterized animation, and dynamic speed scaling.
- Built-in native `<dialog>` diagnostic popups (`popup_mode: builtin`) for Solar, Battery, Grid, Home, Inverter, and Alarm/Link diagnostics with dark rounded scrollbars, wrapped historical provenance text, `"Historical Fault Records"` terminology, and full English/Spanish diagnostic localization.
- Native 8-section Home Assistant visual configuration editor (`universal-inverter-flow-editor`) featuring lazy `<ha-selector>` delegation + accessible domain-filtered fallback entity pickers prioritizing compatible measurement units/device classes while preserving unannotated sensors and unavailable configured entities.
- Complete English (`en`) and Spanish (`es`) translation parity across card, popups, validation messages, and editor controls.
- **`UF-04-R7B` Responsive Card Sizing:** Fluid `1:1` CSS `aspect-ratio` sizing (`width: 100%; height: 100%;`) and updated `getGridOptions()` defaults (`columns: 12`, `rows: 'auto'`, `min_columns: 4`, `max_columns: 12`, `min_rows: 4`) eliminating dead vertical container space in Home Assistant Card Picker previews and narrow/wide viewports while preserving explicit user `grid_options` overrides and uniform `1:1` SVG scaling.
- **`UF-04-R8` Documentation & Licensing Readiness:** Added approved MIT [`LICENSE`](LICENSE), bundled third-party BSD-3-Clause notices in [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md), verified YAML configuration examples, development/test documentation (including Windows browser path limitations), `<ha-selector>` vs card localization notes, and explicit pending physical validation disclosures.

### Fixed (`UF-04-R6` – `UF-04-R7B`)
- **`UF-04-R6`:**
  - Corrected `UniversalInverterFlowCard.setConfig()` grid state machine lifecycle so unrelated configuration changes preserve confirmed grid direction and in-flight confirmation timers instead of resetting to `idle`.
  - Added explicit unselected placeholder option for `battery.power_mode` and `grid.power_mode` so sign conventions are never silently assumed.
  - Completed validation warnings for empty entities across all manual grid and battery mapping modes, distinguished missing/unavailable telemetry from valid `0 W` / `Idle`, and refined historical fault record headings/wrapping.
- **`UF-04-R6A`:**
  - Synchronized manual grid confirmation status between the card runtime state machine (`gridConfirmationRegistry`) and the visual editor so confirmation completion updates editor status automatically when timers elapse with zero extra `hass` updates, user edits, or spurious `config-changed` emissions.
- **`UF-04-R7` / `UF-04-R7A` (Physical HA Visual QA Corrections):**
  - Enforced exclusive single-open accordion behavior across all 8 visual editor sections (`toggleSection()`), keeping the active section open across live telemetry updates and `setConfig()` without emitting `config-changed`, and wrapped `renderGeneralSection()` to prevent Lit marker shifts in `happy-dom`.
  - Resolved Adapter Mode `grid.topology` / `grid.ac_voltage_reference` consistency between YAML config, live `ac_voltage` attributes, General/Grid/Home editor sections, and diagnostic popups without silently mutating saved configuration.
  - Localized recognized battery operating modes (`Discharging → Descargando`, `Charging → Cargando`, `Idle → Reposo`, `Standby → En espera`, etc.), improved Spanish grid diagnostic terminology (`Fase partida`, `Origen de la confirmación`, `Confirmado por el servidor`, `Estado previo a la confirmación`, `Indicadores confirmados`), localized recognized alarm/discrepancy/ESPHome `P09 (0xCF08-0xD0F8)` provenance strings while preserving raw identifiers, and enforced `data-multiline="true"` across long alarm/historical rows with live dialog patch synchronization.
  - Preserved native `<ha-selector>` functionality without private Shadow DOM tampering and wired `.placeholder` on `<ha-entity-picker>`.
- **`UF-04-R7B`:**
  - Removed viewport-locked `max-width: 420px` and `height: min(420px, 92vw)` constraints from `ha-card.uif-card` CSS and updated `LovelaceGridOptions` TypeScript types to allow `'full'` columns and `'auto'` rows.
