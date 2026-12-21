<a id="article_top"></a>

# Tool 操作與通訊驗證入口

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/tool-guides.html) · [RH850](../slide_boot_loader_for_RH850/tool-guides.html) · [RA6](../slide_boot_loader_for_RA6/tool-guides.html) · [U5L](../slide_boot_loader_for_U5L/tool-guides.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

- [CAN](../slide_simple_renesas_isp_tool/can-update.html)
- [CAN FD](../slide_simple_renesas_isp_tool/can-fd.html)
- [I2C](../slide_simple_renesas_isp_tool/i2c.html)
- [UART](../slide_simple_renesas_isp_tool/uart.html)
- [Xmodem](../slide_simple_renesas_isp_tool/xmodem.html)

載入同介面的 App BIN，核對離線 CRC32／Metadata 與探索到的裝置契約，再執行更新。App 已執行時先完成 Enter Boot。

完成須確認 App 與已安裝映像。未確認結果保留報告及裝置現況，不自動重送抹除、寫入或 END。

---

[U5L Bootloader](index.html)
