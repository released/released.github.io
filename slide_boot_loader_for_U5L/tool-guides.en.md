<a id="article_top"></a>

# Tool operation and communication-test entries

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/tool-guides.html) · [RH850](../slide_boot_loader_for_RH850/tool-guides.html) · [RA6](../slide_boot_loader_for_RA6/tool-guides.html) · [U5L](../slide_boot_loader_for_U5L/tool-guides.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

- [CAN](../slide_simple_renesas_isp_tool/can-update.html)
- [CAN FD](../slide_simple_renesas_isp_tool/can-fd.html)
- [I2C](../slide_simple_renesas_isp_tool/i2c.html)
- [UART](../slide_simple_renesas_isp_tool/uart.html)
- [Xmodem](../slide_simple_renesas_isp_tool/xmodem.html)

Load an App BIN for the same interface, compare offline CRC32／Metadata with the discovered device contract, then update. Complete Enter Boot first if App is already running.

Completion requires confirmation of App and the installed image. Preserve the report and device state for an unconfirmed outcome; erase, write and END are not resent automatically.

---

[U5L Bootloader](index.html)
