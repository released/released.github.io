[知識庫首頁](../)

<a id="article_top"></a>

# Firmware Upgrade UART Tool 操作指南

使用 `FirmwareUpgradeUartTool.exe`，透過直接連到 MCU 的 USB-UART adapter 更新相容的 Boot／App。

範例使用 U5L4 framed UART ISP，**COM11** 為 ISP，**COM7** 為獨立的診斷終端。Log 範例使用 **ISP-DEMO-B v1.0.1**，映像為 21,852 bytes，CRC32 `D25BE831`。COM 編號、檔案大小和 CRC 依實際 adapter 與 BIN 而定。

<a id="connection-and-workflow"></a>

## 接線與操作

- Adapter TX 接 MCU ISP RX，adapter RX 接 MCU ISP TX，並共地。使用與 MCU I/O 相容的 TTL／CMOS 電位，格式為 8-N-1，無流量控制。
- 診斷終端使用獨立 UART。ISP COM 由 Tool 專用。
- 預先安裝相容的 Boot，並使用配對 App 工程的更新 BIN。U5L4 範例使用 RLIN30 做 115200 baud 的 ISP，RLIN31 做診斷 Log。退出 e² studio Debug 後，以 standalone 模式操作更新。

<a id="step-1"></a>

### 第一步　選擇 COM 與 Mode，開啟連線

1. 在第一列的 **COM** 選取 ISP adapter，將 **Device baud** 設成韌體對應的速度。若 adapter 未列出，按 **Refresh**。
2. 在第二列的 **Mode** 選擇 **Direct UART**，按 **Open + Sync Device**。若使用具有配對 XMODEM receiver 的韌體，選 **Direct XMODEM**。
3. 確認連線區顯示正確的 MCU，以及目前的 **App** 或 **Boot** 角色。

U5L4 連線時的 Tool Log 截錄

```text
[21:22:25] Direct UART open/sync: COM11 / 115200 / 8-N-1. No Host Link probe or bridge commands.
[21:22:25] Direct sync connected. Idle INFO probes continue; Cancel pauses sync, Close COM stops it.
```

若 COM 已開啟但 MCU 尚未回覆，畫面顯示 `COM open / waiting for sync`，Tool 會持續送唯讀 INFO。按 **Discover / Resume Sync** 可主動讀取目前角色，或恢復已暫停的同步。以下為已連線後成功探索的 Tool Log。

```text
[21:33:08] Live U5L4 / R7F711002AEBFP | Boot | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
```

<a id="step-2"></a>

### 第二步　載入與核對 App BIN

1. 按 **Load App BIN**，選擇配對工程的 `_update.bin`。
2. 查看 **File size**、**Calculated CRC32** 與 **Trailer CRC32**。此範例顯示 `21852 bytes`，兩個 CRC 欄都為 `0xD25BE831`。
3. 確認 **CRC comparison** 為 `MATCH`、**Metadata** 為 `VALID`。使用 **Details / Preflight** 核對 live MCU、介面、App 位址、分區與政策。

本機檔案檢查完成後，進度區顯示 `Idle / BIN inspected`，Tool Log 顯示下列通用完成訊息。檔案大小、CRC 和 Metadata 顯示在 BIN validation 區。

```text
Operation completed: Operation completed.
```

<a id="step-3"></a>

### 第三步　依裝置目前狀態進入 Boot

| 目前狀態 | 操作 | 預期結果 |
| --- | --- | --- |
| 已有有效 App 且 Tool 顯示 **App** | 按一次 **Enter Boot**。等 Tool 確認 **Boot** 後再執行更新。 | Tool Log 顯示下方 Boot 確認訊息。U5L4 的 COM7 會顯示 `ISP ENTER reply complete; reset to Boot`。 |
| 尚未安裝 App 或 App 無效，Tool 顯示 **Boot** | 完成 BIN 檢查後，直接執行 **Start Device Update**。 | U5L4 的 COM7 顯示 `App blank/invalid; Boot recovery required`，Tool 的探索訊息顯示 `\| Boot \|`。 |
| 已有有效 App，但裝置目前已在 **Boot** | 確認 live 角色為 **Boot**，在閒置期限前開始更新。 | 裝置保持 **Boot**，直到跳回 App 或開始更新。 |

**Enter Boot** 收到 ACK 後的預期 Tool Log

```text
ISP Boot confirmed. Start Device Update before the valid-App inactivity window expires.
```

若未確認 ENTER 回覆，Tool 會用唯讀 INFO 查明目前狀態。等 Tool 確認 Boot 後再繼續。ENTER 只送一次。

<a id="step-4"></a>

### 第四步　開始更新並核對各階段

1. 按 **Start Device Update**。
2. 核對確認視窗中的裝置與 COM。保持裝置供電，直到 App 啟動確認完成。
3. 查看進度欄。Direct UART 的 Metadata 和資料傳輸在此顯示進度，Tool Log 稍後列出確認結果。U5L4 的 COM7 可同時查看裝置端訊息。

| Tool 進度 | 裝置或 Tool 的預期輸出 |
| --- | --- |
| `1/5 Metadata` | Tool 將核對後的 256-byte Metadata 送給 Boot。 |
| `2/5 Start` | U5L4 診斷 Log 顯示 `ISP START bytes=21852 CRC32=0xD25BE831`。 |
| `3/5 Write` | 接收端接受資料時，進度往前。U5L4 的 `ALIVE ... mode=BOOT active=1` 表示更新 session 正在執行。 |
| `4/5 END CRC` | 裝置核對映像 CRC。確認回覆後，Tool 開始確認 App。 |
| `5/5 Confirm App` | Tool 等待裝置重啟，讀取 APP_READY 並比對全部已安裝的 Metadata。 |

```text
[21:33:17] ISP END CRC acknowledged; waiting for APP_READY and installed identity. No automatic rewrite.
```

<a id="step-5"></a>

### 第五步　確認 App 啟動並保存結果

確認畫面顯示 **App confirmed**，Log 有 `[COMPLETE]`。Tool 會核對 END ACK、App 啟動和安裝後的全部 256 bytes Metadata，才回報成功。

```text
[21:33:18] UART ISP; input=21852; CRC32=0xD25BE831; END acknowledged; APP_READY and all256 installed metadata bytes match.
[21:33:18] UART program state: last confirmed=app_confirmed; START=acknowledged; END/EOT=acknowledged; accepted bytes=21852 (session acceptance); END/EOT ms=14
[21:33:18] Report: JSON / HTML saved for this operation.
[21:33:18] Operation completed: [COMPLETE] App CRC and startup confirmed; device bus released; COM open.
```

對應的 U5L4 COM7 診斷 Log 可確認裝置從 Boot 進入 App。

```text
ISP END CRC verified; reply complete; reset to App
U5L4 UART ISP App | ISP-DEMO-B | v1.0.1 build=20261221 | LED toggle=125 ms
App valid bytes=21852 CRC32=0xD25BE831
APP_READY; RLIN30 ISP; RLIN31 Log; Z/z = normal reset
```

按 **Open Last Report** 開啟報告。更新成功、失敗或取消後，JSON／HTML 會寫入 EXE 旁的 `reports/`。操作前按 **Start Log**、操作後按 **Stop Log**，可另存 UTF-8 Tool Log。用完通訊埠後按 **Close COM**，例示訊息為 `COM closed: COM11.`。

<a id="direct-display-and-sync"></a>

## 連線狀態與同步

- 開啟 COM 後，Tool 會用唯讀 INFO 跨 MCU 重啟同步。執行操作或裝置回報正在更新時，會暫停閒置探測。**Cancel** 可暫停閒置同步，**Discover / Resume Sync** 可恢復。
- 需更換 COM、Mode 或 Device baud 時，先按 **Close COM** 釋放通訊埠。
- live INFO 會確認裝置角色與身分。回報已安裝有效 App 的裝置也須回傳完整 Metadata。實際更新前，worker 會重新檢查 live 目標與載入的 BIN。
- `Operation completed: Operation completed.` 可能來自開啟 COM、裝置探索或本機 BIN 載入。確認更新結果時，請核對 `app_confirmed` 與 `[COMPLETE]`。

<a id="device-contract"></a>

## 裝置契約

| Mode | 資料與完成交換 |
| --- | --- |
| **Direct UART** | framed ISP 控制，每筆 WRITE 最多 64 bytes，最後送一次 END。 |
| **Direct XMODEM** | framed ISP 控制、receiver CRC 握手（`C`）、128-byte XMODEM-CRC 資料區塊，最後送一次 EOT。最後 ACK 後仍須確認 APP_READY 與已安裝的 Metadata。 |

U5L4 範例使用 **Direct UART**。Direct XMODEM 需要相符的 Boot／App 契約與 Boot 端 XMODEM-CRC128 receiver。兩種模式的 Tool 進度都包含 `4/5 END CRC`。XMODEM 以 EOT 結束傳輸。

<a id="porting"></a>

## 移植到自有 MCU 工程

**Boot 與 App 都需要整合 ISP 接收及回覆路徑。** 從目標 MCU 和傳輸介面對應的 Boot／App 配對工程開始。下表以 U5L4 工程路徑為例。

- **ISP UART 與時序。** 整合 `src/App` 的 `drv_isp_uart.c`、`board.c`、`timer_service.c` 與對應 header。參照 `src/config/config.h` 調整目標 clock、pin mux、UART RX／TX、IRQ 與向量掛接。使用獨立 UART 做 Log。
- **封包及裝置命令。** 整合 `src/Middleware/isp` 的 `isp_protocol.c`、`isp_device.c` 與共用 header。前景接收迴圈走 `IspStreamFeed`、`IspDeviceProcess`、`IspEncode`。`INFO`（`0x01`）回覆提供 Boot／App 角色、身分、傳輸、baud、分區與已安裝映像狀態。
- **Boot／App 入口與交接。** 連接 `src/App/custom_func.c` 的 `hardware_init()` 與 `loop()`。以 `boot_session.c` 管理 Boot 停留與握手，依目標調整 `drv_handoff.c`、startup 與 vector。App 收到 `ENTER`（`0x02`）後，先送完回覆，再要求 reset 進 Boot。兩個角色各自使用對應的工程編譯定義。
- **Metadata 與映像。** 維持 `u5l_image.c`、image contract header、`user_def.h`、`section.ld` 與封裝的一致性。接上 `READ_METADATA`（`0x08`）及 `APP_READY`，核對 target ID、part、App 起址與容量、IRQ ABI、版本政策和 CRC。
- **Flash 與 XMODEM 選項。** 透過 Boot 使用者層 `drv_flash.c` 及目標支援的 Flash driver，整合 App 範圍的擦除、寫入、讀取與驗證。Direct XMODEM 需由相容的 Boot 範例整合 receiver 與 EOT／CRC 完成路徑。

依序確認移植結果。

1. **只有 Boot 時同步。** App 區空白時，按 **Open + Sync Device**，確認回報正確的 **Boot** 與裝置身分。Boot 可以在任何擦寫前以 INFO 回覆。
2. **確認 App 同步。** 安裝有效 App 後，確認 Tool 顯示 **App**，並能完整讀取已安裝 Metadata。UART 有資料時，PC 仍會核對回報的角色、介面和映像契約。
3. **確認 App 進 Boot。** 按一次 **Enter Boot**，核對同一裝置改為回報 **Boot**，並在診斷 UART 確認 ENTER 完整回覆後才 reset。
4. **跑完整更新。** U5L4 範例以 e² studio 建置配對 App，載入產出的 `_update.bin`。更新後核對 CRC、APP_READY 和已安裝的全部 256 bytes Metadata。

<a id="results-and-recovery"></a>

## 結果與復原

- 如出現 `Direct sync pending` 或沒有裝置回覆，核對 ISP COM、baud、協定、TX／RX 交叉、共地、電位以及獨立診斷 UART 的啟動訊息，再用 **Discover / Resume Sync** 重查裝置狀態。
- 更新失敗時，保留 **Error Details**、報告與 MCU Log。`accepted bytes` 代表 session 接收量。安裝結果以映像 CRC 與 APP_READY 確認。
- END 或 EOT 結果未知時，保持供電並先做唯讀探索，釐清 live 狀態。Tool 只送一次結束命令。XMODEM 的資料區塊可依 ACK 規則重送相同內容。
- 直連模式的 Host Link／MCU bridge counters 顯示 **NOT_APPLICABLE**。韌體若支援裝置 UART 診斷，計數代表裝置本次執行的快照。
