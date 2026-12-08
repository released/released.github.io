[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Shared serial wiring and update flow](serial-isp.html)

<a id="article_top"></a>

# G16 I2C Reference read-only discovery

Read reference sample information and check the read-only operation scope.

<!-- TASK_BODY_BEGIN -->
<a id="4-i2c-master"></a>

## I2C: G16 Reference discovery

G16 Reference workflow reads reference-device information at the specified port / address.
See [serial device operation](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html) for UART/Xmodem/I2C App updates and Custom Transfer.

1. Probe Host → I2C Master → IICA0／100kHz。
2. Slave uses 7-bit address `0x09`.
3. `Probe G16 Reference` reads inquiry / signature / area.
4. Probe again after changing Port, rate or address.

Discovery replies check connectivity and reference information.
- This mode provides discovery and BIN CRC16 checks
- Start Firmware Update shows BLOCKED.

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-isp.html) · [Guide home](index.html)
