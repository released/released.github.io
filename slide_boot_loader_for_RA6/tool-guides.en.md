[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Tool operation and communication-test entries

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/tool-guides.html) · [RH850](../slide_boot_loader_for_RH850/tool-guides.html) · [RA6](../slide_boot_loader_for_RA6/tool-guides.html) · [U5L](../slide_boot_loader_for_U5L/tool-guides.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Canonical Tool operation](#tool-links)

<a id="tool-links"></a>

## Canonical Tool operation

The [Simple Renesas ISP Tool guide](../slide_simple_renesas_isp_tool/) owns Tool operation. RA6M3 uses Tool support for A3V1 images. PC to MCU Host Bridge still uses Host Link v2.

| Operation goal | Direct entry |
| --- | --- |
| Connect, probe Host and update | [Shared operation](../slide_simple_renesas_isp_tool/operation.html) |
| I2C ISP／Custom Transfer | [I2C operation](../slide_simple_renesas_isp_tool/i2c.html) |
| UART ISP／Custom Transfer | [UART operation](../slide_simple_renesas_isp_tool/uart.html) |
| XMODEM-CRC／Xmodem Transfer | [Xmodem operation](../slide_simple_renesas_isp_tool/xmodem.html) |
| Completion, cancellation, unknown result and reports | [Result interpretation](../slide_simple_renesas_isp_tool/status-and-reports.html) |
| EVM wiring | [EK-RA6M3 connectors](serial-device.html#ra6m3-evm-wiring) |

For an installed App, send ENTER once and confirm live Boot. App confirmation requires successful END CRC, APP_READY and all 256 matching installed metadata bytes. Preserve reports for an unknown result, then reconcile through read-only information.

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
