[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# I2C 操作

I2C port、7-bit 位址、時脈、App 更新與 Custom Transfer。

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

<a id="i2c-operation"></a>


1. 依下表 MCU／EVM 接線連接 SCL／SDA、共地及相容上拉，再完成 [Open + Probe Host](operation.html#tool-operation)。
2. 選 **I2C** tab、實接 **Bridge port**、**I2C speed** 與未左移的 **Slave (7-bit)**<br>值須符合已安裝的 Boot／App 及 BIN。範例預設為 100 kHz／`0x20`，並非固定限制。
3. 更新 App 選 **I2C ISP**，依[共用更新流程](serial-app-update.html#serial-app-update)執行<br>測試獨立 Transfer 選 **Custom Transfer → Discover Test Target → Transfer Test**，不載入 BIN、不擦寫 Flash。

| 需要查閱的資料 | 直接入口 |
| --- | --- |
| MCU 工程、Boot／App 機制、實驗資料 | [RL78 I2C](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850 I2C](../slide_boot_loader_for_RH850/i2c-device.html)／[RA6 I2C](../slide_boot_loader_for_RA6/i2c-device.html)／[U5L I2C](../slide_boot_loader_for_U5L/i2c-device.html) |
| MCU／EVM 資料與獨立 Log 接線 | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)／[U5L](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| App 如何回到 Boot、需保留哪些程式 | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| 導入自己的 App：逐步移植 | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| 位址／速率與映像要求 | [通訊設定與更新必要條件](serial-app-update.html#serial-update-requirements) |
| NACK、timeout 或 App 未確認 | [錯誤與未知結果](reports-and-recovery.html#tool-error-guidance) |

- G16 Reference 是另一個唯讀 workflow，不提供 ISP erase／write／jump。
- 見[Reference 探索](i2c-reference.html#4-i2c-master)。


---

[Tool 首頁](index.html) · [共用接線與更新流程](serial-isp.html) · [結果與報告](status-and-reports.html)
