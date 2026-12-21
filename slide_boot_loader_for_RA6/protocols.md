[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# ISP 封包格式入口

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/protocols.html) · [RH850](../slide_boot_loader_for_RH850/protocols.html) · [RA6](../slide_boot_loader_for_RA6/protocols.html) · [U5L](../slide_boot_loader_for_U5L/protocols.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [通訊層與映像格式](#packet-layers)
- [依介面查格式](#device-wire-formats)

<a id="packet-layers"></a>

## 通訊層與映像格式

- PC ↔ Host Bridge 使用 Host Link v2。Bridge command number 與 Device command number 分屬不同層。
- Device UART／I2C／Xmodem control 使用既有 framed ISP。
- Xmodem data 使用 XMODEM-CRC128。
- App BIN 使用 Metadata format 6、UPD1 policy 與完整映像 CRC32。RA6M3 的 IRQ ABI 為 A3V1。

[共用 frame、command、INFO 與 Status](/slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)。

<a id="device-wire-formats"></a>

## 依介面查格式

| 介面 | 完整格式的固定來源 | RA6M3 實作 |
| --- | --- | --- |
| CAN | [CAN control／raw data](../slide_boot_loader_for_RL78/reference.html#guide-reference-10) | 此套工程未提供 |
| CAN FD | [FD+BRS 與 raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html) | 此套工程未提供 |
| I2C | [STOP／reply window](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | [IIC2 adapter](i2c-device.html) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) | [SCI8 adapter](uart-device.html) |
| Xmodem | [CRC128／EOT／ACK](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | [串流與 page writer](xmodem-device.html) |

完整 byte offset、endianness、命令 payload 與 CRC 覆蓋範圍保留在上述來源，平台頁不另定一份封包格式。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
