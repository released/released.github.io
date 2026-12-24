[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [串列工程、EVM 與接線](serial-device.html)

<a id="article_top"></a>

# EVB 供電、jumper 與除錯

依板上位置設定供電、共用 jumper、VCOM 與除錯路徑。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html) · [U5L](../slide_boot_loader_for_U5L/serial-device.html)

</details>

<!-- TASK_BODY_BEGIN -->
[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="u5l4-board-identity"></a>

## 使用的 EVM 與周邊

| 項目 | 設定 |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| 目標 MCU | **R7F711002AEBFP**，R-Car U5L4，QFP176，Ethernet T1S 版本 |
| e2 studio Alpha11 Device | **R7F711002EBFP**<br>Device 選單名稱不含中間的 `A` |
| 主晶振 | **J33 安裝 20 MHz 晶振**<br>在 MCU 座右側與 J26 長排針之間、J4／J5 上方<br>J33 不是短路帽位置 |
| PC 連線 | **J15 USB-C**：板載 J-Link debug／VCOM<br>目標板仍需獨立外部電源 |

- 以下方位均以 **jumper／元件面朝上，USB J15 在左下，J17／J19／J24 電源插座在右上** 為準。
- 中央大插座是 MCU U1。
- 右下角黑色開關是 SW1 RESET。
- 定位依板卡手冊 Rev.2.02 pp.12,19 的正面圖。


- UART／Xmodem、I2C、CAN／CAN FD 的資料腳位分別由各介面接線表說明。

- RLIN31 VCOM、OSTM0 與 LED10 沿用板級配置<br>ISP 的 timer ISR 舉旗標，前景執行 LED 與 Log。

<a id="u5l4-power-jumpers"></a>

## 電源入口與 jumper

- 預設使用 **外部 3.3 V**，不接 main board。
- 下列兩種供電擇一。
- 5 V 方案使用板載 regulator，**MCU I/O 與 VCOM 仍為 3.3 V**。


| 接點／jumper | 板上相對位置／鄰近標的 | 外部 3.3 V（預設） | 外部 5 V |
| --- | --- | --- | --- |
| J17，黑色 GND jack | 右上三個大電源插座中最左側，黑色 | 電源負極 | 電源負極 |
| J24，3.3 V 紅色 jack | 右上三個大電源插座中最右側，旁印 3V3 | **+3.3 V** | **不接** |
| J19，5 V 紅色 jack | 右上三個大電源插座中間，旁印 5V0 | **不接** | **+5.0 V** |
| J18，3.3 V 來源 | J19／J24 電源座與 LED2／LED3 下方的六腳座<br>在 J21／J22 上方 | **3–6 短路**，其餘 OPEN | **1–4 短路**，其餘 OPEN |
| J20，5 V 來源 | 右側電源區，J22 右邊的四腳座<br>在 J13 上方 | **全部 OPEN** | **3–4 短路**，1–2 OPEN |
| J21，3.3 V 電流橋接 | 電源座下方、J13 上方<br>兩個並排直立座的左側，旁印 P3V3 | **1–2 短路** | **1–2 短路** |
| J22，5 V 電流橋接 | J21 右側、J20 左側的直立座，旁印 P5V0 | 1–2 短路<br>此方案無 5 V，非 MCU 得電必要條件 | **1–2 短路** |
| J13，A0VREFH | 右側中段，J21／J22／J20 下方、LED4～LED7 上方的六列三腳排針<br>最上列 | **1–2 短路** | **1–2 短路** |
| J13，A1VREFH | 同一組 J13，由上往下第 2 列，旁印 A1VREFH | **4–5 短路** | **4–5 短路** |
| J13，E0VCC | 同一組 J13，由上往下第 3 列，旁印 E0VCC | **7–8 短路** | **7–8 短路** |
| J13，E1VCC | 同一組 J13，由上往下第 4 列，旁印 E1VCC | **10–11 短路** | **10–11 短路** |
| J13，SYSVCC | 同一組 J13，由上往下第 5 列，旁印 SYSVCC | **13–14 短路** | **13–14 短路** |
| J13，VDDIOF | 同一組 J13，由上往下最下列，旁印 VDDIOF | **16–17 短路** | **16–17 短路** |

兩種電源共用下列設定，以板載 J-Link debug／VCOM 為使用情境：

| 元件 | 板上相對位置／鄰近標的 | 設定 | 用途／注意事項 |
| --- | --- | --- | --- |
| J16 | 左下角，USB J15 正下方，旁印 J-Link COM Port、TXD／RXD | **1–2、3–4 短路** | 原生 RLIN31 VCOM<br>不需外加 UART 訊號線 |
| J37 | 左上，LED10～LED17 上方、J14／J23 下方的 LED CTRL 長排針<br>1–2 為最左一組 | **1–2 短路**，其餘先 OPEN | 接通 LED10 |
| J12 | MCU U1 座左下方、J7／J8 上方，旁印 RESET 的三腳座 | **1–2 短路** | debugger reset<br>**2–3 會把 MCU 保持在 reset** |
| J11 | 左下 SEGGER 標誌框的左上方、靠左板邊，旁印 DBG I/F | **OPEN** | 使用板載 debug<br>外接 debugger 時依指南調整 |
| J9 | USB J15 上方、SEGGER 標誌左下方，旁印 RA4M2 RESET | **OPEN** | 讓 RA4M2／J-Link／VCOM 正常執行 |
| J34／J35／J36 | MCU 座下緣偏右、J25 長排針上方<br>由左至右為 J34 TRST、J35 FLMD、J36 MODE | **全部 OPEN** | 正常 user／debug 模式 |
| J29／J31／J38 | MCU 座上方、J27 長排針下方<br>實際由左至右為 **J29、J38、J31** | OPEN | 本範例不接 main board<br>OPEN 不代表所有 mux 都斷線 |
| J14／J23 | 左上 J37／LED CTRL 上方、J30 下方<br>J14 在左、J23 在右 | 暫不接 | 未使用外配 pull-up/down 電源 |
| J30 | 最左上角，R-Car 標誌左側，旁印 PULL_DOWN／PULL_UP 的長排針 | 暫不接 | 未使用外配 pull-up/down 接線 |
| J32 | 右下 SW1 RESET 開關左側、GreenPAK 框下方，旁印 ERROR OUT | 暫不接 | 未使用 ERROROUT 監控 |
| SW1 | 最右下角的黑色 RESET 開關，位於 LED4～LED7／GreenPAK 下方 | **中間 OFF** | 避免停在永久 reset 位置 |

- **J15 USB-C 供 debug／VCOM 通訊，不能取代 J24／J19 的目標板供電。**
- 先斷電再改 jumper<br>J18 的 **3–6 不是 3–4**，依 pin1 標示核對，不以左右方向猜測。
- J13 每列只選一個來源<br>外部電源與 main-board 電源不能同時選通。
- J16 維持原生 RLIN31 VCOM 接法。
- PCB revision 與除錯方式對照見 [Debug 與獨立執行](#u5l4-debug-reset)。

<a id="u5l4-header-numbering"></a>

## J25～J28 排針編號

- **板上絲印是 MCU 封裝腳號**。
- `J28/11`（絲印 143） 的 `/11` 是手冊中的接頭內序號，板上對應的是 **143**。
- 依 UM Rev.2.02 Tables 7.6～7.9，兩種編號對照如下：


| 排針 | 接頭內序號 | 板上絲印＝MCU pin | 位置（依上述板卡方向） |
| --- | --- | --- | --- |
| J25 | 1～44 | 1～44 | MCU 座下方 |
| J26 | 1～44 | 45～88 | MCU 座右側 |
| J27 | 1～44 | 89～132 | MCU 座上方 |
| J28 | 1～44 | 133～176 | MCU 座左側 |

J16、J37 等其他接頭仍依各自的接頭腳號辨識，不能套用上表的 MCU 絲印編號。

<a id="u5l4-debug-reset"></a>

## Debug 與獨立執行

| 路徑 | J11（左下SEGGER框左上，DBG I/F<br>V0201/V0202） | J12（MCU座左下，RESET） | 限制 |
| --- | --- | --- | --- |
| 板載J-Link OB | OPEN | 1–2 | 本專案使用e2 studio U5L Alpha11進行應用Flash下載、除錯及VCOM通訊 |
| 外接E2/E2 Lite／支援的J-Link經J10 | CLOSED | 1–2 | 隔離板載debug，核對20-pin 1.27 mm cable與實際U5L工具支援 |
| 正常獨立執行 | 依debug使用情況 | OPEN | 使用GreenPAK reset，冷啟動另外驗證 |

- 使用板載 J-Link 時，e² studio 選擇 J-Link ARM 與 R7F711002EBFP。

- ISP 更新前先 Terminate 除錯工作階段。改動 J11／J12 前先斷電。

- J9 保持 OPEN，讓板載 J-Link／VCOM 正常執行。外接 debugger 不會取代 J24／J19 的目標板供電。

- 本範例保留既有 CSA／Option Byte<br>MCU ROM programming 與本指南的 ISP 協定是不同路徑。

<a id="u5l4-board-setup-steps"></a>

## 接線與啟動順序

1. 斷電核對板號、MCU、20 MHz 晶振與 PCB revision。

2. 選定一種供電方式，設定電源與共用 jumper。

3. 依所選介面接 F24 bridge，接好 GND<br>VCOM 維持獨立。

4. 接通目標板電源，再以 J15 USB data cable 連接 PC。

5. 終端機選 J-Link VCOM，設定 115200、8N1、無流量控制。

6. 在 e² studio 核對所選 Boot 工程與 ELF，再進行下載。

7. Terminate 後，以 ISP Tool 探索目標並依所選介面更新配對 App。

<a id="u5l4-board-sources"></a>

## 接線資料來源

- Renesas 176-pin Piggyback Board User’s Manual：R20UT5415ED0202，Rev.2.02，pp.12、19、25–27、32–35、52–59。

- 板卡電路圖：D020707_04_S11_V0202，power、debug／VCOM 與 LED 電路。

- J25～J28 編號依 Tables 7.6–7.9<br>早期 PCB 的 J31／J38 功能絲印須依對應電路圖辨識。

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-device.html) · [指南入口](index.html)
