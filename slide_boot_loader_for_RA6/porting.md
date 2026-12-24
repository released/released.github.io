[知識庫首頁](https://released.github.io/) · [RA6 Bootloader](index.html)

<a id="article_top"></a>

# Boot／App 移植與 Flash

Boot／App 移植與 Flash

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

| 閱讀目的 | 操作路徑 |
| --- | --- |
| 沿用完整範例及 ISP Tool | [配對工程與逐步整合](project-integration.html) |
| 調整 Boot 保留容量 | [分區修改範例](flash-partition.html) |
| 已有自訂 Host／協定 | [Flash library 與 IDE 教學](flash-library.html) |
| 查閱 linker、IRQ 與交接條件 | [工程與交接參考](boot-app-contract.html) |

## 移植起步路徑

[從配對範例導入自己的應用](project-integration.html#project-integration-walkthrough)

[Boot Flash 分區調整範例](flash-partition.html#boot-partition-resize)

1. 從 `Sample_Project_RA6M3_UART_printf` 確認獨立 Log、1-ms GPT0 與 LED。
2. 選擇一組介面的 Transfer，確認二進位收送與 diagnostic counters。
3. 配置配對 Boot／App 的 Flash、RAM、向量與 Metadata 契約。
4. 導入 Flash adapter，檢查所有 busy-time IRQ／helper／constant 的 RAM closure。
5. 以 Boot programmer 映像初次安裝，再由 Tool 更新 App BIN。
6. 依 [實驗紀錄](experiments.html) 分別保存 default／大容量 BIN、重啟與錯誤情境的證據。

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
