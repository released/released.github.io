[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# RA6 Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RA6M3](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RA6M3](flash-library-ra6m3.html#flash-only-ra6m3) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

- [使用的 EVM 與範圍](#ra6-evm)
- [依閱讀目的進入](#reader-tasks)
- [依介面選擇](#boot-interfaces)

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

<a id="ra6-evm"></a>

## 使用的 EVM 與範圍

使用的 EVM：**Renesas EK-RA6M3 v1**。MCU：**R7FA6M3AH3CFC，LQFP176**。

- RA6M3 Device 範例使用 e² studio 與 FSP 6.7.0。
- UART、I2C、Xmodem 各有獨立 Transfer／Boot／App 工程。
- [EVM 接線、電壓與短路帽](serial-device.html#ra6m3-evm-wiring)。
- [工程、實板驗證與量測範圍](experiments.html#experiment-scope)。

<a id="reader-tasks"></a>

## 依閱讀目的進入

| 閱讀目的 | 直接入口 |
| --- | --- |
| ISP 架構與更新流程 | [Boot／App 生命週期](architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](app-development.html#app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](app-development.html) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](protocols.html) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](porting.html#porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](examples.html#device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](serial-device.html#ra6m3-evm-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](experiments.html#experiment-scope) |

<a id="boot-interfaces"></a>

## 依介面選擇

| 介面 | 範例範圍 | 直接入口 |
| --- | --- | --- |
| CAN | 此套 RA6M3 工程未提供 | [範圍與共用協定](can-device.html) |
| CAN FD | 此套 RA6M3 工程未提供 | [範圍與共用協定](can-fd-device.html) |
| I2C | Transfer／Boot／App | [工程、流程與格式](i2c-device.html) |
| UART | Transfer／Boot／App | [工程、流程與格式](uart-device.html) |
| Xmodem | Transfer／Boot／App | [工程、流程與格式](xmodem-device.html) |

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
