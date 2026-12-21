[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Shared serial wiring and update flow](serial-isp.html)

<a id="article_top"></a>

# Serial wiring, projects and installation outputs

Find wiring, independent Log, IDE and installation images by MCU.

<!-- TASK_BODY_BEGIN -->
<a id="serial-wiring"></a>

### Wiring and rates

<!-- SERIAL_WIRING_NAV_BEGIN -->
[RL78](#serial-rl78-wiring) · [RH850](https://released.github.io/slide_boot_loader_for_RH850/examples.html#example-wiring) · [RA6](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) · [U5L](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring)
<!-- SERIAL_WIRING_NAV_END -->

| Channel | Settings and connections |
| --- | --- |
| PC ↔ bridge UART0 | Host Link binary, default 115200<br>Host Baud is independent of device rate |
| bridge UART1 ↔ device UART1 | Bridge TX P74 to device RX<br>bridge RX P75 to device TX<br>Select or enter Device baud, 8-N-1, default example 115200 |
| bridge IICA0 ↔ device I2C Slave | Bridge SCL P62 / SDA P63 to device SCL / SDA<br>Set an unshifted 7-bit address and host-advertised speed<br>example defaults 0x20 / 100kHz |
| device UART0 ↔ terminal | Diagnostic text and V1 / V2 counter<br>115200, 8-N-1 |
| All connections | Common ground and compatible I/O voltage<br>Use appropriate I2C pull-ups<br>do not directly connect incompatible levels |

<a id="serial-rl78-wiring"></a>

#### RL78 Device pins

| Device board | UART1 TX／RX | UART0 Log TX／RX | IICA0 SCL／SDA |
| --- | --- | --- | --- |
| F13，R5F10BMG | P74／P75 | P15／P16 | P62／P63 |
| F24，R7F124FPJ5xFB | P74／P75 | P15／P16 | P62／P63 |
| G16，R5F121BCAFP | P11／P10 | P03／P04 | P60／P61 |
| G22，R7F102GGE2DFB | P00／P01 | P12／P11 | P60／P61 |

- F13 UART1：CN1 pin35／34。
- F24 UART1：CN1 pin42／41。
- On both boards, UART0 TX P15 is CN2 pin5<br>ground can use TP2 / VSS.
- F13 / F24 UART1 uses PIOR42=1.
- G16 uses SAU0 channels2 / 3 and corresponding PIOR<br>G22 uses project SAU0 routing.


- Wiring references: F13 target board R20UT2272XJ0200 page 2, F24 target board R12UZ0100XJ0101 page 2, G16 FPB schematic R12TU0180EJ and G22 FPB schematic R20UT5122EJ.
- Check connector orientation and solder bridges against each schematic.
- The pins match firmware adapter configuration<br>this does not establish measured physical waveforms.
- RH850 RLIN31 / RIIC1, independent Log and EVM pins are maintained in [RH850 wiring quick reference](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring).


### Projects and outputs

- The table below uses RL78 project naming, with MCU F13, F24, G16 or G22.
- Each cell represents independent projects for each MCU.
- RH850 project names and installation files are maintained in [RH850 projects and builds](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2).


| Protocol | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| UART | RL78_＜MCU＞_ISP_Boot_loader_UART | Boot name with _app appended | RL78_＜MCU＞_UART_Transfer |
| Xmodem | RL78_＜MCU＞_ISP_Boot_loader_Xmodem | Boot name with _app appended | RL78_＜MCU＞_Xmodem_Transfer |
| I2C | RL78_＜MCU＞_ISP_Boot_loader_I2C | Boot name with _app appended | RL78_＜MCU＞_I2C_Slave_Transfer |

Boot / App / Transfer each contain sources, configuration and build tools and compile independently.
Installed Boot / App pairs require compatible Metadata, IRQ, Flash and communication contracts.
Open example `.mtpj` directly in CS+ and use **Build / Rebuild**.
<!-- SERIAL_PROJECT_NAV_BEGIN -->
Project settings, builds and outputs are maintained in [RL78 projects](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2)?[RH850 projects](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2)?[RA6 projects](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#guide-serial-device-2)?[U5L projects](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#guide-serial-device-2).
<!-- SERIAL_PROJECT_NAV_END -->

- Open independent RA6M3 projects in e² studio. Install Boot/Transfer using `Debug/*.elf` or `Debug/*.hex`<br>update App using `Debug/*_update.bin`.
- The RA6 project page above covers RA6M3 wiring, FSP and build settings. Retain its platform-specific Flash/IRQ contract.

| Outputs | Usage |
| --- | --- |
| RL78 Boot DefaultBuild/boot0000_1FFF.hex | Install 8-KiB Boot with a programmer<br>For RH850 installation files, see the platform build chapter above |
| App DefaultBuild/＜App project name＞_update.bin | Load in Tool<br>Includes vectors, metadata, code / padding and trailing CRC32 |
| App DefaultBuild/app_build_report.html | Inspect actual BIN metadata / IRQ / CRC / hash in a browser |
| Transfer DefaultBuild/＜Transfer project name＞.hex | Install standalone communication test with a programmer<br>Do not load it in the App update field |

Partition, capacity, metadata and ISR editing are maintained in [Serial device project configuration](https://released.github.io/slide_boot_loader_for_RL78/#serial-device-engineering).
For initial Boot installation and Flash tail reservations, see [Boot installation and App capacity](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-isp.html) · [Guide home](index.html)
