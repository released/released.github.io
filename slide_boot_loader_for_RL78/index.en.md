<!-- GUIDE_OVERVIEW -->
[Knowledge base home](https://released.github.io/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/) · [RA6 Bootloader](../slide_boot_loader_for_RA6/) · [U5L Bootloader](../slide_boot_loader_for_U5L/)

<a id="article_top"></a>

# RL78 Bootloader implementation guide

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

Use Tool to update App. See [ISP Tool operation](../slide_simple_renesas_isp_tool/).

**Wiring quick reference:** [RL78: F13/F24/G16/G22](/slide_simple_renesas_isp_tool/serial-wiring.html#serial-rl78-wiring) · [RH850](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring)

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](flash-partition.html#boot-partition-f13)<br>[RL78/F24](flash-partition.html#boot-partition-f24)<br>[RL78/G16](flash-partition.html#boot-partition-g16)<br>[RL78/G22](flash-partition.html#boot-partition-g22) |
| Flash / IDE with a custom protocol | [RL78/F13](flash-library-f13.html#flash-only-f13)<br>[RL78/F24](flash-library-f24.html#flash-only-f24)<br>[RL78/G16](flash-library-g16.html#flash-only-g16)<br>[RL78/G22](flash-library-g22.html#flash-only-g22) |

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


<!-- DEVICE_MODE_NAV_BEGIN -->
| Interface | Bootloader, MCU, and experiment entries | Tool operation |
| --- | --- | --- |
| CAN | [Mechanism and MCU index](can-device.html)/[workflow](can-device.html#f13-boot-decision)/[format](reference.html#guide-reference-10) | [Operation steps](../slide_simple_renesas_isp_tool/can-update.html) |
| CAN FD | [Mechanism and MCU index](can-fd-device.html)/[workflow](can-fd-device.html#guide-can-device-8)/[format](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | [Operation steps](../slide_simple_renesas_isp_tool/can-fd.html) |
| I2C | [Mechanism and MCU index](i2c-device.html)/[workflow](i2c-device.html#i2c-boot-flow)/[format](i2c-device.html#i2c-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/i2c.html) |
| UART | [Mechanism and MCU index](uart-device.html)/[workflow](uart-device.html#uart-boot-flow)/[format](uart-device.html#uart-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/uart.html) |
| Xmodem | [Mechanism and MCU index](xmodem-device.html)/[workflow](xmodem-device.html#xmodem-boot-flow)/[format](xmodem-device.html#xmodem-protocol) | [Operation steps](../slide_simple_renesas_isp_tool/xmodem.html) |
<!-- DEVICE_MODE_NAV_END -->

## Further topics

| Purpose | Direct entry |
| --- | --- |
| Edit image information or add an IRQ | [Metadata and IRQ](app-development.html) |
| Inspect experiment conditions, durations, and reports | [Experiments by interface](experiments.html) |
| Use the Tool, install images, or confirm outcomes | [Tool operation entry](tool-guides.html) |

[Independent Basic UART/I2C reference projects](basic_uart_i2c/).

<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## Other MCU guides

[Other MCU guides](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
