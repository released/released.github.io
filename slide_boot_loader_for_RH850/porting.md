[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Boot／App 移植與 Flash

位址、HAL 入口、FCL RAM 執行、startup 與映像交接。

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](architecture.html#app-enter-boot)

**導入自己的應用：** [從選工程到首次更新的移植步驟](porting.html#project-integration-walkthrough)

**依 MCU 查分區修改範例：** [RH850/F1KM-S1](porting.html#boot-partition-resize)

**自訂協定，只導入 Flash／IDE：** [RH850/F1KM-S1](porting.html#flash-only-rh850)

**依現象查找：** [連線／交易錯誤](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [更新後 Warning](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 移植起步路徑 | [閱讀](#porting-start) | [RL78](../slide_boot_loader_for_RL78/porting.html#porting-start) |
| Basic 範例與 CAN golden sample | [閱讀](#guide-porting-1) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-1) |
| 1. 工程來源 | [閱讀](#guide-porting-2) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-2) |
| 2. Flash 與映像配置 | [閱讀](#guide-porting-3) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-3) |
| 重要事項：Boot 燒錄方式與 Flash 尾端保護 | [閱讀](#guide-porting-4) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-4) |
| 3. Startup、RAM 與中斷交接 | [閱讀](#guide-porting-5) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-5) |
| 使用者程式入口與 Generate Code | [閱讀](#guide-porting-6) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-6) |
| Code Flash 擦寫：ROM 儲存與 RAM 執行 | [閱讀](#guide-porting-7) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-7) |
| 映像 CRC32 與硬體 CRC | [閱讀](#guide-porting-8) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-8) |
| 4. 固定向量介面 | [閱讀](#guide-porting-9) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-9) |
| 5. 設定檔與建置 | [閱讀](#guide-porting-10) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-10) |
| 6. 初次安裝與後續更新 | [閱讀](#guide-porting-11) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-11) |
| 7. 啟動與更新流程 | [閱讀](#guide-porting-12) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-12) |
| 8. App 變更與驗證 | [閱讀](#guide-porting-13) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-13) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_PORTING_CHAPTER_BEGIN -->
<a id="porting-start"></a>

## 移植起步路徑

[從配對範例導入自己的應用](#project-integration-walkthrough)

[Boot Flash 分區調整範例](#boot-partition-resize)

1. 從 [RH850 MCU／介面範例](examples.html#device-upgrade-paths)選定自己的 Boot／App／Transfer，先核對[板卡接線](examples.html#example-wiring)。
2. 依[共用變更範圍與最小導入順序](../slide_boot_loader_for_RL78/porting.html#porting-start)選擇 App 功能、通訊設定或新板卡的工作範圍<br>該順序由 RL78 章節維護。
3. 以以下 RH850 契約替換平台部分，再依本章細節建置及驗證。

| RH850 平台項目 | 必須核對的實作 | 本章入口 |
| --- | --- | --- |
| Clock／pin | R7F701684、X1 16 MHz／CPU 120 MHz，各介面與獨立 Log 的實際路由 | [工程與接線](examples.html#example-wiring) |
| Flash／RAM | 本系列 64 KiB Boot<br>FCL copy／prepare 與所需 RAM 區域，依目標器件重新核對 | [Flash／RAM 配置](#guide-porting-3) |
| Startup／IRQ | R8V1、EBASE／INTBP、512-entry IRQ table<br>ECC 初始化避開 16-byte retention RAM | [Startup 與 IRQ](#guide-porting-5) |
| 配對與輸出 | 實際 metadata、entry／IRQ／CRC 與 App 更新 BIN<br>App-only build 保留 paired Boot | [設定與建置](#guide-porting-10) |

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
| RH850 | [CAN](#porting-profile-rh850-can)／[CAN FD](#porting-profile-rh850-can-fd)／[UART](#porting-profile-rh850-uart)／[I2C](#porting-profile-rh850-i2c)／[Xmodem](#porting-profile-rh850-xmodem) |

工程名稱、初始化與前景服務均使用所選介面表的內容。下列八步適用各介面，實際函式、IRQ 與映像設定回查同一張表。

### 逐步操作與通過條件

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 核對 MCU 完整型號、板卡、資料介面與獨立 Log<br>以 CS+ 開啟各自的 `.mtpj`，選 CC-RH 工具 | Boot 與 App 都是同一 MCU／介面的工程<br>保留原始配對及可恢復映像 |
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

<a id="porting-profile-rh850-can"></a>

### RH850/F1KM-S1 / CAN

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_Boot_loader_CAN`<br>`Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_CAN_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0xF0000` / `0x100000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `image_metadata_config.h`、`.mtpj`、`hal/device/device_cpu.asm`、`tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` 與 `hal/flash/device_flash.c` 核對實體 block |
| 分區限制 | `B+0x200` 的 EBASE、`B+0x400` 的 INTBP 與 `B+0x1000` 的程式區一起移動<br>32 KiB 先核對[實際 Boot 用量](architecture.html#boot-flash-usage)與 spare，超限時縮減／重排再驗證 |
| App 保留服務 | `hardware_init()`：`RuntimeStart()`、`Device_CanInit()`<br>`loop()`：`Device_CanRead()` 與控制命令處理<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-rh850-can) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](can-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/can-update.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-rh850-can-fd"></a>

### RH850/F1KM-S1 / CAN FD

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_Boot_loader_CAN_FD`<br>`Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_CAN_FD_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0xF0000` / `0x100000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `image_metadata_config.h`、`.mtpj`、`hal/device/device_cpu.asm`、`tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` 與 `hal/flash/device_flash.c` 核對實體 block |
| 分區限制 | `B+0x200` 的 EBASE、`B+0x400` 的 INTBP 與 `B+0x1000` 的程式區一起移動<br>32 KiB 先核對[實際 Boot 用量](architecture.html#boot-flash-usage)與 spare，超限時縮減／重排再驗證 |
| App 保留服務 | `hardware_init()`：`RuntimeStart()`、`Device_CanInit()`<br>`loop()`：`Device_CanRead()` 與控制命令處理<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-rh850-can-fd) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](can-fd-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-rh850-uart"></a>

### RH850/F1KM-S1 / UART

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_UART`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_UART_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0xF0000` / `0x100000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `image_metadata_config.h`、`.mtpj`、`hal/device/device_cpu.asm`、`tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` 與 `hal/flash/device_flash.c` 核對實體 block |
| 分區限制 | `B+0x200` 的 EBASE、`B+0x400` 的 INTBP 與 `B+0x1000` 的程式區一起移動<br>32 KiB 先核對[實際 Boot 用量](architecture.html#boot-flash-usage)與 spare，超限時縮減／重排再驗證 |
| App 保留服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-rh850-uart) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](uart-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/uart.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-rh850-i2c"></a>

### RH850/F1KM-S1 / I2C

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_I2C`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_I2C_Slave_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0xF0000` / `0x100000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `image_metadata_config.h`、`.mtpj`、`hal/device/device_cpu.asm`、`tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` 與 `hal/flash/device_flash.c` 核對實體 block |
| 分區限制 | `B+0x200` 的 EBASE、`B+0x400` 的 INTBP 與 `B+0x1000` 的程式區一起移動<br>32 KiB 先核對[實際 Boot 用量](architecture.html#boot-flash-usage)與 spare，超限時縮減／重排再驗證 |
| App 保留服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-rh850-i2c) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](i2c-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/i2c.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<a id="porting-profile-rh850-xmodem"></a>

### RH850/F1KM-S1 / Xmodem

| 項目 | 本介面的工程與設定 |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_Xmodem_Transfer` |
| 現行 App 起點／容量／排他上限 | `0x10000` / `0xF0000` / `0x100000` |
| 兩組目標分區與完整流程 | [設定值、修改檔案、IDE 重建、安裝及驗收](#boot-partition-resize)<br>使用本表的介面差異，不沿用其他介面的 ISR 常數 |
| 本機修改入口 | `image_metadata_config.h`、`.mtpj`、`hal/device/device_cpu.asm`、`tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` 與 `hal/flash/device_flash.c` 核對實體 block |
| 分區限制 | `B+0x200` 的 EBASE、`B+0x400` 的 INTBP 與 `B+0x1000` 的程式區一起移動<br>32 KiB 先核對[實際 Boot 用量](architecture.html#boot-flash-usage)與 spare，超限時縮減／重排再驗證 |
| App 保留服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()`<br>[實際 ENTER、回覆及 reset 路徑](architecture.html#enter-profile-rh850-xmodem) |
| 執行與驗收 | [八步導入](#project-integration-walkthrough) → [本介面配置](xmodem-device.html) → [Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html)<br>新 Boot 用 programmer 安裝，新 App 使用本次 update BIN，確認 App 執行及再次 Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## 調整 Boot Flash 分區

- 以下參數以 UART 參考工程命名。
- 其他介面將後續步驟的工程名稱換成[所選的 Boot／App 配對](#profile-porting-paths)<br>生成器與 IRQ 使用該介面表列的設定。

以下以 R7F701684 的 `Sample_Project_RH850_S1_ISP_Boot_loader_UART` 與其 `_app` 為例。CAN／CAN FD／I2C／Xmodem 依自己的工程檔名與建置工具核對同一組契約。

- 現行 Boot 預留 64 KiB，App 起點為 `0x10000`。
- 32／128 KiB 是移植設計範例，尚未代表這兩種分區已通過編譯或實板驗證。
- 修改分區需要重建並重新安裝 Boot，再使用相容的 App。單次 App 更新不會改寫 Boot 分區。
- 現行 UART Boot 的位址占用為 33,592 bytes，無法放進 32 KiB。保留 512-byte spare 後，新映像的位址占用上限為 32,256 bytes，必須先縮減映像或重排配置再驗證，不能直接改值燒錄。
- [現行各介面 Boot 用量](architecture.html#boot-flash-usage)同時列出載入量與位址占用。僅看到較小的載入量，不代表中間間隙與 spare 都已符合分區。

### 檔案與設定位置

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`、`IMAGE_APPLICATION_CAPACITY`、`IMAGE_RESERVED_SIZE`<br>保留器件 Flash 大小與相對 IRQ offsets |
| App `.mtpj` 的 `LinkOptionStart-0` | App | `APP_ENTRY`、`APP_METADATA.const`、`RESET`、`EIINTTBL.const`、程式區的位址 |
| `hal/device/device_cpu.asm` | Boot／App 本地副本 | `Device_JumpAsm` 內的 App entry、EBASE、INTBP 絕對位址 |
| `tools/device_build.ps1` | 串列 Boot／App | post-build 的 `$low`、`$code`、`$table`、Metadata 位址<br>Boot 上限／spare guard、輸出長度及 HEX 名稱 |
| `hal/flash/flash_geometry.c`、`flash_geometry.h` | Boot | 實體 block 編號、全器件區塊數、邏輯擦除對應 |
| `hal/flash/device_flash.c` | Boot | `Device_FlashInit` 的邊界查詢、`Device_FlashErase` 的 count<br>保留 FCL RAM copy 與錯誤檢查 |
| `generate_test_bins.ps1`、`app_build_report` 相關產生端 | App | 新容量上限、每個映像的 metadata size／CRC32 與報告 |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | R8V1 以 App 相對偏移驗證向量<br>仍須確認 BIN 與 live Boot 的分區完全相符 |

CAN／CAN FD 的建置入口可能使用 `tools/device_common.ps1`、`prepare_projects.ps1`、`package_images.ps1`。依所選工程的 `.mtpj` pre/post-build 命令追到實際 owner，不把串列腳本名稱硬套到其他工程。

### 兩種分區範例

此 1-MiB 器件範例的 App 上限為 `0x100000`，不另扣除 RL78 或 RA6 的尾端保留量。`IMAGE_RESERVED_SIZE` 表示 Boot 預留量。

| 項目 | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| App 起點／Boot 預留量 | `0x8000` | `0x20000` |
| App 完整容量 | `0xF8000`，1,015,808 bytes／992 KiB | `0xE0000`，917,504 bytes／896 KiB |
| Metadata／EBASE | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| INTBP／程式起點 | `0x8400`／`0x9000` | `0x20400`／`0x21000` |
| Boot 最高使用位址 guard | `< 0x7E00`，保留 512 bytes | `< 0x1FE00`，保留 512 bytes |
| 建議安裝 HEX 範圍名稱 | `boot0000_7FFF.hex` | `boot0000_1FFFF.hex` |

32 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x00008000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000F8000UL)
#define IMAGE_RESERVED_SIZE (0x00008000UL)
```

128 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x00020000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000E0000UL)
#define IMAGE_RESERVED_SIZE (0x00020000UL)
```

`IMAGE_APP_EXCEPTION_OFFSET=0x200`、`IMAGE_APP_IRQ_OFFSET=0x400`、512-entry table 及 `IMAGE_APP_CODE_OFFSET=0x1000` 維持原相對契約。RAM cookie、FCL RAM、ECC／monitor RAM 保護不隨 Boot 容量搬動。

### 實體 block 與邊界查詢

器件的 block 0–7 各為 8 KiB，其後為 32 KiB。1 MiB Code Flash 共 38 個實體區塊，不能用新的 App 容量重新推算整顆器件的區塊數。

| 項目 | Boot 32 KiB | 現行 64 KiB | Boot 128 KiB |
| --- | --- | --- | --- |
| 第一個 App 實體 block | `4` | `8` | `10` |
| Boot 最後一個實體 block | `3` | `7` | `9` |
| 第一段 32-KiB 邏輯擦除所需實體數 | `4`，block 4–7 | `1` | `1` |

- 現行 `Device_FlashBlockAllowed` 使用 `8 + (address - IMAGE_APPLICATION_START) / 0x8000`，只適用現行起點，不能直接沿用到兩個新範例。
- 映射需依器件的絕對區域計算：`address < 0x10000` 使用 `address / 0x2000`，其餘使用 `8 + (address - 0x10000) / 0x8000`。
- 保留 `IMAGE_ERASE_BLOCK_SIZE=0x8000` 作為邏輯單位時，`0x8000–0xFFFF` 對應四個 8-KiB block。從 `0x10000` 開始才是一個 32-KiB block。
- 現行 `Device_FlashInit` 查詢 block `7` 並要求其尾端等於 App 起點減一。新範例分別改查 block `3`／`9`，保留查詢與相等檢查。
- `DEVICE_FLASH_BLOCK_COUNT` 應維持實際器件的 `38`，而非繼續使用 `8 + AppCapacity / 0x8000`。

### IDE 修改、重建與安裝流程

1. 保留原 Boot／App 及恢復映像。為同一 MCU／介面建立移植配對，選定上述分區並檢查 Boot 實際 ROM 與至少 512-byte spare。
2. 同步兩邊 `image_metadata_config.h`。修改 App linker 的五個 Flash 入口，保留原有 RAM、FCL、reader 及 cookie 區域。
3. 修改 `Device_JumpAsm` 的三個絕對位址。以 map 與反組譯核對 entry、EBASE、INTBP，不只核對 header。
4. 修改 FCL geometry、整顆器件的 block count、Boot 邊界查詢及每段實體擦除 count。保留所有失敗回傳與 RAM 執行條件。
5. 同步 post-build 的硬編碼位址、Boot 512-byte guard、填充長度、HEX 輸出名稱及 App test BIN 上限。依實際 header 重新生成 Metadata、向量與 CRC32。
6. 在 CS+ 分別 Rebuild 所選 Boot、App。核對 MOT／HEX／map、512-entry IRQ 目的地及報告。App-only build 仍保留配對的新 Boot。
7. 以適用燒錄器重新安裝新 Boot，再以 Tool Discover 核對新的分區與 App BIN。現行 R8V1 PC 向量驗證使用相對位址，仍不能跳過 live／BIN 配對與容量檢查。

驗收項目見[分區變更驗收](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks)。32-KiB 範例另測 block 4–7 與 block 8 的轉換，128-KiB 範例確認 block 0–9 均不受 App 更新擦寫。

---

<!-- BOOT_PARTITION_RESIZE_END -->

## Boot／App 工程與映像契約

<a id="guide-porting-1"></a>

### Basic 範例與 CAN golden sample

本指南以包含 Metadata、IRQ、版本政策與完整映像 CRC 的 ISP 工程為配置基準。
對照簡易 Boot 或導入其他 RH850 專案時，可依下表選擇需要保留的契約。

| 項目 | 此 RH850 ISP 工程的規格 | 導入其他 Boot 時核對 |
| --- | --- | --- |
| 更新入口 | 單一資料介面的 Boot／App，另有獨立診斷 Log | 接線、協定、回覆完成與 reset |
| 映像 | App entry、256-byte Metadata、exception、512-entry INTBP、code與CRC | linker／封裝／Boot驗證使用相同layout |
| 工程配置 | C header／CS+ pre-build 生成與 post-build 實際映像檢查 | 編輯輸入與自動產物分開 |
| 啟動保護 | profile／範圍／IRQ目的地／CRC／有效App版本政策 | 啟動與更新均套用相同契約 |
| Flash | FCL RAM執行、geometry與App範圍保護 | 使用目標MCU支援的library與RAM配置 |

<a id="guide-porting-2"></a>

### 1. 工程來源

- CAN／CAN FD 的 Boot、App、Transfer 是獨立工程。
- 串列 ISP 亦各自持有來源與工具。
- 具體名稱見 [工程與用途](can-device.html#rh850-can-device) 與 [串列工程](serial-device.html)。
- App 功能修改從該 App 的 `custom_func.c`、`app_image_config.h` 及 `app_irq_handlers.h` 開始。


#### 依修改目的選擇設定入口

| 修改目的 | 主要編輯位置 | Boot 是否需要配套修改 |
| --- | --- | --- |
| App 功能、版本或一般 IRQ | App `custom_func.c`、ISR、`app_image_config.h`、`app_irq_handlers.h` | 契約及既有轉送範圍內不需重建 Boot<br>App Rebuild 後核對報告 |
| 更新介面、速率、ID／address | Boot／App 通訊 header、SC／driver、metadata profile及Tool選項 | 需要<br>單一介面的工程分別設定，另保留診斷UART |
| Flash 分區或容量 | `image_metadata_config.h`、linker、startup、封裝與Flash backend | 需要<br>核對 erase／write 單位、保護範圍及安裝方式 |
| 新 MCU／板子 | MCU header、clock／pin、IRQ配置、RAM、Flash library及上述契約 | 需要<br>先完成獨立Boot／App／Transfer建置及板端驗證 |

<a id="guide-porting-3"></a>

### 2. Flash 與映像配置

<a id="rh850-flash-layout"></a>

### Flash 與 RAM 位址

以下為 byte address，範圍包含起訖。
Flash erase／write 單位依 [Flash hardware interface](https://www.renesas.com/en/document/mah/rh850f1k-users-manual-flash-hardware-interface) 及 FCL 裝置資訊核對。

| 區域 | 位址／大小 | 用途與來源 |
| --- | --- | --- |
| Boot | `0x00000000..0x0000FFFF`，64 KiB | reset／Boot INTBP／FCL／驗證<br>保留至少512 bytes 建置餘裕 |
| App entry | `0x00010000..0x000100FF` | 起始 `jr32 __start` 與預留<br>`app_entry.asm` |
| App metadata | `0x00010100..0x000101FF`，256 bytes | core128＋reserved128<br>`image_metadata_profile.c` |
| App exception table | `0x00010200..0x000103FF`，512 bytes | EBASE<br>32個16-byte exception slots |
| App EIINT table | `0x00010400..0x00010BFF`，2048 bytes | INTBP<br>512個 LE32 handler address |
| App code／constants | `0x00011000` 起 | `device_build.ps1` linker layout |
| App capacity | `0x00010000..0x000FFFFF`，960 KiB | 實際 image 最後4 bytes 為 CRC32，依 image size 決定位置 |
| Flash erase | Boot block0..7各8 KiB<br>App block8..37各32 KiB | FCL 初始化核對38 blocks、block7 end及最後 block end |
| Flash program | 256-byte aligned page | `flash_geometry.c`、`Device_FlashWritePage()` |
| 一般 RAM／stack | `0xFEDF0000` 起，使用範圍限制於 `0xFEDF4800` 前 | post-build map guard |
| CS+ Work RAM 預留 | `0xFEDF4800..0xFEDF6DFF` | 本工程設定使用 global alias `0xFEBF4800`、9728 bytes |
| RAM reader | `0xFEDF7000..0xFEDF7FFF`，4 KiB | copied `RAM_READ.text`<br>解析可能空白的 Flash 資料 |
| FCL copy 預留 | `0xFEDF8000..0xFEDFEFFF`，28 KiB | `FCL_RAM_ADDRESS`<br>post-build 檢查區段次序與 copy extent |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`，16 bytes | signature／request／反碼／owner<br>`boot_app_handoff.h` |

- 最後一個 Code Flash erase block 為 `0x000F8000..0x000FFFFF`，32 KiB。
- App 最大960 KiB正好使用30個32 KiB blocks。
- Flash以256-byte page寫入，最後一頁為 `0x000FFF00..0x000FFFFF`。
- Boot64 KiB與App960 KiB涵蓋完整1 MiB Code Flash。
- App容量已包含entry、Metadata、IRQ、填充與末端CRC，沒有另留一個Flash block。


- 原廠 [E2／E2 Lite／E1／E20 RH850/F1KM連接補充手冊 §4.3.21](https://www.renesas.com/en/document/mat/e1e20-emulator-e2-emulator-additional-document-users-manual-notes-connection-rh850f1kh-and-rh850f1km) 說明，debugger執行Flash下載、Memory修改或software breakpoint等操作時，使用內部RAM作為工作區。
- 這與App尾端的Code Flash位址是不同區域。
- 目前沒有將最後32 KiB另列為monitor保留區的依據。
- Work RAM大小與位址依debug工具／工程設定核對，表中9728 bytes為本工程配置。


- Debugger連線可能初始化RAM、影響ECC觀察及啟動狀態。
- 連線下的執行與拔除後完整上電要分別驗證。
- 使用Boot自身的FCL更新時，另外依CS+手冊核對self-programming、software break與Flash cache設定。
- 不將debugger畫面顯示的內容直接當成獨立運行或Flash readback的證據。


- Cold reset 初始化 handoff RAM 的 ECC。
- Boot→App 與 software reset 保留已初始化的 cookie。
- EVM startup 的 LRAM ECC 初始化從 `0xFEDE0000` 開始，涵蓋96 KiB LRAM。
- 上表為本工程目前實際配置的子區域。
- Cookie 是啟動交接資訊，不是認證機制，也不是斷電後保留的版控儲存區。

<a id="guide-porting-4"></a>

#### 重要事項：Boot 燒錄方式與 Flash 尾端保護

| 項目 | 此 R7F701684 工程的配置／檢查 |
| --- | --- |
| Boot安裝檔 | `boot0000_FFFF.hex`，範圍0..FFFF<br>先核對目標MCU與燒錄範圍 |
| App完整容量 | 960KiB，起點10000h、上限FFFFFh<br>長度含Metadata、IRQ、填充與CRC |
| 滿容量CRC位置 | FFFFCh..FFFFFh<br>由實際image_size決定，不是另一段獨立保留資料 |
| CS+ Work RAM | 本工程預留RAM FEDF4800h..FEDF6DFFh<br>global alias為FEBF4800h、9728bytes |
| CS+下載後 | 核對實際Boot映像、clock與Work RAM設定<br>離開debug後依獨立運行條件測試 |
| 燒錄器安裝後 | 以工具readback／compare核對Boot範圍<br>再用同一份App BIN驗證啟動 |

此工程的 monitor RAM、RAM reader及FCL區域由linker／post-build guard分開保護。
更換MCU、debug工具或分區時，重新核對相應工具設定與完整映像末端，不沿用其他MCU的保留量。

<a id="guide-porting-5"></a>

### 3. Startup、RAM 與中斷交接

<a id="rh850-startup-handoff"></a>



#### Startup、RAM 與 IRQ 交接

- EVM 使用 R7F701684、外部 16 MHz，工程配置 CPU 120 MHz、CAN communication clock 40 MHz。
- Boot 建立時脈與 RAM／ECC 狀態。
- App 接續核對交接時脈，再初始化自己的周邊。


| 項目 | Boot／App 配置 | 修改時的來源 |
| --- | --- | --- |
| Boot 分區 | 起點 0<br>預留 64 KiB | `image_metadata_config.h`、linker 與實際 map |
| App 入口 | `0x10000` 的跳轉入口 | `app_entry.asm` 與實際封裝 BIN |
| Exception table | App EBASE 指向 `0x10200` | App startup／exception stub |
| EIINT table | App INTBP 指向 `0x10400`，512 entries | `app_irq_handlers.h`、產表工具及 linker |
| RAM cookie | signature、request、反碼與 AA／55 owner | 本機 `boot_app_handoff.h` 與 handoff API |
| FCL／RAM reader | 專用 RAM 區域及可執行範圍 | Flash／image API、linker 與 post-build guard |

Boot→App 交接會先遮罩中斷、停止 Boot 周邊、更新 RAM cookie，再透過 assembly 入口設定 App 的 EBASE／INTBP。

CAN／CAN FD 與 serial ISP 的 RH850 工程各自保有 `boot_app_handoff.h`，使用 `0xFEDFFFF0..0xFEDFFFFF` 的 16-byte retention RAM：

| 相對位置 | 內容 | 用途 |
| --- | --- | --- |
| +0 | signature | 辨識交接結構 |
| +4 | request | ENTER／更新完成等一次性請求 |
| +8 | request 反碼 | 檢查請求完整性 |
| +12 | owner／updated flag | Boot=`0xAA`、App=`0x55`，以及更新狀態位元 |

- 一般 stack／`.bss`／data 初始化避開此區<br>冷 reset 由 Boot 依 ECC 規則先初始化再使用。
- 請求消費與 Flash metadata／CRC 驗證各自進行<br>位址與欄位不沿用 RL78 的配置。

- App 的一般 EIINT 依 App table 直接取得 handler。
- 完整路徑與新增 IRQ 步驟見 [IRQ 編輯](app-development.html#rh850-app-editing)。




<a id="guide-porting-6"></a>

#### 使用者程式入口與 Generate Code

<a id="rh850-project-entry"></a>

##### 工程目錄與使用者入口

Boot、App、Custom Transfer 各自包含來源、設定與建置工具。
以 CS+ 開啟所選工程的 `.mtpj`，使用 **Build／Rebuild**，只建置該工程。
`custom_func.c` 的 `hardware_init()` 負責初始化，`loop()` 接續處理前景工作。

| 位置 | 負責內容 | 常見修改 |
| --- | --- | --- |
| `custom_func.c` | 初始化順序、前景協定處理、App 工作與文字 Log | 加入 App 初始化及週期工作 |
| `hal/can` | CAN profile、pin／clock binding、RX queue、TX completion | CAN port、timing 與板端配置 |
| `hal/device` | MCU／周邊與板端 API | UART、timer、GPIO 與板端移植 |
| `hal/image` | Metadata profile／parser、映像、CRC 與交接相關 API | 映像契約及架構相關驗證 |
| `hal/flash` | FCL、Flash geometry 與擦寫 adapter | 目標 Flash 幾何與 RAM 執行配置 |
| `hal/isp` | CAN 或串列更新／Transfer 引擎 | 通訊狀態、封包、staging 與重送 |
| 工程根目錄的設定 header | App 發行、MCU／Flash、介面、IRQ、RAM handoff | 對應契約的可編輯輸入 |
| `src`／`generated_projection` | SC 原稿及工程受控產物 | SC 設定<br>生成檔由建置流程維護 |

- 各工程保留實際使用的目錄。
- Flash library 原廠檔案維持既有結構。
- 程式內的英文註解說明 API 邊界與關鍵條件。
- 完整 App 編輯步驟見 [App 設定與 IRQ](app-development.html#rh850-app-editing)。


```mermaid
flowchart LR
    MAIN["工程 main / startup"] --> INIT["custom_func.c<br/>hardware_init"]
    MAIN --> LOOP["custom_func.c<br/>loop"]
    INIT --> HAL["本工程 HAL APIs"]
    LOOP --> HAL
    HEAD["本工程 C 設定 header"] --> BUILD["CS+ pre / post build"]
    BUILD --> OUT["identity / vectors / BIN / HTML"]
```



- SC 原稿與自訂入口分開維護：先在SC調整周邊，產生後使用本工程的受控projection與來源註冊。
- `main.c`／startup adapter接入`hardware_init()`及`loop()`。
- 新增App功能放在`custom_func.c`，不新增第二個main。


<a id="guide-porting-7"></a>

#### Code Flash 擦寫：ROM 儲存與 RAM 執行

<a id="rh850-flash-ram"></a>



##### Flash library 與 RAM 執行

Boot 使用 RH850 FCL internal-handler mode。
`Device_FlashInit()` 依序執行 `R_FCL_Init()`、`R_FCL_CopySections()` 與 `R_FCL_CMD_PREPARE_ENV`，再讀回並核對 Flash block 數量與邊界。
程式區段與呼叫鏈需符合 FCL 的 RAM 執行條件，傳輸介面本身不直接呼叫 library。

| 階段 | 對應程式／動作 | 核對內容 |
| --- | --- | --- |
| 設定 | 工程註冊的 `fcl_descriptor.c` 與 FCL 設定 | MCU、時脈、工作區與 library 模式 |
| 建立執行環境 | `hal/flash/device_flash.c` 的 `Device_FlashInit()` | RAM 位址、copy 成功、PREPARE_ENV 與 geometry |
| 擦除 | `Device_FlashErase()` | 已完成初始化、App block 邊界及 Boot 保護 |
| 寫入 | `Device_FlashWritePage()` | 256-byte page 對齊、buffer 對齊及 App 範圍 |
| 讀取／驗證 | `hal/image` 的映像及 RAM reader API | Metadata、完整 CRC、入口與 IRQ 目的地 |
| 建置後檢查 | `tools/device_build.ps1` 與相關 guard | 實際 linker map、RAM copy extent 與受限執行鏈 |

CAN 的 64-byte 更新區塊先累積於 RAM，形成完整 256-byte Flash page 後才寫入。
最後不足一頁的部分以 FF 補齊。區塊 ACK、實體 page 寫入與 END 完整映像驗證分別代表不同階段。

```mermaid
flowchart TD
    INIT["FCL Init / CopySections / PREPARE_ENV"] --> GEOM{"Flash geometry 符合工程？"}
    GEOM -- 否 --> BLOCK["保留診斷，拒絕擦寫"]
    GEOM -- 是 --> STAGE["驗證更新契約，累積 RAM page"]
    STAGE --> RANGE{"App 範圍與對齊通過？"}
    RANGE -- 否 --> BLOCK
    RANGE -- 是 --> FLASH["IRQ 遮罩下執行 FCL RAM 擦寫鏈"]
    FLASH --> VERIFY["完整映像 / CRC / 入口 / IRQ 檢查"]
    VERIFY --> REPLY["成功回覆完成傳送後，交接或 reset"]
```

- RAM reader 處理可能空白或更新中斷的 Flash 資料，並依現有 API 暫時處理 data ECC 控制後恢復設定。
- 這是映像資料讀取流程。
- 電氣時序、ECC fault 與中斷／斷電測試分別依實板條件驗證。




<a id="guide-porting-8"></a>

#### 映像 CRC32 與硬體 CRC

| 項目 | 工程規格／選擇依據 |
| --- | --- |
| 完整映像CRC | CRC32/ISO-HDLC，reflected polynomial EDB88320h，initial／final XOR FFFFFFFFh |
| 計算範圍 | App BIN除末端4bytes<br>包含entry、Metadata、exception／INTBP、code與填充 |
| 軟體後端 | `hal/image/device_image.c` 的 `Device_Crc32Update()`／`Device_Crc32()` |
| Flash讀取 | 由安全read callback提供RAM資料<br>CRC算法不直接依賴CAN、FCL或周邊暫存器 |
| 使用軟體CRC的作用 | PC封裝器與各MCU使用相同輸入、byte順序及check vector，可逐byte比對 |
| 換成硬體後端 | 先核對poly、reflection、seed、final XOR、餵入順序及尾數處理，再用相同向量與實際BIN比對 |

- 標準檢查字串`123456789`的結果為`CBF43926h`。
- 更換CRC後端可以保留相同映像格式。
- 讀取Code Flash的ECC及RAM執行條件仍由平台API負責。
- 演算法與完整位址範圍見 [CRC參考](reference.html#rh850-crc-reference)。


<a id="guide-porting-9"></a>

### 4. 固定向量介面

| 項目 | RH850 App規格 |
| --- | --- |
| App entry | 10000h的跳轉入口 |
| Exception table | EBASE=10200h，32個16-byte slots |
| EIINT table | INTBP=10400h，512個4-byte handler addresses |
| Mapping輸入 | `app_irq_handlers.h`，數字為EIINT channel index |
| 交接時 | Boot遮罩IRQ、停止周邊，設定App EBASE／INTBP及PSW.EBV後進入App startup |
| App IRQ時 | table reference直接使用App table<br>CC-RH ISR以EIRET返回 |

- 新增ISR與mapping的完整步驟見 [App Vector Table](app-development.html#rh850-app-editing)。
- 表格位置與大小固定。
- Boot／App各自連結並各自驗證目的地。


<a id="guide-porting-10"></a>

### 5. 設定檔與建置

| 類型 | 使用者編輯 | 建置核對 |
| --- | --- | --- |
| App identity／IRQ | `app_image_config.h`／`app_irq_handlers.h` | pre-build產生identity／512-entry table |
| MCU／Flash／ISP | `image_metadata_config.h`及介面設定header | 兩映像契約、linker、實際timing／pin |
| RAM／Flash API | `hal/device`／`hal/image`／`hal/flash` | ECC、FCL copy extent、Flash geometry及受限呼叫鏈 |
| 使用者流程 | `custom_func.c` | source registration、連結入口及初始化順序 |

- 以 CS+ 開啟所選工程的 `.mtpj`，執行 **Build／Rebuild**。
- CS+ 自動執行工程既有的 pre/post-build hooks。
- 選用命令列入口見 [CS+ 建置與選用命令列](app-development.html#rh850-build-products)。
- 每次只建置選定工程。
- App-only不需要Boot checkout，也不重建或改寫Boot產物。


<a id="guide-porting-11"></a>

### 6. 初次安裝與後續更新

1. 依板端MCU、clock與工程契約準備Boot及App<br>保留燒錄器／CS+可辨識的帶位址檔。
2. 安裝Boot使用`boot0000_FFFF.hex`<br>直接安裝App使用`flash_app_variable_CRC.hex`，分別核對燒錄範圍。
3. 透過ISP更新App時，在Tool載入該App的`*_update.bin`<br>依discovery結果進入Boot再更新。
4. 完成後核對END、App確認、live identity及獨立Log<br>報告由Tool保留。

產物差異集中於 [建置與使用產物](app-development.html#rh850-build-products)，操作步驟見 [Tool入口](tool-guides.html)。

<a id="guide-porting-12"></a>

### 7. 啟動與更新流程

Boot每次啟動檢查映像與向量，更新前另檢查Metadata／policy，完整回覆完成才執行後續交接。
狀態與分支集中於 [Boot啟動與更新](can-device.html#rh850-boot-flow)，Flash資料累積見 [更新區塊與Flash交接](can-fd-device.html#rh850-can-page-flow)。

<a id="guide-porting-13"></a>

### 8. App 變更與驗證

#### 平台移植核對



| 變動 | 一起核對的內容 |
| --- | --- |
| MCU／Flash 容量 | device header、FCL 支援、block geometry、RAM／ECC 範圍 |
| Boot 大小／App 起點 | 兩個工程的 image contract、entry、EBASE／INTBP、linker、封裝與 Tool 契約 |
| IRQ mapping | 硬體 EIINT index、global ISR、SC、產表與實際目的地 |
| CAN port／速率 | pins／transceiver、driver timing、資源配置、Boot／App metadata 與 Tool |
| UART／I2C／Xmodem | 獨立資料介面、Log、rate／address、IRQ 與完整回覆後動作 |

App 功能、版本與既定 IRQ mapping 的修改使用 App-only 建置。
改動跨映像的配置時，分別更新並核對搭配安裝的 Boot 與 App。
<!-- RH850_PORTING_CHAPTER_END -->

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF（繁體中文）](FLASH_LIBRARY_WORKSHOP_RH850_zh-Hant.pdf) · [PDF（English）](FLASH_LIBRARY_WORKSHOP_RH850_en.pdf)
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

<a id="flash-only-rh850"></a>

### RH850/F1KM-S1：CS+、FCL 與交接逐步配置

[先完成共同流程與驗收設定](#flash-library-workshop)

本路徑使用 `R7F701684`、CPU `120 MHz`、Code Flash `1 MiB` 與目前 EVM。其他 F1KM part 的容量／block table 不能直接套用。

#### 1．建立 CS+ Boot／App

1. 選 `File → New → Create New Project`，分別建立 Boot 與 App，選 `RH850`、`CC-RH` 與器件 `R7F701684`。
2. 設定板卡 clock：外部 `16 MHz`、CPU `120 MHz`。先讓 GPIO／timer／獨立 Log 正常，不把資料周邊當成 Flash 初始化條件。
3. 透過 `Add → Add Files` 加入本工程的 vendor startup、clock／system 產生碼、library、assembly adapter 與必要的 reset／IRQ helper。不能同時註冊兩份 reset 或中斷表。
4. Boot 的 reset 起點保持 `0`，Boot 載入範圍必須小於 `0x10000`。App entry `0x10000`、exception table `0x10200`、完整 INTBP table `0x10400`、一般 code `0x11000`。
5. 在 compiler Property 的 linker section 設定對照[Boot 工程](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART)與 [App 工程](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app)的 `.mtpj`，保留 section 名稱與 CPU ABI。
6. 自訂協定工程不註冊 Metadata／descriptor source 或範例封裝 hooks。保留入口、exception／IRQ 空間及未使用洞，依共同 raw BIN 流程打包。

#### 2．加入 FCL 與 RAM 配置

1. 加入 `FCL`、`FCL_user` 的原廠 source／header 與本工程 include path，使用 [FCL Type T01 手冊](https://www.renesas.com/en/document/apn/rh850-code-flash-libraries)。
2. `FCL_user/fcl_cfg.h` 保留 `R_FCL_NO_BFA_SWITCH` 與 `R_FCL_HANDLER_CALL_INTERNAL`。這些是所選 F1KM 路徑，不能任意換成其他器件的 FCU copy 選項。
3. `fcl_descriptor.h` 設 CPU frequency `120`、工作 RAM `0xFEDF8000`。linker 將 `FCL_RESERVED` 放在此處，大小 `0x7000`，Boot／App 的一般 RAM 與 stack 都不得重疊。
4. 在一般 read mode 呼叫 `R_FCL_Init()`，成功後呼叫 `R_FCL_CopySections()`。依目前 internal-handler 模式，以 `FCLUser_Open()`／`FCLUser_Close()` 包住 `R_FCL_Execute()`。
5. 第一個 request 設 `R_FCL_CMD_PREPARE_ENV`，要求最終 status `R_FCL_OK`。request 與 data buffer 存在 RAM 且保持有效，整個呼叫保存／關閉 IRQ。
6. 查詢 `R_FCL_CMD_GET_BLOCK_CNT` 與 `R_FCL_CMD_GET_BLOCK_END_ADDR`，核對完整容量及第一個 App block。低位址八個 `8 KiB` block 之後，App 使用 `32 KiB` block。
7. 例如 App 起點 `0x10000` 對應 erase index `8`，`0x18000` 對應 index `9`。request `R_FCL_CMD_ERASE` 的 count `1` 表示一個 block，不能使用 `address / 0x8000` 當 index。
8. `R_FCL_CMD_WRITE` 使用 destination address、count `1` 與四 位元組 對齊的 RAM buffer，代表一頁 `256` 位元組。頁面完成、read mode 恢復後才 readback。
9. 依[完整 Flash adapter](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 geometry 檢查建立範圍閘門。不能在 Flash busy 時印 Log、跑 Flash-resident ISR 或開始下一個 request。

#### 3．IRQ、Boot→App 與 App→Boot

1. 保留 App 的完整 `512` 項 IRQ table 及 exception table，未使用項目指向 default handler。新周邊的 IRQ mapping 依器件生成設定加入。
2. Boot 與 App startup 都初始化需要的 RAM ECC，並保留 `0xFEDFFFF0` 起的交接區。不可在讀取未初始化 Flash／RAM 前跳過器件的 ECC 安全流程。
3. Boot 先檢查 raw image checksum、entry 與完整向量。停止資料與 timer、保存 handoff 後，使用[實際 CPU assembly](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/device/device_cpu.asm)的 `Device_JumpAsm()`。
4. 該路徑 DI、設定 INTBP `0x10400`、EBASE `0x10200`、PSW 狀態並 `synci`，最後 branch 到 `0x10000`。App 從 startup 建立自己的 stack、gp／ep 與 data／BSS。
5. App 的自訂 return 服務完整送出回覆後，呼叫 `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`。從目前 `custom_func.c` 保留此函式及 reset helper，無須保留 ISP parser。
6. Boot 驗證 request／complement 與 reset 原因，消費一次性要求後停留。冷啟動不信任殘留 RAM request，沒有有效 App 也停留 Boot。

RH850 的 raw image checksum／readback 保留 `hal/device/device_read.c`：先 `Device_ReadPrepare()` 複製 RAM reader，再用 `Device_FlashRead()`。保留 `RAM_READ` 與 `READ_RAM` section、ECC 設定保存及還原，避免更新中斷後讀取未寫入區域造成例外。

若修改 App 起點，assembly 中 INTBP、EBASE、entry 與 App linker 必須同時修改。只改 C header 的容量不會改變這些固定 branch。
<!-- FLASH_LIBRARY_WORKSHOP_END -->

---

[上一主題：串列 ISP 共用工程與協定契約](serial-device.html) · [指南入口](index.html) · [下一主題：Flash、Metadata 與 CAN 封包參考](reference.html)
