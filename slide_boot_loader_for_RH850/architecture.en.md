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

---

[Guide home](index.html) · [Next: ISP packet format index](protocols.html)
