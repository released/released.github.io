<a id="article_top"></a>

<a id="index__article_top"></a>

# U5L Bootloader

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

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

## 依介面開始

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

- [Boot／App](#examples__device-upgrade-paths) · [接線](#serial-device__u5l4-evm-wiring) · [量測與報告](#experiments__u5l4-can-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN` |
| Boot Flash 用量 | 區段合計：`28,576` bytes<br>位址占用：`28,576`／`32,768` bytes<br>尾端連續餘裕：`4,192` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app` |

## 更新流程

使用共用 CAN v5：探索、Enter Boot、RESET Metadata、64 組有序 Metadata、SEAL、START、64-byte block、COMMIT、END，再確認 App。

RX FIFO 中斷僅搬移有界 frame，前景執行協定與 Flash。CAN FD 保留 FDF／BRS／DLC 檢查，最後 64-byte block 的未使用部分為 FF。

[共用封包定義](../slide_boot_loader_for_RL78/reference.html#guide-reference-10)

[Tool 操作](../slide_simple_renesas_isp_tool/can-update.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-can) · [App → Boot](#app-development__enter-profile-u5l4-can)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="can-fd-device__article_top"></a>

# CAN FD Bootloader

<a id="can-fd-device__upgrade-u5l4-can-fd"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#serial-device__u5l4-evm-wiring) · [量測與報告](#experiments__u5l4-can-fd-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash 用量 | 區段合計：`28,568` bytes<br>位址占用：`28,568`／`32,768` bytes<br>尾端連續餘裕：`4,200` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

## 更新流程

使用共用 CAN v5：探索、Enter Boot、RESET Metadata、64 組有序 Metadata、SEAL、START、64-byte block、COMMIT、END，再確認 App。

RX FIFO 中斷僅搬移有界 frame，前景執行協定與 Flash。CAN FD 保留 FDF／BRS／DLC 檢查，最後 64-byte block 的未使用部分為 FF。

[共用封包定義](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-can-fd) · [App → Boot](#app-development__enter-profile-u5l4-can-fd)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="i2c-device__article_top"></a>

# I2C Bootloader

<a id="i2c-device__upgrade-u5l4-i2c"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RIIC0` — `100kHz / 7-bit 0x20`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#serial-device__u5l4-evm-wiring) · [量測與報告](#experiments__u5l4-i2c-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash 用量 | 區段合計：`22,904` bytes<br>位址占用：`22,904`／`32,768` bytes<br>尾端連續餘裕：`9,864` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

請求以 STOP 分界，回覆經 mailbox 保留到完整讀取。NACK、STOP、預取與未讀完回覆共同決定是否可執行 pending reset。

[共用封包定義](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-i2c) · [App → Boot](#app-development__enter-profile-u5l4-i2c)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="uart-device__article_top"></a>

# UART Bootloader

<a id="uart-device__upgrade-u5l4-uart"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / 8-N-1`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#serial-device__u5l4-evm-wiring) · [量測與報告](#experiments__u5l4-uart-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash 用量 | 區段合計：`21,744` bytes<br>位址占用：`21,744`／`32,768` bytes<br>尾端連續餘裕：`11,024` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

資料 UART 與文字 Log 分開。串列回覆傳送失敗時保留原錯誤，且不執行待處理重設。

[共用封包定義](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool 操作](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-uart) · [App → Boot](#app-development__enter-profile-u5l4-uart)

---

[U5L Bootloader](#index__article_top)


<div class="chapter-start"></div>

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader

<a id="xmodem-device__upgrade-u5l4-xmodem"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / XMODEM-CRC128`。

- [Boot／App](#examples__device-upgrade-paths) · [接線](#serial-device__u5l4-evm-wiring) · [量測與報告](#experiments__u5l4-xmodem-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash 用量 | 區段合計：`22,416` bytes<br>位址占用：`22,416`／`32,768` bytes<br>尾端連續餘裕：`10,352` bytes<br>[計算方式](#architecture__boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

控制封包仍使用 framed ISP，只有資料串流使用 XMODEM-CRC128。重複 block 不再次寫入，未確認 EOT 不自動重送。

[共用封包定義](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](#app-development__app-enter-boot)

[Integration](#porting__porting-profile-u5l4-xmodem) · [App → Boot](#app-development__enter-profile-u5l4-xmodem)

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

<a id="serial-device__guide-serial-device-1"></a>

<a id="serial-device__u5l4-evm-wiring"></a>

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

## 資料介面與 Log

| 用途 | MCU 訊號 | 實體 pin／接頭位置／絲印 |
| --- | --- | --- |
| UART／Xmodem TX | P00_2 / RLIN30 TX | 20 / J25 local 20 / 20 |
| UART／Xmodem RX | P00_3 / RLIN30 RX | 21 / J25 local 21 / 21 |
| I2C SDA | P00_11 / RIIC0 SDA | 26 / J25 local 26 / 26 |
| I2C SCL | P00_12 / RIIC0 SCL | 27 / J25 local 27 / 27 |
| CAN／CAN FD TX | P00_0 / CAN0 TX | 18 / J25 local 18 / 18 |
| CAN／CAN FD RX | P00_1 / CAN0 RX | 19 / J25 local 19 / 19 |
| Log TX | P00_5 / RLIN31 TX | 24 / J25 local 24 / 24 |
| Log RX | P00_4 / RLIN31 RX | 23 / J25 local 23 / 23 |
| LED10 | P18_0 | 143 / J28 local 11 / 143 |

- UART／Xmodem TX 接 F24 UART1 RX，RX 接 F24 UART1 TX，並共地。板上 VCOM 經 J16 的 1–2／3–4 接 RLIN31，只作 Log。

- I2C 使用外接上拉電阻，電壓須符合兩側 I/O。SDA／SCL 分別對接 F24 所選 I2C port。

- CAN／CAN FD 必須經目標端 CAN 收發器，再接 F24 的 CANH／CANL。依總線兩端配置終端電阻，並確認共同參考地。

- J25／J26／J27／J28 絲印對應 MCU pin number，接頭 local position 與絲印不可混用。LED10 需 J37 的 1–2 連接。

<a id="serial-device__guide-serial-device-2"></a>

## IDE 與產物

1. 在 e² studio 匯入所選工程的 `e2studio` 目錄，核對專案名稱與 MCU。

2. 選取工程後執行 Build Project，確認 Problems 沒有錯誤，並檢查該工程的 Debug 產物。

3. 燒錄器使用 Boot 的 ELF／SREC。ISP Tool 使用配對 App 的 `*_update.bin`，不能載入 Boot 或整片燒錄檔。

4. Debug Configurations 核對所選工程與 ELF 完整路徑，再開始安裝。standalone 更新前先 Terminate 除錯工作階段。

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
