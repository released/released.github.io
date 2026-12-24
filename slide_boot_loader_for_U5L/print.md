<a id="article_top"></a>

<a id="index__article_top"></a>

# U5L Bootloader

<a id="index__u5l-update-paths"></a>

## 選擇 U5L Bootloader 架構

兩套工程皆以 `R7F711002AEBFP` 與 `Y-RCAR-U5L-176PIN-PB-T1-V1` 為範例板卡，主振盪器為 `20 MHz`。依手上的 Boot／App 配對選擇工具、資料路徑及移植教學。

| 更新架構 | 資料路徑 | PC 工具 |
| --- | --- | --- |
| [Direct UART Basic Boot Loader](#index__u5l-direct-uart-basic) | USB-UART adapter 直接連至 U5L4 RLIN30 | `FirmwareUpgradeUartTool.exe` |
| [F24 Bridge 多介面 ISP Bootloader](#index__u5l-f24-bridge) | PC 經 Host Link 到 F24 Bridge，再以 CAN、CAN FD、I2C、UART 或 Xmodem 連到 U5L4 | `FirmwareUpgradeTool.exe` |

<a id="index__u5l-direct-uart-basic"></a>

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

<a id="index__u5l-f24-bridge"></a>

## F24 Bridge 多介面 ISP Bootloader

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

PC 的 ISP Tool 透過 Host Link 連至 F24 Bridge。F24 依選定介面與 U5L4 通訊。即使選擇 UART，也使用 F24 Bridge 與該介面配對的 Boot／App。下方是這套架構的流程、映像、移植及各介面入口。

| 閱讀目的 | 直接入口 |
| --- | --- |
| ISP 架構與更新流程 | [Boot／App 生命週期](#architecture__article_top) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](#app-development__app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](#app-development__article_top) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](#protocols__article_top) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](#porting__porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](#examples__device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](#serial-device__u5l4-evm-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](#experiments__experiment-scope) |

### F24 Bridge 介面與配對工程

| 介面 | 直接入口 |
| --- | --- |
| CAN | [Boot／App](#can-device__article_top) |
| CAN FD | [Boot／App](#can-fd-device__article_top) |
| I2C | [Boot／App](#i2c-device__article_top) |
| UART | [Boot／App](#uart-device__article_top) |
| Xmodem | [Boot／App](#xmodem-device__article_top) |

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="architecture__article_top"></a>

# Bootloader 整體架構

## 系統與責任分工

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

- PC 透過 USB UART 連到 F24，F24 以選定的 CAN／CAN FD／I2C／UART／Xmodem 介面連到 U5L4。

- App 層保留 `custom_func.c` 的 `hardware_init()`／`loop()`。封包與狀態機位於 Middleware，周邊與 Flash 存取位於 Driver。

```mermaid
flowchart TD
 PC[ISP Tool] --> Host[F24 bridge]
 Host --> Boot[U5L Boot]
 Boot --> Check{Metadata / vectors / CRC32 valid?}
 Check -->|Yes| App[U5L App]
 Check -->|No| Recovery[Stay in Boot recovery]
 App -->|ENTER reply completed, retained request, reset| Boot
```

<a id="architecture__boot-flow-u5l4-can"></a>
<a id="architecture__boot-flow-u5l4-can-fd"></a>
<a id="architecture__boot-flow-u5l4-i2c"></a>
<a id="architecture__boot-flow-u5l4-uart"></a>
<a id="architecture__boot-flow-u5l4-xmodem"></a>
<a id="architecture__boot-flow"></a>

## 開機與更新流程

1. 開機先執行 Boot，初始化 RRAM 請求字、板級設定、1ms timer 與資料介面。

2. 驗證已安裝的 App：完整 Metadata、映像範圍、U5V1 描述子、完整向量表與尾端 CRC32。

3. 一般開機在有效 App 下提供 `500ms` 連線窗口。有效握手延長停留時間，雜訊與無效封包不延長窗口。

4. 由 Enter Boot 進入時使用 `30s` 工作階段閒置界限。更新中閒置界限為 `5s`，逾時取消 RAM 暫存並重新驗證 App。

5. 更新成功須通過 END／EOT 驗證與完整回覆傳送，才寫入更新完成請求並重設。Boot 再驗證後交接 App。

## 與其他系列的差異

- Cortex-M33 使用 MSP、Thumb reset entry 與 VTOR。U5V1 與 RH850 的 EBASE／INTBP、RL78 的分派表不能互換。

- RFD28F 在 RAM 執行 Flash busy 路徑，另處理 ECC、讀取模式、快取與實體抹除範圍。

<a id="architecture__boot-flash-usage"></a>

## Boot Flash 占用

| 型號／介面 | Boot 保留 | 區段合計 | 位址占用 | 尾端連續餘裕 |
| --- | ---: | ---: | ---: | ---: |
| U5L4 / UART | `32,768` | `21,744` | `21,744` | `11,024` |
| U5L4 / I2C | `32,768` | `22,904` | `22,904` | `9,864` |
| U5L4 / Xmodem | `32,768` | `22,416` | `22,416` | `10,352` |
| U5L4 / CAN | `32,768` | `28,576` | `28,576` | `4,192` |
| U5L4 / CAN FD | `32,768` | `28,568` | `28,568` | `4,200` |

大小來自各工程實際映像與 map。保留容量與實際占用分開列出。

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="protocols__article_top"></a>

# ISP 封包格式入口

封包由共用 RL78 契約章節維護。U5L4 使用相同的命令、狀態、重播限制與完成條件，平台參數以各工程設定為準。

- [CAN](#can-device__article_top)

- [CAN-FD](#can-fd-device__article_top)

- [I2C](#i2c-device__article_top)

- [UART](#uart-device__article_top)

- [XMODEM](#xmodem-device__article_top)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="examples__article_top"></a>

# MCU 範例與接線索引

<a id="examples__device-upgrade-paths"></a>

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

| 介面 | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| CAN | [Boot](#can-device__article_top) | [App](#can-device__article_top) | 未提供 |
| CAN-FD | [Boot](#can-fd-device__article_top) | [App](#can-fd-device__article_top) | 未提供 |
| I2C | [Boot](#i2c-device__article_top) | [App](#i2c-device__article_top) | 未提供 |
| UART | [Boot](#uart-device__article_top) | [App](#uart-device__article_top) | 未提供 |
| XMODEM | [Boot](#xmodem-device__article_top) | [App](#xmodem-device__article_top) | 未提供 |

工程名稱、資料 pin 與 Log 對照由各介面頁及接線頁維護。範例尚無公開 repository 入口。

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-device__article_top"></a>

# CAN Bootloader

<a id="can-device__upgrade-u5l4-can"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RS-CANFD0 / CAN0` — `500kbit/s / Classical`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#can-device__u5l4-can-wiring) · [量測與報告](#experiments__u5l4-can-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN` |
| Boot Flash 用量 | 區段合計：`28,576` bytes<br>位址占用：`28,576`／`32,768` bytes<br>尾端連續餘裕：`4,192` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="can-device__u5l4-can-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](#serial-device__u5l4-power-jumpers) · [Debug 與獨立執行](#serial-device__u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18（絲印 18） |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19（絲印 19） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


- U5L CAN TX 接外接收發器 TXD<br>收發器 RXD 接 U5L CAN RX。

- F24 CANH／CANL 分別接收發器 CANH／CANL，並建立共同參考地。

- Piggyback board 沒有板載 CAN 收發器<br>CANH／CANL 不接 MCU GPIO。

- 總線兩端配置終端電阻，收發器 I/O 須符合 U5L 3.3 V。

- 本範例使用 RS-CANFD0 的 CAN0，不使用 CANXL。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用 CAN v5：探索、Enter Boot、RESET Metadata、64 組有序 Metadata、SEAL、START、64-byte block、COMMIT、END，再確認 App。

RX FIFO 中斷僅搬移有界 frame，前景執行協定與 Flash。

[共用封包定義](../slide_boot_loader_for_RL78/reference.html#guide-reference-10)

[Tool 操作](../slide_simple_renesas_isp_tool/can-update.html) · [App → Boot](#app-development__app-enter-boot)

[逐步導入](#porting__porting-profile-u5l4-can) · [App → Boot](#app-development__enter-profile-u5l4-can)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-fd-device__article_top"></a>

# CAN FD Bootloader

<a id="can-fd-device__upgrade-u5l4-can-fd"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#can-fd-device__u5l4-can-fd-wiring) · [量測與報告](#experiments__u5l4-can-fd-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash 用量 | 區段合計：`28,568` bytes<br>位址占用：`28,568`／`32,768` bytes<br>尾端連續餘裕：`4,200` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="can-fd-device__u5l4-can-fd-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](#serial-device__u5l4-power-jumpers) · [Debug 與獨立執行](#serial-device__u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18（絲印 18） |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19（絲印 19） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


- U5L CAN TX 接外接收發器 TXD<br>收發器 RXD 接 U5L CAN RX。

- F24 CANH／CANL 分別接收發器 CANH／CANL，並建立共同參考地。

- Piggyback board 沒有板載 CAN 收發器<br>CANH／CANL 不接 MCU GPIO。

- CAN FD 使用支援 FD data rate 的收發器。總線兩端配置終端電阻，收發器 I/O 須符合 U5L 3.3 V。

- 本範例使用 RS-CANFD0 的 CAN0，不使用 CANXL。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用 CAN v5：探索、Enter Boot、RESET Metadata、64 組有序 Metadata、SEAL、START、64-byte block、COMMIT、END，再確認 App。

RX FIFO 中斷僅搬移有界 frame，前景執行協定與 Flash。CAN FD 保留 FDF／BRS／DLC 檢查，最後 64-byte block 的未使用部分為 FF。

[共用封包定義](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](#app-development__app-enter-boot)

[逐步導入](#porting__porting-profile-u5l4-can-fd) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="i2c-device__article_top"></a>

# I2C Bootloader

<a id="i2c-device__upgrade-u5l4-i2c"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RIIC0` — `100kHz / 7-bit 0x20`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#i2c-device__u5l4-i2c-wiring) · [量測與報告](#experiments__u5l4-i2c-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash 用量 | 區段合計：`22,904` bytes<br>位址占用：`22,904`／`32,768` bytes<br>尾端連續餘裕：`9,864` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="i2c-device__u5l4-i2c-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](#serial-device__u5l4-power-jumpers) · [Debug 與獨立執行](#serial-device__u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| I2C SDA | `P00_11 / RIIC0 SDA` | `26` | J25/26（絲印 26） |
| I2C SCL | `P00_12 / RIIC0 SCL` | `27` | J25/27（絲印 27） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


| F24 Bridge | U5L Device | 訊號 |
| --- | --- | --- |
| IICA0 SDA `P63` | RIIC0 SDA `P00_11`，J25/26（絲印 26） | SDA |
| IICA0 SCL `P62` | RIIC0 SCL `P00_12`，J25/27（絲印 27） | SCL |
| GND | J17，黑色 GND jack | 共地 |

- I2C 預設 100 kHz、7-bit address `0x20`。外接 SDA／SCL 上拉至相容的 3.3 V<br>J30 不是已接通 RIIC0 的預設上拉。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

請求以 STOP 分界，回覆經 mailbox 保留到完整讀取。NACK、STOP、預取與未讀完回覆共同決定是否可執行 pending reset。

[共用封包定義](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](#app-development__app-enter-boot)

[逐步導入](#porting__porting-profile-u5l4-i2c) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="uart-device__article_top"></a>

# UART Bootloader

<a id="uart-device__upgrade-u5l4-uart"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / 8-N-1`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#uart-device__u5l4-uart-wiring) · [量測與報告](#experiments__u5l4-uart-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash 用量 | 區段合計：`21,744` bytes<br>位址占用：`21,744`／`32,768` bytes<br>尾端連續餘裕：`11,024` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="uart-device__u5l4-uart-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](#serial-device__u5l4-power-jumpers) · [Debug 與獨立執行](#serial-device__u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20（絲印 20） |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21（絲印 21） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


| F24 Bridge | U5L Device | 方向 |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`，J25/21（絲印 21） | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`，J25/20（絲印 20） | Device → Bridge |
| GND | J17，黑色 GND jack | 共地 |

- RLIN30 資料介面使用 115200、8N1、無流量控制<br>TX／RX 交叉連接。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

資料 UART 與文字 Log 分開。串列回覆傳送失敗時保留原錯誤，且不執行待處理重設。

[共用封包定義](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool 操作](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](#app-development__app-enter-boot)

[逐步導入](#porting__porting-profile-u5l4-uart) · [App → Boot](#app-development__enter-profile-u5l4-uart)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader

<a id="xmodem-device__upgrade-u5l4-xmodem"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / XMODEM-CRC128`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#xmodem-device__u5l4-xmodem-wiring) · [量測與報告](#experiments__u5l4-xmodem-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash 用量 | 區段合計：`22,416` bytes<br>位址占用：`22,416`／`32,768` bytes<br>尾端連續餘裕：`10,352` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="xmodem-device__u5l4-xmodem-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](#serial-device__u5l4-power-jumpers) · [Debug 與獨立執行](#serial-device__u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20（絲印 20） |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21（絲印 21） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


| F24 Bridge | U5L Device | 方向 |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`，J25/21（絲印 21） | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`，J25/20（絲印 20） | Device → Bridge |
| GND | J17，黑色 GND jack | 共地 |

- RLIN30 資料介面使用 115200、8N1、無流量控制<br>TX／RX 交叉連接。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

控制封包仍使用 framed ISP，只有資料串流使用 XMODEM-CRC128。重複 block 不再次寫入，未確認 EOT 不自動重送。

[共用封包定義](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](#app-development__app-enter-boot)

[逐步導入](#porting__porting-profile-u5l4-xmodem) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="app-development__article_top"></a>

# App Metadata 與 IRQ

<a id="app-development__app-settings"></a>

## 映像與向量配置

Boot 保留 `0x00000000..0x00007FFF`。App 起點為 `0x00008000`，目前更新範圍止於 `0x001FFFFF`。實體 Flash 的其餘範圍不納入此更新契約。

- App offset `0x100..0x1FF` 為完整 256-byte Metadata，前 128 bytes 為 core，後 128 bytes 保持 `FF`。

- App offset `0x200` 為 U5V1 描述子，`0x800` 為 213-entry 向量表，程式從 `0x1000` 開始。

- 尾端四 bytes 為 CRC32，計算範圍包含映像前綴、Metadata、描述子、向量、程式與 padding，排除尾端 CRC32 本身。

<a id="app-development__app-enter-boot"></a>

## App 為何可以返回 Boot

1. `hardware_init()` 初始化更新介面，`loop()` 持續輪詢封包服務。只保留應用邏輯而移除這些服務時，Enter Boot 無法運作。

2. 有效 ENTER 命令產生回覆。UART 及 CAN 等待成功傳送完成，I2C 等待完整讀回及 STOP，才允許重設。

3. `Device_RequestReset(U5L_RESET_ENTER_BOOT)` 寫入 RRAM 四字請求與反碼，執行軟體重設。Boot 只接受符合重設來源與完整性條件的請求。

4. Boot 清除已消耗的請求。ECC 尚未初始化的 RRAM 不直接讀取，初始化僅觸及保留的四字範圍。


<a id="app-development__enter-profile-u5l4-can"></a>

### CAN App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-can)

<a id="app-development__enter-profile-u5l4-can-fd"></a>

### CAN FD App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-can-fd)

<a id="app-development__enter-profile-u5l4-i2c"></a>

### I2C App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_I2cReplyComplete()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-i2c)

<a id="app-development__enter-profile-u5l4-uart"></a>

### UART App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-uart)

<a id="app-development__enter-profile-u5l4-xmodem"></a>

### Xmodem App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `IspXmodemFeed()` → `stream_send()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](#porting__porting-profile-u5l4-xmodem)

<!-- PROFILE_ENTER_PATHS_END -->

## App 版本切換

`src/config/user_def.h` 的 `ENABLE_APP_VER_101`／`ENABLE_APP_VER_102` 僅啟用一組，對應版本與 Log label 一起切換。LED 週期由 timer ISR 計數、前景旗標服務。

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="serial-device__article_top"></a>

# 工程、EVM 與接線

[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="serial-device__guide-serial-device-1"></a>

<a id="serial-device__u5l4-evm-wiring"></a>

<a id="serial-device__資料介面與-log"></a>

## 使用的 EVM 與周邊

| 項目 | 設定 |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| 目標 MCU | **R7F711002AEBFP**，QFP176 |
| e² studio Alpha11 Device | **R7F711002EBFP** |
| 主晶振 | **J33 安裝 20 MHz 晶振**<br>不是短路帽位置 |
| PC 連線 | **J15 USB-C**，板載 J-Link debug／RLIN31 VCOM |

先核對 [EVB 供電、jumper 與除錯](#serial-device__article_top)，再查閱所選介面的接線。

| 介面 | 接線速查 |
| --- | --- |
| CAN | [資料接線、Log 與實體 pin](#can-device__u5l4-can-wiring) |
| CAN FD | [資料接線、Log 與實體 pin](#can-fd-device__u5l4-can-fd-wiring) |
| I2C | [資料接線、Log 與實體 pin](#i2c-device__u5l4-i2c-wiring) |
| UART | [資料接線、Log 與實體 pin](#uart-device__u5l4-uart-wiring) |
| Xmodem | [資料接線、Log 與實體 pin](#xmodem-device__u5l4-xmodem-wiring) |

<a id="serial-device__guide-serial-device-2"></a>

<a id="serial-device__ide-與產物"></a>

## 在 e² studio 使用

1. 開啟 e² studio U5L Alpha11，選擇與工程資料夾分離的 Eclipse workspace。

2. 選擇 File → Import → General → Existing Projects into Workspace，指定所選工程的 `e2studio` 目錄。

3. 取消 Copy projects into workspace，保留工程根目錄與相對路徑。

4. 選取目標工程，使用 Debug／GNU Arm Embedded 13.2.1，執行 Build Project。

5. 在 Debug Configurations 核對工程名稱與 ELF 完整路徑<br>Debugger 選 J-Link ARM／R7F711002EBFP。

6. 使用 Boot 的 ELF／SREC 進行首次下載。ISP Tool 使用配對 App 的 `*_update.bin`。

7. standalone ISP 更新前先 Terminate 除錯工作階段，並依所選 reset 路徑核對 J11／J12。

<!-- U5L_EVB_SETUP_BEGIN -->
[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="serial-device__u5l4-board-identity"></a>

## 使用的 EVM 與周邊

| 項目 | 設定 |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| 目標 MCU | **R7F711002AEBFP**，R-Car U5L4，QFP176，Ethernet T1S 版本 |
| e2 studio Alpha11 Device | **R7F711002EBFP**<br>Device 選單名稱不含中間的 `A` |
| 主晶振 | **J33 安裝 20 MHz 晶振**<br>在 MCU 座右側與 J26 長排針之間、J4／J5 上方<br>J33 不是短路帽位置 |
| PC 連線 | **J15 USB-C**：板載 J-Link debug／VCOM<br>目標板仍需獨立外部電源 |

- 以下方位均以 **jumper／元件面朝上，USB J15 在左下，J17／J19／J24 電源插座在右上** 為準。
- 中央大插座是 MCU U1。
- 右下角黑色開關是 SW1 RESET。
- 定位依板卡手冊 Rev.2.02 pp.12,19 的正面圖。


- UART／Xmodem、I2C、CAN／CAN FD 的資料腳位分別由各介面接線表說明。

- RLIN31 VCOM、OSTM0 與 LED10 沿用板級配置<br>ISP 的 timer ISR 舉旗標，前景執行 LED 與 Log。

<a id="serial-device__u5l4-power-jumpers"></a>

## 電源入口與 jumper

- 預設使用 **外部 3.3 V**，不接 main board。
- 下列兩種供電擇一。
- 5 V 方案使用板載 regulator，**MCU I/O 與 VCOM 仍為 3.3 V**。


| 接點／jumper | 板上相對位置／鄰近標的 | 外部 3.3 V（預設） | 外部 5 V |
| --- | --- | --- | --- |
| J17，黑色 GND jack | 右上三個大電源插座中最左側，黑色 | 電源負極 | 電源負極 |
| J24，3.3 V 紅色 jack | 右上三個大電源插座中最右側，旁印 3V3 | **+3.3 V** | **不接** |
| J19，5 V 紅色 jack | 右上三個大電源插座中間，旁印 5V0 | **不接** | **+5.0 V** |
| J18，3.3 V 來源 | J19／J24 電源座與 LED2／LED3 下方的六腳座<br>在 J21／J22 上方 | **3–6 短路**，其餘 OPEN | **1–4 短路**，其餘 OPEN |
| J20，5 V 來源 | 右側電源區，J22 右邊的四腳座<br>在 J13 上方 | **全部 OPEN** | **3–4 短路**，1–2 OPEN |
| J21，3.3 V 電流橋接 | 電源座下方、J13 上方<br>兩個並排直立座的左側，旁印 P3V3 | **1–2 短路** | **1–2 短路** |
| J22，5 V 電流橋接 | J21 右側、J20 左側的直立座，旁印 P5V0 | 1–2 短路<br>此方案無 5 V，非 MCU 得電必要條件 | **1–2 短路** |
| J13，A0VREFH | 右側中段，J21／J22／J20 下方、LED4～LED7 上方的六列三腳排針<br>最上列 | **1–2 短路** | **1–2 短路** |
| J13，A1VREFH | 同一組 J13，由上往下第 2 列，旁印 A1VREFH | **4–5 短路** | **4–5 短路** |
| J13，E0VCC | 同一組 J13，由上往下第 3 列，旁印 E0VCC | **7–8 短路** | **7–8 短路** |
| J13，E1VCC | 同一組 J13，由上往下第 4 列，旁印 E1VCC | **10–11 短路** | **10–11 短路** |
| J13，SYSVCC | 同一組 J13，由上往下第 5 列，旁印 SYSVCC | **13–14 短路** | **13–14 短路** |
| J13，VDDIOF | 同一組 J13，由上往下最下列，旁印 VDDIOF | **16–17 短路** | **16–17 短路** |

兩種電源共用下列設定，以板載 J-Link debug／VCOM 為使用情境：

| 元件 | 板上相對位置／鄰近標的 | 設定 | 用途／注意事項 |
| --- | --- | --- | --- |
| J16 | 左下角，USB J15 正下方，旁印 J-Link COM Port、TXD／RXD | **1–2、3–4 短路** | 原生 RLIN31 VCOM<br>不需外加 UART 訊號線 |
| J37 | 左上，LED10～LED17 上方、J14／J23 下方的 LED CTRL 長排針<br>1–2 為最左一組 | **1–2 短路**，其餘先 OPEN | 接通 LED10 |
| J12 | MCU U1 座左下方、J7／J8 上方，旁印 RESET 的三腳座 | **1–2 短路** | debugger reset<br>**2–3 會把 MCU 保持在 reset** |
| J11 | 左下 SEGGER 標誌框的左上方、靠左板邊，旁印 DBG I/F | **OPEN** | 使用板載 debug<br>外接 debugger 時依指南調整 |
| J9 | USB J15 上方、SEGGER 標誌左下方，旁印 RA4M2 RESET | **OPEN** | 讓 RA4M2／J-Link／VCOM 正常執行 |
| J34／J35／J36 | MCU 座下緣偏右、J25 長排針上方<br>由左至右為 J34 TRST、J35 FLMD、J36 MODE | **全部 OPEN** | 正常 user／debug 模式 |
| J29／J31／J38 | MCU 座上方、J27 長排針下方<br>實際由左至右為 **J29、J38、J31** | OPEN | 本範例不接 main board<br>OPEN 不代表所有 mux 都斷線 |
| J14／J23 | 左上 J37／LED CTRL 上方、J30 下方<br>J14 在左、J23 在右 | 暫不接 | 未使用外配 pull-up/down 電源 |
| J30 | 最左上角，R-Car 標誌左側，旁印 PULL_DOWN／PULL_UP 的長排針 | 暫不接 | 未使用外配 pull-up/down 接線 |
| J32 | 右下 SW1 RESET 開關左側、GreenPAK 框下方，旁印 ERROR OUT | 暫不接 | 未使用 ERROROUT 監控 |
| SW1 | 最右下角的黑色 RESET 開關，位於 LED4～LED7／GreenPAK 下方 | **中間 OFF** | 避免停在永久 reset 位置 |

- **J15 USB-C 供 debug／VCOM 通訊，不能取代 J24／J19 的目標板供電。**
- 先斷電再改 jumper<br>J18 的 **3–6 不是 3–4**，依 pin1 標示核對，不以左右方向猜測。
- J13 每列只選一個來源<br>外部電源與 main-board 電源不能同時選通。
- J16 維持原生 RLIN31 VCOM 接法。
- PCB revision 與除錯方式對照見 [Debug 與獨立執行](#serial-device__u5l4-debug-reset)。

<a id="serial-device__u5l4-header-numbering"></a>

## J25～J28 排針編號

- **板上絲印是 MCU 封裝腳號**。
- `J28/11`（絲印 143） 的 `/11` 是手冊中的接頭內序號，板上對應的是 **143**。
- 依 UM Rev.2.02 Tables 7.6～7.9，兩種編號對照如下：


| 排針 | 接頭內序號 | 板上絲印＝MCU pin | 位置（依上述板卡方向） |
| --- | --- | --- | --- |
| J25 | 1～44 | 1～44 | MCU 座下方 |
| J26 | 1～44 | 45～88 | MCU 座右側 |
| J27 | 1～44 | 89～132 | MCU 座上方 |
| J28 | 1～44 | 133～176 | MCU 座左側 |

J16、J37 等其他接頭仍依各自的接頭腳號辨識，不能套用上表的 MCU 絲印編號。

<a id="serial-device__u5l4-debug-reset"></a>

## Debug 與獨立執行

| 路徑 | J11（左下SEGGER框左上，DBG I/F<br>V0201/V0202） | J12（MCU座左下，RESET） | 限制 |
| --- | --- | --- | --- |
| 板載J-Link OB | OPEN | 1–2 | 本專案使用e2 studio U5L Alpha11進行應用Flash下載、除錯及VCOM通訊 |
| 外接E2/E2 Lite／支援的J-Link經J10 | CLOSED | 1–2 | 隔離板載debug，核對20-pin 1.27 mm cable與實際U5L工具支援 |
| 正常獨立執行 | 依debug使用情況 | OPEN | 使用GreenPAK reset，冷啟動另外驗證 |

- 使用板載 J-Link 時，e² studio 選擇 J-Link ARM 與 R7F711002EBFP。

- ISP 更新前先 Terminate 除錯工作階段。改動 J11／J12 前先斷電。

- J9 保持 OPEN，讓板載 J-Link／VCOM 正常執行。外接 debugger 不會取代 J24／J19 的目標板供電。

- 本範例保留既有 CSA／Option Byte<br>MCU ROM programming 與本指南的 ISP 協定是不同路徑。

<a id="serial-device__u5l4-board-setup-steps"></a>

## 接線與啟動順序

1. 斷電核對板號、MCU、20 MHz 晶振與 PCB revision。

2. 選定一種供電方式，設定電源與共用 jumper。

3. 依所選介面接 F24 bridge，接好 GND<br>VCOM 維持獨立。

4. 接通目標板電源，再以 J15 USB data cable 連接 PC。

5. 終端機選 J-Link VCOM，設定 115200、8N1、無流量控制。

6. 在 e² studio 核對所選 Boot 工程與 ELF，再進行下載。

7. Terminate 後，以 ISP Tool 探索目標並依所選介面更新配對 App。

<a id="serial-device__u5l4-board-sources"></a>

## 接線資料來源

- Renesas 176-pin Piggyback Board User’s Manual：R20UT5415ED0202，Rev.2.02，pp.12、19、25–27、32–35、52–59。

- 板卡電路圖：D020707_04_S11_V0202，power、debug／VCOM 與 LED 電路。

- J25～J28 編號依 Tables 7.6–7.9<br>早期 PCB 的 J31／J38 功能絲印須依對應電路圖辨識。
<!-- U5L_EVB_SETUP_END -->

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="porting__article_top"></a>

# Boot／App 移植與 Flash

<a id="porting__porting-start"></a>

選擇閱讀任務後進入獨立步驟，分區、Flash library 與完整範例整合各自維護。

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="porting__project-integration-walkthrough"></a>

## 從配對工程開始

本教學使用 F24 Bridge。採用 USB-UART 直連 Basic Boot 的工程從 [Direct UART App 移植教學](../simple_renesas_isp_uart_tool/#porting) 開始。

[依型號與介面選擇工程及保留程式](#porting__profile-porting-paths)

後續步驟的工程名稱換成所選介面的配對。共同步驟適用每個介面，實際 API 與 IRQ 見對應設定。

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 在 e² studio 匯入同介面的 Boot／App，核對 MCU、板卡與獨立 Log。 | 保留原始配對及復原映像。 |
| 2．先完成原範例 | 先依接線頁安裝 Boot，再使用 F24 bridge 更新配對 App。 | 確認 INFO、APP_READY 與已安裝映像。 |
| 3．加入自有功能 | 將自有來源加入 App，保留 `custom_func.c` 的初始化與前景服務。 | 不新增第二份 main、startup、vector 或 formatter。 |
| 4．保留更新服務 | 每次前景迴圈保留所選介面的解析、回覆完成及延後重設。 | App 持續可查詢並可返回 Boot。 |
| 5．調整板卡與 IRQ | 在 Driver 調整 clock、pin、timer 與周邊，Middleware 保留共用封包。 | 核對實際向量與中斷來源，不以 GPIO 動作推定更新成功。 |
| 6．建立映像 | 在 `src/config/user_def.h` 選擇版本，分區修改另依專章同步 linker、startup 與 metadata。 | IDE Build Project 後使用新產生的 update BIN。 |
| 7．安裝與更新 | 契約變更時先安裝新 Boot。App 執行時先探索、Enter Boot，再確認契約。 | 完整回覆、CRC32 與 installed identity 都必須符合。 |
| 8．驗收與復原 | 驗證冷啟動、回到 Boot、錯配映像、範圍保護與中斷更新。 | 保存報告，結果不明不自動重送 erase／END。 |

`src/App/custom_func.c` · `src/Middleware/isp` · `src/App/drv_flash.c` · `src/PE0`

[App → Boot](#app-development__app-enter-boot)
[CAN](#porting__porting-profile-u5l4-can) · [CAN-FD](#porting__porting-profile-u5l4-can-fd) · [I2C](#porting__porting-profile-u5l4-i2c) · [UART](#porting__porting-profile-u5l4-uart) · [XMODEM](#porting__porting-profile-u5l4-xmodem)
<!-- PROJECT_INTEGRATION_END -->

<a id="porting__profile-porting-paths"></a>

<a id="porting__porting-profile-u5l4-can"></a>

### CAN

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-can)

<a id="porting__porting-profile-u5l4-can-fd"></a>

### CAN FD

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

<a id="porting__porting-profile-u5l4-i2c"></a>

### I2C

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

<a id="porting__porting-profile-u5l4-uart"></a>

### UART

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-uart)

<a id="porting__porting-profile-u5l4-xmodem"></a>

### Xmodem

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](#porting__boot-partition-resize) · [Integration](#porting__project-integration-walkthrough) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->

<a id="porting__boot-partition-resize"></a>

## 修改 Boot 分區

目前 Boot 為 `32KiB`，App 起點為 `0x8000`。修改需同時維護兩個工程與產物，不能只更動一個 linker 長度。

1. 在兩個工程的 `src/Middleware/isp/u5l_image_contract.h` 修改 `U5L_IMAGE_BOOT_SIZE`／`U5L_IMAGE_APP_START`／`U5L_IMAGE_APP_CAPACITY`。

2. 同步修改 Boot／App linker 的 ROM 起點與長度、App 入口前綴與 descriptor 常數、`scripts/package_image.ps1` 的映像幾何檢查。

3. Flash driver 的 `32KiB` 邏輯更新群組需與新 App 起點對齊。低位址實體區塊為 `16KiB`，高位址為 `64KiB`，每次抹除前須確認整個實體區塊不包含 Boot。

4. 例如改成 `64KiB`，App 起點為 `0x10000`，容量為 `0x1F0000`。重新檢查完整向量位址、打包幾何、Tool 契約及抹除保護。

`16KiB` 需要另行縮減 Boot 並修改 Flash 邏輯群組，現有工程不能直接套用。編譯後先確認 Boot 真正占用與最後可用區段，再進行板上復原驗證。

<!-- BOOT_PARTITION_RESIZE_END -->

## 工程與交接條件

`src/PE0` 保留啟動與向量。`drv_handoff.c` 停止資料介面與 timer、清除 pending IRQ、設定 VTOR，最後以 App 的 MSP／Thumb entry 交接。Flash busy 期間使用 RAM 向量與 RAM 函式。

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->

<a id="porting__flash-library-workshop"></a>

## 自訂協定的 Flash 與 IDE

自訂協定可保留自己的 Host 與握手。Flash 範圍、RAM 執行、IRQ 與有效 App 判定仍需有完整契約。

<a id="porting__flash-only-u5l4"></a>

## U5L4 Flash library 與 IDE 實作

1. 於 e² studio 複製配對工程並重新命名，核對 MCU、ROM／RAM 與所有工程內部路徑，保留原始板級初始化。

2. 保留 `drv_flash.c` 的 `Device_FlashInit()` 與 RFD28F RAM 執行路徑。`Device_FlashBegin(size)` 建立有界的更新工作階段。

3. 在新邏輯群組的第一筆資料前呼叫 `Device_FlashErase(address)`，依序用 `Device_FlashWriteWord(address, data)` 累積 512-byte 實體寫入。最後不足部分填 FF，不跨越 App 範圍。

4. 以 `Device_FlashRead(address, data, size)` 執行 ECC 安全讀取。寫入後恢復 read mode、快取與中斷狀態，再執行自訂完整性檢查。

5. 自訂協定取代 Middleware 封包入口，驗證方式取代映像驗證入口，並同步修改 App 打包及 Tool／Host 的接受條件。範例 Metadata 不應在仍由現有 ISP Tool 更新時移除。

6. 保留 App 的更新服務與完整回覆後返回 Boot 機制，或規畫獨立硬體進入方法。錯誤、斷電與無效 App 應保持可復原的 Boot 入口。

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="reference__article_top"></a>

# Flash、Metadata 與 U5V1 參考

- [Metadata／IRQ](#app-development__app-settings)
- [RFD28F](#porting__flash-only-u5l4)
- [UART／I2C／XMODEM](serial-protocol.html#guide-serial-device-5)

硬體依據為 R-Car U5L User’s Manual Rev.1.10、Flash User’s Manual Rev.1.00、RS-CANFD IP Manual Rev.1.20、RIIC IP Manual Rev.1.10，以及對應板卡手冊。適用範圍以精確料號、封裝與板版次為準。

RS-CANFD0 與 CANXL 是不同控制器。本範例只使用 RS-CANFD0 的 CAN0，接收使用 FIFO0 與 IRQ46，傳送使用 TX buffer0。

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="experiments__article_top"></a>

# 各介面實驗資料

<a id="experiments__experiment-scope"></a>

各介面使用相同的計時與結果記錄方式。

## 記錄項目

- 更新階段耗時與總時間。
- BIN 大小、CRC32 與完整 installed identity。
- Bridge／Device 計數器的作用範圍與增量。
- 冷啟動、App → Boot 及中斷更新的操作條件。

<a id="experiments__u5l4-can-update-measurements"></a>

## CAN

[工程與接線](#can-device__article_top) · [Tool 操作](../slide_simple_renesas_isp_tool/can-update.html)

<a id="experiments__u5l4-can-fd-update-measurements"></a>

## CAN FD

[工程與接線](#can-fd-device__article_top) · [Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html)

<a id="experiments__u5l4-i2c-update-measurements"></a>

## I2C

[工程與接線](#i2c-device__article_top) · [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)

<a id="experiments__u5l4-uart-update-measurements"></a>

## UART

[工程與接線](#uart-device__article_top) · [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)

<a id="experiments__u5l4-xmodem-update-measurements"></a>

## Xmodem

[工程與接線](#xmodem-device__article_top) · [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="tool-guides__article_top"></a>

# Tool 操作與通訊驗證入口

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

- [CAN](../slide_simple_renesas_isp_tool/can-update.html)
- [CAN FD](../slide_simple_renesas_isp_tool/can-fd.html)
- [I2C](../slide_simple_renesas_isp_tool/i2c.html)
- [UART](../slide_simple_renesas_isp_tool/uart.html)
- [Xmodem](../slide_simple_renesas_isp_tool/xmodem.html)

載入同介面的 App BIN，核對離線 CRC32／Metadata 與探索到的裝置契約，再執行更新。App 已執行時先完成 Enter Boot。

完成須確認 App 與已安裝映像。未確認結果保留報告及裝置現況，不自動重送抹除、寫入或 END。

---

[U5L Bootloader](#index__article_top)


---

[U5L Bootloader](index.html)

<!-- IDE_SETTINGS_PRINT_BEGIN -->
<a id="ide-settings__ide-settings"></a>

## e² studio 設定與特殊檔案操作

<a id="ide-settings__ide-u5l4"></a>

本頁適用 R-Car U5L4 的 CAN、CAN FD、I2C、UART、Xmodem Boot／App。此工程使用自己的 BSP 與 GCC 配置，不套用 RA6 的 FSP Stacks 操作。

## 匯入、複製與選定工程

1. 在 e² studio 選 **File → Import → General → Existing Projects into Workspace → Next**。
2. 在 **Select root directory → Browse** 指定所選工程的 `e2studio` 目錄，取消 **Copy projects into workspace**，核對名稱後按 **Finish**。
3. 需要建立自己的副本時，先完整複製包含 `src` 與 `e2studio` 的工程根目錄，再匯入副本。只複製 Eclipse 中的 `e2studio` 節點會遺漏相對來源。
4. 在 Project Explorer 選副本，按右鍵選 **Rename** 修改工程名稱。於 **Properties → Resource → Linked Resources** 核對來源連結仍指向副本。
5. 按右鍵選 **Build Configurations → Set Active → Debug**。
6. 開啟 **Properties → C/C++ Build → Settings**，核對上方 **Configuration** 與 **Toolchain** Tab。保留 GNU Arm Embedded `13.2.1.arm-13-7`。

## 編譯器、linker 與特殊來源

1. 在同一視窗選 **Tool Settings → GNU Arm Cross C Compiler → Includes** 核對工程自己的 include directories。
2. 在 **Preprocessor** 核對所選 Boot／App 與資料介面巨集，不以另一工程設定覆蓋本工程。
3. 展開 **GNU Arm Cross C Linker → General → Script files (-T)**，核對本工程 `src/config/section.ld` 的實際相對路徑。
4. 在 Project Explorer 展開連結的 `src → config`，開啟 `section.ld`。若無專用 editor，按右鍵選 **Open With → Text Editor**。
5. 修改 Boot／App ROM 起點與長度時，同步修改映像契約及封裝幾何，詳見 [分區流程](flash-partition.html)。保留 RAM 執行區與複製表。
6. 在 `src → PE0` 開啟 `cstart_pe0.s`、`vecttable_pe0.s`、`app_entry.s`。分別核對 startup、向量與 App 入口，不把它們當成一般 header。
7. 在來源檔按右鍵選 **Resource Configurations → Exclude from Build**，核對目前組態是否實際編譯該檔<br>新增來源時保留同一工程的相對位置。
8. 在 **Settings → Build Steps** 核對掛勾，並開啟 `e2studio/makefile.targets` 核對本工程的封裝相依性。一般 Build 會自動執行既有工程步驟。

## 建置與下載配置

1. 選定 Project Explorer 的目標工程，再選 **Project → Build Project**。
2. 由 **Window → Show View → Console** 開啟 Console，核對所建置工程名稱及錯誤<br>核對 `e2studio/Debug` 的 ELF、map 與映像。
3. 選 **Run → Debug Configurations**，在左側選本工程的 Renesas debug configuration。
4. 在 **Main** Tab 核對 **Project** 與 **C/C++ Application**，使用 **Browse** 指向本次工程 ELF。
5. 在 **Debugger** Tab 選 J-Link ARM，device 使用 IDE 清單中的 `R7F711002EBFP`。板上晶片標示 `R7F711002AEBFP`，兩者對照見 [EVM 設定](evb-setup.html)。
6. 在 **Startup** Tab 核對載入設定，按 **Apply**，再開始 Debug。Boot／App 的燒錄範圍與 App update BIN 分開核對。
7. 結束時在 **Debug** view 選本工程 session，按 **Terminate**，依 EVM 設定重新啟動。供電、jumper 與 header pin mapping 依 [EVM 設定](evb-setup.html)。

[U5L 工程設定](serial-device.html) · [Flash／交接條件](boot-app-contract.html)
<!-- IDE_SETTINGS_PRINT_END -->
