[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# Xmodem operation

XMODEM-CRC128 updates and no-Flash streaming tests.

<a id="xmodem-operation"></a>


1. Complete [RL78 data UART wiring](serial-isp.html#serial-wiring) or [RH850 Xmodem wiring](../slide_boot_loader_for_RH850/serial-device.html#rh850-uart-wiring), then [Open + Probe Host](operation.html#tool-operation). Xmodem uses the same **UART / Xmodem** tab, without another COM.
2. Set **Bridge port** and **Device baud**<br>For App updates, select **XMODEM-CRC** Workflow and paired Xmodem App BIN, then follow [Shared update flow](serial-isp.html#serial-app-update).
3. For standalone Xmodem Transfer, select **Xmodem Transfer → Discover Test Target → Transfer Test**. Tool runs PING / ECHO / counters and CRC128 streaming into a diagnostic RAM sink, without Flash erase / write.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 Xmodem](../slide_boot_loader_for_RL78/xmodem-device.html)／[RH850 Xmodem](../slide_boot_loader_for_RH850/xmodem-device.html) |
| CRC16, block, EOT and ACK | [Xmodem protocol format](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) |
| Completion, cancellation and unknown results | [Shared reports and result interpretation](status-and-reports.html) |

---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
