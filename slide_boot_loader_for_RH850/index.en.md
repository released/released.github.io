<!-- GUIDE_OVERVIEW -->
[Knowledge base home](https://released.github.io/) · [RL78 Bootloader](../slide_boot_loader_for_RL78/) · [RA6 Bootloader](../slide_boot_loader_for_RA6/) · [U5L Bootloader](../slide_boot_loader_for_U5L/)

<a id="article_top"></a>

# RH850 Bootloader implementation guide

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

Use Tool to update App. See [ISP Tool operation](../slide_simple_renesas_isp_tool/).

**Wiring quick reference:** [UART / Xmodem](serial-device.html#rh850-uart-wiring) · [I2C](serial-device.html#rh850-i2c-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring) · [CAN / CAN FD](can-device.html#rh850-evm-can-ports)

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RH850/F1KM-S1](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RH850/F1KM-S1](flash-library-rh850.html#flash-only-rh850) |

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
| ISP architecture and update flow | [Boot/App lifecycle](architecture.html) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](architecture.html#app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](app-development.html) |
| ISP packet formats by interface | [Communication layers and packet formats](protocols.html) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](porting.html#porting-start) |
| MCU, interface and role examples | [Project and example index](examples.html#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](examples.html#example-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](experiments.html#experiment-scope) |

<a id="boot-interfaces"></a>

## Choose a topic by interface

- Each interface page starts with an MCU project and experiment index.
- Jump directly to a particular MCU's configuration and matching records.


<!-- RH850_MODE_NAV_BEGIN -->
| Interface | Bootloader, MCU, and experiment entries | Tool operation |
| --- | --- | --- |
| CAN | [Mechanism and MCU index](can-device.html)/[workflow](can-device.html#guide-can-device-4)/[format](reference.html#guide-reference-10) | [Operation steps](../slide_simple_renesas_isp_tool/can-update.html) |
| CAN FD | [Mechanism and MCU index](can-fd-device.html)/[workflow](can-device.html#guide-can-device-4)/[format](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | [Operation steps](../slide_simple_renesas_isp_tool/can-fd.html) |
| I2C | [Mechanism and MCU index](i2c-device.html)/[workflow](i2c-device.html#i2c-boot-flow)/[format](i2c-device.html#i2c-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/i2c.html) |
| UART | [Mechanism and MCU index](uart-device.html)/[workflow](uart-device.html#uart-boot-flow)/[format](uart-device.html#uart-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/uart.html) |
| Xmodem | [Mechanism and MCU index](xmodem-device.html)/[workflow](xmodem-device.html#xmodem-boot-flow)/[format](xmodem-device.html#xmodem-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/xmodem.html) |
<!-- RH850_MODE_NAV_END -->

## Further topics

| Purpose | Direct entry |
| --- | --- |
| Edit image information or add an IRQ | [Metadata and IRQ](app-development.html) |
| Inspect experiment conditions, durations, and reports | [Experiments by interface](experiments.html) |
| Use the Tool, install images, or confirm outcomes | [Tool operation entry](tool-guides.html) |
