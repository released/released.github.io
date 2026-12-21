<a id="article_top"></a>

<a id="index__article_top"></a>

# U5L Bootloader

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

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

## Start with an interface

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

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#serial-device__u5l4-evm-wiring) · [Measurements and reports](#experiments__u5l4-can-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN` |
| Boot Flash usage | Allocated sections: `28,576` bytes<br>Address span: `28,576` / `32,768` bytes<br>Contiguous tail: `4,192` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app` |

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

The RX FIFO interrupt only moves bounded frame data; the foreground executes the protocol and Flash operations. CAN FD retains FDF／BRS／DLC checks, with FF in unused bytes of the final 64-byte block.

[Shared packet definitions](../slide_boot_loader_for_RL78/reference.html#guide-reference-10)

[Tool operation](../slide_simple_renesas_isp_tool/can-update.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-can) · [App → Boot](#app-development__enter-profile-u5l4-can)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-fd-device__article_top"></a>

# CAN FD Bootloader

<a id="can-fd-device__upgrade-u5l4-can-fd"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#serial-device__u5l4-evm-wiring) · [Measurements and reports](#experiments__u5l4-can-fd-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `28,568` bytes<br>Address span: `28,568` / `32,768` bytes<br>Contiguous tail: `4,200` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

The RX FIFO interrupt only moves bounded frame data; the foreground executes the protocol and Flash operations. CAN FD retains FDF／BRS／DLC checks, with FF in unused bytes of the final 64-byte block.

[Shared packet definitions](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool operation](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-can-fd) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="i2c-device__article_top"></a>

# I2C Bootloader

<a id="i2c-device__upgrade-u5l4-i2c"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RIIC0` — `100kHz / 7-bit 0x20`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#serial-device__u5l4-evm-wiring) · [Measurements and reports](#experiments__u5l4-i2c-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `22,904` bytes<br>Address span: `22,904` / `32,768` bytes<br>Contiguous tail: `9,864` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

STOP delimits requests, and the mailbox retains each reply until read completely. NACK, STOP, prefetch and incomplete replies determine whether a pending reset may execute.

[Shared packet definitions](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-i2c) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="uart-device__article_top"></a>

# UART Bootloader

<a id="uart-device__upgrade-u5l4-uart"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / 8-N-1`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#serial-device__u5l4-evm-wiring) · [Measurements and reports](#experiments__u5l4-uart-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `21,744` bytes<br>Address span: `21,744` / `32,768` bytes<br>Contiguous tail: `11,024` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

The data UART is separate from text Log. A serial reply transmission failure preserves the original error and prevents the pending reset.

[Shared packet definitions](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool operation](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-uart) · [App → Boot](#app-development__enter-profile-u5l4-uart)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader

<a id="xmodem-device__upgrade-u5l4-xmodem"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / XMODEM-CRC128`.

- [Boot／App](#examples__device-upgrade-paths) · [Wiring](#serial-device__u5l4-evm-wiring) · [Measurements and reports](#experiments__u5l4-xmodem-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `22,416` bytes<br>Address span: `22,416` / `32,768` bytes<br>Contiguous tail: `10,352` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

Control packets still use framed ISP; only the data stream uses XMODEM-CRC128. Duplicate block frames do not write again, and an unconfirmed EOT is not resent automatically.

[Shared packet definitions](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-xmodem) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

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

<a id="serial-device__guide-serial-device-1"></a>

<a id="serial-device__u5l4-evm-wiring"></a>

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

## Data interfaces and Log

| Purpose | MCU signal | Physical pin／connector position／silkscreen |
| --- | --- | --- |
| UART／Xmodem TX | P00_2 / RLIN30 TX | 20 / J25 local 20 / 20 |
| UART／Xmodem RX | P00_3 / RLIN30 RX | 21 / J25 local 21 / 21 |
| I2C SDA | P00_11 / RIIC0 SDA | 26 / J25 local 26 / 26 |
| I2C SCL | P00_12 / RIIC0 SCL | 27 / J25 local 27 / 27 |
| CAN／CAN FD TX | P00_0 / CAN0 TX | 18 / J25 local 18 / 18 |
| CAN／CAN FD RX | P00_1 / CAN0 RX | 19 / J25 local 19 / 19 |
| Log TX | P00_5 / RLIN31 TX | 24 / J25 local 24 / 24 |
| Log RX | P00_4 / RLIN31 RX | 23 / J25 local 23 / 23 |
| LED10 | P18_0 | 143 / J28 local 11 / 143 |

- Connect UART／Xmodem TX to F24 UART1 RX and RX to F24 UART1 TX, with common ground. Onboard VCOM connects through J16 1–2／3–4 to RLIN31 for Log only.

- I2C uses external pull-up resistors at a voltage compatible with both I/O domains. Connect SDA／SCL to the selected F24 I2C port.

- CAN／CAN FD requires a target CAN transceiver before connection to F24 CANH／CANL. Fit termination at both bus ends and establish a common reference ground.

- J25／J26／J27／J28 silkscreen labels are MCU pin number identifiers; connector local position and silkscreen are distinct. LED10 requires J37 1–2.

<a id="serial-device__guide-serial-device-2"></a>

## IDE and outputs

1. Import the selected project’s `e2studio` directory into e² studio and confirm the project name and MCU.

2. Select the project and run Build Project, confirm no errors in Problems, and inspect its Debug outputs.

3. The programmer uses the Boot ELF／SREC. ISP Tool uses the paired App `*_update.bin`; it must not load Boot or a whole-device programmer image.

4. Verify the selected project and full ELF path in Debug Configurations before installation. Terminate the debug session before standalone updates.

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
