[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# App Metadata 與 IRQ

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RA6M3](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RA6M3](flash-library-ra6m3.html#flash-only-ra6m3) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/app-development.html) · [RH850](../slide_boot_loader_for_RH850/app-development.html) · [RA6](../slide_boot_loader_for_RA6/app-development.html) · [U5L](../slide_boot_loader_for_U5L/app-development.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [App 設定與產物](#app-settings)
- [新增 IRQ 與向量驗證](#app-vectors)
- [App 命令與返回 Boot](#app-enter-boot)

<a id="app-settings"></a>

## App 設定與產物

- 在所選 App 的 `app_image_config.h` 編輯版本與更新政策。
- `isp_project_config.h` 與 FSP 設定共同決定資料介面，須與配對 Boot 一致。
- `package_image.ps1` 為 IDE 建置 hook，從真實 ELF 產生 Metadata、完整 CRC 與更新 BIN。
- App HEX／BIN 僅涵蓋 App 區域。App-only 建置不修改配對 Boot。
- [逐 byte 欄位與位址換算](reference.html#ra6m3-metadata)。

<a id="app-vectors"></a>

## 新增 IRQ 與向量驗證

1. 在 App `configuration.xml` 設定 FSP 周邊與 IRQ callback。
2. Generate Project Content 後檢查 `ra_gen/vector_data.*` 與 `hal_data.*`。
3. 保留 112-entry A3V1 table 與 512-byte alignment。
4. 建置後檢查 entry prefix、descriptor 與全部 vectors。

有效 handler 必須為 App 程式區內的 Thumb address，不能指向 Metadata、RAM、FF gap 或 CRC trailer。未使用的 ICU entries 為零。Boot 執行 Code Flash PE 時使用自己的 RAM IRQ closure。

<a id="app-enter-boot"></a>

[依型號與介面查看實際 App 返回程式](#profile-enter-paths)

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

完整命令與 Status 見 [共用協定來源](protocols.html)。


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

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### 各型號與介面的 App 返回程式

以下列出實際 App 前景服務、回覆條件與配對 Boot 的消費位置。這些程式需連同原有 parser、driver、timer、metadata、IRQ 與保留 RAM 契約留下。

<a id="enter-profile-ra6m3-i2c"></a>

#### RA6M3 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-ra6m3-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-ra6m3-uart"></a>

#### RA6M3 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-ra6m3-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-ra6m3-xmodem"></a>

#### RA6M3 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| 回覆與動作條件 | `src/hal/isp/ra6m3_isp_runtime.c`：`Ra6m3BusReplyComplete()` 才執行 `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` 或期限到達時清除 pending |
| 要求、reset 與 Boot 消費 | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`src/hal/device/ra6m3_handoff.c` 的 `Ra6m3TakeBootRequest()` 消費一次性 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-ra6m3-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<!-- PROFILE_ENTER_PATHS_END -->
