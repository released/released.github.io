[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Tool operation and transfer-test entries

- [Canonical Tool operation](#tool-links)

<a id="tool-links"></a>

## Canonical Tool operation

The [Simple Renesas ISP Tool guide](../slide_simple_renesas_isp_tool/) owns Tool operation. RA6M3 requires A3V1 image support; PC to MCU Host Bridge retains Host Link v2.

| Task | Direct entry |
| --- | --- |
| Connect, probe Host and update | [Shared operation](../slide_simple_renesas_isp_tool/operation.html?lang=en) |
| I2C ISP / Custom Transfer | [I2C operation](../slide_simple_renesas_isp_tool/i2c.html?lang=en) |
| UART ISP / Custom Transfer | [UART operation](../slide_simple_renesas_isp_tool/uart.html?lang=en) |
| XMODEM-CRC / Xmodem Transfer | [Xmodem operation](../slide_simple_renesas_isp_tool/xmodem.html?lang=en) |
| Completion, cancellation, unknown result and reports | [Result interpretation](../slide_simple_renesas_isp_tool/status-and-reports.html?lang=en) |
| EVM wiring | [EK-RA6M3 connectors](serial-device.html?lang=en#ra6m3-evm-wiring) |

For an installed App, send ENTER once and confirm live Boot. App confirmation requires successful END CRC, APP_READY and all 256 matching installed metadata bytes. Preserve reports for an unknown result, then reconcile through read-only information.

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
