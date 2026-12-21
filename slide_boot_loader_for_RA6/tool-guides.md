[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Tool 操作與通訊驗證入口

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/tool-guides.html) · [RH850](../slide_boot_loader_for_RH850/tool-guides.html) · [RA6](../slide_boot_loader_for_RA6/tool-guides.html) · [U5L](../slide_boot_loader_for_U5L/tool-guides.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Tool 操作的固定位置](#tool-links)

<a id="tool-links"></a>

## Tool 操作的固定位置

Tool 操作由 [Simple Renesas ISP Tool 指南](../slide_simple_renesas_isp_tool/)維護。RA6M3 使用支援 A3V1 的 Tool，PC ↔ MCU Host Bridge 仍使用 Host Link v2。

| 操作目的 | 直接入口 |
| --- | --- |
| 連線、Host probe 與更新順序 | [共用操作](../slide_simple_renesas_isp_tool/operation.html) |
| I2C ISP／Custom Transfer | [I2C 操作](../slide_simple_renesas_isp_tool/i2c.html) |
| UART ISP／Custom Transfer | [UART 操作](../slide_simple_renesas_isp_tool/uart.html) |
| XMODEM-CRC／Xmodem Transfer | [Xmodem 操作](../slide_simple_renesas_isp_tool/xmodem.html) |
| 完成、取消、未知結果與報告 | [結果判讀](../slide_simple_renesas_isp_tool/status-and-reports.html) |
| EVM 接線 | [EK-RA6M3 接點](serial-device.html#ra6m3-evm-wiring) |

已安裝 App 時，使用一次 ENTER 並確認 live Boot。END CRC 成功、APP_READY 與全部 256 installed metadata bytes 相符後才代表 App 已確認。未知結果先保留報告，再以唯讀資訊核對。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
