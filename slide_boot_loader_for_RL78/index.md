<!-- GUIDE_OVERVIEW -->
[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](../slide_boot_loader_for_RH850/) · [RA6 Bootloader](../slide_boot_loader_for_RA6/) · [U5L Bootloader](../slide_boot_loader_for_U5L/)

<a id="article_top"></a>

# RL78 Bootloader 實作指南

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

使用 Tool 更新 App 見 [ISP Tool 操作](../slide_simple_renesas_isp_tool/)。

**接線速查：** [RL78：F13／F24／G16／G22](/slide_simple_renesas_isp_tool/serial-wiring.html#serial-rl78-wiring) · [RH850](../slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring)

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](architecture.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RL78/F13](flash-partition.html#boot-partition-f13)<br>[RL78/F24](flash-partition.html#boot-partition-f24)<br>[RL78/G16](flash-partition.html#boot-partition-g16)<br>[RL78/G22](flash-partition.html#boot-partition-g22) |
| 自訂協定的 Flash／IDE | [RL78/F13](flash-library-f13.html#flash-only-f13)<br>[RL78/F24](flash-library-f24.html#flash-only-f24)<br>[RL78/G16](flash-library-g16.html#flash-only-g16)<br>[RL78/G22](flash-library-g22.html#flash-only-g22) |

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
| ISP 架構與更新流程 | [Boot／App 生命週期](architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](architecture.html#app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](app-development.html) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](protocols.html) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](porting.html#porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](examples.html#device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](examples.html#example-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](experiments.html#experiment-scope) |

<a id="boot-interfaces"></a>

## 依介面進入主題

- 各介面頁頂端提供 MCU 工程與實驗索引。
- 可直接前往指定 MCU 的配置及對應紀錄。


<!-- DEVICE_MODE_NAV_BEGIN -->
| 介面 | Bootloader、MCU 與實驗入口 | Tool 操作 |
| --- | --- | --- |
| CAN | [機制與 MCU 索引](can-device.html)／[流程](can-device.html#f13-boot-decision)／[格式](reference.html#guide-reference-10) | [操作步驟](../slide_simple_renesas_isp_tool/can-update.html) |
| CAN FD | [機制與 MCU 索引](can-fd-device.html)／[流程](can-fd-device.html#guide-can-device-8)／[格式](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | [操作步驟](../slide_simple_renesas_isp_tool/can-fd.html) |
| I2C | [機制與 MCU 索引](i2c-device.html)／[流程](i2c-device.html#i2c-boot-flow)／[格式](i2c-device.html#i2c-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/i2c.html) |
| UART | [機制與 MCU 索引](uart-device.html)／[流程](uart-device.html#uart-boot-flow)／[格式](uart-device.html#uart-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/uart.html) |
| Xmodem | [機制與 MCU 索引](xmodem-device.html)／[流程](xmodem-device.html#xmodem-boot-flow)／[格式](xmodem-device.html#xmodem-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/xmodem.html) |
<!-- DEVICE_MODE_NAV_END -->

## 延伸主題

| 目的 | 直接入口 |
| --- | --- |
| 編輯映像資訊或增加 IRQ | [Metadata 與 IRQ](app-development.html) |
| 查看實驗條件、耗時與報告 | [各介面實驗資料](experiments.html) |
| 使用 Tool、安裝映像或確認結果 | [Tool 操作入口](tool-guides.html) |

[Basic UART／I2C 獨立參考工程](basic_uart_i2c/)。

<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## 其他 MCU 指南

[其他 MCU 指南](https://released.github.io/slide_boot_loader_for_RH850/index.html#boot-interfaces)
<!-- RH850_DEVICE_END -->
