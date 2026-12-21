[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# MCU 範例與接線索引

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/examples.html) · [RH850](../slide_boot_loader_for_RH850/examples.html) · [RA6](../slide_boot_loader_for_RA6/examples.html) · [U5L](../slide_boot_loader_for_U5L/examples.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [依 EVM 與介面選擇](#device-upgrade-paths)
- [Transfer、Boot 與 App](#example-roles)
- [獨立工程名稱](#project-catalog)

<a id="device-upgrade-paths"></a>

## 依 EVM 與介面選擇

使用的 EVM 為 **EK-RA6M3 v1／R7FA6M3AH3CFC**。

| 介面 | 配置與機制 | 接線 | 實板紀錄 |
| --- | --- | --- | --- |
| I2C | [IIC2](i2c-device.html#upgrade-ra6m3-i2c) | [接點表](serial-device.html#ra6m3-evm-wiring) | [I2C](experiments.html#ra6m3-i2c-update-measurements) |
| UART | [SCI8](uart-device.html#upgrade-ra6m3-uart) | [接點表](serial-device.html#ra6m3-evm-wiring) | [UART](experiments.html#ra6m3-uart-update-measurements) |
| Xmodem | [CRC128](xmodem-device.html#upgrade-ra6m3-xmodem) | [接點表](serial-device.html#ra6m3-evm-wiring) | [Xmodem](experiments.html#ra6m3-xmodem-update-measurements) |

工程名稱是角色與配對識別。

[GitHub 範例入口](../slide_simple_renesas_isp_tool/downloads.html#sample-repositories-ra6)集中列出已提供的 Transfer、Boot 與 App。

<a id="example-roles"></a>

## Transfer、Boot 與 App

| 角色 | 安裝／輸入 | 責任 |
| --- | --- | --- |
| Transfer | 自己的 ELF／HEX | PING／ECHO／counter<br>不需要 App BIN，不擦寫 Flash |
| Boot | 配對 Boot 的 ELF／HEX | 常駐更新、映像驗證、Flash backend |
| App | 配對 `_update.bin` | App 功能、INFO／readback、ENTER |

UART_printf 為 Log／timer／LED 起點。各 ISP 工程獨立擁有來源、FSP 設定與建置工具。

<a id="project-catalog"></a>

## 獨立工程名稱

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

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
