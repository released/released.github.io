<!-- GUIDE_OVERVIEW -->
[Knowledge base](https://released.github.io/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# RL78 Bootloader implementation guide

This guide explains Device Boot/App architecture, communication mechanisms, images, and porting. Updating the App with the Tool is described in [ISP Tool operation](../slide_simple_renesas_isp_tool/).

**Wiring quick reference:** [RL78: F13/F24/G16/G22](../slide_simple_renesas_isp_tool/serial-isp.html#serial-rl78-wiring) · [RH850](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring)

<a id="reader-tasks"></a>

## Start by goal

| Subject of interest | Direct entry |
| --- | --- |
| ISP workflow and platform differences | [Boot/App lifecycle](architecture.html) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](architecture.html#app-enter-boot) |
| ISP packet formats | [Host Link/Device protocols/image formats](protocols.html) |
| ISP Tool operation | [Select an operation interface](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Implement in an existing project | [Porting starting path](porting.html#porting-start) |
| MCU and peripheral examples | [Select an interface by model](examples.html#device-upgrade-paths) |
| MCU/board wiring | [Data, Log, and board settings](examples.html#example-wiring) |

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

| Goal | Direct entry |
| --- | --- |
| Edit image information or add an IRQ | [Metadata and IRQ](app-development.html) |
| Inspect experiment conditions, durations, and reports | [Experiment data by interface](experiments.html) |
| Use the Tool, install images, or confirm outcomes | [Tool operation entry](tool-guides.html) |

[Independent Basic UART/I2C reference projects](basic_uart_i2c/).

<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## Other MCU guides

[Other MCU guides](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
