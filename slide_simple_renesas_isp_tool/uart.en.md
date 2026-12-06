[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# UART operation

Device baud, UART ISP updates and Custom Transfer.

<a id="uart-operation"></a>


1. Follow the MCU/EVM wiring entries below, cross data TX/RX and connect the independent diagnostic Log to a separate terminal, then complete [Open + Probe Host](operation.html#tool-operation).
2. Select **UART / Xmodem** tab, connected **Bridge port**, **Device baud** and **UART ISP** Workflow. Set Host Baud and Device baud separately<br>Device uses 8-N-1; the example default is 115200.
3. Follow [Shared update flow](serial-isp.html#serial-app-update) for paired App BIN<br>For standalone UART Transfer, select **Custom Transfer → Discover Test Target → Transfer Test**, without Flash erase / write.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 UART](../slide_boot_loader_for_RL78/uart-device.html)／[RH850 UART](../slide_boot_loader_for_RH850/uart-device.html)／[RA6 UART](../slide_boot_loader_for_RA6/uart-device.html) |
| MCU/EVM data and independent Log wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) |
| Available baud and image requirements | [Communication settings and update requirements](serial-isp.html#serial-update-requirements) |
| Independent Log, RX / TX diagnostics and z/Z | [Device serial diagnostics](serial-isp.html#serial-device-diagnostics) |

---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
