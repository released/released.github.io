<a id="article_top"></a>

# Xmodem Bootloader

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-xmodem"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / XMODEM-CRC128`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](serial-device.html#u5l4-evm-wiring) · [Measurements and reports](experiments.html#u5l4-xmodem-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `22,416` bytes<br>Address span: `22,416` / `32,768` bytes<br>Contiguous tail: `10,352` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app` |

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

Control packets still use framed ISP; only the data stream uses XMODEM-CRC128. Duplicate block frames do not write again, and an unconfirmed EOT is not resent automatically.

[Shared packet definitions](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/xmodem.html) · [App → Boot](app-development.html#app-enter-boot)

[Integration](project-integration.html#porting-profile-u5l4-xmodem) · [App → Boot](app-development.html#enter-profile-u5l4-xmodem)

---

[U5L Bootloader](index.html)
