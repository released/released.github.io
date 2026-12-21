<a id="article_top"></a>

# I2C Bootloader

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-i2c"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RIIC0` — `100kHz / 7-bit 0x20`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](serial-device.html#u5l4-evm-wiring) · [Measurements and reports](experiments.html#u5l4-i2c-update-measurements)

## Project entries

| Item | Value |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `22,904` bytes<br>Address span: `22,904` / `32,768` bytes<br>Contiguous tail: `9,864` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

STOP delimits requests, and the mailbox retains each reply until read completely. NACK, STOP, prefetch and incomplete replies determine whether a pending reset may execute.

[Shared packet definitions](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](app-development.html#app-enter-boot)

[Integration](project-integration.html#porting-profile-u5l4-i2c) · [App → Boot](app-development.html#enter-profile-u5l4-i2c)

---

[U5L Bootloader](index.html)
