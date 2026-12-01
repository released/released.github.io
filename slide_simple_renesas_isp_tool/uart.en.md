[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# UART operation

Device baud, UART ISP updates and Custom Transfer.

<a id="uart-operation"></a>


1. Cross data TX / RX according to [RL78 wiring](serial-isp.html#serial-wiring) or [RH850 UART wiring](../slide_boot_loader_for_RH850/serial-device.html#rh850-uart-wiring), connect diagnostic UART0 separately to terminal, then complete [Open + Probe Host](operation.html#tool-operation).
2. Select **UART / Xmodem** tab, connected **Bridge port**, **Device baud** and **UART ISP** Workflow. Set Host Baud and Device baud separately<br>Device uses 8-N-1; the example default is 115200.
3. Follow [Shared update flow](serial-isp.html#serial-app-update) for paired App BIN<br>For standalone UART Transfer, select **Custom Transfer → Discover Test Target → Transfer Test**, without Flash erase / write.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 UART](../slide_boot_loader_for_RL78/uart-device.html)／[RH850 UART](../slide_boot_loader_for_RH850/uart-device.html) |
| Available baud and image requirements | [Communication settings and update requirements](serial-isp.html#serial-update-requirements) |
| Independent Log, RX / TX diagnostics and z/Z | [Device serial diagnostics](serial-isp.html#serial-device-diagnostics) |

---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
