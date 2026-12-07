[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot／App 移植與 Flash

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

**導入自己的應用：** [從選工程到首次更新的移植步驟](porting.html#project-integration-walkthrough)

**依 MCU 查分區修改範例：** [RA6M3](porting.html#boot-partition-resize)

**自訂協定，只導入 Flash／IDE：** [RA6M3](porting.html#flash-only-ra6m3)

**依現象查找：** [連線／交易錯誤](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [更新後 Warning](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [移植起步路徑](#porting-start)
- [Flash 與 RAM 執行](#flash-ram)
- [Startup 與使用者入口](#startup-porting)

<a id="porting-start"></a>

## 移植起步路徑

[從配對範例導入自己的應用](#project-integration-walkthrough)

[Boot Flash 分區調整範例](#boot-partition-resize)

1. 從 `Sample_Project_RA6M3_UART_printf` 確認獨立 Log、1-ms GPT0 與 LED。
2. 選擇一組介面的 Transfer，確認二進位收送與 diagnostic counters。
3. 配置配對 Boot／App 的 Flash、RAM、向量與 Metadata 契約。
4. 導入 Flash adapter，檢查所有 busy-time IRQ／helper／constant 的 RAM closure。
5. 以 Boot programmer 映像初次安裝，再由 Tool 更新 App BIN。
6. 依 [實驗紀錄](experiments.html) 分別保存 default／大容量 BIN、重啟與錯誤情境的證據。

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
| RA6M3 | [UART](#porting-profile-ra6m3-uart)／[I2C](#porting-profile-ra6m3-i2c)／[Xmodem](#porting-profile-ra6m3-xmodem) |

工程名稱、初始化與前景服務均使用所選介面表的內容。下列八步適用各介面，實際函式、IRQ 與映像設定回查同一張表。

### 逐步操作與通過條件

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 核對 MCU 完整型號、板卡、資料介面與獨立 Log<br>在 e² studio 用 File → Import → Existing Projects into Workspace 匯入各工程，核對 FSP 6.7.0 | Boot 與 App 都是同一 MCU／介面的工程<br>保留原始配對及可恢復映像 |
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
| `src/custom_func.c` | `hardware_init()` 與 `loop()` 保留所選介面表列出的服務<br>實際初始化與前景函式見[介面配對](#profile-porting-paths) | 保留原先初始化／錯誤處理<br>把自己的工作加入既有服務之後 |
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

[實際函式、保留 RAM 與完整回覆條件](app-development.html#app-enter-boot)集中說明此機制。移植時先完成一次 INFO → ENTER → Boot INFO 的檢查，再進行 Flash 更新。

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

<a id="porting-profile-ra6m3-i2c"></a>

### RA6M3 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_I2C`<br>`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RA6M3_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](app-development.html#enter-profile-ra6m3-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-ra6m3-uart"></a>

### RA6M3 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_UART`<br>`Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RA6M3_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](app-development.html#enter-profile-ra6m3-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-ra6m3-xmodem"></a>

### RA6M3 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RA6M3_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0x1E8000` / `0x1F8000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| 分區限制 | `src/hal/flash/ra6m3_flash.c` 的實體 erase block 計數與 linker／VTOR 一起調整<br>Tool 現行 A3V1 為 64 KiB 契約，32／128 KiB 需同步 PC profile |
| App 保留服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()`<br>[實際 ENTER、回覆及 reset 路徑](app-development.html#enter-profile-ra6m3-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## 調整 Boot Flash 分區

- 以下參數以 UART 參考工程命名。
- 其他介面將後續步驟的工程名稱換成[所選的 Boot／App 配對](#profile-porting-paths)<br>生成器與 IRQ 使用該介面表列的設定。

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

驗收項目見[分區變更驗收](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks)。另確認 32-KiB 範例的第一段四區塊擦除，以及 `0x10000` 邊界兩側的連續寫入。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="flash-ram"></a>

## Flash 與 RAM 執行

- FSP Flash HP 擁有 Code Flash PE chain，Boot adapter 提供範圍與順序檢查。
- START 僅驗證／建立 session。每個 32-KiB App block 在第一次 WRITE 才擦除。
- 既有 4-byte 寫入介面由 page writer 合併為 128 bytes，最後不足頁補 FF。
- Flash 錯誤鎖定 session，不自動重試可能已執行的寫入。
- busy-time SCI／IIC／GPT、callbacks、相關 constants 與 helper 必須可在 RAM 執行。
- SRAM 執行程式尾端保留至少 12 個已初始化 bytes，並檢查實際 ELF。
- [固定區域與尾端保護](reference.html#ra6m3-memory-map)。

<a id="startup-porting"></a>

## Startup 與使用者入口

- 保留 FSP startup、warm-start、clock 與 reset-source 邏輯。
- 使用 BSP soft-reset clock 設定，不以 `BSP_CFG_SKIP_INIT` 略過必要初始化。
- RAM cookie 排除於 stack／BSS／data 初始化，並驗證 reset source。
- 保留 `hardware_init()`／`loop()`／`tmr_1ms_IRQ()`／`SendChar()`。
- Timer ISR 計數與舉旗標，前景進行 LED、Log 與 ISP dispatch。
- FSP 重產生後檢查資料／Log pin、IRQ binding 與 linker。
- 一般建置不重設 FSP 設定。

[RAM cookie 與 Cortex-M 交接流程](architecture.html#boot-app-handoff)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)


<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF（繁體中文）](FLASH_LIBRARY_WORKSHOP_RA6_zh-Hant.pdf) · [PDF（English）](FLASH_LIBRARY_WORKSHOP_RA6_en.pdf)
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

<a id="flash-only-ra6m3"></a>

### RA6M3：e² studio、FSP Flash HP 與交接逐步配置

[先完成共同流程與驗收設定](#flash-library-workshop)

板卡為 EK-RA6M3，器件 `R7FA6M3AH3CFC`，使用專案配置相符的 FSP `6.7.0` 與 GCC。

#### 1．建立 e² studio Boot／App

1. 選 `File → New → Renesas C/C++ Project → Renesas RA`，分別建立獨立 Boot 與 App，選 EK-RA6M3／`R7FA6M3AH3CFC`、FSP `6.7.0`、GCC 與 bare-metal。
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
