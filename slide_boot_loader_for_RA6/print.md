<a id="article_top"></a>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="index__article_top"></a>

# RA6 Bootloader

- [使用的 EVM 與範圍](#index__ra6-evm)
- [依閱讀目的進入](#index__reader-tasks)
- [依介面選擇](#index__boot-interfaces)

本指南說明 Boot／App 架構與更新流程、Metadata／IRQ、封包格式、MCU 配置、Flash 移植及實驗資料。

<a id="index__ra6-evm"></a>

## 使用的 EVM 與範圍

使用的 EVM：**Renesas EK-RA6M3 v1**。MCU：**R7FA6M3AH3CFC，LQFP176**。

- RA6M3 Device 範例使用 e² studio 與 FSP 6.7.0。
- UART、I2C、Xmodem 各有獨立 Transfer／Boot／App 工程。
- [EVM 接線、電壓與短路帽](#serial-device__ra6m3-evm-wiring)。
- [工程、實板驗證與量測範圍](#experiments__experiment-scope)。

<a id="index__reader-tasks"></a>

## 依閱讀目的進入

| 閱讀目的 | 直接入口 |
| --- | --- |
| ISP 架構與更新流程 | [Boot／App 生命週期](#architecture__article_top) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](#app-development__app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](#app-development__article_top) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](#protocols__article_top) |
| ISP Tool 操作 | [設定、更新、通訊測試與結果](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](#porting__porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](#examples__device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](#serial-device__ra6m3-evm-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](#experiments__experiment-scope) |

<a id="index__boot-interfaces"></a>

## 依介面選擇

| 介面 | 範例範圍 | 直接入口 |
| --- | --- | --- |
| CAN | 此套 RA6M3 工程未提供 | [範圍與共用協定](#can-device__article_top) |
| CAN FD | 此套 RA6M3 工程未提供 | [範圍與共用協定](#can-fd-device__article_top) |
| I2C | Transfer／Boot／App | [工程、流程與格式](#i2c-device__article_top) |
| UART | Transfer／Boot／App | [工程、流程與格式](#uart-device__article_top) |
| Xmodem | Transfer／Boot／App | [工程、流程與格式](#xmodem-device__article_top) |

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="architecture__article_top"></a>

# Bootloader 整體架構

- [Boot、App 與 Host 的責任](#architecture__boot-architecture)
- [啟動、更新與交接](#architecture__boot-app-handoff)
- [平台差異](#architecture__platform-differences)
- [接收 raw data、驗證與燒錄](#architecture__ra6m3-update-flow)
- [Xmodem Boot 的 FACI 指令與 Log](#architecture__ra6m3-xmodem-faci)
- [依型號與介面確認 Boot 流程](#architecture__model-boot-flows)

<a id="architecture__boot-architecture"></a>

## Boot、App 與 Host 的責任

[共用責任分工與生命週期](../slide_boot_loader_for_RL78/architecture.html#boot-architecture)由 RL78 指南維護。PC Tool、MCU Host Bridge、Device Boot 與 App 的責任沿用相同分層。

- Boot 驗證映像，提供受保護的更新入口與 Flash backend。
- App 執行功能，處理 INFO／metadata readback，並以 ENTER 返回 Boot。
- Transfer 使用獨立 programmer 映像，診斷路徑不連結 Flash erase／program。
- RA6M3 使用 Cortex-M 的 VTOR／MSP／Thumb entry。固定值見 [A3V1 參考](#reference__article_top)。

<a id="architecture__boot-app-handoff"></a>

## 啟動、更新與交接

RAM 交接區為 `0x2007FFE0–0x2007FFFF`，排除於 stack／data 配置。

- ENTER cookie 檢查簽章、反碼與 software-reset source，並只消費一次。
- 冷啟動或外部重置不信任舊 RAM request。
- Boot 驗證 Metadata、完整向量與整份映像 CRC，再停止周邊與 IRQ 並進入 App。
- Boot 先以 Flash 內的 `Ra6m3BootCopyWords()` 載入 RAM 執行區，再呼叫 FSP `SystemInit()`。Flash busy 所需的 libc／IRQ 函式不能等到第一次使用時才初始化。
- 交接前解除 Boot 的 MSP／PSP Stack Pointer Monitor，再設定 App VTOR／MSP 並進入 Thumb Reset Handler。
- App 的 FSP `SystemInit()` 重新設定並啟用自己的 stack monitor。Boot／App 的 stack 範圍各自獨立，不以停用一般 IRQ 代替這個交接步驟。
- App 驗證 Boot 所提供的 entry marker。直接跳到 App `main()` 不符合此交接契約。
- 已透過 ENTER 停留 Boot 時，有效且未開始寫入的 App 在 30 秒無活動後可恢復。寫入後保留更新／復原狀態。


<div class="flow-start"></div>

### RA6M3 Boot startup and App handoff

```mermaid
flowchart TD
    accTitle: RA6M3 Boot startup and App handoff
    accDescr: Boot consumes a software-reset request once, checks the installed image, stays in Boot for ENTER or invalid images, and otherwise starts the App through its Cortex-M vector table.
PRE[Boot Flash copies executable RAM without libc] --> A[FSP SystemInit and hardware_init]
    A --> B[Consume reset source and one-shot cookie]
    B --> C{Metadata, vectors and whole-image CRC valid?}
    C -->|No| E[Initialize resident Boot and data link]
    C -->|Yes| D{ENTER request?}
    D -->|Yes| E
    D -->|No| F[Stop peripherals, NVIC and SysTick]
    F --> MON[Unlock and disable Boot MSP and PSP monitors]
    MON --> G[Set App marker, VTOR and MSP]
    G --> H[Branch to Thumb reset entry]
    H --> APPINIT[App FSP installs its own stack monitor and initializes C data]
    APPINIT --> APPLOOP[Validate App marker and image, then foreground service]
    E --> I[Foreground IspProjectPoll]
    I --> IDLE{Valid intact App and 30 seconds idle?}
    IDLE -->|Yes| F
    IDLE -->|No| I
```

<a id="architecture__platform-differences"></a>

## 平台差異

| 項目 | RL78／RH850 對照 | RA6M3 |
| --- | --- | --- |
| 通訊封包 | [共用格式來源](#protocols__article_top) | 沿用相同命令與 CRC 契約 |
| Flash driver | 各型號 FSL／RFD／RFSP／FCL | FSP Flash HP<br>128-byte program／32-KiB App erase |
| IRQ | RL78 dispatcher／RH850 R8V1 | A3V1、112 vectors、VTOR／MSP |
| App 起點與保護 | 依平台配置 | 64-KiB Boot<br>尾端 32 KiB 保留 |
| IDE 與周邊 | CS+／各系列周邊 | e² studio／FSP<br>SCI8 data、SCI7 Log、IIC2 |

<a id="architecture__ra6m3-update-flow"></a>

## 接收 raw data、驗證與燒錄

相同的 wire commands 經各介面的前景 parser 進入 Device engine。寫入前先完整驗證 Metadata，結尾再核對整份映像。Flash 與 cookie 的平台保護仍由 RA6M3 adapters 負責。

<div class="flow-start"></div>

### RA6M3 receive, validate and program

```mermaid
flowchart TD
    accTitle: RA6M3 receive, validate and program
    accDescr: Complete requests pass frame CRC and metadata policy before programming. The first write in each block erases it, four-byte input is accumulated into 128-byte pages, and reset requires full-image validation and a complete physical reply.
A[Complete UART frame or I2C STOP candidate] --> B{Frame CRC and command valid?}
    B -->|No| X[Reject request, preserve confirmed state]
    B -->|Yes| C[Stage and validate all metadata]
    C --> D{START policy and geometry match?}
    D -->|No| X
    D -->|Yes| E[First WRITE in block erases 32 KiB]
    E --> F[Accumulate ordered input into 128-byte pages]
    F --> G{END or EOT, full image valid?}
    G -->|No| X
    G -->|Yes| H[Send complete reply]
    H --> I{Physical completion confirmed?}
    I -->|No| Y[Cancel pending reset, retain unknown result]
    I -->|Yes| J[Software reset, Boot validates and starts App]
```

<a id="architecture__ra6m3-xmodem-faci"></a>

## Xmodem Boot 的 FACI 指令與 Log

- Code Flash 以 128 bytes 為 program 單位。
- `src/isp_project_config.h` 的 `RA6M3_BOOT_LOG_ENABLE` 預設為 `0`，關閉 Boot 開機、START、逐頁與錯誤文字。設為 `1` 並重新建置同一個 e² studio 工程可啟用診斷。
- `E8`、字數、64 個 halfword 與 `D0` 送出期間保存並遮蔽可遮蔽中斷。
- D0 與同步屏障完成後，還原原中斷狀態，再等待 FRDY。Erase 與完整 program 等待期間維持既有中斷服務。
- Busy chain、IRQ／callback／設定與首次錯誤快照位於 RAM。啟用 Log 時，SCI7 文字在離開 PE mode 後輸出。
- 啟用 Log 時，開機標記包含 `faci=atomic1`，每個成功 page 輸出地址、耗時及 Device UART counters，然後才回覆該 Xmodem block 的 ACK。
- `FLASH_CMD`／`FLASH_CURSOR` 保留首次觀察到的階段、FCMDR、FSADDR 與驅動游標。階段 255 表示沒有較早指令階段的觀察值。
- Log 失敗不會重試 Flash 或改變更新結果。Boot 不處理 terminal reset 指令。
- [更新耗時與來源報告](#experiments__ra6m3-xmodem-update-measurements)分別列出 Boot Log 關閉與逐頁 Log 開啟的量測。

<a id="architecture__model-boot-flows"></a>

## 依型號與介面確認 Boot 流程

- 更新生命週期相同。
- 初始化順序、停留條件與 CPU 交接仍以所選工程為準。

| 型號／介面 | 啟動順序 | 停留／退出條件 | App 交接 |
| --- | --- | --- | --- |
| <a id="architecture__boot-flow-ra6m3-i2c"></a>RA6M3 / I2C | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |
| <a id="architecture__boot-flow-ra6m3-uart"></a>RA6M3 / UART | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |
| <a id="architecture__boot-flow-ra6m3-xmodem"></a>RA6M3 / Xmodem | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |

原始碼入口為各工程的 `custom_func.c`（RA6M3 為 `src/custom_func.c`）、啟動 adapter 與本機 handoff／Flash 模組。Transfer 不進入這條 Boot／App 交接路徑。

<a id="architecture__boot-flash-usage"></a>

## Boot Flash 保留與實際用量

- 數值取自各工程的 DefaultBuild linker map 或 Debug ELF 載入區段。
- 位址占用從 Boot 起點計至最後使用位址，包含間隙與對齊。
- 尾端連續餘裕為保留空間減去位址占用。
- RAM 執行程式的 Flash 初始化資料計入用量，BSS 與 Boot 外的 monitor／option 區域不計入。
- HEX 文字檔長度與補滿分區的填充 bytes 不代表程式用量。
- 編譯器與建置選項會影響數值，原有工程的容量保護條件仍適用。

單位：bytes。[建置來源識別](data/boot_flash_usage.json)。

| 型號／介面 | Boot 保留 | 區段合計 | 位址占用 | 尾端連續餘裕 |
| --- | ---: | ---: | ---: | ---: |
| RA6M3 / I2C | `65,536` | `17,726` | `18,542` | `46,994` |
| RA6M3 / UART | `65,536` | `15,886` | `16,702` | `48,834` |
| RA6M3 / Xmodem | `65,536` | `17,586` | `18,402` | `47,134` |

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="protocols__article_top"></a>

# ISP 封包格式入口

- [通訊層與映像格式](#protocols__packet-layers)
- [依介面查格式](#protocols__device-wire-formats)

<a id="protocols__packet-layers"></a>

## 通訊層與映像格式

- PC ↔ Host Bridge 使用 Host Link v2。Bridge command number 與 Device command number 分屬不同層。
- Device UART／I2C／Xmodem control 使用既有 framed ISP。
- Xmodem data 使用 XMODEM-CRC128。
- App BIN 使用 Metadata format 6、UPD1 policy 與完整映像 CRC32。RA6M3 的 IRQ ABI 為 A3V1。

[共用 frame、command、INFO 與 Status](/slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)。

<a id="protocols__device-wire-formats"></a>

## 依介面查格式

| 介面 | 完整格式的固定來源 | RA6M3 實作 |
| --- | --- | --- |
| CAN | [CAN control／raw data](../slide_boot_loader_for_RL78/reference.html#guide-reference-10) | 此套工程未提供 |
| CAN FD | [FD+BRS 與 raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html) | 此套工程未提供 |
| I2C | [STOP／reply window](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | [IIC2 adapter](#i2c-device__article_top) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) | [SCI8 adapter](#uart-device__article_top) |
| Xmodem | [CRC128／EOT／ACK](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | [串流與 page writer](#xmodem-device__article_top) |

完整 byte offset、endianness、命令 payload 與 CRC 覆蓋範圍保留在上述來源，平台頁不另定一份封包格式。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="examples__article_top"></a>

# MCU 範例與接線索引

- [依 EVM 與介面選擇](#examples__device-upgrade-paths)
- [Transfer、Boot 與 App](#examples__example-roles)
- [獨立工程名稱](#examples__project-catalog)

<a id="examples__device-upgrade-paths"></a>

## 依 EVM 與介面選擇

使用的 EVM 為 **EK-RA6M3 v1／R7FA6M3AH3CFC**。

| 介面 | 配置與機制 | 接線 | 實板紀錄 |
| --- | --- | --- | --- |
| I2C | [IIC2](#i2c-device__upgrade-ra6m3-i2c) | [接點表](#serial-device__ra6m3-evm-wiring) | [I2C](#experiments__ra6m3-i2c-update-measurements) |
| UART | [SCI8](#uart-device__upgrade-ra6m3-uart) | [接點表](#serial-device__ra6m3-evm-wiring) | [UART](#experiments__ra6m3-uart-update-measurements) |
| Xmodem | [CRC128](#xmodem-device__upgrade-ra6m3-xmodem) | [接點表](#serial-device__ra6m3-evm-wiring) | [Xmodem](#experiments__ra6m3-xmodem-update-measurements) |

工程名稱是角色與配對識別。

[GitHub 範例入口](../slide_simple_renesas_isp_tool/downloads.html#sample-repositories-ra6)集中列出已提供的 Transfer、Boot 與 App。

<a id="examples__example-roles"></a>

## Transfer、Boot 與 App

| 角色 | 安裝／輸入 | 責任 |
| --- | --- | --- |
| Transfer | 自己的 ELF／HEX | PING／ECHO／counter<br>不需要 App BIN，不擦寫 Flash |
| Boot | 配對 Boot 的 ELF／HEX | 常駐更新、映像驗證、Flash backend |
| App | 配對 `_update.bin` | App 功能、INFO／readback、ENTER |

UART_printf 為 Log／timer／LED 起點。各 ISP 工程獨立擁有來源、FSP 設定與建置工具。

<a id="examples__project-catalog"></a>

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

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="can-device__article_top"></a>

# CAN 範圍與共用協定

- [RA6M3 範例範圍](#can-device__interface-scope)

<a id="can-device__interface-scope"></a>

## RA6M3 範例範圍

此套 RA6M3 工程目前提供 I2C、UART、Xmodem 的 Transfer／Boot／App，未提供 CAN 範例。此狀態描述工程範圍，不推定其他 RA MCU 或 EVM 的硬體能力。

- [共用 CAN 工程與格式](../slide_boot_loader_for_RL78/can-device.html)。
- [RH850 CAN 對照](../slide_boot_loader_for_RH850/can-device.html)。
- [RA6M3 可用工程索引](#examples__article_top)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="can-fd-device__article_top"></a>

# CAN FD 範圍與共用協定

- [RA6M3 範例範圍](#can-fd-device__interface-scope)

<a id="can-fd-device__interface-scope"></a>

## RA6M3 範例範圍

此套 RA6M3 工程目前提供 I2C、UART、Xmodem 的 Transfer／Boot／App，未提供 CAN FD 範例。此狀態描述工程範圍，不推定其他 RA MCU 或 EVM 的硬體能力。

- [共用 CAN FD 工程與格式](../slide_boot_loader_for_RL78/can-fd-device.html)。
- [RH850 CAN FD 對照](../slide_boot_loader_for_RH850/can-fd-device.html)。
- [RA6M3 可用工程索引](#examples__article_top)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="i2c-device__article_top"></a>

# I2C Bootloader 與協定格式

[逐步移植與本介面差異](#porting__porting-profile-ra6m3-i2c) · [App 返回 Boot 實作](#app-development__enter-profile-ra6m3-i2c)

- [工程與接線](#i2c-device__upgrade-ra6m3-i2c)
- [Boot Flash 保留與用量](#i2c-device__boot-flash-usage-ra6m3-i2c)
- [通訊設定](#i2c-device__i2c-settings)
- [Boot 收包與回覆機制](#i2c-device__i2c-boot-flow)
- [Protocol Format](#i2c-device__i2c-protocol)
- [異常、完成與程式對照](#i2c-device__i2c-completion)

<a id="i2c-device__upgrade-ra6m3-i2c"></a>

## 工程與接線

| EVM／MCU | 介面 | 工程 | 接線 | 實驗紀錄 |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | IIC2 | [Transfer／Boot／App](#examples__project-catalog) | [EVM 接點](#serial-device__ra6m3-evm-wiring) | [I2C](#experiments__ra6m3-i2c-update-measurements) |

<a id="i2c-device__boot-flash-usage-ra6m3-i2c"></a>

## Boot Flash 保留與用量

| 項目 | 數值 |
| --- | --- |
| Boot Flash 用量 | 區段合計：`17,726` bytes<br>位址占用：`18,542`／`65,536` bytes<br>尾端連續餘裕：`46,994` bytes<br>[計算方式](#architecture__boot-flash-usage) |

<a id="i2c-device__i2c-settings"></a>

## 通訊設定

預設為 100 kHz，7-bit address `0x20`。這是範例設定。修改時同步 `configuration.xml`、`isp_project_config.h` 與配對映像，再核對 live INFO／metadata。

[IDE 與建置](#serial-device__guide-serial-device-2) · [Tool 操作](#tool-guides__tool-links)。

<a id="i2c-device__i2c-boot-flow"></a>

## Boot 收包與回覆機制

- STOP 邊界形成完整 request candidate，額外尾隨 bytes 使該 request 被拒絕。
- 回覆視窗沿用 111 bytes。Driver 額外預留兩個 FF look-ahead bytes，維持 FSP prefetch 計數邊界。
- ISR wrapper 先擷取 NACK／STOP，再交由 FSP 清旗標。
- 只有完整讀取 111 bytes、master NACK 與 STOP 一致時，才確認實體回覆完成。
- 預載、短讀、restart、未讀與逾時不觸發 pending reset。


<div class="flow-start"></div>

### RA6M3 IIC2 STOP and reply completion

```mermaid
flowchart TD
    accTitle: RA6M3 IIC2 STOP and reply completion
    accDescr: IIC2 latches a STOP-delimited request for foreground decoding. Driver preload is not completion; only a full 111-byte read with master NACK and STOP permits a pending reset.
A[IIC2 RX events] --> B[Latch complete STOP candidate]
    B --> C[Foreground frame validation and dispatch]
    C --> D[Snapshot encoded reply]
    D --> E[Driver preload with two FF look-ahead bytes]
    E --> F{111 wire bytes, master NACK and STOP?}
    F -->|Yes| G[Confirm reply completion]
    F -->|No| H[Short or abandoned reply cancels pending reset]
```

[完整 Flash 更新流程](#architecture__ra6m3-update-flow) · [App ENTER 流程](#app-development__app-enter-boot)。

<a id="i2c-device__i2c-protocol"></a>

## Protocol Format

完整格式使用 [RL78 共用來源](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)。RA6M3 不改 command number、payload 定義與既有 CRC 契約。

[Status 與錯誤定義](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes)。

<a id="i2c-device__i2c-completion"></a>

## 異常、完成與程式對照

END／EOT 成功後，Tool 仍須確認 APP_READY 與 256-byte installed metadata。取消或未知結果不自動重做擦除／END／RUN。

- `src/custom_func.c`：前景 dispatch、timer flags、LED／Log。
- `ra6m3_isp_runtime.c`：角色、framing、pending action。
- `ra6m3_i2c.c`／`ra6m3_uart.c`：資料 bus adapter。
- `ra6m3_image.c`／`ra6m3_flash.c`：映像與 Boot Flash backend。
- Boot 預設靜默。App／Transfer 的 SCI7 Log 與資料介面獨立。

[結果與報告](#tool-guides__tool-links)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="uart-device__article_top"></a>

# UART Bootloader 與協定格式

[逐步移植與本介面差異](#porting__porting-profile-ra6m3-uart) · [App 返回 Boot 實作](#app-development__enter-profile-ra6m3-uart)

- [工程與接線](#uart-device__upgrade-ra6m3-uart)
- [Boot Flash 保留與用量](#uart-device__boot-flash-usage-ra6m3-uart)
- [通訊設定](#uart-device__uart-settings)
- [Boot 收包與回覆機制](#uart-device__uart-boot-flow)
- [Protocol Format](#uart-device__uart-protocol)
- [異常、完成與程式對照](#uart-device__uart-completion)

<a id="uart-device__upgrade-ra6m3-uart"></a>

## 工程與接線

| EVM／MCU | 介面 | 工程 | 接線 | 實驗紀錄 |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](#examples__project-catalog) | [EVM 接點](#serial-device__ra6m3-evm-wiring) | [UART](#experiments__ra6m3-uart-update-measurements) |

<a id="uart-device__boot-flash-usage-ra6m3-uart"></a>

## Boot Flash 保留與用量

| 項目 | 數值 |
| --- | --- |
| Boot Flash 用量 | 區段合計：`15,886` bytes<br>位址占用：`16,702`／`65,536` bytes<br>尾端連續餘裕：`48,834` bytes<br>[計算方式](#architecture__boot-flash-usage) |

<a id="uart-device__uart-settings"></a>

## 通訊設定

預設為 115200 baud，8-N-1。這是範例設定。修改時同步 `configuration.xml`、`isp_project_config.h` 與配對映像，再核對 live INFO／metadata。

[IDE 與建置](#serial-device__guide-serial-device-2) · [Tool 操作](#tool-guides__tool-links)。

<a id="uart-device__uart-boot-flow"></a>

## Boot 收包與回覆機制

- RX ISR 僅寫入 bounded ring，queue 滿時丟棄新 byte 並記錄 drop。
- 前景處理 framing／CRC／command 與回覆。
- TX_DATA_EMPTY 不代表資料已送完，pending action 等待 TX_COMPLETE。
- TX 使用有限 deadline 與失敗鎖定，無自動重送 Flash 指令。
- App／Transfer 可提供唯讀 UART diagnostics，區分 Device lifetime 與 Bridge delta。


<div class="flow-start"></div>

### RA6M3 SCI8 framed ISP

```mermaid
flowchart TD
    accTitle: RA6M3 SCI8 framed ISP
    accDescr: RX interrupts enqueue bounded binary data. Foreground validates complete frames and CRC, dispatches commands and confirms TX_COMPLETE before consuming a pending reset. Overflow and failed TX remain observable.
A[SCI8 RX IRQ] --> B[Bounded RX ring]
    B --> C[Foreground complete-frame CRC check]
    C --> D{Request valid?}
    D -->|No| E[Reject or record RX error]
    D -->|Yes| F[Dispatch and encode reply]
    F --> G{Physical TX_COMPLETE?}
    G -->|Yes| H[Release pending action]
    G -->|Failure or deadline| I[Latch TX failure, cancel pending reset]
```

[完整 Flash 更新流程](#architecture__ra6m3-update-flow) · [App ENTER 流程](#app-development__app-enter-boot)。

<a id="uart-device__uart-protocol"></a>

## Protocol Format

完整格式使用 [RL78 共用來源](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol)。RA6M3 不改 command number、payload 定義與既有 CRC 契約。

[Status 與錯誤定義](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes)。

<a id="uart-device__uart-completion"></a>

## 異常、完成與程式對照

END／EOT 成功後，Tool 仍須確認 APP_READY 與 256-byte installed metadata。取消或未知結果不自動重做擦除／END／RUN。

- `src/custom_func.c`：前景 dispatch、timer flags、LED／Log。
- `ra6m3_isp_runtime.c`：角色、framing、pending action。
- `ra6m3_i2c.c`／`ra6m3_uart.c`：資料 bus adapter。
- `ra6m3_image.c`／`ra6m3_flash.c`：映像與 Boot Flash backend。
- Boot 預設靜默。App／Transfer 的 SCI7 Log 與資料介面獨立。

[結果與報告](#tool-guides__tool-links)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader 與協定格式

[逐步移植與本介面差異](#porting__porting-profile-ra6m3-xmodem) · [App 返回 Boot 實作](#app-development__enter-profile-ra6m3-xmodem)

- [工程與接線](#xmodem-device__upgrade-ra6m3-xmodem)
- [Boot Flash 保留與用量](#xmodem-device__boot-flash-usage-ra6m3-xmodem)
- [通訊設定](#xmodem-device__xmodem-settings)
- [Boot 收包與回覆機制](#xmodem-device__xmodem-boot-flow)
- [Protocol Format](#xmodem-device__xmodem-protocol)
- [異常、完成與程式對照](#xmodem-device__xmodem-completion)

<a id="xmodem-device__upgrade-ra6m3-xmodem"></a>

## 工程與接線

| EVM／MCU | 介面 | 工程 | 接線 | 實驗紀錄 |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](#examples__project-catalog) | [EVM 接點](#serial-device__ra6m3-evm-wiring) | [Xmodem](#experiments__ra6m3-xmodem-update-measurements) |

<a id="xmodem-device__boot-flash-usage-ra6m3-xmodem"></a>

## Boot Flash 保留與用量

| 項目 | 數值 |
| --- | --- |
| Boot Flash 用量 | 區段合計：`17,586` bytes<br>位址占用：`18,402`／`65,536` bytes<br>尾端連續餘裕：`47,134` bytes<br>[計算方式](#architecture__boot-flash-usage) |

<a id="xmodem-device__xmodem-settings"></a>

## 通訊設定

預設為 115200 baud，8-N-1，XMODEM-CRC128。這是範例設定。修改時同步 `configuration.xml`、`isp_project_config.h` 與配對映像，再核對 live INFO／metadata。

[IDE 與建置](#serial-device__guide-serial-device-2) · [Tool 操作](#tool-guides__tool-links)。

<a id="xmodem-device__xmodem-boot-flow"></a>

## Boot 收包與回覆機制

- Control 保留 framed ISP。Data 使用現有 128-byte Xmodem blocks、CRC16 與 EOT／ACK。
- Boot 將有效資料交給 128-byte Flash page adapter，END／EOT 仍驗證整份 App CRC32。
- App／Transfer 的 command `0x24` 使用 RAM sink，不擦寫 Flash。
- Control-TX 失敗會清除 streaming 與 pending reset，避免遺留重置動作。


<div class="flow-start"></div>

### RA6M3 XMODEM-CRC128 data path

```mermaid
flowchart TD
    accTitle: RA6M3 XMODEM-CRC128 data path
    accDescr: Framed control starts a CRC128 stream. Valid blocks feed the Boot page writer or the App/Transfer RAM sink; invalid or duplicate blocks follow existing CRC128 rules. A failed control TX clears streaming and pending reset.
A[Framed control selects stream] --> B[Receive CRC128 block]
    B --> C{Block CRC and sequence valid?}
    C -->|No| D[Reject according to CRC128 rules]
    C -->|Yes| E{Role}
    E -->|Boot| F[Ordered page writer and Flash]
    E -->|App or Transfer| G[RAM diagnostic sink]
    F --> H[ACK or final EOT validation]
    G --> H
    H --> I{Control TX complete?}
    I -->|No| J[Clear streaming and pending reset]
    I -->|Yes| K[Continue or complete stream]
```

[完整 Flash 更新流程](#architecture__ra6m3-update-flow) · [App ENTER 流程](#app-development__app-enter-boot)。

<a id="xmodem-device__xmodem-protocol"></a>

## Protocol Format

完整格式使用 [RL78 共用來源](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)。RA6M3 不改 command number、payload 定義與既有 CRC 契約。

[Status 與錯誤定義](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes)。

<a id="xmodem-device__xmodem-completion"></a>

## 異常、完成與程式對照

END／EOT 成功後，Tool 仍須確認 APP_READY 與 256-byte installed metadata。取消或未知結果不自動重做擦除／END／RUN。

- `src/custom_func.c`：前景 dispatch、timer flags、LED／Log。
- `ra6m3_isp_runtime.c`：角色、framing、pending action。
- `ra6m3_i2c.c`／`ra6m3_uart.c`：資料 bus adapter。
- `ra6m3_image.c`／`ra6m3_flash.c`：映像與 Boot Flash backend。
- Boot 預設靜默。App／Transfer 的 SCI7 Log 與資料介面獨立。

[結果與報告](#tool-guides__tool-links)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="app-development__article_top"></a>

# App Metadata 與 IRQ

[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [App 設定與產物](#app-development__app-settings)
- [新增 IRQ 與向量驗證](#app-development__app-vectors)
- [App 命令與返回 Boot](#app-development__app-enter-boot)

<a id="app-development__app-settings"></a>

## App 設定與產物

- 在所選 App 的 `app_image_config.h` 編輯版本與更新政策。
- `isp_project_config.h` 與 FSP 設定共同決定資料介面，須與配對 Boot 一致。
- `package_image.ps1` 為 IDE 建置 hook，從真實 ELF 產生 Metadata、完整 CRC 與更新 BIN。
- App HEX／BIN 僅涵蓋 App 區域。App-only 建置不修改配對 Boot。
- [逐 byte 欄位與位址換算](#reference__ra6m3-metadata)。

<a id="app-development__app-vectors"></a>

## 新增 IRQ 與向量驗證

1. 在 App `configuration.xml` 設定 FSP 周邊與 IRQ callback。
2. Generate Project Content 後檢查 `ra_gen/vector_data.*` 與 `hal_data.*`。
3. 保留 112-entry A3V1 table 與 512-byte alignment。
4. 建置後檢查 entry prefix、descriptor 與全部 vectors。

有效 handler 必須為 App 程式區內的 Thumb address，不能指向 Metadata、RAM、FF gap 或 CRC trailer。未使用的 ICU entries 為零。Boot 執行 Code Flash PE 時使用自己的 RAM IRQ closure。

<a id="app-development__app-enter-boot"></a>

[依型號與介面查看實際 App 返回程式](#app-development__profile-enter-paths)

## App 命令與返回 Boot

INFO／metadata readback 回傳目前安裝映像。ENTER 的重置動作只在完整實體回覆成功後執行。回覆失敗、逾時或被放棄時，取消 pending reset。

1. `src/custom_func.c` 的 `loop()` 持續呼叫 `IspProjectPoll()`，處理資料介面的命令。
2. App 收到有效 ENTER 後先回覆。UART／Xmodem 確認完整傳送，I2C 確認完整 READY 回覆及最後 NACK／STOP。
3. 回覆完成後，`PerformAction()` 才呼叫 `Ra6m3RequestReset(RA6M3_RESET_ENTER)`，寫入一次性 cookie 並執行軟體重置。
4. Boot 的 `Ra6m3TakeBootRequest()` 核對 cookie、反向值與軟體重置來源，消費返回要求並停留於更新服務。

- `src/hal/isp/ra6m3_isp_runtime.c` 擁有命令與回覆完成的動作閘門。
- `src/hal/device/ra6m3_handoff.c` 擁有 cookie、重置與 App 交接。
- 保留 RAM 為 `0x2007FFE0..0x2007FFFF`，不納入 stack／data 配置。
- ENTER 不擦寫 App Flash。UART Log 的 z/Z／x/X 是正常重置，與 ENTER 的停留要求分開。
- Tool 確認同一目標已進入 Boot 後才開放更新。回覆不明時的唯讀確認見[共用操作流程](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)。

App 也保留 PING／ECHO／counters。Xmodem App 的診斷串流使用 RAM sink，不寫入 Flash。下圖集中於 INFO 與 ENTER 交接路徑。

完整命令與 Status 見 [共用協定來源](#protocols__article_top)。


<div class="flow-start"></div>

### RA6M3 App ENTER and one-shot Boot request

```mermaid
flowchart TD
    accTitle: RA6M3 App ENTER and one-shot Boot request
    accDescr: The App verifies its Boot-supplied entry marker and image, serves read-only commands, and resets into resident Boot only after completing the ENTER acknowledgement. Abandoned replies cancel the pending reset.
A[Boot-supplied marker and App reset entry] --> B[Check marker and installed image]
    B --> C[Initialize data link and foreground loop]
    C --> D{CRC-valid command}
    D -->|INFO or readback| E[Return live state and metadata]
    D -->|ENTER| F[Prepare acknowledgement]
    F --> G{Complete physical reply confirmed?}
    G -->|No| H[Cancel pending reset]
    G -->|Yes| I[Write one-shot ENTER cookie]
    I --> J[Software reset, Boot waits for update]
```

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="app-development__profile-enter-paths"></a>

### 各型號與介面的 App 返回程式

以下列出實際 App 前景服務、回覆條件與配對 Boot 的消費位置。這些程式需連同原有 parser、driver、timer、metadata、IRQ 與保留 RAM 契約留下。

<a id="app-development__enter-profile-ra6m3-i2c"></a>

#### RA6M3 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](#porting__porting-profile-ra6m3-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="app-development__enter-profile-ra6m3-uart"></a>

#### RA6M3 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](#porting__porting-profile-ra6m3-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="app-development__enter-profile-ra6m3-xmodem"></a>

#### RA6M3 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](#porting__porting-profile-ra6m3-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<!-- PROFILE_ENTER_PATHS_END -->


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="serial-device__article_top"></a>

# 串列工程、EVM 與接線

[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [EK-RA6M3 接線速查](#serial-device__ra6m3-evm-wiring)
- [J-Link、J15 與 J16](#serial-device__ra6m3-debug-boot)
- [配置與資料來源](#serial-device__guide-serial-device-1)
- [e² studio 建置與產物](#serial-device__guide-serial-device-2)

<a id="serial-device__ra6m3-evm-wiring"></a>

## EK-RA6M3 接線速查

EVM：**EK-RA6M3 v1**。MCU：**R7FA6M3AH3CFC，LQFP176**。資料線接 MCU Host Bridge，SCI7 Log 另接 USB-UART。

| 用途 | MCU 訊號 | EVM 接點 |
| --- | --- | --- |
| UART／Xmodem TX | SCI8／P105 | PMOD2 J25-2 |
| UART／Xmodem RX | SCI8／P104 | PMOD2 J25-3 |
| I2C SCL | IIC2／P512 | J24-10 |
| I2C SDA | IIC2／P511 | J24-9 |
| Log TX | SCI7／P613 | J23-2 |
| Log RX | SCI7／P614 | J23-1 |
| 共地 | GND | 例如 J25-5／J25-11 |
| LED1 | P403，active-high | 藍色 LED，E27 保持連通 |

- UART TX 接對端 RX，RX 接對端 TX。
- I/O 使用相容的 3.3 V 訊號，各裝置共地。
- I2C 的 R11／R41 為 1.5 kΩ 上拉至 3.3 V。其他模組的上拉須一併評估。
- PMOD／mikroBUS／shield 的共享腳位須避免其他輸出占用。
- Tool 文件中的 Device UART0 Log，在此對應 SCI7。SCI8 通道號不等於 Bridge port 編號。

來源：[EK-RA6M3 v1 手冊](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual)，connector tables 與 schematics。

<a id="serial-device__ra6m3-debug-boot"></a>

## J-Link、J15 與 J16

- J10 DEBUG USB 提供版載 SEGGER J-Link。下載／除錯介面選 SWD。
- J8 使用 1–2，J9 開路，J29 四組保持接上。
- J16 開路時從使用者 Flash 啟動，適用此套 Boot／App。
- J16 短路後重置會進入 MCU ROM SCI／USB loader。
- P201／MD 保留為硬體 boot-mode strap，不設為 GPIO 輸出。
- J15 預設 1–2，負責 USB FS 電源路徑。
- SCI7 Log 從 J23 引出，與 J-Link debug USB 分開。

<a id="serial-device__guide-serial-device-1"></a>

## 配置與資料來源

| 可編輯輸入 | 作用 |
| --- | --- |
| `configuration.xml` | FSP Stack／Pins／Clock |
| `src/isp_project_config.h` | bus rate、I2C address、Log enable |
| `src/app_image_config.h` | App version、build、version policy |
| `src/custom_func.c/.h` | hardware_init／loop、timer flags、LED／Log |
| `src/hal/` | ISP、bus、image、Flash adapters |

預設 24-MHz crystal、PLL 240 MHz、CPU／PCLKA／PCLKD 120 MHz、PCLKB／FCLK 60 MHz。GPT0 每 1 ms 計數並舉旗標，前景執行 LED／Log。

<a id="serial-device__guide-serial-device-2"></a>

## e² studio 建置與產物

1. 以 Existing Projects into Workspace 匯入所選工程。
2. 確認 R7FA6M3AH3CFC、FSP 6.7.0 與 LLVM22.1.0。
3. 在 `configuration.xml` 檢視 Stack、Pins 與 Clock。
4. 修改 FSP 設定後執行 Generate Project Content。
5. 執行 Project → Build Project。

- `Debug/*.elf`：J-Link 下載與除錯。
- `Debug/*.hex`：該角色的 programmer 映像。
- App `Debug/*_update.bin`：ISP 更新映像。
- App `test_bins/auto/`：保留真實程式的 64／128／256／512／1024／1952-KiB 測試映像。
- 一般建置檢查既有 FSP 產物，不自動重設使用者設定。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="porting__article_top"></a>

# Boot／App 移植與 Flash

- [移植起步路徑](#porting__porting-start)
- [Flash 與 RAM 執行](#porting__flash-ram)
- [Startup 與使用者入口](#porting__startup-porting)

<a id="porting__porting-start"></a>

## 移植起步路徑

[從配對範例導入自己的應用](#porting__project-integration-walkthrough)

[Boot Flash 分區調整範例](#porting__boot-partition-resize)

1. 從 `Sample_Project_RA6M3_UART_printf` 確認獨立 Log、1-ms GPT0 與 LED。
2. 選擇一組介面的 Transfer，確認二進位收送與 diagnostic counters。
3. 配置配對 Boot／App 的 Flash、RAM、向量與 Metadata 契約。
4. 導入 Flash adapter，檢查所有 busy-time IRQ／helper／constant 的 RAM closure。
5. 以 Boot programmer 映像初次安裝，再由 Tool 更新 App BIN。
6. 依 [實驗紀錄](#experiments__article_top) 分別保存 default／大容量 BIN、重啟與錯誤情境的證據。

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="porting__project-integration-walkthrough"></a>

## 從配對範例導入自己的應用

[依型號與介面選擇工程及保留程式](#porting__profile-porting-paths)

本流程沿用所選型號與資料介面的 Boot／App 配對及預設分區。先把應用功能加入 App，再分別調整板卡、介面或分區。

### 工程角色與檔案用途

| 名稱 | 負責工作 | 使用方式 |
| --- | --- | --- |
| Host／Bridge | PC 與 Device 之間的通訊橋接 | 使用既有 Host<br>F24 Host App 與 F24 Device App 是不同工程 |
| Device Transfer | 獨立通訊測試，確認資料接線與收送 | 以 programmer 安裝自己的 HEX<br>不接收 App 更新 BIN、不擦寫 App 區 |
| Device Boot | 上電啟動、驗證 App、接收更新及交接 | 以 programmer 初次安裝 Boot HEX<br>改分區或平台契約時重新安裝 |
| Device App | 自有功能與 ISP 查詢／ENTER 服務 | 由配對工程產生 update BIN<br>由 ISP Tool 更新，保留與 Boot 相同的契約 |
| Metadata／linker | 映像身分、範圍、IRQ 與實際配置位址 | Metadata、生成器、linker、封裝與 Boot 驗證須一致 |

| MCU | 依介面選擇配對與保留服務 |
| --- | --- |
| RA6M3 | [UART](#porting__porting-profile-ra6m3-uart)／[I2C](#porting__porting-profile-ra6m3-i2c)／[Xmodem](#porting__porting-profile-ra6m3-xmodem) |

工程名稱、初始化與前景服務均使用所選介面表的內容。下列八步適用各介面，實際函式、IRQ 與映像設定回查同一張表。

### 逐步操作與通過條件

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 核對 MCU 完整型號、板卡、資料介面與獨立 Log<br>在 e² studio 用 File → Import → Existing Projects into Workspace 匯入各工程，核對 FSP 6.7.0 | Boot 與 App 都是同一 MCU／介面的工程<br>保留原始配對及可恢復映像 |
| 2．先完成原範例 | 依[接線入口](examples.html#example-wiring)接資料與 Log<br>先用 Transfer 檢查，再安裝原 Boot、更新原 App | 原 App 可啟動、回覆 INFO 及進入 Boot<br>操作依[Tool 流程](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 3．加入自有功能 | 把自己的 C／H 檔與相依來源加入 App 工程<br>將應用初始化與週期工作併入既有 `hardware_init()`／`loop()` | 先沿用原分區與硬體<br>不新增第二份 main、startup、vector 或 retarget 實作 |
| 4．保留 ISP 服務 | 依所選介面表的「App 保留服務」，保留初始化、命令解析與回覆完成處理<br>每次前景迴圈都讓命令與回覆動作有機會執行 | App 持續回覆 INFO／metadata，Enter Boot 有效<br>長時間阻塞工作改成分段或旗標驅動 |
| 5．更換板卡與 IRQ | 在本工程的原廠配置輸入修改 clock、pin、timer、資料與 Log 周邊<br>重新生成後檢查實際 callback／IRQ 與手寫 adapter | 初始化時鐘、資料腳位與 metadata 通訊參數一致<br>Timer ISR 保留計數／舉旗標，前景處理工作 |
| 6．建立 App 映像 | 版本／政策在 `app_image_config.h`，IRQ 依平台表設定<br>分區變更另依[逐型號範例](#porting__boot-partition-resize)同步 Boot／App | IDE Rebuild 後檢查 map／ELF 或 MOT、metadata、完整向量及 CRC32<br>使用本次產生的 update BIN |
| 7．安裝與更新 | 契約變更時先以 programmer 裝新 Boot<br>App 已執行時，先 Discover，再 Enter Boot，確認後更新 App | live Boot 與 BIN 的 MCU、介面、分區與 ABI 相符<br>等待 APP_READY 及完整 installed metadata 確認 |
| 8．驗收與恢復 | 依[分區與更新驗收](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks)測試<br>記錄自有功能、冷啟動、返回 Boot 及保護範圍 | 超限／錯配映像被拒絕，Boot 保持可恢復<br>結果不明時保存報告，不自動重送 erase／END |

同型號同板卡只加入一般 App 功能時，步驟 5 可沿用已核對設定。更換 MCU／板卡時，GPIO 能閃爍仍不足以證明 Flash library、RAM／IRQ 交接或更新配置正確。

### App 需要留下哪些程式

| 位置 | 保留內容 | 放入自有功能時 |
| --- | --- | --- |
| `src/custom_func.c` | `hardware_init()` 與 `loop()` 保留所選介面表列出的服務<br>實際初始化與前景函式見[介面配對](#porting__profile-porting-paths) | 保留原先初始化／錯誤處理<br>把自己的工作加入既有服務之後 |
| `src/hal/isp`、`src/hal/image` | 收包、解析、狀態、INFO／ENTER、metadata 與回覆完成閘門 | 保留本介面的實作<br>不只複製一個 poll 呼叫 |
| `src/hal/device`、周邊生成檔 | 所選資料介面、timer、reset、IRQ 與平台交接 | 更換硬體時改本平台 adapter<br>核對生成與手寫來源的實際綁定 |
| image／handoff header、linker／startup | Flash／RAM、entry、metadata、IRQ 與保留要求 | 一般 App 功能先保留原契約<br>容量或平台變更再完整同步 |

- `custom_func.c` 已經有 `hardware_init()`／`loop()`。自有程式若有同名函式，合併其中的應用工作，保留範例的初始化、命令服務及返回處理。
- 保留本介面的 parser、protocol、runtime、driver、timer、metadata 與 handoff 來源，以及專案內的 include／pre/post-build 綁定。
- Flash erase／program 的 owner 是 Boot。App 使用既有查詢與 ENTER 路徑，不把整份 Boot main／Flash 更新流程搬入 App。
- `boot_app_handoff.h` 或平台 handoff 設定、linker、startup、stack 與清除範圍使用同一份保留 RAM 契約。
- 一般 App IRQ 依既有完整轉送契約新增。改 table 結構、分區或交接語意時，再同步 Boot 與驗證器。

### App 為什麼能返回 Boot

**App 必須保留命令服務。** Tool 無法把任意正在執行、沒有 ISP 服務的程式送回 Boot。既有範例已整合處理命令、確認回覆、保存返回要求及 reset 的程式。

完整順序為：接收 ENTER、驗證與準備回覆、確認完整回覆完成、記錄保留 RAM 要求、MCU reset、Boot 消費要求並停留。這不是單純從 App 呼叫 Boot 的某個固定位址。

[實際函式、保留 RAM 與完整回覆條件](#app-development__app-enter-boot)集中說明此機制。移植時先完成一次 INFO → ENTER → Boot INFO 的檢查，再進行 Flash 更新。

### 常見停點與回查位置

| 現象 | 回查位置 | 處理方向 |
| --- | --- | --- |
| App 可執行但不回覆 INFO | 初始化與 `loop()` 的資料服務、資料腳位與通訊設定 | 核對前景服務仍被呼叫<br>獨立 Log 正常不代表資料介面已就緒 |
| INFO 正常但 ENTER 不成功 | ENTER handler、完整回覆閘門、保留 RAM／reset 與 Boot 啟動讀取 | 保存原始錯誤並查 live 狀態<br>不移除回覆完成條件來強行 reset |
| App Rebuild 後仍使用舊映像 | IDE 選取工程、post-build 與實際 BIN 路徑 | 核對本次 ELF／MOT、metadata 版本、CRC32 與載入路徑 |
| 原範例正常，加入應用後異常 | 新增 IRQ、阻塞迴圈、重複 driver／startup、RAM 與 stack | 一次加入一項功能並重新核對 INFO／ENTER<br>保留最後可運行配對 |

---

<!-- PROJECT_INTEGRATION_END -->

<!-- PROFILE_PORTING_PATHS_BEGIN -->
<a id="porting__profile-porting-paths"></a>

## 依型號與介面完成移植

先選下列實際介面，再沿用[八個移植步驟](#porting__project-integration-walkthrough)。步驟 1、4、5、6 使用本介面的工程、服務、IRQ 與封裝設定。

- 在 IDE 開啟所列 Boot／App，先核對預設配對可使用，再加入自己的應用。
- 修改共用分區時，同步所選 Boot／App 的 header、生成器、linker、Flash guard 與封裝。正常 App 功能修改保留配對 Boot。
- Transfer 使用自己的 programmer HEX。它不接受 App 更新 BIN，也不隨 Boot／App 分區搬移。
- 建置使用 CS+ 或 e² studio。表內 `.ps1` 是工程建置設定的本地入口，正常操作從 IDE 執行。

<a id="porting__porting-profile-ra6m3-i2c"></a>

### RA6M3 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_I2C`<br>`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RA6M3_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#porting__boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](#app-development__enter-profile-ra6m3-i2c) |
| 執行與驗收 | [八步導入](#porting__project-integration-walkthrough) → [本介面配置](#i2c-device__article_top) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting__porting-profile-ra6m3-uart"></a>

### RA6M3 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_UART`<br>`Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RA6M3_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#porting__boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](#app-development__enter-profile-ra6m3-uart) |
| 執行與驗收 | [八步導入](#porting__project-integration-walkthrough) → [本介面配置](#uart-device__article_top) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting__porting-profile-ra6m3-xmodem"></a>

### RA6M3 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RA6M3_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#porting__boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](#app-development__enter-profile-ra6m3-xmodem) |
| 執行與驗收 | [八步導入](#porting__project-integration-walkthrough) → [本介面配置](#xmodem-device__article_top) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="porting__boot-partition-resize"></a>

## 調整 Boot Flash 分區

- 以下參數以 UART 參考工程命名。
- 其他介面將後續步驟的工程名稱換成[所選的 Boot／App 配對](#porting__profile-porting-paths)<br>生成器與 IRQ 使用該介面表列的設定。

以下以 EK-RA6M3 v1／R7FA6M3AH3CFC 的 UART Boot／App 為例。I2C、Xmodem 使用同一套分區概念，各工程持有自己的設定。

- 現行 Boot 預留 64 KiB，App 從 `0x10000` 開始。
- 32／128 KiB 是移植設計範例，尚未代表這兩種分區已通過編譯或實板驗證。
- 分區變更需要配對 Boot、App、映像工具及 PC 驗證器同步修改，再以燒錄器安裝新 Boot。
- 完整 App BIN 包含入口、Metadata、descriptor、向量、程式、填充與 CRC32。容量不是單指使用者程式。

### 檔案與設定位置

以下路徑相對於所選 `Sample_Project_RA6M3_ISP_Boot_loader_UART` 及其 `_app` 工程。其他介面替換工程名稱，保留其資料與 Log 配置。

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `src/hal/image/ra6m3_image_layout.h` | Boot／App | `RA6M3_IMAGE_BOOT_SIZE`、`RA6M3_IMAGE_APP_START`<br>容量由保留區起點減去 App 起點 |
| `src/hal/image/image_metadata_profile.c` | Boot／App | 現行陣列內的 App 起點、容量、Boot 預留量是數值常數<br>更新 `g_image_metadata_contract`，App 另更新 `g_app_metadata` |
| `src/image_metadata_config.h` | Boot／App | 核對容量別名與最低映像長度<br>`IMAGE_BOOT_VERSION` 是版本，不能當分區位址替換 |
| `scripts/prepare_linker.ps1` | 各工程本地副本 | Boot Flash 上限、RAM 程式的載入來源上限<br>App header、vector gap、程式區起點與長度 |
| `scripts/package_image.ps1` | App | `Write-AppHex` 基底、App 長度上限、容量測試清單<br>重新封裝 size／CRC32 與 HEX 位址 |
| `scripts/verify_boot_startup.ps1` | Boot | 將 reset／bootstrap 的有效範圍改為新 Boot 上限<br>保留先搬 RAM 再呼叫 FSP 的檢查 |
| `src/hal/flash/ra6m3_flash.c` | Boot | `Ra6m3FlashErase` 的實體區塊數與範圍<br>保留 128-byte writer、FACI 保護及 RAM closure |
| `.cproject`、`makefile.targets` | Boot／App | 核對既有 linker／pre/post-build 綁定<br>`Debug/isp_layout.lld` 是產物，不直接修改 |
| Tool：`firmware/common/isp_ra6m3/ra6m3_image_layout.h`、`src/core/image_vectors.h` | PC 驗證器 | 現行 A3V1 驗證固定 64 KiB 幾何<br>新增可辨識的分區設定及配對檢查，保留現行設定 |

### 兩種分區範例

保留 2 MiB Code Flash、最後 32 KiB 保護區與既有 A3V1 相對偏移。保護區起點固定為 `0x1F8000`。

| 項目 | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| `RA6M3_IMAGE_BOOT_SIZE`／`RA6M3_IMAGE_APP_START` | `0x8000` | `0x20000` |
| App 完整容量 | `0x1F0000`，2,031,616 bytes／1984 KiB | `0x1D8000`，1,933,312 bytes／1888 KiB |
| Metadata／descriptor | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| VTOR 向量／程式起點 | `0x8400`／`0x8600` | `0x20400`／`0x20600` |
| Boot `FLASH_LENGTH` | `0x7BC0` | `0x1FBC0` |
| App `FLASH_START`／`FLASH_LENGTH` | `0x8600`／`0x1EFA00` | `0x20600`／`0x1D7A00` |
| App `FLASH_GAP_START`／長度 | `0x8400`／`0x200` | `0x20400`／`0x200` |
| App `APP_HEADER` 起點／長度 | `0x8000`／`0x400` | `0x20000`／`0x400` |

`FLASH_LENGTH` 是 linker 區域長度，不等於整個 Boot 或 App 容量。現行 FSP Boot 程式區從 `0x440` 開始，因此 Boot 長度為分區上限減 `0x440`。App 程式區則從 App 起點加 `0x600` 開始。

32 KiB 的 header 修改範例：

```c
#define RA6M3_IMAGE_APP_START (0x00008000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00008000UL)
```

128 KiB 的 header 修改範例：

```c
#define RA6M3_IMAGE_APP_START (0x00020000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00020000UL)
```

`RA6M3_IMAGE_APP_CAPACITY` 保留既有相減公式。`RA6M3_IMAGE_FLASH_SIZE`、Metadata offset、RAM cookie 及 FSP 的實體區域定義維持原來的意義。

### 32 KiB 範例的擦除差異

- FSP 的 `num_blocks` 表示實體區塊數，不是 ISP 邏輯範圍的大小。
- `0x00000–0x0FFFF` 的實體區塊為 8 KiB，`0x10000` 之後為 32 KiB。
- 保留 ISP 的 32-KiB 邏輯擦除單位時，第一段 `0x8000–0xFFFF` 必須擦除四個 8-KiB 區塊。
- 現行 `Ra6m3FlashErase` 呼叫 `R_FLASH_HP_Erase(..., 1U)`，在 `0x8000` 只擦除 8 KiB。需要修改 backend 的區塊數，不能只修改 header。
- 從 `0x10000` 開始，每段 32 KiB 仍對應一個實體區塊。128-KiB Boot 的 App 起點已在此區域。

依據：[FSP Flash HP API](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html)及專案內 `ra/fsp/src/bsp/mcu/ra6m3/bsp_feature.h`。以實際器件幾何為準，不修改 FSP 原廠區域定義來遷就分區。

### IDE 修改、重建與安裝流程

1. 保留原 Boot／App 與恢復映像。由同一介面的獨立工程建立移植版本，列出新的 Boot 上限、App 起點與尾端保護區。
2. 更新兩邊 layout header 與 metadata 陣列。維持 Metadata 的 `+0x100`、descriptor 的 `+0x200`、向量的 `+0x400` 及程式的 `+0x600` 相對偏移。
3. 更新 `prepare_linker.ps1` 的 header／gap／程式區及各項 ASSERT。Boot 的 Flash 上限與 RAM 載入來源上限均使用新分區，不能直接停用檢查。
4. 同步修改 Flash backend、封裝上限、HEX 基底與 test BIN 容量清單。128-KiB 範例不能再保留超過 1888 KiB 的有效容量測試映像。
5. 更新 PC 的 RA6M3 分區識別與向量驗證。現行 GUI 沒有把 64 KiB 改為任意大小的選項，單改韌體會被既有 Tool 拒絕。
6. 在 e² studio 分別選定 Boot、App 專案執行 Rebuild。核對實際 ELF／map、產生的 linker、metadata、完整向量、Boot RAM closure 及 CRC32。
7. 以板載 J-Link 或適用燒錄器安裝新的 Boot，再使用配對 Tool／App BIN 更新。App-only build 仍須保留已建立的新 Boot，不能拿舊 Boot 的保護清單作為配對證據。

驗收項目見[分區變更驗收](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks)。另確認 32-KiB 範例的第一段四區塊擦除，以及 `0x10000` 邊界兩側的連續寫入。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="porting__flash-ram"></a>

## Flash 與 RAM 執行

- FSP Flash HP 擁有 Code Flash PE chain，Boot adapter 提供範圍與順序檢查。
- START 僅驗證／建立 session。每個 32-KiB App block 在第一次 WRITE 才擦除。
- 既有 4-byte 寫入介面由 page writer 合併為 128 bytes，最後不足頁補 FF。
- Flash 錯誤鎖定 session，不自動重試可能已執行的寫入。
- busy-time SCI／IIC／GPT、callbacks、相關 constants 與 helper 必須可在 RAM 執行。
- SRAM 執行程式尾端保留至少 12 個已初始化 bytes，並檢查實際 ELF。
- [固定區域與尾端保護](#reference__ra6m3-memory-map)。

<a id="porting__startup-porting"></a>

## Startup 與使用者入口

- 保留 FSP startup、warm-start、clock 與 reset-source 邏輯。
- 使用 BSP soft-reset clock 設定，不以 `BSP_CFG_SKIP_INIT` 略過必要初始化。
- RAM cookie 排除於 stack／BSS／data 初始化，並驗證 reset source。
- 保留 `hardware_init()`／`loop()`／`tmr_1ms_IRQ()`／`SendChar()`。
- Timer ISR 計數與舉旗標，前景進行 LED、Log 與 ISP dispatch。
- FSP 重產生後檢查資料／Log pin、IRQ binding 與 linker。
- 一般建置不重設 FSP 設定。

[RAM cookie 與 Cortex-M 交接流程](#architecture__boot-app-handoff)。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="porting__flash-library-workshop"></a>

## 自訂協定：Flash library 與 IDE 實作路徑

本路徑適用已有自訂 Host 與量產通訊協定，只需要建立 Renesas Boot／App、導入 Flash library 及安排交接的工程。

- 不需要本套範例的 Metadata、ISP Tool、INFO、ENTER 或更新封包。
- 保留的是 CPU startup、Flash 驅動、RAM 執行、中斷與交接所需的平台機制。
- 下列位址沿用目前串列範例的保守分區。空出的 Metadata／descriptor 區可填 `0xFF`，不把那些欄位當作啟動條件。
- 這是新建工程的操作與設計範例。現有範例的板端結果不代表新工程、自訂協定或新分區也已完成板端驗收。

### 閱讀順序與交付物

1. 先完成本節的共同流程，再選型號詳細頁的 IDE、library 與交接步驟。
2. 建立獨立 `Boot` 與 `App` 工程，以及共同的 `boot_layout.h`。
3. 完成 Flash 與交接後，才接入自訂協定 adapter。
4. 產出 Boot 安裝 HEX／MOT／ELF、App 安裝映像及固定範圍 raw BIN。
5. 依共同驗收順序，在自己的板卡與 Host 驗證。

### 共同步驟 1：固定記憶體契約

以下範圍使用半開區間：起點包含、終點不包含。`APP_LIMIT` 之後與 `APP_BASE` 之前都不可被更新擦寫。

| 型號 | `APP_BASE` | `APP_LIMIT` | erase／program 單位 | 教學 App 入口／向量 |
| --- | --- | --- | --- | --- |
| F13 | `0x02000` | `0x1FC00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| F24 | `0x02000` | `0x3FC00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G16 | `0x02000` | `0x07C00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G22 | `0x02000` | `0x0F800` | `2048`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| RH850/F1KM-S1 | `0x10000` | `0x100000` | App `32768`／`256` 位元組 | entry `0x10000`<br>EBASE `0x10200`<br>INTBP `0x10400` |
| RA6M3 | `0x10000` | `0x1F8000` | App `32768`／`128` 位元組 | vectors `0x10400`<br>code `0x10600` |

1. 將所選列的 `APP_BASE`、`APP_LIMIT`、erase／program 單位寫入 `boot_layout.h`。Boot 與 App 都包含此檔。
2. 在 linker 設定相同位址與長度。原始碼常數不會自動移動 linker section。
3. 保留型號步驟指定的 IRQ、library 與交接 RAM。兩份 startup 都不能清除交接區。
4. 檢查 map：Boot 的最高載入位址小於 `APP_BASE`，App 的最低／最高載入位址都在自己的範圍。
5. 若更改分區，先完成[分區修改與限制](#porting__boot-partition-resize)，再繼續本流程。

### 共同步驟 2：建立不依賴範例協定的工程

1. 依型號步驟建立兩個 IDE 工程，選相同 MCU、compiler、clock 與板卡。
2. 先讓兩份一般工程分別完成 GPIO、timer 與獨立 Log。ISR 只計數／舉旗標，工作放在前景迴圈。
3. 將 App 搬到表列的位址，再加入型號步驟指定的 startup／IRQ／handoff 機制。先用 programmer 同時安裝 Boot 與 App，證明交接正常。
4. 將 Flash library 與 adapter 加入 Boot。一般 App 只加入返回要求與 reset，不需要帶入整份 Flash library。
5. 不加入範例的 `hal/isp` parser、`image_metadata.c`、`image_metadata_profile.c` 或產生 update BIN 的 pre/post-build。
6. Flash adapter 中若包含 `user_def.h` 或 image header，將其 geometry 依賴改為 `boot_layout.h` 的同值常數。保留範圍檢查與原廠型別。
7. 不移除 IDE 正常需要的 vendor startup、section copy、option 位元組、BSP 或 Flash library source。重新產生周邊後核對只有一份 vector／callback 實作。

### 共同步驟 3：固定長度 raw BIN 與啟動判斷

本教學提供一種不含範例 Metadata 的具體配置：整個 App 範圍填滿，最後四個 位元組 存放 little-endian CRC32。既有產品可由自己的完整性格式取代這個配置。

1. 將 App linker 的可用結束位址設為 `APP_LIMIT - 4`，保留尾端 checksum。
2. 從 App HEX／MOT／ELF 取出 `[APP_BASE, APP_LIMIT - 4)` 的位址資料。未使用的洞填 `0xFF`，不得用整個 programmer 檔當作 raw 位元組。
3. CRC32 使用 reflected polynomial `0xEDB88320`、initial `0xFFFFFFFF`、final XOR `0xFFFFFFFF`，範圍不含最後四個 位元組。
4. 在 BIN 尾端附加這個 checksum，總長度必須剛好等於 `APP_LIMIT - APP_BASE`。Host 與 Boot 都驗證相同範圍。
5. 供 programmer 首次安裝的 App HEX／MOT 也要在 `APP_LIMIT - 4` 放入同一個 checksum。僅安裝沒有此 footer 的一般 App 輸出，會被此教學 Boot 的啟動檢查拒絕。
6. Boot 上電先檢查入口／向量合法，再用 Flash 內容重算 checksum。全空白、錯誤入口或 checksum 不符都停留 Boot。
7. 新更新先擦除 App 第一個 block，使舊入口失效，再依序完成其餘擦寫。所有頁面與整體 checksum 正確才允許啟動。

這種單一 App 區配置提供更新失敗後回到 Boot 的恢復能力，不提供舊 App 回滾或密碼學驗證。CRC 也不等於韌體來源認證。

### 共同步驟 4：接入自訂協定的唯一邊界

自訂協定 adapter 負責下列四種事件。事件名稱是教學中的軟體邊界，不是要求修改既有 wire command。

| 事件 | Boot 的完整平台動作 | 回覆時機 |
| --- | --- | --- |
| begin | 檢查更新長度及目標範圍<br>初始化 library<br>拒絕忙碌或錯配狀態 | 尚未擦寫時可拒絕<br>成功後才接受資料 |
| data | 將資料放入 RAM buffer<br>先擦除該 block，再寫入完整 program 單位<br>readback 比較 | 寫入及 readback 完成後 |
| finish | 補齊最後 program 單位<br>核對全部長度與 Flash checksum<br>回到 read mode | 全部檢查完成後 |
| return | App 先結束資料收送及回覆<br>記錄一次性 Boot request，再 reset | 完整回覆離開周邊後才 reset |

- 每次呼叫先檢查 `address >= APP_BASE`、`length <= APP_LIMIT - address` 與 alignment，先檢查 address 上限再做減法，避免整數溢位。
- buffer 的生命週期涵蓋整個 library 呼叫。尾頁先填 `0xFF`，每個實體 program 單位只寫一次。
- Flash busy 時的收包／回覆策略依型號步驟處理。不能假定原本在其他平台可連續 streaming 的協定，在此平台也不會丟資料。
- library 回傳失敗、取消或逾時後不自動重複 erase／write。保留原始狀態，確認 read mode 與實際範圍後，由既有協定決定恢復。

### 共同步驟 5：App 自己使用 Flash 時

一般韌體更新由 Boot 寫 App。若 App 另需儲存參數，不能直接把 Boot 的 App 擦除 API 用來寫目前正在執行的程式區。

1. 在自己的 linker 契約另保留完整 erase block，從 App 可用容量扣除。
2. 優先依器件能力選擇 Data Flash。Code Flash 與 Data Flash API、單位、BGO 與讀取限制不同。
3. 若使用 Code Flash，依本型號相同的 RAM／IRQ／busy 規則建立另一個限定範圍 adapter，禁止擦除執行中的 App 與 Boot。
4. 同一時間只能有一個 Flash owner。先完成參數寫入或更新，再交接 library。不能從 ISR 或兩個 task 同時呼叫。

### 驗收與失敗時的檢查順序

1. 在 IDE 的 map 檢查分區、startup、RAM copy、stack、交接 RAM 及 IRQ，先不要執行 Flash。
2. 用 programmer 安裝 Boot＋App，關閉 debug session，斷電重啟。確認真正由 Boot 進入 App，以及 timer／資料／Log 中斷均正確。
3. 用自己的 Host 只送 discovery／狀態與 return，確認 App 完整回覆後回到 Boot。沒有 return 服務時，以硬體 recovery 條件進入 Boot。
4. 先在 App 最後一個允許 block 測試 erase、blank check、單頁 program 與 readback，不使用 Boot 或 option 區做測試。
5. 更新小映像，再更新最大映像。比對 Host 原資料、Flash readback 與完整 checksum，不能只看收到 ACK。
6. 在更新中斷電／取消後，上電應停在 Boot。測試第一／最後頁、錯位址、超限、重複頁、缺頁及錯 checksum。
7. library 初始化失敗先核對 MCU、clock、voltage、library Type 與工作 RAM。擦寫後無法執行先核對 read mode、向量、stack、入口與實際下載檔。

若使用 CS+ Debug 安裝 RL78，保留表列尾端區域給 debug monitor。需要使用尾端容量時，依分區章節改用 RFP 的正式安裝路徑，不能只拔掉 debugger。

<a id="porting__flash-only-ra6m3"></a>

### RA6M3：e² studio、FSP Flash HP 與交接逐步配置

[先完成共同流程與驗收設定](#porting__flash-library-workshop)

板卡為 EK-RA6M3，器件 `R7FA6M3AH3CFC`，使用專案配置相符的 FSP `6.7.0` 與 LLVM22.1.0。

#### 1．建立 e² studio Boot／App

1. 選 `File → New → Renesas C/C++ Project → Renesas RA`，分別建立獨立 Boot 與 App，選 EK-RA6M3／`R7FA6M3AH3CFC`、FSP `6.7.0`、LLVM22.1.0 與 bare-metal。
2. 開啟 `configuration.xml`，先設定 clocks、GPIO、SCI Log 與 GPT tick，再 `Generate Project Content`。確認 MCU／board package 與 FSP 版本都能解析。
3. 於 Stacks 選 `New Stack → Storage → Flash (r_flash_hp)`，instance 命名 `g_flash`。啟用 Code Flash Programming，停用 Data Flash Programming 及 Data Flash Background Operation。
4. 再次生成後核對 `hal_data.h` 的 `g_flash_ctrl`／`g_flash_cfg` 與 `ra_cfg/fsp_cfg/r_flash_hp_cfg.h` 的 Code Flash enable。一般 App 不需更新 Flash 時可不加入此 stack。
5. 由 Project Properties → C/C++ Build → Settings 的 linker 設定選本工程的 linker script。保留 FSP `script/fsp.lld` 的 section／copy table 結構，以本地受控 script 設定位址，不直接手改下一次生成會覆蓋的檔案。
6. Boot FLASH 範圍為 `[0, 0x10000)`。App 保留 `[0x10000, 0x10400)` 的洞、vectors 從 `0x10400`、code 從 `0x10600`，最後四 位元組 checksum 位於 `0x1F7FFC`。
7. SRAM origin `0x1FFE0000`，供一般 sections／stack 使用的上限 `0x2007FFE0`，其後 `32` 位元組 是交接區。核對 linker 的 RAM length `0x9FFE0`。
8. App 的 vector 區保留 `112` words，前 `16` 為 core vectors，其後 `96` 為 ICU slots。FSP 的 vector／ELC event table 與 App 自己的生成設定必須一致。

在受控 linker 設定加入下列值，並保留 FSP 的固定 vectors／options：

```text
Boot:
  FLASH_START = 0x440;
  FLASH_LENGTH = 0xFBC0;
App:
  FLASH_START = 0x10600;
  FLASH_LENGTH = 0x1E79FC;
  FLASH_GAP_START = 0x10400;
  FLASH_GAP_LENGTH = 0x200;
Both:
  RAM_START = 0x1FFE0000;
  RAM_LENGTH = 0x9FFE0;
```

Boot 的低位址固定 vectors／options 由 FSP 保留。App 將 `.fixed_vectors` 接 `.application_vectors` 放入 `FLASH_GAP`，總長 `448` 位元組，再補到 `512` 位元組。將 `__flash_readonly_gap$$` 內的 BSP 初始化表改放 `FLASH`，不能占用此向量區。

App 不加入 `image_metadata_profile.c`，也不需要 `.app_prefix`、`.app_metadata`、`.app_descriptor` 或原映像 descriptor 驗證。保留標準 `Reset_Handler`、FSP core／ICU vectors 與 App-entry cookie 的 startup 檢查。
9. 用 `Build Project` 建置所選工程。於 `Run → Debug Configurations` 核對 Project 與 C/C++ Application 指向該工程的本次 ELF，避免下載另一工程的舊 ELF。

[現有 Boot 的 linker 配置參照](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/scripts/prepare_linker.ps1)展示 RAM sections 與邊界 assertions。自訂工程需要其中的平台配置，不需要範例 Metadata header／descriptor section 或其封裝指令。

#### 2．Flash HP 初始化、擦除與寫入

1. 以 [FSP Flash HP 文件](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html)核對 API。使用 RA6M3 器件的 FCLK 規格，現有 adapter 要求 `20..60 MHz`，不能以其他 RA 的最低時鐘直接套用。
2. 呼叫 `R_FLASH_HP_Open(&g_flash_ctrl, &g_flash_cfg)`，檢查 `FSP_SUCCESS`。Data Flash BGO 必須保持停用，本流程 Code Flash 操作為 blocking。
3. Boot 的 Code Flash P/E driver、busy-time helper、constants 與必要 IRQ closure 都在 RAM。FSP 使用 `.ram_from_flash`／`.ram_code_from_flash`，保留 startup copy table 及 linker placement。
4. 若 Flash busy 期間繼續收 I2C／SCI 或 timer，中斷本體、所有被呼叫函式及資料也都必須在 RAM，並將 VTOR 指到對齊 `512` 位元組 的 RAM vector table。
5. 以[完整 Flash adapter](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/flash/ra6m3_flash.c)的 `Ra6m3FlashInit()` 檢查 RAM vector 範圍。只把 API 名稱標成 RAM，仍不足以保證整個 IRQ 呼叫鏈安全。
6. 擦除 App 第一個 block：`R_FLASH_HP_Erase(&g_flash_ctrl, 0x10000U, 1U)`。count `1` 是一個 `32 KiB` block，不是一個 byte。
7. 寫入使用 `R_FLASH_HP_Write(&g_flash_ctrl, source, destination, 128U)`。source 為四 位元組 對齊、整段有效的 RAM buffer，destination 為 `128` 位元組 對齊位址。
8. 一個 `128` 位元組 實體單位只寫一次。資料小於此單位時先累積到 RAM page，完成或最後一頁才補 `0xFF` 後寫入，避免重複寫同頁產生 Flash error。
9. API 成功及 read mode 恢復後執行 readback。完成全部資料再算整體 checksum。使用完畢並確認 idle 後才 `R_FLASH_HP_Close()`。
10. 正式更新驗收需以 standalone 執行。先 Terminate debug session，再重新斷電啟動，不能以 debugger 正在停住 CPU 的結果判斷 Host streaming。

#### 3．Boot→App 與可選 App→Boot

1. Boot 的 raw image 檢查需確認 MSP 對齊且位於允許 RAM，reset vector 的 Thumb bit 為 `1`，入口與非空白 IRQ handlers 都在 App 範圍。
2. 使用[完整 handoff source](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/device/ra6m3_handoff.c)的 `Ra6m3LaunchApp()` 順序，保留 CPU 清理及 naked assembly branch。
3. 停資料、GPT、Log、SysTick，disable／clear NVIC pending，清除 PendSV／SysTick pending。App 以自己的 FSP startup 重新建立 ICU event links。
4. 更換 MSP 前停用 Boot 的 stack monitor，保留原 source 的 SPMON unlock／disable。PRIMASK 無法阻止錯誤 stack bounds 所產生的 NMI。
5. 建立 App-entry cookie，VTOR 指向 `0x10400`，重設需要的 FPU 狀態。assembly 設定 MSP、CONTROL／BASEPRI／FAULTMASK，最後 branch 到 App reset handler。
6. App 的 return adapter 完整回覆後，在前景呼叫 `Ra6m3RequestReset(RA6M3_RESET_ENTER)`。保留 magic／reason／complement、barrier 與 `NVIC_SystemReset()`，不直接呼叫 Boot main。
7. Boot startup 在一般 BSS 清除前保留並消費此 RAM 要求。`Ra6m3TakeBootRequest()` 核對 software reset／POR，再清除要求與 sticky reset flags，避免重啟後誤留 Boot。
8. 若產品沒有 App return 服務，Boot 仍需提供明確的硬體 recovery 條件，且無效 App 必須保持可更新。這個條件不能由 PC Tool 憑空補上。

[RA6M3 Boot 工程](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART) · [RA6M3 App 工程](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="reference__article_top"></a>

# Flash、Metadata 與 A3V1 參考

- [Flash 與 RAM 配置](#reference__ra6m3-memory-map)
- [Metadata 與 offset decode](#reference__ra6m3-metadata)
- [參考來源](#reference__reference-sources)

<a id="reference__ra6m3-memory-map"></a>

## Flash 與 RAM 配置

| 區域 | 位址／大小 |
| --- | --- |
| Code Flash | `0x00000000–0x001FFFFF`，2 MiB |
| Boot | `0x00000000–0x0000FFFF`，64 KiB |
| App | `0x00010000–0x001F7FFF`，1,998,848 bytes／1952 KiB |
| 尾端保留區 | `0x001F8000–0x001FFFFF`，32 KiB，不由 ISP 擦寫 |
| RAM | `0x1FFE0000–0x2007FFFF`，640 KiB |
| RAM handoff | `0x2007FFE0–0x2007FFFF`，32 bytes |
| App erase／program | 32 KiB／128 bytes |

更新 BIN 最小長度 `0x608`。完整映像 CRC32 位於最後四個 bytes。

<a id="reference__ra6m3-metadata"></a>

## Metadata 與 offset decode

| App BIN offset | 內容 |
| --- | --- |
| `+0x000` | SP／Thumb reset entry，與完整向量前兩項一致 |
| `+0x100..0x1FF` | Metadata format 6，128-byte core＋128-byte reserved FF |
| `+0x200..0x21F` | A3V1 descriptor，八個 LE32 words |
| `+0x400..0x5BF` | 112 vectors，512-byte alignment |
| `+0x600` | 執行程式起點 |

Flash address = `0x10000 + BIN offset`。Metadata 欄位 offset 的基準為 `0x10100`。

- Target ID：`0xA603`。IRQ ABI：`0x31563341`（A3V1）。
- descriptor：`A3V1, 0x400, 112, 0x600, 0x1FFE0000, 0x2007FFE0, 0, 0`。
- [共用逐 byte Metadata 與 UPD1](../slide_boot_loader_for_RL78/reference.html#guide-reference-5)保留欄位定義。
- [CRC 類型與覆蓋範圍](../slide_boot_loader_for_RL78/reference.html#guide-reference-3)保留共用定義。

<a id="reference__reference-sources"></a>

## 參考來源

- [RL78 Bootloader](../slide_boot_loader_for_RL78/)：共用 wire／Metadata／CRC。
- [RH850 Bootloader](../slide_boot_loader_for_RH850/)：平行章節與平台差異對照。
- [EK-RA6M3 v1 使用手冊](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual)：EVM 接線與 boot/debug straps。
- [FSP 6.7.0](https://github.com/renesas/fsp/releases/tag/v6.7.0)：SDK 與 e² studio 相容條件。
- 工程 `ra_gen/pin_data.c`、`hal_data.c` 與 `ra_cfg/`：實際產生的腳位、IRQ、時鐘與 driver 設定。
- 工程 `ra6m3_image_layout.h`、`ra6m3_image_contract.h`：映像固定值與向量驗證。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="experiments__article_top"></a>

# 各介面實驗資料

- [實驗資料與確認範圍](#experiments__experiment-scope)
- [量測條件與來源](#experiments__measurement-method)
- [I2C ISP 實板量測](#experiments__ra6m3-i2c-update-measurements)
- [I2C Custom Transfer 實板紀錄](#experiments__ra6m3-i2c-transfer-measurements)
- [UART ISP 實板量測](#experiments__ra6m3-uart-update-measurements)
- [UART Custom Transfer 實板紀錄](#experiments__ra6m3-uart-transfer-measurements)
- [Xmodem ISP 實板量測](#experiments__ra6m3-xmodem-update-measurements)
- [Xmodem Custom Transfer 實板紀錄](#experiments__ra6m3-xmodem-transfer-measurements)

<a id="experiments__experiment-scope"></a>

## 實驗資料與確認範圍

使用的 EVM：**EK-RA6M3 v1／R7FA6M3AH3CFC**。

工程存在、編譯結果與實板驗證分別判讀。各介面依下列量測表與來源紀錄確認，不由 UART 的結果推定其他介面已驗證。

| 介面 | 更新紀錄 | Transfer 紀錄 |
| --- | --- | --- |
| I2C | [量測表與結果限制](#experiments__ra6m3-i2c-update-measurements) | [獨立 Transfer 紀錄](#experiments__ra6m3-i2c-transfer-measurements) |
| UART | [量測表與結果限制](#experiments__ra6m3-uart-update-measurements) | [獨立 Transfer 紀錄](#experiments__ra6m3-uart-transfer-measurements) |
| Xmodem | [量測表與結果限制](#experiments__ra6m3-xmodem-update-measurements) | [獨立 Transfer 紀錄](#experiments__ra6m3-xmodem-transfer-measurements) |

「—」表示沒有對應數據，不代表 0 ms、更新失敗或該工程未實作。

<a id="experiments__measurement-method"></a>

## 量測條件與來源

- 各介面使用相同欄位：App BIN、Bytes、CRC32、寫入、App 確認、總耗時、量測摘要、來源報告。
- 耗時使用 ms，定義沿用 [RL78](../slide_boot_loader_for_RL78/experiments.html)／[RH850](../slide_boot_loader_for_RH850/experiments.html) 的報告口徑。
- 每筆資料須有 EVM／MCU、Tool 與韌體版本、Host／Device 設定、映像識別及報告來源。
- default BIN 與各尺寸測試 BIN 分列。Transfer 與實際 Flash 更新分列。
- COMPLETE／WARNING／FAIL／CANCELED 與 counters 保留原報告語意。
- 無對應實板證據時不以 baud、BIN 大小或模型時間推算量測值。

<a id="experiments__ra6m3-i2c-update-measurements"></a>

## I2C ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 正式 App | 23,044 | 0x284BD661 | 39,533 | 1,977 | 42,651 | [摘要](data/ra6m3_i2c_23044b.html)<br>PASS | [JSON](data/ra6m3_i2c_23044b.json) |
| 64 KiB | 65,536 | 0xE7ABD0FE | 112,521 | 2,005 | 115,747 | [摘要](data/ra6m3_i2c_65536b.html)<br>PASS | [JSON](data/ra6m3_i2c_65536b.json) |
| 128 KiB | 131,072 | 0x36E3855F | 224,891 | 2,519 | 228,633 | [摘要](data/ra6m3_i2c_131072b.html)<br>PASS | [JSON](data/ra6m3_i2c_131072b.json) |
| 256 KiB | 262,144 | 0xA909CBC4 | 450,022 | 3,586 | 454,879 | [摘要](data/ra6m3_i2c_262144b.html)<br>PASS | [JSON](data/ra6m3_i2c_262144b.json) |
| 512 KiB | 524,288 | 0x7963D4E3 | 903,792 | 5,590 | 910,873 | [摘要](data/ra6m3_i2c_524288b.html)<br>PASS | [JSON](data/ra6m3_i2c_524288b.json) |
| 1024 KiB | 1,048,576 | 0x24872AF6 | 1,802,289 | 7,064 | 1,811,183 | [摘要](data/ra6m3_i2c_1048576b.html)<br>PASS | [JSON](data/ra6m3_i2c_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xF9B89CBA | 3,446,398 | 6,999 | 3,455,777 | [摘要](data/ra6m3_i2c_1998848b.html)<br>PASS | [JSON](data/ra6m3_i2c_1998848b.json) |

[工程與接線](#i2c-device__upgrade-ra6m3-i2c).

- 條件：EK-RA6M3 v1、IIC2、100 kHz、7-bit 位址 `0x20`。
- 正式 App 與 64／128／256／512／1024／1952 KiB 測試 BIN 均為 PASS。
- 每筆皆確認 END CRC、APP_READY 與完整 256-byte installed metadata。
- 六次 App → Boot 均由單次 ENTER 後的 live Boot 確認。
- Tool `link_retries=0`。Host counter assessment 為 UNAVAILABLE，不代表整體 bus 已證明零錯誤。
- UART 診斷文字的 LOG_DROP 不等於 I2C 二進位封包遺失，也不能用不完整的 trace 推定完整收發計數。
- 耗時依各次更新報告的 `elapsed_ms` 與分階段數值，不使用下一次操作前顯示的前次結果。

<a id="experiments__ra6m3-i2c-transfer-measurements"></a>

## I2C Custom Transfer 實板紀錄

- 三次 PING／96-byte ECHO／counters 測試通過，各次 final live INFO refresh 亦通過。
- Standalone Transfer 不載入 App BIN、不擦寫 Flash。
- [來源紀錄識別與 SHA256](data/ra6m3_i2c_transfer.json)。
- Transfer 的 UART 診斷擷取包含六筆 LOG_DROP 通知，保留此觀察限制。

<a id="experiments__ra6m3-uart-update-measurements"></a>

## UART ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 正式 App | 21,508 | 0x63DEEB13 | 32,247 | 1,897 | 35,240 | [摘要](data/ra6m3_uart_21508b.html)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x27EE7C6D | 98,229 | 1,929 | 101,315 | [摘要](data/ra6m3_uart_65536b.html)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xB56C86BF | 196,474 | 2,425 | 200,091 | [摘要](data/ra6m3_uart_131072b.html)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0xC1B93D70 | 392,838 | 3,498 | 397,576 | [摘要](data/ra6m3_uart_262144b.html)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xDF9C25FC | 785,917 | 5,547 | 792,899 | [摘要](data/ra6m3_uart_524288b.html)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x4B84C660 | 1,572,192 | 6,892 | 1,580,821 | [摘要](data/ra6m3_uart_1048576b.html)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xFC4E4E56 | 2,999,119 | 6,925 | 3,008,372 | [摘要](data/ra6m3_uart_1998848b.html)<br>PASS | [JSON](data/ra6m3_uart_1998848b.json) |

[工程與接線](#uart-device__upgrade-ra6m3-uart).

- 條件：EK-RA6M3 v1、UART ISP、115200／8-N-1。
- 每筆皆確認 END CRC、APP_READY 與完整 256-byte installed metadata。
- 本表各容量均為 PASS，Bridge UART RX errors／drops 均為 0。
- Host counter assessment 為 UNAVAILABLE，不代表整體 bus 已證明零錯誤。
- 診斷文字 LOG_DROP 與二進位 UART RX drops 分開判讀。

先前量測（獨立於上表）：1952 KiB / PASS_WITH_WARNINGS / Bridge RX errors +26。[JSON](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.json) / [HTML](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.html)

<a id="experiments__ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer 實板紀錄

- 三次 PING／96-byte ECHO／counters 測試通過。
- Standalone Transfer 不載入 App BIN、不擦寫 Flash。
- [來源紀錄識別與 SHA256](data/ra6m3_uart_transfer.json)。

<a id="experiments__ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP 實板量測

目前量測設定：`RA6M3_BOOT_LOG_ENABLE=0`。

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 正式 App | 22,532 | 0x457A8D3C | 35,800 | 3,217 | 42,509 | [摘要](data/ra6m3_xmodem_22532b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_22532b_log_off.json) |
| 64 KiB | 65,536 | 0xAFB8AF5F | 53,938 | 1,959 | 58,048 | [摘要](data/ra6m3_xmodem_65536b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b_log_off.json) |
| 128 KiB | 131,072 | 0xEB105964 | 104,673 | 2,472 | 109,344 | [摘要](data/ra6m3_xmodem_131072b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b_log_off.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 210,503 | 3,496 | 216,262 | [摘要](data/ra6m3_xmodem_262144b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b_log_off.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 416,448 | 5,543 | 424,415 | [摘要](data/ra6m3_xmodem_524288b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b_log_off.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 836,341 | 6,904 | 845,956 | [摘要](data/ra6m3_xmodem_1048576b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b_log_off.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,581,809 | 6,936 | 1,592,083 | [摘要](data/ra6m3_xmodem_1998848b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_log_off.json) |

[工程與接線](#xmodem-device__upgrade-ra6m3-xmodem).

- 條件：EK-RA6M3 v1、XMODEM-CRC128、115200／8-N-1。
- 每筆皆確認 END CRC、APP_READY 與完整 256-byte installed metadata。
- 本表各容量均為 PASS，Bridge UART RX errors／drops 均為 0。
- Host counter assessment 為 UNAVAILABLE，不代表整體 bus 已證明零錯誤。
- 診斷文字 LOG_DROP 與二進位 UART RX drops 分開判讀。
- 本表使用 `RA6M3_BOOT_LOG_ENABLE=0`，Boot 開機、START、逐頁與錯誤文字均關閉。
- FACI 指令保護與完整回覆／重置條件保持啟用。
- 正式 App 與容量測試來自各自列出的測試 session，耗時是觀測值。

### Boot 逐頁 Log 開啟的獨立量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 64 KiB | 65,536 | 0xAFB8AF5F | 57,463 | 1,928 | 61,496 | [摘要](data/ra6m3_xmodem_65536b.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b.json) |
| 128 KiB | 131,072 | 0xEB105964 | 115,023 | 2,473 | 119,698 | [摘要](data/ra6m3_xmodem_131072b.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 230,212 | 3,450 | 235,928 | [摘要](data/ra6m3_xmodem_262144b.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 460,513 | 5,435 | 468,374 | [摘要](data/ra6m3_xmodem_524288b.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 922,089 | 6,908 | 931,758 | [摘要](data/ra6m3_xmodem_1048576b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,756,865 | 6,940 | 1,767,140 | [摘要](data/ra6m3_xmodem_1998848b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b.json) |

- 此表包含逐頁文字輸出，與目前關閉 Boot Log 的量測分開判讀。

### 其他已確認更新（未獨立核對 Boot Log 設定）

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1952 KiB | 1,998,848 | 0x83503740 | 3,226,331 | 6,956 | 3,238,491 | [摘要](data/ra6m3_xmodem_1998848b_additional_05bae1ee.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_additional_05bae1ee.json) |

- 1952 KiB / 3,238,491 ms / Tool `link_retries=1`.
- `link_retries` 不能代替 Device XMODEM 重送計數，也不足以確認耗時差異的原因。

先前正式 App 量測：22,532 bytes，21,470 ms，PASS。使用較早、未啟用逐頁 Log 的 Boot，與上表分開判讀。 [JSON](data/ra6m3_xmodem_22532b_previous_default_3e851280.json) / [HTML](data/ra6m3_xmodem_22532b_previous_default_3e851280.html)

<a id="experiments__ra6m3-xmodem-transfer-measurements"></a>

## Xmodem Custom Transfer 實板紀錄

- 三次 PING／96-byte ECHO／counters 測試通過。
- Standalone Transfer 不載入 App BIN、不擦寫 Flash。
- [來源紀錄識別與 SHA256](data/ra6m3_xmodem_transfer.json)。
- 三次 XMODEM-CRC128 RAM sink 串流皆通過。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="tool-guides__article_top"></a>

# Tool 操作與通訊驗證入口

- [Tool 操作的固定位置](#tool-guides__tool-links)

<a id="tool-guides__tool-links"></a>

## Tool 操作的固定位置

Tool 操作由 [Simple Renesas ISP Tool 指南](../slide_simple_renesas_isp_tool/)維護。RA6M3 使用支援 A3V1 的 Tool，PC ↔ MCU Host Bridge 仍使用 Host Link v2。

| 操作目的 | 直接入口 |
| --- | --- |
| 連線、Host probe 與更新順序 | [共用操作](../slide_simple_renesas_isp_tool/operation.html) |
| I2C ISP／Custom Transfer | [I2C 操作](../slide_simple_renesas_isp_tool/i2c.html) |
| UART ISP／Custom Transfer | [UART 操作](../slide_simple_renesas_isp_tool/uart.html) |
| XMODEM-CRC／Xmodem Transfer | [Xmodem 操作](../slide_simple_renesas_isp_tool/xmodem.html) |
| 完成、取消、未知結果與報告 | [結果判讀](../slide_simple_renesas_isp_tool/status-and-reports.html) |
| EVM 接線 | [EK-RA6M3 接點](#serial-device__ra6m3-evm-wiring) |

已安裝 App 時，使用一次 ENTER 並確認 live Boot。END CRC 成功、APP_READY 與全部 256 installed metadata bytes 相符後才代表 App 已確認。未知結果先保留報告，再以唯讀資訊核對。

---

[RA6 Bootloader](#index__article_top) · [章節索引](#index__reader-tasks)


---

[RA6 Bootloader](index.html)

<!-- IDE_SETTINGS_PRINT_BEGIN -->
<a id="ide-settings__ide-settings"></a>

## e² studio／FSP 設定與特殊檔案操作

<a id="ide-settings__ide-ra6m3"></a>

本頁適用 EK-RA6M3、`R7FA6M3AH3CFC`，使用 FSP `6.7.0`。UART、I2C、Xmodem 的 Boot／App／Transfer 各有獨立工程。

## 工具鏈與工程匯入

1. 開啟共用 e² studio。選 **Window → Preferences → Renesas → Renesas Toolchain Integration**，確認 **LLVM Embedded Toolchain for Arm** `22.1.0` 已整合，再按 **Apply and Close**。
2. 選 **File → Import → General → Existing Projects into Workspace → Next**。
3. 在 **Select root directory → Browse** 選工程根目錄，核對 **Projects** 清單中的工程名稱。取消 **Copy projects into workspace**，按 **Finish**。
4. 在 **Project Explorer** 選定工程，按右鍵選 **Build Configurations → Set Active → Debug**。
5. 在同一工程按右鍵選 **Properties → C/C++ Build → Settings**，於上方 **Configuration** 確認 `Debug`。
6. 選 **Toolchain** Tab 核對 LLVM<br>**Tool Settings** 保留既有 Compiler／Linker 節點。原工程的預設工具鏈維持 LLVM。

新建工程時，由 **File → New → Renesas C/C++ Project → Renesas RA** 進入 **Device and Tools Selection**，選 EK-RA6M3、對應器件、FSP `6.7.0`、**LLVM Embedded Toolchain for Arm** 與 `22.1.0`，再選 bare-metal 範本。

<a id="ide-settings__llvm-與獨立-gcc-工程"></a>
<a id="ide-settings__llvm-and-independent-gcc-projects"></a>

## LLVM 預設工具鏈

- e² studio 自 `2025-01` 起以 LLVM 作為 RA 新工程的預設工具鏈。
- 本系列範例沿用原工程建立時的 LLVM 設定，保留既有 FSP、linker、啟動與映像配置。
- FSP `6.7.0` 以 LLVM 作為主要開源工具鏈，仍支援另外整合的 GCC<br>本頁的工程匯入、設定與輸出路徑以既有 LLVM 工程為準。
- 每個 FSP 工程的 `configuration.xml` 與預設 linker 都屬於該工程<br>切換 Debug／Release 不等同於切換 LLVM／GCC。
- Boot 與 App 應選同一組工具鏈的配對工程<br>下載前核對 Debug Configurations 的 Project 與 C/C++ Application。

[e² studio 預設工具鏈變更](https://www.renesas.com/en/document/rln/e-studio-2025-01-release-note)

## FSP 元件、Clock、Pins 與 IRQ

1. 在 Project Explorer 雙擊工程根目錄的 `configuration.xml`，開啟 FSP Configuration editor。
2. 選 **Clocks** Tab，核對外部時脈、PLL、ICLK、PCLK 與 FCLK。此板級配置使用 24 MHz 外部時脈與 120 MHz ICLK。
3. 選 **Stacks** Tab，在 HAL thread 點選現有 stack，於 **Properties** 檢視 instance、channel、rate、callback 與中斷優先度。
4. SCI7 是 Log，SCI8 是 UART／Xmodem ISP data，IIC2 是 I2C data。依所選工程保留對應元件，不將 Log 與 data 合併。
5. Boot 新增 Flash 時，選 **New Stack → Storage → Flash (r_flash_hp)**，instance 使用 `g_flash`<br>於 Properties 啟用 Code Flash Programming，停用 Data Flash Programming 與 Data Flash Background Operation。
6. 選 **Pins** Tab，選中實際引腳，再核對其 peripheral function、方向及衝突提示。
7. IRQ 的 callback 與 priority 在所屬 stack 的 Properties 設定。按 **Generate Project Content**，核對 `ra_gen/vector_data.c`、`vector_data.h` 與 `hal_data.c`。
8. `ra_gen` 是產物。callback 函式實作放在工程手寫來源，後續變更回到 FSP 設定，不只手改 vector table。

## linker、ASM 與建置掛勾

1. 在工程按右鍵選 **Properties → C/C++ Build → Settings → Tool Settings**，展開 **Linker → Source**，核對 **Linker script**。
2. 在 Project Explorer 展開 `script`，開啟工程實際選用的 linker script。文字檔未關聯編輯器時，按右鍵選 **Open With → Text Editor**。
3. 分區的可編輯來源與自動產物見 [RA6 分區範例](flash-partition.html)。LLVM 的 `script/fsp.lld` 引入 `Debug/isp_layout.lld`，後者是建置產物，不直接修改。
4. 同一 Settings 視窗切換 **Build Steps** Tab，核對 pre-build／post-build<br>另外在工程根目錄開啟 `makefile.targets`，核對 linker 準備與封裝相依性。
5. 在 **Tool Settings → Compiler → Includes** 核對 **Include file directories**<br>在同頁的 **Macro Defines** 核對所選角色巨集。
6. `.project` 與 `.cproject` 是 Eclipse 工程設定。一般設定優先由 Properties 修改<br>修改特殊設定檔前核對所選工程並保存，避免另一個開啟中的 IDE 覆寫。
7. 在來源檔案按右鍵選 **Resource Configurations → Exclude from Build** 可核對組態的來源登錄<br>不要將另一套 startup 或重複 vector 實作加入同一工程。

## 輸出、Debug 與獨立執行

1. 在 Project Explorer 選定工程，選 **Project → Build Project**。由 **Window → Show View → Console** 檢查完整結果，並在 Problems view 核對錯誤。
2. 開啟所選工程的 `Debug` 目錄，核對本次 ELF、map、HEX／SREC 及 App update BIN。App update BIN 不能替代 Boot 燒錄映像。
3. 選 **Run → Debug Configurations**，在左側選本工程的 Renesas debug configuration。
4. 在 **Main** Tab 核對 **Project** 與 **C/C++ Application**，使用 **Browse** 指定本次工程的 ELF。
5. 在 **Debugger** Tab 核對 J-Link 與實際 MCU<br>在 **Startup** Tab 核對既有映像載入設定，按 **Apply** 後再開始 Debug。
6. 結束時在 **Debug** view 選定本工程 session，按 **Terminate**，依板卡供電條件重新啟動獨立執行。不要只切換編輯器便認為已結束 debug。

[FSP 官方版本與工具鏈說明](https://github.com/renesas/fsp/releases/tag/v6.7.0) · [RA6 Flash 教學](flash-library-ra6m3.html)
<!-- IDE_SETTINGS_PRINT_END -->
