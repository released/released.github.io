[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# ISP packet format index

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/protocols.html) · [RH850](../slide_boot_loader_for_RH850/protocols.html) · [RA6](../slide_boot_loader_for_RA6/protocols.html) · [U5L](../slide_boot_loader_for_U5L/protocols.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Transport and image layers](#packet-layers)
- [Formats by interface](#device-wire-formats)

<a id="packet-layers"></a>

## Communication layers and image formats

- PC to Host Bridge uses Host Link v2. The Bridge command number and Device command number belong to different layers.
- Device UART, I2C and Xmodem control retain framed ISP.
- Xmodem data uses XMODEM-CRC128.
- App BIN uses Metadata format 6, UPD1 policy and whole-image CRC32. RA6M3 uses A3V1 as its IRQ ABI.

[Shared frame, command, INFO and Status](/slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5).

<a id="device-wire-formats"></a>

## Formats by interface

| Interface | Canonical complete format | RA6M3 implementation |
| --- | --- | --- |
| CAN | [CAN control／raw data](../slide_boot_loader_for_RL78/reference.html#guide-reference-10) | Not provided by this set |
| CAN FD | [FD+BRS and raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html) | Not provided by this set |
| I2C | [STOP／reply window](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | [IIC2 adapter](i2c-device.html) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) | [SCI8 adapter](uart-device.html) |
| Xmodem | [CRC128／EOT／ACK](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | [Stream and page writer](xmodem-device.html) |

Complete byte offset, endianness, command payload and CRC coverage definitions remain in those owners. Platform pages do not define another wire format.

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
