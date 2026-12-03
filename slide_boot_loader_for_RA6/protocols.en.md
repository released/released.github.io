[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# ISP packet formats

- [Transport and image layers](#packet-layers)
- [Formats by interface](#device-wire-formats)

<a id="packet-layers"></a>

## Transport and image layers

- PC to Host Bridge uses Host Link v2. Bridge and Device command numbers belong to different layers.
- Device UART, I2C and Xmodem control retain framed ISP.
- Xmodem data uses XMODEM-CRC128.
- App BIN uses Metadata format 6, UPD1 policy and whole-image CRC32. RA6M3 uses A3V1 as its IRQ ABI.

[Shared frame, command, INFO and Status](../slide_boot_loader_for_RL78/serial-device.html?lang=en#guide-serial-device-5).

<a id="device-wire-formats"></a>

## Formats by interface

| Interface | Canonical complete format | RA6M3 implementation |
| --- | --- | --- |
| CAN | [CAN control / raw data](../slide_boot_loader_for_RL78/reference.html?lang=en#guide-reference-10) | Not provided by this set |
| CAN FD | [FD+BRS and raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html?lang=en) | Not provided by this set |
| I2C | [STOP / reply window](../slide_boot_loader_for_RL78/i2c-device.html?lang=en#i2c-protocol) | [IIC2 adapter](i2c-device.html?lang=en) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html?lang=en#uart-protocol) | [SCI8 adapter](uart-device.html?lang=en) |
| Xmodem | [CRC128 / EOT / ACK](../slide_boot_loader_for_RL78/xmodem-device.html?lang=en#xmodem-protocol) | [Stream and page writer](xmodem-device.html?lang=en) |

Byte offsets, endianness, command payloads and CRC coverage stay in those owners. Platform pages do not define another wire format.

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
