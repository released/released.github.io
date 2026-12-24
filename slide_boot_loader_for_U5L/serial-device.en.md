[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html)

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


[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_U5L/ide-settings.html)

<a id="guide-serial-device-1"></a>

<a id="u5l4-evm-wiring"></a>

<a id="資料介面與-log"></a>

## EVM and active peripherals

| Item | Setting |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| Target MCU | **R7F711002AEBFP**，QFP176 |
| e² studio Alpha11 Device | **R7F711002EBFP** |
| Main crystal | **Install a 20 MHz crystal at J33**<br>This is not a jumper position |
| PC connection | **J15 USB-C**, onboard J-Link debug and RLIN31 VCOM |

First check [EVB power, jumper and debugging](evb-setup.html), then the selected interface's wiring.

| Interface | Wiring lookup |
| --- | --- |
| CAN | [Data wiring, Log and physical pin](can-device.html#u5l4-can-wiring) |
| CAN FD | [Data wiring, Log and physical pin](can-fd-device.html#u5l4-can-fd-wiring) |
| I2C | [Data wiring, Log and physical pin](i2c-device.html#u5l4-i2c-wiring) |
| UART | [Data wiring, Log and physical pin](uart-device.html#u5l4-uart-wiring) |
| Xmodem | [Data wiring, Log and physical pin](xmodem-device.html#u5l4-xmodem-wiring) |

<a id="guide-serial-device-2"></a>

<a id="ide-與產物"></a>

## Use in e² studio

1. Open e² studio U5L Alpha11 and select an Eclipse workspace separate from the project folder.

2. Select File → Import → General → Existing Projects into Workspace, then the selected project's `e2studio` directory.

3. Clear Copy projects into workspace and retain the project root and relative paths.

4. Select the target project, use Debug/GNU Arm Embedded 13.2.1, then run Build Project.

5. In Debug Configurations, check the project name and complete ELF path<br>Select J-Link ARM/R7F711002EBFP under Debugger.

6. Use the Boot ELF/SREC for the first download. ISP Tool uses the paired App `*_update.bin`.

7. Before a standalone ISP update, Terminate the debug session and check J11/J12 for the selected reset path.

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
