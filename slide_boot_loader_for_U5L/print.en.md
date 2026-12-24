<a id="article_top"></a>

<a id="index__article_top"></a>

# U5L Bootloader

<a id="index__u5l-update-paths"></a>

## Choose a U5L Bootloader architecture

Both project sets use `R7F711002AEBFP` on the `Y-RCAR-U5L-176PIN-PB-T1-V1` evaluation board with a `20 MHz` main oscillator. Use the Boot/App pair to select the tool, data path and integration guide.

| Update architecture | Data path | PC tool |
| --- | --- | --- |
| [Direct UART Basic Boot Loader](#index__u5l-direct-uart-basic) | USB-UART adapter directly to U5L4 RLIN30 | `FirmwareUpgradeUartTool.exe` |
| [F24 Bridge multi-interface ISP Bootloader](#index__u5l-f24-bridge) | PC via Host Link to the F24 Bridge, then CAN, CAN FD, I2C, UART or Xmodem to U5L4 | `FirmwareUpgradeTool.exe` |

<a id="index__u5l-direct-uart-basic"></a>

## Direct UART Basic Boot Loader

- The paired e² studio projects are `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART` and `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app`. Boot occupies the first 32 KiB. App starts at `0x00008000`.
- RLIN30 uses framed UART ISP at 115200 8N1. The onboard RLIN31 VCOM provides a separate diagnostic Log. Check the data and diagnostic paths in [EVM setup and wiring](../simple_renesas_isp_uart_tool/#u5l4-evm-setup) before updating.
- The [Boot/App flow](../simple_renesas_isp_uart_tool/#boot-app-flow) covers a blank App, re-entry to Boot from an installed App, and post-update CRC and installed-identity checks.

### Pair an existing App with Basic Boot

Create a new project from the paired Basic App and move the existing App functions into it. Keep the Basic App partition, image packaging, foreground ISP service and Enter Boot handoff.

| Tutorial | What to change or check |
| --- | --- |
| [Shared App settings](../simple_renesas_isp_uart_tool/#direct-u5l4-app-settings) | Check e² studio Build, linker, startup, Metadata, IRQ and ISP settings. |
| [UART_printf example](../simple_renesas_isp_uart_tool/#direct-u5l4-printf) | Move console output, LED and key handling into Basic App initialization and foreground work. Preserve the separate diagnostic UART and ISP UART roles. |
| [ADC / PWM / Input Capture example](../simple_renesas_isp_uart_tool/#direct-u5l4-adc-pwm-capture) | Bring over the peripheral Driver code, project settings and linked SDK sources. Hook up the TAUJ1 capture IRQ and verify shared vectors. |
| [First update and acceptance](../simple_renesas_isp_uart_tool/#direct-u5l4-first-update) | Use the new App update BIN. Follow the synchronization and Enter Boot steps for the target's current App state. |

<a id="index__u5l-f24-bridge"></a>

## F24 Bridge multi-interface ISP Bootloader

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

The PC ISP Tool reaches the F24 Bridge through Host Link. The F24 communicates with U5L4 over the selected interface. The UART workflow uses the F24 Bridge and the matching Boot/App projects. The links below cover this architecture, image settings, integration and interfaces.

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](#architecture__article_top) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](#app-development__app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](#app-development__article_top) |
| ISP packet formats by interface | [Communication layers and packet formats](#protocols__article_top) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](#porting__porting-start) |
| MCU, interface and role examples | [Project and example index](#examples__device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](#serial-device__u5l4-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](#experiments__experiment-scope) |

### F24 Bridge interfaces and project pairs

| Interface | Direct entry |
| --- | --- |
| CAN | [Boot／App](#can-device__article_top) |
| CAN FD | [Boot／App](#can-fd-device__article_top) |
| I2C | [Boot／App](#i2c-device__article_top) |
| UART | [Boot／App](#uart-device__article_top) |
| Xmodem | [Boot／App](#xmodem-device__article_top) |

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="architecture__article_top"></a>

# Bootloader architecture

## System responsibilities

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

- The PC uses USB UART to connect to F24; F24 connects to U5L4 over the selected CAN／CAN FD／I2C／UART／Xmodem interface.

- The App layer keeps `hardware_init()`／`loop()` in `custom_func.c`. Packet handling and state machines belong to Middleware; peripheral and Flash access belong to Driver.

```mermaid
flowchart TD
 PC[ISP Tool] --> Host[F24 bridge]
 Host --> Boot[U5L Boot]
 Boot --> Check{Metadata / vectors / CRC32 valid?}
 Check -->|Yes| App[U5L App]
 Check -->|No| Recovery[Stay in Boot recovery]
 App -->|ENTER reply completed, retained request, reset| Boot
```

<a id="architecture__boot-flow-u5l4-can"></a>
<a id="architecture__boot-flow-u5l4-can-fd"></a>
<a id="architecture__boot-flow-u5l4-i2c"></a>
<a id="architecture__boot-flow-u5l4-uart"></a>
<a id="architecture__boot-flow-u5l4-xmodem"></a>
<a id="architecture__boot-flow"></a>

## Startup and update flow

1. Boot runs first and initializes the RRAM request words, board settings, 1ms timer and data interface.

2. Validate the installed App: complete Metadata, image bounds, U5V1 descriptor, complete vector table and trailing CRC32.

3. Normal startup with a valid App provides a `500ms` connection window. A valid handshake extends residence; noise and invalid packets do not.

4. Entry through Enter Boot uses a `30s` session idle limit. The update idle limit is `5s`; expiration discards RAM staging and revalidates the App.

5. A successful update requires END／EOT validation and complete reply transmission before recording update completion and resetting. Boot validates again before handing off to App.

## Differences from other families

- Cortex-M33 uses MSP, a Thumb reset entry and VTOR. U5V1 is not interchangeable with RH850 EBASE／INTBP or the RL78 dispatch table.

- RFD28F runs the Flash busy path in RAM and also handles ECC, read mode, caches and physical erase ranges.

<a id="architecture__boot-flash-usage"></a>

## Boot Flash usage

| Model / interface | Boot reserve | Allocated sections | Address span | Contiguous tail |
| --- | ---: | ---: | ---: | ---: |
| U5L4 / UART | `32,768` | `21,744` | `21,744` | `11,024` |
| U5L4 / I2C | `32,768` | `22,904` | `22,904` | `9,864` |
| U5L4 / Xmodem | `32,768` | `22,416` | `22,416` | `10,352` |
| U5L4 / CAN | `32,768` | `28,576` | `28,576` | `4,192` |
| U5L4 / CAN FD | `32,768` | `28,568` | `28,568` | `4,200` |

Sizes come from the actual image and map of each project. Reserved capacity and actual occupancy are listed separately.

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="protocols__article_top"></a>

# ISP packet format index

The shared RL78 contract chapters own packet definitions. U5L4 uses the same commands, status values, replay limits and completion conditions; platform parameters come from each project.

- [CAN](#can-device__article_top)

- [CAN-FD](#can-fd-device__article_top)

- [I2C](#i2c-device__article_top)

- [UART](#uart-device__article_top)

- [XMODEM](#xmodem-device__article_top)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="examples__article_top"></a>

# MCU examples and wiring index

<a id="examples__device-upgrade-paths"></a>

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

| Interface | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| CAN | [Boot](#can-device__article_top) | [App](#can-device__article_top) | Unavailable |
| CAN-FD | [Boot](#can-fd-device__article_top) | [App](#can-fd-device__article_top) | Unavailable |
| I2C | [Boot](#i2c-device__article_top) | [App](#i2c-device__article_top) | Unavailable |
| UART | [Boot](#uart-device__article_top) | [App](#uart-device__article_top) | Unavailable |
| XMODEM | [Boot](#xmodem-device__article_top) | [App](#xmodem-device__article_top) | Unavailable |

Interface pages and the wiring page own project names, data pin mappings and Log mappings. These examples do not yet have public repository entries.

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-device__article_top"></a>

# CAN Bootloader

<a id="can-device__upgrade-u5l4-can"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RS-CANFD0 / CAN0` — `500kbit/s / Classical`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#can-device__u5l4-can-wiring) · [Measurements and reports](#experiments__u5l4-can-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN` |
| Boot Flash usage | Allocated sections: `28,576` bytes<br>Address span: `28,576` / `32,768` bytes<br>Contiguous tail: `4,192` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="can-device__u5l4-can-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](#serial-device__u5l4-power-jumpers) · [Debug and standalone operation](#serial-device__u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18 (silkscreen 18) |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19 (silkscreen 19) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


- Connect U5L CAN TX to external transceiver TXD<br>Connect transceiver RXD to U5L CAN RX.

- Connect F24 CANH/CANL to transceiver CANH/CANL respectively, with a common reference ground.

- The Piggyback board has no onboard CAN transceiver<br>CANH/CANL do not connect to MCU GPIO.

- Terminate both bus ends. Transceiver I/O must match U5L 3.3 V.

- This example uses CAN0 of RS-CANFD0; CANXL is not used.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

RX FIFO interrupts only move bounded frame. Foreground code handles the protocol and Flash.

[Shared packet definitions](../slide_boot_loader_for_RL78/reference.html#guide-reference-10)

[Tool operation](../slide_simple_renesas_isp_tool/can-update.html) · [App → Boot](#app-development__app-enter-boot)

[Step-by-step integration](#porting__porting-profile-u5l4-can) · [App → Boot](#app-development__enter-profile-u5l4-can)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-fd-device__article_top"></a>

# CAN FD Bootloader

<a id="can-fd-device__upgrade-u5l4-can-fd"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#can-fd-device__u5l4-can-fd-wiring) · [Measurements and reports](#experiments__u5l4-can-fd-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `28,568` bytes<br>Address span: `28,568` / `32,768` bytes<br>Contiguous tail: `4,200` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="can-fd-device__u5l4-can-fd-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](#serial-device__u5l4-power-jumpers) · [Debug and standalone operation](#serial-device__u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18 (silkscreen 18) |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19 (silkscreen 19) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


- Connect U5L CAN TX to external transceiver TXD<br>Connect transceiver RXD to U5L CAN RX.

- Connect F24 CANH/CANL to transceiver CANH/CANL respectively, with a common reference ground.

- The Piggyback board has no onboard CAN transceiver<br>CANH/CANL do not connect to MCU GPIO.

- CAN FD requires a transceiver supporting the FD data rate. Terminate both bus ends. Transceiver I/O must match U5L 3.3 V.

- This example uses CAN0 of RS-CANFD0; CANXL is not used.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

The RX FIFO interrupt only moves bounded frame data; the foreground executes the protocol and Flash operations. CAN FD retains FDF／BRS／DLC checks, with FF in unused bytes of the final 64-byte block.

[Shared packet definitions](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool operation](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](#app-development__app-enter-boot)

[Step-by-step integration](#porting__porting-profile-u5l4-can-fd) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="i2c-device__article_top"></a>

# I2C Bootloader

<a id="i2c-device__upgrade-u5l4-i2c"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RIIC0` — `100kHz / 7-bit 0x20`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#i2c-device__u5l4-i2c-wiring) · [Measurements and reports](#experiments__u5l4-i2c-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `22,904` bytes<br>Address span: `22,904` / `32,768` bytes<br>Contiguous tail: `9,864` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="i2c-device__u5l4-i2c-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](#serial-device__u5l4-power-jumpers) · [Debug and standalone operation](#serial-device__u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| I2C SDA | `P00_11 / RIIC0 SDA` | `26` | J25/26 (silkscreen 26) |
| I2C SCL | `P00_12 / RIIC0 SCL` | `27` | J25/27 (silkscreen 27) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


| F24 Bridge | U5L Device | Signal |
| --- | --- | --- |
| IICA0 SDA `P63` | RIIC0 SDA `P00_11`, J25/26 (silkscreen 26) | SDA |
| IICA0 SCL `P62` | RIIC0 SCL `P00_12`, J25/27 (silkscreen 27) | SCL |
| GND | J17, black GND jack | Common ground |

- I2C defaults to 100 kHz and 7-bit address `0x20`. Add SDA/SCL pull-ups to a compatible 3.3 V<br>J30 is not a preconnected RIIC0 pull-up.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

STOP delimits requests, and the mailbox retains each reply until read completely. NACK, STOP, prefetch and incomplete replies determine whether a pending reset may execute.

[Shared packet definitions](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](#app-development__app-enter-boot)

[Step-by-step integration](#porting__porting-profile-u5l4-i2c) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="uart-device__article_top"></a>

# UART Bootloader

<a id="uart-device__upgrade-u5l4-uart"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / 8-N-1`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#uart-device__u5l4-uart-wiring) · [Measurements and reports](#experiments__u5l4-uart-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `21,744` bytes<br>Address span: `21,744` / `32,768` bytes<br>Contiguous tail: `11,024` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="uart-device__u5l4-uart-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](#serial-device__u5l4-power-jumpers) · [Debug and standalone operation](#serial-device__u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20 (silkscreen 20) |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21 (silkscreen 21) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


| F24 Bridge | U5L Device | Direction |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`, J25/21 (silkscreen 21) | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`, J25/20 (silkscreen 20) | Device → Bridge |
| GND | J17, black GND jack | Common ground |

- The RLIN30 data interface uses 115200, 8N1, with no flow control<br>Cross-connect TX/RX.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

The data UART is separate from text Log. A serial reply transmission failure preserves the original error and prevents the pending reset.

[Shared packet definitions](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool operation](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](#app-development__app-enter-boot)

[Step-by-step integration](#porting__porting-profile-u5l4-uart) · [App → Boot](#app-development__enter-profile-u5l4-uart)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader

<a id="xmodem-device__upgrade-u5l4-xmodem"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / XMODEM-CRC128`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#xmodem-device__u5l4-xmodem-wiring) · [Measurements and reports](#experiments__u5l4-xmodem-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `22,416` bytes<br>Address span: `22,416` / `32,768` bytes<br>Contiguous tail: `10,352` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="xmodem-device__u5l4-xmodem-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](#serial-device__u5l4-power-jumpers) · [Debug and standalone operation](#serial-device__u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20 (silkscreen 20) |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21 (silkscreen 21) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


| F24 Bridge | U5L Device | Direction |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`, J25/21 (silkscreen 21) | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`, J25/20 (silkscreen 20) | Device → Bridge |
| GND | J17, black GND jack | Common ground |

- The RLIN30 data interface uses 115200, 8N1, with no flow control<br>Cross-connect TX/RX.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

Control packets still use framed ISP; only the data stream uses XMODEM-CRC128. Duplicate block frames do not write again, and an unconfirmed EOT is not resent automatically.

[Shared packet definitions](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](#app-development__app-enter-boot)

[Step-by-step integration](#porting__porting-profile-u5l4-xmodem) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="app-development__article_top"></a>

# App Metadata and IRQ

<a id="app-development__app-settings"></a>

## Image and vector layout

Boot reserves `0x00000000..0x00007FFF`. App starts at `0x00008000`, and the current update range ends at `0x001FFFFF`. The remaining physical Flash is outside this update contract.

- App offset `0x100..0x1FF` holds complete 256-byte Metadata: the first 128 bytes form the core, and the remaining 128 bytes stay `FF`.

- App offset `0x200` holds the U5V1 descriptor, `0x800` holds the 213-entry vector table, and code begins at `0x1000`.

- The final four bytes hold CRC32. Its coverage includes the image prefix, Metadata, descriptor, vectors, code and padding, excluding the trailing CRC32 itself.

<a id="app-development__app-enter-boot"></a>

## How App returns to Boot

1. `hardware_init()` initializes the update interface, and `loop()` polls packet services. Enter Boot cannot work if these services are removed while retaining only application logic.

2. A valid ENTER command produces a reply. UART and CAN wait for successful transmission; I2C waits for the complete reply read and STOP before permitting reset.

3. `Device_RequestReset(U5L_RESET_ENTER_BOOT)` writes the four RRAM request words and complements, then performs a software reset. Boot accepts a request only when reset-source and integrity conditions match.

4. Boot clears the consumed request. Uninitialized ECC-protected RRAM is not read directly; initialization touches only the four reserved words.


<a id="app-development__enter-profile-u5l4-can"></a>

### CAN App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-can)

<a id="app-development__enter-profile-u5l4-can-fd"></a>

### CAN FD App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-can-fd)

<a id="app-development__enter-profile-u5l4-i2c"></a>

### I2C App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_I2cReplyComplete()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-i2c)

<a id="app-development__enter-profile-u5l4-uart"></a>

### UART App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-uart)

<a id="app-development__enter-profile-u5l4-xmodem"></a>

### Xmodem App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `IspXmodemFeed()` → `stream_send()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-xmodem)

<!-- PROFILE_ENTER_PATHS_END -->

## App version selection

Enable exactly one of `ENABLE_APP_VER_101`／`ENABLE_APP_VER_102` in `src/config/user_def.h`; the image version and Log label change together. The timer ISR counts the LED period and foreground flag handling services it.

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="serial-device__article_top"></a>

# Projects, EVM and wiring

[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="serial-device__guide-serial-device-1"></a>

<a id="serial-device__u5l4-evm-wiring"></a>

<a id="serial-device__資料介面與-log"></a>

## EVM and active peripherals

| Item | Setting |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| Target MCU | **R7F711002AEBFP**，QFP176 |
| e² studio Alpha11 Device | **R7F711002EBFP** |
| Main crystal | **Install a 20 MHz crystal at J33**<br>This is not a jumper position |
| PC connection | **J15 USB-C**, onboard J-Link debug and RLIN31 VCOM |

First check [EVB power, jumper and debugging](#serial-device__article_top), then the selected interface's wiring.

| Interface | Wiring lookup |
| --- | --- |
| CAN | [Data wiring, Log and physical pin](#can-device__u5l4-can-wiring) |
| CAN FD | [Data wiring, Log and physical pin](#can-fd-device__u5l4-can-fd-wiring) |
| I2C | [Data wiring, Log and physical pin](#i2c-device__u5l4-i2c-wiring) |
| UART | [Data wiring, Log and physical pin](#uart-device__u5l4-uart-wiring) |
| Xmodem | [Data wiring, Log and physical pin](#xmodem-device__u5l4-xmodem-wiring) |

<a id="serial-device__guide-serial-device-2"></a>

<a id="serial-device__ide-與產物"></a>

## Use in e² studio

1. Open e² studio U5L Alpha11 and select an Eclipse workspace separate from the project folder.

2. Select File → Import → General → Existing Projects into Workspace, then the selected project's `e2studio` directory.

3. Clear Copy projects into workspace and retain the project root and relative paths.

4. Select the target project, use Debug/GNU Arm Embedded 13.2.1, then run Build Project.

5. In Debug Configurations, check the project name and complete ELF path<br>Select J-Link ARM/R7F711002EBFP under Debugger.

6. Use the Boot ELF/SREC for the first download. ISP Tool uses the paired App `*_update.bin`.

7. Before a standalone ISP update, Terminate the debug session and check J11/J12 for the selected reset path.

<!-- U5L_EVB_SETUP_BEGIN -->
[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="serial-device__u5l4-board-identity"></a>

## EVM and active peripherals

| Item | Setting |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| Target MCU | **R7F711002AEBFP**, R-Car U5L4, QFP176, Ethernet T1S variant |
| e2 studio Alpha11 Device | **R7F711002EBFP**<br>The Device selection omits the middle `A` |
| Main crystal | **Install a 20 MHz crystal at J33**<br>Between the MCU socket and long header J26, above J4/J5<br>J33 is not a jumper position |
| PC connection | **J15 USB-C**: onboard J-Link debug/VCOM<br>The target board still needs an independent external supply |

- Orientation: **jumper/component side up, USB J15 at the bottom left, J17/J19/J24 power jacks at the top right**.
- The large central socket is MCU U1.
- The black switch at the bottom right is SW1 RESET.
- Locations follow the front views in the board manual Rev.2.02 pp.12,19.


- The interface pages describe the respective UART/Xmodem, I2C and CAN/CAN FD data pins.

- RLIN31 VCOM, OSTM0 and LED10 retain the board configuration<br>The ISP timer ISR sets flags; foreground code handles LED and Log.

<a id="serial-device__u5l4-power-jumpers"></a>

## Power inputs and jumpers

- The default uses **external 3.3 V**, without a main board.
- Select one of the following supply options.
- The 5 V option uses the onboard regulator; **MCU I/O and VCOM remain at 3.3 V**.


| Connection / jumper | Board location / nearby landmark | External 3.3 V (default) | External 5 V |
| --- | --- | --- | --- |
| J17, black GND jack | Leftmost of the three large power jacks at the top right; black | Supply negative | Supply negative |
| J24, red 3.3 V jack | Rightmost power jack at the top right, marked 3V3 | **+3.3 V** | **Disconnected** |
| J19, red 5 V jack | Middle power jack at the top right, marked 5V0 | **Disconnected** | **+5.0 V** |
| J18, 3.3 V source | Six-pin header below J19/J24 power jacks and LED2/LED3<br>Above J21/J22 | **Bridge 3–6**, other pairs OPEN | **Bridge 1–4**, other pairs OPEN |
| J20, 5 V source | Four-pin header to the right of J22 in the right-side power area<br>Above J13 | **All OPEN** | **Bridge 3–4**, pins 1–2 OPEN |
| J21, 3.3 V current bridge | Below the power jacks, above J13<br>Left of the two adjacent vertical headers, marked P3V3 | **Bridge 1–2** | **Bridge 1–2** |
| J22, 5 V current bridge | Vertical header right of J21 and left of J20, marked P5V0 | Bridge 1–2<br>No 5 V is present; this is not required for MCU power in this option | **Bridge 1–2** |
| J13，A0VREFH | Six-row, three-pin header below J21/J22/J20 and above LED4–LED7 on the right<br>Top row | **Bridge 1–2** | **Bridge 1–2** |
| J13，A1VREFH | Same J13, row 2 from the top, marked A1VREFH | **Bridge 4–5** | **Bridge 4–5** |
| J13，E0VCC | Same J13, row 3 from the top, marked E0VCC | **Bridge 7–8** | **Bridge 7–8** |
| J13，E1VCC | Same J13, row 4 from the top, marked E1VCC | **Bridge 10–11** | **Bridge 10–11** |
| J13，SYSVCC | Same J13, row 5 from the top, marked SYSVCC | **Bridge 13–14** | **Bridge 13–14** |
| J13，VDDIOF | Same J13, bottom row, marked VDDIOF | **Bridge 16–17** | **Bridge 16–17** |

Both supply options use the following settings for onboard J-Link debug/VCOM:

| Component | Board location / nearby landmark | Setting | Purpose / condition |
| --- | --- | --- | --- |
| J16 | Bottom left, directly below USB J15, marked J-Link COM Port and TXD/RXD | **Bridge 1–2 and 3–4** | Native RLIN31 VCOM<br>No extra UART signal wires |
| J37 | Long LED CTRL header above LED10–LED17 and below J14/J23 at the top left<br>Pair 1–2 is at the far left | **Bridge 1–2**, leave other pairs OPEN initially | Connect LED10 |
| J12 | Below the lower-left corner of MCU U1, above J7/J8; three-pin header marked RESET | **Bridge 1–2** | debugger reset<br>**2–3 hold the MCU in reset** |
| J11 | Upper-left part of the SEGGER box at the bottom left, beside the left board edge; marked DBG I/F | **OPEN** | Onboard debug<br>Follow the guide when using an external debugger |
| J9 | Above USB J15, below and left of the SEGGER logo; marked RA4M2 RESET | **OPEN** | Keep RA4M2/J-Link/VCOM running |
| J34／J35／J36 | Below the MCU socket toward the right, above long header J25<br>Left to right: J34 TRST, J35 FLMD, J36 MODE | **All OPEN** | Normal user/debug mode |
| J29／J31／J38 | Above the MCU socket, below long header J27<br>Physical left-to-right order: **J29, J38, J31** | OPEN | No main board is connected in this example<br>OPEN does not disconnect every mux route |
| J14／J23 | Above J37/LED CTRL and below J30 at the top left<br>J14 on the left, J23 on the right | Leave unconnected initially | External pull-up/down supplies are not used |
| J30 | Top-left corner, left of the R-Car logo; long header marked PULL_DOWN/PULL_UP | Leave unconnected initially | External pull-up/down wiring is not used |
| J32 | Bottom right, left of SW1 RESET and below the GreenPAK box; marked ERROR OUT | Leave unconnected initially | ERROROUT monitoring is not used |
| SW1 | Black RESET switch at the bottom-right corner, below LED4–LED7/GreenPAK | **Center OFF** | Avoid the permanent-reset position |

- **J15 USB-C provides debug/VCOM communication; it does not replace target power through J24/J19.**
- Power off before changing jumper<br>J18 **3–6 is not 3–4**. Check the pin1 marking instead of guessing by direction.
- Select only one source in each J13 row<br>Do not combine external and main-board supplies.
- Keep J16 on its native RLIN31 VCOM path.
- See [Debug and standalone operation](#serial-device__u5l4-debug-reset) for the PCB revision and debug-path comparison.

<a id="serial-device__u5l4-header-numbering"></a>

## J25–J28 pin numbering

- **Board silkscreen numbers are MCU package pins**.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin in the manual; the board marking is **143**.
- UM Rev.2.02 Tables 7.6–7.9 provide this mapping:


| Header | Connector-local pins | Board silkscreen = MCU pins | Position in the orientation above |
| --- | --- | --- | --- |
| J25 | 1～44 | 1～44 | Below the MCU socket |
| J26 | 1～44 | 45～88 | Right of the MCU socket |
| J27 | 1～44 | 89～132 | Above the MCU socket |
| J28 | 1～44 | 133～176 | Left of the MCU socket |

Other headers such as J16 and J37 retain their own connector pin numbering; the MCU silkscreen mapping above does not apply to them.

<a id="serial-device__u5l4-debug-reset"></a>

## Debug and standalone operation

| Path | J11 (top-left of the SEGGER box at the bottom left, DBG I/F<br>V0201/V0202) | J12 (below the lower-left corner of the MCU socket, RESET) | Conditions |
| --- | --- | --- | --- |
| Onboard J-Link OB | OPEN | 1–2 | This project uses e2 studio U5L Alpha11 for application Flash download, debugging and VCOM communication |
| External E2/E2 Lite or supported J-Link through J10 | CLOSED | 1–2 | Isolate onboard debug; check the 20-pin 1.27 mm cable and actual U5L tool support |
| Normal standalone operation | According to the debug path in use | OPEN | Use the GreenPAK reset path; check cold startup separately |

- For onboard J-Link, select J-Link ARM and R7F711002EBFP in e² studio.

- Before ISP updates, Terminate the debug session. Power off before changing J11/J12.

- Keep J9 OPEN for onboard J-Link/VCOM operation. An external debugger does not replace target power through J24/J19.

- This example preserves the existing CSA/Option Byte<br>MCU ROM programming and this guide's ISP protocol are separate paths.

<a id="serial-device__u5l4-board-setup-steps"></a>

## Wiring and startup sequence

1. With power off, check the board ID, MCU, 20 MHz oscillator and PCB revision.

2. Select one supply option and configure its power and common jumper.

3. Connect the selected interface to the F24 bridge and connect GND<br>Keep VCOM separate.

4. Apply target power, then connect PC using a J15 USB data cable.

5. Select the J-Link VCOM terminal port at 115200, 8N1, with no flow control.

6. Check the selected Boot project and ELF in e² studio before download.

7. After Terminate, discover the target with ISP Tool and update the paired App through the selected interface.

<a id="serial-device__u5l4-board-sources"></a>

## Wiring sources

- Renesas 176-pin Piggyback Board User’s Manual：R20UT5415ED0202，Rev.2.02，pp.12、19、25–27、32–35、52–59。

- Board schematic: D020707_04_S11_V0202, covering the power, debug/VCOM and LED circuits.

- J25–J28 numbering follows Tables 7.6–7.9<br>Check the matching schematic for J31/J38 markings on early PCB revisions.
<!-- U5L_EVB_SETUP_END -->

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="porting__article_top"></a>

# Boot/App porting and Flash

<a id="porting__porting-start"></a>

Choose a reading task for its dedicated steps. Partition changes, Flash library use and complete-example integration are maintained separately.

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="porting__project-integration-walkthrough"></a>

## Start with paired projects

This tutorial uses the F24 Bridge. Projects with USB-UART wired directly to Basic Boot start with the [Direct UART App integration tutorial](../simple_renesas_isp_uart_tool/#porting).

[Select projects and retained programs by MCU/interface](#porting__profile-porting-paths)

For subsequent steps, replace project names with the selected interface pair. Common steps apply to each interface; consult its settings for actual API and IRQ bindings.

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Import Boot／App for the same interface in e² studio; verify MCU, board and independent Log. | Retain the original pair and recovery images. |
| 2. Establish the original example | Follow the wiring page to install Boot, then update the paired App using the F24 bridge. | Confirm INFO, APP_READY and the installed image. |
| 3. Add application functions | Add application sources to App and retain initialization and foreground services in `custom_func.c`. | Do not add a second main, startup, vector or formatter. |
| 4. Retain update services | Retain parsing, reply completion and deferred reset for the selected interface on each foreground iteration. | App remains queryable and can return to Boot. |
| 5. Adapt board and IRQ | Adapt clock, pin, timer and peripherals in Driver; retain shared packets in Middleware. | Verify actual vectors and interrupt sources; GPIO activity does not establish update success. |
| 6. Prepare images | Select the version in `src/config/user_def.h`; partition changes separately synchronize linker, startup and metadata. | Use the fresh update BIN after IDE Build Project. |
| 7. Install and update | Install a new Boot when the contract changes. With App running, discover, Enter Boot and confirm the contract first. | Require complete replies, CRC32 and matching installed identity. |
| 8. Validate and recover | Validate cold startup, return to Boot, mismatched images, range protection and interrupted updates. | Retain reports; never automatically repeat erase／END for an unknown outcome. |

`src/App/custom_func.c` · `src/Middleware/isp` · `src/App/drv_flash.c` · `src/PE0`

[App → Boot](#app-development__app-enter-boot)
[CAN](#porting__porting-profile-u5l4-can) · [CAN-FD](#porting__porting-profile-u5l4-can-fd) · [I2C](#porting__porting-profile-u5l4-i2c) · [UART](#porting__porting-profile-u5l4-uart) · [XMODEM](#porting__porting-profile-u5l4-xmodem)
<!-- PROJECT_INTEGRATION_END -->

<a id="porting__profile-porting-paths"></a>

<a id="porting__porting-profile-u5l4-can"></a>

### CAN

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-can)

<a id="porting__porting-profile-u5l4-can-fd"></a>

### CAN FD

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

<a id="porting__porting-profile-u5l4-i2c"></a>

### I2C

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

<a id="porting__porting-profile-u5l4-uart"></a>

### UART

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-uart)

<a id="porting__porting-profile-u5l4-xmodem"></a>

### Xmodem

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->

<a id="porting__boot-partition-resize"></a>

## Resize the Boot partition

Boot currently reserves `32KiB`, with App at `0x8000`. A change requires both projects and their outputs to remain consistent; changing one linker length is insufficient.

1. In both projects, edit `U5L_IMAGE_BOOT_SIZE`／`U5L_IMAGE_APP_START`／`U5L_IMAGE_APP_CAPACITY` in `src/Middleware/isp/u5l_image_contract.h`.

2. Synchronize the ROM origin and length in both Boot／App linker files, App entry prefix and descriptor constants, and image geometry checks in `scripts/package_image.ps1`.

3. The Flash driver’s `32KiB` logical update group must align with the new App start. Low-address physical blocks are `16KiB`, and upper blocks are `64KiB`; each complete physical erase block must exclude Boot.

4. For example, with `64KiB`, App starts at `0x10000` and capacity is `0x1F0000`. Recheck every vector address, packaging geometry, the Tool contract and erase protection.

`16KiB` requires reducing Boot and changing the Flash logical group; the current projects cannot use it directly. After compilation, confirm actual Boot occupancy and the final available region before board recovery validation.

<!-- BOOT_PARTITION_RESIZE_END -->

## Project and handoff conditions

`src/PE0` owns startup and vectors. `drv_handoff.c` stops the data interface and timer, clears pending IRQ, sets VTOR, and hands off using App MSP／Thumb entry. The Flash busy path uses RAM vectors and RAM functions.

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->

<a id="porting__flash-library-workshop"></a>

## Flash and IDE with a custom protocol

A custom protocol may retain its own Host and handshake. Flash bounds, RAM execution, IRQ and valid App decisions still require a complete contract.

<a id="porting__flash-only-u5l4"></a>

## U5L4 Flash library and IDE implementation

1. Copy and rename the paired projects in e² studio, verify MCU, ROM／RAM and every internal project path, and retain the original board initialization.

2. Retain `Device_FlashInit()` and the RFD28F RAM execution path in `drv_flash.c`. `Device_FlashBegin(size)` establishes a bounded update session.

3. Call `Device_FlashErase(address)` before the first data in a new logical group, then feed `Device_FlashWriteWord(address, data)` sequentially to assemble each 512-byte physical write. Pad the final partial unit with FF and remain inside App bounds.

4. Use `Device_FlashRead(address, data, size)` for ECC-safe reads. Restore read mode, caches and interrupt state after programming, then perform the custom integrity check.

5. Replace the Middleware packet entry with the custom protocol and the image validation entry with the selected verification method; also update App packaging and Tool／Host acceptance conditions. Keep the example Metadata while updates still use the existing ISP Tool.

6. Retain App update services and the return-to-Boot mechanism after a complete reply, or provide an independent hardware entry. Errors, power loss and invalid App must leave a recoverable Boot entry.

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="reference__article_top"></a>

# Flash, Metadata and U5V1 reference

- [Metadata／IRQ](#app-development__app-settings)
- [RFD28F](#porting__flash-only-u5l4)
- [UART／I2C／XMODEM](serial-protocol.html#guide-serial-device-5)

Hardware references are the R-Car U5L User’s Manual Rev.1.10, Flash User’s Manual Rev.1.00, RS-CANFD IP Manual Rev.1.20, RIIC IP Manual Rev.1.10 and the matching board manual. Applicability depends on the exact part, package and board revision.

RS-CANFD0 and CANXL are different controllers. This example uses CAN0 of RS-CANFD0 only, with FIFO0 and IRQ46 for reception and TX buffer0 for transmission.

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="experiments__article_top"></a>

# Experiment data by interface

<a id="experiments__experiment-scope"></a>

Each interface uses the same timing and result recording method.

## Recorded fields

- Update phase durations and total time.
- BIN size, CRC32 and complete installed identity.
- Bridge／Device counter scope and deltas.
- Conditions for cold startup, App → Boot and interrupted updates.

<a id="experiments__u5l4-can-update-measurements"></a>

## CAN

[Project and wiring](#can-device__article_top) · [Tool operation](../slide_simple_renesas_isp_tool/can-update.html)

<a id="experiments__u5l4-can-fd-update-measurements"></a>

## CAN FD

[Project and wiring](#can-fd-device__article_top) · [Tool operation](../slide_simple_renesas_isp_tool/can-fd.html)

<a id="experiments__u5l4-i2c-update-measurements"></a>

## I2C

[Project and wiring](#i2c-device__article_top) · [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)

<a id="experiments__u5l4-uart-update-measurements"></a>

## UART

[Project and wiring](#uart-device__article_top) · [Tool operation](../slide_simple_renesas_isp_tool/uart.html)

<a id="experiments__u5l4-xmodem-update-measurements"></a>

## Xmodem

[Project and wiring](#xmodem-device__article_top) · [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="tool-guides__article_top"></a>

# Tool operation and communication-test entries

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

- [CAN](../slide_simple_renesas_isp_tool/can-update.html)
- [CAN FD](../slide_simple_renesas_isp_tool/can-fd.html)
- [I2C](../slide_simple_renesas_isp_tool/i2c.html)
- [UART](../slide_simple_renesas_isp_tool/uart.html)
- [Xmodem](../slide_simple_renesas_isp_tool/xmodem.html)

Load an App BIN for the same interface, compare offline CRC32／Metadata with the discovered device contract, then update. Complete Enter Boot first if App is already running.

Completion requires confirmation of App and the installed image. Preserve the report and device state for an unconfirmed outcome; erase, write and END are not resent automatically.

---

[U5L Bootloader](#index__article_top)


---

[U5L Bootloader](index.html)

<!-- IDE_SETTINGS_PRINT_BEGIN -->
<a id="ide-settings__ide-settings"></a>

## e² studio settings and special-file operations

<a id="ide-settings__ide-u5l4"></a>

This page covers the R-Car U5L4 CAN, CAN FD, I2C, UART and Xmodem Boot/App projects. They use their own BSP and GCC configuration, rather than the RA6 FSP Stacks workflow.

## Import, copy and select a project

1. In e² studio, select **File → Import → General → Existing Projects into Workspace → Next**.
2. Under **Select root directory → Browse**, select the chosen project's `e2studio` directory. Clear **Copy projects into workspace**, confirm the name and click **Finish**.
3. To create an independent copy, first copy the complete project root containing both `src` and `e2studio`, then import the copy. Copying only the Eclipse `e2studio` node omits relative sources.
4. Select the copy in Project Explorer and choose **Rename** from its context menu. Under **Properties → Resource → Linked Resources**, confirm that source links still refer to the copy.
5. Right-click and select **Build Configurations → Set Active → Debug**.
6. Open **Properties → C/C++ Build → Settings** and check **Configuration** at the top and the **Toolchain** Tab. Retain GNU Arm Embedded `13.2.1.arm-13-7`.

## Compiler, linker and special sources

1. In that window, select **Tool Settings → GNU Arm Cross C Compiler → Includes** and inspect the project's include directories.
2. Under **Preprocessor**, check the selected Boot/App and data-interface macros. Do not overwrite them with another project's settings.
3. Expand **GNU Arm Cross C Linker → General → Script files (-T)** and check the actual relative path to `src/config/section.ld`.
4. In Project Explorer, expand the linked `src → config` and open `section.ld`. If no dedicated editor is available, right-click and select **Open With → Text Editor**.
5. When changing Boot/App ROM start and length, also update the image contract and packaging geometry as described in the [partition procedure](flash-partition.html). Retain RAM execution regions and copy tables.
6. Under `src → PE0`, open `cstart_pe0.s`, `vecttable_pe0.s` and `app_entry.s`. Check startup, vectors and App entry separately; they are not ordinary headers.
7. Right-click a source and select **Resource Configurations → Exclude from Build** to check whether it is compiled in the active configuration<br>Preserve project-relative locations when adding sources.
8. Inspect hooks under **Settings → Build Steps**, and open `e2studio/makefile.targets` to check packaging dependencies. Ordinary Build automatically runs the existing project steps.

## Build and download configuration

1. Select the target project in Project Explorer, then choose **Project → Build Project**.
2. Open **Window → Show View → Console** to open Console, check the project name and errors<br>Inspect the ELF, map and images in `e2studio/Debug`.
3. Select **Run → Debug Configurations** and choose this project's Renesas debug configuration on the left.
4. In the **Main** Tab, check **Project** and **C/C++ Application**. Use **Browse** to select the current project's ELF.
5. In the **Debugger** Tab, select J-Link ARM and the IDE-listed device `R7F711002EBFP`. The chip is marked `R7F711002AEBFP`; see [EVM setup](evb-setup.html) for the mapping.
6. In the **Startup** Tab, check loading settings and click **Apply** before starting Debug. Check Boot/App programming ranges separately from the App update BIN.
7. To finish, select this project's session in **Debug** view and click **Terminate**, then restart according to EVM setup. Power, jumpers and header pin mapping are documented in [EVM setup](evb-setup.html).

[U5L project settings](serial-device.html) · [Flash/handoff requirements](boot-app-contract.html)
<!-- IDE_SETTINGS_PRINT_END -->
