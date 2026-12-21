[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# MCU examples and wiring index

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/examples.html) · [RH850](../slide_boot_loader_for_RH850/examples.html) · [RA6](../slide_boot_loader_for_RA6/examples.html) · [U5L](../slide_boot_loader_for_U5L/examples.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Select EVM and interface](#device-upgrade-paths)
- [Transfer, Boot and App](#example-roles)
- [Independent project names](#project-catalog)

<a id="device-upgrade-paths"></a>

## Select EVM and interface

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

| Interface | Configuration and mechanism | Wiring | Board evidence |
| --- | --- | --- | --- |
| I2C | [IIC2](i2c-device.html#upgrade-ra6m3-i2c) | [Connectors](serial-device.html#ra6m3-evm-wiring) | [I2C](experiments.html#ra6m3-i2c-update-measurements) |
| UART | [SCI8](uart-device.html#upgrade-ra6m3-uart) | [Connectors](serial-device.html#ra6m3-evm-wiring) | [UART](experiments.html#ra6m3-uart-update-measurements) |
| Xmodem | [CRC128](xmodem-device.html#upgrade-ra6m3-xmodem) | [Connectors](serial-device.html#ra6m3-evm-wiring) | [Xmodem](experiments.html#ra6m3-xmodem-update-measurements) |

Project names identify roles and pairs.

The [GitHub sample catalog](../slide_simple_renesas_isp_tool/downloads.html#sample-repositories-ra6) lists the available Transfer, Boot and App projects.

<a id="example-roles"></a>

## Transfer, Boot, and App

| Role | Installation / input | Responsibility |
| --- | --- | --- |
| Transfer | Its own ELF / HEX | PING / ECHO / counters<br>No App BIN or Flash erase/program |
| Boot | Paired Boot ELF / HEX | Resident update, image validation and Flash backend |
| App | Paired `_update.bin` | App behavior, INFO / readback and ENTER |

UART_printf is the Log/timer/LED starting point. Each ISP project owns its sources, FSP configuration and build tools independently.

<a id="project-catalog"></a>

## Independent project names

### I2C

- Transfer：`Sample_Project_RA6M3_I2C_Slave_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_I2C`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app`

### UART

- Transfer：`Sample_Project_RA6M3_UART_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_UART`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_UART_app`

### Xmodem

- Transfer：`Sample_Project_RA6M3_Xmodem_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app`

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
