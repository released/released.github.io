<!-- GUIDE_OVERVIEW -->
[Knowledge base](https://released.github.io/) · [RL78 Bootloader](../slide_boot_loader_for_RL78/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/) · [RA6 Bootloader](../slide_boot_loader_for_RA6/) · [U5L Bootloader](../slide_boot_loader_for_U5L/)

<a id="article_top"></a>

# Simple Renesas ISP Tool operation guide

Update Device App through an MCU bridge using CAN, CAN FD, I2C, UART or Xmodem, and run interface communication tests.

[First use: Download](downloads.html) → [Connect and identify Host](operation.html#tool-operation) → select an interface below.

**Wiring quick links:** [RL78: F13/F24/G16/G22](serial-wiring.html#serial-rl78-wiring) · [RH850: UART/Xmodem, I2C and Log](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring) · [RA6: EK-RA6M3](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**When App is running:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)?[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)?[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)?[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RL78/F13](../slide_boot_loader_for_RL78/flash-library-f13.html#flash-only-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-library-f24.html#flash-only-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-library-g16.html#flash-only-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-library-g22.html#flash-only-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-library-rh850.html#flash-only-rh850)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-library-ra6m3.html#flash-only-ra6m3)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<a id="reader-tasks"></a>

## Start by goal

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [RL78](../slide_boot_loader_for_RL78/architecture.html)／[RH850](../slide_boot_loader_for_RH850/architecture.html)／[RA6](../slide_boot_loader_for_RA6/architecture.html)／[U5L](../slide_boot_loader_for_U5L/architecture.html) |
| App-to-Boot return mechanism | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| App Metadata and IRQ | [RL78](../slide_boot_loader_for_RL78/app-development.html)／[RH850](../slide_boot_loader_for_RH850/app-development.html)／[RA6](../slide_boot_loader_for_RA6/app-development.html)／[U5L](../slide_boot_loader_for_U5L/app-development.html) |
| ISP packet formats by interface | [RL78](../slide_boot_loader_for_RL78/protocols.html)／[RH850](../slide_boot_loader_for_RH850/protocols.html)／[RA6](../slide_boot_loader_for_RA6/protocols.html)／[U5L](../slide_boot_loader_for_U5L/protocols.html) |
| ISP Tool operation | [Settings, updates, transfer tests and results](#tool-interfaces) |
| Project integration and Flash porting | [RL78](../slide_boot_loader_for_RL78/porting.html#porting-start)／[RH850](../slide_boot_loader_for_RH850/porting.html#porting-start)／[RA6](../slide_boot_loader_for_RA6/porting.html#porting-start)／[U5L](../slide_boot_loader_for_U5L/porting.html#porting-start) |
| MCU, interface and role examples | [RL78](../slide_boot_loader_for_RL78/examples.html#device-upgrade-paths)／[RH850](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths)／[RA6](../slide_boot_loader_for_RA6/examples.html#device-upgrade-paths)／[U5L](../slide_boot_loader_for_U5L/examples.html#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)／[U5L](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| Update timings, measurements and source reports | [RL78](../slide_boot_loader_for_RL78/experiments.html#experiment-scope)／[RH850](../slide_boot_loader_for_RH850/experiments.html#experiment-scope)／[RA6](../slide_boot_loader_for_RA6/experiments.html#experiment-scope)／[U5L](../slide_boot_loader_for_U5L/experiments.html#experiment-scope) |

<a id="tool-interfaces"></a>

## Choose operations by interface

<!-- ISP_MODE_NAV_BEGIN -->
| Interface | Tool operation | MCU projects and experiments |
| --- | --- | --- |
| CAN | [Settings, updates and communication tests](can-update.html) | [RL78](../slide_boot_loader_for_RL78/can-device.html)／[RH850](../slide_boot_loader_for_RH850/can-device.html)／[RA6](../slide_boot_loader_for_RA6/can-device.html)／[U5L](../slide_boot_loader_for_U5L/can-device.html) |
| CAN FD | [Settings, updates and communication tests](can-fd.html) | [RL78](../slide_boot_loader_for_RL78/can-fd-device.html)／[RH850](../slide_boot_loader_for_RH850/can-fd-device.html)／[RA6](../slide_boot_loader_for_RA6/can-fd-device.html)／[U5L](../slide_boot_loader_for_U5L/can-fd-device.html) |
| I2C | [Settings, updates and communication tests](i2c.html) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850](../slide_boot_loader_for_RH850/i2c-device.html)／[RA6](../slide_boot_loader_for_RA6/i2c-device.html)／[U5L](../slide_boot_loader_for_U5L/i2c-device.html) |
| UART | [Settings, updates and communication tests](uart.html) | [RL78](../slide_boot_loader_for_RL78/uart-device.html)／[RH850](../slide_boot_loader_for_RH850/uart-device.html)／[RA6](../slide_boot_loader_for_RA6/uart-device.html)／[U5L](../slide_boot_loader_for_U5L/uart-device.html) |
| Xmodem | [Settings, updates and communication tests](xmodem.html) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](../slide_boot_loader_for_RH850/xmodem-device.html)／[RA6](../slide_boot_loader_for_RA6/xmodem-device.html)／[U5L](../slide_boot_loader_for_U5L/xmodem-device.html) |
<!-- ISP_MODE_NAV_END -->

## Shared functions

| Topic | Direct entry |
| --- | --- |
| BIN / live fields, completion and error interpretation | [Field reference](field-reference.html)<br>[Update results](update-results.html)<br>[Reports and recovery](reports-and-recovery.html) |
| I2C / UART / Xmodem wiring and shared update flow | [Shared serial operations](serial-isp.html) |
| CAN communication tests | [Custom Transfer](custom-transfer.html) |
| Tool, Host and Device data flow | [Layer-by-layer CAN protocol walkthrough](can-protocol.html) |
| Update the bridge Host App itself | [Misc / Host self-update](host-firmware.html) |
| Bootloader architecture, Metadata, IRQ and porting | [RL78](../slide_boot_loader_for_RL78/)／[RH850](../slide_boot_loader_for_RH850/)／[RA6](../slide_boot_loader_for_RA6/)／[U5L](../slide_boot_loader_for_U5L/) |

- Project availability, supported update interfaces and board validation scope are interpreted separately.
- MCU guides maintain model configuration and records centrally.


<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## Other MCU guides

[Other MCU guides](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
