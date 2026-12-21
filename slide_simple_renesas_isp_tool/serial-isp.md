[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# 串列共用接線與更新流程

I2C／UART／Xmodem 的共用接線、相容條件、操作流程與診斷。

<!-- TASK_BODY_BEGIN -->
<!-- UART_TOOL_GUIDE_BEGIN -->
| 閱讀任務 | 直接入口 |
| --- | --- |
| 接線、工程與安裝產物 | [閱讀](serial-wiring.html) |
| 更新配對 App | [閱讀](serial-app-update.html) |
| 獨立 Transfer 通訊測試 | [閱讀](serial-transfer.html) |
| Log、RX／TX 與診斷計數 | [閱讀](serial-diagnostics.html) |
| G16 Reference 唯讀探索 | [閱讀](i2c-reference.html) |

<a id="uart-device-operation"></a>
<a id="serial-device-operation"></a>

## 串列介面共用操作

- 接線、更新、通訊測試與診斷依閱讀任務提供獨立入口。
- 各介面設定由獨立操作頁說明。


<!-- SERIAL_PLATFORM_NAV_BEGIN -->
**接線速查：** [RL78](serial-wiring.html#serial-rl78-wiring) · [RH850](https://released.github.io/slide_boot_loader_for_RH850/examples.html#example-wiring) · [RA6](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) · [U5L](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring)

| 介面 | 操作入口 | Bootloader／MCU 工程 |
| --- | --- | --- |
| I2C | [I2C 操作](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/i2c-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/i2c-device.html) |
| UART | [UART 操作](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/uart-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/uart-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/uart-device.html) |
| Xmodem | [Xmodem 操作](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/xmodem-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/xmodem-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/xmodem-device.html) |
<!-- SERIAL_PLATFORM_NAV_END -->

- Tool 只開啟 bridge 的 Host Link COM。
- Device 的資料介面與 UART0 診斷文字分開。
- 各 MCU 的工程是否存在、是否具有實板紀錄，分別以工程指南與實驗資料章節為準。


### 選擇介面與 Workflow

| Tool tab | Workflow | Device 使用的工程 | 用途 |
| --- | --- | --- | --- |
| UART / Xmodem | UART ISP | UART Boot／App | framed ISP 更新 |
| UART / Xmodem | Custom Transfer | UART Transfer | PING、96-byte ECHO、counters，不擦寫 Flash |
| UART / Xmodem | XMODEM-CRC | Xmodem Boot／App | ISP control 加 XMODEM-CRC128 資料傳輸 |
| UART / Xmodem | Xmodem Transfer | Xmodem Transfer | 上述診斷加389-byte CRC32 sink，不擦寫 Flash |
| I2C | I2C ISP | I2C Boot／App | STOP mailbox ISP 更新 |
| I2C | Custom Transfer | I2C Slave Transfer | mailbox 的 PING、ECHO、counters，不擦寫 Flash |
| I2C | G16 Reference (read-only) | 對應 reference sample | 唯讀探索<br>不開放 erase／write／jump |

- Xmodem 位於 **UART / Xmodem → Workflow**，不是另一個 COM 或獨立 tab。
- Device 每份 Boot 只支援其所屬的介面／協定。
- UART0 診斷輸出不屬於第二種更新介面。
<!-- UART_TOOL_GUIDE_END -->

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
