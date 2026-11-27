# SRNE `SPI-16K-UP` Configuration Examples

> [!IMPORTANT]
> **Validation Status: Synthetic Bench-Tested Only (Physical Inverter Validation Pending)**  
> Both configuration examples in this folder are derived directly from our **synthetic Modbus RTU bench-tested configurations** (`Phase 1` core monitoring + `Phase 2` extended diagnostics + split-phase Universal Inverter Flow card). **Physical validation on a live SRNE `SPI-16K-UP` inverter remains pending.**

---

## Files in This Folder

| File | Purpose | Notes |
|---|---|---|
| [`srne-esp32-esphome.yaml`](srne-esp32-esphome.yaml) | Self-contained, strictly **read-only (`FC03`)** ESPHome configuration for **Waveshare `ESP32-S3-RS485-CAN-U`** (`SKU 34781`) | Combines tested Phase 1 monitoring (`28` direct + `5` calculated + `3` diagnostic entities) and Phase 2 cooperative diagnostics (`37` entities across `24` `FC03` groups; max `20` words/read `<=` SRNE Protocol V2.04's 32-word limit). Zero register-writing controls. |
| [`srne-universal-inverter-flow.yaml`](srne-universal-inverter-flow.yaml) | **Universal Inverter Flow** Lovelace card configuration (`mode: manual`, `split_phase`) | All 23 dashboard entity references match entities exposed by `srne-esp32-esphome.yaml` (a subset of the 73 non-internal ESPHome entities). Uses tested battery polarity (`signed_positive_discharge`) and `16000 W` visual scaling. |

---

## Required Secrets & Dependencies

### `secrets.yaml` Placeholders Needed by ESPHome

Add these four keys to your ESPHome `secrets.yaml` before validating or compiling:

```yaml
wifi_ssid: "YOUR_WIFI_SSID"
wifi_password: "YOUR_WIFI_PASSWORD"
srne_api_key: "YOUR_BASE64_32BYTE_ENCRYPTION_KEY"
srne_ota_password: "YOUR_OTA_PASSWORD"
```

> [!NOTE]
> Replace the `srne_api_key` placeholder (`YOUR_BASE64_32BYTE_ENCRYPTION_KEY`) with a valid Base64-encoded 32-byte key (for example, generated via `openssl rand -base64 32` or ESPHome's key generator) **before** running `esphome config` or `esphome compile`; placeholder strings will fail validation. *(If you prefer unencrypted Native API in a private isolated VLAN, adjust the `api:` block in [`srne-esp32-esphome.yaml`](srne-esp32-esphome.yaml) to match your Home Assistant ESPHome Integration configuration.)*

### Software Dependencies
- **ESPHome:** Tested with ESPHome 2026.11.1 using ESP-IDF 5.5.6 (`esp32s3`, `16MB` flash).
- **Home Assistant:** Running the **ESPHome Integration** (**ESPHome Device Builder** optional if compiling elsewhere).
- **Dashboard Card:** **Universal Inverter Flow** installed per [`../../../README.md`](../../../README.md#manual-installation-home-assistant).

---

## Entity IDs Users May Need to Adjust

1. **ESPHome Device Name / `friendly_name` Prefix & Entity Registry:**
   - [`srne-esp32-esphome.yaml`](srne-esp32-esphome.yaml) uses `friendly_name: SRNE Inverter`, producing Home Assistant entities prefixed with `sensor.srne_inverter_*` and `binary_sensor.srne_inverter_fault_status`.
   - If you change `friendly_name` (for example to `Garage Inverter`), update the matching prefix in [`srne-universal-inverter-flow.yaml`](srne-universal-inverter-flow.yaml) (`sensor.garage_inverter_*`).
   - Home Assistant's entity registry may also assign different entity IDs (for example, due to prior device adoption, manual renames, or suffix deduplication). Always verify your actual entity IDs under **Developer Tools → States** before saving the dashboard card.
2. **Whole-Home Load vs. Inverter Output Power (`home.power_entity`):**
   - [`srne-universal-inverter-flow.yaml`](srne-universal-inverter-flow.yaml) maps `home.power_entity` to `sensor.srne_inverter_total_output_power` (and `L1`/`L2` output powers), which represent **inverter LOAD/UPS output only**.
   - If your electrical panel has non-backed-up loads or external ATS bypass paths and you replace `home.power_entity` with a dedicated whole-home CT meter entity, you must also replace `home.phase_l1_power_entity` and `home.phase_l2_power_entity` with matching whole-home per-leg CT sensors — or remove both L1/L2 keys — to maintain consistent measurement boundaries.
3. **Optional Grid Signed/Import/Export Power:**
   - The base Phase 1 + Phase 2 ESPHome example exposes per-leg **Grid L1/L2 Voltage & Current** (`sensor.srne_inverter_grid_l1_voltage`, `l1_current`, `l2_voltage`, `l2_current`) matching the bench configuration. If you also expose a dedicated bidirectional utility CT meter sensor in Home Assistant, configure `grid.power_mode` and `grid.power_entity` (or `import_power_entity` / `export_power_entity`) in **Manual Mode**.
4. **Commissioning Diagnostics (`advanced.show_advanced_diagnostics`):**
   - `show_advanced_diagnostics` defaults to `false` for clean everyday popups. Temporarily set `advanced.show_advanced_diagnostics: true` during commissioning to inspect `bus_pos_voltage_entity` (`Positive DC Bus Voltage`) and `bus_neg_voltage_entity` (`Negative DC Bus Voltage`) inside the Inverter popup.

---

## Related Hardware Documentation

- [SRNE `SPI-16K-UP` Illustrated Hardware Installation Guide](../../inverters/srne-spi-16k-up.md)
- [Illustrated Hardware Bill of Materials](../../hardware/bill-of-materials.md)
