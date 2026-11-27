# Hardware & Inverter Integration Documentation

Universal Inverter Flow is a standalone Home Assistant Lovelace card that supports different inverter platforms through **configurable Home Assistant entity mappings**. The guides in this directory document the physical hardware, RS485 wiring, ESPHome Modbus RTU configuration, and card setup for supported platforms.

## Validation Status Matrix

| Platform | Hardware / Protocol | Validation Status | Guide & Examples |
|---|---|---|---|
| **SRNE `SPI-16K-UP`** (16 kW Split-Phase) | Waveshare `ESP32-S3-RS485-CAN-U` (`SKU 34781`) · WiFi Port 1 RJ45 · Modbus RTU (`9600, 8N1`) | **Synthetic Bench-Tested Only** *(Physical inverter validation pending)* | [`inverters/srne-spi-16k-up.md`](inverters/srne-spi-16k-up.md) · [`examples/srne/`](examples/srne/README.md) |
| **Anenji 12 kW Split-Phase** (48 V Hybrid) | Waveshare `ESP32-S3-RS485-CAN` · Modbus RTU (`9600, 8N1`) | **Physically Validated** *(External reference repository — not duplicated here)* | [quky/Anenji-12KW-48V-Hybrid-split-phas](https://github.com/quky/Anenji-12KW-48V-Hybrid-split-phas) |
| **Other Inverters** | Configurable Home Assistant `sensor` / `binary_sensor` / `switch` entities | Use **Manual Entity Mapping Mode** | [`../README.md`](../README.md#2-manual-mode--single-phase-signed-net-grid-sensor-frontend_hysteresis) |

---

## Documentation & Example Contents

- **[Illustrated Hardware Bill of Materials](hardware/bill-of-materials.md)** — Product-illustrated shopping guide separating required production hardware, initial setup equipment, and optional bench/diagnostic equipment, with official manufacturer links and grounding/power warnings.
- **[SRNE `SPI-16K-UP` Hardware Installation Guide](inverters/srne-spi-16k-up.md)** — Proposed production communication architecture, WiFi Port 1 RJ45 pinout & continuity/no-short checks, Waveshare isolated terminals and unverified internal termination jumpers (`No. 16` / `No. 17`), safety precautions, and systematic troubleshooting.
- **[SRNE `SPI-16K-UP` Configuration Examples](examples/srne/README.md)** — Sanitized, read-only [`srne-esp32-esphome.yaml`](examples/srne/srne-esp32-esphome.yaml) and split-phase [`srne-universal-inverter-flow.yaml`](examples/srne/srne-universal-inverter-flow.yaml) ready for adaptation.

---

## Contributing Additional Manufacturer Guides

New manufacturer guides can be added under `docs/inverters/<model>.md` with original diagrams under `docs/images/<manufacturer>/` and sanitized examples under `docs/examples/<manufacturer>/`. Each guide should distinguish manufacturer specifications and synthetic bench testing from physical hardware validation, use relative links, and omit credentials, serial numbers, and private network addresses.
