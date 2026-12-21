[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader 整體架構

Boot／App／Host 分工、啟動驗證、更新流程與 RAM 交接。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| Boot、App 與 Host 的責任 | [閱讀](#boot-architecture) | [RH850](../slide_boot_loader_for_RH850/architecture.html#boot-architecture) |
| 啟動、更新與交接 | [閱讀](#boot-app-handoff) | [RH850](../slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="boot-architecture"></a>

## Boot、App 與 Host 的責任

| 元件 | 責任 | 設定與機制 |
| --- | --- | --- |
| PC Tool | 讀取 BIN、核對 live 裝置、排程更新、確認結果與產生報告 | [Tool 操作](https://released.github.io/slide_simple_renesas_isp_tool/) |
| MCU Host／bridge | 承載 Host Link，依所選介面轉送資料與回報 bus 結果 | [Host 工程](https://released.github.io/slide_simple_renesas_isp_tool/host-firmware.html) |
| Device Boot | 驗證映像、管理 App 分區與更新狀態，通過入口／IRQ／CRC 檢查後交接 | [介面機制](index.html#boot-interfaces)／[Flash 與移植](porting.html) |
| Device App | 執行前景工作、回覆身分與支援的查詢，接受返回 Boot 要求 | [Metadata／IRQ](app-development.html) |

- Host 的傳輸成功不等於 Device Flash 驗證成功。
- 完整映像 CRC 通過也不等於 App 已完成初始化。
- Tool 的完成判定集中於[更新確認與報告](/slide_simple_renesas_isp_tool/update-results.html#app-restart-confirmation)。


<a id="boot-app-handoff"></a>

## 啟動、更新與交接

下圖整理共用更新原則。F13 CAN 的實際回覆與 reset 條件另見[所選介面程式](#enter-profile-f13-can)。

```mermaid
flowchart TD
    accTitle: Boot、App 與 Host 的更新生命週期
    accDescr: Boot 在重置後驗證 App；需要更新時接收並驗證映像，完整回覆後重啟。App 的 ENTER 要求經保留 RAM 返回 Boot，UART0 z 是獨立的正常重置。
    RESET[重置] --> BOOT[Boot 初始化及讀取交接資料]
    BOOT --> CHECK{App 映像有效且沒有停留要求?}
    CHECK -->|是| APP[交接 App／初始化及前景工作]
    CHECK -->|否| WAIT[Boot 等待更新]
    WAIT --> META[驗證 Metadata／START 契約]
    META --> WRITE[依序接收／核對區塊／寫 App 範圍]
    WRITE --> END{完整映像、CRC、入口及 IRQ 通過?}
    END -->|否| WAIT
    END -->|是| REPLY[完成回覆後才允許重啟]
    REPLY --> RESET
    APP --> ENTER{有效 ENTER 且回覆完成?}
    ENTER -->|是| MARK[寫入返回 Boot request]
    MARK --> RESET
    APP --> Z[UART0 z/Z：bus idle 時正常重置]
    Z --> RESET
```

- **RAM 交接是啟動契約的一部分。** Linker 保留區、stack、BSS／data 與 ECC 初始化須一致<br>保留位址及 request 欄位由各 MCU 工程表說明。
- ENTER 與 UART0 z/Z 分別代表「要求停留 Boot」及「正常 MCU reset」<br>協定命令值與完整回覆條件由各介面章節定義。
- 冷上電不能假設 RAM marker 有效<br>Boot 仍需驗證 Flash 映像。正常更新紀錄不自動涵蓋冷啟動、斷電或故障恢復。
- 中斷入口、Metadata 與 Flash backend 的具體修改位置分別見 [App 設定](app-development.html)、[逐 byte decode](reference.html)及[移植](porting.html)。

- [RL78 與 RH850 的平台差異](../slide_boot_loader_for_RH850/architecture.html#platform-differences)集中對照 Flash、IRQ、RAM／ECC 與周邊。
- [封包入口](protocols.html)依通訊層與介面分類。

<!-- APP_ENTER_MECHANISM_BEGIN -->
<a id="app-enter-boot"></a>

[依型號與介面查看實際 App 返回程式](#profile-enter-paths)

## App 返回 Boot 的機制

已安裝的 App 需要保留 ISP 命令服務，才能回應 Tool 的 **Enter Boot**。這項功能由 App 與配對 Boot 共同實作。

1. App 的前景迴圈持續處理資料介面的封包，回覆 INFO 與目前安裝映像的資料。
2. Tool 發送 ENTER。App 驗證請求後回覆，將返回 Boot 動作保留為待執行狀態。
3. 回覆與返回的實際條件見[各介面程式](#profile-enter-paths)。UART 使用完整傳送閘門，I2C 使用完整 READY 回覆及最後 NACK／STOP。F13 CAN 的傳送回傳值未形成 reset 閘門，另列於該介面說明。
4. App 寫入保留 RAM 的返回要求，再執行 MCU reset。這一步沒有擦寫 App Flash。
5. Boot 的啟動程式讀取並消費返回要求，驗證安裝映像，再依要求停留於更新服務。
6. Tool 確認同一目標已在 Boot，並核對通訊與映像契約，才開放後續更新。

### 導入位置與平台條件

- `custom_func.c` 的 `hardware_init()` 與 `loop()` 保留所選介面的初始化及前景服務。
- 各工程的 `boot_app_handoff.h` 定義保留 RAM 與返回要求。Linker、startup、stack 與資料清除範圍須使用同一份契約。
- F13、F24、G16、G22 的保留位址及啟動 adapter 依工程而異，見[型號與介面流程](#model-boot-flows)。
- CAN／CAN FD 的控制命令與串列封包分別定義於[封包入口](protocols.html)。回覆完成的判斷使用所選介面的實作。
- UART／I2C／Xmodem 的回覆失敗、逾時或放棄會取消待執行的返回動作。
- UART0 的 z/Z 是正常重置，未建立 ENTER 的停留要求。Standalone Transfer 也不屬於配對 App 的返回流程。
- ENTER 回覆不明時，Tool 保留原始錯誤並使用有時間上限的唯讀查詢確認狀態，不自動重送 ENTER 或擦寫命令。詳[操作與確認條件](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)。

[RH850 實作](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) · [RA6M3 實作](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)
<!-- APP_ENTER_SOURCE_BINDINGS_BEGIN -->
### UART App 的實際保留點

下表對應各型號的 UART App。每組本機 `custom_func.c` 都保留服務實作與狀態，不只保留呼叫名稱。其他介面依自己的完整回覆條件處理，不能把 UART 的完成判斷套到 I2C 或 CAN。

| 型號 | App 初始化／前景服務 | 回覆完成後的返回程式 |
| --- | --- | --- |
| F13 | `IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` 呼叫 `IspRuntimePoll()` | `IspUartSend` 成功後，ENTER 動作寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>接著呼叫 `IspBoardReset()` |
| F24 | `IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` 呼叫 `IspRuntimePoll()` | `IspUartSend` 成功後，ENTER 動作寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>接著呼叫 `IspBoardReset()` |
| G16 | `IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` 呼叫 `IspRuntimePoll()` | `IspUartSend` 成功後，ENTER 動作寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>接著呼叫 `IspBoardReset()` |
| G22 | `IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` 呼叫 `IspRuntimePoll()` | `IspUartSend` 成功後，ENTER 動作寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>接著呼叫 `IspBoardReset()` |

Boot 的 `hardware_init()` 讀取 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker，清除一次性要求，再依映像與返回要求判斷停留。保留 RAM 地址使用所選工程的 header，不跨型號複製地址。

刪掉前景服務、阻塞 `loop()`、改寫保留 RAM 或省略回覆完成閘門，都會改變返回行為。[逐步導入與檢查點](project-integration.html#project-integration-walkthrough)列出加入自有功能時的保留項目。


<!-- APP_ENTER_SOURCE_BINDINGS_END -->
<!-- APP_ENTER_MECHANISM_END -->

<!-- MODEL_BOOT_FLOWS_BEGIN -->
<a id="model-boot-flows"></a>

## 依型號與介面確認 Boot 流程

- 更新生命週期相同。
- 初始化順序、停留條件與 CPU 交接仍以所選工程為準。

| 型號／介面 | 啟動順序 | 停留／退出條件 | App 交接 |
| --- | --- | --- | --- |
| <a id="boot-flow-f13-can"></a>F13 / CAN | 初始化時脈與 CAN 周邊，讀取並消費返回要求。<br>啟動判斷使用 Metadata 與映像 CRC。 | 返回要求或無效 App 會停留 Boot。<br>有效舊 App 的更新等待才啟用 timeout。 | 必要時關閉 FSL，經既有 Boot adapter 交接 App table。<br>IRQ owner 與 no-init RAM 契約保持配對。 |
| <a id="boot-flow-f13-uart"></a>F13 / UART | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-f13-i2c"></a>F13 / I2C | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-f13-xmodem"></a>F13 / Xmodem | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-f24-can"></a>F24 / CAN | 初始化 Device board，再檢查 Metadata、CRC 與 App table。 | 有效 App、沒有返回要求，且 P137 為高時才直接啟動。<br>更新要求與硬體停留條件分開判讀。 | 由 Device_Jump 交接。<br>END 成功後先 reset 再重新驗證。<br>失敗或無效映像保持復原狀態。 |
| <a id="boot-flow-f24-can-fd"></a>F24 / CAN FD | 初始化 Device board，再檢查 Metadata、CRC 與 App table。 | 有效 App、沒有返回要求，且 P137 為高時才直接啟動。<br>更新要求與硬體停留條件分開判讀。 | 由 Device_Jump 交接。<br>END 成功後先 reset 再重新驗證。<br>失敗或無效映像保持復原狀態。 |
| <a id="boot-flow-f24-uart"></a>F24 / UART | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>F24 直接使用 Device_Jump。 |
| <a id="boot-flow-f24-i2c"></a>F24 / I2C | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>F24 直接使用 Device_Jump。 |
| <a id="boot-flow-f24-xmodem"></a>F24 / Xmodem | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>F24 直接使用 Device_Jump。 |
| <a id="boot-flow-g16-uart"></a>G16 / UART | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-g16-i2c"></a>G16 / I2C | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-g16-xmodem"></a>G16 / Xmodem | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-g22-uart"></a>G22 / UART | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-g22-i2c"></a>G22 / I2C | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |
| <a id="boot-flow-g22-xmodem"></a>G22 / Xmodem | 先消費返回 marker，再初始化 board，檢查 Metadata、CRC 與 App table。 | 有效 App 且沒有返回要求時啟動。<br>ENTER 後僅在未 active、閒置達 timeout 且 App 有效時退出。 | 先停止資料介面與 timer，再切換 IRQ owner。<br>清除 boot-running 狀態，返回啟動 adapter 的 App branch。 |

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
| F13 / CAN | `8,192` | `7,310` | `7,386` | `806` |
| F13 / UART | `8,192` | `6,761` | `6,836` | `1,356` |
| F13 / I2C | `8,192` | `7,146` | `7,222` | `970` |
| F13 / Xmodem | `8,192` | `7,257` | `7,332` | `860` |
| F24 / CAN | `8,192` | `7,609` | `7,674` | `518` |
| F24 / CAN FD | `8,192` | `7,570` | `7,636` | `556` |
| F24 / UART | `8,192` | `7,051` | `7,116` | `1,076` |
| F24 / I2C | `8,192` | `7,459` | `7,524` | `668` |
| F24 / Xmodem | `8,192` | `7,547` | `7,612` | `580` |
| G16 / UART | `8,192` | `6,854` | `6,918` | `1,274` |
| G16 / I2C | `8,192` | `6,530` | `6,594` | `1,598` |
| G16 / Xmodem | `8,192` | `7,342` | `7,406` | `786` |
| G22 / UART | `8,192` | `7,203` | `7,267` | `925` |
| G22 / I2C | `8,192` | `6,885` | `6,949` | `1,243` |
| G22 / Xmodem | `8,192` | `7,602` | `7,667` | `525` |
<!-- MODEL_BOOT_FLOWS_END -->


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### 各型號與介面的 App 返回程式

以下列出實際 App 前景服務、回覆條件與配對 Boot 的消費位置。這些程式需連同原有 parser、driver、timer、metadata、IRQ 與保留 RAM 契約留下。

F13 CAN 的現行 ENTER 路徑會嘗試傳送回覆，但未使用 `CAN_AppTransmit()` 的回傳值決定是否 reset。此路徑的傳送失敗情況不能套用其他工程的成功回覆閘門保證。Tool 仍須讀取實際 Boot 狀態。

<a id="enter-profile-f13-can"></a>

#### RL78/F13 / CAN

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F13_Boot_loader_CAN_app` |
| 初始化與前景服務 | `hardware_init()`：`CAN_AppInit()`<br>`loop()`：`CAN_BootRequestProcess()` |
| 回覆與動作條件 | `CAN_BootRequestProcess()` 嘗試 `CAN_AppTransmit()`，接著呼叫 `request_bootloader_update()`<br>現行程式忽略傳送回傳值，不以成功傳送作為 reset 閘門 |
| 要求、reset 與 Boot 消費 | `request_bootloader_update()` → `reset_to_bootloader` → `RL78_soft_reset(1)`<br>Boot `condition_check()` 讀取並清除 `0xFF700` 的要求 |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f13-can)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f13-uart"></a>

#### RL78/F13 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F13_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspUartSend()` 成功後才執行 ENTER 動作 |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f13-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f13-i2c"></a>

#### RL78/F13 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F13_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspI2cReplyComplete()` 才允許 `perform_action()`<br>`IspI2cReplyIdle()` 表示回覆放棄時清除 pending action |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f13-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f13-xmodem"></a>

#### RL78/F13 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F13_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | framed ENTER 以 `IspUartSend()` 完成為條件<br>保留 `IspXmodemPoll()`／`IspXmodemFeed()` 及控制傳送失敗時的 `IspXmodemAbort()` |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f13-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f24-can"></a>

#### RL78/F24 / CAN

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F24_Boot_loader_CAN_app` |
| 初始化與前景服務 | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()` |
| 回覆與動作條件 | `process_control()` 只在 `Device_CanSend()` 成功且回覆 status 為零時返回 |
| 要求、reset 與 Boot 消費 | `Device_RequestBoot()` 寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE` 並 reset<br>Boot `hardware_init()` 讀取並清除 `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f24-can)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f24-can-fd"></a>

#### RL78/F24 / CAN FD

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F24_Boot_loader_CAN_FD_app` |
| 初始化與前景服務 | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()` |
| 回覆與動作條件 | `process_control()` 只在 `Device_CanSend()` 成功且回覆 status 為零時返回 |
| 要求、reset 與 Boot 消費 | `Device_RequestBoot()` 寫入 `BOOT_APP_RESET_TO_BOOT_SIGNATURE` 並 reset<br>Boot `hardware_init()` 讀取並清除 `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f24-can-fd)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f24-uart"></a>

#### RL78/F24 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F24_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspUartSend()` 成功後才執行 ENTER 動作 |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f24-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f24-i2c"></a>

#### RL78/F24 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F24_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspI2cReplyComplete()` 才允許 `perform_action()`<br>`IspI2cReplyIdle()` 表示回覆放棄時清除 pending action |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f24-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-f24-xmodem"></a>

#### RL78/F24 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_F24_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | framed ENTER 以 `IspUartSend()` 完成為條件<br>保留 `IspXmodemPoll()`／`IspXmodemFeed()` 及控制傳送失敗時的 `IspXmodemAbort()` |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-f24-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g16-uart"></a>

#### RL78/G16 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G16_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspUartSend()` 成功後才執行 ENTER 動作 |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g16-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g16-i2c"></a>

#### RL78/G16 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G16_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspI2cReplyComplete()` 才允許 `perform_action()`<br>`IspI2cReplyIdle()` 表示回覆放棄時清除 pending action |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g16-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g16-xmodem"></a>

#### RL78/G16 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G16_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | framed ENTER 以 `IspUartSend()` 完成為條件<br>保留 `IspXmodemPoll()`／`IspXmodemFeed()` 及控制傳送失敗時的 `IspXmodemAbort()` |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g16-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g22-uart"></a>

#### RL78/G22 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G22_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspUartSend()` 成功後才執行 ENTER 動作 |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g22-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g22-i2c"></a>

#### RL78/G22 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G22_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | `IspI2cReplyComplete()` 才允許 `perform_action()`<br>`IspI2cReplyIdle()` 表示回覆放棄時清除 pending action |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g22-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-g22-xmodem"></a>

#### RL78/G22 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `RL78_G22_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| 回覆與動作條件 | framed ENTER 以 `IspUartSend()` 完成為條件<br>保留 `IspXmodemPoll()`／`IspXmodemFeed()` 及控制傳送失敗時的 `IspXmodemAbort()` |
| 要求、reset 與 Boot 消費 | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` 消費 `BOOT_APP_SHARED_RAM_ADDRESS + 12` 的 marker |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-g22-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<!-- PROFILE_ENTER_PATHS_END -->

---

[指南入口](index.html) · [下一主題：ISP 封包格式入口](protocols.html)
