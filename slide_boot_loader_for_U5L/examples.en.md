<a id="article_top"></a>

# MCU examples and wiring index

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/examples.html) · [RH850](../slide_boot_loader_for_RH850/examples.html) · [RA6](../slide_boot_loader_for_RA6/examples.html) · [U5L](../slide_boot_loader_for_U5L/examples.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="device-upgrade-paths"></a>

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

| Interface | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| CAN | [Boot](can-device.html) | [App](can-device.html) | Unavailable |
| CAN-FD | [Boot](can-fd-device.html) | [App](can-fd-device.html) | Unavailable |
| I2C | [Boot](i2c-device.html) | [App](i2c-device.html) | Unavailable |
| UART | [Boot](uart-device.html) | [App](uart-device.html) | Unavailable |
| XMODEM | [Boot](xmodem-device.html) | [App](xmodem-device.html) | Unavailable |

Interface pages and the wiring page own project names, data pin mappings and Log mappings. These examples do not yet have public repository entries.

---

[U5L Bootloader](index.html)
