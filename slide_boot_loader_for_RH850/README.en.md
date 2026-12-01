<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->
[繁體中文](README.md) | [English](README.en.md)
<!-- GUIDE_LANGUAGE_LINKS_END -->

# RH850 Bootloader implementation guide

[Web guide](https://released.github.io/slide_boot_loader_for_RH850/)

- Choose a topic by interface.
- Each interface has its own link.
- The interface page's index leads directly to MCU configuration and board records.


| Interface | Direct entry |
| --- | --- |
| CAN | [CAN Bootloader and engineering](can-device.html) |
| CAN FD | [CAN FD Bootloader and engineering](can-fd-device.html) |
| I2C | [I2C Bootloader and protocol format](i2c-device.html) |
| UART | [UART Bootloader and protocol format](uart-device.html) |
| Xmodem | [Xmodem Bootloader and protocol format](xmodem-device.html) |

## Browse by reading goal

- [Architecture, flowcharts, and Boot/App handoff](architecture.html)
- [App Metadata and IRQ settings](app-development.html)
- [Boot/App porting and Flash](porting.html)
- [Per-byte Metadata and packet reference](reference.html)
- [Experiment conditions, durations, and reports](experiments.html)
- [ISP Tool operation](../slide_simple_renesas_isp_tool/)

## Content sources and maintenance

The [Tool project](https://github.com/released/simple_renesas_isp_tool/tree/main/docs) owns originals and synchronization entries. Each complete topic has one owner; other pages link to it. `guide-map.json`/`guide-routes.js` redirect old chapter URLs to their corresponding content.

The three guides share `assets/app.js`/`assets/style.css` at the website root. The Tool's `scripts/web_guide_layout.json` owns chapter layout; `sync_rh850_device.ps1` and existing topic synchronization entries update content. `-CheckOnly` checks source consistency. Publication checks do not automatically generate content.

- [Public documentation writing guidelines](PUBLIC_CONTENT_GUIDELINES_zh-TW.md).
- Assess project availability, supported interfaces, and board-validation coverage separately.
- Local documentation checks do not establish hardware validation.
