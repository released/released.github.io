[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Shared serial ISP engineering and protocol contracts

Platform configuration, C header, builds, Metadata, SC, and shared Frame/commands/INFO/Status.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Configuration and data sources | [Read](#guide-serial-device-1) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-1) |
| Editing, generation, and builds | [Read](#guide-serial-device-2) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2) |
| Metadata offset and protocol configuration | [Read](#guide-serial-device-3) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-3) |
| SC settings and regeneration | [Read](#guide-serial-device-4) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-4) |
| Framed control and INFO | [Read](#guide-serial-device-5) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5) |
| Validation coverage | [Read](#guide-serial-device-9) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-9) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_SERIAL_CHAPTER_BEGIN -->
## MCU serial ISP project configurations

This chapter's UART / Xmodem / I2C each use independent Boot / App / Transfer projects and retain a separate text Log.
Flash, IRQ and RAM execution details are maintained in [Porting and Flash](porting.html).

#### RH850 documentation entry points

| Goal | Location |
| --- | --- |
| Classical CAN / CAN FD, CAN port and receive resources | [CAN device projects](can-device.html) |
| UART / Xmodem / I2C, independent Log and serial main loop | This document |
| Tool operations, completion guidance and update reports | [Serial operations](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html), [Shared operations](../slide_simple_renesas_isp_tool/operation.html) |
| Format fields and communication packets | [Serial project configuration](#guide-serial-device-3)<br>Actual addresses and IRQ follow this document |

Each interface has independent Boot / App / Transfer projects.
Shared formats and operations are linked above; platform addresses, pins and interrupts remain in each project chapter.

<!-- RH850_SERIAL_WIRING_BEGIN -->
<a id="rh850-serial-wiring"></a>

## RH850 wiring quick reference

Board: RH850/F1KM-S1 BLDC Starter Kit V2, MCU R7F701684. Data interfaces connect to F24 Bridge; UART0 diagnostic Log uses another UART/USB path.

[UART / Xmodem data wiring](#rh850-uart-wiring) · [I2C data wiring](#rh850-i2c-wiring) · [UART0 Log wiring](#rh850-uart0-wiring) · [CAN / CAN FD wiring](can-device.html#rh850-evm-can-ports)

<a id="rh850-uart-wiring"></a>

### UART / Xmodem data wiring

| F24 Bridge | RH850 Device | Direction |
| --- | --- | --- |
| UART1 TX `P74` | RLIN31 RX `P0_4` | Bridge → Device |
| UART1 RX `P75` | RLIN31 TX `P0_5` | Device → Bridge |
| GND | GND | Common ground |

- UART and Xmodem share this data wiring using 8-N-1<br>Device baud must match installed firmware; the example uses 115200.
- When using CN9, pin 4 connects to TX through `S8_2` and pin 5 to RX through `S8_5`<br>Disconnect I2C / CAN selections sharing these contacts.
- `P0_4` / `P0_5` also connect to CAN1 transceiver selections `S7_1` / `S7_3` and LPS selection `J21`. Disconnect these shared branches for a direct Bridge connection to prevent another peripheral from occupying data pins.
- **Remove `J21` jumpers 3–4 (RX) and 5–6 (TX)**. 3–4 connects to `R152`, and 5–6 to `R151`, both 10 kΩ pull-downs<br>These branches affect the idle level when reset releases UART pins to input.
- Both boards require common ground and compatible I/O voltages<br>TX / RX here are MCU logic signals, not RS-232 levels.

<a id="rh850-i2c-wiring"></a>

### I2C data wiring

| F24 Bridge | RH850 Device | Signal |
| --- | --- | --- |
| IICA0 SCL `P62` | RIIC1 SCL `P8_1` | SCL |
| IICA0 SDA `P63` | RIIC1 SDA `P8_0` | SDA |
| GND | GND | Common ground |

- SCL / SDA require pull-ups compatible with both I/O endpoints<br>7-bit address and rate follow firmware and Tool settings; the example uses `0x20` / 100 kHz.
- The CN9 I2C selection path connects to RIIC0 `P0_11` / `P0_12`. This RIIC1 project requires wiring from the actual `P8_1` / `P8_0` breakout points.

<a id="rh850-uart0-wiring"></a>

### UART0 diagnostic Log wiring

| RH850 Device | BLDC Starter Kit V2 onboard path |
| --- | --- |
| RLIN30 TX `P0_2` | `J14` 1–2 → UART/USB |
| RLIN30 RX `P0_3` | `J14` 3–4 ← UART/USB |

- Select the board's UART/USB COM in Terminal at 115200, 8-N-1. This path matches CAN / CAN FD examples.
- UART0 handles text Log<br>Update data uses RLIN31 or RIIC1 above.
- Connector, selection and shared-pin reference: [Renesas board manual](https://www.renesas.com/en/document/mat/rh850f1km-s1-bldc-starter-kit-v2-users-manual), tables 15, 26, 27 and 32<br>Check MCU pins together with actual project configuration.
<!-- RH850_SERIAL_WIRING_END -->

<a id="guide-serial-device-1"></a>

### Configuration and data sources

#### Projects and directories

- Each Boot / App / Transfer below contains sources, configuration and build tools and compiles independently.
- Each interface uses its own project and image contract.
- Keep compatible settings in paired installed Boot / App.
- For directories and user entry points, see [Project directories and program entry points](boot-app-contract.html#rh850-project-entry).


| Interface | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| UART ISP | Sample_Project_RH850_S1_ISP_Boot_loader_UART | Boot name with `_app` appended | Sample_Project_RH850_S1_UART_Transfer |
| XMODEM-CRC128 | Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem | Boot name with `_app` appended | Sample_Project_RH850_S1_Xmodem_Transfer |
| I2C ISP | Sample_Project_RH850_S1_ISP_Boot_loader_I2C | Boot name with `_app` appended | Sample_Project_RH850_S1_I2C_Slave_Transfer |

- Transfer is a standalone diagnostic program installed with a programmer, rather than an App update BIN.
- The diagnostic path does not erase or write Flash.
- Xmodem Transfer uses command24 to receive a stream and verify CRC32.


#### Peripherals, interrupts and clocks

| Purpose | MCU peripheral / pins | Setting | EIINT channel |
| --- | --- | --- | --- |
| UART / Xmodem data | [RLIN31 wiring](#rh850-uart-wiring) | 115200、8-N-1 | RX122、Error123 |
| I2C data | [RIIC1 wiring](#rh850-i2c-wiring) | 7-bit address0x20、100kHz | TX240, Event241, RX242<br>TEI243 remains masked |
| Independent text Log | [RLIN30 wiring](#rh850-uart0-wiring) | 115200, 8-N-1, receive IRQ masked | Foreground reads |
| System tick | OSTM0 | 1ms | 84 |
| System clock | External 16MHz / PLL | CPU120MHz | App checks the clock inherited from Boot |

Data and Log pins, connectors and selections are maintained in [RH850 wiring quick reference](#rh850-serial-wiring).

Text Log uses project-local `tiny_printf()` from `retarget.c` / `retarget.h`, with `SendChar()` output to UART0.
For formats and usage locations, see [App runtime tags and counter](app-development.html#rh850-runtime-log).

- UART builds use `validate_serial_settings.ps1` to compare INFO / metadata baud with project SC-generated sampling, prescaler and LBRP.
- Runtime also checks baud error calculated from actual UART registers; the EVM RLIN source is 40MHz.
- When changing rates, update paired Boot / App SC and `isp_transport_config.h` together.
- Keep independent text Log settings unchanged.


<a id="guide-serial-device-2"></a>

### Editing, generation, and builds

#### Building and file usage

1. Open the selected Boot, App or Transfer project's `.mtpj` in CS+.
2. Select `DefaultBuild` and run **Build/Rebuild**.
3. Check Output for successful compilation, linking and pre/post-build checks, then inspect outputs.

CS+ automatically executes the project's existing generation, validation and packaging hooks.
The optional command-line entry is described in [CS+ builds and optional command line](app-development.html#rh850-build-products).

- The project retains its selected UART / RIIC Smart Configurator component.
- Builds use controlled clock and system / IRQ projection.
- After regenerating SC sources, check independent Log, data pins and clocks, then run the same build checks.


#### Build diagnostics

| Message | Source and handling |
| --- | --- |
| `W0561322` `.text` alignment mismatch | Project inputs use 4-byte alignment; the vendor precompiled C library uses 2-byte. Final `.text` still links at 4-byte alignment<br>The diagnostic is retained without modifying the library or disabling the warning |
| `W0561017` CC-RH license | Generated by the current compiler environment's license state<br>Handle through formal CC-RH licensing. It is not a firmware functionality warning and does not mean a zero-warning build |

| Outputs | Purpose |
| --- | --- |
| Boot DefaultBuild/boot0000_FFFF.hex | Install Boot with a programmer |
| App DefaultBuild/project-name_update.bin | Tool updates the device App |
| App DefaultBuild/app_build_report.html | Build results for actual BIN, CRC and metadata / IRQ |
| Transfer DefaultBuild/project-name.hex | Install the standalone Transfer test program with a programmer |

Select the matching UART / Xmodem or I2C Workflow in the Tool.
For operations and messages, see [Serial ISP operations](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html); for field definitions, see [Serial project configuration](#guide-serial-device-3).
This page's MCU, address, EIINT and pin tables define RH850 project configuration.

<a id="guide-serial-device-3"></a>

### Metadata offset and protocol configuration

- Addresses use App start 10000h and Metadata start 10100h.
- Field offset is relative to Metadata, rather than the BIN start.
- CAN and serial projects use their respective interface contracts.
- This table covers serial ISP.


| Offset | Bytes | Content / source in this RH850 serial project |
| --- | --- | --- |
| 00 | 4 | ISP plus NUL, 49 53 50 00 |
| 04..07 | 4 | format6, core128 and project flags |
| 08..0B | 4 | UART protocol55h, I2C49h, Xmodem58h<br>Version / checksum declarations |
| 0C | 2 | target8501h<br>Additional interface configuration bytes |
| 10／14／18 | 4 each | App version / build / actual image_size |
| 1C／20／24／28／2C | 4 each | App10000h／capacityF0000h／Flash100000h／Boot10000h／erase8000h |
| 30／34／38／3C | 4 each | I2C compiled Hz / 7-bit address / 0 / 0<br>UART and Xmodem use 0 |
| 40..4F／50..5B | 16／12 | part and family ASCII, NUL padding |
| 5C | 4 | Minimum format length; actual vector / code ranges are checked separately by the image validator |
| 60..67 | 8 | UPD1, policy3, 32bytes, DEVICE_APP<br>UART / Xmodem allow UART04; I2C allows 02 |
| 68／6C | 4 each | R8V1 IRQ ABI31563852h/minimum Boot version |
| 70／74 | 4 each | UART / Xmodem compiled baud (0 for I2C) / version control |
| 78..7F／80..FF | 8／128 | zero／FF |

- Edit `app_image_config.h`, `image_metadata_config.h` and `isp_transport_config.h`.
- post-build generates size and CRC.
- For example, version control is at Flash10174h.
- Calculate other addresses by adding table offset to 10100h.



<a id="guide-serial-device-4"></a>

### SC settings and regeneration

<a id="rh850-serial-sc-roundtrip"></a>

#### Smart Configurator regeneration and build

1. Save project configuration and both App C header files<br>Open Smart Configurator from the project's `.scfg`.
2. Check device R7F701684 and external crystal 16MHz. Select Config_UART1 or Config_RIIC1 for data, retaining Config_UART0, Config_OSTM0 and Config_TAUJ0_0.
3. Run Generate Code and save SC outputs. Retain callback hooks in existing user-code regions<br>The data ISP adapter stays outside generated files.
4. Run **Rebuild** in that project's CS+. The build generates controlled clock, timer / system and full IRQ table from current SC sources without automatically resetting user `.scfg`.
5. Check successful post-build validation<br>For App, also open `app_build_report.html` to confirm metadata, CRC, all 512 IRQ entries and actual BIN. App-only changes do not rebuild Boot.
6. On hardware, check data transfer, diagnostic Log, tick, interrupts and restart<br>An offline build pass does not validate these hardware actions.

| Editable source | Derived build results | Key checks |
| --- | --- | --- |
| `.scfg` / SC user-code region | `src/smc_gen` | Selected peripheral and pin settings |
| SC clock / system / timer sources | Controlled C files in `generated_projection` | Boot clock setup, App inheritance check and timer ISR without duplicate channel ownership |
| `app_irq_handlers.h` | Complete 512-entry IRQ table | Use EIINT channel<br>Compiled destinations match the C header |
| `app_image_config.h` / shared project contract | identity, metadata, update BIN and HTML | Edited values match the actual linked image |

<!-- RH850_SERIAL_WIRE_BEGIN -->
<a id="guide-serial-device-5"></a>

### Framed control and INFO

[Shared Frame, commands, INFO and Status](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5) are maintained in the RL78 shared-contract chapter. RH850 RLIN31 / RIIC1, IRQ, addresses and counter limits follow this page's platform settings and each interface project.
<!-- RH850_SERIAL_WIRE_END -->

<a id="rh850-serial-runtime"></a>

#### UART / I2C interrupts and completion boundaries

| Platform implementation | Interrupts and data handling | Completion conditions and notes |
| --- | --- | --- |
| RLIN31 UART | RX IRQ only queues data in a 512-slot RAM ring (511 bytes usable)<br>When full, drop new data and count it. Error IRQ clears and records errors | Main loop handles protocol / CRC / Flash / Log<br>Execute pending action only after complete TX transmission. See [UART flow](uart-device.html#uart-boot-flow) |
| RIIC1 I2C | Event IRQ precedes byte IRQ<br>If STOP and final RX are both pending, receive that byte first. Retain NACK until STOP and mask NACK IRQ meanwhile | Completion count subtracts DRT prefetch<br>An incomplete ready read does not reset. See [I2C format](i2c-device.html#i2c-protocol) |
| Xmodem | Shares the data UART receive queue; framed / raw parser use separate phases | reset only after full final ACK transmission<br>App / Transfer uses a RAM sink. See [Xmodem flow](xmodem-device.html#xmodem-boot-flow) |

RLIN31 data transmission completion boundary:

- `LUOR1.UTIGTS=1` selects transmission-end events. TX CPU interrupts remain masked while foreground code polls the request flag.
- For each byte, clear the old TX request, write LUTDR and synchronize<br>Continue only after a new completion request and `LST.UTS=0`.
- Waits retain a deadline calculated from frame bytes / baud and a bounded polling guard. On transmission failure, the existing runtime cancels pending reset and retains error counters.
- UART0 text Log, RIIC1 completion conditions and binary packet formats retain their respective contracts.

- App ready replies require an observed system tick.
- Transfer does not advertise an installed App or Flash partition.


Serial Boot startup first initializes retained RAM ECC on cold startup; Boot then clears the latched power-on reset flag through `RESFC9`. Later software reset and App entry preserve Boot / App handoff markers.
Serial diagnostic fields are maintained in [UART diagnostic format](uart-device.html#serial-uart-diagnostics).
Check RIIC registers and transaction order against the [RH850/F1KH, F1KM hardware manual](https://in.element14.com/wcsstore/ExtendedSitesCatalogAssetStore/cms/asset/pdf/common/renesas-automotive/rh850-users-manual.pdf) chapter 23, especially 23.3.15, 23.4 and 23.5.5.

<a id="guide-serial-device-9"></a>

### Validation coverage

#### Offline checks and board coverage

- `test_rh850_isp.ps1` uses actual App BIN, C engine / Flash page adapter / image validator and Tool client to check full 960KiB, 512-entry table, CRC / replay and no reset after failure.
- `test_rh850_isp_runtime.ps1` directly compiles actual `RuntimePoll`, role configuration and Flash / stream adapter to test Boot / App / Transfer for all three interfaces.
- Tests cover fragmented / corrupt packets, exact replay, ready, role permissions, final reply completion and transmission failure.
- Xmodem diagnostics additionally cover short tails, block wrap, CRC16 retries, full CRC32, cancellation and timeout.
- `test_rh850_isp_hal.ps1` uses actual ISR adapter code and simulated registers to check queue / NACK / STOP / short reads.
- It does not model electrical waveforms or hardware timing.


- `test_rh850_scfg_roundtrip.ps1` invokes installed Smart Configurator in an isolated copy to regenerate sources, then builds and checks image / RAM / IRQ.
- Manual source copying does not substitute for SC generation.
- After completion, compare original project sources and App-only Boot delivery hashes, recording configuration checks, actual generation, link results and hardware results separately.


- Normal UART, I2C and Xmodem update and warm ENTER evidence is maintained in [Interface experiments](experiments.html#experiment-scope).
- Each table identifies its image and Transfer version scope.
- Normal updates do not replace independent cold startup, UART0 z/Z, interruption / power loss and full recovery validation.
<!-- RH850_SERIAL_CHAPTER_END -->

---

[Previous: App Metadata and IRQ](app-development.html) · [Guide home](index.html) · [Next: Boot/App porting and Flash](porting.html)
