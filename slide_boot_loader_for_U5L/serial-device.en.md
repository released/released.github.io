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


<a id="guide-serial-device-1"></a>

<a id="u5l4-evm-wiring"></a>

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

## Data interfaces and Log

| Purpose | MCU signal | Physical pin／connector position／silkscreen |
| --- | --- | --- |
| UART／Xmodem TX | P00_2 / RLIN30 TX | 20 / J25 local 20 / 20 |
| UART／Xmodem RX | P00_3 / RLIN30 RX | 21 / J25 local 21 / 21 |
| I2C SDA | P00_11 / RIIC0 SDA | 26 / J25 local 26 / 26 |
| I2C SCL | P00_12 / RIIC0 SCL | 27 / J25 local 27 / 27 |
| CAN／CAN FD TX | P00_0 / CAN0 TX | 18 / J25 local 18 / 18 |
| CAN／CAN FD RX | P00_1 / CAN0 RX | 19 / J25 local 19 / 19 |
| Log TX | P00_5 / RLIN31 TX | 24 / J25 local 24 / 24 |
| Log RX | P00_4 / RLIN31 RX | 23 / J25 local 23 / 23 |
| LED10 | P18_0 | 143 / J28 local 11 / 143 |

- Connect UART／Xmodem TX to F24 UART1 RX and RX to F24 UART1 TX, with common ground. Onboard VCOM connects through J16 1–2／3–4 to RLIN31 for Log only.

- I2C uses external pull-up resistors at a voltage compatible with both I/O domains. Connect SDA／SCL to the selected F24 I2C port.

- CAN／CAN FD requires a target CAN transceiver before connection to F24 CANH／CANL. Fit termination at both bus ends and establish a common reference ground.

- J25／J26／J27／J28 silkscreen labels are MCU pin number identifiers<br>connector local position and silkscreen are distinct. LED10 requires J37 1–2.

<a id="guide-serial-device-2"></a>

## IDE and outputs

1. Import the selected project’s `e2studio` directory into e² studio and confirm the project name and MCU.

2. Select the project and run Build Project, confirm no errors in Problems, and inspect its Debug outputs.

3. The programmer uses the Boot ELF／SREC. ISP Tool uses the paired App `*_update.bin`<br>it must not load Boot or a whole-device programmer image.

4. Verify the selected project and full ELF path in Debug Configurations before installation. Terminate the debug session before standalone updates.

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
