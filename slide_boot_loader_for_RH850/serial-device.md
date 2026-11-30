[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# 串列 ISP 共用工程與協定契約

平台配置、C header、建置、Metadata、SC 與共用 Frame／命令／INFO／Status。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與另一平台對照</summary>

| 章節／規格 | 本頁 | 另一平台 |
| --- | --- | --- |
| 配置與資料來源 | [閱讀](#guide-serial-device-1) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-1) |
| 編輯、產生與建置 | [閱讀](#guide-serial-device-2) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2) |
| Metadata offset與協定配置 | [閱讀](#guide-serial-device-3) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-3) |
| SC設定與重新產生 | [閱讀](#guide-serial-device-4) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-4) |
| Framed control與INFO | [閱讀](#guide-serial-device-5) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5) |
| 驗證範圍 | [閱讀](#guide-serial-device-9) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-9) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_SERIAL_CHAPTER_BEGIN -->
## 公開範圍與串列協定參考

RH850 串列的共用協定由 RL78 章節維護。已公開的配對工程見 [介面索引](index.html#boot-interfaces)。

<!-- RH850_SERIAL_WIRING_BEGIN -->
<a id="rh850-serial-wiring"></a>

## RH850 接線速查

適用板卡：RH850/F1KM-S1 BLDC Starter Kit V2，MCU 為 R7F701684。資料介面連到 F24 Bridge，UART0 診斷 Log 使用另一條 UART/USB 路徑。

[UART／Xmodem 資料接線](#rh850-uart-wiring) · [I2C 資料接線](#rh850-i2c-wiring) · [UART0 Log 接線](#rh850-uart0-wiring) · [CAN／CAN FD 接線](can-device.html#rh850-evm-can-ports)

<a id="rh850-uart-wiring"></a>

### UART／Xmodem 資料接線

| F24 Bridge | RH850 Device | 方向 |
| --- | --- | --- |
| UART1 TX `P74` | RLIN31 RX `P0_4` | Bridge → Device |
| UART1 RX `P75` | RLIN31 TX `P0_5` | Device → Bridge |
| GND | GND | 共地 |

- UART 與 Xmodem 共用此組資料接線，使用 8-N-1；Device baud 須與已安裝韌體一致，範例為 115200。
- 從 CN9 引出時，pin 4 經 `S8_2` 接 TX，pin 5 經 `S8_5` 接 RX；同一接點的 I2C／CAN 選擇須斷開。
- `P0_4`／`P0_5` 也連到 CAN1 transceiver 選擇 `S7_1`／`S7_3` 與 LPS 選擇 `J21`。直接連接 Bridge 時，這些共用分支須斷開，避免另一個周邊占用資料腳位。
- `J21` 的 **3–4（RX）及 5–6（TX）短路帽須移除**。3–4 接到 `R152`、5–6 接到 `R151`，兩者均為 10 kΩ 下拉；重置期間 UART 腳位釋放為輸入時，這些分支會影響閒置電位。
- 兩板須共地並確認 I/O 電壓相容；此處的 TX／RX 為 MCU 邏輯訊號，不接 RS-232 電位。

<a id="rh850-i2c-wiring"></a>

### I2C 資料接線

| F24 Bridge | RH850 Device | 訊號 |
| --- | --- | --- |
| IICA0 SCL `P62` | RIIC1 SCL `P8_1` | SCL |
| IICA0 SDA `P63` | RIIC1 SDA `P8_0` | SDA |
| GND | GND | 共地 |

- SCL／SDA 使用與兩端 I/O 相容的上拉；7-bit 位址及速率依韌體與 Tool 設定，範例為 `0x20`／100 kHz。
- CN9 的 I2C 切換路徑接到 RIIC0 `P0_11`／`P0_12`。此處 RIIC1 工程須從 `P8_1`／`P8_0` 的實際引出點接線。

<a id="rh850-uart0-wiring"></a>

### UART0 診斷 Log 接線

| RH850 Device | BLDC Starter Kit V2 板載路徑 |
| --- | --- |
| RLIN30 TX `P0_2` | `J14` 1–2 → UART/USB |
| RLIN30 RX `P0_3` | `J14` 3–4 ← UART/USB |

- Terminal 選板卡的 UART/USB COM，使用 115200、8-N-1。此路徑與 CAN／CAN FD 範例一致。
- UART0 負責文字 Log；更新資料走前述 RLIN31 或 RIIC1。
- 接頭、切換與共用腳位來源：[Renesas 板卡手冊](https://www.renesas.com/en/document/mat/rh850f1km-s1-bldc-starter-kit-v2-users-manual)，表 15、26、27、32；MCU 腳位與實際工程設定須一併核對。
<!-- RH850_SERIAL_WIRING_END -->

- [I2C 配對工程與接線](i2c-device.html#upgrade-rh850-i2c)
- [Xmodem 配對工程與接線](xmodem-device.html#upgrade-rh850-xmodem)

<a id="guide-serial-device-1"></a>

### 配置與資料來源

[RH850 接線速查](#rh850-serial-wiring)集中列出 UART／Xmodem、I2C、UART0 Log 與 EVM 切換位置。

<a id="guide-serial-device-2"></a>

### 編輯、產生與建置

[共用契約與說明](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2)；實際參數與工程配置依該章列出的平台及配對工程判讀。

<a id="guide-serial-device-3"></a>

### Metadata offset與協定配置

[共用契約與說明](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-3)；實際參數與工程配置依該章列出的平台及配對工程判讀。

<a id="guide-serial-device-4"></a>

### SC設定與重新產生

<a id="rh850-serial-sc-roundtrip"></a>

[共用契約與說明](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-4)；實際參數與工程配置依該章列出的平台及配對工程判讀。

<a id="guide-serial-device-5"></a>

### Framed control與INFO

[共用契約與說明](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5)；實際參數與工程配置依該章列出的平台及配對工程判讀。

<a id="guide-serial-device-9"></a>

### 驗證範圍

<a id="rh850-serial-runtime"></a>

[公開工程與實板紀錄](experiments.html#experiment-scope)。

<!-- RH850_SERIAL_CHAPTER_END -->

---

[上一主題：App Metadata 與 IRQ](app-development.html) · [指南入口](index.html) · [下一主題：Boot／App 移植與 Flash](porting.html)
