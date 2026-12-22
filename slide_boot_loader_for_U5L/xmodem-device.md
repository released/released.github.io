<a id="article_top"></a>

# Xmodem Bootloader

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

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-xmodem"></a>

## MCU、配置與證據索引

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

- 資料介面： `RLIN30` — `115200 / XMODEM-CRC128`。

- [Boot／App](examples.html#device-upgrade-paths) · [接線](#u5l4-xmodem-wiring) · [量測與報告](experiments.html#u5l4-xmodem-update-measurements)

## 工程入口

| 項目 | 設定 |
| --- | --- |
| Boot 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash 用量 | 區段合計：`22,416` bytes<br>位址占用：`22,416`／`32,768` bytes<br>尾端連續餘裕：`10,352` bytes<br>[計算方式](architecture.html#boot-flash-usage) |
| App 工程 | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="u5l4-xmodem-wiring"></a>

## 資料介面與 Log 接線

[EVB 供電與 jumper](evb-setup.html#u5l4-power-jumpers) · [Debug 與獨立執行](evb-setup.html#u5l4-debug-reset)

| 用途 | U5L MCU 訊號 | MCU pin | 板上接點／jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20（絲印 20） |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21（絲印 21） |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24（絲印 24）、J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23（絲印 23）、J16/3 |
| LED10 | `P18_0` | `143` | J28/11（絲印 143）、J37 1–2 |

- J25～J28 的板上絲印是 MCU 封裝腳號。
- 例如 `J28/11`（絲印 143）的 `/11` 是接頭內序號。
- J16／J37 仍依各自的接頭腳號。


| F24 Bridge | U5L Device | 方向 |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`，J25/21（絲印 21） | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`，J25/20（絲印 20） | Device → Bridge |
| GND | J17，黑色 GND jack | 共地 |

- RLIN30 資料介面使用 115200、8N1、無流量控制<br>TX／RX 交叉連接。

- J16 位於左下 USB J15 正下方<br>1–2、3–4 短路，將 RLIN31 接至板載 VCOM。資料線與 Log 分開。

- J37 位於左上 LED10～LED17 上方<br>最左側 1–2 短路後接通 LED10。

- OSTM0 以 IRQ28 提供 1 ms tick。

- Boot 每 500 ms、App 每 125 ms 切換 LED10。

- Boot／App 每秒輸出獨立 ALIVE counter。

- App 透過 RLIN31 接收 Z/z 一般重置<br>Boot 不處理此按鍵。

<!-- U5L_INTERFACE_WIRING_END -->

## 更新流程

使用共用串列流程：探索、Enter Boot、完整 Metadata、START、資料傳輸、END／EOT，再確認 App 與已安裝映像。

控制封包仍使用 framed ISP，只有資料串流使用 XMODEM-CRC128。重複 block 不再次寫入，未確認 EOT 不自動重送。

[共用封包定義](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool 操作](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](app-development.html#app-enter-boot)

[逐步導入](project-integration.html#porting-profile-u5l4-xmodem) · [App → Boot](app-development.html#enter-profile-u5l4-xmodem)

---

[U5L Bootloader](index.html)
