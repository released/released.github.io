[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# UART Bootloader and protocol format

Data UART, receive interrupts, framed ISP updates, packet examples and diagnostics.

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

**Wiring quick reference:** [UART / Xmodem data pins](serial-device.html#rh850-uart-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring)

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/uart-device.html) · [RH850](../slide_boot_loader_for_RH850/uart-device.html) · [RA6](../slide_boot_loader_for_RA6/uart-device.html) · [U5L](../slide_boot_loader_for_U5L/uart-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and wiring | [Read](#guide-uart-device-1) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-1) |
| Communication settings | [Read](#guide-uart-device-2) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-2) |
| Boot execution workflow | [Read](#guide-uart-device-3) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-3) |
| Protocol Format | [Read](#guide-uart-device-4) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-4) |
| Faults and completion conditions | [Read](#guide-uart-device-5) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-5) |
| Code references and diagnostics | [Read](#guide-uart-device-6) | [RL78](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| RH850／R7F701684 | [Matching projects and configuration](#upgrade-rh850-uart) | [Board records and limits](experiments.html#rh850-uart-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- UART_DEVICE_BEGIN -->
<a id="uart-bootloader"></a>
<a id="guide-serial-device-6"></a>

- [Shared UART mechanisms and packet examples](../slide_boot_loader_for_RL78/uart-device.html) are maintained in the RL78 interface chapter.
- This page provides the RH850 project and experiment index.


<a id="guide-uart-device-1"></a>

### Projects and wiring

- [RH850 UART / Xmodem wiring](serial-device.html#rh850-uart-wiring).
- [UART0 Log wiring](serial-device.html#rh850-uart0-wiring).


<a id="guide-uart-device-2"></a>

### Communication settings

- [Shared explanation and flow](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-2).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-uart-device-3"></a>
<a id="uart-boot-flow"></a>

### Boot execution workflow

- [Shared explanation and flow](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-3).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-uart-device-4"></a>
<a id="uart-protocol"></a>

### Protocol Format

- [Shared explanation and flow](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-4).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-uart-device-5"></a>

### Faults and completion conditions

- [Shared explanation and flow](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-5).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-uart-device-6"></a>
<a id="serial-uart-diagnostics"></a>

### Code references and diagnostics

- [Shared explanation and flow](../slide_boot_loader_for_RL78/uart-device.html#guide-uart-device-6).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


#### UART diagnostic format

- RH850 local hardware error / drop / TX counters saturate at 0xFFFFFFFF.
- This value is not Bridge deltas.

<!-- UART_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-uart"></a>

### RH850 × UART: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot project | [`Sample_Project_RH850_S1_ISP_Boot_loader_UART`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART) |
| Boot Flash usage | Allocated sections: `32,042` bytes<br>Address span: `33,592` / `65,536` bytes<br>Contiguous tail: `31,944` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | [`Sample_Project_RH850_S1_ISP_Boot_loader_UART_app`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app) |
| Standalone Transfer | [`Sample_Project_RH850_S1_UART_Transfer`](https://github.com/released/Sample_Project_RH850_S1_UART_Transfer)<br>Uses its own HEX; PING / ECHO / counter tests neither load an App BIN nor erase / write Flash |
| Initial installation | `DefaultBuild/boot0000_FFFF.hex` from the Boot project, installed with a programmer<br>MCU and image role must match |
| Tool update file | `DefaultBuild/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app_update.bin` from the App project<br>Do not load HEX, combined Boot/App files or Transfer HEX into the App update workflow |
| Flash layout | 64 KiB Boot: `0x00000–0x0FFFF`<br>App starts at `0x10000`, up to 960 KiB including Metadata, vectors, padding and CRC |
| Data interface | RLIN31 TX `P0_5` / RX `P0_4`, 115200 / 8-N-1<br>framed UART ISP; frame and BIN CRC32 are validated separately |
| Wiring conditions | [RH850 UART wiring](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart-wiring)<br>Disconnect shared CAN / LPS branches, including J21 3–4 and 5–6 |
| UART0 Log | [RLIN30 / J14 wiring](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart0-wiring), 115200 / 8-N-1, independent of update data |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`<br>Return-to-Boot request uses signature, request, complement and owner |

- [Tool UART operations](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) covers connection, Discover, Enter Boot, update and result confirmation.
- [Boot reception and validation](https://released.github.io/slide_boot_loader_for_RH850/uart-device.html#uart-boot-flow) links the shared frame CRC32, Metadata staging, START, DATA offset and END full image validation flow.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) explains the different purposes of ENTER and UART0 z/Z. A protocol reset occurs only after successful complete reply transmission.
- [Board measurements and confirmation scope](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-uart-update-measurements) lists formal App and test BIN results<br>standalone Transfer communication records are presented separately from App updates.
- Each project's program entry points are `hardware_init()` and `loop()` in `custom_func.c`<br>For porting locations, see [Boot / App porting](https://released.github.io/slide_boot_loader_for_RH850/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-rh850-uart) · [App return to Boot implementation](architecture.html#enter-profile-rh850-uart)
<!-- MODEL_DETAILS_END -->

---

[Previous: I2C Bootloader and protocol format](i2c-device.html) · [Guide home](index.html) · [Next: Xmodem Bootloader and protocol format](xmodem-device.html)
