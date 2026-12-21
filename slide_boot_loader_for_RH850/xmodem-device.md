[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Xmodem Bootloader 與協定格式

Framed control、XMODEM-CRC128、串流寫入、重送與最終 ACK。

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

**接線速查：** [UART／Xmodem 資料腳位](serial-device.html#rh850-uart-wiring) · [UART0 Log](serial-device.html#rh850-uart0-wiring)

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 工程與接線 | [閱讀](#guide-xmodem-device-1) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-1) |
| 通訊設定 | [閱讀](#guide-xmodem-device-2) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-2) |
| Boot 執行流程 | [閱讀](#guide-xmodem-device-3) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-3) |
| Protocol Format | [閱讀](#guide-xmodem-device-4) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-4) |
| 異常與完成條件 | [閱讀](#guide-xmodem-device-5) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-5) |
| 程式對照與診斷 | [閱讀](#guide-xmodem-device-6) | [RL78](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU 工程與實驗索引

- 工程設定與實板紀錄分開列出。
- 每個入口直接到達對應主題。


| MCU／料號 | 工程設定 | 實驗資料 |
| --- | --- | --- |
| RH850／R7F701684 | [配對工程與配置](#upgrade-rh850-xmodem) | [實板紀錄與限制](experiments.html#rh850-xmodem-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- XMODEM_DEVICE_BEGIN -->
<a id="xmodem-bootloader"></a>
<a id="guide-serial-device-8"></a>

- [XMODEM 共用機制與封包範例](../slide_boot_loader_for_RL78/xmodem-device.html)由 RL78 介面章節維護。
- 本頁提供 RH850 工程與實驗索引。


<a id="guide-xmodem-device-1"></a>

### 工程與接線

- [RH850 UART／Xmodem 接線](serial-device.html#rh850-uart-wiring)。
- [UART0 Log 接線](serial-device.html#rh850-uart0-wiring)。


<a id="guide-xmodem-device-2"></a>

### 通訊設定

- [共用說明與流程](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-2)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-xmodem-device-3"></a>
<a id="xmodem-boot-flow"></a>

### Boot 執行流程

- [共用說明與流程](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-3)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-xmodem-device-4"></a>
<a id="xmodem-protocol"></a>

### Protocol Format

- [共用說明與流程](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-4)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-xmodem-device-5"></a>

### 異常與完成條件

- [共用說明與流程](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-5)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。


<a id="guide-xmodem-device-6"></a>

### 程式對照與診斷

- [共用說明與流程](../slide_boot_loader_for_RL78/xmodem-device.html#guide-xmodem-device-6)。
- [RH850 周邊配置](serial-device.html#guide-serial-device-1)。

<!-- XMODEM_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-xmodem"></a>

### RH850 × Xmodem：工程設定

#### 配對工程、接線與映像

| 項目 | 此組合的設定 |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot 工程 | [`Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem) |
| Boot Flash 用量 | 區段合計：`33,002` bytes<br>位址占用：`34,552`／`65,536` bytes<br>尾端連續餘裕：`30,984` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App 工程 | [`Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app`](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app) |
| Standalone Transfer | [`Sample_Project_RH850_S1_Xmodem_Transfer`](https://github.com/released/Sample_Project_RH850_S1_Xmodem_Transfer)<br>使用自己的 HEX，RAM 串流測試不載入 App BIN、不擦寫 Flash |
| 初次安裝 | Boot 工程的 `DefaultBuild/boot0000_FFFF.hex`，以 programmer 安裝<br>MCU 與映像角色須相符 |
| Tool 更新檔 | App 工程的 `DefaultBuild/Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app_update.bin`<br>HEX、Boot/App 合併檔及 Transfer HEX 不載入 App 更新流程 |
| Flash 配置 | 64 KiB Boot：`0x00000–0x0FFFF`<br>App 起點 `0x10000`，上限 960 KiB，含 Metadata、vectors、padding 與 CRC |
| 資料介面 | RLIN31 TX `P0_5`／RX `P0_4`，115200／8-N-1<br>framed control 與 XMODEM-CRC128 raw blocks |
| 接線條件 | [RH850 UART／Xmodem 接線](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart-wiring)<br>斷開 CAN／LPS 共用分支，包含 J21 3–4 及 5–6 |
| UART0 Log | [RLIN30／J14 接線](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart0-wiring)，115200／8-N-1，獨立於更新資料 |
| RAM 交接 | `0xFEDFFFF0..0xFEDFFFFF`<br>返回 Boot request 使用 signature、request、反碼與 owner |

- [Tool Xmodem 操作](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html)提供連線、Discover、Enter Boot、更新與結果確認。
- [Boot 接收與驗證機制](https://released.github.io/slide_boot_loader_for_RH850/xmodem-device.html#xmodem-boot-flow)連結共用 CRC16、block sequence、EOT 與整體映像 CRC32 流程。
- [App 返回 Boot 與 RAM 交接](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff)說明 ENTER 與 UART0 z/Z 的不同用途。完整回覆成功傳送後才執行協定重置。
- [實板量測與確認範圍](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-xmodem-update-measurements)集中列出正式 App 與 test BIN 結果<br>standalone Transfer 的歷史測試與目前交付版分開記錄。
- 程式入口為各工程的 `custom_func.c`：`hardware_init()`、`loop()`<br>移植位置見 [Boot／App 移植](https://released.github.io/slide_boot_loader_for_RH850/porting.html)。

[逐步移植與本介面差異](project-integration.html#porting-profile-rh850-xmodem) · [App 返回 Boot 實作](architecture.html#enter-profile-rh850-xmodem)
<!-- MODEL_DETAILS_END -->

---

[上一主題：UART Bootloader 與協定格式](uart-device.html) · [指南入口](index.html) · [下一主題：App Metadata 與 IRQ](app-development.html)
