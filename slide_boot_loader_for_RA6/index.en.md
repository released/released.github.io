[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# RA6 Bootloader

- [EVM and scope](#ra6-evm)
- [Choose a reading task](#reader-tasks)
- [Choose an interface](#boot-interfaces)

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

<a id="ra6-evm"></a>

## EVM and scope

EVM: **Renesas EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**.

- RA6M3 Device examples use e² studio and FSP 6.7.0.
- UART, I2C and Xmodem each have independent Transfer, Boot and App projects.
- [EVM wiring, voltage and jumpers](serial-device.html?lang=en#ra6m3-evm-wiring).
- [Project, board-evidence and measurement scope](experiments.html?lang=en#experiment-scope).

<a id="reader-tasks"></a>

## Choose a reading task

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](architecture.html?lang=en) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](app-development.html?lang=en#app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](app-development.html?lang=en) |
| ISP packet formats by interface | [Communication layers and packet formats](protocols.html?lang=en) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html?lang=en#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](porting.html?lang=en#porting-start) |
| MCU, interface and role examples | [Project and example index](examples.html?lang=en#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](serial-device.html?lang=en#ra6m3-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](experiments.html?lang=en#experiment-scope) |

<a id="boot-interfaces"></a>

## Choose an interface

| Interface | Example scope | Direct entry |
| --- | --- | --- |
| CAN | Not provided by this RA6M3 project set | [Scope and shared protocol](can-device.html?lang=en) |
| CAN FD | Not provided by this RA6M3 project set | [Scope and shared protocol](can-fd-device.html?lang=en) |
| I2C | Transfer / Boot / App | [Projects, flow and format](i2c-device.html?lang=en) |
| UART | Transfer / Boot / App | [Projects, flow and format](uart-device.html?lang=en) |
| Xmodem | Transfer / Boot / App | [Projects, flow and format](xmodem-device.html?lang=en) |

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
