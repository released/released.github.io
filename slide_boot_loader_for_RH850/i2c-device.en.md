[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# I2C Bootloader and protocol format

I2C Slave, STOP mailbox, the 111-byte reply window, and update completion conditions.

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

**Wiring quick reference:** [I2C data pins](serial-device.html#rh850-i2c-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring)

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and wiring | [Read](#guide-i2c-device-1) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-1) |
| Communication settings | [Read](#guide-i2c-device-2) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-2) |
| Boot execution workflow | [Read](#guide-i2c-device-3) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-3) |
| Protocol Format | [Read](#guide-i2c-device-4) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-4) |
| Faults and completion conditions | [Read](#guide-i2c-device-5) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-5) |
| Code references and diagnostics | [Read](#guide-i2c-device-6) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| RH850／R7F701684 | [Matching projects and configuration](#upgrade-rh850-i2c) | [Board records and limits](experiments.html#rh850-i2c-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- I2C_DEVICE_BEGIN -->
<a id="i2c-bootloader"></a>
<a id="guide-serial-device-7"></a>

- [Shared I2C mechanisms and packet examples](../slide_boot_loader_for_RL78/i2c-device.html) are maintained in the RL78 interface chapter.
- This page provides the RH850 project and experiment index.


<a id="guide-i2c-device-1"></a>

### Projects and wiring

- [RH850 I2C wiring](serial-device.html#rh850-i2c-wiring).
- [UART0 Log wiring](serial-device.html#rh850-uart0-wiring).


<a id="guide-i2c-device-2"></a>

### Communication settings

- [Shared explanation and flow](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-2).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-i2c-device-3"></a>
<a id="i2c-boot-flow"></a>

### Boot execution workflow

- [Shared explanation and flow](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-3).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-i2c-device-4"></a>
<a id="i2c-protocol"></a>

### Protocol Format

- [Shared explanation and flow](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-4).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-i2c-device-5"></a>

### Faults and completion conditions

- [Shared explanation and flow](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-5).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).


<a id="guide-i2c-device-6"></a>

### Code references and diagnostics

- [Shared explanation and flow](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-6).
- [RH850 peripheral configuration](serial-device.html#guide-serial-device-1).

<!-- I2C_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-i2c"></a>

### RH850 × I2C: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot project | [`Sample_Project_RH850_S1_ISP_Boot_loader_I2C`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C) |
| Boot Flash usage | Allocated sections: `33,670` bytes<br>Address span: `35,220` / `65,536` bytes<br>Contiguous tail: `30,316` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | [`Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app) |
| Transfer project | [`Sample_Project_RH850_S1_I2C_Slave_Transfer`](https://github.com/released/Sample_Project_RH850_S1_I2C_Slave_Transfer) uses its own HEX for PING / ECHO / counter tests |
| Initial installation | The Boot project's `DefaultBuild/boot0000_FFFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | 64 KiB Boot occupies `0x00000–0x0FFFF`. App BIN spans `0x10000–0xFFFFF`, up to 960 KiB including Metadata, vectors, padding and CRC. |
| Data interface | [RIIC1 wiring and EVM breakout points](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-i2c-wiring). The example uses 7-bit `0x20` / 100 kHz; Boot / App / BIN / Tool settings must agree. |
| UART0 Log | [RLIN30 and J14 wiring](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart0-wiring), 115200 8-N-1. |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`<br>Return-to-Boot request: `signature／request／反碼／owner` |

- Connectors, common ground, compatible pull-ups and CN9 RIIC0 / RIIC1 differences are maintained in [RH850 I2C wiring](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-i2c-wiring).
- [Tool I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html#i2c-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Board measurements and confirmation scope](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-i2c-update-measurements) records Transfer and five App BIN validation results.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RH850/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-rh850-i2c) · [App return to Boot implementation](architecture.html#enter-profile-rh850-i2c)
<!-- MODEL_DETAILS_END -->

---

[Previous: CAN FD Bootloader and engineering](can-fd-device.html) · [Guide home](index.html) · [Next: UART Bootloader and protocol format](uart-device.html)
