[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Bootloader 整體架構

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Boot、App 與 Host 的責任](#boot-architecture)
- [啟動、更新與交接](#boot-app-handoff)
- [平台差異](#platform-differences)
- [接收 raw data、驗證與燒錄](#ra6m3-update-flow)
- [Xmodem Boot 的 FACI 指令與 Log](#ra6m3-xmodem-faci)
- [依型號與介面確認 Boot 流程](#model-boot-flows)

<a id="boot-architecture"></a>

## Boot、App 與 Host 的責任

[共用責任分工與生命週期](../slide_boot_loader_for_RL78/architecture.html#boot-architecture)由 RL78 指南維護。PC Tool、MCU Host Bridge、Device Boot 與 App 的責任沿用相同分層。

- Boot 驗證映像，提供受保護的更新入口與 Flash backend。
- App 執行功能，處理 INFO／metadata readback，並以 ENTER 返回 Boot。
- Transfer 使用獨立 programmer 映像，診斷路徑不連結 Flash erase／program。
- RA6M3 使用 Cortex-M 的 VTOR／MSP／Thumb entry。固定值見 [A3V1 參考](reference.html)。

<a id="boot-app-handoff"></a>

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

<a id="platform-differences"></a>

## 平台差異

| 項目 | RL78／RH850 對照 | RA6M3 |
| --- | --- | --- |
| 通訊封包 | [共用格式來源](protocols.html) | 沿用相同命令與 CRC 契約 |
| Flash driver | 各型號 FSL／RFD／RFSP／FCL | FSP Flash HP<br>128-byte program／32-KiB App erase |
| IRQ | RL78 dispatcher／RH850 R8V1 | A3V1、112 vectors、VTOR／MSP |
| App 起點與保護 | 依平台配置 | 64-KiB Boot<br>尾端 32 KiB 保留 |
| IDE 與周邊 | CS+／各系列周邊 | e² studio／FSP<br>SCI8 data、SCI7 Log、IIC2 |

<a id="ra6m3-update-flow"></a>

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

<a id="ra6m3-xmodem-faci"></a>

## Xmodem Boot 的 FACI 指令與 Log

- Code Flash 以 128 bytes 為 program 單位。
- `src/isp_project_config.h` 的 `RA6M3_BOOT_LOG_ENABLE` 預設為 `0`，關閉 Boot 開機、START、逐頁與錯誤文字。設為 `1` 並重新建置同一個 e² studio 工程可啟用診斷。
- `E8`、字數、64 個 halfword 與 `D0` 送出期間保存並遮蔽可遮蔽中斷。
- D0 與同步屏障完成後，還原原中斷狀態，再等待 FRDY。Erase 與完整 program 等待期間維持既有中斷服務。
- Busy chain、IRQ／callback／設定與首次錯誤快照位於 RAM。啟用 Log 時，SCI7 文字在離開 PE mode 後輸出。
- 啟用 Log 時，開機標記包含 `faci=atomic1`，每個成功 page 輸出地址、耗時及 Device UART counters，然後才回覆該 Xmodem block 的 ACK。
- `FLASH_CMD`／`FLASH_CURSOR` 保留首次觀察到的階段、FCMDR、FSADDR 與驅動游標。階段 255 表示沒有較早指令階段的觀察值。
- Log 失敗不會重試 Flash 或改變更新結果。Boot 不處理 terminal reset 指令。
- [更新耗時與來源報告](experiments.html#ra6m3-xmodem-update-measurements)分別列出 Boot Log 關閉與逐頁 Log 開啟的量測。

<a id="model-boot-flows"></a>

## 依型號與介面確認 Boot 流程

- 更新生命週期相同。
- 初始化順序、停留條件與 CPU 交接仍以所選工程為準。

| 型號／介面 | 啟動順序 | 停留／退出條件 | App 交接 |
| --- | --- | --- | --- |
| <a id="boot-flow-ra6m3-i2c"></a>RA6M3 / I2C | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |
| <a id="boot-flow-ra6m3-uart"></a>RA6M3 / UART | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |
| <a id="boot-flow-ra6m3-xmodem"></a>RA6M3 / Xmodem | 先載入 RAM 執行區，再執行 FSP 初始化與映像檢查。 | 有效映像且沒有 ENTER 要求時進入 App。<br>未開始寫入且有效的 App 可在閒置 30 秒後恢復。 | 停止周邊與 IRQ，解除 MSP/PSP 監控，再交接 VTOR/MSP。<br>App 的 FSP 重新啟用自己的 stack monitor。 |

原始碼入口為各工程的 `custom_func.c`（RA6M3 為 `src/custom_func.c`）、啟動 adapter 與本機 handoff／Flash 模組。Transfer 不進入這條 Boot／App 交接路徑。

<a id="boot-flash-usage"></a>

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

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
