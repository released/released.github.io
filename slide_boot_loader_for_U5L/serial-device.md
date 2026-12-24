[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html)

<a id="article_top"></a>

# 串列工程、EVM 與接線

串列工程、EVM 與接線

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html) · [U5L](../slide_boot_loader_for_U5L/serial-device.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
**封包查表：** [Frame、命令、INFO 與 Status](serial-protocol.html#guide-serial-device-5)
<!-- TASK_AID_END -->


[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="guide-serial-device-1"></a>

<a id="u5l4-evm-wiring"></a>

<a id="資料介面與-log"></a>

## 使用的 EVM 與周邊

| 項目 | 設定 |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| 目標 MCU | **R7F711002AEBFP**，QFP176 |
| e² studio Alpha11 Device | **R7F711002EBFP** |
| 主晶振 | **J33 安裝 20 MHz 晶振**<br>不是短路帽位置 |
| PC 連線 | **J15 USB-C**，板載 J-Link debug／RLIN31 VCOM |

先核對 [EVB 供電、jumper 與除錯](evb-setup.html)，再查閱所選介面的接線。

| 介面 | 接線速查 |
| --- | --- |
| CAN | [資料接線、Log 與實體 pin](can-device.html#u5l4-can-wiring) |
| CAN FD | [資料接線、Log 與實體 pin](can-fd-device.html#u5l4-can-fd-wiring) |
| I2C | [資料接線、Log 與實體 pin](i2c-device.html#u5l4-i2c-wiring) |
| UART | [資料接線、Log 與實體 pin](uart-device.html#u5l4-uart-wiring) |
| Xmodem | [資料接線、Log 與實體 pin](xmodem-device.html#u5l4-xmodem-wiring) |

<a id="guide-serial-device-2"></a>

<a id="ide-與產物"></a>

## 在 e² studio 使用

1. 開啟 e² studio U5L Alpha11，選擇與工程資料夾分離的 Eclipse workspace。

2. 選擇 File → Import → General → Existing Projects into Workspace，指定所選工程的 `e2studio` 目錄。

3. 取消 Copy projects into workspace，保留工程根目錄與相對路徑。

4. 選取目標工程，使用 Debug／GNU Arm Embedded 13.2.1，執行 Build Project。

5. 在 Debug Configurations 核對工程名稱與 ELF 完整路徑<br>Debugger 選 J-Link ARM／R7F711002EBFP。

6. 使用 Boot 的 ELF／SREC 進行首次下載。ISP Tool 使用配對 App 的 `*_update.bin`。

7. standalone ISP 更新前先 Terminate 除錯工作階段，並依所選 reset 路徑核對 J11／J12。

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
