# Hardware Bill of Materials — SRNE `SPI-16K-UP` Integration

> [!IMPORTANT]
> **Validation Status: Synthetic Bench-Tested Only (Physical Inverter Validation Pending)**  
> Electrical specifications, port pinouts, and board interfaces below come from **manufacturer documentation** (SRNE `SPI-16K-UP` User Manual and Waveshare Wiki). Our ESPHome and dashboard testing to date used a **synthetic Modbus RTU simulator**; **physical validation on a live SRNE `SPI-16K-UP` inverter remains pending**.

---

## Proposed Production Architecture

![SRNE SPI-16K-UP Communication Architecture](../images/srne/srne-communication-architecture.svg)

---

## Quick Shopping Checklist

| Stage | Component | Required? |
|---|---|---|
| **Production Runtime** | **SRNE `SPI-16K-UP`** Inverter (`WiFi Port 1`) | Required (existing inverter) |
| **Production Runtime** | **Waveshare `ESP32-S3-RS485-CAN-U`** (`SKU 34781`) | **Required** |
| **Production Runtime** | **Independent `5 V` USB-C Power Supply** | **Required** |
| **Production Runtime** | **CAT5e / CAT6 Patch Cable** (one end stripped) | **Required** |
| **Production Runtime** | **Home Assistant Host** + **ESPHome Integration** | Required (existing HA host) |
| **Initial Setup Only** | **USB-C Data Cable** (`USB_SERIAL_JTAG`) | **Required for initial flash** |
| **Bench / Diagnostics** | **USB-to-RS485 Adapter** | **Optional (bench testing only)** |

---

## 1. Required Production Hardware

These components form the steady-state **Proposed Production Architecture** between your inverter and Home Assistant.

### 1.1 SRNE `SPI-16K-UP` Split-Phase Inverter *(Existing Asset)*
- **Manufacturer specification:** `16 kW` native `120/240 V` split-phase `48 V` battery storage inverter exposing Modbus RTU (`9600 bps, 8N1`, Slave `0x01`) on **WiFi Port 1 (RJ45)**.
- **Official reference:** [SRNE Solar](https://www.srnesolar.com/) *(consult the physical `SPI-16K-UP` User Manual §6 supplied with your unit; physical live-inverter verification with this gateway is pending)*.

---

### 1.2 Waveshare `ESP32-S3-RS485-CAN-U` Gateway (`SKU 34781`)

<img src="../images/srne/bom/waveshare-esp32-s3-rs485-can-u.svg" alt="Waveshare ESP32-S3-RS485-CAN-U simplified product illustration" width="380" />

- **Manufacturer specification:** Industrial DIN-rail ESP32-S3R8 (`16 MB` Flash, `8 MB` PSRAM) with external `2.4 GHz` antenna (`-U` variant), galvanic power & signal isolation on RS485/CAN, separate `7–36 V DC` power screw block, isolated `A+`/`B−`/`CAN-H`/`CAN-L` communication screw block, internal `120 Ω` RS485 jumper (`Component No. 16`), and onboard UART lines (`TX=GPIO17`, `RX=GPIO18`, `EN=GPIO21`).
- **Validation status:** ESPHome firmware compilation and synthetic Modbus RTU polling verified on bench; physical inverter bus verification pending. Physical position of internal jumper `No. 16` is unverified until inspected inside your enclosure.
- **Official links:** [Waveshare `ESP32-S3-RS485-CAN-U` (`SKU 34781`) Product Page](https://www.waveshare.com/esp32-s3-rs485-can.htm?sku=34781) · [Waveshare Wiki (Official PCB Photo & Component Layout)](https://www.waveshare.com/wiki/ESP32-S3-RS485-CAN)

---

### 1.3 Independent `5 V` USB-C Power Supply

<img src="../images/srne/bom/usb-c-power-adapter.svg" alt="Independent 5 V USB-C power adapter illustration" width="380" />

- **Manufacturer specification:** Dedicated regulated **`5 V DC`** USB-C power supply connected to the Waveshare USB-C port *(Waveshare Wiki specifies `5 V` USB Type-C supply voltage; use a quality regulated supply that is **appropriately safety-certified for your region**, e.g., UL/ETL/FCC, CE/UKCA, RCM)*.
- **Why independent:** Keeps the gateway electrically independent of the inverter monitoring port's `Pin 1 (5V)` pin.

---

### 1.4 Standard CAT5e / CAT6 Patch Cable (One End Cut & Stripped)

<img src="../images/srne/bom/cat5e-stripped-cable.svg" alt="CAT5e/CAT6 cable with factory RJ45 plug and stripped end showing insulated Pins 1-6" width="380" />

- **Specification:** Standard straight-through CAT5e or CAT6 patch cord with one factory-crimped RJ45 plug (for SRNE **WiFi Port 1**) and the opposite end stripped for Waveshare screw terminals (`Pin 7` White/Brown → `A+`, `Pin 8` Brown → `B−`). Wire ferrules are recommended for screw terminals.
- **Mandatory safety requirement:** **Individually insulate all unused RJ45 conductors (`Pins 1–6`)** (especially `Pin 1 = 5V`) with heat-shrink or sealed caps so no bare copper can touch another conductor or metallic enclosure, and perform multimeter continuity + no-short checks before connecting.
- **Wiring details:** [SRNE WiFi Port 1 RJ45 Pinout & Continuity Check](../inverters/srne-spi-16k-up.md#3-rj45-pinout-t568at568b-wiring--mandatory-continuity-check)

---

### 1.5 Home Assistant Host *(Existing Host)*
- **Role:** Runs **Home Assistant** with the **ESPHome Integration** (**ESPHome Device Builder** optional if compiling/flashing from another machine) and serves the `custom:universal-inverter-flow` Lovelace card.
- **Official links:** [Home Assistant Installation](https://www.home-assistant.io/installation/) · [Home Assistant ESPHome Integration](https://www.home-assistant.io/integrations/esphome/)

---

## 2. Initial Setup Equipment

Needed once during commissioning (or wired recovery); removed in steady-state production:

### 2.1 USB-C Data Cable *(Initial Firmware Flash Only)*

<img src="../images/srne/bom/usb-c-data-cable.svg" alt="USB-C data cable for initial ESPHome flash" width="380" />

- **Specification:** Verified **USB-C data + power cable** (avoid charge-only cables) connecting your workstation or Home Assistant host to the Waveshare `USB_SERIAL_JTAG` USB-C port for initial ESPHome firmware installation and serial console logs.
- **After setup:** Disconnect the data cable, connect the **Independent `5 V` USB-C Power Supply**, and manage future firmware updates via Wi-Fi OTA.
- **Official reference:** [ESPHome Getting Started](https://esphome.io/guides/getting_started_hassio/)

---

## 3. Optional Bench / Diagnostic Equipment

Not required for normal operation with a physical inverter:

### 3.1 USB-to-RS485 Adapter *(Bench / Diagnostics Only)*

<img src="../images/srne/bom/usb-to-rs485-adapter.svg" alt="Optional USB-to-RS485 bench diagnostic adapter" width="380" />

- **Role:** Used solely on a development bench to connect a PC Modbus RTU simulator or protocol sniffer directly to Waveshare `A+` / `B−` terminals during offline synthetic testing or RS485 diagnostics. Disconnect before connecting the gateway to the inverter.

---

## Power Supply & Grounding Warnings

> [!WARNING]
> 1. **Do NOT power the Waveshare gateway from SRNE WiFi Port 1 `Pin 1 (5V)`** without independently verifying both continuous current capacity and electrical isolation compatibility. Use an independent regulated **`5 V` USB-C power supply** and individually insulate `Pin 1`.
> 2. **Do NOT connect inverter communication `GND` to the Waveshare `7–36 V DC (−)` power terminal.** The isolated communication block provides only `A+`, `B−`, `CAN-H`, and `CAN-L`.

---

## Owner Photographs Helpful for Future Physical Validation Release

Rather than copying third-party vendor images, original sanitized photographs (with serial numbers and private details removed) will be added after physical SRNE validation is completed:
- [ ] SRNE `SPI-16K-UP` communication port bay showing **WiFi Port 1** clearly labeled.
- [ ] Waveshare `ESP32-S3-RS485-CAN-U` open enclosure close-up showing inspected **Component No. 16** jumper state and `A+` / `B−` ferruled leads.
- [ ] Completed DIN-rail panel installation with external antenna and independent `5 V` USB-C supply.

---

## External Reference (Anenji — Physically Validated)

For a separate, **physically validated** Anenji 12 kW split-phase installation guide (maintained externally and not duplicated here), see:
- [quky/Anenji-12KW-48V-Hybrid-split-phas](https://github.com/quky/Anenji-12KW-48V-Hybrid-split-phas)
