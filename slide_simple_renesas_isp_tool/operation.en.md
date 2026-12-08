[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# Tool connection and operations

COM / Host identification, UI, wiring, update policy and error information.

<a id="tool-operation"></a>

## Tool connection and main window

1. After `Refresh`, select `COMx: Windows friendly name`.
2. Select Host Baud and press `Open + Probe Host`.
3. Check HOST BRIDGE card MCU, board ID and firmware information.
4. On CAN / I2C / UART / Xmodem, select the host reported Bridge port and corresponding workflow.
5. The status bar and prerequisite area show operation availability.

- `Reset Host` restarts the host.
- `Disconnect` ends the bus / target connection.
- `Close COM` closes UART and cancels work.
- COM friendly name assists interface selection; Probe replies establish MCU identity.


<!-- TOOL_CONNECT_MEDIA_BEGIN -->
- If the COM list is empty, check Device Manager ports, USB data cable and driver, then press `Refresh`.
- Board power does not establish USB serial enumeration.


<a id="tool-connect-example"></a>

### COM connection screenshots

- Select COM and Host Baud, press `Open + Probe Host` and check `HOST BRIDGE | VERIFIED LINK` against the actual MCU.
- The COM below is verified, but Misc retains a Device CAN BIN, producing `INVALID - HOST APP required`.
- Successful connection and image compatibility are independent decisions.
- Before update, load the destination-matching App BIN according to [Download and operation overview](https://released.github.io/slide_simple_renesas_isp_tool/#downloads).


- Version, COM and size in the screenshot are operation examples.
- Local file and report paths are redacted; states and operation results are retained.
- Click operation screenshots to open their original size and inspect fields / messages.


[![COM connection and image destination checked separately](images/tool_operation/tool_connect_COM.jpg)](images/tool_operation/tool_connect_COM.jpg)
<!-- TOOL_CONNECT_MEDIA_END -->

### Five information cards

| Information card | Contents | Source |
| --- | --- | --- |
| HOST BRIDGE | Host MCU / COM / firmware / capabilities | Host Link |
| DEVICE TARGET | Device MCU / target / current mode | Device live INFO |
| BOOT CODE | Boot version / build / partitions | Live INFO |
| INSTALLED APP | Installed App version / build / size | Live INFO |
| LOADED APP BIN | File version / build / MCU / size / CRC | Offline BIN |

- The UI uses Windows system gray / white with bold group borders.
- Green indicates satisfied conditions, yellow waiting / policy guidance, and red errors or BLOCKED.
- Cards also provide text labels.
- Hover to read complete content.


- The main view retains 12 metadata fields.
- `BIN Details...` shows all 20 fields.
- Fields, normal / error messages and handling are maintained in [Field and status interpretation](#tool-ui-fields).
- It also distinguishes offline BIN from live device data and explains Device ISP / Misc / Reference display differences.


- Host connection is at the top, followed by BIN / device information.
- Below are peripheral settings, image loading / updating and Message Log.
- The footer shows progress and elapsed time; only Log history and dropdowns scroll.
- For data relationships between groups, see [UI groups](#tool-console-layout).
- Log [Auto scroll down](#tool-log-auto-scroll) defaults on and can be saved in INI.
- Changing interface reuses the image and log; live information is reacquired from the current connection.


### Wiring and interface parameters

| Item | Setting |
| --- | --- |
| PC ↔ host UART | Cross TX / RX, share ground; default 115200 |
| F24 MCU CAN host | CAN P10 TX／P11 RX／P12 STB<br>UART P15 TX／P16 RX |
| CAN bus | CAN H / L, common ground, termination at both ends and matching bitrate |
| F13 device EVB | X1 4MHz、CAN16MHz<br>TJA1050T VCC 5V、S LOW |
| F24 device Target Board | X1 4MHz, CAN40MHz<br>Follow that board's schematic for wiring |
| I2C | IICA0 P62 / P63<br>Example 100kHz, 7-bit0x20; select speed and address according to project / host capabilities<br>pull-up voltage follows slave specifications |
| UART／Xmodem | Bridge UART1 P74 TX / P75 RX; Device baud is separate from Host Baud<br>[Wiring and settings](serial-app-update.html#serial-update-requirements) |

- Measure termination resistance with power off.
- Match CAN analyzer settings to bus bitrate.
- An active node supplies ACK.


### Bridge Board Self Test

1. Probe Host, select CAN port and keep CAN stopped.
2. Select host-supported Classical CAN 250K / 500K / 1M; use the same analyzer rate.
3. Press `Start Bridge Board Self Test`<br>The adjacent `?` provides analyzer guidance.
4. Observe standard ID `0x123`, DLC8, `11 22 33 44 55 66 77 counter`.
5. Counter starts from 00 on each run, increments every second and wraps from FF to 00<br>Press Stop to finish.

This validates the host TX path. For Device reception / transmission, see [Custom Transfer communication validation](custom-transfer.html).

<a id="6-連線與錯誤資訊"></a>

## Connection and error information

| Symptom | Corresponding checks |
| --- | --- |
| Host Link timeout | COM, UART wiring, Host Baud and host firmware |
| Clock error | Crystal, SC and runtime clock |
| CAN bus error | transceiver power, STB, common ground, H / L, termination and bitrate / ACK |
| Request without response | device firmware, filter, ID and RX / TX paths |
| Metadata／CRC error | App project and loaded BIN |
| CRC MATCH but button disabled | prerequisite, live mode / layout and busy state |
| Misc update capability absent | Host live capability / Boot descriptor |

- The complete fault matrix covers replay, cancellation, disconnection, reset, power loss and Flash error.
- Each project records board results separately.
- CRC validates image integrity; detailed policies follow.


<!-- COMMON_IMAGE_POLICY_BEGIN -->
<a id="image-update-policy"></a>

## Update policy and communication rates

BIN metadata provides update destination, allowed interfaces, MCU identity and Boot contracts.
Version policy and password-confirmed maintenance operations are maintained in [force downgrade](https://released.github.io/slide_simple_renesas_isp_tool/#force-old-version).
The Tool compares these fields with the selected port and live device information.

| UI information | Source and purpose |
| --- | --- |
| Allowed Updates | App destination and allowed CAN / I2C / UART update list |
| Min Boot / IRQ ABI | Image minimum Boot version and fixed vector interface |
| MCU, version, partitions and CRC | Offline information from the loaded BIN |
| LIVE INFO | Information reported by the connected device |

- When interface and image policy differ, the Tool preserves original BIN information and shows BLOCKED.
- UI, worker and device Boot perform their respective validation independently.
- Changing port / address / rate requires discovery again.


For Metadata addresses and field formats, see [Device image reference](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).

<a id="三條通訊路徑的速度"></a>

### Communication paths and rates

| Path | Configuration source | Examples and adjustment |
| --- | --- | --- |
| PC ↔ MCU host Host Link | Tool Host Baud and host live capabilities | Power-on 115200, negotiable 460800 / 921600<br>Independent of device bus rate |
| Host ↔ CAN device | Device Boot / App driver, metadata and Tool CAN Mode / rate | Classical 500K<br>FD nominal500K / data2M, BRS<br>Options must match live capabilities and image |
| Host ↔ UART／Xmodem device | Boot / App UART divisors, metadata and Tool Device baud | Example 115200, 8-N-1<br>Select or enter baud; actual clock divisors and host capabilities must support it |
| Host ↔ I2C device | Slave address, Boot / App timing, metadata and Tool I2C settings | Example 7-bit0x20 / 100kHz<br>Do not shift address; select speed from host-advertised capabilities |
| PC ↔ host Boot self App update | Host Boot descriptor | Misc／UART115200 |

For required Device serial consistency, see [Communication settings and update requirements](serial-app-update.html#serial-update-requirements).

- After Host Link rate switching, host identity is reconfirmed.
- Until confirmed, the host returns to 115200 within 2 seconds.
- After confirmation, the connection keeps that rate.


- When changing Device to 250K / 1M, follow [Device CAN rate configuration](https://released.github.io/slide_boot_loader_for_RL78/#device-can-bitrate) to update driver timing and Boot / App rate contracts, then rebuild and install.
- Tool dropdowns configure host only, without changing device.


```mermaid
sequenceDiagram
    participant P as PC Tool
    participant H as MCU CAN host
    P->>H: 115200 Probe / Baud INFO
    P->>H: SET 460800 or 921600
    H-->>P: ACK transmitted at original rate
    Note over P,H: Switch Host Link rate
    P->>H: CONFIRM at new rate
    H-->>P: ACK / identity information
    Note over H: Return to 115200 if unconfirmed for 2 seconds
```

### Pre-update checking path

```mermaid
flowchart TD
    BIN["Read BIN metadata and CRC"] --> ROUTE{"Destination / interface match?"}
    ROUTE -->|No| STOP["Show BLOCKED; stop update"]
    ROUTE -->|Yes| LIVE["Check live device<br/>MCU, partitions, IRQ ABI and minimum Boot version"]
    LIVE --> META["Stage and validate complete metadata"]
    META --> VALID{"Validation passes?"}
    VALID -->|No| STOP
    VALID -->|Yes| WRITE["Update App; END validates Flash image"]
    WRITE --> BOOT["At restart, MCU device Boot<br/>validates image before starting App"]
```

CRC provides integrity checks. Image validation and board functional tests are recorded separately.
Device UART metadata `device_uart_baud` comes from Boot / App compile-time settings, independent of Host Baud.
<!-- COMMON_IMAGE_POLICY_END -->


<!-- REPORT_PREFLIGHT_BEGIN -->
<a id="更新前檢查摘要"></a>

<a id="tool-preflight"></a>

### Pre-update summary

Press `Preflight` in the shared image area to inspect missing conditions even without connection or BIN.
The summary uses current UI / session snapshots, sends no command and performs no erase / write.

| Scope | Summary content |
| --- | --- |
| Shared | Verified live Host, loaded BIN / CRC, destination and interface |
| CAN device | CAN Upgrade workflow, live Device / Boot, Host burst capability, selected mode / rate, App start, version policy and Metadata differences |
| Misc Host App | live Boot, Flash ready, fixed update UART rate, HOST BIN and board / partition / IRQ / minimum Boot contracts |
| I2C reference | Whether selected port / speed / address has been discovered and that adapter's read-only scope |

- The title shows unmet condition count.
- `MATCH` and `MISMATCH` use green / red; informational differences such as version use yellow `CHANGE`.
- `Compare Metadata` retains the full image / live field comparison.
- The summary does not save operation permission.
- At update start, UI, worker and Device still perform their live checks independently.
<!-- REPORT_PREFLIGHT_END -->


<!-- REPORT_COM_HINTS_BEGIN -->
<a id="com-拔插與裝置提示"></a>

<a id="tool-com-hints"></a>

### COM hotplug and device hints

- COM lists retain Windows friendly names, while communication uses canonical COM names only.
- After successful Probe, Tool may save that port and an available Windows PnP instance hint in local INI.
- This is a USB adapter selection hint, not MCU Host authentication, and does not assume every adapter has a unique serial number.


- After Windows device-list change notifications, Tool defers refresh until worker is idle and COM closed.
- If the old port disappears, belongs to a different Windows device or the same hint appears on another COM, log / status provide guidance.
- If the original selection disappears, no other port is selected automatically.
- Select explicitly, then run `Open + Probe Host`.
- For a duplicate hint or unavailable hint, explicit selection and actual Probe results decide.


- Hotplug notifications do not open other COM, close worker-owned connections, automatically reconnect or rewrite.
- PnP hint stays in local settings and is excluded from update reports.
- Review personal information before sharing settings, screenshots and log.
<!-- REPORT_COM_HINTS_END -->

---

[Previous: Downloads and firmware outputs](downloads.html) · [Guide home](index.html) · [Next: Fields, update confirmation and reports](status-and-reports.html)
