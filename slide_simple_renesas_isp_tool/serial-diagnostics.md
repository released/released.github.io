[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [串列共用接線與更新流程](serial-isp.html)

<a id="article_top"></a>

# 串列 Log 與診斷計數

查閱獨立 Log、RX／TX、queue 與 Device 診斷。

<!-- TASK_BODY_BEGIN -->
<a id="serial-device-diagnostics"></a>

### Device 串列診斷

<a id="serial-uart0-console"></a>

#### UART0 本機操作與封包文字

- F13、F24、G16、G22 的 UART／I2C App 與 Custom Transfer，以獨立 UART0 提供診斷文字<br>資料介面維持 UART1 或 I2C。
- Terminal 使用 115200、8-N-1<br>傳送 `z` 或 `Z` 可要求一般 MCU 重置。App 重啟仍經過原本的 Boot 驗證流程<br>進入更新模式使用 Tool 的 Enter Boot。
- 有效封包顯示 `RX`／`TX`、16-bit `seq`、`cmd`、`len` 與完整 payload。回覆需對應相同 sequence<br>Tool 另外檢查 CRC 與回傳資料。
- PING／ECHO 測試資料為 `i XOR 0xA5`，例如 `A5 A4 A7 A6`<br>sequence 隨 request 遞增，資料本身維持固定測試圖樣。
- 文字輸出在主迴圈進行<br>I2C 的 TX trace 等到完整回覆經最後 NACK／STOP 確認。CRC 錯誤或不完整的 frame 不會成為有效封包 trace。
- `TRACE ISP LOG_DROP` 表示診斷文字被丟棄，不能據此推定資料傳輸遺失。G16 借用既有封包緩衝區，文字服務最多延後下一筆解析 200ms<br>其餘 MCU 使用獨立有上限的文字佇列。
- I2C 回覆未被完整讀取時，mailbox 在最後活動後 2 秒放棄交易。該回覆不算成功傳送，待輸出的相關 trace 以文字丟棄處理，待執行的 ENTER 動作也會取消。
- 交易已放棄、資料 bus idle 且沒有更新作業時，UART0 `z/Z` 可要求一般重置<br>不需要先完成另一筆通訊。bus 仍忙碌時持續等待，逾時本身不會自動重置 MCU。

此本機控制適用於上述 UART／I2C App 與 Transfer，不改變各 Boot 或 Xmodem 專案的控制功能。

- Transfer Test 分開記錄 PING／ECHO／counter（Xmodem 另含 CRC128 streaming）與最後 live INFO 重讀結果。
- 子測試通過後若 INFO 重讀失敗，整體作業仍為失敗。
- 操作名稱及錯誤檢查方向依實際 I2C／UART／Xmodem 介面顯示。
- 原始錯誤保留於 Log 與錯誤明細。


- 支援診斷能力的 UART／Xmodem App 或 Transfer，在 Discover、Transfer Test及更新後確認 App時， Tool會顯示 `Device UART observations`。
- 這是 Device本次執行的快照，不是每次更新的差值。
- `Bridge UART1 observations` 則來自 bridge。
- 兩者分開記錄，不互相代替。


| 欄位 | 意義與核對方向 |
| --- | --- |
| RX errors | Device UART接收硬體錯誤<br>核對baud、電壓、共地與訊號 |
| RX drops | Device接收queue已滿而丟棄的新資料<br>核對主迴圈處理、長時間關閉IRQ與傳送節奏 |
| TX timeouts | Device本機傳送未在界限內完成<br>與對端未收到ACK是不同觀察點 |
| RX peak／pending | 本次執行的queue最高使用量／讀取快照當下的待處理bytes |

- 未宣告診斷能力時，Tool不送出診斷命令，也不以零值代替未提供的資訊。
- Boot更新與I2C mailbox維持各自能力。
- 不因缺少UART診斷而拒絕更新。
- 封包欄位集中於[串列診斷格式](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#serial-uart-diagnostics)。

[更新取消與錯誤判讀](serial-app-update.html#serial-recovery-guidance)

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-isp.html) · [指南入口](index.html)
