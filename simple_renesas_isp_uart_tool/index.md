[知識庫首頁](../)

<a id="article_top"></a>

# Simple Renesas UART ISP Tool

R-Car U5L UART 直連 ISP 工具的操作指南，包含韌體更新、Log 判讀與 Boot／App 移植。

使用 `FirmwareUpgradeUartTool.exe`，透過直接連到 MCU 的 USB-UART adapter 更新 App BIN。MCU 需先安裝相容的 ISP Boot。

本例使用下列 R-Car U5L4 Basic Boot Loader 配對工程。

- Boot：`Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART`
- App：`Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app`

ISP 資料採 framed UART。ISP COM 指連到 RLIN30 的 USB-UART adapter，診斷 COM 指連到 RLIN31 的板載 VCOM。以 Windows 裝置管理員當下顯示的連接埠為準，依 adapter 接線辨識用途。下方 Log 使用 `<ISP COM>` 代表實際選取的連接埠。

下方文字 Log 保留 Tool v0.1.0.006 的實機範例，由 **ISP-DEMO-B v1.0.1** 更新至 **ISP-DEMO-C v1.0.2**。兩個 BIN 均為 21,684 bytes，CRC32 分別為 `375F6FA9` 與 `1878DDEC`。

截圖取自 Tool v0.1.0.009 的多次操作，COM 編號與本機路徑已遮蔽。圖中的版本、大小或 CRC32 依當次載入的 BIN 而定。

<a id="connection-and-workflow"></a>

## 接線與操作

- Adapter TX 接 MCU ISP RX，adapter RX 接 MCU ISP TX，並共地。使用與 MCU I/O 相容的 TTL／CMOS 電位，格式為 8-N-1，無流量控制。
- 診斷終端使用獨立 UART。ISP COM 由 Tool 專用。
- 在 e² studio 安裝 Boot 後，結束 Debug 並確認診斷 UART 出現 Boot 或 App 啟動訊息。接著以 standalone 模式更新配對 App 工程的 BIN。U5L4 範例使用 RLIN30 做 115200 baud 的 ISP，RLIN31 做診斷 Log。

<a id="step-1"></a>

### 第一步　選擇 COM 與 Device baud，開啟連線

1. 在第一列的 **COM** 選取 ISP adapter，將 **Device baud** 設成韌體對應的速度。若 adapter 未列出，按 **Refresh**。
2. 按 **Open + Sync Device**，以 Direct UART 開啟 ISP 連線。
3. 確認連線區顯示正確的 MCU，以及目前的 **App** 或 **Boot** 角色。

![Direct connection 區顯示 COM、Device baud、Refresh 與 Open + Sync Device](screenshots/direct-connection.png)

*在 **Direct connection** 選擇 ISP adapter 與 Device baud，再按 **Open + Sync Device**。*

U5L4 連線時的 Tool Log 截錄

```text
[21:22:25] Direct UART open/sync: <ISP COM> / 115200 / 8-N-1. No Host Link probe or bridge commands.
[21:22:25] Direct sync connected. Idle INFO probes continue; Cancel pauses sync, Close COM stops it.
```

若 COM 已開啟但 MCU 尚未回覆，畫面顯示 `COM open / waiting for sync`，Tool 會持續送唯讀 INFO。按 **Discover / Resume Sync** 可主動讀取目前角色，或恢復已暫停的同步。以下是兩種裝置狀態的實機探索截錄。

```text
[21:33:08] Live U5L4 / R7F711002AEBFP | Boot | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
[22:02:01] Live U5L4 / R7F711002AEBFP | App | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
```

<a id="step-2"></a>

### 第二步　載入與核對 App BIN

1. 按 **Load App BIN**，選擇 App 工程 `e2studio/Debug` 產出的 `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app_update.bin`。
2. 查看 **File size**、**Calculated CRC32** 與 **Trailer CRC32**。本次載入 1.0.2，畫面顯示 `21684 bytes`，兩個 CRC 欄都為 `0x1878DDEC`。
3. 確認 **CRC comparison** 為 `MATCH`、**Metadata** 為 `VALID`。使用 **Details / Preflight** 核對 live MCU、介面、App 位址、分區與政策。

本機檔案檢查完成後，進度區顯示 `Idle / BIN inspected`，Tool Log 顯示下列通用完成訊息。檔案大小、CRC 和 Metadata 顯示在 BIN validation 區。

```text
[22:02:04] Operation completed: Operation completed.
```

![BIN validation 區顯示大小、計算 CRC32、檔尾 CRC32、MATCH 與 VALID](screenshots/bin-validation.png)

*核對兩個 CRC32 欄位，再確認 **CRC comparison** 為 **MATCH**、**Metadata** 為 **VALID**。*

<a id="step-3"></a>

### 第三步　依裝置目前狀態進入 Boot

![Update 區在尚未同步時停用 Enter Boot 與 Start Device Update](screenshots/update-panel.png)

*尚未同步時，**Enter Boot** 和 **Start Device Update** 會停用。*

| 目前狀態 | 操作 | 預期結果 |
| --- | --- | --- |
| 已有有效 App 且 Tool 顯示 **App** | 按一次 **Enter Boot**。等 Tool 確認 **Boot** 後再執行更新。 | Tool Log 顯示下方 Boot 確認訊息。U5L4 診斷終端顯示 `ISP ENTER reply complete; reset to Boot`。 |
| 尚未安裝 App 或 App 無效，Tool 顯示 **Boot** | 完成 BIN 檢查後，直接執行 **Start Device Update**。 | U5L4 診斷終端顯示 `App blank/invalid; Boot recovery required`，Tool 的探索訊息顯示 `\| Boot \|`。 |
| 已有有效 App，但裝置目前已在 **Boot** | 確認 live 角色為 **Boot**，在閒置期限前開始更新。 | 裝置保持 **Boot**，直到跳回 App 或開始更新。 |

![同步區顯示 App，Enter Boot 可按，Start Device Update 停用](screenshots/app-before-enter-boot.png)

*已同步到 **App** 時，按 **Enter Boot**，等連線區顯示 **Boot**。*

由 App 進入 Boot 時，診斷終端先顯示 App 已送完 ENTER 回覆，接著顯示 Boot 的 reset request `1` 與 FACI0 初始化。出現 `Flash initialization failed` 時，Boot 會禁止寫入。

```text
[22:02:05.839] ISP ENTER reply complete; reset to Boot
[22:02:05.871] RRAM boot request ready; reset request=1
[22:02:05.871] Flash initialization ready; FACI0
```

Tool 收到回覆並確認同一裝置已在 Boot 後顯示下列訊息。

```text
[22:02:06] ISP Boot confirmed. Start Device Update before the valid-App inactivity window expires.
```

若未確認 ENTER 回覆，Tool 會用唯讀 INFO 查明目前狀態。等 Tool 確認 Boot 後再繼續。ENTER 只送一次。

<a id="step-4"></a>

### 第四步　開始更新並核對各階段

1. 按 **Start Device Update**。
2. 核對確認視窗中的裝置、COM、BIN 大小與 CRC32。保持裝置供電，直到 App 啟動確認完成。
3. 查看進度欄。Direct UART 的 Metadata 和資料傳輸在此顯示進度，Tool Log 稍後列出確認結果。U5L4 診斷終端可同時查看裝置端訊息。

![Confirm App update 對話框顯示 MCU、BIN 大小和 CRC32，背景連線狀態為 Boot](screenshots/confirm-app-update.png)

*確認視窗會列出目標 MCU、連接埠、BIN 大小與 CRC32。核對後再開始寫入。*

| Tool 進度 | 裝置或 Tool 的預期輸出 |
| --- | --- |
| `1/5 Metadata` | Tool 將核對後的 256-byte Metadata 送給 Boot。 |
| `2/5 Start` | U5L4 診斷 Log 顯示 `ISP START bytes=21684 CRC32=0x1878DDEC`。 |
| `3/5 Write` | 接收端接受資料時，進度往前。U5L4 的 `ALIVE ... mode=BOOT active=1` 表示更新 session 正在執行。 |
| `4/5 END CRC` | 裝置核對映像 CRC。確認回覆後，Tool 開始確認 App。 |
| `5/5 Confirm App` | Tool 等待裝置重啟，讀取 APP_READY 並比對全部已安裝的 Metadata。 |

診斷終端顯示 Boot 接受 START、更新進行中，以及完成 CRC 驗證與回覆。

```text
[22:02:15.919] ISP START bytes=21684 CRC32=0x1878DDEC
[22:02:16.906] ALIVE count=11 | mode=BOOT active=1
[22:02:19.186] ISP END CRC verified; reply complete; reset to App
```

同一筆更新的 Tool Log 接著顯示等待 App 啟動。

```text
[22:02:19] ISP END CRC acknowledged; waiting for APP_READY and installed identity. No automatic rewrite.
```

![MCU Log 顯示 ENTER、Boot reset request 1、START、active=1、END CRC 驗證與 reset request 2](screenshots/mcu-boot-update-log.png)

*另一筆更新從 125 ms 的 App 進入 Boot。START 接受 21,692 bytes、CRC32 `41A72C76`，END CRC 驗證後重新啟動。*

<a id="step-5"></a>

### 第五步　確認 App 啟動並保存結果

確認畫面顯示 **App confirmed**，Log 有 `[COMPLETE]`。Tool 會核對 END ACK、App 啟動和安裝後的全部 256 bytes Metadata，才回報成功。下方原始 Log 將 END 狀態標為 `END/EOT`，目前 Tool 顯示 `END`。

![Tool 顯示 Device App update complete、COMPLETE、JSON 和 HTML 報告，以及 App confirmed](screenshots/tool-update-complete.png)

*Tool 核對 END 回覆、App 啟動與已安裝的全部 256 bytes Metadata 後顯示 **App confirmed**。*

```text
[22:02:20] UART ISP; input=21684; CRC32=0x1878DDEC; END acknowledged; APP_READY and all256 installed metadata bytes match.
[22:02:20] UART program state: last confirmed=app_confirmed; START=acknowledged; END/EOT=acknowledged; accepted bytes=21684 (session acceptance); END/EOT ms=14
[22:02:20] Report: JSON / HTML saved for this operation.
[22:02:20] Operation completed: [COMPLETE] App CRC and startup confirmed; device bus released; COM open.
```

診斷終端顯示更新完成後的 reset request `2`、新 App 的版本與 CRC，再出現 `APP_READY` 與每秒一筆 `ALIVE`。

```text
[22:02:19.186] RRAM boot request ready; reset request=2
[22:02:19.219] U5L4 UART ISP App | ISP-DEMO-C | v1.0.2 build=20261221 | LED toggle=125 ms
[22:02:19.250] App valid bytes=21684 CRC32=0x1878DDEC
[22:02:19.250] APP_READY; RLIN30 ISP; RLIN31 Log; Z/z = normal reset
[22:02:20.221] ALIVE count=1 | mode=APP demo=ISP-DEMO-C LED toggle=125 ms active=0
[22:02:21.240] ALIVE count=2 | mode=APP demo=ISP-DEMO-C LED toggle=125 ms active=0
```

![MCU Log 顯示 App 合法、CRC32 41A72C76、LED toggle=1000 ms、APP_READY 及 ALIVE](screenshots/mcu-app-ready-log.png)

*Tool v0.1.0.009 的實機更新確認 21,692 bytes、CRC32 `41A72C76` 與全部 256 bytes Metadata 相符。診斷 Log 顯示 **ISP-DEMO-B v1.0.1**、`LED toggle=1000 ms` 和 `APP_READY`，隨後每秒一筆 `ALIVE`。*

按 **Open Last Report** 開啟報告。更新成功、失敗或取消後，JSON／HTML 會寫入 EXE 旁的 `reports/`。操作前按 **Start Log**、操作後按 **Stop Log**，可另存 UTF-8 Tool Log。用完通訊埠後按 **Close COM**，例示訊息為 `COM closed: <ISP COM>.`。

![Log and reports 區顯示 Start Log、Stop Log、Open Last Report 與已儲存 COM 不存在的訊息](screenshots/log-reports.png)

***Log / reports** 提供記錄與報告入口。若出現 **Saved COM is absent**，回到連線區重新選取 ISP adapter。*

<a id="direct-display-and-sync"></a>

## 連線狀態與同步

- 開啟 COM 後，Tool 會用唯讀 INFO 跨 MCU 重啟同步。執行操作或裝置回報正在更新時，會暫停閒置探測。**Cancel** 可暫停閒置同步，**Discover / Resume Sync** 可恢復。
- 需更換 COM 或 Device baud 時，先按 **Close COM** 釋放通訊埠。
- live INFO 會確認裝置角色與身分。回報已安裝有效 App 的裝置也須回傳完整 Metadata。實際更新前，worker 會重新檢查 live 目標與載入的 BIN。
- `Operation completed: Operation completed.` 可能來自開啟 COM、裝置探索或本機 BIN 載入。確認更新結果時，請核對 `app_confirmed` 與 `[COMPLETE]`。

<a id="device-contract"></a>

## 裝置契約

工具使用 framed UART ISP。每筆 WRITE 傳送最多 64 bytes，更新只送一次 END。Boot 回覆 END 後，Tool 確認 APP_READY 和完整的已安裝 Metadata。

<a id="boot-app-flow"></a>

## Boot／App 流程

### Boot 啟動、等待與更新

```mermaid
flowchart TD
  accTitle: R-Car U5L Boot 的三種進入狀態與 UART ISP 更新
  accDescr: Boot 驗證現有 App。更新完成的 reset 可直接交接，其他有效 App 依握手及等待時限決定是否停留。無效 App 留在 Boot recovery。
  Reset([Reset 進 Boot]) --> Check[初始化 FACI0 與 ISP UART，驗證 App]
  Check --> Valid{App 有效？}
  Valid -- 否 --> Ready[停留在 Boot，處理 INFO 與更新命令]
  Valid -- 是 --> Done{reset request 為 2？}
  Done -- 是 --> App([交接至 App])
  Done -- 否 --> Wait[一般 reset 等待 500 ms，ENTER 等待 30 s]
  Wait -- 無活動且等待到期 --> App
  Wait -- 收到 INFO 握手 --> Ready
  Ready -- 閒置且仍有有效 App --> App
  Ready -- 收到 START --> Flash{Flash 已就緒，Metadata 與範圍檢查通過？}
  Flash -- 否 --> Ready
  Flash -- 是 --> Write[接收 WRITE 並寫入 App 分區]
  Write --> End{完整 CRC 驗證及 END 回覆完成？}
  End -- 否 --> Hold[留在 Boot 並依裝置狀態判讀]
  End -- 是 --> Again[設定 request 2 並 reset]
  Again --> Reset
```

### App 啟動、同步與返回 Boot

```mermaid
flowchart TD
  accTitle: R-Car U5L App 的 UART 同步與 ENTER 交接
  accDescr: 已驗證的 App 宣告可用並回覆唯讀查詢。收到 ENTER 時，完整送出回覆後才要求 reset 進 Boot。
  App([Boot 交接至 App]) --> Ready[初始化 ISP UART 並宣告 APP_READY]
  Ready --> Loop[處理前景命令，每秒輸出一次 ALIVE]
  Loop -- INFO 或 READ_METADATA --> Info[回覆 App 身分或已安裝 Metadata]
  Info --> Loop
  Loop -- 有效 ENTER --> Reply{ENTER 回覆完整送出？}
  Reply -- 否 --> Loop
  Reply -- 是 --> Boot([設定 request 1，reset 進 Boot])
```

<a id="porting"></a>

## 移植到自有 MCU 工程

**Boot 與 App 都需要整合 ISP 接收及回覆路徑。** 從目標 MCU 和傳輸介面對應的 Boot／App 配對工程開始。下列路徑以 U5L4 工程為例。

- **ISP UART 與時序。** 整合 `src/App` 的 `drv_isp_uart.c`、`board.c`、`timer_service.c` 與對應 header。參照 `src/config/config.h` 調整目標 clock、pin mux、UART RX／TX、IRQ 與向量掛接。使用獨立 UART 做 Log。
- **封包及裝置命令。** 整合 `src/Middleware/isp` 的 `isp_protocol.c`、`isp_device.c` 與共用 header。前景接收迴圈走 `IspStreamFeed`、`IspDeviceProcess`、`IspEncode`。`INFO`（`0x01`）回覆提供 Boot／App 角色、身分、傳輸、baud、分區與已安裝映像狀態。
- **Boot／App 入口與交接。** 連接 `src/App/custom_func.c` 的 `hardware_init()` 與 `loop()`。以 `boot_session.c` 管理 Boot 停留與握手，依目標調整 `drv_handoff.c`、startup 與 vector。App 收到 `ENTER`（`0x02`）後，先送完回覆，再要求 reset 進 Boot。兩個角色各自使用對應的工程編譯定義。
- **Metadata 與映像。** 維持 `u5l_image.c`、image contract header、`user_def.h`、`section.ld` 與封裝的一致性。接上 `READ_METADATA`（`0x08`）及 `APP_READY`，核對 target ID、part、App 起址與容量、IRQ ABI、版本政策和 CRC。
- **Flash 操作。** 透過 Boot 使用者層 `drv_flash.c` 及目標支援的 Flash driver，整合 App 範圍的擦除、寫入、讀取與驗證。

依序確認移植結果。

1. **只有 Boot 時同步。** App 區空白時，按 **Open + Sync Device**，確認回報正確的 **Boot** 與裝置身分。Boot 可以在任何擦寫前以 INFO 回覆。
2. **確認 App 同步。** 安裝有效 App 後，確認 Tool 顯示 **App**，並能完整讀取已安裝 Metadata。UART 有資料時，PC 仍會核對回報的角色、介面和映像契約。
3. **確認 App 進 Boot。** 按一次 **Enter Boot**，核對同一裝置改為回報 **Boot**，並在診斷 UART 確認 ENTER 完整回覆後才 reset。
4. **跑完整更新。** U5L4 範例以 e² studio 建置配對 App，載入產出的 `_update.bin`。更新後核對 CRC、APP_READY 和已安裝的全部 256 bytes Metadata。

<a id="results-and-recovery"></a>

## 結果與復原

- 如出現 `Direct sync pending` 或沒有裝置回覆，核對 ISP COM、baud、協定、TX／RX 交叉、共地、電位以及獨立診斷 UART 的啟動訊息，再用 **Discover / Resume Sync** 重查裝置狀態。
- 更新失敗時，保留 **Error Details**、報告與 MCU Log。`accepted bytes` 代表 session 接收量。安裝結果以映像 CRC 與 APP_READY 確認。
- END 結果未知時，保持供電並先做唯讀探索，釐清 live 狀態。Tool 只送一次 END。
- 直連模式的 Host Link／MCU bridge counters 顯示 **NOT_APPLICABLE**。韌體若支援裝置 UART 診斷，計數代表裝置本次執行的快照。
