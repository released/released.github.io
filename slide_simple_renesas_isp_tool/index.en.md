<!-- GUIDE_OVERVIEW -->
[Knowledge base home](https://released.github.io/) · [RL78 Bootloader](../slide_boot_loader_for_RL78/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Simple Renesas ISP Tool operation guide

Update Device App through an MCU bridge using CAN, CAN FD, I2C, UART or Xmodem, and run interface communication tests.

[First use: Download](downloads.html) → [Connect and identify Host](operation.html#tool-operation) → select an interface below.

**Wiring quick reference:** [RL78: F13 / F24 / G16 / G22](serial-isp.html#serial-rl78-wiring) · [RH850: UART / Xmodem, I2C and Log](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring)

<a id="reader-tasks"></a>

## Start by goal

| Subject of interest | Direct entry |
| --- | --- |
| ISP workflow and platform differences | [RL78](../slide_boot_loader_for_RL78/architecture.html)／[RH850](../slide_boot_loader_for_RH850/architecture.html) |
| App-to-Boot return mechanism | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot) |
| ISP packet formats | [RL78](../slide_boot_loader_for_RL78/protocols.html)／[RH850](../slide_boot_loader_for_RH850/protocols.html) |
| ISP Tool operation | [Select an operation interface](#tool-interfaces) |
| Implement in an existing project | [RL78](../slide_boot_loader_for_RL78/porting.html#porting-start)／[RH850](../slide_boot_loader_for_RH850/porting.html#porting-start) |
| MCU and peripheral examples | [RL78](../slide_boot_loader_for_RL78/examples.html#device-upgrade-paths)／[RH850](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths) |
| MCU/board wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring) |

<a id="tool-interfaces"></a>

## Choose operations by interface

<!-- ISP_MODE_NAV_BEGIN -->
| Interface | Tool operation | MCU projects and experiments |
| --- | --- | --- |
| CAN | [Settings, updates and communication tests](can-update.html) | [RL78](../slide_boot_loader_for_RL78/can-device.html)／[RH850](../slide_boot_loader_for_RH850/can-device.html) |
| CAN FD | [Settings, updates and communication tests](can-fd.html) | [RL78](../slide_boot_loader_for_RL78/can-fd-device.html)／[RH850](../slide_boot_loader_for_RH850/can-fd-device.html) |
| I2C | [Settings, updates and communication tests](i2c.html) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850](../slide_boot_loader_for_RH850/i2c-device.html) |
| UART | [Settings, updates and communication tests](uart.html) | [RL78](../slide_boot_loader_for_RL78/uart-device.html)／[RH850](../slide_boot_loader_for_RH850/uart-device.html) |
| Xmodem | [Settings, updates and communication tests](xmodem.html) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](../slide_boot_loader_for_RH850/xmodem-device.html) |
<!-- ISP_MODE_NAV_END -->

## Shared functions

| Topic | Direct entry |
| --- | --- |
| BIN / live fields, completion and error interpretation | [Fields and reports](status-and-reports.html) |
| I2C / UART / Xmodem wiring and shared update flow | [Shared serial operations](serial-isp.html) |
| CAN communication tests | [Custom Transfer](custom-transfer.html) |
| Tool, Host and Device data flow | [Layer-by-layer CAN protocol walkthrough](can-protocol.html) |
| Update the bridge Host App itself | [Misc / Host self-update](host-firmware.html) |
| Bootloader architecture, Metadata, IRQ and porting | [RL78](../slide_boot_loader_for_RL78/)／[RH850](../slide_boot_loader_for_RH850/) |

- Project availability, supported update interfaces and board validation scope are interpreted separately.
- MCU guides maintain model configuration and records centrally.


<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## Other MCU guides

[Other MCU guides](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
