[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# RA6 Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RA6M3](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RA6M3](flash-library-ra6m3.html#flash-only-ra6m3) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

- [EVM and scope](#ra6-evm)
- [Choose a reading task](#reader-tasks)
- [Choose an interface](#boot-interfaces)

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

<a id="ra6-evm"></a>

## EVM and scope

EVM: **Renesas EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**.

- RA6M3 Device examples use e² studio and FSP 6.7.0.
- UART, I2C and Xmodem each have independent Transfer, Boot and App projects.
- [EVM wiring, voltage and jumpers](serial-device.html#ra6m3-evm-wiring).
- [Project, board-evidence and measurement scope](experiments.html#experiment-scope).

<a id="reader-tasks"></a>

## Choose a reading task

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](architecture.html) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](app-development.html#app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](app-development.html) |
| ISP packet formats by interface | [Communication layers and packet formats](protocols.html) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](porting.html#porting-start) |
| MCU, interface and role examples | [Project and example index](examples.html#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](serial-device.html#ra6m3-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](experiments.html#experiment-scope) |

<a id="boot-interfaces"></a>

## Choose an interface

| Interface | Example scope | Direct entry |
| --- | --- | --- |
| CAN | Not provided by this RA6M3 project set | [Scope and shared protocol](can-device.html) |
| CAN FD | Not provided by this RA6M3 project set | [Scope and shared protocol](can-fd-device.html) |
| I2C | Transfer／Boot／App | [Projects, flow and format](i2c-device.html) |
| UART | Transfer／Boot／App | [Projects, flow and format](uart-device.html) |
| Xmodem | Transfer／Boot／App | [Projects, flow and format](xmodem-device.html) |

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
