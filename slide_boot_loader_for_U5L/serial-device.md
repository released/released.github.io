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


<a id="guide-serial-device-1"></a>

<a id="u5l4-evm-wiring"></a>

MCU 為 `R7F711002AEBFP`，使用 `Y-RCAR-U5L-176PIN-PB-T1-V1`，主振盪器為 `20MHz`。

## 資料介面與 Log

| 用途 | MCU 訊號 | 實體 pin／接頭位置／絲印 |
| --- | --- | --- |
| UART／Xmodem TX | P00_2 / RLIN30 TX | 20 / J25 local 20 / 20 |
| UART／Xmodem RX | P00_3 / RLIN30 RX | 21 / J25 local 21 / 21 |
| I2C SDA | P00_11 / RIIC0 SDA | 26 / J25 local 26 / 26 |
| I2C SCL | P00_12 / RIIC0 SCL | 27 / J25 local 27 / 27 |
| CAN／CAN FD TX | P00_0 / CAN0 TX | 18 / J25 local 18 / 18 |
| CAN／CAN FD RX | P00_1 / CAN0 RX | 19 / J25 local 19 / 19 |
| Log TX | P00_5 / RLIN31 TX | 24 / J25 local 24 / 24 |
| Log RX | P00_4 / RLIN31 RX | 23 / J25 local 23 / 23 |
| LED10 | P18_0 | 143 / J28 local 11 / 143 |

- UART／Xmodem TX 接 F24 UART1 RX，RX 接 F24 UART1 TX，並共地。板上 VCOM 經 J16 的 1–2／3–4 接 RLIN31，只作 Log。

- I2C 使用外接上拉電阻，電壓須符合兩側 I/O。SDA／SCL 分別對接 F24 所選 I2C port。

- CAN／CAN FD 必須經目標端 CAN 收發器，再接 F24 的 CANH／CANL。依總線兩端配置終端電阻，並確認共同參考地。

- J25／J26／J27／J28 絲印對應 MCU pin number，接頭 local position 與絲印不可混用。LED10 需 J37 的 1–2 連接。

<a id="guide-serial-device-2"></a>

## IDE 與產物

1. 在 e² studio 匯入所選工程的 `e2studio` 目錄，核對專案名稱與 MCU。

2. 選取工程後執行 Build Project，確認 Problems 沒有錯誤，並檢查該工程的 Debug 產物。

3. 燒錄器使用 Boot 的 ELF／SREC。ISP Tool 使用配對 App 的 `*_update.bin`，不能載入 Boot 或整片燒錄檔。

4. Debug Configurations 核對所選工程與 ELF 完整路徑，再開始安裝。standalone 更新前先 Terminate 除錯工作階段。

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
