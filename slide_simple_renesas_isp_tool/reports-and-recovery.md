[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [欄位、更新確認與報告](status-and-reports.html)

<a id="article_top"></a>

# 報告、錯誤與復原

查看報告、診斷計數、未確認結果及復原條件。

<!-- TASK_BODY_BEGIN -->
### 自動報告與 Host 診斷

<a id="update-html-report"></a>

- CAN、UART／Xmodem／I2C更新、Misc更新及Misc RUN結束時，Tool 在 EXE 旁的 `reports/` 自動儲存同名的 UTF-8 JSON 與 HTML。
- 成功、失敗與取消都有紀錄。
- 檔案以時間與唯一尾碼區分，不覆寫既有報告。
- 目錄或寫檔失敗會顯示在 shared log，並保留手動 Export Summary。


#### 更新完成後開啟 Firmware update report

1. 更新成功後，確認完成對話框與 `[COMPLETE]` 提示。報告會自動儲存，不需先按 Export Summary。
2. 在右下 `Logs & Reports` 群組按 `Open Last Report`，以預設瀏覽器開啟 **Firmware update report**<br>Tool 不會自行開啟瀏覽器。
3. 先核對 `operation`、`result` 與 `message`，再查看目的地、載入映像、CRC、App 確認及階段時間。
- CAN 更新包含 App 啟動確認。
- Misc 寫入完成仍需明確 RUN，RUN 的確認另存一份報告。
- 各結果見[完成提示與下一步](update-results.html#update-completion)。

4. 需要保存或分享紀錄時，可從 EXE 旁的 `reports/` 取得同名 `update_*.html` 與 `update_*.json`。
- HTML 可直接離線閱讀。
- 對外分享前可先核對其中的 COM、檔案路徑及裝置資訊。


報告狀態與本次操作編號、路徑及儲存錯誤一起顯示，獨立於韌體更新結果。

| 按鈕／狀態 | 開啟內容 |
| --- | --- |
| `Open Last Report` | 本次已儲存的 HTML<br>若 JSON 未儲存，另外列出錯誤 |
| `Open Report JSON` | 本次僅成功儲存 JSON<br>使用系統預設程式開啟 |
| `Open Previous Report` | 本次沒有可開啟產物，按鈕明確指向前一筆已保存的報告 |
| 尚無已保存報告 | 按鈕停用<br>完成訊息與 Log 列出儲存狀態 |

- 報告儲存失敗時，保留已確認的更新結果，依 Log 檢查目錄權限與剩餘空間。
- 不需要為了報告重燒 App。
- 重新開啟 Tool 後，可直接從 `reports/` 開啟歷史報告。
- 實際畫面見 [MCU CAN device 更新報告範例](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example)。


| 產物 | 閱讀與使用方式 |
| --- | --- |
| HTML 更新報告 | 瀏覽器離線開啟<br>顯示結果、Host／Device、BIN CRC／身分、階段時間、counter 範圍與檢查建議 |
| JSON 更新報告 | 保留結構化欄位，供測試程式、紀錄比對及自動化使用 |
| App 編譯報告 | 記錄建置產生的 BIN、Metadata 與向量表<br>見 [編譯報告](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build-report) |

- 更新報告對應實際 Tool 作業。
- 編譯報告對應建置產物，兩者用途分開。
- HTML 報告無外部腳本或資源需求。


- 產生、編碼與寫檔由 worker 執行。
- 檔案先寫入暫存檔並完成 flush，再以不覆寫既有檔案的方式發布。
- 若其中一種格式儲存失敗，log 分別列出已完成的檔案及錯誤。
- 報告儲存失敗不改寫裝置更新結果。


| 報告欄位 | 內容／範圍 |
| --- | --- |
| operation／result／message | 更新目的地、PASS／PASS_WITH_WARNINGS／FAIL／CANCELED、完成範圍或失敗原因 |
| recorded_at_utc | 報告建立時間，UTC ISO 8601 |
| failure_guidance | 保留原始錯誤、作業／COM／Host Baud／階段及對應檢查建議<br>成功時為空 |
| host／port／host_baud／can | 本次選定的 Host 身分、COM 與速度、CAN 設定 |
| elapsed_ms／phases_ms | 整次作業與各階段耗時<br>不是 analyzer 測得的 bus time |
| details | 映像 CRC／大小／版本／build、已 ACK 區塊、ABORT 與 App 確認結果 |
| device_program | UART／I2C／Xmodem 的最後確認階段、START 與 END／EOT 結果、已接受 bytes 與 END／EOT 耗時<br>其他更新路徑為 null |
| host_deltas | 本次 CAN 更新前後的 UART overflow、CAN lost／warning／error-passive／TX failure／bus-off／recovery 差值 |
| host_counter_assessment／host_counter_note | 本次計數比較的判定及範圍<br>與映像寫入／App 確認結果分開記錄 |
| host_peaks | Host 自開機或 CLEAR_STATS 起的 queue 高水位、最長等待／交易／dispatcher 時間<br>不是本次區間峰值 |
| link_retries | 本次 Host Link 重試<br>已知重連重設時為 null，不當成零 |

`device_program.start/end` 分為 `not_attempted`、`unconfirmed`、`rejected`、`acknowledged`。

- `not_attempted` 表示尚未呼叫資料交換<br>進度畫面進入 END 階段本身不代表已送出。
- `unconfirmed` 表示已嘗試交換，但缺少有效確認，不能據此推定裝置未執行。
- `rejected` 表示收到符合 sequence／command／CRC 的明確拒絕回覆。
- `acknowledged` 表示有效確認<br>更新成功仍須通過後續 App 與 installed metadata 核對。

- `accepted_bytes` 是本次 session 已接受的資料量，不保證每筆資料已完成 Flash programming。
- END／EOT 已嘗試後，不以裝置 ABORT、重送 END／EOT 或重寫映像來解除未知結果。
- Host bus reservation 的清理仍獨立執行。
- 整體 `FAIL/CANCELED` 與已確認的寫入階段並存，報告保留兩者。


<a id="tool-preflight"></a>

### 更新前檢查摘要

在共用映像區按下 `Preflight`，可於未連線或未載入 BIN 時先查看缺少的條件。
摘要使用目前 UI／session 快照，不傳送 command，也不執行擦寫。

| 範圍 | 摘要內容 |
| --- | --- |
| 共用 | 已驗證的 live Host、載入 BIN／CRC、目的地與介面 |
| CAN device | CAN Upgrade workflow、live Device／Boot、Host burst 能力、選定模式／速度、App start、版本政策及 Metadata 差異 |
| Misc Host App | live Boot、Flash ready、固定更新 UART 速度、HOST BIN、board／分區／IRQ／minimum Boot 契約 |
| I2C reference | 選定的 port／speed／address 是否已探索，以及該 adapter 的唯讀操作範圍 |

- 標題顯示未滿足的條件數。
- `MATCH` 與 `MISMATCH` 分別搭配綠色、紅色，版本等資訊差異以 `CHANGE`／黃色表示。
- `Compare Metadata` 保留完整映像／live 欄位對照。
- 摘要不保存操作許可。
- 開始更新時，UI、worker 與 Device 仍執行各自的即時檢查。


<a id="tool-error-guidance"></a>

### 錯誤資訊與檢查指引

操作失敗視窗保留原始錯誤，附上 Layer、作業、COM、Host Baud 及可取得的階段。
`Error Details` 可再次開啟目前作業的錯誤與檢查建議。

| 分類 | 可檢查的資訊 |
| --- | --- |
| PC／Host Link | COM 選擇、其他 terminal 占用、Host 電源、Host Baud<br>Boot 更新採固定速度 |
| Host／CAN controller | 回傳的 command／status／CAN error detail、Host clock、transceiver 與 bus 設定 |
| Host／Device bus | Bridge port、接線、終端、Device 電源、速度、request／response ID<br>搭配 analyzer trace |
| Image／Device contract | Preflight、Metadata 差異、MCU、分區、介面、IRQ ABI、CRC |
| Device version policy | 已安裝版本政策與映像版本<br>維護操作見 [版本維護](update-results.html#force-old-version) |
| Device Flash | Flash 回覆、供電、Boot recovery 與重新探索 |
| App confirmation | 已寫入／END 與 App 啟動確認分開，保留未確認結果及證據 |

- 分類提供檢查方向，不作為實體故障原因的判定。
- 未知錯誤保留原文。
- Tool 不因檢查指引而自動重送擦寫或 RUN。


<a id="tool-com-hints"></a>

### COM 拔插與裝置提示

- COM 清單保留 Windows 友善名稱，通訊仍只使用標準 COM 名稱。
- 成功 Probe 後，Tool 可在本機 INI 記錄該 port 與可取得的 Windows PnP instance hint。
- 這是 USB adapter 的選擇提示，不是 MCU Host 身分認證，也不推定所有 adapter 都具有唯一序號。


- Windows 通知裝置清單變更後，Tool 會延後至 worker 閒置且 COM 已關閉時更新清單。
- 原 port 消失、被不同 Windows 裝置使用，或相同 hint 出現在其他 COM 時，log／狀態區提供提示。
- 原選擇消失時不自動改選另一個 port。
- 使用者明確選擇後，再執行 `Open + Probe Host`。
- 重複 hint 或無法取得 hint 時，以明確選擇與實際 Probe 結果為準。


- 拔插通知不開啟其他 COM、不關閉 worker 持有的連線、不自動重連或重寫。
- PnP hint 僅保存於本機設定，不輸出到更新報告。
- 分享設定、截圖與 log 前可檢查個人資訊。


### Host 計數器與停留原因

- Host 計數器飽和、可辨識的重設（例如計數回退）或缺少有效快照時顯示 unavailable，不把無法比較的值當成零。
- 計數快照不含開機序號。
- 若 Host 重啟後計數已超過先前快照，僅靠差值無法辨識這次重啟。
- Misc 會跨 Boot／App reset，故不將這兩邊的 counter 相減。
- 時間診斷單位為 1 ms，低於解析度的值可以是 0。
- queue 水位以 bytes 或 frames／pending transactions 表示。


| 計數判定 | 意義 |
| --- | --- |
| `NO_RECORDED_ERRORS` | 可比較的上述七項錯誤計數均未增加<br>不等於分析儀波形或 device queue 壓力測試通過 |
| `WARNING` | 至少一項可比較的錯誤計數增加<br>其他欄位若無法比較，仍保留 unavailable |
| `UNAVAILABLE` | 尚無可確認的增加，但快照缺少、倒退或飽和，無法完整比較<br>不是零錯誤結論 |

- 更新及 App 確認成功，但 Host 錯誤計數增加或 CAN STOP 未確認時，報告為 `PASS_WITH_WARNINGS`，HTML 使用黃色提示。
- 失敗／取消仍分別記為 `FAIL`／`CANCELED`，不會被計數判定改成成功。
- 非零累計值不單獨觸發本次警告。
- Tool 比較的是操作前後的增加量，不會自動清除 Host 計數或重啟板子。
- 非同步事件的文字可能稍後才顯示。
- 定位發生階段時可對照 detailed trace 的原始 `TRACE UART EVENT`，不只看彙整訊息的顯示時間。


| Host Boot 停留原因 | 判定 |
| --- | --- |
| No valid App | 尚無有效映像標記 |
| Metadata invalid | metadata 結構／保留區不符 |
| Contract mismatch | MCU／board／分區／更新契約不符 |
| CRC mismatch | 已安裝映像完整 CRC 不符 |
| SW1 recovery | recovery 按鍵要求停留 |
| Flash failure | Flash 初始化／擦寫失敗 |
| ENTER request | App 明確要求進 Boot |
| Update complete | END 驗證完成，等待使用者 RUN |

### MCU CAN device 健康回覆與唯讀驗證

- APP_READY 與 INFO 分開：INFO 是描述資訊。
- APP_READY 表示必要初始化完成且本機檢查通過。
- 目前參考 App 的本機檢查為 clock、CAN 初始化與已觀察到 timer IRQ。
- 新增應用功能時，可將其必要檢查接入 App 的 readiness 判定。
- 不需要因而改動固定 IRQ 轉送介面。


| CAN frame | 格式／意義 |
| --- | --- |
| Health request | control request ID，DLC2：`07 1B` |
| Diagnostics capability | INFO page `1C`，LE32 bit0 health、bit1 Boot VERIFY、bit2 細分錯誤<br>Tool 依 live bit1 啟用 VERIFY，不從 MCU 名稱／版號推測 |
| Health response | response ID，DLC8：`07 status 1B state health0 health1 health2 health3` |
| health byte0 | `01`＝READY，`00`＝尚未 ready |
| health byte1 | bit0 clock、bit1 CAN、bit2 timer<br>目前全通過為 `07` |
| health byte2 | bit0 由 Boot 交接、bit1 本次完成更新 |
| health byte3 | MCU RESF reset flags<br>對照該 MCU 硬體手冊 |
| VERIFY request | control request ID，DLC1：`0D` |
| VERIFY response | response ID，DLC8：`0D status 00 00 crc0 crc1 crc2 crc3`<br>映像範圍由 live INFO 的 App start／installed size 對照 |

- VERIFY 在 Boot 無 active update 時執行，只讀 Flash。
- Tool 只有在對應 device Boot 提供此功能時啟用 Verify Installed。
- F13 device 支援唯讀 VERIFY。
- App 健康頁適用於 F13／F24 device 各自的參考 App。


| Device Boot status | 意義 |
| --- | --- |
| `0A METADATA` | metadata 固定欄位或 reserved bytes 不符 |
| `0B UPDATE_POLICY` | role、允許的更新介面或 minimum Boot 不符 |
| `0C IRQ_ABI` | 固定向量轉送契約不符 |
| `0D FLASH_LAYOUT` | App start／capacity／Flash／Boot／erase 分區不符 |
| `0E VERSION_DOWNGRADE` | 有效已安裝 App 啟用版控，目標 App 版本較舊<br>一般 START 拒絕，尚未擦寫 |
| `09 BAD_IMAGE` | 其餘映像／完整性前置條件不符 |

<a id="update-validation-scope"></a>

### 實板驗證範圍

F13 與 F24 device 的正常 CAN App 更新已完成實板驗證。
F24 的更新報告、reset 後 App 確認與 UART counter 集中於 [F24 device 更新結果](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example)。

目前公開證據涵蓋：

- Host Link 115200 baud、Classical CAN 500 kbit/s 與配對的 Boot／App。
- 寫入、END CRC、reset 後 APP_READY、live INFO，以及 F24 UART counter。

下列情境不在目前實板證據範圍內，不由正常更新報告推定：

- Host Link 460800／921600 baud 的連續更新與 Misc 速度切換邊界。
- Metadata、Transfer、END／確認等階段的獨立取消，以及拔線／重連。
- CAN bus-off／復原、Device 或 Host 斷電、SW1 重置與 Flash 中斷恢復。
- A／B App 的實際 IRQ 行為、CAN 波形與電氣特性。

<!-- TASK_BODY_END -->

---

[閱讀任務](status-and-reports.html) · [指南入口](index.html)
