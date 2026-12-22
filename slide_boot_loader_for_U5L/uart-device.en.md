<a id="article_top"></a>

# UART Bootloader

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/uart-device.html) · [RH850](../slide_boot_loader_for_RH850/uart-device.html) · [RA6](../slide_boot_loader_for_RA6/uart-device.html) · [U5L](../slide_boot_loader_for_U5L/uart-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-uart"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RLIN30` — `115200 / 8-N-1`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](#u5l4-uart-wiring) · [Measurements and reports](experiments.html#u5l4-uart-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `21,744` bytes<br>Address span: `21,744` / `32,768` bytes<br>Contiguous tail: `11,024` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="u5l4-uart-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](evb-setup.html#u5l4-power-jumpers) · [Debug and standalone operation](evb-setup.html#u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| Device TX | `P00_2 / RLIN30 TX` | `20` | J25/20 (silkscreen 20) |
| Device RX | `P00_3 / RLIN30 RX` | `21` | J25/21 (silkscreen 21) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


| F24 Bridge | U5L Device | Direction |
| --- | --- | --- |
| UART1 TX `P74` | RLIN30 RX `P00_3`, J25/21 (silkscreen 21) | Bridge → Device |
| UART1 RX `P75` | RLIN30 TX `P00_2`, J25/20 (silkscreen 20) | Device → Bridge |
| GND | J17, black GND jack | Common ground |

- The RLIN30 data interface uses 115200, 8N1, with no flow control<br>Cross-connect TX/RX.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

The data UART is separate from text Log. A serial reply transmission failure preserves the original error and prevents the pending reset.

[Shared packet definitions](../slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5)

[Tool operation](../slide_simple_renesas_isp_tool/uart.html) · [App → Boot](app-development.html#app-enter-boot)

[Step-by-step integration](project-integration.html#porting-profile-u5l4-uart) · [App → Boot](app-development.html#enter-profile-u5l4-uart)

---

[U5L Bootloader](index.html)
