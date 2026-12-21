[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader architecture

Boot/App/Host responsibilities, startup validation, update workflow, and RAM handoff.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Boot, App, and Host responsibilities | [Read](#boot-architecture) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-architecture) |
| Startup, update, and handoff | [Read](#boot-app-handoff) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="boot-architecture"></a>

## Boot, App, and Host responsibilities

[Shared architecture and lifecycle](../slide_boot_loader_for_RL78/architecture.html#boot-architecture) explains Tool, bridge, Boot and App responsibilities.

<a id="boot-app-handoff"></a>

## Startup, update, and handoff

- RH850 reserves 64 KiB Boot and hands App EBASE / INTBP over with the R8V1 contract.
- RAM and ECC initialization must avoid the handoff region.
- See each interface's MCU project table for actual reserved addresses.


- [Shared startup and update flowcharts](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff): apply to the shared ISP lifecycle, without implying reuse of RL78 addresses or Flash driver.
- [Shared ENTER, normal reset and retained RAM conditions](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff)
- [RH850 startup, FCL RAM and Flash porting](porting.html)
- [512-entry IRQ table and App configuration](app-development.html)

<!-- APP_ENTER_MECHANISM_BEGIN -->
<a id="app-enter-boot"></a>

[Actual App return programs by MCU/interface](#profile-enter-paths)

## App-to-Boot return mechanism

The [shared return flow](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot) explains ENTER, reply completion and reset ordering. RH850 uses its own reserved RAM and startup contract.

1. Serial App `custom_func.c` runs `RuntimeStart()` in `hardware_init()` and repeatedly calls `RuntimePoll()` from `loop()` to handle serial commands and pending actions.
2. After serial reply completion, `Action()` calls `Device_RequestReset(BOOT_APP_ENTER_REQUEST)` to write the request and trigger reset.
3. Boot reads the return request, validates the image and remains in the update service. Normal startup and subsequent handoff retain the R8V1 EBASE/INTBP contract.

- The reserved area is `0xFEDFFFF0..0xFEDFFFFF`. Linker, startup and RAM/ECC initialization must exclude this area.
- UART/Xmodem data uses RLIN31; Log uses independent RLIN30. I2C uses RIIC1.
- I2C reply completion also requires final NACK/STOP and accounting for prefetched bytes. Loading the transmit register alone is insufficient.
- Reply failure, expiry or abandonment cancels the pending serial action. UART0 z/Z is an independent normal reset.
- CAN/CAN FD retain their own control commands and reply paths. See the [interface flow](can-device.html#guide-can-device-4).

[Tool operation and state confirmation](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update) · [Startup and porting](porting.html)
<!-- APP_ENTER_MECHANISM_END -->

<a id="platform-differences"></a>

## Implementation differences between RL78 and RH850

| Item | RL78 | RH850/F1KM |
| --- | --- | --- |
| Boot partition and App start | Defined by MCU and project configuration, rather than inferred from another family's capacity | These examples reserve 64 KiB Boot, with App starting at 0x10000 |
| Flash backend | F13 FSL、F24 RFD Type02、G16 RFSP、G22 RFD Type01 | FCL<br>Environment preparation and required code / data reside in RAM |
| App IRQ handoff | Each MCU's fixed vectors / dispatcher and IRQ ABI | R8V1, EBASE / INTBP and 512-entry IRQ table |
| RAM handoff | Reserved regions and startup / stack / BSS settings follow each MCU project | Reserve 0xFEDFFFF0..0xFEDFFFFF; ECC initialization skips the handoff region |
| Communication peripherals | Project-specific CAN, SAU UART or IICA | CAN / CAN FD, RLIN31 or RIIC1<br>RLIN30 provides independent Log output |

Interface flows explain reception, CRC, complete replies and failure states: [CAN / CAN FD startup and update](can-device.html#guide-can-device-4) / [I2C](i2c-device.html#i2c-boot-flow) / [UART](uart-device.html#uart-boot-flow) / [Xmodem](xmodem-device.html#xmodem-boot-flow).

<!-- MODEL_BOOT_FLOWS_BEGIN -->
<a id="model-boot-flows"></a>

## Model-specific Boot flows

- The lifecycle is shared.
- Startup order, stay conditions and the CPU handoff remain project-specific.

| Model / interface | Startup | Stay / return | App handoff |
| --- | --- | --- | --- |
| <a id="boot-flow-rh850-can"></a>RH850 / CAN | Keep the handoff area outside ECC/RAM initialization.<br>Read the cookie, initialize peripherals and validate the image. | Start a valid App unless ENTER was requested.<br>Idle exit after ENTER is limited to sessions that have not started updating. | Stop this project's CAN/RLIN31/RIIC1 peripherals and set the App owner.<br>Hand off EBASE/INTBP and App entry under R8V1. |
| <a id="boot-flow-rh850-can-fd"></a>RH850 / CAN FD | Keep the handoff area outside ECC/RAM initialization.<br>Read the cookie, initialize peripherals and validate the image. | Start a valid App unless ENTER was requested.<br>Idle exit after ENTER is limited to sessions that have not started updating. | Stop this project's CAN/RLIN31/RIIC1 peripherals and set the App owner.<br>Hand off EBASE/INTBP and App entry under R8V1. |
| <a id="boot-flow-rh850-uart"></a>RH850 / UART | Keep the handoff area outside ECC/RAM initialization.<br>Read the cookie, initialize peripherals and validate the image. | Start a valid App unless ENTER was requested.<br>Idle exit additionally requires a valid image, not dirty and not active. | Stop this project's CAN/RLIN31/RIIC1 peripherals and set the App owner.<br>Hand off EBASE/INTBP and App entry under R8V1. |
| <a id="boot-flow-rh850-i2c"></a>RH850 / I2C | Keep the handoff area outside ECC/RAM initialization.<br>Read the cookie, initialize peripherals and validate the image. | Start a valid App unless ENTER was requested.<br>Idle exit additionally requires a valid image, not dirty and not active. | Stop this project's CAN/RLIN31/RIIC1 peripherals and set the App owner.<br>Hand off EBASE/INTBP and App entry under R8V1. |
| <a id="boot-flow-rh850-xmodem"></a>RH850 / Xmodem | Keep the handoff area outside ECC/RAM initialization.<br>Read the cookie, initialize peripherals and validate the image. | Start a valid App unless ENTER was requested.<br>Idle exit additionally requires a valid image, not dirty and not active. | Stop this project's CAN/RLIN31/RIIC1 peripherals and set the App owner.<br>Hand off EBASE/INTBP and App entry under R8V1. |

Source entry: each project's `custom_func.c` (`src/custom_func.c` on RA6M3), startup adapter and local handoff/Flash modules. Transfer never enters this Boot/App path.

<a id="boot-flash-usage"></a>

## Boot Flash usage

- Figures come from each project's DefaultBuild linker map or Debug ELF load sections.
- Address span includes gaps and alignment from Boot start to its final used address.
- Contiguous tail is reserved space minus address span.
- Flash initializers for RAM execution are included. BSS and monitor / option regions outside Boot are excluded.
- HEX text length and partition-filling bytes do not represent code usage.
- Compiler and build options can change these figures. Existing project budget guards still apply.

Unit: bytes. [Build-source identities](data/boot_flash_usage.json).

| Model / interface | Boot reserve | Allocated sections | Address span | Contiguous tail |
| --- | ---: | ---: | ---: | ---: |
| RH850 / CAN | `65,536` | `46,724` | `48,272` | `17,264` |
| RH850 / CAN FD | `65,536` | `46,704` | `48,252` | `17,284` |
| RH850 / UART | `65,536` | `32,042` | `33,592` | `31,944` |
| RH850 / I2C | `65,536` | `33,670` | `35,220` | `30,316` |
| RH850 / Xmodem | `65,536` | `33,002` | `34,552` | `30,984` |
<!-- MODEL_BOOT_FLOWS_END -->


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### App return programs by MCU and interface

The entries below identify actual App foreground service, reply conditions and the paired Boot consumer. Retain them with their parser, driver, timer, metadata, IRQ and retained RAM contract.

<a id="enter-profile-rh850-can"></a>

#### RH850/F1KM-S1 / CAN

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| Initialization and foreground service | `hardware_init()`: `RuntimeStart()`, `Device_CanInit()`<br>`loop()`: `Device_CanRead()` and control-command processing |
| Reply/action condition | `loop()` requires successful `Device_CanSend()` and zero status before returning |
| Request, reset and Boot consumer | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>Retain `0xFEDFFFF0..0xFEDFFFFF`; Boot `hardware_init()` consumes the cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-rh850-can)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-rh850-can-fd"></a>

#### RH850/F1KM-S1 / CAN FD

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |
| Initialization and foreground service | `hardware_init()`: `RuntimeStart()`, `Device_CanInit()`<br>`loop()`: `Device_CanRead()` and control-command processing |
| Reply/action condition | `loop()` requires successful `Device_CanSend()` and zero status before returning |
| Request, reset and Boot consumer | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>Retain `0xFEDFFFF0..0xFEDFFFFF`; Boot `hardware_init()` consumes the cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-rh850-can-fd)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-rh850-uart"></a>

#### RH850/F1KM-S1 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RH850_S1_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| Reply/action condition | `RuntimePoll()` authorizes `Action()` through `IspBusReplyComplete()` |
| Request, reset and Boot consumer | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>Retain `0xFEDFFFF0..0xFEDFFFFF`; Boot `hardware_init()` consumes the cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-rh850-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-rh850-i2c"></a>

#### RH850/F1KM-S1 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| Reply/action condition | `RuntimePoll()` authorizes `Action()` through `IspBusReplyComplete()`<br>`IspBusReplyIdle()` cancels abandoned pending action<br>RIIC NACK/STOP completes the reply |
| Request, reset and Boot consumer | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>Retain `0xFEDFFFF0..0xFEDFFFFF`; Boot `hardware_init()` consumes the cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-rh850-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-rh850-xmodem"></a>

#### RH850/F1KM-S1 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| Reply/action condition | `RuntimePoll()` authorizes `Action()` through `IspBusReplyComplete()` |
| Request, reset and Boot consumer | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>Retain `0xFEDFFFF0..0xFEDFFFFF`; Boot `hardware_init()` consumes the cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-rh850-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<!-- PROFILE_ENTER_PATHS_END -->

---

[Guide home](index.html) · [Next: ISP packet format index](protocols.html)
