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

<a id="u5l4-evm-setup"></a>

## 使用的 EVM 與周邊

| 項目 | 設定 |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| 目標 MCU | **R7F711002AEBFP**，R-Car U5L4，QFP176 |
| e² studio U5L Alpha11 Device | **R7F711002EBFP** |
| 主晶振 | **J33 安裝 20 MHz 晶振**。位於 MCU 座右側、J26 左側，為晶振座 |
| PC 連線 | **J15 USB-C** 接板載 J-Link debug／VCOM。目標板另接外部電源 |

板卡位置以 **元件面朝上，J15 在左下，J17／J19／J24 電源座在右上** 為準。MCU U1 座在中央，SW1 RESET 在右下。

### 電源入口與 jumper

不接 main board 時，依樣板的外部 **3.3 V** 配置供電，或擇一使用外部 **5 V** 搭配板載 regulator。兩種配置的 MCU I/O 與 VCOM 都是 **3.3 V**。斷電後再改接線與短路帽。

| 接點／jumper | 板上位置／標示 | 外部 3.3 V（樣板預設） | 外部 5 V |
| --- | --- | --- | --- |
| J17 GND | 右上三個電源座最左側，黑色 | 電源負極 | 電源負極 |
| J24 3V3 | 右上最右側，紅色 | **+3.3 V** | 不接 |
| J19 5V0 | 右上中間，紅色 | 不接 | **+5.0 V** |
| J18，3.3 V 來源 | J19／J24 下方、J21／J22 上方的六腳座 | **3–6 短路**，其餘開路 | **1–4 短路**，其餘開路 |
| J20，5 V 來源 | J22 右側、J13 上方 | 全部開路 | **3–4 短路**，1–2 開路 |
| J21，P3V3 電流橋接 | J13 上方，直立座左側 | **1–2 短路** | **1–2 短路** |
| J22，P5V0 電流橋接 | J21 右側 | 1–2 可保留短路，此外部 3.3 V 方案未使用 5 V | **1–2 短路** |
| J13，I/O 與參考電壓 | 右側中段、LED4～LED7 上方，由上至下 A0VREFH、A1VREFH、E0VCC、E1VCC、SYSVCC、VDDIOF | 各列依序短路 **1–2、4–5、7–8、10–11、13–14、16–17** | 同左 |

- J18 依 pin 1 標示辨識腳號，外部 3.3 V 選 **3–6**。J13 每列只選一個來源。
- 外部電源與 main-board 電源不可同時選通。J15 用於 debug／VCOM。

### 板載 J-Link、VCOM 與 LED 的設定

| 元件 | 板上位置／標示 | 設定 | 用途 |
| --- | --- | --- | --- |
| J16 | 左下 J15 正下方，J-Link COM Port／TXD、RXD | **1–2、3–4 短路** | RLIN31 接板載 VCOM |
| J37 | 左上 LED10～LED17 上方，LED CTRL 最左一組 | **1–2 短路** | P18_0 接 LED10 |
| J9 | J15 上方，RA4M2 RESET | 開路 | 板載 J-Link／VCOM 正常運作 |
| J11 | 左下 SEGGER 區左上方，DBG I/F | 開路 | 此範例使用板載 J-Link |
| J12 | MCU 座左下、J7／J8 上方，RESET | **1–2 短路** | 板載 J-Link reset 路徑。2–3 會維持 reset |
| J34／J35／J36 | MCU 座下緣、J25 上方，TRST／FLMD／MODE | 全部開路 | 正常 user／debug 模式 |
| J29／J38／J31 | MCU 座上方、J27 下方，由左至右 | 開路 | 本配置未接 main board |
| SW1 RESET | 右下角、GreenPAK 區下方 | **中間 OFF** | 正常執行位置 |

J12 的 1–2 是板載 J-Link reset 配置。若硬體配置改採 GreenPAK reset，依同版板卡手冊檢查 J12 開路的設定。

### J25～J28 接頭腳號與絲印

| 排針 | 接頭內腳號 | 板上絲印＝MCU 封裝腳號 | 相對 MCU 座位置 |
| --- | --- | --- | --- |
| J25 | 1～44 | 1～44 | 下方 |
| J26 | 1～44 | 45～88 | 右側 |
| J27 | 1～44 | 89～132 | 上方 |
| J28 | 1～44 | 133～176 | 左側 |

例如 **J28/11** 是接頭的第 11 腳，實板找絲印 **143**。J16、J37 等 jumper 依各自接頭腳號定位。

### 樣板沿用的 RLIN31 Log 與 LED10

| 功能 | MCU port／封裝腳號 | EVM 接點／jumper | 用途 |
| --- | --- | --- | --- |
| RLIN31 TX | **P00_5／24** | J25/24（絲印 24），J16 **1–2** | MCU Log → 板載 VCOM → PC |
| RLIN31 RX | **P00_4／23** | J25/23（絲印 23），J16 **3–4** | PC → 板載 VCOM → MCU，接收 Z/z |
| LED10 | **P18_0／143** | J28/11（絲印 143），J37 **1–2** | 心跳 LED |
| OSTM0 | — | IRQ28 | 1 ms 時基，ALIVE 每秒一筆 |

### Basic Boot／App 增加的 RLIN30 ISP 資料接線

| USB-UART adapter | R-Car U5L4 Device | EVM 接點 |
| --- | --- | --- |
| **TX** | **RLIN30 RX，P00_3／21** | **J25/21（絲印 21）** |
| **RX** | **RLIN30 TX，P00_2／20** | **J25/20（絲印 20）** |
| **GND** | GND | 板上 GND，例如 J17 |

- ISP 與 Log 均為 **115200 baud、8-N-1、無流量控制**。Tool 選 RLIN30 的 ISP adapter，診斷終端獨立使用 J15 的板載 VCOM。
- ISP 使用 **3.3 V TTL／CMOS** TX、RX 與 GND。板卡獨立供電，USB-UART adapter 的 VCC 不接板卡，不使用 RS-232 電位。
- 保留 J16 的 RLIN31 原生 VCOM 路徑。若板上曾以跳線將 RLIN30 接到 J16，斷電移除這兩條線，再接 RLIN30 的 USB-UART adapter。

依據為 R20UT5415ED0202 Rev.2.02 的供電、jumper 與 Tables 7.6～7.9，以及電路圖 D020707_04_S11_V0202。

<a id="connection-and-workflow"></a>

## 接線與操作

完成上方 EVM 供電與接線後，在 e² studio 安裝 Boot。結束 Debug，確認 RLIN31 診斷終端出現 Boot 或 App 啟動訊息，再以 standalone 模式更新配對 App 的 BIN。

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

本章使用 **Direct UART Basic Boot／App** 配對。PC 透過 USB-UART adapter 直接連到 U5L4 的 RLIN30，使用 `FirmwareUpgradeUartTool.exe`。RLIN31 板載 VCOM 繼續提供診斷 Log。需要 CAN、CAN FD、I2C 或 Xmodem 時，從 [U5L 的 F24 Bridge 架構入口](https://released.github.io/slide_boot_loader_for_U5L/#u5l-f24-bridge)選擇對應工程。

兩個原始範例都是可獨立執行的應用程式。建議複製 `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app` 建立新的 App 工程，將原範例的功能搬進去。配對 Boot 使用 `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART`。新增應用功能時，沿用既有 Boot 配對及分區。

<a id="direct-u5l4-app-settings"></a>

### 一、保留 Basic App 的入口、映像與更新服務

| 檢查位置 | App 工程的設定 |
| --- | --- |
| e² studio 工程 | 保留 Cortex-M33 目標、Basic App 的 source paths 與 include paths。C 與組譯都使用 `ISP_DEVICE_APP`。工程改名時，核對 ELF 產物名稱與 `e2studio/makefile.targets` 的封裝依賴。 |
| `src/config/section.ld` | Boot 占前 32 KiB。App 從 `0x00008000` 起，到 `0x001FFFFF` 為止。使用 Basic App 的 linker 設定來配置入口、Metadata、向量及 CRC trailer。 |
| `src/PE0/app_entry.s`、`app_metadata.s`、`cstart_pe0.s`、`vecttable_pe0.s` | 保留 `0x8000` 的 MSP／Reset 入口、`0x8100` 的 256-byte Metadata、`0x8200` 的 U5V1 descriptor，以及 `0x8800` 的 213-entry App 向量表。保留單一 `Reset_Handler`、`main()` 及 VTOR 設定。 |
| `src/App/custom_func.c`、`drv_isp_uart.c`、`src/Middleware/isp` | 保留 `hardware_init()`、`loop()` 中的 ISP 服務、RLIN30 接收與 framed 回覆。用 `INFO` 回報 App role／ready，用 `READ_METADATA` 提供已安裝 Metadata。常態前景要持續輪詢 ISP。 |
| `src/App/drv_handoff.c`、`.boot_request` | 保留 `0x2C000FF0` 的 16-byte RRAM 請求區，startup 清零範圍須避開它。App 收到 `ENTER` 後，等 ACK 完整送出，再以既有 reset driver 提交進 Boot 的請求。 |
| `src/config/user_def.h`、`u5l_image_contract.h`、封裝 | 核對 App 版本、build、版本政策、目標 ID `0x5504`、UART 速率 `115200`、分區及 IRQ ABI `U5V1`。保留範例版本選擇時，`ENABLE_APP_VER_101`／`ENABLE_APP_VER_102` 擇一。由 App 工程封裝 Metadata 與 CRC32。擦寫由 Boot 端負責。 |

IRQ28 的 OSTM0 只初始化一次。IRQ65／66 是 RLIN3 共用向量，保留 Basic App 的 `IntFunc_RLIN3_RX`／`IntFunc_RLIN3_ERR` 與 RLIN30／RLIN31 分派。應用程式的功能初始化與週期工作接到既有前景流程，沿用同一份 `board_init()`、console driver、timer service 和 `tiny_printf`。

<a id="direct-u5l4-printf"></a>

### 二、UART_printf 範例移植

- 從 `Sample_Project_R-CAR_U5L4_UART_printf/src/PE0/main_pe0.c` 搬入需要的啟動訊息、週期 `tick_ms`、LED10 邏輯與 console 按鍵處理。將啟動工作放進 Basic App 的 `hardware_init()`，週期工作與按鍵處理接到 `loop()`。整合既有 LED／Log 工作，避免每個週期重複翻轉或輸出。
- Boot/App-ISP 的 RLIN30 繼續走資料 UART。printf 與按鍵使用 RLIN31 板載 VCOM，保留 J16 的 1–2、3–4 路徑。Z/z 是診斷端的一般 reset，Tool 的 **Enter Boot** 使用 ISP 資料線及 RRAM request。
- 更新後先核對 Tool 能讀到 App role 與完整 Metadata，再從診斷終端確認 `tick_ms`、按鍵與 LED10。由 App 觸發 **Enter Boot** 後，應重新同步到 Boot。

<a id="direct-u5l4-adc-pwm-capture"></a>

### 三、ADC／PWM／Input Capture 範例移植

- 從 `Sample_Project_R-CAR_U5L4_ADC_PWM_INPUT_CAPTURE` 加入 `src/Driver` 的 `drv_adc.c`、`drv_pwm.c`、`drv_capture.c` 與 headers，以及 `src/Middleware/signal_values.c`／`.h`。在 Basic App 合併 `CFG_ADC_*`、`CFG_PWM*`、`CFG_CAPTURE_*` 與 `CFG_TAUJ_CLOCK_HZ` 的設定。把原 `main_pe0.c` 的周邊初始化及量測／按鍵邏輯搬到 App 的初始化與前景流程。
- 在 e² studio 的 **Window → Preferences → General → Workspace → Linked Resources** 設定 `U5L_ADCK_SDK` 與 `U5L_TAUJ_SDK`。沿用原範例所需的 Renesas ADCK／TAUJ 連結來源與 include paths，並確認它們已納入新 App 的 Debug build。
- 在 Basic App 的 `vecttable_pe0.s` 將 **IRQ57** 掛到 `IntFunc_INTTAUJ1I0`，保留 IRQ28 與 IRQ65／66。ADCK0 掃描、TAUJ3 PWM 和 TAUJ1 capture 沿用應用程式的 pinmux、clock 與 driver。量測與 printf 留在可返回的前景工作，讓 ISP 輪詢在量測啟用時也能持續執行。
- 部署後，保留 ISP／診斷接線，另外依 ADC／PWM 範例的周邊接線做功能驗收。先確認 ADCK0 掃描、兩路 PWM、TAUJ1 capture 及按鍵，再開啟量測 Log，重驗 Tool 同步、讀 Metadata 與 **Enter Boot**。兩個範例的移植成品均以各自的新 BIN 和實板結果驗收。

<a id="direct-u5l4-first-update"></a>

### 四、建置、首次更新與驗收

1. 在 e² studio 分別建置 Boot 與新 App。先用 map 核對 App 分區、MSP／Reset、向量表及 RRAM 保留區，再確認 App 封裝成功且產出新的 `*_update.bin`。原始獨立範例的 ELF／BIN 以 `0x00000000` 為程式起點，應建置移植後的 Basic App 工程以取得更新檔。
2. 空白目標先依 [EVM 接線](#u5l4-evm-setup)安裝配對 Basic Boot，退出 debug 後以 Direct UART 工具同步到 **Boot**。目標上已有有效 Basic App 時，先同步到 **App** 並用 **Enter Boot** 取得 Boot 確認；若只有原始獨立範例，先安裝配對 Basic Boot，並備妥可用的配對復原映像。保留 Boot 保護區及既有板卡啟動設定。
3. 載入新產生的 `*_update.bin`。在 **Details / Preflight** 核對目標、大小、分區、CRC 和 Metadata，再開始更新。更新成功的依據是 END 確認、**APP_READY** 與全部 256 bytes 已安裝 Metadata 相符。
4. 核對應用功能及冷啟動，再用同一條 ISP 資料線讀回 App 身分並驗證 **Enter Boot**。只有 RLIN31 Log、LED 或 PWM 動作時，再檢查 RLIN30 ISP 服務與 IRQ。若 END 結果未知，保留供電並先用唯讀探索確認裝置狀態。

<a id="results-and-recovery"></a>

## 結果與復原

- 如出現 `Direct sync pending` 或沒有裝置回覆，核對 ISP COM、baud、協定、TX／RX 交叉、共地、電位以及獨立診斷 UART 的啟動訊息，再用 **Discover / Resume Sync** 重查裝置狀態。
- 更新失敗時，保留 **Error Details**、報告與 MCU Log。`accepted bytes` 代表 session 接收量。安裝結果以映像 CRC 與 APP_READY 確認。
- END 結果未知時，保持供電並先做唯讀探索，釐清 live 狀態。Tool 只送一次 END。
- 直連模式的 Host Link／MCU bridge counters 顯示 **NOT_APPLICABLE**。韌體若支援裝置 UART 診斷，計數代表裝置本次執行的快照。
