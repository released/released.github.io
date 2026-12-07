[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# I2C operation

I2C port, 7-bit address, clock, App updates and Custom Transfer.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)

**Integrate an application:** [RL78](../slide_boot_loader_for_RL78/porting.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/porting.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RL78/F13](../slide_boot_loader_for_RL78/porting.html#boot-partition-f13) · [RL78/F24](../slide_boot_loader_for_RL78/porting.html#boot-partition-f24) · [RL78/G16](../slide_boot_loader_for_RL78/porting.html#boot-partition-g16) · [RL78/G22](../slide_boot_loader_for_RL78/porting.html#boot-partition-g22) · [RH850/F1KM-S1](../slide_boot_loader_for_RH850/porting.html#boot-partition-resize) · [RA6M3](../slide_boot_loader_for_RA6/porting.html#boot-partition-resize)

**Custom protocol: Flash/IDE only：** [RL78/F13](../slide_boot_loader_for_RL78/porting.html#flash-only-f13) · [RL78/F24](../slide_boot_loader_for_RL78/porting.html#flash-only-f24) · [RL78/G16](../slide_boot_loader_for_RL78/porting.html#flash-only-g16) · [RL78/G22](../slide_boot_loader_for_RL78/porting.html#flash-only-g22) · [RH850/F1KM-S1](../slide_boot_loader_for_RH850/porting.html#flash-only-rh850) · [RA6M3](../slide_boot_loader_for_RA6/porting.html#flash-only-ra6m3)

**Find by symptom:** [Connection/transaction errors](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Unconfirmed Enter Boot](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [Warning after update](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<a id="i2c-operation"></a>


1. Follow the MCU/EVM wiring entries below for SCL/SDA, common ground and compatible pull-ups, then complete [Open + Probe Host](operation.html#tool-operation).
2. Select the **I2C** tab, connected **Bridge port**, **I2C speed** and unshifted **Slave (7-bit)** address<br>Values must match installed Boot / App and BIN. Example defaults are 100 kHz / `0x20`, rather than fixed limits.
3. For App updates, select **I2C ISP** and follow the [Shared update flow](serial-isp.html#serial-app-update)<br>For standalone Transfer, select **Custom Transfer → Discover Test Target → Transfer Test**, without loading BIN or erasing / writing Flash.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 I2C](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850 I2C](../slide_boot_loader_for_RH850/i2c-device.html)／[RA6 I2C](../slide_boot_loader_for_RA6/i2c-device.html) |
| MCU/EVM data and independent Log wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) |
| How App returns to Boot and retained programs | [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)／[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)／[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot) |
| Step-by-step App integration | [RL78](../slide_boot_loader_for_RL78/porting.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/porting.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/porting.html#project-integration-walkthrough) |
| Address / rate and image requirements | [Communication settings and update requirements](serial-isp.html#serial-update-requirements) |
| NACK, timeout or unconfirmed App | [Errors and unknown results](status-and-reports.html#tool-error-guidance) |

- G16 Reference is a separate read-only workflow without ISP erase / write / jump.
- See [Reference discovery](serial-isp.html#4-i2c-master).


---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
