<a id="article_top"></a>

# CAN FD Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-can-fd"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](serial-device.html#u5l4-evm-wiring) · [Measurements and reports](experiments.html#u5l4-can-fd-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `28,568` bytes<br>Address span: `28,568` / `32,768` bytes<br>Contiguous tail: `4,200` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

The RX FIFO interrupt only moves bounded frame data; the foreground executes the protocol and Flash operations. CAN FD retains FDF／BRS／DLC checks, with FF in unused bytes of the final 64-byte block.

[Shared packet definitions](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool operation](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](app-development.html#app-enter-boot)

[Integration](project-integration.html#porting-profile-u5l4-can-fd) · [App → Boot](app-development.html#enter-profile-u5l4-can-fd)

---

[U5L Bootloader](index.html)
