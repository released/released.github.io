<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->
[繁體中文](README.md) | [English](README.en.md)
<!-- GUIDE_LANGUAGE_LINKS_END -->

# Simple Renesas ISP Tool and MCU bridge operations

[Web guide](https://released.github.io/slide_simple_renesas_isp_tool/)

- Choose a topic by interface.
- Each interface has its own link.
- Tool operations and MCU project information are maintained separately.


| Interface | Direct entry |
| --- | --- |
| CAN | [CAN operation](can-update.html) |
| CAN FD | [CAN FD operation](can-fd.html) |
| I2C | [I2C operation](i2c.html) |
| UART | [UART operation](uart.html) |
| Xmodem | [Xmodem operation](xmodem.html) |

## Browse by reading goal

- [Downloads and firmware outputs](downloads.html)
- [Connect and identify Host](operation.html)
- [Shared serial wiring and update flow](serial-isp.html)
- [Completion, cancellation, errors and reports](status-and-reports.html)
- [RL78 projects and experiments](../slide_boot_loader_for_RL78/)
- [RH850 projects and experiments](../slide_boot_loader_for_RH850/)

## Content sources and maintenance

The [Tool project](https://github.com/released/simple_renesas_isp_tool/tree/main/docs) owns originals and synchronization entries. Each complete topic has one owner; other pages link to it. `guide-map.json`/`guide-routes.js` redirect old chapter URLs to their corresponding content.

The three guides share `assets/app.js`/`assets/style.css` at the website root. The Tool's `scripts/web_guide_layout.json` owns chapter layout; `sync_rh850_device.ps1` and existing topic synchronization entries update content. `-CheckOnly` checks source consistency. Publication checks do not automatically generate content.

- [Public documentation writing guidelines](PUBLIC_CONTENT_GUIDELINES_zh-TW.md).
- Assess project availability, supported interfaces, and board-validation coverage separately.
- Local documentation checks do not establish hardware validation.
