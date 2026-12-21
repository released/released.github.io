<a id="article_top"></a>

# U5L Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](architecture.html) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](app-development.html#app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](app-development.html) |
| ISP packet formats by interface | [Communication layers and packet formats](protocols.html) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](porting.html#porting-start) |
| MCU, interface and role examples | [Project and example index](examples.html#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](serial-device.html#u5l4-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](experiments.html#experiment-scope) |

## Start with an interface

| Interface | Direct entry |
| --- | --- |
| CAN | [Boot／App](can-device.html) |
| CAN FD | [Boot／App](can-fd-device.html) |
| I2C | [Boot／App](i2c-device.html) |
| UART | [Boot／App](uart-device.html) |
| Xmodem | [Boot／App](xmodem-device.html) |

---

[U5L Bootloader](index.html)
