[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader 整體架構

Boot／App／Host 分工、啟動驗證、更新流程與 RAM 交接。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| Boot、App 與 Host 的責任 | [閱讀](#boot-architecture) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-architecture) |
| 啟動、更新與交接 | [閱讀](#boot-app-handoff) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="boot-architecture"></a>

## Boot、App 與 Host 的責任

[共用整體架構與生命週期](../slide_boot_loader_for_RL78/architecture.html#boot-architecture)集中說明 Tool、bridge、Boot 與 App 分工。

<a id="boot-app-handoff"></a>

## 啟動、更新與交接

- RH850 保留 64 KiB Boot，App 以 R8V1 契約交接 EBASE／INTBP。
- RAM 與 ECC 初始化須避開交接區。
- 各介面的實際保留位址見該頁 MCU 工程表。


- [共用啟動與更新流程圖](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff)：適用共用 ISP 生命週期，不代表沿用 RL78 位址或 Flash driver。
- [ENTER、正常 reset 與保留 RAM 的共用條件](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff)
- [RH850 startup、FCL RAM 與 Flash 移植](porting.html)
- [512-entry IRQ table 與 App 設定](app-development.html)

<!-- APP_ENTER_MECHANISM_BEGIN -->
<a id="app-enter-boot"></a>

[依型號與介面查看實際 App 返回程式](#profile-enter-paths)

## App 返回 Boot 的機制

[共用返回流程](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)說明 ENTER、回覆完成與重置的順序。RH850 使用自己的保留 RAM 與啟動契約。

1. 串列 App 的 `custom_func.c` 在 `hardware_init()` 執行 `RuntimeStart()`，並由 `loop()` 持續呼叫 `RuntimePoll()`，處理串列命令與待執行動作。
2. 串列回覆完成後，`Action()` 呼叫 `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`，寫入返回要求並觸發 reset。
3. Boot 讀取返回要求，驗證映像並停留於更新服務。正常啟動及後續交接仍使用 R8V1 的 EBASE／INTBP 契約。

- 保留區為 `0xFEDFFFF0..0xFEDFFFFF`。Linker、startup 與 RAM／ECC 初始化均須避開此區。
- UART／Xmodem 的資料介面是 RLIN31，Log 使用獨立 RLIN30。I2C 使用 RIIC1。
- I2C 的完整回覆還需要最後 NACK／STOP 與預取資料計數，不能以放入傳送暫存器當作完成。
- 回覆失敗、逾時或放棄會取消串列待執行動作。UART0 的 z/Z 是獨立正常重置。
- CAN／CAN FD 保留各自的控制命令與回覆路徑，見[介面流程](can-device.html#guide-can-device-4)。

[Tool 操作與狀態確認](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update) · [啟動與移植](porting.html)
<!-- APP_ENTER_MECHANISM_END -->

<a id="platform-differences"></a>

## RL78 與 RH850 的實作差異

| 項目 | RL78 | RH850/F1KM |
| --- | --- | --- |
| Boot 分區與 App 起點 | 依型號與工程配置，不由其他系列容量推定 | 本系列範例保留 64 KiB Boot，App 從 0x10000 開始 |
| Flash backend | F13 FSL、F24 RFD Type02、G16 RFSP、G22 RFD Type01 | FCL<br>準備環境與需要的程式／資料位於 RAM |
| App IRQ 交接 | 各 MCU 的固定向量／dispatcher 與 IRQ ABI | R8V1、EBASE／INTBP 與 512-entry IRQ table |
| RAM 交接 | 保留區與 startup／stack／BSS 設定依各 MCU 工程 | 保留 0xFEDFFFF0..0xFEDFFFFF，ECC 初始化避開交接區 |
| 通訊周邊 | 各工程的 CAN、SAU UART 或 IICA | CAN／CAN FD、RLIN31 或 RIIC1<br>RLIN30 為獨立 Log |

各介面的收包、CRC、完整回覆與失敗狀態由介面流程說明：[CAN／CAN FD 啟動與更新](can-device.html#guide-can-device-4)／[I2C](i2c-device.html#i2c-boot-flow)／[UART](uart-device.html#uart-boot-flow)／[Xmodem](xmodem-device.html#xmodem-boot-flow)。

<!-- MODEL_BOOT_FLOWS_BEGIN -->
<a id="model-boot-flows"></a>

## 依型號與介面確認 Boot 流程

- 更新生命週期相同。
- 初始化順序、停留條件與 CPU 交接仍以所選工程為準。

| 型號／介面 | 啟動順序 | 停留／退出條件 | App 交接 |
| --- | --- | --- | --- |
| <a id="boot-flow-rh850-can"></a>RH850 / CAN | ECC/RAM 初始化避開交接區。<br>讀取 cookie，初始化周邊後驗證映像。 | 有效 App 且非 ENTER 要求時啟動。<br>ENTER 的閒置退出受尚未開始更新條件限制。 | 停止 CAN／RLIN31／RIIC1 等本工程周邊，設定 App owner。<br>依 R8V1 交接 EBASE/INTBP 與 App entry。 |
| <a id="boot-flow-rh850-can-fd"></a>RH850 / CAN FD | ECC/RAM 初始化避開交接區。<br>讀取 cookie，初始化周邊後驗證映像。 | 有效 App 且非 ENTER 要求時啟動。<br>ENTER 的閒置退出受尚未開始更新條件限制。 | 停止 CAN／RLIN31／RIIC1 等本工程周邊，設定 App owner。<br>依 R8V1 交接 EBASE/INTBP 與 App entry。 |
| <a id="boot-flow-rh850-uart"></a>RH850 / UART | ECC/RAM 初始化避開交接區。<br>讀取 cookie，初始化周邊後驗證映像。 | 有效 App 且非 ENTER 要求時啟動。<br>閒置退出還須映像有效、未 dirty、未 active。 | 停止 CAN／RLIN31／RIIC1 等本工程周邊，設定 App owner。<br>依 R8V1 交接 EBASE/INTBP 與 App entry。 |
| <a id="boot-flow-rh850-i2c"></a>RH850 / I2C | ECC/RAM 初始化避開交接區。<br>讀取 cookie，初始化周邊後驗證映像。 | 有效 App 且非 ENTER 要求時啟動。<br>閒置退出還須映像有效、未 dirty、未 active。 | 停止 CAN／RLIN31／RIIC1 等本工程周邊，設定 App owner。<br>依 R8V1 交接 EBASE/INTBP 與 App entry。 |
| <a id="boot-flow-rh850-xmodem"></a>RH850 / Xmodem | ECC/RAM 初始化避開交接區。<br>讀取 cookie，初始化周邊後驗證映像。 | 有效 App 且非 ENTER 要求時啟動。<br>閒置退出還須映像有效、未 dirty、未 active。 | 停止 CAN／RLIN31／RIIC1 等本工程周邊，設定 App owner。<br>依 R8V1 交接 EBASE/INTBP 與 App entry。 |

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
| RH850 / CAN | `65,536` | `46,724` | `48,272` | `17,264` |
| RH850 / CAN FD | `65,536` | `46,704` | `48,252` | `17,284` |
| RH850 / UART | `65,536` | `32,042` | `33,592` | `31,944` |
| RH850 / I2C | `65,536` | `33,670` | `35,220` | `30,316` |
| RH850 / Xmodem | `65,536` | `33,002` | `34,552` | `30,984` |
<!-- MODEL_BOOT_FLOWS_END -->


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### 各型號與介面的 App 返回程式

以下列出實際 App 前景服務、回覆條件與配對 Boot 的消費位置。這些程式需連同原有 parser、driver、timer、metadata、IRQ 與保留 RAM 契約留下。

<a id="enter-profile-rh850-can"></a>

#### RH850/F1KM-S1 / CAN

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| 初始化與前景服務 | `hardware_init()`：`RuntimeStart()`、`Device_CanInit()`<br>`loop()`：`Device_CanRead()` 與控制命令處理 |
| 回覆與動作條件 | `loop()` 以 `Device_CanSend()` 成功且 status 為零作為返回條件 |
| 要求、reset 與 Boot 消費 | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>保留 `0xFEDFFFF0..0xFEDFFFFF`，Boot `hardware_init()` 消費 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-rh850-can)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-rh850-can-fd"></a>

#### RH850/F1KM-S1 / CAN FD

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |
| 初始化與前景服務 | `hardware_init()`：`RuntimeStart()`、`Device_CanInit()`<br>`loop()`：`Device_CanRead()` 與控制命令處理 |
| 回覆與動作條件 | `loop()` 以 `Device_CanSend()` 成功且 status 為零作為返回條件 |
| 要求、reset 與 Boot 消費 | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>保留 `0xFEDFFFF0..0xFEDFFFFF`，Boot `hardware_init()` 消費 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-rh850-can-fd)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-rh850-uart"></a>

#### RH850/F1KM-S1 / UART

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RH850_S1_ISP_Boot_loader_UART_app` |
| 初始化與前景服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| 回覆與動作條件 | `RuntimePoll()` 由 `IspBusReplyComplete()` 放行 `Action()` |
| 要求、reset 與 Boot 消費 | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>保留 `0xFEDFFFF0..0xFEDFFFFF`，Boot `hardware_init()` 消費 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-rh850-uart)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-rh850-i2c"></a>

#### RH850/F1KM-S1 / I2C

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app` |
| 初始化與前景服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| 回覆與動作條件 | `RuntimePoll()` 由 `IspBusReplyComplete()` 放行 `Action()`<br>`IspBusReplyIdle()` 取消被放棄的 pending action<br>RIIC 的 NACK／STOP 才結束回覆 |
| 要求、reset 與 Boot 消費 | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>保留 `0xFEDFFFF0..0xFEDFFFFF`，Boot `hardware_init()` 消費 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-rh850-i2c)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<a id="enter-profile-rh850-xmodem"></a>

#### RH850/F1KM-S1 / Xmodem

| 保留點 | 實際程式與條件 |
| --- | --- |
| App 工程 | `Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app` |
| 初始化與前景服務 | `hardware_init()`：`RuntimeStart()`<br>`loop()`：`RuntimePoll()` |
| 回覆與動作條件 | `RuntimePoll()` 由 `IspBusReplyComplete()` 放行 `Action()` |
| 要求、reset 與 Boot 消費 | `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`<br>保留 `0xFEDFFFF0..0xFEDFFFFF`，Boot `hardware_init()` 消費 cookie |
| 導入與核對 | [本介面工程、分區與操作](project-integration.html#porting-profile-rh850-xmodem)<br>先驗證 INFO → ENTER → Boot INFO，再開放更新 |

<!-- PROFILE_ENTER_PATHS_END -->

---

[指南入口](index.html) · [下一主題：ISP 封包格式入口](protocols.html)
