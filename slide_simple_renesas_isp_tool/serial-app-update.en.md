[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Shared serial wiring and update flow](serial-isp.html)

<a id="article_top"></a>

# Serial App update workflow

Complete discovery, Enter Boot, App update and result confirmation.

<!-- TASK_BODY_BEGIN -->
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
| 8 | Show completion after full image CRC and App confirmation pass<br>**Open Last Report** opens HTML<br>UART0 exposes counter |

**App-to-Boot return mechanism:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot) / [RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) / [RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot).

- After a valid App enters Boot, 30 seconds without a complete ISP request returns to App if updating has not begun.
- Discover Target → Enter Boot again in that case.
- This idle transition does not apply during an active update.


- Each Enter Boot operation sends ENTER only once. If its ACK is not confirmed, the Tool preserves the original error, releases the Bridge transaction and restores the original port / baud or I2C speed settings before checking device state with time-bounded, read-only INFO queries.
- Start Device Update is enabled only after the same target, matching communication and image contracts, Boot mode and matching values for all installed Metadata have been confirmed. The warning about the unconfirmed original ACK remains in Log.
- An explicit rejection, target change, Metadata mismatch, cancellation or confirmation timeout retains the failed result and requires Discover Target again.

- UART / Xmodem updates take additional Bridge UART1 counter snapshots at two points: after all image data is confirmed by ACK, and after END / EOT is confirmed by ACK. Final UART1 observations also cover the subsequent App confirmation.
- Bridge UART1 phase observations are recorded in Log and update-report details<br>every delta is relative to the snapshot taken before that update. They help identify whether an RX error was first observed during data writing, between END / EOT and restart, or during subsequent App confirmation.
- A failed phase counter query is marked unavailable. The update result and error counters are still evaluated by the complete update checks.

<a id="serial-update-requirements"></a>

#### Communication settings and update requirements

- UART / Xmodem **Device baud** accepts decimal 300..2000000 or common presets.
- Bridge must advertise numeric-rate capability and accept the value.
- F24 host rejects divisor error exceeding 2%.
- I2C addresses use 0x08..0x77<br>reserved addresses are unavailable.
- The port capabilities provide 100 / 400kHz rates.
- These values are saved in INI.
- After changing port, baud, address or speed, run Discover Target again.
- Tool settings configure the bridge, without automatically rewriting device peripherals or performing a slave address scan.


| Check item | Required correspondence |
| --- | --- |
| Data interface and protocol | Workflow, Boot, App and BIN protocol / transport agree<br>Xmodem uses CRC / 128-byte block<br>I2C uses STOP mailbox |
| UART baud / format | Tool Device baud, Boot / App UART divisors, live INFO rate and BIN metadata+0x70 agree<br>8-N-1, independent of Host Baud / diagnostic Log |
| I2C address | Selected Tool 7-bit address, Boot / App slave settings and BIN metadata+0x34 agree<br>For device 0x20, enter Tool value 0x20 rather than 0x40 |
| I2C speed | Selected 100 / 400kHz, Boot / App compiled rate, live INFO and BIN metadata+0x30 agree<br>Also check pull-ups, load and slave timing |
| MCU and Flash layout | BIN and live INFO family / part / target, App start / capacity, Boot reserve and erase units agree |
| Image and IRQ contracts | Valid metadata format, CRC32 and vector / IRQ ABI<br>App minimum Boot does not exceed installed Boot |
| App version policy | Use the valid installed App policy<br>When enabled, normal updates allow same / newer versions<br>maintenance downgrade requires separate confirmation |

- I2C INFO does not report slave address.
- The Tool binds the session to the actual selected transaction address, then checks read-back metadata<br>it does not infer address from INFO.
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

<a id="serial-recovery-guidance"></a>

### Interpretation, cancellation and reports

| Message / situation | What to check |
| --- | --- |
| No available port | Probe again<br>Check bridge-advertised UART forwarding / I2C capabilities and selected port |
| Check BIN update interface / protocol | Select paired BIN and Workflow<br>Do not merely change extensions or metadata bytes |
| MCU／Flash／IRQ ABI／minimum Boot mismatch | View Compare Metadata<br>Rebuild paired projects |
| I2C busy / reply incomplete | Check address, pull-ups and complete 111-byte read<br>The Tool only polls by reading<br>it does not repeat write commands |
| XMODEM handshake / block / EOT unconfirmed | Keep Log<br>Check C, ACK / NAK and full CRC separately<br>Send EOT once only |
| END passes but APP_READY unconfirmed | Keep report and check App initialization, power and Log<br>No automatic rewrite or repeated END |
| Cancel | Worker cleans device / bridge transactions<br>UI does not independently close another COM |

- Success, failure and cancellation all produce a JSON / HTML report pair.
- The Tool does not launch a browser automatically.
- For fields and opening reports, see [Firmware update report](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report).

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-isp.html) · [Guide home](index.html)
