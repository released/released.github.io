[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [欄位、更新確認與報告](status-and-reports.html)

<a id="article_top"></a>

# 更新結果與 Warning

判讀完成條件、App 確認、進度、差異及版本政策。

<!-- TASK_BODY_BEGIN -->
<a id="update-confirmation"></a>

## 更新確認、差異表與報告

- 更新流程把「資料已寫入」與「App 已開始執行」分開記錄。
- Device ISP 更新完成後由 Tool 自動確認 App。
- Misc 的 RUN 仍由使用者明確執行。
- [MD 原稿](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.md)／ [PDF](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.pdf)提供離線說明與測試表。


| 操作 | 成功條件 | 未確認時 |
| --- | --- | --- |
| CAN Start Device Update | metadata、START、所有區塊及 END CRC 通過<br>同一路 CAN 收到 APP_READY，再取得 live INFO，版本／build／實際大小與載入 BIN 相符 | 顯示 END 已完成但 App 未確認<br>不自動重寫 |
| UART／Xmodem／I2C Start Device Update | 完整映像CRC通過<br>重啟後取得APP_READY及live INFO，核對已安裝metadata與載入映像 | 保留已寫入結果<br>確認未完成時不自動重寫 |
| Misc Update HOST APP | 完整映像 CRC、有效標記與 256-byte metadata readback 通過 | 保留 Boot，顯示階段與原因 |
| Misc Run Validated Bridge App | RUN 只送一次<br>Tool 自動在同一 COM、115200 重連，核對相同 board ID、APP mode、完整 metadata、版本／build／大小 | 顯示 RUN 未確認<br>不重送 RUN、不自動擦寫 |
| Compare Metadata | 開啟 Loaded image／Live device 差異表 | 未取得 live 資訊時不以 BIN 補成 live |
| Verify Installed | CAN device 停留 Boot、無更新 session<br>重新計算已安裝映像 CRC，核對尾端 CRC | 回報 metadata／CRC／狀態錯誤，不擦寫 |

重連等待有時間與次數邊界，可由 Cancel 結束。
CAN 確認沿用現有 Host Link 與 CAN 路由，不會重新掃描其他 COM。
版本等摘要與健康回覆是目前執行的韌體回報，不是簽章或功能完整性的認證。

<a id="update-completion"></a>

### 完成提示與下一步

- 可計量階段的百分比表示該階段進度。
- 等待回覆或 App 重啟時顯示動態等待條與 `waiting...`。
- 完整更新條件通過後，Tool 顯示一次完成對話框，並在狀態列與共用映像區保留 `[COMPLETE]` 及下一步操作。
- 開始其他作業、切換 TAB 或載入檔案後，畫面回到目前操作的條件判定。
- 歷史結果可從 Log 與報告查看。
- 斷線後重新執行 `Open + Probe Host` 時，進度條與階段標籤歸零。
- 不沿用上次的 100%。
- 同一連線內的狀態更新不會清除正在執行的進度。
- 報告按鈕依本次儲存結果顯示可開啟的產物，見[更新報告](reports-and-recovery.html#update-html-report)。


| 操作結果 | 畫面提示 | 下一步 |
| --- | --- | --- |
| CAN device 更新且 App 啟動確認通過 | `Device App update complete`<br>CRC／App 已確認，Host CAN 停止，COM 保留 | 可檢查 App code 與板上功能<br>再次更新時重新 Discover Target |
| App 已確認、CAN 已停止，但本次 Host 錯誤計數增加 | `Device App updated / Host counter warning`<br>黃色 `[COMPLETE / WARNING]` | 更新成功<br>查看報告的 counter 差值與 detailed trace，不以重寫 App 清除警告 |
| App 啟動已確認，但 Host CAN STOP 未確認 | `Device App updated / CAN stop not confirmed`<br>黃色 `[COMPLETE / WARNING]` | 更新已成功，CAN 可能仍在運作<br>查看 Shared Log，使用 Disconnect／Close COM 清理後再調整介面，不以重寫 App 處理停止警告 |
| Misc Host App 寫入與驗證通過 | `Host App update complete - RUN required`<br>Host 停留 Boot | 按 `Run Validated Bridge App`<br>若按鈕不可用，先 Read Bridge Update Info／Probe Host |
| Misc 明確 RUN 並重連確認通過 | `Host App startup confirmed`<br>同一 COM、board 與已安裝映像核對完成 | 可檢查 Host App 或切換至 device 介面 |
| 已 END，但 App 未確認、操作失敗或取消 | 保留原始錯誤／取消結果<br>不顯示更新成功對話框 | 依階段、Log 與報告檢查<br>不自動重寫或重送 RUN |

- CAN 在 APP_READY 與 live INFO 核對完成後才停止，不在 Transfer 100% 或 END ACK 當下停止。
- 這裡停止的是 Host CAN controller，不是關閉 COM、切斷 device 電源或停止 App 執行。
- 停止後清除當前 live target 快照。
- 上方卡片須經下一次 Discover 才重新取得資訊，完成結果則保留於狀態區。


- 一般操作收尾與 App 確認後的收尾都以 CAN STOP 回覆作為停止依據。
- 若顯示 `CAN stop is not confirmed`，CAN 可能仍在運作，更新、Enter Boot 與介面切換會保持停用。
- 可先 `Close COM`，再明確執行 `Open + Probe Host`。
- Tool 核對 Host 身分後確認 CAN 已停止，再重新 Discover。
- 此操作保留 Host 電源與 Device Flash，不重送 erase、END 或 RUN。


- UART／I2C 的 ABORT 未確認時，Tool 保留 bus cleanup 未確認狀態，停用 device 操作、介面切換與 Misc 更新。
- 下一步為 `Close COM` → `Open + Probe Host` → `Discover Target`。
- 重新開啟時須確認已支援介面的 ABORT 回覆與 CAN STOP。
- 這項狀態與 App 更新結果分開：若 App 已確認，收尾未確認不表示需要重新寫入。


App 啟動確認涵蓋必要初始化與映像身分，板上的應用功能仍可另行檢查。

#### Discover Target 與 Enter Boot

- `Discover Target` 是唯讀探索，在 Boot 或支援更新協定的 App 模式都可執行，不限於尚未安裝 App 的裝置。
- `Enter Boot` 則是已探索的 App 切入 Boot 的明確操作。
- 探索到 Boot 時不需要再次 ENTER。


| 裝置目前狀態 | 畫面指引 | 操作順序 |
| --- | --- | --- |
| 尚未 Probe Host | `Next: Open + Probe Host, then Discover Target.` | Probe → Discover |
| 已 Probe，尚未 Discover | `Next: Discover Target (available in Boot or App mode).` | Discover → 依回報模式繼續 |
| Discover 回報 Boot | `Boot mode detected. Enter Boot is not needed` | 核對 BIN／條件 → Start Device Update<br>有無已安裝 App 都依實際模式判斷 |
| Discover 回報 App | 粗體黑字 `Next: Enter Boot.` | Discover → Enter Boot → 核對 BIN／條件 → Start Device Update<br>進入 Boot 或作業執行中時，回復一般提示 |

- App 的 INFO／ENTER 回覆由該 App 實作。
- 若自行開發的 App 未提供更新協定，可使用專案定義的 reset／recovery 方式停留 Boot，再 Discover。
- Tool 不以未回覆推定裝置已進入 Boot。
- 完整操作入口見 [MCU CAN device 更新](https://released.github.io/slide_simple_renesas_isp_tool/#mcu-can-device)。




<a id="app-restart-confirmation"></a>

### 重啟等待與 App 確認

<a id="uart0-local-reset"></a>

#### UART0 本機重置

- F13 Classical、F24 Classical／CAN FD、RH850 Classical／CAN FD 的 Custom Transfer 與 App 支援 UART0 `z`／`Z` 一般 MCU 重置。
- UART0 為115200、8-N-1<br>Terminal TX需接 Device UART0 RX，並共地。只有接 Device TX 的單向 Log 線無法送出此命令。
- 接收與重置在主迴圈處理。App 重啟依原本 Boot／App 驗證流程執行<br>Tool 的 Enter Boot 與此本機重置各自獨立。
- Boot 更新期間沿用其原有控制流程<br>完成狀態仍依 live App 確認，不以 UART0 文字取代。

- END CRC 通過後，Tool 依新 App BIN 大小與本次 END CRC 實測耗時，安排 1～6 秒的重啟等待，再開始 APP_READY 唯讀查詢。
- 等待期間不送出 CAN 請求，不切換 COM 或重送 END。
- Cancel 仍可結束確認流程。
- 這段等待包含在原有 12 秒的探測期限內，後續未就緒的查詢間隔至少 100 ms。
- 單次通訊仍有自身的逾時邊界。
- 等待值不是所有 App 的最長啟動時間保證。


- 大小估算 S：將 App BIN bytes 除以 1024、向上取整，再乘以 8 ms。
- 更新後等待為 `max(S, END CRC ms) + 500 ms`，限制在 1000～6000 ms。
- 每 KiB 8 ms 是現有範例的保守排程基準。
- 較慢的實測 END CRC 可提高等待值，並非 MCU 效能規格。


- `Enter Boot` 後則以 live INFO 的「目前已安裝 App 大小」估算 `2 × S + 500 ms`，同樣限制在 1～6 秒。
- 此段預留兩輪檢查，不使用即將更新的新 BIN 大小。
- 未知已安裝大小時使用 6 秒。
- 兩種等待均以最多 20 ms 的短段檢查 Cancel。


- 例如，假設 END CRC 耗時不高於 S：120 KiB 更新後等待 1460 ms、Enter Boot 後等待 2420 ms。
- 247 KiB 分別為 2476 ms 與 4452 ms。
- 實際值以 Log 與報告為準。


排程定義見 [等待時間原始碼](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/app_confirmation_timing.h)。
這項設定不修改 CAN／UART 交易逾時、重試次數或 Device 的 CRC／啟動檢查，也不隱藏通訊計數。

`phases_ms.app_confirmation` 包含重啟等待及 App 確認耗時。
`details` 的 `app_reset_quiet_ms` 與 `app_health_probes` 分別記錄等待設定及實際健康查詢次數。
逾時、取消或 live 資訊不符時，保留 END 已通過的事實，不自動重寫映像。

### 寫入與啟動確認流程

```mermaid
flowchart TD
    A["驗證 BIN／live；1 Metadata 與 2 START"] --> B["3 Transfer：區塊驗證與寫入"]
    B --> E{"4 END：完整 CRC 通過？"}
    E -->|是| W["5 device reset／Boot 交接 App；Tool 重啟等待"]
    W --> H{"APP_READY 與 live INFO 相符？"}
    H -->|是| SC["App confirmed；進入完成結果判定"]
    H -->|逾時或不符| NO["END 已通過／App 未確認；保存結果，不自動重寫"]
    W -->|取消| NO
    A -->|取消或錯誤| C["停止更新／清理；保存結果"]
    B -->|取消或錯誤| C
    E -->|否| C
```

### 完成結果與計數判定流程

```mermaid
flowchart TD
    A["App confirmed；請求停止 Host CAN"] --> CS{"CAN STOP 已確認？"}
    CS -->|是| CT{"本次 Host 錯誤計數增加？"}
    CT -->|未見增加| OK["完成提示；保留計數比較範圍"]
    CT -->|是| HW["完成／計數警告；保留差值與 trace"]
    CS -->|否| CW["完成／CAN 停止未確認；保留 CAN 狀態"]
    OK --> R["保留 Host COM；保存報告；檢查 App"]
    HW --> R
    CW --> R
```


<!-- GUIDE_TASK_PROGRESS -->
### 差異表與分階段進度

<a id="force-old-version"></a>

#### 版本政策與 force upgrade old version firmware

- 版本政策只有一個設定來源：MCU 目前有效 App 的 metadata。
- Tool 的 `Installed Policy` 顯示目前政策，`New App Rule` 顯示成功更新後將採用的設定。
- 不提供另一個常駐開關。


| 已安裝 App 的 version control | 舊版 BIN | 同版 BIN | 新版 BIN |
| --- | --- | --- | --- |
| `0`，disable（預設） | 允許 | 允許 | 允許 |
| `1`，enable | 一般更新拒絕 | 允許 | 允許 |

- 比較的是 App major／minor／patch，不是 build 日期，也不是 Boot 版號。
- 較舊 BIN 即使設定 disable，仍須先通過目前政策。
- 新政策只在成功更新後生效。
- 欄位修改與位址見 [Device App 設定](https://released.github.io/slide_boot_loader_for_RL78/#device-app-config)。


需要有意降版時：

1. 選擇與目標工程相符的 CAN Upgrade、UART ISP、XMODEM-CRC 或 I2C ISP，載入目標 App BIN<br>Probe host、Discover device 並 Enter Boot。
2. 核對目前與目標版本。一般更新被版本政策擋下時，點選 `force upgrade old version firmware`。
3. 在密碼輸入對話框輸入 **3036**。輸入內容遮蔽顯示，不寫入 INI 或 log<br>取消或密碼錯誤時尚未開始更新。
4. 再確認目前版本、目標版本、檔案、範圍與 CRC<br>按 Yes 後僅放行這次更新。
5. 等待 END 與 App confirmed，保存自動報告<br>報告記錄 `force_old_version`、更新前版本及政策，不記錄密碼。

- Worker 在送出前重新讀取 live device。
- 若已安裝版本與確認時不同，就停止並重新確認。
- Boot 的 `FORCE_START 0E` 只略過該次 START 的版本比較，仍檢查 metadata、target、介面、IRQ ABI、minimum Boot、分區、size 與 CRC。
- 不在 Boot、Tool 或 INI 保存解鎖狀態。
- 下一次操作仍走一般政策，重試也只屬於同一更新交易。


- `3036` 是公開的維護確認碼，用於減少誤操作，不是安全認證。
- CAN 請求沒有簽章或身分認證。
- 此功能不作為防止有意修改韌體的安全保護。
- 目前沒有獨立保存最低版本。
- 若 App 因更新中斷而失效，Boot recovery 不再保留先前版本限制，重新驗證映像後可更新。


<a id="tool-metadata-comparison"></a>

#### Metadata 差異表

- Compare Metadata 位於共用映像區，依目前 Device ISP 或 Misc workflow 核對 Loaded image 與 Live device。
- 表格含 Field、Loaded image、Live device、Check。
- 顏色同時搭配文字。


| Check | 顏色 | 意義 |
| --- | --- | --- |
| MATCH | 綠色 | 值一致，或滿足最低 Boot／允許介面條件 |
| CHANGE | 黃色 | 即將更新的版本、build、大小不同<br>這是資訊差異，不是相容性錯誤 |
| MISMATCH | 紅色 | 身分、分區、IRQ ABI、介面或其他契約不符<br>不能更新 |

- 底部顯示目前階段。
- 傳輸使用已確認區塊的百分比，其他等待階段使用動態進度條。
- CAN 分為 Metadata／START／Transfer／END CRC／Confirm App。
- Misc 分為 Metadata／BEGIN／Transfer／CRC-readback。


| 畫面階段 | 進度顯示 | 目前正在等待的結果 |
| --- | --- | --- |
| Metadata／START／END CRC | `waiting...` 與動態等待條 | 對應命令的確認回覆 |
| Transfer | 0～100% | 已獲確認的資料區塊<br>100% 表示資料傳輸完成 |
| App restart | `waiting...` 與動態等待條 | 依映像大小與 END 耗時安排的無 CAN 查詢重啟時間 |
| Check APP_READY | `waiting...` 與動態等待條 | App 就緒狀態回覆 |
| Verify running App | `waiting...` 與動態等待條 | 執行中 App 的身分、版本、build、大小等資料 |
| 完成結果 | 100% 與完成對話框 | 依[完成條件](#update-confirmation)顯示結果 |

- 等待動畫表示 Tool 仍在處理該階段，不是 MCU 回報的驗證百分比。
- Cancel 仍可提出取消。
- 失敗或取消會停止等待動畫，保留該次結果。
- FLASH erase 的時間包含在對應區塊／BEGIN 交易中，不以推估值另報成精確硬體擦除時間。


- Cancel 與 Close COM 分開。
- Cancel 由 worker 在交易邊界停止，嘗試 ABORT 與必要的 bus cleanup，不額外要求 COM 斷線。
- Close COM 則在清理後再斷線。
- 取消要求跨內部清理與重連持續有效。
- 必要 cleanup 可完成，但不消耗使用者的取消要求。
- 下一筆明確操作才開始新的取消狀態。
- 若作業本身正在重連，取消時可能尚未建立新的 COM 連線。
- 已送出的 Flash 操作不能以 PC 按鈕立即撤回。
- END 後取消確認不會復原映像。

<!-- TASK_BODY_END -->

---

[閱讀任務](status-and-reports.html) · [指南入口](index.html)
