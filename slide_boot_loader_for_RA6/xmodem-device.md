[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Xmodem Bootloader 與協定格式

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

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[逐步移植與本介面差異](project-integration.html#porting-profile-ra6m3-xmodem) · [App 返回 Boot 實作](app-development.html#enter-profile-ra6m3-xmodem)

- [工程與接線](#upgrade-ra6m3-xmodem)
- [Boot Flash 保留與用量](#boot-flash-usage-ra6m3-xmodem)
- [通訊設定](#xmodem-settings)
- [Boot 收包與回覆機制](#xmodem-boot-flow)
- [Protocol Format](#xmodem-protocol)
- [異常、完成與程式對照](#xmodem-completion)

<a id="upgrade-ra6m3-xmodem"></a>

## 工程與接線

| EVM／MCU | 介面 | 工程 | 接線 | 實驗紀錄 |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](examples.html#project-catalog) | [EVM 接點](serial-device.html#ra6m3-evm-wiring) | [Xmodem](experiments.html#ra6m3-xmodem-update-measurements) |

<a id="boot-flash-usage-ra6m3-xmodem"></a>

## Boot Flash 保留與用量

| 項目 | 數值 |
| --- | --- |
| Boot Flash 用量 | 區段合計：`17,586` bytes<br>位址占用：`18,402`／`65,536` bytes<br>尾端連續餘裕：`47,134` bytes<br>[計算方式](architecture.html#boot-flash-usage) |

<a id="xmodem-settings"></a>

## 通訊設定

預設為 115200 baud，8-N-1，XMODEM-CRC128。這是範例設定。修改時同步 `configuration.xml`、`isp_project_config.h` 與配對映像，再核對 live INFO／metadata。

[IDE 與建置](serial-device.html#guide-serial-device-2) · [Tool 操作](tool-guides.html#tool-links)。

<a id="xmodem-boot-flow"></a>

## Boot 收包與回覆機制

- Control 保留 framed ISP。Data 使用現有 128-byte Xmodem blocks、CRC16 與 EOT／ACK。
- Boot 將有效資料交給 128-byte Flash page adapter，END／EOT 仍驗證整份 App CRC32。
- App／Transfer 的 command `0x24` 使用 RAM sink，不擦寫 Flash。
- Control-TX 失敗會清除 streaming 與 pending reset，避免遺留重置動作。


<div class="flow-start"></div>

### RA6M3 XMODEM-CRC128 data path

```mermaid
flowchart TD
    accTitle: RA6M3 XMODEM-CRC128 data path
    accDescr: Framed control starts a CRC128 stream. Valid blocks feed the Boot page writer or the App/Transfer RAM sink; invalid or duplicate blocks follow existing CRC128 rules. A failed control TX clears streaming and pending reset.
A[Framed control selects stream] --> B[Receive CRC128 block]
    B --> C{Block CRC and sequence valid?}
    C -->|No| D[Reject according to CRC128 rules]
    C -->|Yes| E{Role}
    E -->|Boot| F[Ordered page writer and Flash]
    E -->|App or Transfer| G[RAM diagnostic sink]
    F --> H[ACK or final EOT validation]
    G --> H
    H --> I{Control TX complete?}
    I -->|No| J[Clear streaming and pending reset]
    I -->|Yes| K[Continue or complete stream]
```

[完整 Flash 更新流程](architecture.html#ra6m3-update-flow) · [App ENTER 流程](app-development.html#app-enter-boot)。

<a id="xmodem-protocol"></a>

## Protocol Format

完整格式使用 [RL78 共用來源](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)。RA6M3 不改 command number、payload 定義與既有 CRC 契約。

[Status 與錯誤定義](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes)。

<a id="xmodem-completion"></a>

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
