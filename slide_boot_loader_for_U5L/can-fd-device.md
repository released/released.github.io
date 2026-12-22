<a id="article_top"></a>

# CAN FD Bootloader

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

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6（範圍與共用協定）](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-can-fd"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`。

- [Boot／App](examples.html#device-upgrade-paths) · [接線](#u5l4-can-fd-wiring) · [量測與報告](experiments.html#u5l4-can-fd-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash 用量 | 區段合計：`28,568` bytes<br>位址占用：`28,568`／`32,768` bytes<br>尾端連續餘裕：`4,200` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="u5l4-can-fd-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](evb-setup.html#u5l4-power-jumpers) · [Debug 與獨立執行](evb-setup.html#u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18（絲印 18） |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19（絲印 19） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


- U5L CAN TX 接外接收發器 TXD<br>收發器 RXD 接 U5L CAN RX。

- F24 CANH／CANL 分別接收發器 CANH／CANL，並建立共同參考地。

- Piggyback board 沒有板載 CAN 收發器<br>CANH／CANL 不接 MCU GPIO。

- CAN FD 使用支援 FD data rate 的收發器。總線兩端配置終端電阻，收發器 I/O 須符合 U5L 3.3 V。

- 本範例使用 RS-CANFD0 的 CAN0，不使用 CANXL。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用 CAN v5：探索、Enter Boot、RESET Metadata、64 組有序 Metadata、SEAL、START、64-byte block、COMMIT、END，再確認 App。

RX FIFO 中斷僅搬移有界 frame，前景執行協定與 Flash。CAN FD 保留 FDF／BRS／DLC 檢查，最後 64-byte block 的未使用部分為 FF。

[共用封包定義](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool 操作](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](app-development.html#app-enter-boot)

[逐步導入](project-integration.html#porting-profile-u5l4-can-fd) · [App → Boot](app-development.html#enter-profile-u5l4-can-fd)

---

[U5L Bootloader](index.html)
