[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot／App 移植與 Flash

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

**導入自己的應用：** [從選工程到首次更新的移植步驟](porting.html#project-integration-walkthrough)

**依 MCU 查分區修改範例：** [RA6M3](porting.html#boot-partition-resize)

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
