<!-- GUIDE_OVERVIEW -->
[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](../slide_boot_loader_for_RL78/)

<a id="article_top"></a>

# RH850 Bootloader 實作指南

本指南說明 Device Boot／App 的架構、通訊機制、映像與移植。使用 Tool 更新 App 見 [ISP Tool 操作](../slide_simple_renesas_isp_tool/)。

**接線速查：** [UART／Xmodem](serial-device.html#rh850-uart-wiring) · [I2C](serial-device.html#rh850-i2c-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring) · [CAN／CAN FD](can-device.html#rh850-evm-can-ports)

<a id="reader-tasks"></a>

## 依目的開始

| 想了解的內容 | 直接入口 |
| --- | --- |
| ISP 流程與平台差異 | [Boot／App 生命週期](architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](architecture.html#app-enter-boot) |
| ISP 封包格式 | [Host Link／Device 協定／映像格式](protocols.html) |
| ISP Tool 操作 | [選擇操作介面](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案 | [移植起步路徑](porting.html#porting-start) |
| MCU 與周邊範例 | [依型號選擇介面](examples.html#device-upgrade-paths) |
| MCU／板卡接線 | [資料、Log 與板卡設定](examples.html#example-wiring) |

<a id="boot-interfaces"></a>

## 依介面進入主題

- 各介面頁頂端提供 MCU 工程與實驗索引。
- 可直接前往指定 MCU 的配置及對應紀錄。


<!-- RH850_MODE_NAV_BEGIN -->
| 介面 | Bootloader、MCU 與實驗入口 | Tool 操作 |
| --- | --- | --- |
| CAN | [機制與 MCU 索引](can-device.html)／[流程](can-device.html#guide-can-device-4)／[格式](reference.html#guide-reference-10) | [操作步驟](../slide_simple_renesas_isp_tool/can-update.html) |
| CAN FD | [機制與 MCU 索引](can-fd-device.html)／[流程](can-device.html#guide-can-device-4)／[格式](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | [操作步驟](../slide_simple_renesas_isp_tool/can-fd.html) |
| I2C | [機制與 MCU 索引](i2c-device.html)／[流程](i2c-device.html#i2c-boot-flow)／[格式](i2c-device.html#i2c-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/i2c.html) |
| UART | [機制與 MCU 索引](uart-device.html)／[流程](uart-device.html#uart-boot-flow)／[格式](uart-device.html#uart-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/uart.html) |
| Xmodem | [機制與 MCU 索引](xmodem-device.html)／[流程](xmodem-device.html#xmodem-boot-flow)／[格式](xmodem-device.html#xmodem-protocol) | [操作步驟](../slide_simple_renesas_isp_tool/xmodem.html) |
<!-- RH850_MODE_NAV_END -->

## 延伸主題

| 目的 | 直接入口 |
| --- | --- |
| 編輯映像資訊或增加 IRQ | [Metadata 與 IRQ](app-development.html) |
| 查看實驗條件、耗時與報告 | [各介面實驗資料](experiments.html) |
| 使用 Tool、安裝映像或確認結果 | [Tool 操作入口](tool-guides.html) |
