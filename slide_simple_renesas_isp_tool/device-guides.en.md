[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# MCU device project entry points

Topic links for Boot / App, Metadata, IRQ and porting.

## Device firmware and project documentation

| Topic | RL78 | RH850 |
| --- | --- | --- |
| CAN / CAN FD projects and wiring | [Project configuration](../slide_boot_loader_for_RL78/can-device.html) | [EVM and CAN port](../slide_boot_loader_for_RH850/can-device.html) |
| Edit Metadata, add IRQ and build App | [App development](../slide_boot_loader_for_RL78/app-development.html) | [App development](../slide_boot_loader_for_RH850/app-development.html) |
| Flash and platform porting | [Porting configuration](../slide_boot_loader_for_RL78/porting.html) | [Porting configuration](../slide_boot_loader_for_RH850/porting.html) |
| UART / I2C / Xmodem flow and format | [Serial guide](../slide_boot_loader_for_RL78/serial-device.html) | [Serial guide](../slide_boot_loader_for_RH850/serial-device.html) |
| App BIN update duration | [F13 / F24 timing table](../slide_boot_loader_for_RL78/app-development.html#device-update-timing) | [RH850 CAN FD timing table](../slide_boot_loader_for_RH850/app-development.html#rh850-update-timing) |

- The links below preserve topic bookmarks.
- Full explanations are maintained in the corresponding platform chapters.



<a id="f13-boot-flow"></a>

<!-- F13_BOOT_DECISION_BEGIN -->
<a id="f13-boot-decision"></a>

## F13 (MCU CAN device): Boot startup and update states

[F13 (MCU CAN device): Boot startup and update states](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f13-boot-decision)
<!-- F13_BOOT_DECISION_END -->

<!-- F24_DEVICE_BEGIN -->
<a id="f24-can-device"></a>

## F24 (MCU CAN device): project configuration

[F24 (MCU CAN device): project configuration](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f24-can-device)
<!-- F24_DEVICE_END -->

<!-- DEVICE_WORKSHOP_BEGIN -->
<a id="device-metadata-vector-workshop"></a>

## Device App: Metadata and IRQ settings

[Device App: Metadata and IRQ settings](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-metadata-vector-workshop)
<!-- DEVICE_WORKSHOP_END -->

<!-- FD_DEVICE_BEGIN -->
<a id="can-fd-device-engineering"></a>

## MCU CAN FD device project settings

[MCU CAN FD device project configuration](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-device-engineering)
<!-- FD_DEVICE_END -->

<!-- SERIAL_DEVICE_GUIDE_BEGIN -->
<a id="serial-device-engineering"></a>

## Shared serial ISP engineering and protocol contracts

[Shared serial ISP project and protocol contracts](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#serial-device-engineering)
<!-- SERIAL_DEVICE_GUIDE_END -->

---

[Previous: MCU host firmware and self-update](host-firmware.html) · [Guide home](index.html)
