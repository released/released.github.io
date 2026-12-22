<a id="article_top"></a>

# CAN FD Bootloader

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-can-fd"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RS-CANFD0 / CAN0` — `500kbit/s / 2Mbit/s / BRS`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](#u5l4-can-fd-wiring) · [Measurements and reports](experiments.html#u5l4-can-fd-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `28,568` bytes<br>Address span: `28,568` / `32,768` bytes<br>Contiguous tail: `4,200` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="u5l4-can-fd-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](evb-setup.html#u5l4-power-jumpers) · [Debug and standalone operation](evb-setup.html#u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| CAN TX | `P00_0 / CAN0 TX` | `18` | J25/18 (silkscreen 18) |
| CAN RX | `P00_1 / CAN0 RX` | `19` | J25/19 (silkscreen 19) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


- Connect U5L CAN TX to external transceiver TXD<br>Connect transceiver RXD to U5L CAN RX.

- Connect F24 CANH/CANL to transceiver CANH/CANL respectively, with a common reference ground.

- The Piggyback board has no onboard CAN transceiver<br>CANH/CANL do not connect to MCU GPIO.

- CAN FD requires a transceiver supporting the FD data rate. Terminate both bus ends. Transceiver I/O must match U5L 3.3 V.

- This example uses CAN0 of RS-CANFD0; CANXL is not used.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use shared CAN v5: discovery, Enter Boot, RESET Metadata, 64 ordered Metadata chunks, SEAL, START, 64-byte block, COMMIT, END, then App confirmation.

The RX FIFO interrupt only moves bounded frame data; the foreground executes the protocol and Flash operations. CAN FD retains FDF／BRS／DLC checks, with FF in unused bytes of the final 64-byte block.

[Shared packet definitions](../slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format)

[Tool operation](../slide_simple_renesas_isp_tool/can-fd.html) · [App → Boot](app-development.html#app-enter-boot)

[Step-by-step integration](project-integration.html#porting-profile-u5l4-can-fd) · [App → Boot](app-development.html#enter-profile-u5l4-can-fd)

---

[U5L Bootloader](index.html)
