[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Boot／App 移植與 Flash

分區、Boot 安裝、debug monitor、Flash RAM 執行與 CRC 後端。

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](architecture.html#app-enter-boot)

**導入自己的應用：** [從選工程到首次更新的移植步驟](porting.html#project-integration-walkthrough)

**依 MCU 查分區修改範例：** [RL78/F13](porting.html#boot-partition-f13) · [RL78/F24](porting.html#boot-partition-f24) · [RL78/G16](porting.html#boot-partition-g16) · [RL78/G22](porting.html#boot-partition-g22)

**自訂協定，只導入 Flash／IDE：** [RL78/F13](porting.html#flash-only-f13) · [RL78/F24](porting.html#flash-only-f24) · [RL78/G16](porting.html#flash-only-g16) · [RL78/G22](porting.html#flash-only-g22)

**依現象查找：** [連線／交易錯誤](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [更新後 Warning](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 移植起步路徑 | [閱讀](#porting-start) | [RH850](../slide_boot_loader_for_RH850/porting.html#porting-start) |
| Basic 範例與 CAN golden sample | [閱讀](#guide-porting-1) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-1) |
| 1. 工程來源 | [閱讀](#guide-porting-2) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-2) |
| 2. Flash 與映像配置 | [閱讀](#guide-porting-3) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-3) |
| 重要事項：Boot 燒錄方式與 Flash 尾端保護 | [閱讀](#guide-porting-4) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-4) |
| 3. Startup、RAM 與中斷交接 | [閱讀](#guide-porting-5) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-5) |
| 使用者程式入口與 Generate Code | [閱讀](#guide-porting-6) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-6) |
| Code Flash 擦寫：ROM 儲存與 RAM 執行 | [閱讀](#guide-porting-7) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-7) |
| 映像 CRC32 與硬體 CRC | [閱讀](#guide-porting-8) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-8) |
| 4. 固定向量介面 | [閱讀](#guide-porting-9) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-9) |
| 5. 設定檔與建置 | [閱讀](#guide-porting-10) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-10) |
| 6. 初次安裝與後續更新 | [閱讀](#guide-porting-11) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-11) |
| 7. 啟動與更新流程 | [閱讀](#guide-porting-12) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-12) |
| 8. App 變更與驗證 | [閱讀](#guide-porting-13) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-13) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RL78_PORTING_BEGIN -->
<a id="porting-start"></a>

## 移植起步路徑

[從配對範例導入自己的應用](#project-integration-walkthrough)

[Boot Flash 分區調整範例](#boot-partition-resize)

- 起點由變更範圍決定。
- 各介面使用自己的獨立工程，不把 CAN 專用設定套到串列工程。


| 變更範圍 | 從哪裡開始 | 需要核對的配套 |
| --- | --- | --- |
| 僅修改 App 功能 | [MCU／介面範例](examples.html#device-upgrade-paths)選配對 App，修改 custom_func.c、app_image_config.h 與 App IRQ 設定 | 在既有映像／IRQ 契約內重建 App，核對 BIN 與報告<br>不改配對 Boot |
| 修改介面、速率或位址 | 所選 Boot／App 的通訊 header、SC／driver 與 metadata profile | Boot、App 與 Tool 設定一致<br>另保留獨立 Log |
| 移植新 MCU／板卡或變更分區 | 由最接近的 MCU／介面工程建立各自的 Transfer、Boot、App | 重新核對 Flash library、geometry、RAM、startup、IRQ、映像封裝及板端行為 |

### 最小導入順序

1. 由[範例索引](examples.html)選定 MCU、資料介面與角色，核對安裝 HEX、更新 BIN 與[接線](examples.html#example-wiring)。
2. 核對 clock、pin、SC／driver、timer 與獨立 Log<br>以 standalone Transfer 確認資料通道。
3. 依本章的 Flash／RAM、startup 與向量說明設定 Boot／App，保護 Boot、保留 RAM 及需要的尾端區域。
4. 依[Metadata／IRQ](app-development.html)設定相容契約，建置並核對實際 HEX／BIN、CRC 與 app_build_report.html。
5. 以 programmer 初次安裝 Boot，再依[Tool 操作](../slide_simple_renesas_isp_tool/index.html#tool-interfaces)更新配對 App BIN。
6. 確認完整映像、APP_READY、installed identity 與報告<br>冷啟動、返回 Boot 及中斷更新恢復依各自測試結果判讀。

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="project-integration-walkthrough"></a>

## 從配對範例導入自己的應用

[依型號與介面選擇工程及保留程式](#profile-porting-paths)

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
| F13 | [CAN](#porting-profile-f13-can)／[UART](#porting-profile-f13-uart)／[I2C](#porting-profile-f13-i2c)／[Xmodem](#porting-profile-f13-xmodem) |
| F24 | [CAN](#porting-profile-f24-can)／[CAN FD](#porting-profile-f24-can-fd)／[UART](#porting-profile-f24-uart)／[I2C](#porting-profile-f24-i2c)／[Xmodem](#porting-profile-f24-xmodem) |
| G16 | [UART](#porting-profile-g16-uart)／[I2C](#porting-profile-g16-i2c)／[Xmodem](#porting-profile-g16-xmodem) |
| G22 | [UART](#porting-profile-g22-uart)／[I2C](#porting-profile-g22-i2c)／[Xmodem](#porting-profile-g22-xmodem) |

工程名稱、初始化與前景服務均使用所選介面表的內容。下列八步適用各介面，實際函式、IRQ 與映像設定回查同一張表。

### 逐步操作與通過條件

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 核對 MCU 完整型號、板卡、資料介面與獨立 Log<br>以 CS+ 開啟各自的 `.mtpj`，選 CC-RL 工具 | Boot 與 App 都是同一 MCU／介面的工程<br>保留原始配對及可恢復映像 |
| 2．先完成原範例 | 依[接線入口](examples.html#example-wiring)接資料與 Log<br>先用 Transfer 檢查，再安裝原 Boot、更新原 App | 原 App 可啟動、回覆 INFO 及進入 Boot<br>操作依[Tool 流程](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 3．加入自有功能 | 把自己的 C／H 檔與相依來源加入 App 工程<br>將應用初始化與週期工作併入既有 `hardware_init()`／`loop()` | 先沿用原分區與硬體<br>不新增第二份 main、startup、vector 或 retarget 實作 |
| 4．保留 ISP 服務 | 依所選介面表的「App 保留服務」，保留初始化、命令解析與回覆完成處理<br>每次前景迴圈都讓命令與回覆動作有機會執行 | App 持續回覆 INFO／metadata，Enter Boot 有效<br>長時間阻塞工作改成分段或旗標驅動 |
| 5．更換板卡與 IRQ | 在本工程的原廠配置輸入修改 clock、pin、timer、資料與 Log 周邊<br>重新生成後檢查實際 callback／IRQ 與手寫 adapter | 初始化時鐘、資料腳位與 metadata 通訊參數一致<br>Timer ISR 保留計數／舉旗標，前景處理工作 |
| 6．建立 App 映像 | 版本／政策在 `app_image_config.h`，IRQ 依平台表設定<br>分區變更另依[逐型號範例](#boot-partition-resize)同步 Boot／App | IDE Rebuild 後檢查 map／ELF 或 MOT、metadata、完整向量及 CRC32<br>使用本次產生的 update BIN |
| 7．安裝與更新 | 契約變更時先以 programmer 裝新 Boot<br>App 已執行時，先 Discover，再 Enter Boot，確認後更新 App | live Boot 與 BIN 的 MCU、介面、分區與 ABI 相符<br>等待 APP_READY 及完整 installed metadata 確認 |
| 8．驗收與恢復 | 依[分區與更新驗收](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks)測試<br>記錄自有功能、冷啟動、返回 Boot 及保護範圍 | 超限／錯配映像被拒絕，Boot 保持可恢復<br>結果不明時保存報告，不自動重送 erase／END |

同型號同板卡只加入一般 App 功能時，步驟 5 可沿用已核對設定。更換 MCU／板卡時，GPIO 能閃爍仍不足以證明 Flash library、RAM／IRQ 交接或更新配置正確。

### App 需要留下哪些程式

| 位置 | 保留內容 | 放入自有功能時 |
| --- | --- | --- |
| `custom_func.c` | `hardware_init()` 與 `loop()` 保留所選介面表列出的服務<br>實際初始化與前景函式見[介面配對](#profile-porting-paths) | 保留原先初始化／錯誤處理<br>把自己的工作加入既有服務之後 |
| `hal/isp`、`hal/image` | 收包、解析、狀態、INFO／ENTER、metadata 與回覆完成閘門 | 保留本介面的實作<br>不只複製一個 poll 呼叫 |
| `hal/device`、周邊生成檔 | 所選資料介面、timer、reset、IRQ 與平台交接 | 更換硬體時改本平台 adapter<br>核對生成與手寫來源的實際綁定 |
| image／handoff header、linker／startup | Flash／RAM、entry、metadata、IRQ 與保留要求 | 一般 App 功能先保留原契約<br>容量或平台變更再完整同步 |

- `custom_func.c` 已經有 `hardware_init()`／`loop()`。自有程式若有同名函式，合併其中的應用工作，保留範例的初始化、命令服務及返回處理。
- 保留本介面的 parser、protocol、runtime、driver、timer、metadata 與 handoff 來源，以及專案內的 include／pre/post-build 綁定。
- Flash erase／program 的 owner 是 Boot。App 使用既有查詢與 ENTER 路徑，不把整份 Boot main／Flash 更新流程搬入 App。
- `boot_app_handoff.h` 或平台 handoff 設定、linker、startup、stack 與清除範圍使用同一份保留 RAM 契約。
- 一般 App IRQ 依既有完整轉送契約新增。改 table 結構、分區或交接語意時，再同步 Boot 與驗證器。

### App 為什麼能返回 Boot

**App 必須保留命令服務。** Tool 無法把任意正在執行、沒有 ISP 服務的程式送回 Boot。既有範例已整合處理命令、確認回覆、保存返回要求及 reset 的程式。

完整順序為：接收 ENTER、驗證與準備回覆、確認完整回覆完成、記錄保留 RAM 要求、MCU reset、Boot 消費要求並停留。這不是單純從 App 呼叫 Boot 的某個固定位址。

[實際函式、保留 RAM 與完整回覆條件](architecture.html#app-enter-boot)集中說明此機制。移植時先完成一次 INFO → ENTER → Boot INFO 的檢查，再進行 Flash 更新。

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
<a id="profile-porting-paths"></a>

## 依型號與介面完成移植

先選下列實際介面，再沿用[八個移植步驟](#project-integration-walkthrough)。步驟 1、4、5、6 使用本介面的工程、服務、IRQ 與封裝設定。

- 在 IDE 開啟所列 Boot／App，先核對預設配對可使用，再加入自己的應用。
- 修改共用分區時，同步所選 Boot／App 的 header、生成器、linker、Flash guard 與封裝。正常 App 功能修改保留配對 Boot。
- Transfer 使用自己的 programmer HEX。它不接受 App 更新 BIN，也不隨 Boot／App 分區搬移。
- 建置使用 CS+ 或 e² studio。表內 `.ps1` 是工程建置設定的本地入口，正常操作從 IDE 執行。

<a id="porting-profile-f13-can"></a>

### RL78/F13 / CAN

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F13_Boot_loader_CAN`<br>`RL78_F13_Boot_loader_CAN_app` |
| Standalone Transfer | `RL78_F13_CAN_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x1DC00` / `0x1FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 16／32 KiB 的 table 比較位址 | `B+0x3C` → `0x403C` / `0x803C`<br>`B` 是新 App 起點<br>generator 的 table 基底與 timer／CAN slot 須一致 |
| App 保留服務 | `hardware_init()`：`CAN_AppInit()`<br>`loop()`：`CAN_BootRequestProcess()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f13-can) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](can-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/can-update.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f13-uart"></a>

### RL78/F13 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_UART`<br>`RL78_F13_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_F13_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x1DC00` / `0x1FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2080` → `0x4080` / `0x8080`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f13-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f13-i2c"></a>

### RL78/F13 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_I2C`<br>`RL78_F13_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_F13_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x1DC00` / `0x1FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2050` → `0x4050` / `0x8050`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f13-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f13-xmodem"></a>

### RL78/F13 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_Xmodem`<br>`RL78_F13_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_F13_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x1DC00` / `0x1FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2080` → `0x4080` / `0x8080`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f13-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f24-can"></a>

### RL78/F24 / CAN

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F24_Boot_loader_CAN`<br>`RL78_F24_Boot_loader_CAN_app` |
| Standalone Transfer | `RL78_F24_CAN_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x3DC00` / `0x3FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `tools/prepare_projects.ps1`、`tools/device_common.ps1`、`tools/package_images.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 16／32 KiB 的 table 比較位址 | `B+0x5C` → `0x405C` / `0x805C`<br>`B` 是新 App 起點<br>generator 的 table 基底與 timer／CAN slot 須一致 |
| App 保留服務 | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f24-can) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](can-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/can-update.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f24-can-fd"></a>

### RL78/F24 / CAN FD

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F24_Boot_loader_CAN_FD`<br>`RL78_F24_Boot_loader_CAN_FD_app` |
| Standalone Transfer | `RL78_F24_CAN_FD_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x3DC00` / `0x3FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `tools/prepare_projects.ps1`、`tools/device_common.ps1`、`tools/package_images.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 16／32 KiB 的 table 比較位址 | `B+0x98` → `0x4098` / `0x8098`<br>`B` 是新 App 起點<br>generator 的 table 基底與 timer／CAN slot 須一致 |
| FD IRQ 補充 | `DEVICE_CAN_APP_SLOT` 由 `B+0x4C*2` 產生<br>timer 仍為 `B+0x2E*2`，不是 UART 的 `0x2080` |
| App 保留服務 | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f24-can-fd) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](can-fd-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f24-uart"></a>

### RL78/F24 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_UART`<br>`RL78_F24_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_F24_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x3DC00` / `0x3FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `tools/prepare_projects.ps1`、`tools/device_common.ps1`、`tools/package_images.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2080` → `0x4080` / `0x8080`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f24-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f24-i2c"></a>

### RL78/F24 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_I2C`<br>`RL78_F24_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_F24_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x3DC00` / `0x3FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `tools/prepare_projects.ps1`、`tools/device_common.ps1`、`tools/package_images.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2050` → `0x4050` / `0x8050`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f24-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-f24-xmodem"></a>

### RL78/F24 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_Xmodem`<br>`RL78_F24_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_F24_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x3DC00` / `0x3FC00` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `tools/prepare_projects.ps1`、`tools/device_common.ps1`、`tools/package_images.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2080` → `0x4080` / `0x8080`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-f24-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g16-uart"></a>

### RL78/G16 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_UART`<br>`RL78_G16_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_G16_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x5C00` / `0x7C00` |
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](#boot-partition-g16) |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2040`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g16-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g16-i2c"></a>

### RL78/G16 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_I2C`<br>`RL78_G16_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_G16_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x5C00` / `0x7C00` |
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](#boot-partition-g16) |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2058`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g16-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g16-xmodem"></a>

### RL78/G16 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_Xmodem`<br>`RL78_G16_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_G16_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0x5C00` / `0x7C00` |
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](#boot-partition-g16) |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2040`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g16-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g22-uart"></a>

### RL78/G22 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_UART`<br>`RL78_G22_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_G22_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0xD800` / `0xF800` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x204C` → `0x404C` / `0x804C`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g22-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g22-i2c"></a>

### RL78/G22 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_I2C`<br>`RL78_G22_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_G22_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0xD800` / `0xF800` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x2054` → `0x4054` / `0x8054`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g22-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-g22-xmodem"></a>

### RL78/G22 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_Xmodem`<br>`RL78_G22_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_G22_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x2000` / `0xD800` / `0xF800` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x204C` → `0x404C` / `0x804C`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g22-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## 調整 Boot Flash 分區

- 以下參數以 UART 參考工程命名。
- 其他介面將後續步驟的工程名稱換成[所選的 Boot／App 配對](#profile-porting-paths)<br>生成器與 IRQ 使用該介面表列的設定。

Boot 預留量是分區上限，實際占用量由 linker map 決定。變更分區會同時影響 App 起點、向量轉送、Metadata、擦寫保護與映像封裝，不能只改一個長度。

- 以下主範例使用 G22 UART Boot／App：現行 8 KiB，改為 16／32 KiB。
- 兩個新分區是移植設計範例，尚未代表已通過編譯或實板驗證。
- F13／F24／G16 使用相同檢查流程，容量依實際型號計算。
- Basic 範例的固定分區、手動 table 與校驗流程有自己的設定，不直接套用本節 ISP Metadata 工程的檔名或數值。

### 檔案與設定位置

路徑相對於所選 `RL78_G22_ISP_Boot_loader_UART` 與其 `_app` 工程。每個介面的 Boot／App 都要保持一致，各自生成自己的產物。

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`、`IMAGE_APPLICATION_CAPACITY`、`IMAGE_RESERVED_SIZE`<br>實體 Flash 與 erase size 依 MCU 保持正確 |
| `generate_irq_contract.ps1` | F13／G16／G22 配對 | 現行固定 `0x2000` 的 IRQ ABI 檢查<br>dispatcher 的 App table 基底及各 Boot ISR 比較位址 |
| App `.mtpj` 的 `LinkOptionStart-0` | App | 程式區由 App 起點加 `0x200` 開始<br>同步 HEX 分割輸出範圍 |
| `ftable.inc`、`app_metadata.generated.asm` 及 Boot vector ASM | 產生檔 | 由設定重新生成<br>不手動修改後等待下一次 build 覆寫 |
| `generate_update_image.ps1`、`generate_test_bins.ps1` | App | 輸入 HEX／輸出名稱、容量、Boot 保護路徑與 CRC32<br>不得將舊 App BIN 改 padding 後當成新分區映像 |
| `verify_boot_budget.ps1`、`post_build.ps1` | Boot／App | 新 Boot 上限及至少 512-byte spare<br>維持 ROM／RAM 與封裝檢查 |
| `hal/device/user_def.h`、`hal/flash/device_flash.c` | Boot | 核對 `APP_FLASH_START`／`FLASH_UPDATE_MAX_SIZE` 來源<br>保留本 MCU 的 library、擦除單位及尾端保護 |
| F24：`tools/prepare_projects.ps1`、`device_common.ps1`、`package_images.ps1` | F24 配對 | F24 使用這組 owner 產生 table／metadata／映像<br>同步固定 8-KiB guard、dispatcher 與輸出範圍 |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | 核對 IRQ ABI 是否仍被辨識<br>BIN 與 live Boot 必須採相同分區 |

F13／F24 CAN、CAN FD 的同名工具內容可能與 UART 工程不同。以所選 `.mtpj` 的 pre/post-build 命令確認 owner，不跨工程套用生成檔。

<a id="boot-partition-g22"></a>

### 兩種分區範例

G22 此例為 64-KiB Code Flash，保護最後完整 2-KiB erase block：`0xF800–0xFFFF`。App 容量為保護區起點減去 App 起點，包含向量、Metadata、程式、填充與最後四個 CRC32 bytes。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0000–0x3FFF` | `0x0000–0x7FFF` |
| App 起點／`IMAGE_RESERVED_SIZE` | `0x4000` | `0x8000` |
| `IMAGE_APPLICATION_CAPACITY` | `0xB800`，47,104 bytes／46 KiB | `0x7800`，30,720 bytes／30 KiB |
| Metadata／程式區起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| Boot 最高使用位址 guard | `< 0x3E00`，保留 512 bytes | `< 0x7E00`，保留 512 bytes |
| 建議安裝 HEX 範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |

16 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x04000UL)
#define IMAGE_APPLICATION_CAPACITY (0x0B800UL)
#define IMAGE_RESERVED_SIZE (0x04000UL)
```

32 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x08000UL)
#define IMAGE_APPLICATION_CAPACITY (0x07800UL)
#define IMAGE_RESERVED_SIZE (0x08000UL)
```

G22 的 `IMAGE_ERASE_BLOCK_SIZE` 仍為 `0x800`。Boot 的 `IMAGE_RESERVED_SIZE` 與 Flash 尾端保護量是不同概念，不能把兩者混用。

| 現行 UART 範例 | Code Flash／尾端保護 | 16-KiB Boot 的 App 容量 | 32-KiB Boot 的 App 容量 |
| --- | --- | --- | --- |
| F13 | 128 KiB／1 KiB | 111 KiB | 95 KiB |
| F24 | 256 KiB／1 KiB | 239 KiB | 223 KiB |
| G16 | 32 KiB／1 KiB | 15 KiB | 無有效 App 空間，不適用 |
| G22 | 64 KiB／2 KiB | 46 KiB | 30 KiB |

表格只是區域算術，不保證目前 Boot／App 可以放入新容量。G16 若需要第二個有效範例，可使用 12-KiB Boot：App 起點 `0x3000`、容量 `0x4C00`／19 KiB，Metadata `0x3100`、程式 `0x3200`。

### IDE 修改、重建與安裝流程

1. 保留原配對與恢復映像。由同一 MCU／介面建立移植配對，確認新的 App 完整容量足夠，Boot 實際占用另保留至少 512 bytes。
2. 同步兩邊的三個分區巨集。維持 `App+0x100` 的完整 256-byte Metadata、`App+0x200` 的程式起點及 MCU 的尾端完整 erase block。
3. 更新 IRQ 產生器中固定 App 在 `0x2000` 的限制，使其驗證選定的新分區。同步 dispatcher 的所有絕對比較位址，不直接刪除檢查。例：G22 UART 的 `0x204C` 隨兩個範例改為 `0x404C`／`0x804C`。
4. 在 CS+ 的 linker 設定搬移 App 程式區及分割輸出範圍。由生成器更新 table／metadata／vector，核對跳轉目標與 startup，不手改生成檔。
5. 同步 Boot budget guard、封裝器、HEX 名稱、配對 Boot 保護清單及 test BIN 上限。若原腳本仍只接受 8-KiB Boot，先修改對應的範圍契約，保留 spare、RAM、CRC 與 IRQ 檢查。
6. 在 CS+ 分別 Rebuild 所選 Boot、App。核對 map、向量反組譯、HEX 位址、metadata 起點／容量及 App BIN CRC32。App-only build 必須保留已建立的新 Boot。
7. 以適用燒錄器重新安裝新 Boot，再由 Tool Discover 確認分區。新 Boot 只接受相容的新 App BIN，原先 `0x2000` 的 App 不能直接沿用。

若改變 IRQ table 結構、offset 或 dispatcher 語意，需重新定義並支援相應 ABI。單改 ABI 常數不會自動生成新向量，也不能跳過 Tool 的已知 ABI 檢查。

<!-- MODEL_PARTITION_EXAMPLES_BEGIN -->
<a id="boot-partition-f13"></a>

### RL78/F13：逐步修改範例

配對工程為 `RL78_F13_ISP_Boot_loader_UART` 與 `RL78_F13_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App 起點／Boot 預留量 | `0x4000` | `0x8000` |
| App 完整容量 | `0x1BC00`，113,664 bytes／111 KiB | `0x17C00`，97,280 bytes／95 KiB |
| Metadata／程式起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR 比較位址 | `0x4080` | `0x8080` |
| 最高使用位址 guard | `< 0x3E00` | `< 0x7E00` |
| Boot 安裝檔範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX 分割範圍 | `0x4000–0x1FBFF` | `0x8000–0x1FBFF` |

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x1BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x17C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `generate_irq_contract.ps1` | 固定 `0x2000` 的判斷改為驗證所選新起點<br>UART 比較位址與 timer 比較式都指向新 table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_F13.asm` | `.mtpj` 的程式區搬到表中位置<br>table／metadata 由 pre-build 生成，不能只手改 `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Boot 上限改為新起點減 512 bytes<br>封裝輸入 HEX、Boot 名稱／保護路徑及 App 上限同步修改 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_F13_ISP_Boot_loader_UART.mtpj` 與 `RL78_F13_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x1FC00–0x1FFFF`，不納入 App 可寫容量。

<a id="boot-partition-f24"></a>

### RL78/F24：逐步修改範例

配對工程為 `RL78_F24_ISP_Boot_loader_UART` 與 `RL78_F24_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App 起點／Boot 預留量 | `0x4000` | `0x8000` |
| App 完整容量 | `0x3BC00`，244,736 bytes／239 KiB | `0x37C00`，228,352 bytes／223 KiB |
| Metadata／程式起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR 比較位址 | `0x4080` | `0x8080` |
| 最高使用位址 guard | `< 0x3E00` | `< 0x7E00` |
| Boot 安裝檔範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX 分割範圍 | `0x4000–0x3FBFF` | `0x8000–0x3FBFF` |

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x37C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `tools/prepare_projects.ps1` | 核對 dispatcher 使用新的 table 基底<br>UART 比較值從 `0x2080` 改為表中的新值 |
| 兩邊 `tools/package_images.ps1` | `Test-DeviceBoot` 的固定 `8192` 分區判斷同步新起點<br>保留 `$start-512`、RAM／IRQ 檢查及真實映像驗證 |
| App `.mtpj`、`tools/device_common.ps1` | `.app_vectors` 位於 App 起點，程式區位於 App+0x200<br>由本機 header 重新生成 metadata／table，核對保存的 linker 設定 |
| `tools/package_images.ps1`、`generate_test_bins.ps1` | 更新 `boot0000_1FFF.hex` 名稱與其配對保護引用<br>App 輸出範圍及 test BIN 使用新的容量 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_F24_ISP_Boot_loader_UART.mtpj` 與 `RL78_F24_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x3FC00–0x3FFFF`，不納入 App 可寫容量。

<a id="boot-partition-g16"></a>

### RL78/G16：逐步修改範例

配對工程為 `RL78_G16_ISP_Boot_loader_UART` 與 `RL78_G16_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 12 KiB | Boot 16 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x2FFF` | `0x0–0x3FFF` |
| App 起點／Boot 預留量 | `0x3000` | `0x4000` |
| App 完整容量 | `0x4C00`，19,456 bytes／19 KiB | `0x3C00`，15,360 bytes／15 KiB |
| Metadata／程式起點 | `0x3100`／`0x3200` | `0x4100`／`0x4200` |
| UART ISR 比較位址 | `0x3040` | `0x4040` |
| 最高使用位址 guard | `< 0x2E00` | `< 0x3E00` |
| Boot 安裝檔範圍名稱 | `boot0000_2FFF.hex` | `boot0000_3FFF.hex` |
| App HEX 分割範圍 | `0x3000–0x7BFF` | `0x4000–0x7BFF` |

#### 12 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x3000UL)
#define IMAGE_APPLICATION_CAPACITY (0x4C00UL)
#define IMAGE_RESERVED_SIZE (0x3000UL)
```

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3C00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `generate_irq_contract.ps1` | 固定 `0x2000` 的判斷改為驗證所選新起點<br>UART 比較位址與 timer 比較式都指向新 table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_G16.asm` | `.mtpj` 的程式區搬到表中位置<br>table／metadata 由 pre-build 生成，不能只手改 `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Boot 上限改為新起點減 512 bytes<br>封裝輸入 HEX、Boot 名稱／保護路徑及 App 上限同步修改 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_G16_ISP_Boot_loader_UART.mtpj` 與 `RL78_G16_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x7C00–0x7FFF`，不納入 App 可寫容量。

<!-- MODEL_PARTITION_EXAMPLES_END -->

<a id="boot-partition-checks"></a>

### 分區變更驗收

以下流程亦適用 [RH850](../slide_boot_loader_for_RH850/porting.html#boot-partition-resize)及 [RA6](../slide_boot_loader_for_RA6/porting.html#boot-partition-resize)，實際地址以各平台範例為準。

| 階段 | 核對內容 | 不符合時 |
| --- | --- | --- |
| 分區設計 | Boot／App 邊界對齊擦除單位<br>扣除該 MCU 的完整尾端保護，無重疊 | 修正幾何與容量，不縮小實體保護區 |
| 建置產物 | Boot map／RAM 載入來源符合分區與 spare<br>App entry、Metadata、IRQ、程式及 CRC32 位址一致 | 回查輸入、生成器與 linker，不放寬 guard |
| 安裝與探索 | Programmer 安裝／compare 新 Boot<br>Tool live 與 BIN 的 start、capacity、Boot reserve、erase／ABI 一致 | 保留恢復映像，修正配對或 PC profile |
| 更新與執行 | default／接近新上限／新上限 BIN<br>END、APP_READY、256-byte installed Metadata、冷啟動及 ENTER | 保存結果與最後確認階段，不自動重送 erase／END |
| 負向與保護 | 舊分區 BIN、超限及不對齊輸入被拒絕<br>App-only build／更新不改 Boot，尾端保護不被擦寫 | 停止發布，回查範圍與拒絕路徑 |

擴大 Boot 可能覆蓋舊 App，縮小 Boot 則讓 App 搬到更前方。兩種情況都需要重新規劃初次安裝範圍，不能把分區變更當成既有 App 的一般版本更新。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="boot-app-porting"></a>

## Boot／App 工程與映像契約

本節整理 MCU CAN device 的分區、startup、RAM、向量與映像產生方式。
F13、F24 各自維護獨立的 Boot／App 工程，使用相同的流程概念與 C header 設定方式。
兩份工程共同作為後續 MCU 的 [工程基準](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/DEVICE_GOLDEN_SAMPLE_zh-TW.md)。

Metadata 編輯與新增 IRQ 的逐步操作集中於 [Device App 設定](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-vector-workshop)。
本節著重移植時各項工程設定的關係。

<a id="basic-vs-golden"></a>

<a id="guide-porting-1"></a>

### Basic 範例與 CAN golden sample

[F24 Basic UART／I2C／XMODEM 範例](https://released.github.io/slide_boot_loader_for_RL78/basic_uart_i2c/)
聚焦於固定分區、Flash API、下載及手動中斷轉送。
CAN golden sample 則整合映像契約、完整一般 IRQ 介面與 Tool 更新流程。
Basic 是功能範圍的分類，不代表 Boot ROM 占用較小。

| 項目 | F24 Basic Boot／App | MCU CAN device golden sample |
| --- | --- | --- |
| 工程分類 | UART XMODEM／IICA0<br>各配對工程各自設定 | Classical CAN：F13／F24<br>CAN FD：F24 |
| Boot／App 起點 | Boot 預留20 KiB<br>App `0x5000` | Boot 預留8 KiB<br>App `0x2000` |
| 映像資訊 | 由 `user_def.h`、`ftable.inc` 與下載器設定分區 | 獨立 metadata header／parser<br>256-byte metadata |
| 完整性檢查 | 固定分區尾端 CRC<br>SW CRC32／HW CRC16 依配對工程 | 依實際 BIN 長度，最後4 bytes 為 CRC32 |
| 中斷轉送 | Boot 已選定的 ISR 依 AA／55 轉送固定 App 槽位 | Boot 完整一般 IRQ dispatcher，App 生成跳轉表 |
| App 增加 IRQ | 核對 Boot 轉送入口、App 手動表及 ISR | 在固定契約內修改 App ISR／mapping，產表並重建 App |
| 寫入前判斷 | 工程自己的下載協定與校驗流程 | target、角色、通訊、分區、IRQ ABI、最低 Boot 與版本政策 |
| 建置輸入／結果 | 手動 `ftable.inc`，各工程 checksum 封裝命令 | C header → CS+ pre-build 產生 → 實際映像驗證／HTML 摘要 |
| 操作入口 | 配對工程的 XMODEM／I2C 下載流程 | Tool Discover／Enter Boot／Update／App 確認與報告 |

- Basic 的無後綴與 `_e2` 配對均使用軟體 CRC32。
- `_e2` 表示附有 e2 studio 設定。
- `_CRC` 配對包含 timer／IICA0 IRQ 轉送。
- `_HW_CRC` 配對使用 general-purpose 硬體 CRC16。
- 各配對的來源、啟用開關及封裝範圍見 [Basic 工程索引](https://released.github.io/slide_boot_loader_for_RL78/basic_uart_i2c/#basic-projects)。
- 兩類映像分別交給對應下載流程，Basic BIN 不作為 CAN metadata 映像載入。


<a id="guide-porting-2"></a>

### 1. 工程來源

| 工程 | F13 (MCU CAN device) | F24 (MCU CAN device) |
| --- | --- | --- |
| Boot | [RL78_F13_Boot_loader_CAN](https://github.com/released/RL78_F13_Boot_loader_CAN) | `RL78_F24_Boot_loader_CAN` |
| App | [RL78_F13_Boot_loader_CAN_app](https://github.com/released/RL78_F13_Boot_loader_CAN_app) | `RL78_F24_Boot_loader_CAN_app` |
| MCU | R5F10BMG | R7F124FPJ5xFB |
| Flash driver | FSL | RFD Type02 |
| Target／IRQ ABI | `0xF13B`／F1V1 | `0xF24B`／F2V1 |
| 板端時鐘 | X1 4MHz、CPU32／CAN16 | X1 4MHz、PLL80、CPU／CAN40 |
| 工程配置 | [F13 啟動與更新](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision) | [F24 工程配置](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device) |

每個 Boot／App／Transfer 工程自備來源碼、設定 header 與建置腳本，可分別下載及建置。
搭配安裝的 Boot／App 使用相容的 MCU、Flash 分區、通訊與映像契約。
工程放置方式如下，F13 與 F24 可依需要分別使用：

```text
examples/
  RL78_F13_Boot_loader_CAN/
  RL78_F13_Boot_loader_CAN_app/
  RL78_F24_Boot_loader_CAN/
  RL78_F24_Boot_loader_CAN_app/
```

ZIP 解壓後的目錄名稱與 MTPJ 引用路徑保持一致。
F13 原始碼可在同一目錄取得：

```powershell
git clone https://github.com/released/RL78_F13_Boot_loader_CAN.git
git clone https://github.com/released/RL78_F13_Boot_loader_CAN_app.git
```

#### 依修改目的選擇設定入口

| 修改目的 | 主要編輯位置 | Boot 是否需要配套修改 |
| --- | --- | --- |
| App 功能、版本或一般 IRQ | App `custom_func.c`、ISR、`app_image_config.h`、`app_irq_handlers.h` | 契約及既有轉送範圍內不需重建 Boot<br>App Rebuild 後核對報告 |
| 更新介面、速率、ID／address | Boot／App 通訊 header、SC／driver、metadata profile及Tool選項 | 需要<br>單一介面的工程分別設定，另保留診斷UART |
| Flash 分區或容量 | `image_metadata_config.h`、linker、startup、封裝與Flash backend | 需要<br>核對 erase／write 單位、保護範圍及安裝方式 |
| 新 MCU／板子 | MCU header、clock／pin、IRQ配置、RAM、Flash library及上述契約 | 需要<br>先完成獨立Boot／App／Transfer建置及板端驗證 |

<a id="guide-porting-3"></a>

### 2. Flash 與映像配置

| 區域 | F13 device | F24 device |
| --- | --- | --- |
| Boot | 0x0000..0x1FFF，8 KiB | 0x0000..0x1FFF，8 KiB |
| App 可用區 | 0x2000..0x1FBFF，119 KiB | 0x2000..0x3FBFF，247 KiB |
| App 跳轉表 | 0x2000..0x20FF | 0x2000..0x20FF |
| Metadata core | 0x2100..0x217F | 0x2100..0x217F |
| Metadata reserved FF | 0x2180..0x21FF | 0x2180..0x21FF |
| App code 起點 | 0x2200 | 0x2200 |
| Flash 尾端保護 | 0x1FC00..0x1FFFF，1 KiB | 0x3FC00..0x3FFFF，1 KiB |
| Image CRC32 | 實際 BIN 最後4 bytes、LE32 | 實際 BIN 最後4 bytes、LE32 |

App 前512 bytes 由256-byte向量表與256-byte metadata 組成。
BIN 的實際長度由 linker map 決定，尾端四位元組對齊並加上 CRC32。

- 各工程的 `image_metadata_config.h` 定義映像契約。
- `can_boot_config.h` 定義 CAN，`boot_app_handoff.h` 定義 RAM 交接。
- 完整編輯分工見 [設定檔與產物](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-vector-workshop)。
- 獨立 `hal/image/image_metadata.c/.h` 搭配工程專用 `image_metadata_profile.c`。
- API 與移植方式見 [Metadata C 模組](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-parser)。
- 逐 byte 位址見 [Flash／metadata 參考](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference)。


<a id="device-debug-monitor"></a>

<a id="guide-porting-4"></a>

#### 重要事項：Boot 燒錄方式與 Flash 尾端保護

- **若 App 需要用滿 F13 的 120 KiB／F24 的 248 KiB，Boot 只能使用 Renesas Flash Programmer（RFP）安裝。
- ** **不可使用 CS+「下載並除錯」安裝 Boot 後，再執行滿容量 App 更新。
- 更新可能通過 END CRC，但 App 啟動、UART Log 或 CAN 連線仍出現異常。
- **


- CS+ Debug 下載會在 Code Flash 尾端放入 debug monitor，並使用除錯啟動路徑。
- 移除 E2 Lite 或離開 Debug mode，並不代表 Flash 中的 monitor 已移除。
- 更新若擦寫到該區，會破壞除錯啟動所需的內容。
- 不能只憑 END CRC 通過判定重啟一定正常。


| 配置 | F13 device | F24 device（Classical CAN／CAN FD） |
| --- | --- | --- |
| Code Flash／Boot | 128／8 KiB | 256／8 KiB |
| 目前 CS+ monitor 範圍 | `0x1FE00..0x1FFFF`，512 bytes | `0x3FF00..0x3FFFF`，256 bytes |
| 預設保護範圍 | `0x1FC00..0x1FFFF`，1 KiB | `0x3FC00..0x3FFFF`，1 KiB |
| 預設 App 最大 BIN | **119 KiB**（121856 bytes） | **247 KiB**（252928 bytes） |
| 預設配置的 Boot 安裝方式 | CS+ Debug 下載或 RFP | CS+ Debug 下載或 RFP |
| 自訂滿容量 App BIN | **120 KiB：僅限 RFP 安裝 Boot** | **248 KiB：僅限 RFP 安裝 Boot** |

- Monitor 大小會隨 MCU 與除錯選項改變。
- 表中是目前工程的設定。
- Flash 擦除單位為 1 KiB，因此保留完整末端區塊，而非只扣除 monitor 的 256／512 bytes。
- App BIN 容量包含向量表、metadata、程式／填充與最後 4 bytes CRC32。
- 1 KiB＝1024 bytes。


需要滿容量時，工程配置與安裝方式須一起調整：

1. 在 各工程的 `image_metadata_config.h` 設定 `IMAGE_APPLICATION_CAPACITY`：F13 為 `0x1E000`，F24 為 `0x3E000`。
2. 重新建置配對的 Boot 與 App，確認 Flash 擦寫邊界、產生的 metadata、封裝範圍與 Tool live capacity 一致<br>重新產生測試 BIN。
3. **使用 RFP 安裝配對的 Boot HEX**，再以 Tool 更新 App BIN<br>不可將 CS+ Debug 下載當作這一步的替代方式。
4. 若之後再次使用 CS+ Debug 下載，滿容量更新前須重新以 RFP 安裝 Boot。

僅改用 RFP、不修改配對工程，預設 Boot 仍只接受 119／247 KiB 以內的 App。
目前操作依據可參閱 Renesas [E1／E20／E2／E2 Lite RL78 附加手冊](https://www.renesas.com/en/document/mat/e1e20e2-emulator-e2-emulator-lite-additional-document-users-manual-notes-connection-rl78) §3.3.1（monitor 區域）、§3.5.1（self-programming）及 §3.8.2（離開除錯後獨立運作）。

<a id="guide-porting-5"></a>

### 3. Startup、RAM 與中斷交接

| 項目 | 工程設定與檢查位置 |
| --- | --- |
| Project device／CC-RL | MCU、記憶體模型、Flash driver |
| Startup | stack、data／bss 初始化、App 起點 |
| No-init RAM | `0xFF710..0xFF71F` owner／handoff／update marker<br>startup 與 linker 保留此區 |
| ENTER marker | F13：`0xFF700`<br>F24：`0xFF71C`<br>讀取與交接邏輯見各 Boot 的 `custom_func.c` |
| IRQ owner | `0xAA`：Boot<br>`0x55`：App |
| RAM／stack | linker map 確認與 no-init 區間分離 |
| Flash 執行路徑 | F24 RFD programming-mode 路徑及必要資料位於 RAM |
| Build events | App pre-build 產表<br>post-build 驗證及封裝 |

Boot 交接前關閉中斷、整理周邊狀態並寫入 App owner。
App 經自己的 startup 初始化後，再啟用所需周邊與 IRQ。

- RAM 交接契約同時適用 CAN、CAN FD 與 serial ISP。
- 實際位址由配對工程的 `boot_app_handoff.h`、板端存取與 linker 決定。
- Flash metadata／CRC 驗證及 RAM 交接各自負責不同階段。


| 標記 | 用途與生命週期 | RL78 交接區內的位置 |
| --- | --- | --- |
| IRQ owner | Boot=`0xAA`、App=`0x55`<br>由中斷轉送邏輯使用 | 基址 + 0，1 byte |
| HANDOFF | Boot 驗證映像後、進入 App 前寫入 `0x46444E48`<br>App 讀取後清除 | 基址 + 4，4 bytes |
| UPDATE_COMPLETE | 成功更新流程寫入 `0x44505543`<br>App 讀取一次並清除，用於更新完成 log | 基址 + 8，4 bytes |

返回 Boot 請求由 App 完成通訊回覆後寫入，Boot 消費請求並選擇 recovery 流程。各配對工程配置如下：

| 配對工程 | 16-byte 交接區 | 返回 Boot 請求 |
| --- | --- | --- |
| F13 Classical CAN | `0xFF710..0xFF71F` | 獨立的 `0xFF700` |
| F24 Classical CAN／CAN FD | `0xFF710..0xFF71F` | `0xFF71C` |
| F13／F24／G16 UART、I2C、Xmodem ISP | `0xFF710..0xFF71F` | `0xFF71C` |
| G22 UART、I2C、Xmodem ISP | `0xFEF10..0xFEF1F` | `0xFEF1C` |

- No-init 區必須有實際的絕對位址變數或 linker 保留區。固定地址指標描述存取位置，仍需另外完成 RAM 配置。
- Stack 範圍、stack 初始化、`.bss` 清除、`.data` 複製與 RAM／ECC 初始化均需避開交接區<br>以實際 map 與所選 startup 核對。
- 冷啟動依 MCU 的 reset／ECC 規則初始化交接狀態<br>由 Boot 驗證 Flash 後重新建立本次交接。RAM 標記的保存範圍不延伸為斷電保存。
- `END CRC` 確認映像驗證階段<br>完成更新仍需 App 啟動、APP_READY 與 live 身分確認。標記遺失時的 App 行為依工程實作，可能返回 Boot 或缺少啟動來源資訊。

```mermaid
flowchart TD
    V["Boot 驗證 metadata / vectors / CRC"] --> H["寫入 HANDOFF 與 App owner"]
    H --> S["App startup：保留 no-init 交接 RAM"]
    S --> C["App 讀取並消費一次性標記"]
    C --> A["初始化 App 周邊與 IRQ"]
    A --> R["Tool 確認 APP_READY 與 live image"]
```

RH850 使用獨立的 retention RAM／signature／request／反碼配置，見 [RH850 startup 交接](https://released.github.io/slide_boot_loader_for_RH850/porting.html#rh850-startup-handoff)。

F13 的 `f13_board_support` 與 startup user-area clock hook 負責時鐘交接。
F24 的 `hal/device`、`hal/flash` 與 startup projection 負責板端初始化及 RFD RAM 配置。
這些來源分別保留在各自工程中。

<a id="device-project-entry"></a>

<a id="guide-porting-6"></a>

#### 使用者程式入口與 Generate Code

工程的初始化與前景工作集中在 `custom_func.c`。
App 新增功能時，可從 `hardware_init()` 加入初始化，在 `loop()` 呼叫前景工作。
協定、Flash 與 metadata 模組維持獨立，IRQ 宣告與 App mapping 見 [App 中斷設定](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership)。

- Boot、App 與 Transfer 各自包含所需的 API 與建置工具。
- `custom_func.c` 保留初始化與前景流程。
- 底層功能依用途放入 `hal`，不透過另一個工程取得來源碼。


| API 目錄 | 內容 |
| --- | --- |
| `hal/can` | CAN service、controller driver 與通訊 adapter |
| `hal/device` | MCU、時鐘、周邊、CPU 交接與板端 API |
| `hal/image` | Metadata parser／profile、映像驗證與 CRC |
| `hal/flash` | Flash 存取與 geometry API |
| `hal/isp` | 更新／Transfer 協定與資料處理 |

- 各工程保留實際使用的功能目錄。
- Flash library 與 `src` 的原廠產生碼維持其原有結構。
- App 的 `app_image_config.h`／`app_irq_handlers.h`，以及 MCU／Flash、通訊與 handoff 設定 header 位於工程根目錄。
- 修改搭配安裝的 Boot／App 契約時，分別更新兩個工程的本機設定，再重建核對。


```mermaid
flowchart LR
    ENTRY["工程選用的 main / startup"] --> INIT["custom_func.c: hardware_init"]
    ENTRY --> LOOP["custom_func.c: loop"]
    INIT --> API["本工程 hal API"]
    LOOP --> API
    CFG["本工程 C 設定 header"] --> API
    CFG --> BUILD["本工程 CS+ pre/post-build"]
    BUILD --> IMAGE["向量 / metadata / BIN / HTML"]
```

| 位置 | 工作與修改方式 |
| --- | --- |
| `custom_func.c`：`hardware_init()` | 單次初始化<br>保留既有時鐘、handoff、周邊及 IRQ 啟用順序，再加入 App 初始化 |
| `custom_func.c`：`loop()` | 前景處理<br>保留既有通訊服務呼叫，再加入可返回的 App 工作 |
| 主程式的 user code 區或工程自有入口 | 呼叫初始化與迴圈<br>由 MTPJ 選用該工程的唯一入口 |
| `src/code_gen`／`src/smc_gen` | Code Generator／Smart Configurator 輸出<br>功能實作放在上述使用者來源 |
| Startup、vector、pre/post-build | 處理映像啟動、向量配置與封裝驗證，保留配對工程設定 |

一般 App／Transfer 的呼叫方式如下：

```c
void main(void)
{
    hardware_init();
    for (;;)
    {
        loop();
    }
}
```

- RL78 的部分 Boot 由 startup 呼叫 `boot_main()`，完成 Boot 工作後返回 startup，再轉入 App。
- 這類工程保留既有返回約定。
- 使用者功能仍從 `custom_func.c` 接入。


Generate Code 後，可在 MTPJ 的編譯來源確認使用者入口仍被選用，
再執行正常建置，核對 linked metadata、IRQ、ROM／RAM 與封裝結果。
若調整 SC 周邊，對應的 ISR、初始化及旗標處理也需同步。

<a id="flash-ram-execution"></a>

<a id="guide-porting-7"></a>

#### Code Flash 擦寫：ROM 儲存與 RAM 執行

- F24 在 Code Flash programming mode 期間無法從 Code Flash 取指或讀取資料。
- 因此 RAM 執行範圍包含 Flash API、呼叫端的等待／錯誤處理路徑，以及期間所需的資料與常數。
- 不是只把 erase／write 函式複製到 RAM，也不需要將整個 Boot 都放在 RAM。
- 依據為 [RFD RL78 Type02 手冊](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111) §1 注意事項、§2.3.1.1 Code Flash sections。


| 階段 | 執行位置／動作 | 工程核對位置 |
| --- | --- | --- |
| 編譯與安裝 | RAM 程式的初始 bytes 仍儲存在 Boot ROM 映像 | linker 的 ROM-to-RAM section 對應<br>安裝 HEX 包含初始 bytes |
| Startup | 先複製程式與初始化資料到 RAM，再呼叫 Flash API | `cstart.asm` 的 copy 來源、目的與長度 |
| 進入 programming mode | 從 RAM 執行模式切換<br>待寫 bytes 預先備於 RAM | 模式切換函式、呼叫鏈及寫入 buffer |
| erase／write／等待 | 全部在可存取的 RAM 路徑執行<br>核對 timeout／error 分支 | RFD API、輪詢函式、錯誤／reset 路徑及反組譯 |
| 離開 programming mode | 確認回到可讀模式，再返回 ROM 程式 | 模式回復／檢查及返回位置 |

```mermaid
flowchart TD
    ROM["Boot ROM：保存 RAM 程式初始 bytes"] --> COPY["Startup：複製程式／資料到 RAM"]
    COPY --> PREP["準備 RAM buffer；限制中斷"]
    PREP --> RAM["RAM：切換模式 → erase/write → 等待／檢查"]
    RAM --> MODE{"已回復可讀模式？"}
    MODE -->|是| RETURN["返回 ROM；恢復一般流程與中斷"]
    MODE -->|否| FAIL["RAM 內錯誤／reset 路徑"]
```

| F24 工程 | RAM 配置來源 |
| --- | --- |
| Basic | `cstart.asm` 複製 `RFD_CMN`、`RFD_CF`、`SMP_CMN`、`SMP_CF` 及資料 section<br>配合 `-rom` 與 RAM section 配置 |
| CAN／CAN FD golden sample | `hal/flash/f24_flash.c` 的 `DRAM` 包含 `execute()`、`wait_end()`、`fail_reset()`<br>`generated_projection/cstart.asm` 複製 RFD／DRAM sections |

- F24 CAN 工程在 Flash critical section 使用 DI／EI。
- 此期間不執行一般 Flash-resident IRQ 路徑。
- 軟體向量轉送不會解除 Flash busy 限制。
- 實體 vector、stub、dispatcher、ISR 與資料都需要可存取。
- Data Flash 的取指條件與 Code Flash 不同，依 RFD 對應章節配置，不套用同一結論。
- F13 使用其 FSL 的 library／使用者程式配置，依 FSL 的內部處理或使用者處理模式核對。
- 不沿用 F24 RFD section 名稱。


移植後以 linker map 與反組譯確認執行位址及完整呼叫鏈，再驗證 erase／write、錯誤分支與重啟。
僅存在 RAM section 或成功編譯，並不足以證明 busy 期間沒有回到 Code Flash。

<a id="crc-backends"></a>

<a id="guide-porting-8"></a>

#### 映像 CRC32 與硬體 CRC

- CRC 的格式契約與計算後端分開：相同資料需使用相同位寬、多項式、初值、位元／byte 順序與最終處理，才能比較結果。
- 目前 CAN golden sample 使用軟體 CRC32，讓 Tool、metadata／區塊與 MCU Flash 映像共用同一演算法。
- 選擇依據是結果一致與可移植性，並非軟體一定比硬體快。


| 項目 | Golden sample 軟體 CRC32 | F13／F24 general-purpose CRC | F13／F24 high-speed CRC |
| --- | --- | --- | --- |
| 位寬／多項式 | CRC32/ISO-HDLC<br>normal `0x04C11DB7`、reflected `0xEDB88320` | CRC16-CCITT `0x1021`<br>另有 SENT 4-bit 模式 | CRC16-CCITT |
| 資料範圍 | 呼叫端指定 RAM／Flash bytes，支援增量 | CPU 將指定資料逐 byte 寫入 `CRCIN` | 從 Flash 起點0開始，依硬體選擇範圍 |
| CPU 工作 | 軟體運算，占用指令時間 | CPU 搬入資料，硬體計算 | CPU 進入 HALT 後計算 |
| 作為目前 BIN CRC32 | 直接使用 | CRC16 結果不能直接替換 CRC32 | 位寬與範圍均不直接對應 App BIN |

- 目前 CRC32 參數為 init=`0xFFFFFFFF`、refin/refout=true、xorout=`0xFFFFFFFF`。
- 計算 App BIN 除最後4 bytes 以外的全部 bytes，CRC 以 LE32 存入最後4 bytes。
- `123456789` 的檢查值為 `0xCBF43926`，儲存 bytes 為 `26 39 F4 CB`。
- 來源為各 Boot 的 `hal/image/sw_crc32.c`。
- Basic `_HW_CRC` 呼叫的是 general-purpose CRC16，不是 high-speed CRC。


- 硬體功能依據：[F13／F14／F15 Safety Function](https://www.renesas.com/en/document/apn/rl78f13-f14-f15-safety-function-rev250) 與 [F23／F24 Safety Function](https://www.renesas.com/en/document/apn/rl78f23-f24-safety-function-rev110)，各 §2／§3。
- General-purpose CRC 可處理 CPU 指定的資料。
- 限制在演算法結果，不是只能讀固定 Flash 範圍。


- 移植到具備相容硬體 CRC32 的 MCU 時，可替換計算後端而保留映像格式。
- 先核對 polynomial、init、reflection、feed order、xorout、範圍與 endian，再比較已知向量、分段運算及完整 BIN 的結果。
- 效能取決於 CPU 搬運、硬體啟動與映像大小，需依實際工程量測。
- CRC 用於偵測資料損壞，不提供韌體來源驗證或防竄改簽章。


<a id="guide-porting-9"></a>

### 4. 固定向量介面

一般 IRQ 的 owner 分流、16-bit 實體入口、App 槽位換算及轉送成本集中於
[Boot／App 中斷所有權](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership)。
新增 App ISR 的操作與來源查找見 [IRQ 設定與來源對照](https://released.github.io/slide_boot_loader_for_RL78/#device-app-irq)。

<a id="device-irq-porting"></a>

- 固定 Boot 與 App 跳轉表可沿用同一設計概念。
- 跨 MCU 時，依目標硬體與編譯器建立工程配置。


| 項目 | 需要依 MCU 核對的內容 | 來源與核對結果 |
| --- | --- | --- |
| IRQ 配置 | 有效 vector、保留槽位、特殊中斷與返回方式 | 硬體手冊 Interrupt Functions、工程 `iodefine.h`、生成表及實際 RETI／RETB |
| Flash 分區 | Boot 大小、App 起點、擦除單位與保護範圍 | 硬體手冊、`image_metadata_config.h`、linker map 與封裝映像範圍 |
| startup／linker | 區段位置、近／遠跳轉、ISR 編譯規則 | startup、MTPJ 選項、Boot stub 的低位址範圍及 App BR 的實際目的地 |
| RAM／交接 | owner、stack、周邊停止與待處理中斷清除 | `boot_app_handoff.h`、no-init 區段、交接函式與 App 初始化 |
| Flash 更新 | 對應 Flash library、RAM 執行要求及擦寫期間的中斷條件 | 該 MCU 的 FSL／RFD 手冊、RAM copy 範圍、DI／EI 與 Flash 呼叫路徑 |

- 軟體向量轉送決定一般 IRQ 的執行目的地。
- Flash 擦寫期間能否取指、讀取常數或處理中斷， 仍依 MCU 與 Flash library 的限制配置。
- 若擦寫期間需要啟用中斷，另核對從實體 vector、stub、dispatcher 到 handler 與資料的完整路徑是否仍可存取。


<a id="guide-porting-10"></a>

### 5. 設定檔與建置

| 內容 | F13 device | F24 device |
| --- | --- | --- |
| App 資訊 | `app_image_config.h` | `app_image_config.h` |
| IRQ mapping | `app_irq_handlers.h` | `app_irq_handlers.h` |
| pre-build | `generate_irq_contract.ps1 -Mode App` | `prepare_projects.ps1 -Kind app` |
| post-build | `generate_update_image.ps1` | `package_images.ps1 -Kind app` |
| App-only 更新 | App update BIN | App update BIN |

以 CS+ 開啟所選工程的 `.mtpj`，執行 **Build／Rebuild**。
工程既有的 pre/post-build hooks 自動執行產表、驗證與封裝。
來源搬移或改名時，source／include／hook、map 與輸出檔名一併調整。
CS+ 操作與選用命令列集中於 [產生與建置](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build)。

<a id="guide-porting-11"></a>

### 6. 初次安裝與後續更新

Tool 操作見 [CAN device 更新](https://released.github.io/slide_simple_renesas_isp_tool/#mcu-can-device)。
以燒錄器安裝時，核對 Boot 與 App 檔案的位址範圍及 erase 設定。
App raw ABS／MOT 用於編譯除錯，封裝後的 App HEX 用於燒錄器初裝。

| 用途 | F13 device | F24 device |
| --- | --- | --- |
| 燒錄器初裝 | Boot `DefaultBuild/boot0000_1FFF.hex`＋App `DefaultBuild/flash_app_variable_CRC.hex` | Boot `DefaultBuild/boot0000_1FFF.hex`＋App `DefaultBuild/flash_app_variable_CRC.hex` |
| CAN 更新 App | `DefaultBuild/*_update.bin` | `DefaultBuild/*_update.bin` |
| 除錯檢查 | 保留 Boot 實體向量，載入 App symbols | 保留 Boot 實體向量，載入 App symbols |

<a id="guide-porting-12"></a>

### 7. 啟動與更新流程

```mermaid
flowchart TD
    RESET["MCU CAN device reset / Boot startup"] --> CHECK{"App 完整有效且無更新要求？"}
    CHECK -->|是| HAND["周邊交接與 App owner"]
    HAND --> APP["App startup / 正常功能"]
    CHECK -->|否| UPDATE["Boot 接收更新 / 驗證 metadata"]
    UPDATE --> FLASH["依序更新 App Flash"]
    FLASH --> END{"全映像驗證通過？"}
    END -->|否或更新中斷| RECOVERY["Boot 等待完整更新"]
    END -->|是| RESET
```

各工程的 marker、逾時與 Flash 操作由各自 Boot 處理。
F13 的狀態條件見 [F13 Boot 啟動與更新](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision)。
F24 的狀態路徑見 [F24 device 工程配置](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device)。

<a id="guide-porting-13"></a>

### 8. App 變更與驗證

| 變更 | 檢查範圍 |
| --- | --- |
| App 功能、版本、一般 IRQ | App 來源、C header、初始化、生成表與更新 BIN |
| MCU、Flash 分區、RAM、IRQ ABI | Boot／App 共同契約、linker 與封裝 |
| 更新介面、CAN IDs／speed | Boot／App 通訊、metadata 與 Tool target adapter |

App 更新時可保存 Boot 映像雜湊，確認 App-only 作業的範圍。
靜態檢查包含 BR entry、RETI／RETB、metadata、CRC、ROM／RAM／stack。
實板驗證包含上電、ENTER、更新後 App、各 IRQ、重送、斷線與斷電復原。
<!-- RL78_PORTING_END -->

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF（繁體中文）](FLASH_LIBRARY_WORKSHOP_RL78_zh-Hant.pdf) · [PDF（English）](FLASH_LIBRARY_WORKSHOP_RL78_en.pdf)
<!-- FLASH_WORKSHOP_DOWNLOADS_END -->

<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="flash-library-workshop"></a>

## 自訂協定：Flash library 與 IDE 實作路徑

本路徑適用已有自訂 Host 與量產通訊協定，只需要建立 Renesas Boot／App、導入 Flash library 及安排交接的工程。

- 不需要本套範例的 Metadata、ISP Tool、INFO、ENTER 或更新封包。
- 保留的是 CPU startup、Flash 驅動、RAM 執行、中斷與交接所需的平台機制。
- 下列位址沿用目前串列範例的保守分區。空出的 Metadata／descriptor 區可填 `0xFF`，不把那些欄位當作啟動條件。
- 這是新建工程的操作與設計範例。現有範例的板端結果不代表新工程、自訂協定或新分區也已完成板端驗收。

### 閱讀順序與交付物

1. 先完成本節的共同流程，再選下方型號的 IDE、library 與交接步驟。
2. 建立獨立 `Boot` 與 `App` 工程，以及共同的 `boot_layout.h`。
3. 完成 Flash 與交接後，才接入自訂協定 adapter。
4. 產出 Boot 安裝 HEX／MOT／ELF、App 安裝映像及固定範圍 raw BIN。
5. 依本節末尾的驗收順序，在自己的板卡與 Host 驗證。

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
5. 若更改分區，先完成[分區修改與限制](#boot-partition-resize)，再繼續本流程。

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

<a id="flash-csplus"></a>

### RL78：在 CS+ 建立兩個工程

1. 以 `File → New → Create New Project` 建立獨立 Boot 與 App，選 `RL78`、`CC-RL`，器件使用所選型號步驟中的完整 part number。
2. 在 Project Tree 選 compiler，於 Property 的 compile／link 設定加入本工程的 include 目錄、library 與 section。使用本機 IDE 的對應語言標籤即可。
3. F13 使用 Code Generator。F24、G16、G22 使用自己的 Smart Configurator 設定 clock、timer 與所需資料周邊，生成後加入產生碼。
4. 在檔案群組以 `Add → Add Files` 加入下方列出的 library、adapter、startup 與向量檔。排除重複 startup／vector 及另一工程的 source。
5. 在 linker 的 section start 設定 Boot 及 App 位址，在 ROM-to-RAM 設定資料／程式複製配對。map 必須能對應每個執行區與儲存區。
6. 兩份工程都保留器件正確的 option 位元組／security ID。App 安裝／更新範圍不包含 Boot 的低位址 option 區。
7. 以 `Build → Rebuild Project` 重建所選工程，核對輸出目錄、map、HEX 與時間。燒錄配置指定這份絕對輸出路徑，不以最後開啟的 debug session 猜測工程。

<a id="flash-rl78-handoff"></a>

### RL78：共用 IRQ 與返回安排

1. Boot 保有硬體 reset／normal vector。App 不再於硬體 vector 位址產生第二份表。
2. 保留所選工程的 `*_boot_vectors.asm`、App `app_irq_table.inc`、`app_irq_config.h` 與 `app_irq_handlers.h`。每個向量使用四 位元組 的 `BR !!handler` slot。

自訂格式的 App 只保留 IRQ wrapper，不沿用 Metadata 的 assembly emission：

- F13／G16／G22 的 `ftable_RL78_*.asm` 保留 `app_irq_table.inc`，移除 `.appmeta .CSEG AT APP_MANIFEST_TABLE` 起的 Metadata 資料區。`ftable.inc` 只保留向量需要的 `FLASH_TABLE .EQU 0x2000`。
- F24 的 Metadata 位於 `ftable.inc`，移除其 `.appmeta` 資料區。`ftable_RL78_F24.asm` 仍包含 `app_irq_table.inc`，linker 將 `.app_vectors` 放在 `0x02000`。
- 不執行原範例的完整映像生成 hook，避免下次建置又補回 Metadata。向量 slot 本身仍須完整，不能連同 table 一起移除。
3. App 表的 reset slot 位於 `APP_BASE`，normal vector slot 位於 `APP_BASE + 2 * vector`。例如 G16 timer vector `0x1C` 對應 `0x2038`。
4. 新增 ISR 時改 App handler mapping，生成完整表並檢查 map／反組譯有正確 branch／RETI。未使用的向量也保留 default ISR。
5. Boot 驗證 raw image 後先停資料與 timer、DI、寫入 handoff signature 及 App owner `0x55`，最後以所選 assembly 的 `Device_Jump()` branch 到 `APP_BASE`。
6. App 從自己的 reset slot 進 startup，重新建立 stack、data／BSS 與周邊。不能直接呼叫 `main()` 跳過 startup。
7. App 收到自訂 return 事件後，在前景等完整回覆完成及 Flash idle，再於交接區 `+12` 寫 `0xAA55AA55`，執行所選工程的 `IspBoardReset()`。
8. Boot startup 先保存這個要求，消費後清除，並將 IRQ owner 設為 Boot `0xAA`。要求有效時停留 Boot，不能因 App checksum 正確就立即跳回 App。

完成前述停止周邊、handoff 與 owner 寫入後，最小 CC-RL branch helper 如下。將此 assembly 檔加入 Boot，且只保留一個 `_Device_Jump` 定義。

```asm
.PUBLIC _Device_Jump
.SECTION .text, TEXT
_Device_Jump:
    DI
    BR !!0x02000
```

F24 現有 helper 已包含停止周邊與 handoff，沿用時不另加第二份。其他工程若只有 C 的 extern 宣告而沒有 assembly body，必須補入上面的定義，並在 map 核對解析到本工程。

這些 RAM owner／request 是本機 startup／IRQ 契約，與 wire protocol 或範例 Metadata 格式無關。可替換此契約，但 Boot／App、startup 與 vector dispatcher 必須成套修改。

<a id="flash-only-f13"></a>

### F13：FSL Type01 逐步配置

[共同流程與驗收](#flash-library-workshop) · [CS+ 建立工程](#flash-csplus) · [IRQ／返回安排](#flash-rl78-handoff)

器件 `R5F10BMG`，教學配置沿用串列範例的 CPU `32 MHz`、Boot `8 KiB`。

1. 依上方 CS+ 步驟建立工程。加入原廠 `FSL/lib/fsl.lib`、`fsl.h` 與 `fsl_types.h`，include／library search path 指向本工程的 `FSL/lib`。
2. 對照[完整 Flash adapter](https://github.com/released/RL78_F13_ISP_Boot_loader_UART/blob/main/hal/flash/fsl_flash_interface.c)，建立本工程的 adapter。`init_fcl()` 是此範例的歷史函式名，內部實際使用 FSL。
3. 等 clock／PLL 確認正常後，descriptor 設 `FULL_SPEED_MODE`、`FREQUENCY_32M`、`INTERNAL_MODE`。呼叫 `FSL_Init()` 並檢查 `FSL_OK`。
4. 依序呼叫 `FSL_Open()`、`FSL_PrepareFunctions()`、需要擴充功能時的 `FSL_PrepareExtFunctions()`。不可在準備完成前開始擦寫。
5. Boot linker 沿用 `FSL_FCD`、`FSL_RCD`、`FSL_BCD`、`FSL_BECD`，ROM 區從 `0x000D8` 起。一般 data／BSS 從 `0xFE500` 起，保留 `0xFF700` 的 `.boot_info`。
6. 依 [FSL 手冊](https://www.renesas.com/en/document/mat/rl78-family-flash-self-programming-library-type01-users-manual)核對所選 part 的 self-RAM，不能把 library 工作區配置成一般變數。此配置使用 internal status check，Flash 期間關閉一般中斷。
7. 擦除 `0x2000` 時 block number 為 `0x2000 >> 10 = 8`。`FSL_BlankCheck(8)` 回 blank error 才呼叫 `FSL_Erase(8)`，其他錯誤直接停止。
8. 寫入使用 `__near fsl_write_t` 與 RAM source，destination `0x2000`、word count `1` 代表四 位元組。檢查 `FSL_Write()` 結果，再 readback 四 位元組。
9. 完成後依 library 生命週期呼叫 `FSL_Close()`，確認讀取可用再恢復 IRQ。自訂 Host 在此段採送一段、等待完成回覆的節奏。
10. App 一般 text 起點沿用 `0x02200`，`0x02000` 起保留完整 IRQ slots。交接 RAM 位址 `0xFF710`、大小 `16`，套用上方 RL78 交接步驟。

此 F13 part 的 FSL self-RAM 為 `0xFDF00..0xFE2FF`，不得配置一般資料。另依[原廠 self-RAM 清單](https://www.renesas.com/en/document/mat/rl78-family-self-ram-list-flash-self-programming-library-rev305)，擦寫期間的 `0xFFE20..0xFFEDF` 不得放 stack、library buffer／arguments、ISR branch destination 或 DMA source／destination。

[F13 Boot 工程與設定](https://github.com/released/RL78_F13_ISP_Boot_loader_UART) · [F13 App startup／IRQ 參照](https://github.com/released/RL78_F13_ISP_Boot_loader_UART_app)

<a id="flash-only-f24"></a>

### F24：RFD Type02 逐步配置

[共同流程與驗收](#flash-library-workshop) · [CS+ 建立工程](#flash-csplus) · [IRQ／返回安排](#flash-rl78-handoff)

器件 `R7F124FPJ5xFB`，此路徑以串列範例的 CPU `40 MHz` 為準。CAN 比較範例的 `4 MHz` 不能直接代入。

1. 依上方 CS+ 步驟建立工程。加入本工程 `RFDRL78T02/include` 與 common／Code Flash source，保留其 CC-RL 設定。
2. 使用[完整 adapter](https://github.com/released/RL78_F24_ISP_Boot_loader_UART/blob/main/hal/flash/f24_flash.c)與 [RFD Type02 手冊](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111)。CPU 時鐘確認後呼叫 `R_RFD_Init(40U)`。
3. linker 將 ROM 的 `RFD_DATA_n`、`RFD_CMN_f`、`RFD_CF_f`、`DRAM_f` 與對應 RAM 執行區分開。現有 Boot 的 RAM 群組從 `0xF9F00` 起，實際區間依 map 核對。
4. startup 在第一次 Flash 呼叫前完成 ROM→RAM copy。F24 原工程的手寫投影位於 `generated_projection/cstart.asm`，不是只修改 SC 原始 startup 就會生效。
5. 將 adapter 的 `execute()`、`wait_end()`、失敗 reset 與所需 constants 一起放在 `DRAM` 執行區。Flash programming mode 期間的整條呼叫鏈都不能回到 Code Flash。
6. 先保存 IRQ 狀態並 DI，再進入 `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`。擦除 `0x2000` 使用 block `8`，以 `R_RFD_EraseCodeFlashReq()` 送出要求。
7. 依序等待 `R_RFD_CheckCFDFSeqEndStep1()`、`R_RFD_CheckCFDFSeqEndStep2()`，取得 error status，再呼叫 `R_RFD_ClearSeqRegister()`。保留 adapter 的有限等待與失敗 reset。
8. 四 位元組 RAM buffer 透過 `R_RFD_WriteCodeFlashReq()` 寫入四 位元組 對齊位址，完成後使用相同結束流程。
9. 必須切到並確認 `R_RFD_ENUM_FLASH_MODE_CODE_TO_NONPROGRAMMABLE`，才返回 Flash-resident 呼叫端、readback 與恢復 IRQ。切換失敗走 RAM 中的 reset 路徑。
10. App text 起點 `0x02200`，IRQ slots 從 `0x02000` 起。交接 RAM `0xFF710`／`16` 位元組，與 startup 的清除範圍及 vector owner 配對。

[F24 Boot 工程與設定](https://github.com/released/RL78_F24_ISP_Boot_loader_UART) · [F24 App startup／IRQ 參照](https://github.com/released/RL78_F24_ISP_Boot_loader_UART_app)

<a id="flash-only-g16"></a>

### G16：RFSP Type01 逐步配置

[共同流程與驗收](#flash-library-workshop) · [CS+ 建立工程](#flash-csplus) · [IRQ／返回安排](#flash-rl78-handoff)

器件 `R5F121BCAFP`，CPU `16 MHz`、Code Flash `32 KiB`、RAM `2 KiB`。沿用 Boot `8 KiB`，本路徑不提供擴大到 `32 KiB` 的 Boot 配置。

1. 依上方 CS+ 步驟建立工程。加入 `RFSPRL78T01/include` 與 common／Code Flash source，不加入 F24／G22 的 RFD driver。
2. 對照[完整 adapter](https://github.com/released/RL78_G16_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 [Renesas Flash library 選型入口](https://www.renesas.com/en/software-tool/code-flash-libraries-flash-self-programming-libraries)，使用 G16 的 RFSP Type01。時鐘確認後呼叫 `R_RFSP_Init(16U)`。
3. G16 使用 CPU stall 模式，不把 F24 的整套 library RAM copy 搬入 `2 KiB` RAM。仍須讓 Host 在每次 Flash 動作完成後才送下一段。
4. Boot 一般 ROM 從 `0x000D8` 起、App text 從 `0x02200` 起。data／BSS 從 `0xFF720`，stack 保留 `512` 位元組，起點 `0xFFC20`，saddr 從 `0xFFE20` 起。
5. 交接 RAM 位址 `0xFF710`、大小 `16`，不能與 data／BSS 清除重疊。CC-RL 的 option byte 保留已選器件設定，尤其不可直接套用 IAR 的無 WDT 值。
6. 保存 IRQ 並 DI，進入 `R_RFSP_ENUM_FLASH_MODE_CODE_PROGRAMMING`。擦除 `0x2000` 使用 block `8`，呼叫 `R_RFSP_EraseCodeFlashReq()`。
7. 等待兩階段 seq end，再讀取 seq error status。寫入使用 `R_RFSP_WriteCodeFlashReq()`，位址與 RAM buffer 對齊四 位元組。
8. 確認切回 `R_RFSP_ENUM_FLASH_MODE_NONPROGRAMMABLE` 後才恢復 IRQ 與 readback。adapter 的 critical-section Exit 不自行 EI，避免與外層 owner 的 IRQ 還原衝突。
9. 配置完整 `g16_boot_vectors.asm` 與 App IRQ 表，套用上方 RL78 交接。App 可用區結束 `0x07C00`，不能因為 Boot 可編譯就忽略剩餘容量及 stack。

[G16 Boot 工程與設定](https://github.com/released/RL78_G16_ISP_Boot_loader_UART) · [G16 App startup／IRQ 參照](https://github.com/released/RL78_G16_ISP_Boot_loader_UART_app)

<a id="flash-only-g22"></a>

### G22：RFD Type01 逐步配置

[共同流程與驗收](#flash-library-workshop) · [CS+ 建立工程](#flash-csplus) · [IRQ／返回安排](#flash-rl78-handoff)

器件 `R7F102GGE2DFB`、CPU `32 MHz`，使用 G22 的 RFD Type01，erase 單位是 `2 KiB`。

1. 依上方 CS+ 步驟建立工程。加入本工程 `RFDRL78T01/include` 與 common／Code Flash source，不使用 G16 的 RFSP。
2. 對照[完整 adapter](https://github.com/released/RL78_G22_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 [RFD Type01 手冊](https://www.renesas.com/en/document/man/renesas-flash-driver-rl78-type-01-users-manual-rl78g23)。時鐘確認後呼叫 `R_RFD_Init(32U)`。
3. Boot ROM 從 `0x000D8` 起。data／BSS 從 `0xFEF20`，RAM 執行 sections 從 `0xFF400`，stack 從 `0xFFC20`，交接區位於 `0xFEF10`／`16` 位元組。
4. startup 複製 `RFD_DATA_n`、`RFD_CMN_f`、`RFD_CF_f`、`DRAM_f` 至對應 RAM sections。保留緊接執行區的 `RFD_EXEC_TAIL` 與 `10` 位元組 prefetch 餘裕。
5. 參照 F24 的 RAM call-chain／IRQ 保存流程，但使用本器件的 driver、位址與 enum。擦除 `0x2000` 的 block number 是 `0x2000 >> 11 = 4`，不是 F24 的 `8`。
6. programming mode 使用 `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`，四 位元組 program、兩階段 seq end、error status 與 clear register 都由本工程 adapter 處理。
7. 返回前切到並確認 `R_RFD_ENUM_FLASH_MODE_UNPROGRAMMABLE`。不要把 F24 的 mode 名稱複製到 G22。
8. App text 從 `0x02200` 起、IRQ slots 從 `0x02000` 起，使用完整 `g22_boot_vectors.asm` 及 App mapping。依上方 RL78 流程保存要求、reset、消費要求並停留 Boot。
9. 最後保護區從 `0x0F800` 起，必須保留整個 `2 KiB` block，不能只保留 `1 KiB` debug 尾端。

[G22 Boot 工程與設定](https://github.com/released/RL78_G22_ISP_Boot_loader_UART) · [G22 App startup／IRQ 參照](https://github.com/released/RL78_G22_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

---

[上一主題：串列 ISP 共用工程與協定契約](serial-device.html) · [指南入口](index.html) · [下一主題：Flash、Metadata 與 CAN 封包參考](reference.html)
