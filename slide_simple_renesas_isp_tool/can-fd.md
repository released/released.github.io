[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# CAN FD 操作

FD+BRS、速率、App 更新與通訊測試。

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

<!-- FD_UPDATE_BEGIN -->
<a id="can-fd-update"></a>

## CAN FD App 更新操作

設定與責任範圍：

- Bus：nominal 500 kbit/s、data 2 Mbit/s、BRS、64-byte FD 資料幀。
- Tool／MCU CAN host：負責傳輸。
- MCU CAN device Boot：負責映像驗證與 Flash 寫入。
- F24 證據範圍：一般 App 寫入、END CRC、APP_READY、UART counter、初次 Boot 更新，以及 App → Enter Boot → 更新 → App 確認<br>重啟後七項 Host 錯誤計數差值均為零。
- RH850：沿用相同 Tool 操作<br>EVM 接線、256-byte Flash page 與實測耗時見 [RH850工程](https://released.github.io/slide_boot_loader_for_RH850/can-fd-device.html#guide-can-device-5)／[更新耗時](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-update-timing)。
- 未涵蓋範圍：長時間連續更新、queue 壓力與故障／斷電恢復。

### 準備與設定

| 項目 | 核對內容 |
| --- | --- |
| PC Tool | 使用支援 FD burst 的 FirmwareUpgradeTool |
| MCU CAN host | F24 Bridge App 宣告 CAN FD bit1 與 FD burst bit13<br>Host Boot 維持原有版本 |
| MCU CAN device | 配對的 CAN FD Boot／App<br>初裝 Boot 使用燒錄器 |
| Bus | 實際 transceiver、分析儀、供電、共地及終端適用於此 FD 設定 |
| Tool CAN TAB | CAN FD、Nominal 500K、Data 2M<br>Standard request0x700／response0x701 |
| 更新 BIN | `RL78_F24_Boot_loader_CAN_FD_app_update.bin`，metadata mode2、nominal mask4、data mask2 |
| PC 到 Host Link | 可先用115200<br>此速度與 CAN nominal／data phase 分開設定 |

若 host 缺少 bit13，Tool 在寫入前拒絕更新。
使用 [Misc Host App 更新](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware)
載入 `RL78_F24_Bridge_app_bridge_update.bin`，完成後明確 RUN、重新 Probe 核對能力。
此流程更新 Host App，不改 Host Boot。

### 操作順序與結果

| 順序 | 操作 | 核對結果／未符合時 |
| --- | --- | --- |
| 1 | Open + Probe Host | Host 身分及能力有效<br>失敗時先檢查 COM／Host Link |
| 2 | CAN FD／500K／2M，載入 FD update BIN | Metadata／CRC 有效，介面與 live device 設定一致 |
| 3 | Discover Target | 顯示 live Boot 或 App<br>無回覆時檢查兩端 FD timing／接線 |
| 4 | live App 時按 Enter Boot | 重新確認 Boot<br>已在 Boot 時不需 ENTER |
| 5 | Start Device Update | metadata／政策／版本／IRQ／分區通過才進行區塊寫入 |
| 6 | 等待 END 與 App 確認 | 全映像 CRC、APP_READY 與 live 身分比對通過 |
| 7 | 閱讀完成提示及 Firmware update report | CAN_STOP ACK 後清除 target session，保留 Host COM |

- 接收使用 RXMB0 中斷與 8 筆 RAM queue。
- Boot／App 向量與 Flash 交接詳見 [FD device 接收與中斷](https://released.github.io/slide_boot_loader_for_RL78/#can-fd-device-rx)。
- CAN FD 的 IRQ owner、HANDOFF、更新完成與返回 Boot 標記，依 [RAM 交接契約](/slide_boot_loader_for_RL78/boot-app-contract.html#guide-porting-5) 保存及消費。
- Flash CRC 通過後仍需完成 App 確認。
- 實板核對時保留 Tool Log、Firmware update report 與 device UART Log，分別確認：


| 階段 | 可觀察結果 |
| --- | --- |
| Boot 安裝／Discover | 使用 programmer 安裝 Boot HEX<br>Tool 顯示 live Boot、FD 模式與相符的 MCU／分區 |
| App 更新 | 載入 FD App update BIN<br>metadata／CRC／路由核對通過後才開始更新 |
| END 與 App 啟動 | Tool 確認 APP_READY 與 live 版本／build／size<br>UART 顯示 `CAN update: completed` |
| App 接收路徑 | UART 顯示 `CAN RX: RXMB0 interrupt -> RAM queue=8 -> main; vector=0x4C`，並持續輸出 V1／V2 counter |
| 再次更新 | 再次 Discover App → Enter Boot → 更新<br>若 ENTER 已逾時回 App，重新 Discover／Enter Boot |

- 有效 App 的 ENTER session 在 START 前使用30秒 inactivity。
- 若已返回 App，重新 Discover → Enter Boot，再開始更新。
- 開始寫入後逾時不會直接跳入未完成映像。
- START 本身不擦除 Flash，區塊 COMMIT 驗證通過後才由 Flash driver 寫入。



- 報告及成功／失敗欄位沿用 [更新確認與驗證紀錄](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation)。
- END 後的等待與查詢時序見 [重啟等待與 App 確認](https://released.github.io/slide_simple_renesas_isp_tool/#app-restart-confirmation)。
- 完成提示與報告同時保留映像驗證結果及 Host 計數警告。
- Metadata 的逐欄內容見 [共用欄位指南](https://released.github.io/slide_simple_renesas_isp_tool/#tool-ui-fields)， 不以離線 BIN 資訊代替 live device 身分。


### 封包格式

[CAN FD 區塊與 Host Link 封包格式](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)集中說明三幀區塊、padding、ACK 與 Bridge 封裝。

### 更新流程總覽

```mermaid
flowchart TD
    HOST["Probe MCU CAN host / FD能力"] --> SELECT["CAN FD /500K /2M /載入BIN"]
    SELECT --> LIVE["Discover MCU CAN device"]
    LIVE --> MODE{"live App？"}
    MODE -->|是| ENTER["Enter Boot /重新確認"]
    MODE -->|否，已在Boot| META["metadata /政策 /版本 /IRQ /分區核對"]
    ENTER --> META
    META -->|通過| WRITE["START / FD區塊 / COMMIT"]
    META -->|不符| STOP["拒絕寫入 /顯示原因"]
    WRITE --> END{"END CRC與App確認通過？"}
    END -->|是| DONE["CAN_STOP /完成提示 /HTML與JSON報告"]
    END -->|否| ERROR["記錄失敗 /有限清理 /重新確認狀態"]
```
<!-- FD_UPDATE_END -->

[CAN FD 通訊測試](custom-transfer.html#can-fd-custom-transfer)／[RL78 工程與實驗索引](../slide_boot_loader_for_RL78/can-fd-device.html)／[RH850 工程與實驗索引](../slide_boot_loader_for_RH850/can-fd-device.html)。

---

[Tool 首頁](index.html) · [共用接線與更新流程](serial-isp.html) · [結果與報告](status-and-reports.html)
