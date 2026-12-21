[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# UART Bootloader 與協定格式

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RA6M3](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RA6M3](flash-library-ra6m3.html#flash-only-ra6m3) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/uart-device.html) · [RH850](../slide_boot_loader_for_RH850/uart-device.html) · [RA6](../slide_boot_loader_for_RA6/uart-device.html) · [U5L](../slide_boot_loader_for_U5L/uart-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[逐步移植與本介面差異](project-integration.html#porting-profile-ra6m3-uart) · [App 返回 Boot 實作](app-development.html#enter-profile-ra6m3-uart)

- [工程與接線](#upgrade-ra6m3-uart)
- [Boot Flash 保留與用量](#boot-flash-usage-ra6m3-uart)
- [通訊設定](#uart-settings)
- [Boot 收包與回覆機制](#uart-boot-flow)
- [Protocol Format](#uart-protocol)
- [異常、完成與程式對照](#uart-completion)

<a id="upgrade-ra6m3-uart"></a>

## 工程與接線

| EVM／MCU | 介面 | 工程 | 接線 | 實驗紀錄 |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](examples.html#project-catalog) | [EVM 接點](serial-device.html#ra6m3-evm-wiring) | [UART](experiments.html#ra6m3-uart-update-measurements) |

<a id="boot-flash-usage-ra6m3-uart"></a>

## Boot Flash 保留與用量

| 項目 | 數值 |
| --- | --- |
| Boot Flash 用量 | 區段合計：`15,886` bytes<br>位址占用：`16,702`／`65,536` bytes<br>尾端連續餘裕：`48,834` bytes<br>[計算方式](architecture.html#boot-flash-usage) |

<a id="uart-settings"></a>

## 通訊設定

預設為 115200 baud，8-N-1。這是範例設定。修改時同步 `configuration.xml`、`isp_project_config.h` 與配對映像，再核對 live INFO／metadata。

[IDE 與建置](serial-device.html#guide-serial-device-2) · [Tool 操作](tool-guides.html#tool-links)。

<a id="uart-boot-flow"></a>

## Boot 收包與回覆機制

- RX ISR 僅寫入 bounded ring，queue 滿時丟棄新 byte 並記錄 drop。
- 前景處理 framing／CRC／command 與回覆。
- TX_DATA_EMPTY 不代表資料已送完，pending action 等待 TX_COMPLETE。
- TX 使用有限 deadline 與失敗鎖定，無自動重送 Flash 指令。
- App／Transfer 可提供唯讀 UART diagnostics，區分 Device lifetime 與 Bridge delta。


<div class="flow-start"></div>

### RA6M3 SCI8 framed ISP

```mermaid
flowchart TD
    accTitle: RA6M3 SCI8 framed ISP
    accDescr: RX interrupts enqueue bounded binary data. Foreground validates complete frames and CRC, dispatches commands and confirms TX_COMPLETE before consuming a pending reset. Overflow and failed TX remain observable.
A[SCI8 RX IRQ] --> B[Bounded RX ring]
    B --> C[Foreground complete-frame CRC check]
    C --> D{Request valid?}
    D -->|No| E[Reject or record RX error]
    D -->|Yes| F[Dispatch and encode reply]
    F --> G{Physical TX_COMPLETE?}
    G -->|Yes| H[Release pending action]
    G -->|Failure or deadline| I[Latch TX failure, cancel pending reset]
```

[完整 Flash 更新流程](architecture.html#ra6m3-update-flow) · [App ENTER 流程](app-development.html#app-enter-boot)。

<a id="uart-protocol"></a>

## Protocol Format

完整格式使用 [RL78 共用來源](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol)。RA6M3 不改 command number、payload 定義與既有 CRC 契約。

[Status 與錯誤定義](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes)。

<a id="uart-completion"></a>

## 異常、完成與程式對照

END／EOT 成功後，Tool 仍須確認 APP_READY 與 256-byte installed metadata。取消或未知結果不自動重做擦除／END／RUN。

- `src/custom_func.c`：前景 dispatch、timer flags、LED／Log。
- `ra6m3_isp_runtime.c`：角色、framing、pending action。
- `ra6m3_i2c.c`／`ra6m3_uart.c`：資料 bus adapter。
- `ra6m3_image.c`／`ra6m3_flash.c`：映像與 Boot Flash backend。
- Boot 預設靜默。App／Transfer 的 SCI7 Log 與資料介面獨立。

[結果與報告](tool-guides.html#tool-links)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
