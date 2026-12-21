[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# I2C Bootloader 與協定格式

I2C Slave、STOP mailbox、111-byte reply window 與更新完成條件。

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](architecture.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [RH850/F1KM-S1](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [RH850/F1KM-S1](flash-library-rh850.html#flash-only-rh850) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

**接線速查：** [I2C 資料腳位](serial-device.html#rh850-i2c-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring)

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 工程與接線 | [閱讀](#guide-i2c-device-1) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-1) |
| 通訊設定 | [閱讀](#guide-i2c-device-2) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-2) |
| Boot 執行流程 | [閱讀](#guide-i2c-device-3) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-3) |
| Protocol Format | [閱讀](#guide-i2c-device-4) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-4) |
| 異常與完成條件 | [閱讀](#guide-i2c-device-5) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-5) |
| 程式對照與診斷 | [閱讀](#guide-i2c-device-6) | [RL78](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU 工程與實驗索引

- 工程設定與實板紀錄分開列出。
- 每個入口直接到達對應主題。


| MCU／料號 | 工程設定 | 實驗資料 |
| --- | --- | --- |
| RH850／R7F701684 | [配對工程與配置](#upgrade-rh850-i2c) | [實板紀錄與限制](experiments.html#rh850-i2c-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- I2C_DEVICE_BEGIN -->
<a id="i2c-bootloader"></a>
<a id="guide-serial-device-7"></a>

- [I2C 共用機制與封包範例](../slide_boot_loader_for_RL78/i2c-device.html)由 RL78 介面章節維護。
- 本頁提供 RH850 工程與實驗索引。


<a id="guide-i2c-device-1"></a>

### 工程與接線

- [RH850 I2C 接線](serial-device.html#rh850-i2c-wiring)。
- [UART0 Log 接線](serial-device.html#rh850-uart0-wiring)。


<a id="guide-i2c-device-2"></a>

### 通訊設定

- [共用說明與流程](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-2)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-i2c-device-3"></a>
<a id="i2c-boot-flow"></a>

### Boot 執行流程

- [共用說明與流程](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-3)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-i2c-device-4"></a>
<a id="i2c-protocol"></a>

### Protocol Format

- [共用說明與流程](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-4)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-i2c-device-5"></a>

### 異常與完成條件

- [共用說明與流程](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-5)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-i2c-device-6"></a>

### 程式對照與診斷

- [共用說明與流程](../slide_boot_loader_for_RL78/i2c-device.html#guide-i2c-device-6)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。

<!-- I2C_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-i2c"></a>

### RH850 × I2C：工程設定

#### 配對工程、接線與映像

| 項目 | 此組合的設定 |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot 工程 | [`Sample_Project_RH850_S1_ISP_Boot_loader_I2C`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C) |
| Boot Flash 用量 | 區段合計：`33,670` bytes<br>位址占用：`35,220`／`65,536` bytes<br>尾端連續餘裕：`30,316` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App 工程 | [`Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app) |
| Transfer 工程 | [`Sample_Project_RH850_S1_I2C_Slave_Transfer`](https://github.com/released/Sample_Project_RH850_S1_I2C_Slave_Transfer)，使用自己的 HEX 執行 PING／ECHO／計數器測試 |
| 初次安裝 | Boot 工程的 `DefaultBuild/boot0000_FFFF.hex`，由 programmer 安裝<br>確認 MCU 與擦除範圍 |
| Tool 更新檔 | App 工程的 `DefaultBuild/Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app_update.bin`<br>HEX、boot_app 合併檔與 Transfer HEX 不放入 App 更新欄 |
| Flash 配置 | 64 KiB Boot 在 `0x00000–0x0FFFF`。App BIN 範圍為 `0x10000–0xFFFFF`，上限 960 KiB，含 Metadata、vectors、padding 與 CRC。 |
| 資料介面 | [RIIC1 接線與 EVM 引出點](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-i2c-wiring)。範例為 7-bit `0x20`／100 kHz，Boot／App／BIN／Tool 設定須一致。 |
| UART0 Log | [RLIN30 與 J14 接線](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart0-wiring)，115200 8-N-1。 |
| RAM 交接 | `0xFEDFFFF0..0xFEDFFFFF`<br>返回 Boot request：`signature／request／反碼／owner` |

- 接頭、共地、相容上拉及 CN9 的 RIIC0／RIIC1 差異集中於 [RH850 I2C 接線](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-i2c-wiring)。
- [Tool I2C 操作](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html)提供接線、Discover、Enter Boot、更新與結果確認。
- [Boot 接收與驗證機制](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html#i2c-boot-flow)集中描述此介面的接收、CRC、更新命令與完成回覆。
- [App 返回 Boot 與 RAM 交接](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff)說明 ENTER 與 UART0 z/Z 的差異<br>實際保留位址以本節表格為準。
- [實板量測與確認範圍](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-i2c-update-measurements)集中記錄 Transfer 與五種 App BIN 的驗證結果。
- 程式入口為配對工程的 `custom_func.c`：`hardware_init()`／`loop()`<br>移植修改位置見 [Boot／App 移植](https://released.github.io/slide_boot_loader_for_RH850/porting.html)。

[逐步移植與本介面差異](project-integration.html#porting-profile-rh850-i2c) · [App 返回 Boot 實作](architecture.html#enter-profile-rh850-i2c)
<!-- MODEL_DETAILS_END -->

---

[上一主題：CAN FD Bootloader 與工程](can-fd-device.html) · [指南入口](index.html) · [下一主題：UART Bootloader 與協定格式](uart-device.html)
