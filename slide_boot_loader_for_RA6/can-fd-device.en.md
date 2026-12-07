[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# CAN FD scope and shared protocol

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

**Integrate an application:** [Step-by-step integration from project selection to first update](porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RA6M3](porting.html#boot-partition-resize)

**Custom protocol: Flash/IDE only：** [RA6M3](porting.html#flash-only-ra6m3)

**Find by symptom:** [Connection/transaction errors](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Unconfirmed Enter Boot](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [Warning after update](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-fd-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [RA6M3 example scope](#interface-scope)

<a id="interface-scope"></a>

## RA6M3 example scope

This RA6M3 project set provides I2C, UART and Xmodem Transfer/Boot/App, without a CAN FD example. This describes project scope rather than the hardware capabilities of other RA MCUs or EVMs.

- [Shared CAN FD engineering and format](../slide_boot_loader_for_RL78/can-fd-device.html).
- [RH850 CAN FD comparison](../slide_boot_loader_for_RH850/can-fd-device.html).
- [RA6M3 project index](examples.html).

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
