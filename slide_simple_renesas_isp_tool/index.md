<!-- GUIDE_OVERVIEW -->
[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](../slide_boot_loader_for_RL78/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/) · [RA6 Bootloader](../slide_boot_loader_for_RA6/) · [U5L Bootloader](../slide_boot_loader_for_U5L/)

<a id="article_top"></a>

# Simple Renesas ISP Tool 操作指南

透過 MCU bridge 使用 CAN、CAN FD、I2C、UART 或 Xmodem 更新 Device App，並執行各介面的通訊測試。

[第一次使用：下載](downloads.html) → [連接並識別 Host](operation.html#tool-operation) → 選擇下列介面。

**接線速查：** [RL78：F13／F24／G16／G22](serial-wiring.html#serial-rl78-wiring) · [RH850：UART／Xmodem、I2C 與 Log](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring) · [RA6：EK-RA6M3](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RL78/F13](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RL78/F13](../slide_boot_loader_for_RL78/flash-library-f13.html#flash-only-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-library-f24.html#flash-only-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-library-g16.html#flash-only-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-library-g22.html#flash-only-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-library-rh850.html#flash-only-rh850)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-library-ra6m3.html#flash-only-ra6m3)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-library-u5l4.html#flash-only-u5l4) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<a id="reader-tasks"></a>

## 依目的開始

| 閱讀目的 | 直接入口 |
| --- | --- |
| ISP 架構與更新流程 | [RL78](../slide_boot_loader_for_RL78/architecture.html)／[RH850](../slide_boot_loader_for_RH850/architecture.html)／[RA6](../slide_boot_loader_for_RA6/architecture.html)／[U5L](../slide_boot_loader_for_U5L/architecture.html) |
| App 返回 Boot 的機制 | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| App Metadata 與 IRQ | [RL78](../slide_boot_loader_for_RL78/app-development.html)／[RH850](../slide_boot_loader_for_RH850/app-development.html)／[RA6](../slide_boot_loader_for_RA6/app-development.html)／[U5L](../slide_boot_loader_for_U5L/app-development.html) |
| 各介面 ISP 封包格式 | [RL78](../slide_boot_loader_for_RL78/protocols.html)／[RH850](../slide_boot_loader_for_RH850/protocols.html)／[RA6](../slide_boot_loader_for_RA6/protocols.html)／[U5L](../slide_boot_loader_for_U5L/protocols.html) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [RL78](../slide_boot_loader_for_RL78/porting.html#porting-start)／[RH850](../slide_boot_loader_for_RH850/porting.html#porting-start)／[RA6](../slide_boot_loader_for_RA6/porting.html#porting-start)／[U5L](../slide_boot_loader_for_U5L/porting.html#porting-start) |
| MCU、介面與角色範例 | [RL78](../slide_boot_loader_for_RL78/examples.html#device-upgrade-paths)／[RH850](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths)／[RA6](../slide_boot_loader_for_RA6/examples.html#device-upgrade-paths)／[U5L](../slide_boot_loader_for_U5L/examples.html#device-upgrade-paths) |
| MCU／EVM 配置與接線 | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)／[U5L](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| 更新耗時、量測與來源報告 | [RL78](../slide_boot_loader_for_RL78/experiments.html#experiment-scope)／[RH850](../slide_boot_loader_for_RH850/experiments.html#experiment-scope)／[RA6](../slide_boot_loader_for_RA6/experiments.html#experiment-scope)／[U5L](../slide_boot_loader_for_U5L/experiments.html#experiment-scope) |

<a id="tool-interfaces"></a>

## 依介面選擇操作

<!-- ISP_MODE_NAV_BEGIN -->
| 介面 | Tool 操作 | MCU 工程與實驗資料 |
| --- | --- | --- |
| CAN | [設定、更新與通訊測試](can-update.html) | [RL78](../slide_boot_loader_for_RL78/can-device.html)／[RH850](../slide_boot_loader_for_RH850/can-device.html)／[RA6](../slide_boot_loader_for_RA6/can-device.html)／[U5L](../slide_boot_loader_for_U5L/can-device.html) |
| CAN FD | [設定、更新與通訊測試](can-fd.html) | [RL78](../slide_boot_loader_for_RL78/can-fd-device.html)／[RH850](../slide_boot_loader_for_RH850/can-fd-device.html)／[RA6](../slide_boot_loader_for_RA6/can-fd-device.html)／[U5L](../slide_boot_loader_for_U5L/can-fd-device.html) |
| I2C | [設定、更新與通訊測試](i2c.html) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850](../slide_boot_loader_for_RH850/i2c-device.html)／[RA6](../slide_boot_loader_for_RA6/i2c-device.html)／[U5L](../slide_boot_loader_for_U5L/i2c-device.html) |
| UART | [設定、更新與通訊測試](uart.html) | [RL78](../slide_boot_loader_for_RL78/uart-device.html)／[RH850](../slide_boot_loader_for_RH850/uart-device.html)／[RA6](../slide_boot_loader_for_RA6/uart-device.html)／[U5L](../slide_boot_loader_for_U5L/uart-device.html) |
| Xmodem | [設定、更新與通訊測試](xmodem.html) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](../slide_boot_loader_for_RH850/xmodem-device.html)／[RA6](../slide_boot_loader_for_RA6/xmodem-device.html)／[U5L](../slide_boot_loader_for_U5L/xmodem-device.html) |
<!-- ISP_MODE_NAV_END -->

## 共用功能

| 主題 | 直接入口 |
| --- | --- |
| BIN／live 欄位、完成與錯誤判讀 | [欄位參考](field-reference.html)<br>[更新結果](update-results.html)<br>[報告與復原](reports-and-recovery.html) |
| I2C／UART／Xmodem 接線與共用更新流程 | [串列共用操作](serial-isp.html) |
| CAN 通訊測試 | [Custom Transfer](custom-transfer.html) |
| Tool、Host、Device 的資料流 | [CAN 協定逐層導讀](can-protocol.html) |
| 更新 bridge 自己的 Host App | [Misc／Host 自身更新](host-firmware.html) |
| Bootloader 架構、Metadata、IRQ 與移植 | [RL78](../slide_boot_loader_for_RL78/)／[RH850](../slide_boot_loader_for_RH850/)／[RA6](../slide_boot_loader_for_RA6/)／[U5L](../slide_boot_loader_for_U5L/) |

- 工程存在、支援的更新介面與實板驗證範圍分開判讀。
- 各型號的配置與紀錄由 MCU 指南集中說明。


<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## 其他 MCU 指南

[其他 MCU 指南](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
