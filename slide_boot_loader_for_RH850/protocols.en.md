[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# ISP packet format index

Find protocol layers and five interface formats by reading goal.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/protocols.html) · [RH850](../slide_boot_loader_for_RH850/protocols.html) · [RA6](../slide_boot_loader_for_RA6/protocols.html) · [U5L](../slide_boot_loader_for_U5L/protocols.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Communication layers and image formats | [Read](#packet-layers) | [RL78](../slide_boot_loader_for_RL78/protocols.html#packet-layers) |
| Device packet formats | [Read](#device-wire-formats) | [RL78](../slide_boot_loader_for_RL78/protocols.html#device-wire-formats) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="packet-layers"></a>

## Separate communication layers from image formats

| Layer | Data and purpose | Specification entry |
| --- | --- | --- |
| PC ↔ Bridge | Host Link binary frame, transaction commands, and Bridge state<br>Not a Device ISP payload | [Host Link v2](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/HOST_LINK_PROTOCOL_V2.md) |
| Bridge ↔ Device | The five Device update protocols below<br>Bridge forwarding does not establish successful Device image validation | [Select packets by interface](#device-wire-formats) |
| App BIN | Metadata, vectors/IRQ, code, and image CRC<br>A file format, rather than another communication frame | [Metadata and image decode](reference.html) |

<a id="device-wire-formats"></a>

## Device ISP packet format

- RL78 chapters own the shared serial and CAN FD wire descriptions, which also apply to RH850 projects using the same wire contracts.
- Platform pins, Flash, IRQ, and RAM still follow the selected MCU configuration.


| Interface | Formats and examples | Contents | Platform projects/workflows |
| --- | --- | --- | --- |
| CAN | [CAN packets](reference.html#guide-reference-10) | control/raw image/response, ID, length, CRC, and sequence | [RH850 CAN](can-device.html) |
| CAN FD | [CAN FD packets](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) | BEGIN8/DATA64/COMMIT8, FD+BRS, padding, and ACK | [RH850 CAN FD](can-fd-device.html) |
| I2C | [I2C packets](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | 7-bit address, write/read transactions, framed control, and CRC32 | [RH850 I2C](i2c-device.html) |
| UART | [UART packets](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5) | framed header, command, sequence, payload, and CRC32 | [RH850 UART](uart-device.html) |
| Xmodem | [Xmodem packets](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | framed control, CRC128 block, ACK/NAK, and EOT | [RH850 Xmodem](xmodem-device.html) |

[Platform architecture and handoff differences](architecture.html) · [MCU/interface configuration](examples.html) · [Tool operation](../slide_simple_renesas_isp_tool/).

---

[Previous: Bootloader architecture](architecture.html) · [Guide home](index.html) · [Next: MCU examples and wiring index](examples.html)
