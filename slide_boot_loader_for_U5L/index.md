<a id="article_top"></a>

# U5L Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

| 閱讀目的 | 直接入口 |
| --- | --- |
| ISP 架構與更新流程 | [Boot／App 生命週期](architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](app-development.html#app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](app-development.html) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](protocols.html) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](porting.html#porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](examples.html#device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](serial-device.html#u5l4-evm-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](experiments.html#experiment-scope) |

## 依介面開始

| 介面 | 直接入口 |
| --- | --- |
| CAN | [Boot／App](can-device.html) |
| CAN FD | [Boot／App](can-fd-device.html) |
| I2C | [Boot／App](i2c-device.html) |
| UART | [Boot／App](uart-device.html) |
| Xmodem | [Boot／App](xmodem-device.html) |

---

[U5L Bootloader](index.html)
