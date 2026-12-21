<a id="article_top"></a>

# UART Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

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

<a id="upgrade-u5l4-uart"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / 8-N-1`。

- [Boot／App](examples.html#device-upgrade-paths) · [接線](serial-device.html#u5l4-evm-wiring) · [量測與報告](experiments.html#u5l4-uart-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash 用量 | 區段合計：`21,744` bytes<br>位址占用：`21,744`／`32,768` bytes<br>尾端連續餘裕：`11,024` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

資料 UART 與文字 Log 分開。串列回覆傳送失敗時保留原錯誤，且不執行待處理重設。

[共用封包定義](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool 操作](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](app-development.html#app-enter-boot)

[Integration](project-integration.html#porting-profile-u5l4-uart) · [App → Boot](app-development.html#enter-profile-u5l4-uart)

---

[U5L Bootloader](index.html)
