# SRNE `SPI-16K-UP` — Illustrated Hardware Installation Guide

> [!IMPORTANT]
> **Validation Status: Synthetic Bench-Tested Only (Physical Inverter Validation Pending)**  
> The ESPHome configuration, Modbus RTU register decoding, and Universal Inverter Flow dashboard examples for the **SRNE `SPI-16K-UP`** are derived from manufacturer documentation and verified against a **synthetic Modbus RTU simulator** via a bench USB-to-RS485 setup. **Physical installation and testing on a live SRNE `SPI-16K-UP` inverter remain pending.** De-energize circuits safely and verify every wire, port label, continuity check, and jumper setting before energizing hardware.

---

## 1. Proposed Production Architecture

The proposed production path reads Modbus RTU telemetry bidirectionally over **two-wire RS485** from the SRNE `SPI-16K-UP` **WiFi Port 1** into a DIN-rail **Waveshare `ESP32-S3-RS485-CAN-U` (`SKU 34781`)** gateway powered by an **independent `5 V` USB-C supply**. ESPHome exposes read-only entities over `2.4 GHz` Wi-Fi via the **ESPHome Native API** (encrypted if configured) to **Home Assistant + ESPHome Integration** (**ESPHome Device Builder** optional), which feeds **Universal Inverter Flow**. Wi-Fi OTA firmware updates operate separately from Native API telemetry.

![SRNE SPI-16K-UP Communication Architecture](../images/srne/srne-communication-architecture.svg)

See the [Illustrated Hardware Bill of Materials](../hardware/bill-of-materials.md) for separated required production hardware, initial setup equipment, optional bench tools, and official manufacturer links.

---

## 2. Identifying the Correct SRNE Communication Port

According to the manufacturer `SPI-16K-UP` User Manual, the inverter provides multiple RJ45 ports carrying incompatible electrical signals. **Plug strictly into `WiFi Port 1` — do NOT plug into the lithium BMS or CT/meter ports.**

| SRNE Port Name | Connector | Manufacturer-Documented Signal | Scope in This Guide |
|---|---|---|---|
| **WiFi Port 1** | RJ45 (8P8C) | RS485 monitoring (`Pin 7 = RS485-A`, `Pin 8 = RS485-B`, `Pin 2 = GND`, `Pin 1 = 5V`) | **Target port (covered here)** |
| **WiFi Port 2** | 4-pin header | Alternate monitoring port (`Pin 3 = RS485-A`, `Pin 4 = RS485-B`, `Pin 2 = GND`, `Pin 1 = VCC`) | **Outside the scope of this guide and not physically validated** |
| **RS485 / CAN** | RJ45 (8P8C) | Lithium battery **BMS communication** (CANH/CANL + BMS RS485) | Incompatible — do not use |
| **Meter / CT / PAR** | RJ45 (8P8C) | External meter / CTs / parallel sync | Incompatible — do not use |

---

## 3. RJ45 Pinout, T568A/T568B Wiring & Mandatory Continuity Check

This guide uses a **standard straight-through CAT5e or CAT6 patch cable** with one factory-terminated RJ45 plug inserted into **SRNE WiFi Port 1** and the opposite end cut and stripped for the Waveshare screw terminals.

![SRNE WiFi Port 1 RJ45 Pinout and Two-Wire RS485 Wiring](../images/srne/srne-rj45-pinout-wiring.svg)

### SRNE WiFi Port 1 Pin Assignment

> **T568A & T568B Pair Alignment:** Both **T568A** and **T568B** assign **Pin 7 to `White / Brown`** and **Pin 8 to `Brown`**. Only the Green and Orange pairs (`Pins 1, 2, 3, 6`) differ between T568A and T568B, and all unused pins (`1–6`) remain disconnected.

| RJ45 Pin | SRNE Manual Signal | T568B Color *(T568A Differs on 1–3, 6)* | Waveshare Target | Action |
|---:|---|---|---|---|
| **1** | `5V` | White / Orange | — | **Leave disconnected** and **individually insulate** |
| **2** | `GND` | Orange | — | **Leave disconnected** (2-wire mode) and **individually insulate** |
| **3** | Unused | White / Green | — | Unused — **individually insulate** |
| **4** | Unused | Blue | — | Unused — **individually insulate** |
| **5** | Unused | White / Blue | — | Unused — **individually insulate** |
| **6** | Unused | Green | — | Unused — **individually insulate** |
| **7** | **`RS485-A`** | **White / Brown** *(same in T568A & T568B)* | **`A+`** | **Connect** to Waveshare `A+` |
| **8** | **`RS485-B`** | **Brown** *(same in T568A & T568B)* | **`B−`** | **Connect** to Waveshare `B−` |

> [!CAUTION]
> **Mandatory De-Energization, Individual Insulation & Continuity Checks:**  
> 1. **De-energize safely first:** Ensure the gateway is unpowered (`5 V` USB-C and any `DC` supply disconnected) and follow safe inverter shutdown/isolation practice before making or altering communication wiring.
> 2. **Individually insulate Pins 1–6:** Trim all six unused conductors (`Pins 1–6`, including live `Pin 1 = 5V`) and **individually insulate each conductor** (for example with heat-shrink tubing or sealed wire caps) so no bare conductor can short to adjacent wires or enclosure metalwork.
> 3. **Verify pin mapping & zero shorts with a multimeter** *(cable completely unplugged from both the inverter and Waveshare)*:
>    - Hold the RJ45 plug with gold contacts facing **UP**, locking clip on the **UNDERSIDE** facing away, and cable entry at the **BOTTOM** (`Pin 1` left → `Pin 8` right).
>    - Confirm continuity between **RJ45 Pin 7** and the stripped **`White / Brown`** lead landed on **`A+`**.
>    - Confirm continuity between **RJ45 Pin 8** and the stripped **`Brown`** lead landed on **`B−`**.
>    - Confirm **open circuit (`OL` / no continuity)** between **`Pin 7` (`RS485-A`)** and **`Pin 8` (`RS485-B`)**, and **open circuit (`OL` / no continuity)** from either `Pin 7` or `Pin 8` to **every unused conductor (`Pins 1–6`)**, including `Pin 1 (5V)`.

---

## 4. Waveshare `ESP32-S3-RS485-CAN-U` Terminals & Termination Jumpers

Official PCB layout photographs and Waveshare's numbered component callout diagram for the **`ESP32-S3-RS485-CAN-U` (`SKU 34781`, external antenna version)** are published on the [Waveshare ESP32-S3-RS485-CAN Wiki](https://www.waveshare.com/wiki/ESP32-S3-RS485-CAN). The logical diagram below maps the isolated terminal strip, the separate DC power warning, and Waveshare's internal component numbers (`No. 16` and `No. 17`).

![Waveshare ESP32-S3-RS485-CAN-U Terminals and Termination Jumpers](../images/srne/waveshare-terminals-and-jumpers.svg)

### Communication Terminal Block (Isolated)

The board's isolated communication terminal strip provides four positions only:
- **`A+`** ← SRNE WiFi Port 1 **Pin 7** (`RS485-A`)
- **`B−`** ← SRNE WiFi Port 1 **Pin 8** (`RS485-B`)
- **`CAN-H`** — Unused for SRNE RS485 monitoring
- **`CAN-L`** — Unused for SRNE RS485 monitoring

> [!WARNING]
> **Do NOT Connect Inverter Communication `GND` to DC Power (`−`):**  
> No isolated RS485 `GND` screw terminal exists on the Waveshare communication strip (`A+`, `B−`, `CAN-H`, `CAN-L`). The **`−` (`GND`) terminal on the separate `7–36 V DC` power input block is the board's power return**, not an isolated RS485 ground terminal. Keep `Pin 2 (GND)` disconnected and individually insulated in this two-wire setup, and leave the `7–36 V DC` power block unused when powering via USB-C.

### Integrated `120 Ω` Bus Termination Jumpers (`No. 16` & `No. 17`)

Per Waveshare's official hardware illustration:
- **Component No. 16:** Integrated **`120 Ω` RS485 termination resistor jumper** (`NC` vs. `120R`)
- **Component No. 17:** Integrated **`120 Ω` CAN termination resistor jumper** (`NC` vs. `120R`) — **CAN bus only; leave untouched**

**Termination Rules & Unverified Physical State:**
- **Always de-energize before inspecting jumpers:** Unplug `5 V` USB-C power (and any external supply) and disconnect bus wiring if needed before opening the DIN enclosure or moving **Component No. 16** / **No. 17**.
- **Physical jumper position is currently unverified:** Do not assume whether **Component No. 16** ships on `NC` or `120R` in your unit. Open the unpowered enclosure and verify **Component No. 16** physically against the [Waveshare Wiki](https://www.waveshare.com/wiki/ESP32-S3-RS485-CAN) component diagram.
- **No external discrete resistor needed at Waveshare:** When internal **Component No. 16** termination (`120 Ω`) is enabled, adding an external resistor across `A+` / `B−` is unnecessary and would improperly load the RS485 transceiver.
- **When to enable termination (`120R` vs. `NC`):** Whether termination is needed at the Waveshare endpoint depends on **bus topology** (point-to-point vs. multi-drop), **cable characteristics**, and **whether termination already exists at the SRNE inverter end**.
- **Signal reflections vs. electrical interference (EMI):** Termination addresses **high-frequency signal reflections** caused by impedance mismatches; **termination is not a general solution for electrical interference (EMI)**. Control EMI through twisted-pair cabling (`Pins 7 & 8`), physical separation from high-current AC/DC conductors, and clean routing.

---

## 5. Powering, Initial Flashing & Bench Testing

1. **Attach the External `2.4 GHz` Wi-Fi Antenna (`-U` Variant):** Secure the external antenna onto the `ESP32-S3-RS485-CAN-U` RF connector **before** powering on the gateway.
2. **Initial Firmware Flash (`USB-C Data Cable`):**
   - Temporarily connect a verified **USB-C data cable** (avoid charge-only cables) between your workstation or Home Assistant host and the Waveshare USB-C port (`USB_SERIAL_JTAG`).
   - Flash the complete read-only configuration in [`../examples/srne/srne-esp32-esphome.yaml`](../examples/srne/srne-esp32-esphome.yaml) using ESPHome CLI or optional **Home Assistant ESPHome Device Builder**.
3. **Power Independently via Regulated `5 V` USB-C:**
   - Once Wi-Fi provisioning succeeds and the node connects to the **Home Assistant ESPHome Integration**, disconnect the initial setup cable and power the gateway from a dedicated regulated **`5 V` USB-C power supply** (appropriately safety-certified for your region).
   - **Do NOT power the Waveshare board from SRNE WiFi Port 1 `Pin 1 (5V)`** without verified continuous current capacity and isolation compatibility.
   - Manage subsequent firmware updates over Wi-Fi via **ESPHome OTA**.
4. **Optional Bench Testing (`USB-to-RS485 Adapter`):**
   - An optional **USB-to-RS485 adapter** is used **strictly on a development bench** to drive a PC Modbus RTU simulator or protocol monitor into `A+` / `B−`. Disconnect it before connecting the gateway to a physical inverter.

---

## 6. ESPHome & Universal Inverter Flow Configuration Examples

Complete, ready-to-adapt split-phase SRNE examples derived directly from our synthetic bench-tested configurations are provided in [`../examples/srne/`](../examples/srne/README.md):

- **[`srne-esp32-esphome.yaml`](../examples/srne/srne-esp32-esphome.yaml)** — Complete standalone, strictly **read-only (`FC03`)** ESPHome configuration (`TX=GPIO17`, `RX=GPIO18`, `EN=GPIO21`, `9600 bps, 8N1`, Slave `0x01`, `send_wait_time: 300ms`, `turnaround_time: 200ms`, `<= 20` words per request within SRNE Protocol V2.04's 32-word limit, with zero register-writing controls).
- **[`srne-universal-inverter-flow.yaml`](../examples/srne/srne-universal-inverter-flow.yaml)** — Split-phase **Universal Inverter Flow** (`mode: manual`, `split_phase`, `ac_voltage_reference: l_l`, `battery.power_mode: signed_positive_discharge`) mapped 1-to-1 to the entities exposed by `srne-esp32-esphome.yaml`.
- **[`docs/examples/srne/README.md`](../examples/srne/README.md)** — Required `secrets.yaml` keys, ESPHome dependencies, entity ID adjustment notes (`friendly_name` slugging, whole-home CT vs. UPS/LOAD output power), and provenance details.

---

## 7. Pre-Power Verification Checklist & Troubleshooting

### Pre-Power Checklist
- [ ] All circuits safely de-energized before wiring or opening the gateway enclosure.
- [ ] External `2.4 GHz` Wi-Fi antenna attached to the `-U` RF connector.
- [ ] RJ45 plug inserted into **SRNE WiFi Port 1** (confirmed **not** RS485/CAN BMS port or Meter port).
- [ ] Unused conductors (**Pins 1–6**, including `5V` and `GND`) trimmed and **individually insulated**.
- [ ] Multimeter continuity confirmed: **Pin 7 (`White / Brown`) → `A+`** and **Pin 8 (`Brown`) → `B−`**.
- [ ] Multimeter open-circuit (`OL` / no continuity) confirmed between `A+` and `B−`, and from both to all unused conductors (`Pins 1–6`).
- [ ] Nothing landed on the separate `7–36 V DC` power `GND` (`−`) terminal.
- [ ] Waveshare **Component No. 16** jumper physically inspected while unpowered (`No. 17` CAN jumper untouched).
- [ ] Independent, region-certified **`5 V` USB-C power supply** ready for runtime operation.

### Systematic Troubleshooting (Verify Baseline Checks Before Changing Polarity)

Do **not** treat swapping `A+` / `B−` as a routine installation step. Work through these checks in order before running a controlled polarity diagnostic:

| Symptom | Verification Order & Corrective Action |
|---|---|
| **Wi-Fi / HA Integration online, Modbus timeouts / `Unavailable` entities** | **1.** Verify cable is seated in **SRNE WiFi Port 1** (not BMS RS485/CAN or Meter).<br>**2.** Verify documented SRNE manual pinout (**Pin 7 = `RS485-A`**, **Pin 8 = `RS485-B`**).<br>**3.** Unplug both ends and verify cable continuity + `OL` open-circuit checks across `Pins 1–8`.<br>**4.** Confirm serial & inverter settings match **`9600 bps, 8N1` (`parity: NONE`, `stop_bits: 1`)** and Modbus slave address **`0x01`** (default `1` on inverter display menu).<br>**5.** *Only after Steps 1–4 are verified:* de-energize and run a brief controlled polarity diagnostic (`A+` / `B−` swap test) if a specific unit or adapter labels polarity inversely. |
| **Intermittent CRC / framing errors** | Check cable routing first — separate CAT5e/6 twisted pair (`Pins 7 & 8`) from high-current AC/DC wiring (EMI). Then de-energize and inspect **Component No. 16** (`120 Ω`) based on bus topology, cable characteristics, and inverter-side termination. |
| **USB port missing during initial flash** | Replace cable with a known **USB-C data cable** (`USB_SERIAL_JTAG`); verify host USB drivers/permissions. |
| **ESP32 brownouts / Wi-Fi disconnects** | Verify independent regulated `5 V` USB-C supply and confirm `Pin 1 (5V)` remains disconnected and insulated. |

---

## 8. Related Physical Reference (Anenji)

For a separate, **physically validated** Anenji 12 kW split-phase ESPHome + RS485 project (maintained externally and not duplicated here), refer to:
- **[quky/Anenji-12KW-48V-Hybrid-split-phas](https://github.com/quky/Anenji-12KW-48V-Hybrid-split-phas)**
