[Knowledge base](https://released.github.io/) · [RA6 Bootloader](index.html)

<a id="article_top"></a>

# Serial projects, EVM and wiring

Serial projects, EVM and wiring

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html) · [U5L](../slide_boot_loader_for_U5L/serial-device.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
**Packet reference:** [Frame, commands, INFO and Status](serial-protocol.html#guide-serial-device-5)
<!-- TASK_AID_END -->


[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [EK-RA6M3 wiring](#ra6m3-evm-wiring)
- [J-Link, J15 and J16](#ra6m3-debug-boot)
- [Configuration and sources](#guide-serial-device-1)
- [e² studio build and outputs](#guide-serial-device-2)

<a id="ra6m3-evm-wiring"></a>

## EK-RA6M3 wiring quick reference

- EVM: **EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**. Data connects to the MCU Host Bridge
- SCI7 Log uses a separate USB-UART.

| Purpose | MCU signal | EVM connector |
| --- | --- | --- |
| UART／Xmodem TX | SCI8／P105 | PMOD2 J25-2 |
| UART／Xmodem RX | SCI8／P104 | PMOD2 J25-3 |
| I2C SCL | IIC2／P512 | J24-10 |
| I2C SDA | IIC2／P511 | J24-9 |
| Log TX | SCI7／P613 | J23-2 |
| Log RX | SCI7／P614 | J23-1 |
| Common ground | GND | For example J25-5 / J25-11 |
| LED1 | P403，active-high | Blue LED, E27 connected |

- Cross UART TX to peer RX, and RX to peer TX.
- Use compatible 3.3 V I/O signals and a common ground.
- R11/R41 provide 1.5 kΩ I2C pull-ups to 3.3 V. Account for pull-ups on other modules.
- Avoid competing outputs on shared PMOD, mikroBUS and shield signals.
- Device UART0 Log in the Tool guide maps to SCI7 here. SCI8 is not a Bridge port number.

Source: [EK-RA6M3 v1 manual](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual), connector tables and schematics.

<a id="ra6m3-debug-boot"></a>

## J-Link, J15, and J16

- J10 DEBUG USB provides the onboard SEGGER J-Link. Select SWD for download/debug.
- Use J8 pins 1–2, J9 open, and all four J29 pairs fitted.
- Keep J16 open for user Flash and this Boot/App pair.
- Closing J16 and resetting selects the MCU ROM SCI/USB loader.
- Reserve P201/MD as the hardware boot-mode strap, without a GPIO output assignment.
- J15 defaults to pins 1–2 and selects the USB FS power path.
- SCI7 Log is routed from J23 separately from J-Link debug USB.

<a id="guide-serial-device-1"></a>

## Configuration and data sources

| Editable input | Purpose |
| --- | --- |
| `configuration.xml` | FSP Stack／Pins／Clock |
| `src/isp_project_config.h` | bus rate、I2C address、Log enable |
| `src/app_image_config.h` | App version、build、version policy |
| `src/custom_func.c/.h` | hardware_init／loop、timer flags、LED／Log |
| `src/hal/` | ISP、bus、image、Flash adapters |

- Defaults: 24-MHz crystal, 240-MHz PLL, CPU/PCLKA/PCLKD at 120 MHz, PCLKB/FCLK at 60 MHz. GPT0 counts every 1 ms and raises flags
- foreground services LED/Log.

<a id="guide-serial-device-2"></a>

## e² studio build and outputs

1. Import the selected project with Existing Projects into Workspace.
2. Select R7FA6M3AH3CFC, FSP 6.7.0 and LLVM22.1.0.
3. Inspect Stacks, Pins and Clocks in `configuration.xml`.
4. Run Generate Project Content after editing FSP configuration.
5. Use Project → Build Project.

- `Debug/*.elf`: J-Link download/debug.
- `Debug/*.hex`: programmer image for the selected role.
- App `Debug/*_update.bin`: ISP update image.
- App `test_bins/auto/`: code-preserving 64/128/256/512/1024/1952-KiB test images.
- Normal builds validate existing FSP output without resetting editable settings.

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
