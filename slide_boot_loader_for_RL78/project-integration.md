[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# 沿用範例導入自己的應用

選擇配對工程、保留更新服務、建立映像並完成首次更新。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/project-integration.html) · [RH850](../slide_boot_loader_for_RH850/project-integration.html) · [RA6](../slide_boot_loader_for_RA6/project-integration.html) · [U5L](../slide_boot_loader_for_U5L/project-integration.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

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
| 6．建立 App 映像 | 版本／政策在 `app_image_config.h`，IRQ 依平台表設定<br>分區變更另依[逐型號範例](flash-partition.html#boot-partition-resize)同步 Boot／App | IDE Rebuild 後檢查 map／ELF 或 MOT、metadata、完整向量及 CRC32<br>使用本次產生的 update BIN |
| 7．安裝與更新 | 契約變更時先以 programmer 裝新 Boot<br>App 已執行時，先 Discover，再 Enter Boot，確認後更新 App | live Boot 與 BIN 的 MCU、介面、分區與 ABI 相符<br>等待 APP_READY 及完整 installed metadata 確認 |
| 8．驗收與恢復 | 依[分區與更新驗收](flash-partition.html#boot-partition-checks)測試<br>記錄自有功能、冷啟動、返回 Boot 及保護範圍 | 超限／錯配映像被拒絕，Boot 保持可恢復<br>結果不明時保存報告，不自動重送 erase／END |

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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f13)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-f24)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](flash-partition.html#boot-partition-g16) |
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
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](flash-partition.html#boot-partition-g16) |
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
| 分區容量限制 | G16 的 Flash 共 32 KiB，32 KiB Boot 不留下有效 App 空間<br>此路徑沿用 8 KiB 配對，另見[容量與既有範例](flash-partition.html#boot-partition-g16) |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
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
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](flash-partition.html#boot-partition-g22)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 生成／封裝入口 | `generate_irq_contract.ps1`、`verify_boot_budget.ps1`、`generate_update_image.ps1`<br>App 的 `.mtpj`、`app_irq_handlers.h` 與 `generate_test_bins.ps1` 一併核對 |
| 本介面 ISR 比較位址 | `0x204C` → `0x404C` / `0x804C`<br>核對 generator 的固定比較值及依 App 起點產生的 timer slot |
| App 保留服務 | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-g22-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
