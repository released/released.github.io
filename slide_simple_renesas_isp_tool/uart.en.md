[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# UART operation

Device baud, UART ISP updates and Custom Transfer.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**When App is running:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)?[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)?[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)?[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RL78/F13](../slide_boot_loader_for_RL78/flash-library-f13.html#flash-only-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-library-f24.html#flash-only-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-library-g16.html#flash-only-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-library-g22.html#flash-only-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-library-rh850.html#flash-only-rh850)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-library-ra6m3.html#flash-only-ra6m3)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<a id="uart-operation"></a>


1. Follow the MCU/EVM wiring entries below, cross data TX/RX and connect the independent diagnostic Log to a separate terminal, then complete [Open + Probe Host](operation.html#tool-operation).
2. Select **UART / Xmodem** tab, connected **Bridge port**, **Device baud** and **UART ISP** Workflow. Set Host Baud and Device baud separately<br>Device uses 8-N-1; the example default is 115200.
3. Follow [Shared update flow](serial-app-update.html#serial-app-update) for paired App BIN<br>For standalone UART Transfer, select **Custom Transfer → Discover Test Target → Transfer Test**, without Flash erase / write.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 UART](../slide_boot_loader_for_RL78/uart-device.html)／[RH850 UART](../slide_boot_loader_for_RH850/uart-device.html)／[RA6 UART](../slide_boot_loader_for_RA6/uart-device.html)／[U5L UART](../slide_boot_loader_for_U5L/uart-device.html) |
| MCU/EVM data and independent Log wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring)／[U5L](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| How App returns to Boot and retained programs | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)／[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| Step-by-step App integration | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| Available baud and image requirements | [Communication settings and update requirements](serial-app-update.html#serial-update-requirements) |
| Independent Log, RX / TX diagnostics and z/Z | [Device serial diagnostics](serial-diagnostics.html#serial-device-diagnostics) |

---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
