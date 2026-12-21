<a id="article_top"></a>

# MCU 範例與接線索引

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/examples.html) · [RH850](../slide_boot_loader_for_RH850/examples.html) · [RA6](../slide_boot_loader_for_RA6/examples.html) · [U5L](../slide_boot_loader_for_U5L/examples.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="device-upgrade-paths"></a>

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

| 介面 | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| CAN | [Boot](can-device.html) | [App](can-device.html) | 未提供 |
| CAN-FD | [Boot](can-fd-device.html) | [App](can-fd-device.html) | 未提供 |
| I2C | [Boot](i2c-device.html) | [App](i2c-device.html) | 未提供 |
| UART | [Boot](uart-device.html) | [App](uart-device.html) | 未提供 |
| XMODEM | [Boot](xmodem-device.html) | [App](xmodem-device.html) | 未提供 |

工程名稱、資料 pin 與 Log 對照由各介面頁及接線頁維護。範例尚無公開 repository 入口。

---

[U5L Bootloader](index.html)
