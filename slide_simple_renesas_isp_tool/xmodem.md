[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# Xmodem 操作

XMODEM-CRC128 更新與無 Flash 串流測試。

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RL78/F13](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RL78/F13](../slide_boot_loader_for_RL78/flash-library-f13.html#flash-only-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-library-f24.html#flash-only-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-library-g16.html#flash-only-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-library-g22.html#flash-only-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-library-rh850.html#flash-only-rh850)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-library-ra6m3.html#flash-only-ra6m3)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-library-u5l4.html#flash-only-u5l4) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<a id="xmodem-operation"></a>


1. 依下表 MCU／EVM 接線完成資料 UART 接線，再執行 [Open + Probe Host](operation.html#tool-operation)。Xmodem 使用同一個 **UART / Xmodem** tab，不另開 COM。
2. 設定 **Bridge port** 與 **Device baud**<br>更新 App 時 Workflow 選 **XMODEM-CRC**，使用配對 Xmodem App BIN，依[共用更新流程](serial-app-update.html#serial-app-update)執行。
3. 測試獨立 Xmodem Transfer 時選 **Xmodem Transfer → Discover Test Target → Transfer Test**。Tool 執行 PING／ECHO／counters 與 CRC128 streaming，資料進入診斷 RAM sink，不擦寫 Flash。

| 需要查閱的資料 | 直接入口 |
| --- | --- |
| MCU 工程、Boot／App 機制、實驗資料 | [RL78 Xmodem](../slide_boot_loader_for_RL78/xmodem-device.html)／[RH850 Xmodem](../slide_boot_loader_for_RH850/xmodem-device.html)／[RA6 Xmodem](../slide_boot_loader_for_RA6/xmodem-device.html)／[U5L Xmodem](../slide_boot_loader_for_U5L/xmodem-device.html) |
| MCU／EVM 資料與獨立 Log 接線 | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)／[U5L](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| App 如何回到 Boot、需保留哪些程式 | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| 導入自己的 App：逐步移植 | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| CRC16、block、EOT 與 ACK | [Xmodem 協定格式](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) |
| 完成、取消與未知結果 | [共用報告與結果判讀](status-and-reports.html) |

---

[Tool 首頁](index.html) · [共用接線與更新流程](serial-isp.html) · [結果與報告](status-and-reports.html)
