[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# Shared serial wiring and update flow

Wiring, adjustable communication settings, App updates and serial communication tests.

<!-- UART_TOOL_GUIDE_BEGIN -->
<a id="uart-device-operation"></a>
<a id="serial-device-operation"></a>

## Shared serial-interface operation

- This page maintains shared wiring, image requirements, update steps and diagnostics.
- Independent operation pages cover interface-specific settings.


**Wiring quick reference:** [RL78: F13 / F24 / G16 / G22](#serial-rl78-wiring) · [RH850: UART / Xmodem, I2C and Log](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring).

| Interface | Operation entry | Bootloader / MCU projects |
| --- | --- | --- |
| I2C | [I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html) |
| UART | [UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/uart-device.html) |
| Xmodem | [Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) | [RL78](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html)／[RH850](https://released.github.io/slide_boot_loader_for_RH850/xmodem-device.html) |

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


<a id="serial-wiring"></a>

### Wiring and rates

[RL78 pin table](#serial-rl78-wiring) · [RH850 UART / Xmodem](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart-wiring) · [RH850 I2C](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-i2c-wiring) · [RH850 UART0 Log](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-uart0-wiring)

| Channel | Settings and connections |
| --- | --- |
| PC ↔ bridge UART0 | Host Link binary, default 115200<br>Host Baud is independent of device rate |
| bridge UART1 ↔ device UART1 | Bridge TX P74 to device RX<br>bridge RX P75 to device TX<br>Select or enter Device baud, 8-N-1, default example 115200 |
| bridge IICA0 ↔ device I2C Slave | Bridge SCL P62 / SDA P63 to device SCL / SDA<br>Set an unshifted 7-bit address and host-advertised speed; example defaults 0x20 / 100kHz |
| device UART0 ↔ terminal | Diagnostic text and V1 / V2 counter<br>115200, 8-N-1 |
| All connections | Common ground and compatible I/O voltage<br>Use appropriate I2C pull-ups; do not directly connect incompatible levels |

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
- On both boards, UART0 TX P15 is CN2 pin5; ground can use TP2 / VSS.
- F13 / F24 UART1 uses PIOR42=1.
- G16 uses SAU0 channels2 / 3 and corresponding PIOR; G22 uses project SAU0 routing.


- Wiring references: F13 target board R20UT2272XJ0200 page 2, F24 target board R12UZ0100XJ0101 page 2, G16 FPB schematic R12TU0180EJ and G22 FPB schematic R20UT5122EJ.
- Check connector orientation and solder bridges against each schematic.
- The pins match firmware adapter configuration; this does not establish measured physical waveforms.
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
Project configuration, build and outputs are maintained in [RL78 projects](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2) / [RH850 projects](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2).

| Outputs | Usage |
| --- | --- |
| RL78 Boot DefaultBuild/boot0000_1FFF.hex | Install 8-KiB Boot with a programmer<br>For RH850 installation files, see the platform build chapter above |
| App DefaultBuild/＜App project name＞_update.bin | Load in Tool<br>Includes vectors, metadata, code / padding and trailing CRC32 |
| App DefaultBuild/app_build_report.html | Inspect actual BIN metadata / IRQ / CRC / hash in a browser |
| Transfer DefaultBuild/＜Transfer project name＞.hex | Install standalone communication test with a programmer<br>Do not load it in the App update field |

Partition, capacity, metadata and ISR editing are maintained in [Serial device project configuration](https://released.github.io/slide_boot_loader_for_RL78/#serial-device-engineering).
For initial Boot installation and Flash tail reservations, see [Boot installation and App capacity](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).

<a id="serial-app-update"></a>

### App update operations

| Step | Operations and checks |
| --- | --- |
| 1 | Install paired Boot with a programmer<br>Wire data interface and separately observe UART0 Log |
| 2 | Select bridge COM and press **Open + Probe Host**<br>Check that interface port and capabilities |
| 3 | Select matching tab / Workflow / port and configure Device baud or I2C address / speed to match Boot / App communication contracts<br>See [Update requirements](#serial-update-requirements) |
| 4 | Load paired App _update.bin<br>Check offline MCU, interface / protocol, CRC and version policy |
| 5 | **Discover Target** reads live INFO<br>For a valid App, read back all 256-byte installed metadata |
| 6 | For App, press **Enter Boot**<br>If already in Boot, proceed directly |
| 7 | After **Compare Metadata / Preflight**, press **Start Device Update** and confirm |
| 8 | Show completion after full image CRC and App confirmation pass<br>**Open Last Report** opens HTML; UART0 exposes counter |

**App-to-Boot return mechanism:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot) / [RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) / [RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot).

- After a valid App enters Boot, 30 seconds without a complete ISP request returns to App if updating has not begun.
- Discover Target → Enter Boot again in that case.
- This idle transition does not apply during an active update.


- Each Enter Boot operation sends ENTER only once. If its ACK is not confirmed, the Tool preserves the original error, releases the Bridge transaction and restores the original port / baud or I2C speed settings before checking device state with time-bounded, read-only INFO queries.
- Start Device Update is enabled only after the same target, matching communication and image contracts, Boot mode and matching values for all installed Metadata have been confirmed. The warning about the unconfirmed original ACK remains in Log.
- An explicit rejection, target change, Metadata mismatch, cancellation or confirmation timeout retains the failed result and requires Discover Target again.

- UART / Xmodem updates take additional Bridge UART1 counter snapshots at two points: after all image data is confirmed by ACK, and after END / EOT is confirmed by ACK. Final UART1 observations also cover the subsequent App confirmation.
- Bridge UART1 phase observations are recorded in Log and update-report details; every delta is relative to the snapshot taken before that update. They help identify whether an RX error was first observed during data writing, between END / EOT and restart, or during subsequent App confirmation.
- A failed phase counter query is marked unavailable. The update result and error counters are still evaluated by the complete update checks.

<a id="serial-update-requirements"></a>

#### Communication settings and update requirements

- UART / Xmodem **Device baud** accepts decimal 300..2000000 or common presets.
- Bridge must advertise numeric-rate capability and accept the value.
- F24 host rejects divisor error exceeding 2%.
- I2C addresses use 0x08..0x77; reserved addresses are unavailable.
- The port capabilities provide 100 / 400kHz rates.
- These values are saved in INI.
- After changing port, baud, address or speed, run Discover Target again.
- Tool settings configure the bridge, without automatically rewriting device peripherals or performing a slave address scan.


| Check item | Required correspondence |
| --- | --- |
| Data interface and protocol | Workflow, Boot, App and BIN protocol / transport agree<br>Xmodem uses CRC / 128-byte block; I2C uses STOP mailbox |
| UART baud / format | Tool Device baud, Boot / App UART divisors, live INFO rate and BIN metadata+0x70 agree<br>8-N-1, independent of Host Baud / diagnostic Log |
| I2C address | Selected Tool 7-bit address, Boot / App slave settings and BIN metadata+0x34 agree<br>For device 0x20, enter Tool value 0x20 rather than 0x40 |
| I2C speed | Selected 100 / 400kHz, Boot / App compiled rate, live INFO and BIN metadata+0x30 agree<br>Also check pull-ups, load and slave timing |
| MCU and Flash layout | BIN and live INFO family / part / target, App start / capacity, Boot reserve and erase units agree |
| Image and IRQ contracts | Valid metadata format, CRC32 and vector / IRQ ABI<br>App minimum Boot does not exceed installed Boot |
| App version policy | Use the valid installed App policy<br>When enabled, normal updates allow same / newer versions; maintenance downgrade requires separate confirmation |

- I2C INFO does not report slave address.
- The Tool binds the session to the actual selected transaction address, then checks read-back metadata; it does not infer address from INFO.
- When porting, set `ISP_UART_BAUD` / `ISP_POLICY_UART_BAUD`, or `ISP_BUS_RATE` / `ISP_I2C_ADDRESS` / `ISP_LINK_PARAMETER_0` / `ISP_LINK_PARAMETER_1` in paired Boot `isp_transport_config.h`.
- Adjust board adapter divisors, slave address and timing together, then rebuild Boot / App and install paired Boot.
- For outputs and build locations, see [Serial project configuration](https://released.github.io/slide_boot_loader_for_RL78/#serial-device-engineering).
- Examples currently retain 115200 and 0x20 / 100kHz.
- Electrical / board validation of other settings belongs to the actual project.


```mermaid
flowchart TD
    A["Open + Probe Host"] --> B["Select interface / Workflow / paired App BIN"]
    B --> C["Discover Target / live INFO"]
    C --> D{"Device mode"}
    D -- App --> E["Enter Boot / confirm Boot / 30-second idle window"]
    D -- Boot --> F["Compare MCU / metadata / IRQ / version / interface"]
    E --> F
    F -- Mismatch --> X["Show differences / no erase or write"]
    F -- Match --> G["START / data transfer / full CRC"]
    G --> H["Restart / APP_READY / live identity"]
    H --> I["Completion guidance / HTML and JSON reports / diagnostic Log"]
```

### Custom Transfer and Xmodem

After installing the selected standalone Transfer HEX, select its Transfer workflow and run **Discover Test Target → Transfer Test**.
These tests use no App BIN, perform no Flash erase / write and report no installed Boot / App metadata.

- Xmodem Transfer first declares 389 useful bytes and CRC32 through command0x24, then receives 128-byte block data.
- The final partial 128 bytes use 1A padding; after completion, return to framed control and read counters.
- CRC16 validates each block; CRC32 validates useful bytes.
- The diagnostic RAM sink does not start Flash or reset.


<a id="serial-device-diagnostics"></a>

### Device serial diagnostics

<a id="serial-uart0-console"></a>

#### UART0 local controls and packet text

- F13, F24, G16 and G22 UART / I2C App and Custom Transfer provide diagnostic text through independent UART0<br>Data remains on UART1 or I2C.
- Terminal uses 115200, 8-N-1<br>Send `z` or `Z` to request a normal MCU reset. App restart still follows the original Boot validation flow<br>Use Tool Enter Boot for update mode.
- Valid packets show `RX` / `TX`, 16-bit `seq`, `cmd`, `len` and full payload. Replies must match the sequence<br>The Tool separately checks CRC and returned data.
- PING / ECHO test data is `i XOR 0xA5`, such as `A5 A4 A7 A6`<br>sequence increments per request, while data retains the fixed test pattern.
- Text output runs in the main loop<br>I2C TX trace waits for complete reply confirmation through final NACK / STOP. CRC errors or incomplete frame data do not produce valid packet trace.
- `TRACE ISP LOG_DROP` indicates dropped diagnostic text, not established data loss. G16 reuses existing packet buffers; text service delays the next parse by at most 200ms<br>Other MCU variants use a separate bounded text queue.
- If an I2C reply is not fully read, mailbox abandons the transaction 2 seconds after last activity. The reply is not successfully transmitted, associated pending trace is counted as text loss and pending ENTER is canceled.
- After transaction abandonment, with data bus idle and no update active, UART0 `z/Z` can request a normal reset<br>No additional transaction is required. If bus stays busy, it keeps waiting; timeout alone never automatically resets MCU.

This local control applies to UART / I2C App and Transfer above, without changing Boot or Xmodem project controls.

- Transfer Test separately records PING / ECHO / counter (plus CRC128 streaming for Xmodem) and the final live INFO refresh.
- If the subtests pass but INFO refresh fails, the overall operation still fails.
- Operation names and suggested error checks follow the actual I2C / UART / Xmodem interface.
- Original errors remain in Log and error details.


- For a UART / Xmodem App or Transfer advertising diagnostics, Tool shows `Device UART observations` during Discover, Transfer Test and post-update App confirmation.
- This is a snapshot of the current Device run, not a per-update delta.
- `Bridge UART1 observations` comes from the bridge.
- They are recorded separately and do not replace each other.


| Field | Meaning and checks |
| --- | --- |
| RX errors | Device UART receive hardware errors<br>Check baud, voltage, common ground and signals |
| RX drops | New Device data dropped by a full receive queue<br>Check main-loop work, long IRQ masking and transmission pacing |
| TX timeouts | Device local transmission did not complete within bounds<br>A different observation point from a peer missing ACK |
| RX peak／pending | Peak queue usage during this run / pending bytes at the snapshot |

- Without advertised diagnostic capability, Tool sends no diagnostic command and does not substitute zero for unavailable information.
- Boot update and I2C mailbox retain their respective capabilities.
- Missing UART diagnostics do not block updates.
- Packet fields are maintained in [Serial diagnostic format](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#serial-uart-diagnostics).


### Interpretation, cancellation and reports

| Message / situation | What to check |
| --- | --- |
| No available port | Probe again<br>Check bridge-advertised UART forwarding / I2C capabilities and selected port |
| Check BIN update interface / protocol | Select paired BIN and Workflow<br>Do not merely change extensions or metadata bytes |
| MCU／Flash／IRQ ABI／minimum Boot mismatch | View Compare Metadata<br>Rebuild paired projects |
| I2C busy / reply incomplete | Check address, pull-ups and complete 111-byte read<br>The Tool only polls by reading; it does not repeat write commands |
| XMODEM handshake / block / EOT unconfirmed | Keep Log<br>Check C, ACK / NAK and full CRC separately<br>Send EOT once only |
| END passes but APP_READY unconfirmed | Keep report and check App initialization, power and Log<br>No automatic rewrite or repeated END |
| Cancel | Worker cleans device / bridge transactions<br>UI does not independently close another COM |

- Success, failure and cancellation all produce a JSON / HTML report pair.
- The Tool does not launch a browser automatically.
- For fields and opening reports, see [Firmware update report](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report).


<!-- UART_TOOL_GUIDE_END -->

<a id="4-i2c-master"></a>

## I2C: G16 Reference discovery

G16 Reference workflow reads reference-device information at the specified port / address.
For UART / Xmodem / I2C App updates and Custom Transfer, see [Serial device operations](#serial-device-operation) on this page.

1. Probe Host → I2C Master → IICA0／100kHz。
2. Slave uses 7-bit address `0x09`.
3. `Probe G16 Reference` reads inquiry / signature / area.
4. Probe again after changing Port, rate or address.

Discovery replies check connectivity and reference information.
This mode provides discovery and BIN CRC16 checks; Start Firmware Update shows BLOCKED.

---

[Previous: CAN update walkthrough](can-protocol.html) · [Guide home](index.html) · [Next: Custom Transfer communication validation](custom-transfer.html)
