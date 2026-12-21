<a id="article_top"></a>

# I2C Bootloader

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

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-i2c"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RIIC0` — `100kHz / 7-bit 0x20`。

- [Boot／App](examples.html#device-upgrade-paths) · [接線](serial-device.html#u5l4-evm-wiring) · [量測與報告](experiments.html#u5l4-i2c-update-measurements)

## 工程入口

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash 用量 | 區段合計：`22,904` bytes<br>位址占用：`22,904`／`32,768` bytes<br>尾端連續餘裕：`9,864` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

請求以 STOP 分界，回覆經 mailbox 保留到完整讀取。NACK、STOP、預取與未讀完回覆共同決定是否可執行 pending reset。

[共用封包定義](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](app-development.html#app-enter-boot)

[Integration](project-integration.html#porting-profile-u5l4-i2c) · [App → Boot](app-development.html#enter-profile-u5l4-i2c)

---

[U5L Bootloader](index.html)
