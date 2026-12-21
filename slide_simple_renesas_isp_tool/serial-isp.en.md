[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# Shared serial wiring and update flow

Shared wiring, compatibility requirements, workflows and diagnostics for I2C/UART/Xmodem.

<!-- TASK_BODY_BEGIN -->
<!-- UART_TOOL_GUIDE_BEGIN -->
| Reading task | Direct entry |
| --- | --- |
| Wiring, projects and installation outputs | [Read](serial-wiring.html) |
| Update the paired App | [Read](serial-app-update.html) |
| Standalone Transfer communication test | [Read](serial-transfer.html) |
| Log, RX/TX and diagnostic counters | [Read](serial-diagnostics.html) |
| G16 Reference read-only discovery | [Read](i2c-reference.html) |

<a id="uart-device-operation"></a>
<a id="serial-device-operation"></a>

## Shared serial-interface operation

- Wiring, updates, communication tests and diagnostics have separate task entries.
- Independent operation pages cover interface-specific settings.


<!-- SERIAL_PLATFORM_NAV_BEGIN -->
**Wiring quick reference:** [RL78](serial-wiring.html#serial-rl78-wiring) · [RH850](https://released.github.io/slide_boot_loader_for_RH850/examples.html#example-wiring) · [RA6](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) · [U5L](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring)

| Interface | Operation entry | Bootloader / MCU projects |
| --- | --- | --- |
| I2C | [I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/i2c-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/i2c-device.html) |
| UART | [UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/uart-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/uart-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/uart-device.html) |
| Xmodem | [Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/xmodem-device.html)／[RA6](https://released.github.io/slide_boot_loader_for_RA6/xmodem-device.html)／[U5L](https://released.github.io/slide_boot_loader_for_U5L/xmodem-device.html) |
<!-- SERIAL_PLATFORM_NAV_END -->

- The Tool opens only the bridge Host Link COM.
- Device data interface and UART0 diagnostic text are separate.
- For each MCU, project availability and board records follow the project guide and experiments chapter respectively.


### Select interface and Workflow

| Tool tab | Workflow | Device project | Purpose |
| --- | --- | --- | --- |
| UART / Xmodem | UART ISP | UART Boot／App | framed ISP update |
| UART / Xmodem | Custom Transfer | UART Transfer | PING, 96-byte ECHO and counters, without Flash erase / write |
| UART / Xmodem | XMODEM-CRC | Xmodem Boot／App | ISP control plus XMODEM-CRC128 data transfer |
| UART / Xmodem | Xmodem Transfer | Xmodem Transfer | Diagnostics above plus a 389-byte CRC32 sink, without Flash erase / write |
| I2C | I2C ISP | I2C Boot／App | STOP mailbox ISP update |
| I2C | Custom Transfer | I2C Slave Transfer | mailbox PING, ECHO and counters, without Flash erase / write |
| I2C | G16 Reference (read-only) | Corresponding reference sample | Read-only discovery<br>No erase / write / jump |

- Xmodem is under **UART / Xmodem → Workflow**, not another COM or separate tab.
- Each Device Boot supports only its own interface / protocol.
- UART0 diagnostic output is not a second update interface.
<!-- UART_TOOL_GUIDE_END -->

<!-- TASK_BODY_END -->

---

[Guide home](index.html)
