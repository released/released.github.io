[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [串列共用接線與更新流程](serial-isp.html)

<a id="article_top"></a>

# 串列 App 更新流程

完成探索、Enter Boot、App 更新與結果確認。

<!-- TASK_BODY_BEGIN -->
<a id="serial-app-update"></a>

### App 更新操作

| 步驟 | 操作與核對 |
| --- | --- |
| 1 | 燒錄器安裝配對 Boot<br>接妥資料介面，另以 UART0 觀察 Log |
| 2 | 選 bridge COM，按 **Open + Probe Host**<br>核對該介面的 port 與能力 |
| 3 | 選對 tab／Workflow／port，依Boot／App通訊契約設定Device baud或I2C位址／速度<br>見[更新必要條件](#serial-update-requirements) |
| 4 | 載入配對 App 的 _update.bin<br>核對離線 MCU、介面／協定、CRC與版本政策 |
| 5 | **Discover Target** 讀即時 INFO<br>有效 App 會回讀全部256-byte installed metadata |
| 6 | 回報 App 時按 **Enter Boot**<br>已在 Boot 則直接進下一步 |
| 7 | **Compare Metadata／Preflight** 核對後，按 **Start Device Update** 並確認 |
| 8 | 完整映像 CRC與 App 確認通過後顯示完成<br>**Open Last Report** 可開啟 HTML，UART0 可觀察 counter |

**App 返回 Boot 的機制：** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)。

- 有效 App 進入 Boot 後，若30秒沒有完整 ISP request、且更新尚未開始，會回到 App。
- 此時重新 Discover Target → Enter Boot。
- active 更新期間不套用這個閒置跳轉。


- Enter Boot 每次只送出一次 ENTER。ACK 未確認時，Tool 保留原始錯誤，釋放 Bridge 交易並恢復原 port／baud 或 I2C speed 設定，再以有時間上限的唯讀 INFO 查詢確認狀態。
- 確認同一目標、通訊與映像契約、Boot 模式及全部已安裝 Metadata 相符後，才啟用 Start Device Update。原 ACK 未確認的警告保留於 Log。
- 明確拒絕、目標改變、Metadata 不符、取消或確認逾時，會保留失敗結果並要求重新 Discover Target。

- UART／Xmodem 更新在全部映像資料已 ACK、END／EOT 已 ACK 兩個時點，額外讀取 Bridge UART1 計數。最終 UART1 observations 則涵蓋至 App 確認完成。
- Bridge UART1 phase 記錄於 Log 與更新報告 details，差值均相對於該次更新開始前的快照。可用來確認 RX error 首次出現在寫入期間、END／EOT 至重啟期間，或後續 App 確認期間。
- 分段查詢失敗會標示 unavailable，原有更新結果與錯誤計數仍依完整更新檢查判定。

<a id="serial-update-requirements"></a>

#### 通訊設定與更新必要條件

- UART／Xmodem 的 **Device baud** 可輸入十進位300..2000000，或選用常見值。
- Bridge須宣告numeric-rate能力並接受該值。
- F24 host會拒絕分頻誤差超過2%的設定。
- I2C位址使用0x08..0x77，保留位址不開放。
- 速度依port能力提供100／400kHz。
- 這些值保存於INI。
- 修改port、baud、位址或速度後，重新Discover Target。
- Tool設定的是bridge端，不會自動改寫device的周邊設定，也不作slave address掃描。


| 核對項目 | 需要對應的內容 |
| --- | --- |
| 資料介面與協定 | Workflow、Boot、App及BIN的protocol／transport一致<br>Xmodem使用CRC／128-byte block，I2C使用STOP mailbox |
| UART baud／格式 | Tool Device baud、Boot／App UART分頻、live INFO rate與BIN metadata+0x70一致<br>8-N-1，與Host Baud／診斷Log獨立 |
| I2C位址 | Tool選取的7-bit address、Boot／App slave設定與BIN metadata+0x34一致<br>例如device為0x20時，Tool填0x20而非0x40 |
| I2C速度 | 所選100／400kHz、Boot／App編譯rate、live INFO與BIN metadata+0x30一致<br>同時核對上拉、負載與slave時序 |
| MCU與Flash配置 | BIN與live INFO的family／part／target、App起點／容量、Boot保留區、擦除單位一致 |
| 映像與IRQ契約 | metadata格式、CRC32、向量／IRQ ABI有效<br>App要求的minimum Boot不高於已安裝Boot |
| App版本政策 | 依有效installed App的policy判斷<br>啟用時一般更新允許同版／新版，維護降版使用獨立確認操作 |

- I2C INFO不回報slave address。
- Tool以實際選取的交易位址綁定session，再核對讀回的metadata，並非從INFO推測位址。
- 移植時，在配對Boot的 `isp_transport_config.h` 設定 `ISP_UART_BAUD`／`ISP_POLICY_UART_BAUD`， 或 `ISP_BUS_RATE`／`ISP_I2C_ADDRESS`／`ISP_LINK_PARAMETER_0`／`ISP_LINK_PARAMETER_1`。
- 同步調整board adapter的分頻、slave位址與時序，再重建Boot／App並安裝配對Boot。
- 產物與建置位置見[串列工程配置](https://released.github.io/slide_boot_loader_for_RL78/#serial-device-engineering)。
- 範例目前維持115200與0x20／100kHz。
- 其他設定的電氣／實板驗證依實際專案進行。


```mermaid
flowchart TD
    A["Open + Probe Host"] --> B["選介面 / Workflow / 配對 App BIN"]
    B --> C["Discover Target / 即時 INFO"]
    C --> D{"Device 模式"}
    D -- App --> E["Enter Boot / 確認 Boot / 30秒閒置窗口"]
    D -- Boot --> F["比對 MCU / metadata / IRQ / 版本 / 介面"]
    E --> F
    F -- 不符合 --> X["顯示差異 / 不擦寫"]
    F -- 符合 --> G["START / 資料傳輸 / 完整 CRC"]
    G --> H["重啟 / APP_READY / live identity"]
    H --> I["完成提示 / HTML與JSON報告 / 診斷 Log"]
```

<a id="serial-recovery-guidance"></a>

### 判讀、取消與報告

| 訊息／情況 | 核對方向 |
| --- | --- |
| 看不到可用 port | 重新 Probe<br>核對 bridge 是否宣告 UART forwarding／I2C能力及選取 port |
| Check BIN update interface / protocol | 選擇配對 BIN與 Workflow<br>不直接改副檔名或metadata bytes |
| MCU／Flash／IRQ ABI／minimum Boot mismatch | 查看 Compare Metadata<br>重建配對工程 |
| I2C busy／reply未完成 | 核對位址、上拉與完整111-byte read<br>Tool只讀取等待，不重送寫入指令 |
| XMODEM handshake／block／EOT未確認 | 保存 Log<br>分別核對 C、ACK／NAK與完整CRC<br>EOT只送一次 |
| END通過但 APP_READY未確認 | 保留報告並核對 App初始化、電源與Log<br>不自動重寫或重送END |
| Cancel | Worker清理 device／bridge交易<br>UI不自行關閉另一條COM |

- 成功、失敗、取消都產生 JSON／HTML report。
- Tool不自動開啟瀏覽器。
- 報告欄位與開啟方式見 [Firmware update report](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report)。

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-isp.html) · [指南入口](index.html)
