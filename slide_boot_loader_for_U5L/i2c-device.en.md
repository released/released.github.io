<a id="article_top"></a>

# I2C Bootloader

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="upgrade-u5l4-i2c"></a>

## MCU, configuration and evidence index

The MCU is `R7F711002AEBFP`, on `Y-RCAR-U5L-176PIN-PB-T1-V1`, with a `20MHz` main oscillator.

- Data interface: `RIIC0` — `100kHz / 7-bit 0x20`.

- [Boot／App](examples.html#device-upgrade-paths) · [Wiring](#u5l4-i2c-wiring) · [Measurements and reports](experiments.html#u5l4-i2c-update-measurements)

## Project entries

| Item | Setting |
| --- | --- |
| Boot project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `22,904` bytes<br>Address span: `22,904` / `32,768` bytes<br>Contiguous tail: `9,864` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app` |

<!-- U5L_INTERFACE_WIRING_BEGIN -->

<a id="u5l4-i2c-wiring"></a>

## Data interface and Log wiring

[EVB power and jumper](evb-setup.html#u5l4-power-jumpers) · [Debug and standalone operation](evb-setup.html#u5l4-debug-reset)

| Purpose | U5L MCU signal | MCU pin | Board connection / jumper |
| --- | --- | --- | --- |
| I2C SDA | `P00_11 / RIIC0 SDA` | `26` | J25/26 (silkscreen 26) |
| I2C SCL | `P00_12 / RIIC0 SCL` | `27` | J25/27 (silkscreen 27) |
| Log TX | `P00_5 / RLIN31 TX` | `24` | J25/24 (silkscreen 24), J16/1 |
| Log RX | `P00_4 / RLIN31 RX` | `23` | J25/23 (silkscreen 23), J16/3 |
| LED10 | `P18_0` | `143` | J28/11 (silkscreen 143), J37 1–2 |

- Silkscreen beside J25–J28 gives the MCU package pin.
- In `J28/11` (silkscreen 143), `/11` is the connector-local pin.
- J16/J37 retain their own connector numbering.


| F24 Bridge | U5L Device | Signal |
| --- | --- | --- |
| IICA0 SDA `P63` | RIIC0 SDA `P00_11`, J25/26 (silkscreen 26) | SDA |
| IICA0 SCL `P62` | RIIC0 SCL `P00_12`, J25/27 (silkscreen 27) | SCL |
| GND | J17, black GND jack | Common ground |

- I2C defaults to 100 kHz and 7-bit address `0x20`. Add SDA/SCL pull-ups to a compatible 3.3 V<br>J30 is not a preconnected RIIC0 pull-up.

- J16 is directly below USB J15 at the bottom left<br>Bridge 1–2 and 3–4 for onboard RLIN31/VCOM. Keep data separate from Log.

- J37 is above LED10–LED17 at the top left<br>The leftmost pair 1–2 connects LED10.

- OSTM0 uses IRQ28 for a 1 ms tick.

- Boot toggles LED10 every 500 ms; App every 125 ms.

- Boot/App emit an independent ALIVE counter once per second.

- App accepts Z/z through RLIN31 for a normal reset<br>Boot does not process this key.

<!-- U5L_INTERFACE_WIRING_END -->

## Update flow

Use the shared serial flow: discovery, Enter Boot, complete Metadata, START, data transfer, END／EOT, then confirmation of App and the installed image.

STOP delimits requests, and the mailbox retains each reply until read completely. NACK, STOP, prefetch and incomplete replies determine whether a pending reset may execute.

[Shared packet definitions](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol)

[Tool operation](../slide_simple_renesas_isp_tool/i2c.html) · [App → Boot](app-development.html#app-enter-boot)

[Step-by-step integration](project-integration.html#porting-profile-u5l4-i2c) · [App → Boot](app-development.html#enter-profile-u5l4-i2c)

---

[U5L Bootloader](index.html)
