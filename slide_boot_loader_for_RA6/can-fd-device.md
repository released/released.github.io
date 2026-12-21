[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# CAN FD 範圍與共用協定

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

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6（範圍與共用協定）](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [RA6M3 範例範圍](#interface-scope)

<a id="interface-scope"></a>

## RA6M3 範例範圍

此套 RA6M3 工程目前提供 I2C、UART、Xmodem 的 Transfer／Boot／App，未提供 CAN FD 範例。此狀態描述工程範圍，不推定其他 RA MCU 或 EVM 的硬體能力。

- [共用 CAN FD 工程與格式](../slide_boot_loader_for_RL78/can-fd-device.html)。
- [RH850 CAN FD 對照](../slide_boot_loader_for_RH850/can-fd-device.html)。
- [RA6M3 可用工程索引](examples.html)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
