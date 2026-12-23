<a id="article_top"></a>

# U5L Bootloader

<a id="u5l-update-paths"></a>

## Choose a U5L Bootloader architecture

Both project sets use `R7F711002AEBFP` on the `Y-RCAR-U5L-176PIN-PB-T1-V1` evaluation board with a `20 MHz` main oscillator. Use the Boot/App pair to select the tool, data path and integration guide.

| Update architecture | Data path | PC tool |
| --- | --- | --- |
| [Direct UART Basic Boot Loader](#u5l-direct-uart-basic) | USB-UART adapter directly to U5L4 RLIN30 | `FirmwareUpgradeUartTool.exe` |
| [F24 Bridge multi-interface ISP Bootloader](#u5l-f24-bridge) | PC via Host Link to the F24 Bridge, then CAN, CAN FD, I2C, UART or Xmodem to U5L4 | `FirmwareUpgradeTool.exe` |

<a id="u5l-direct-uart-basic"></a>

## Direct UART Basic Boot Loader

- The paired e² studio projects are `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART` and `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app`. Boot occupies the first 32 KiB. App starts at `0x00008000`.
- RLIN30 uses framed UART ISP at 115200 8N1. The onboard RLIN31 VCOM provides a separate diagnostic Log. Check the data and diagnostic paths in [EVM setup and wiring](../simple_renesas_isp_uart_tool/#u5l4-evm-setup) before updating.
- The [Boot/App flow](../simple_renesas_isp_uart_tool/#boot-app-flow) covers a blank App, re-entry to Boot from an installed App, and post-update CRC and installed-identity checks.

### Pair an existing App with Basic Boot

Create a new project from the paired Basic App and move the existing App functions into it. Keep the Basic App partition, image packaging, foreground ISP service and Enter Boot handoff.

| Tutorial | What to change or check |
| --- | --- |
| [Shared App settings](../simple_renesas_isp_uart_tool/#direct-u5l4-app-settings) | Check e² studio Build, linker, startup, Metadata, IRQ and ISP settings. |
| [UART_printf example](../simple_renesas_isp_uart_tool/#direct-u5l4-printf) | Move console output, LED and key handling into Basic App initialization and foreground work. Preserve the separate diagnostic UART and ISP UART roles. |
| [ADC / PWM / Input Capture example](../simple_renesas_isp_uart_tool/#direct-u5l4-adc-pwm-capture) | Bring over the peripheral Driver code, project settings and linked SDK sources. Hook up the TAUJ1 capture IRQ and verify shared vectors. |
| [First update and acceptance](../simple_renesas_isp_uart_tool/#direct-u5l4-first-update) | Use the new App update BIN. Follow the synchronization and Enter Boot steps for the target's current App state. |

<a id="u5l-f24-bridge"></a>

## F24 Bridge multi-interface ISP Bootloader

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

The PC ISP Tool reaches the F24 Bridge through Host Link. The F24 communicates with U5L4 over the selected interface. The UART workflow uses the F24 Bridge and the matching Boot/App projects. The links below cover this architecture, image settings, integration and interfaces.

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

### F24 Bridge interfaces and project pairs

| Interface | Direct entry |
| --- | --- |
| CAN | [Boot／App](can-device.html) |
| CAN FD | [Boot／App](can-fd-device.html) |
| I2C | [Boot／App](i2c-device.html) |
| UART | [Boot／App](uart-device.html) |
| Xmodem | [Boot／App](xmodem-device.html) |

---

[U5L Bootloader](index.html)
