[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# MCU device project entry points

Topic links for Boot / App, Metadata, IRQ and porting.

## Device firmware and project documentation

**MCU family entries:** [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/) · [RA6](../slide_boot_loader_for_RA6/) · [U5L](../slide_boot_loader_for_U5L/)

| Reading task | RL78 | RH850 | RA6 | U5L |
| --- | --- | --- | --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](../slide_boot_loader_for_RL78/architecture.html) | [Boot/App lifecycle](../slide_boot_loader_for_RH850/architecture.html) | [Boot/App lifecycle](../slide_boot_loader_for_RA6/architecture.html) | [Boot/App lifecycle](../slide_boot_loader_for_U5L/architecture.html) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot) | [ENTER, reply completion and reset](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) | [ENTER, reply completion and reset](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot) | [ENTER, reply completion and reset](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](../slide_boot_loader_for_RL78/app-development.html) | [Image and interrupt configuration](../slide_boot_loader_for_RH850/app-development.html) | [Image and interrupt configuration](../slide_boot_loader_for_RA6/app-development.html) | [Image and interrupt configuration](../slide_boot_loader_for_U5L/app-development.html) |
| ISP packet formats by interface | [Communication layers and packet formats](../slide_boot_loader_for_RL78/protocols.html) | [Communication layers and packet formats](../slide_boot_loader_for_RH850/protocols.html) | [Communication layers and packet formats](../slide_boot_loader_for_RA6/protocols.html) | [Communication layers and packet formats](../slide_boot_loader_for_U5L/protocols.html) |
| Project integration and Flash porting | [Porting starting point](../slide_boot_loader_for_RL78/porting.html#porting-start) | [Porting starting point](../slide_boot_loader_for_RH850/porting.html#porting-start) | [Porting starting point](../slide_boot_loader_for_RA6/porting.html#porting-start) | [Porting starting point](../slide_boot_loader_for_U5L/porting.html#porting-start) |
| MCU, interface and role examples | [Project and example index](../slide_boot_loader_for_RL78/examples.html#device-upgrade-paths) | [Project and example index](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths) | [Project and example index](../slide_boot_loader_for_RA6/examples.html#device-upgrade-paths) | [Project and example index](../slide_boot_loader_for_U5L/examples.html#device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](../slide_boot_loader_for_RL78/examples.html#example-wiring) | [Data, Log and board settings](../slide_boot_loader_for_RH850/examples.html#example-wiring) | [Data, Log and board settings](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) | [Data, Log and board settings](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](../slide_boot_loader_for_RL78/experiments.html#experiment-scope) | [Experiments by interface](../slide_boot_loader_for_RH850/experiments.html#experiment-scope) | [Experiments by interface](../slide_boot_loader_for_RA6/experiments.html#experiment-scope) | [Experiments by interface](../slide_boot_loader_for_U5L/experiments.html#experiment-scope) |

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
