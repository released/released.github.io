[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# ISP 封包格式入口

依閱讀目的查閱協定層級與五種介面格式。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/protocols.html) · [RH850](../slide_boot_loader_for_RH850/protocols.html) · [RA6](../slide_boot_loader_for_RA6/protocols.html) · [U5L](../slide_boot_loader_for_U5L/protocols.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 通訊層與映像格式 | [閱讀](#packet-layers) | [RL78](../slide_boot_loader_for_RL78/protocols.html#packet-layers) |
| Device 封包格式 | [閱讀](#device-wire-formats) | [RL78](../slide_boot_loader_for_RL78/protocols.html#device-wire-formats) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="packet-layers"></a>

## 先區分通訊層與映像格式

| 層級 | 資料與用途 | 規格入口 |
| --- | --- | --- |
| PC ↔ Bridge | Host Link binary frame、交易命令與 Bridge 狀態<br>不是 Device ISP payload | [Host Link v2](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/HOST_LINK_PROTOCOL_V2.md) |
| Bridge ↔ Device | 以下五種 Device 更新協定<br>Bridge 轉送不代表已通過 Device 映像驗證 | [依介面選擇封包](#device-wire-formats) |
| App BIN | Metadata、向量／IRQ、程式及映像 CRC<br>是檔案格式，不是另一種通訊 frame | [Metadata 與映像 decode](reference.html) |

<a id="device-wire-formats"></a>

## Device ISP 封包格式

- 共用串列與 CAN FD wire 說明由 RL78 章節維護，適用相同 wire 契約的 RH850 工程。
- 平台腳位、Flash、IRQ 與 RAM 仍以所選 MCU 配置為準。


| 介面 | 格式與範例 | 內容 | 本平台工程／流程 |
| --- | --- | --- | --- |
| CAN | [CAN 封包](reference.html#guide-reference-10) | control／raw image／response、ID、長度、CRC 與序號 | [RH850 CAN](can-device.html) |
| CAN FD | [CAN FD 封包](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | BEGIN8／DATA64／COMMIT8、FD+BRS、padding 與 ACK | [RH850 CAN FD](can-fd-device.html) |
| I2C | [I2C 封包](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | 7-bit 位址、write／read 交易、framed control 與 CRC32 | [RH850 I2C](i2c-device.html) |
| UART | [UART 封包](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5) | framed header、command、sequence、payload 與 CRC32 | [RH850 UART](uart-device.html) |
| Xmodem | [Xmodem 封包](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | framed control、CRC128 block、ACK／NAK 與 EOT | [RH850 Xmodem](xmodem-device.html) |

[平台架構與交接差異](architecture.html) · [MCU／介面配置](examples.html) · [Tool 操作](../slide_simple_renesas_isp_tool/)。

---

[上一主題：Bootloader 整體架構](architecture.html) · [指南入口](index.html) · [下一主題：MCU 範例與接線索引](examples.html)
