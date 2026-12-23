<a id="article_top"></a>

# U5L Bootloader

<a id="u5l-update-paths"></a>

## 選擇 U5L Bootloader 架構

兩套工程皆以 `R7F711002AEBFP` 與 `Y-RCAR-U5L-176PIN-PB-T1-V1` 為範例板卡，主振盪器為 `20 MHz`。依手上的 Boot／App 配對選擇工具、資料路徑及移植教學。

| 更新架構 | 資料路徑 | PC 工具 |
| --- | --- | --- |
| [Direct UART Basic Boot Loader](#u5l-direct-uart-basic) | USB-UART adapter 直接連至 U5L4 RLIN30 | `FirmwareUpgradeUartTool.exe` |
| [F24 Bridge 多介面 ISP Bootloader](#u5l-f24-bridge) | PC 經 Host Link 到 F24 Bridge，再以 CAN、CAN FD、I2C、UART 或 Xmodem 連到 U5L4 | `FirmwareUpgradeTool.exe` |

<a id="u5l-direct-uart-basic"></a>

## Direct UART Basic Boot Loader

- 配對的 e² studio 工程為 `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART` 和 `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app`。Boot 保留前 32 KiB，App 從 `0x00008000` 開始。
- RLIN30 使用 framed UART ISP，設定為 115200 8N1。RLIN31 板載 VCOM 提供獨立診斷 Log。更新前依 [EVM 設定與接線](../simple_renesas_isp_uart_tool/#u5l4-evm-setup) 核對資料與診斷路徑。
- [Boot／App 流程](../simple_renesas_isp_uart_tool/#boot-app-flow) 說明空白 App、既有 App 返回 Boot，以及更新後 CRC 與已安裝身分確認。

### 將既有 App 接到 Basic Boot

以配對的 Basic App 建立新工程，將既有 App 的應用功能移入。沿用 Basic App 的分區、映像封裝、ISP 前景服務和 Enter Boot 交接。

| 教學 | 操作重點 |
| --- | --- |
| [App 共用設定](../simple_renesas_isp_uart_tool/#direct-u5l4-app-settings) | 核對 e² studio Build、linker、startup、Metadata、IRQ 與 ISP。 |
| [UART_printf 範例](../simple_renesas_isp_uart_tool/#direct-u5l4-printf) | 將輸出、LED 和按鍵放入 Basic App 初始化及前景流程，維持診斷 UART 與 ISP UART 的分工。 |
| [ADC／PWM／Input Capture 範例](../simple_renesas_isp_uart_tool/#direct-u5l4-adc-pwm-capture) | 搬入周邊 Driver、專案設定與 SDK 連結來源，接上 TAUJ1 capture IRQ 並核對共用向量。 |
| [首次更新與驗收](../simple_renesas_isp_uart_tool/#direct-u5l4-first-update) | 使用新 App 的 update BIN。依目標是否已有有效 App 選擇同步及 Enter Boot 的步驟。 |

<a id="u5l-f24-bridge"></a>

## F24 Bridge 多介面 ISP Bootloader

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

PC 的 ISP Tool 透過 Host Link 連至 F24 Bridge。F24 依選定介面與 U5L4 通訊。即使選擇 UART，也使用 F24 Bridge 與該介面配對的 Boot／App。下方是這套架構的流程、映像、移植及各介面入口。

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

### F24 Bridge 介面與配對工程

| 介面 | 直接入口 |
| --- | --- |
| CAN | [Boot／App](can-device.html) |
| CAN FD | [Boot／App](can-fd-device.html) |
| I2C | [Boot／App](i2c-device.html) |
| UART | [Boot／App](uart-device.html) |
| Xmodem | [Boot／App](xmodem-device.html) |

---

[U5L Bootloader](index.html)
