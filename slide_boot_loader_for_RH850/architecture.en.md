[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader architecture

Boot/App/Host responsibilities, startup validation, update workflow, and RAM handoff.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and platform comparison</summary>

| Chapter / specification | This page | Other platform |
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

---

[Guide home](index.html) · [Next: ISP packet format index](protocols.html)
