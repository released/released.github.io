<a id="article_top"></a>

# Flash、Metadata 與 U5V1 參考

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/reference.html) · [RH850](../slide_boot_loader_for_RH850/reference.html) · [RA6](../slide_boot_loader_for_RA6/reference.html) · [U5L](../slide_boot_loader_for_U5L/reference.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Metadata／IRQ](app-development.html#app-settings)
- [RFD28F](flash-library-u5l4.html#flash-only-u5l4)
- [UART／I2C／XMODEM](serial-protocol.html#guide-serial-device-5)

硬體依據為 R-Car U5L User’s Manual Rev.1.10、Flash User’s Manual Rev.1.00、RS-CANFD IP Manual Rev.1.20、RIIC IP Manual Rev.1.10，以及對應板卡手冊。適用範圍以精確料號、封裝與板版次為準。

RS-CANFD0 與 CANXL 是不同控制器。本範例只使用 RS-CANFD0 的 CAN0，接收使用 FIFO0 與 IRQ46，傳送使用 TX buffer0。

---

[U5L Bootloader](index.html)
