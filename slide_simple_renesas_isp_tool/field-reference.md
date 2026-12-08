[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [欄位、更新確認與報告](status-and-reports.html)

<a id="article_top"></a>

# Tool 欄位與 BIN Details

查閱 BIN、live identity、狀態顏色及映像欄位。

<!-- TASK_BODY_BEGIN -->
<a id="tool-ui-fields"></a>

<!-- GUIDE_TASK_FIELDS -->
### Tool 欄位與狀態判讀

- 畫面上的資訊分為離線 BIN、目前連線裝置與本次操作設定。
- `UPDATE BIN | OFFLINE` 與共用映像區大多來自檔案，不代表板上已安裝相同內容。
- `Installed Rule (LIVE)` 則來自已探索的裝置。
- 尚未取得的 live 資訊不以 BIN 補入。
- 五張資訊卡的位置與來源見 [主畫面](https://released.github.io/slide_simple_renesas_isp_tool/#tool-operation)。


<a id="tool-console-layout"></a>

#### 畫面群組與資料關聯

- 畫面使用 Windows 系統灰底、白色資料欄與加粗群組邊框。
- 資訊來源以標題、同色系邊框與 `OFFLINE`／`LIVE` 文字區分。
- 綠、黃、紅仍表示判定結果。


| 來源識別 | 同色系區塊 | 資料來源 |
| --- | --- | --- |
| 藍灰 | HOST BRIDGE | Probe讀回的bridge身分／能力 |
| 青綠 | DEVICE TARGET、DEVICE BOOT、DEVICE APP | 所選device的即時INFO<br>三張卡屬於同一device |
| 米褐 | 第二排的UPDATE BIN及右側三個BIN群組 | 載入檔案的metadata／CRC，不代表已寫入device |

- Misc更新的live卡片屬於bridge，會一併使用Host藍灰識別。
- `Installed Rule (LIVE)` 有明確LIVE標籤，是下方欄位中來自裝置的政策。
- 其餘BIN欄位以檔案解析為主。
- 來源色不表示成功或失敗。
- 紅色錯誤底與狀態側條仍保留，避免來源與驗證結果混用。


| 群組 | 位置與用途 | 資料關聯 |
| --- | --- | --- |
| 1. Host Connection | 最上方<br>COM、Host Baud、Probe、Close、Reset 與 Cancel | PC ↔ bridge 的連線<br>先 Probe 才取得 Host 身分與周邊能力 |
| 2. Live Status & Update BIN | 第一排是Host／Device／Boot／App即時資訊<br>第二排是Loaded BIN及精簡metadata | 即時板端回覆與載入檔案獨立核對 |
| 3. Interface & Target | 左下<br>CAN／I2C／UART / Xmodem／Misc、port、速度、ID／位址及探索操作 | 決定通訊路徑與目前目標<br>TAB 僅涵蓋此群組 |
| 4. Image & Update | 中下<br>載入 BIN、App Start、Compare Metadata、Preflight 與更新 | 載入後，群組 2 顯示解析結果<br>前置條件與完成後下一步顯示於此 |
| 5. Logs & Reports | 右下<br>訊息、檔案紀錄、報告、詳細 trace 與自動捲動 | 記錄操作過程<br>可暫停跟隨新訊息來閱讀歷史內容 |

主畫面的資訊分工：

- 身分卡顯示 Host、Device、Boot、已安裝 App 與離線 BIN<br>來源標示保留，卡片不重複操作教學。
- 狀態列顯示目前連線或操作結果<br>Image & Update 顯示首要阻擋原因及下一步。完整條件由 `Preflight` 查看，寫入前仍由 worker 重新驗證。
- Custom Transfer 使用 `Discover Test Target` 與 `Transfer Test`<br>不需要 BIN，也不寫入 Flash。更新按鈕收起，離線 BIN 查看仍可使用。
- I2C／UART 主畫面保留資料埠、診斷 UART0、共地與電壓條件。`Connection Details...` 提供各 MCU 範例腳位、位址／速度條件<br>唯讀且不開啟 COM，執行中停用。
- `New App Rule` 表示 BIN 安裝後採用的版本規則<br>`Installed Rule (LIVE)` 表示目前有效 App 控制的版本規則。
- 完成提示區顯示下一個操作<br>狀態列保留 CRC、App 啟動及通訊清理結果。App 未確認或清理未知時，保留明確警告，不以重複更新解決未知結果。

| 第二排群組 | 主畫面欄位 |
| --- | --- |
| BIN validation / layout | CRC Result、Metadata Status、App Range、Image / Capacity |
| BIN update contract | Interface / Rate、Routing / IDs、Allowed Updates、Protocol / Format |
| Compatibility / version rules | Min Boot / IRQ ABI、New App Rule、Installed Rule (LIVE)、Flash / Boot |

- Loaded BIN卡提供MCU、版本、build及檔案大小。
- 下方的 `BIN Details...` 開啟唯讀視窗，保留全部20項欄位、完整檔案路徑及目前Workflow的檢查結果。
- 卡片使用四行摘要。
- 過長的單行或額外內容以省略號表示，滑鼠停留可查看全文。
- 包含Calculated／Stored CRC、Target、Minimum／Erase等細節。
- 不需連線，也可查看不符合目前路由的BIN。
- `Installed Rule (LIVE)`仍明確標示為裝置來源，不以離線BIN補成live資料。
- 操作執行中暫停開啟詳情，不中斷worker或發送通訊命令。


- [逐欄說明](#tool-ui-metadata)列出各欄位的意義。
- 較長的主畫面值可停留滑鼠查看全文。
- live差異與操作條件分別使用Compare Metadata／Preflight。
- 主視窗不使用上下捲軸，只有 Log 歷史與下拉清單捲動。
- 最小視窗高度依字型尺寸調整。


<a id="tool-log-auto-scroll"></a>

#### Message Log 自動捲動

`Auto scroll down` 位於 Message Log 操作區，預設勾選，與 `Detailed trace (slower)` 分開設定。

| 設定 | 新訊息到達時 | 閱讀方式 |
| --- | --- | --- |
| 勾選 | 每次追加訊息後顯示最底部 | 持續查看最新訊息<br>重新勾選時也立即回到底部 |
| 取消勾選 | 訊息照常追加，保留目前捲動位置與選取文字 | 可往上閱讀或複製<br>新訊息不會拉動畫面 |

設定儲存在 EXE 旁的 `FirmwareUpgradeTool.ini`，重開 Tool 沿用：

```ini
[ui]
log_auto_scroll=1
```

- `1` 表示跟隨，`0` 表示暫停跟隨。
- 沒有此設定時預設啟用。
- 這個選項只控制視窗，不停止通訊、不取消操作，也不影響已啟用的檔案 Log 紀錄。
- `Detailed trace` 控制詳細訊息量。
- `Start Log`／`Stop Log` 控制檔案紀錄，三者用途各自獨立。


- 每次 `Start Log` 都建立獨立的 UTF-8 檔案，快速停止後重新開始也不覆寫前一份 Log。
- 若轉碼、寫入或保存失敗，Tool 會停止檔案錄製並在 Message Log 顯示原因與檔案路徑。
- 畫面訊息與通訊操作可繼續。
- `Export Summary` 只會在寫入及關閉檔案通過後顯示匯出成功。



<a id="tool-image-loading"></a>

#### Tool 啟動與既有視窗

- 同一 Windows session 保留一個 Tool，EXE 改名、移動或 Debug／Release 副本使用相同識別。
- 再次啟動會嘗試切回既有視窗，保留目前映像、更新作業與對話框。
- 啟動等待或通知逾時會明確停止，不另開第二個操作視窗。


#### BIN 載入與檢查

- `Load Update Image` 與啟動時還原檔案會在背景讀取、解析及檢查 CRC，期間顯示 `Load BIN / inspect image` 動態等待條。
- 完成後資訊卡顯示這次實際讀入的內容。
- 可由 `BIN Details` 查看完整離線欄位。
- 載入期間可使用 `Cancel`。
- 取消或讀取失敗後，更新按鈕保持停用，重新選檔後再繼續。


- Tool 的檔案載入上限為 16 MiB，超過時會在配置映像記憶體前拒絕。
- 實際可更新容量仍以 BIN 與 Device 的 Flash 配置契約為準。
- 切換介面或修改 App Start 會重新判斷這份離線資料的適用條件。
- 開始更新時，worker 與 Device 仍各自驗證映像與 live 資訊。
- 已知 RL78／RH850 IRQ ABI 會在 PC 預檢檢查 App 入口及向量目的地。
- RH850 也檢查 EBASE／512-entry INTBP。
- CRC 正確但向量結構錯誤的 BIN 會在 START 前拒絕。
- 未知 CAN IRQ ABI 保留擴充能力，仍須與 live Boot 契約一致並通過 device 驗證。
- 不代表 PC 已了解該 ABI 的向量結構。


#### 連線、介面與載入欄位

| 欄位／操作 | 用途 | 正常顯示／選擇 | 未符合時的判讀與處理 |
| --- | --- | --- | --- |
| COM／Open + Probe Host | 選擇 PC 到 bridge 的連線，讀取 Host 身分與能力 | `COM6: USB Serial Port (COM6)`<br>Probe 後 HOST BRIDGE 為 `VERIFIED LINK` | friendly name 不是 MCU 身分<br>未驗證或逾時時先核對 COM、電源、占用程式與 Host Baud |
| Host Baud | PC 與 Host Link 的 UART 速度 | `115200`、`460800`、`921600`，依 Host 能力協商 | 不等於 CAN bitrate 或 device 更新 UART<br>Misc 更新固定 `115200`，詳見 [通訊速度](https://released.github.io/slide_simple_renesas_isp_tool/#image-update-policy) |
| Bridge port | 使用 Host 實際回報的周邊 port | Probe 後選擇列出的 port | `N/A - Probe bridge first` 表示尚未取得能力，不是從 MCU 型號推測 port |
| CAN Mode／Nominal／Data | 本次 CAN 模式、仲裁段與資料段速度 | `Classical CAN`／`500K`／`N/A` | Classical 的 Data 為 `N/A` 是正常<br>模式、速度須同時符合 Host、BIN 與 device，改 Tool 不會改 device Boot 的編譯設定 |
| RX Filter／ID／Mask | Host 接收回覆的篩選條件 | `Metadata/default`，或符合回覆 ID 的自訂 filter | 接收錯 ID 可能造成逾時<br>自訂 mask 不得為零。這是接收 filter，不會改寫 BIN 裡的 request／response ID |
| Workflow | 選擇更新或通訊測試 | 更新用 `CAN Upgrade`<br>通訊驗證用 `Custom Transfer` | Transfer 不使用更新 BIN，也不提供 Boot／App metadata<br>操作見 [Custom Transfer](https://released.github.io/slide_simple_renesas_isp_tool/#custom-transfer) |
| Load Update Image／Update image | 讀入檔案並顯示實際路徑 | CAN 載入 `_update.bin`<br>Misc 載入 `_bridge_update.bin` | 路徑可用來確認選檔，但檔名不是驗證依據<br>HEX、MOT、未封裝 BIN 或不同角色的映像不能只改副檔名使用 |
| App Start Override | CAN 更新起點的額外一致性檢查 | `Auto` 使用 BIN metadata 的起點 | 手動值須與 BIN 起點一致<br>不會搬移映像、重建向量或改寫 metadata。Misc 不開放此欄位 |

<a id="tool-ui-status"></a>

#### 狀態文字與顏色

- 顏色只代表該欄位的判定範圍。
- 一般數值欄位不會逐一與 live 值比較後變紅。
- 實際差異與未滿足條件可從 `Compare Metadata`、`Preflight` 及 prerequisite 區查看。


| 顯示文字／位置 | 顏色 | 代表意義 | 後續查看 |
| --- | --- | --- | --- |
| `VALID`／Metadata Status | 綠 | CAN 映像的格式、欄位與配置檢查通過<br>不包含 CRC 相符或 live 裝置相容的保證 | 同時看 CRC Result、Allowed Updates 與 Preflight<br>Misc 判定範圍見 [介面差異](#tool-ui-adapters) |
| `INVALID (see log)`／Metadata Status | 紅 | CAN metadata 不符合映像契約<br>部分欄位會維持 `N/A` | Shared Log 的原始原因<br>不要以尚未顯示的數值當成零 |
| `MATCH`／CRC Result | 綠 | 計算值等於檔案儲存值 | 仍須核對 metadata 與 live 裝置<br>CRC 不是來源認證 |
| `MISMATCH`／CRC Result | 紅 | 計算值與儲存值不同 | 核對檔案是否截斷、封裝後被修改，或選到非更新產物<br>重新建置並封裝 |
| `UNAVAILABLE`／CRC Result | 紅 | CAN 檔案不足以讀取尾端 CRC32 | 檢查檔案與大小，不進行更新 |
| `N/A`／資訊欄位 | 灰／中性 | 尚無資料、無法解析，或此操作不適用 | 依欄位來源判斷<br>不是零值，也不等於檢查通過 |
| `N/A - not verified`／HOST BRIDGE<br>`N/A - not discovered`／DEVICE TARGET | 等待／中性 | 尚未完成 Host Probe 或 device discovery | 先 Probe，再依 Workflow 探索目標<br>不以載入 BIN 的 MCU 取代 live 身分 |
| `BOOTLOADER MODE`／`APPLICATION MODE`／DEVICE TARGET | 已取得 live 資訊時依狀態顯示 | 裝置目前回報 Boot 或 App 模式 | 更新仍須滿足 Boot 與其他條件<br>模式本身不表示已驗證 Flash CRC |
| `N/A - not installed`／INSTALLED APP | 黃 | 裝置未回報有效的已安裝 App | 與尚未探索時的 `N/A` 區分<br>載入離線 BIN 不會改變此狀態 |
| `ENABLED \| same / newer`／版本政策 | 黃 | 已啟用同版或新版限制，是政策提示而非錯誤 | 分清 BIN 與 Installed<br>見 [版本維護](update-results.html#force-old-version) |
| `DISABLED \| any version`／版本政策 | 綠 | 不限制版本順序 | CRC、MCU、分區、介面與 IRQ 等檢查仍有效 |
| `RECOVERY \| no valid App`／Installed Policy | 灰／中性 | live 裝置未回報有效 App 的版本政策 | 走映像與裝置驗證<br>沒有獨立保存的最低版本門檻 |
| `WRONG ROUTE`／載入映像卡 | 紅 | 載入的角色或允許介面與目前 TAB 不符 | 選擇正確 TAB／映像<br>切 TAB 不會轉換檔案格式 |
| `Ready:`／prerequisite | 綠 | 目前操作的前置條件已符合 | 可開始操作<br>不是已完成更新 |
| `[COMPLETE]`／狀態與共用映像區 | 綠<br>CAN 停止未確認時為黃色警告 | 更新／啟動核對已完成，保留本次結果與下一步 | 依 [完成提示](update-results.html#update-completion) 檢查 App 或明確 RUN<br>不把下一次更新需要進入 Boot 當成這次失敗 |
| `Missing:`／prerequisite，或停用按鈕 | 黃<br>不相容時可為紅 | 缺少連線、Boot 模式、映像、能力或其他條件<br>作業執行中也會停用按鈕 | 先讀該區文字，再開 Preflight<br>不一定是 BIN 錯誤 |
| `[BLOCKED] Selected CAN mode/bitrate...`／前置條件區 | 粗體黑字、錯誤底色與邊框 | 已載入 BIN 不支援所選 CAN 模式或速率 | 依 `Match Interface / Rate` 提示，核對 `Interface / Rate`、Device Boot 與 CAN 設定<br>相容後才顯示 Discover／Enter Boot 等下一步 |
| `CAN stop is not confirmed` | 粗體操作提示 | Host CAN 的停止結果尚未確認 | Close COM → Open + Probe Host → Discover<br>確認前不切換介面或開始更新 |
| `Host returned I2C_NACK / I2C_ARBITRATION_LOST / I2C_BUS_ERROR` | 錯誤 | Host 已回覆 I2C 交易結果 | 核對所選 port、7-bit address、SCL 速度、pull-up 與 Device 供電<br>保留原始錯誤與 Log |
| `Next: Enter Boot.`／前置條件區 | 粗體黑字、等待底色 | Discover 已確認 App 模式，且 Enter Boot 可操作 | 先 Enter Boot，再依 BIN／條件執行 Start Device Update<br>BIN 模式／速率不符時，優先顯示阻擋原因 |

- `Allowed Updates` 與 `Min Boot / IRQ ABI` 的背景色目前表示映像角色／允許介面與所選 TAB 是否相符。
- 兩欄呈綠色不代表已與 live Boot 版本或 IRQ ABI 比對成功。
- 實際契約比較見 [Metadata 差異表](update-results.html#tool-metadata-comparison)。
- 狀態列的 `[WORKING]` 文字表示作業執行中，`[ERROR]`／紅色表示有原始錯誤可從 `Error Details` 再次查看。


<a id="tool-ui-metadata"></a>

#### BIN Details：20 項欄位參考

以下數值是判讀範例，不是所有 MCU 專案的固定值。
以一份 CAN device BIN 為例：檔案長 `8192` bytes，映像起點 `0x00002000`，最後一個 byte 位於 `0x00003FFF`。
CRC 範例 `0x12345678` 僅示意兩欄相等，不是這份示例的實測 checksum。

##### 檔案與完整性

| UI 欄位 | 資料來源與用途 | 顯示範例 | 判讀與處理 |
| --- | --- | --- | --- |
| BIN Size | 實際載入檔案長度，包含向量區、metadata、程式與尾端 CRC | `8192 bytes (0x00002000)` | 應與封裝結果及 metadata image size 一致<br>不是只計算程式碼的大小 |
| Calculated CRC32 | Tool 對檔案最後 4 bytes 之前的內容計算 CRC32 | `0x12345678` | 不含尾端儲存的 CRC32<br>與 Stored CRC32 比較，不是讀回板上 Flash |
| Stored CRC32 | 檔案最後 4 bytes 的 little-endian CRC32 | `0x12345678` | 由封裝產生<br>修改 BIN 內容後須重新封裝，不是手動填入任意相同數字 |
| CRC Result | 上述兩值的比較 | `MATCH` | `MISMATCH` 拒絕更新<br>`MATCH` 只代表檔案 checksum 相符，不代表適合目前裝置 |
| Metadata Status | 離線映像契約的檢查結果 | `VALID` | Device ISP、Misc 與 Reference 的判定邊界不同<br>`VALID` 仍須搭配目的地及 live 相容性檢查 |

##### 身分與格式

| UI 欄位 | 資料來源與用途 | 顯示範例 | 判讀與處理 |
| --- | --- | --- | --- |
| MCU | BIN 宣告的 MCU family／part | `RL78/F13 / R5F10BMG` | 與 DEVICE TARGET 的 live 身分分開<br>不一致時核對所選專案與目標板 |
| App Version | BIN 的 App major.minor.patch | `1.2.3` | 用於版本政策比較<br>不是目前板上版本，也不是 Boot 版本 |
| Build | BIN 的 build 識別值 | `20260101` | 日期是專案慣例<br>不以 build 大小決定能否降版 |
| Target | BIN 宣告的 target ID | `0x0000F13B` | 須符合裝置契約<br>不能只修改 ID 就將其他 MCU 的程式轉為可用映像 |
| Protocol / Format | 更新協定 ID.版本／映像格式／checksum 類型 | `1.5 / 6 / CRC32` | `1.5` 是協定 ID 與協定版本的組合，不是 App 版號或 CAN port<br>不符時核對工程配置與封裝流程 |

##### 映像範圍與 Flash 配置

| UI 欄位 | 資料來源與用途 | 顯示範例 | 判讀與處理 |
| --- | --- | --- | --- |
| App Range | 整份映像的起點／最後一個 byte 位址 | `0x00002000 / 0x00003FFF` | 結束位址為 start + image size - 1，包含尾端 CRC<br>不是 C 程式入口或整個可用分區的終點 |
| Image / Capacity | 本份映像大小／可用 App 映像容量 | `8192 / 121856 B` | 前者不得超過後者<br>Capacity 不是剩餘空間，兩者不必相等 |
| Flash / Boot | MCU code Flash 大小／Boot 保留大小 | `131072 / 8192 B` | 來自工程契約，不是目前 Boot 消耗量<br>須與 live 配置一致 |
| Minimum / Erase | 最小完整映像長度／Flash 擦除單位 | `516 / 1024 B` | 最小長度含向量、metadata 與 CRC<br>Erase 不是 CAN 資料區塊大小，也不是本次總擦除量 |

##### 更新介面、相容性與版本政策

| UI 欄位 | 資料來源與用途 | 顯示範例 | 判讀與處理 |
| --- | --- | --- | --- |
| Interface / Rate | BIN 宣告的更新介面與速度 | `Classical; 500K / N/A` | 不是目前下拉選單值或 Host Baud<br>Classical 的 data rate 不適用。Misc 顯示其更新 UART |
| Routing / IDs | BIN 的 ID 格式、request／response ID | `STD 0x00000700 / 0x00000701` | CAN 顯示 request／response ID<br>UART 顯示 bridge 資料通道<br>I2C 顯示7-bit address。均須與 live 契約核對 |
| Allowed Updates | BIN 的角色與允許更新介面 | `DEVICE APP \| CAN` | CAN BIN 切到 I2C／Misc 不會自動變成可更新<br>不相容時先確認目的地與編譯契約 |
| Min Boot / IRQ ABI | BIN 要求的最低 Boot 版本／IRQ 介面識別 | `1.0.0 / 0x31563146` | live Boot 須達最低版本，IRQ ABI 須相符<br>不要求 App 與 Boot 版號相等，數值與顏色不能取代 live 比較 |
| New App Rule | 本份 BIN 安裝成功後採用的版本順序政策 | `ENABLED \| same / newer` 或 `DISABLED \| any version` | 不決定本次是否能降版<br>由目前有效 App 的 Installed Rule (LIVE) 決定 |
| Installed Rule (LIVE) | live device 回報的目前有效 App 政策 | `ENABLED \| same / newer`<br>未探索時 `Discover Target required` | 一般更新依此判斷<br>`RECOVERY \| no valid App` 與 `N/A` 不當成已取得 disabled 政策 |

- 欄位編輯與產生方式見 [App 設定與建置](https://released.github.io/slide_boot_loader_for_RL78/#device-app-config)。
- 每個 byte 的 offset／Flash address 與對應程式見 [Metadata 位址對照](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference)。
- 本節只解讀畫面。
- 更改顯示或檔名不會改變工程契約。


<a id="tool-ui-adapters"></a>

<a id="can-misc-與-i2c-的顯示差異"></a>

#### 更新介面與映像格式

- 共用畫面依辨識出的映像格式顯示資訊。
- 即使選錯 TAB，仍可能讀出檔案身分，再由更新政策拒絕該路由。


| 操作範圍 | 格式與正常顯示 | 驗證範圍與不適用欄位 |
| --- | --- | --- |
| CAN device 更新 | CAN device manifest<br>CRC32<br>`DEVICE APP \| CAN` | `Metadata Status = VALID` 與 `CRC Result = MATCH` 是分開判定<br>兩者都通過後仍檢查 live 身分、分區、速度、IRQ 及版本政策 |
| UART ISP／Xmodem 更新 | Device image format6／CRC32<br>`DEVICE APP \| UART`<br>UART baud與資料通道 | protocol區分UART與Xmodem<br>比對Device baud、live身分、layout、IRQ及版本政策<br>Host Baud不是Device baud |
| I2C ISP 更新 | Device image format6／CRC32<br>`DEVICE APP \| I2C`<br>kHz與7-bit address | 比對Slave位址、速度、live身分與映像契約<br>不是下列Reference raw BIN／CRC16流程 |
| Misc Host App 更新 | BUR1<br>`Bridge UART contract3 / BUR1`<br>`UART / 115200`<br>`PC -> HOST BRIDGE` | `VALID` 包含 BUR1 格式、配置、檔案長度與 CRC 檢查。`INVALID - HOST APP required` 也可能是長度／CRC 錯誤，須看 log。未辨識 BUR1 時 CRC 欄位可能為 `N/A`<br>兩個版本政策欄位不填入，`N/A` 不代表 disabled |
| I2C reference 原始 BIN 檢視 | `RAW BIN - no manifest`<br>欄名為 `Calculated CRC16`／`Stored CRC16`<br>可顯示 `MATCH (G16 reference)` | 無 manifest 時不從原始 BIN 推測 MCU、版本或 App 起點，也不把 live 值填入離線欄位。CRC16 相符不開放擦寫<br>目前為唯讀參考操作 |

- I2C reference 使用 CRC16/XMODEM、初值 0，計算範圍不含檔案最後 4 bytes。
- 儲存 CRC16 位於檔尾前 4 bytes 起的兩個 bytes，採 little-endian。
- 此範圍與 Device ISP／Misc 的尾端 CRC32 不同，不能交叉解讀 `MATCH`。
- Misc 更新與明確 RUN 的操作見 [Host App 更新](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware)。


#### 常見組合與原始訊息

| 畫面組合／log 原文 | 意義 | 可核對的項目 |
| --- | --- | --- |
| `VALID` + `MISMATCH` | CAN metadata 通過，但檔案 checksum 不符 | 重新取得或封裝 BIN<br>不進行更新 |
| `MATCH` + `INVALID (see log)` | checksum 相符，但映像契約未通過 | 檔案種類、metadata 配置與 log 原因<br>CRC 不能取代格式檢查 |
| `VALID` + `MATCH`，更新仍停用 | 檔案通過離線檢查，仍可能缺少 live 條件或有相容性差異 | [Preflight](/slide_simple_renesas_isp_tool/operation.html#tool-preflight)、[Metadata 差異表](update-results.html#tool-metadata-comparison)與 prerequisite 文字 |
| `BIN does not support the selected CAN mode.` | BIN 允許的模式與 Tool 選擇不符<br>例如 CAN FD BIN 搭配 Classical CAN | 依 `Match Interface / Rate` 核對 BIN 的 `Interface / Rate`，載入與 Device Boot 及 CAN Mode 一致的 BIN<br>此時不接續顯示 Discover 指引 |
| `Selected CAN bitrate is not supported by the image.` | BIN 允許的 nominal／data bitrate 與選項不符 | 核對 BIN `Interface / Rate`、Device Boot 設定與所選速率<br>Tool 設定不會改變 Device Boot 的速率 |
| `App Start Override does not match image metadata (...)` | 手動起點與 BIN 不同<br>括號內為實際位址 | 回到 `Auto`，或使用與工程配置相符的值<br>不以此欄搬移 BIN |
| `Device image metadata magic is invalid (CAN or ISP required).` | 映像識別值不符 | 是否載入正確的封裝產物，而不是 HEX、raw BIN 或其他角色映像 |
| `Image update policy is missing, malformed or unsupported.` | 更新角色／介面等 policy 無法通過解析 | App／工程 header、產生流程及封裝輸出 |
| `Firmware image length does not match its metadata.` | 檔案大小與宣告值不同，或未符合最小長度／4-byte 對齊條件 | 是否截斷、誤選產物、最小長度配置錯誤，或封裝後另有附加資料 |
| `Reserved metadata extension bytes must be 0xFF for this image format.` | 保留區不是契約要求的 `0xFF` | metadata 產生配置<br>不在保留區自行填資料 |
| `Firmware CRC32 trailer does not match the calculated CRC32.` | 尾端 CRC32 不符 | 重新建置／封裝，避免在產出 BIN 後直接修改內容 |

完整更新判定與資料傳遞見 [CAN 更新逐層導讀](https://released.github.io/slide_simple_renesas_isp_tool/#can-update-walkthrough)。
通訊與裝置回覆錯誤的分類見 [錯誤資訊](reports-and-recovery.html#tool-error-guidance)。
畫面欄位對應實作：

- [CAN 映像顯示](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_image.cpp)
- [狀態色彩](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_status.cpp)
- [Misc](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_misc.cpp)
- [I2C](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_i2c_image.cpp)

<!-- TASK_BODY_END -->

---

[閱讀任務](status-and-reports.html) · [指南入口](index.html)
