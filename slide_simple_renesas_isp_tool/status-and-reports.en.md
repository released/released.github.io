[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# Fields, update confirmation and reports

BIN / live data, status messages, progress, cancellation and HTML update reports.

- Startup BIN restoration and manual loading are offline file analysis.
- Afterward, footer progress returns to idle 0%; results remain in Loaded BIN / CRC / metadata cards and Log.
- This does not establish Host connection or completed firmware update.
- Actual operations confirm update completion separately.


<!-- UPDATE_EVIDENCE_BEGIN -->
<a id="update-confirmation"></a>

## Update confirmation, differences and reports

- The update flow records data writing separately from App execution.
- The Tool automatically confirms App after Device ISP update.
- Misc RUN still requires explicit user execution.
- [MD source](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.md) / [PDF (Traditional Chinese)](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.pdf) provide offline explanations and test tables.


| Operation | Success conditions | If unconfirmed |
| --- | --- | --- |
| CAN Start Device Update | metadata, START, all blocks and END CRC pass<br>Receive APP_READY on the same CAN bus, then obtain live INFO matching loaded BIN version / build / actual size | Show END completed but App unconfirmed<br>No automatic rewrite |
| UART／Xmodem／I2C Start Device Update | Full image CRC passes<br>Obtain APP_READY and live INFO after restart; compare installed metadata with the loaded image | Retain the known written result<br>No automatic rewrite while confirmation remains incomplete |
| Misc Update HOST APP | Full image CRC, valid marker and 256-byte metadata readback pass | Remain in Boot; show stage and reason |
| Misc Run Validated Bridge App | Send RUN once<br>Tool reconnects on the same COM at 115200 and checks matching board ID, APP mode, full metadata, version / build / size | Show RUN unconfirmed<br>No repeated RUN or automatic erase / write |
| Compare Metadata | Open Loaded image / Live device differences | Do not fill unavailable live information from BIN as live data |
| Verify Installed | CAN device remains in Boot without an update session<br>Recalculate installed image CRC and compare the trailing CRC | Report metadata / CRC / state error without erase / write |

Reconnection has time and attempt bounds and can be ended with Cancel.
CAN confirmation reuses the current Host Link and CAN route, without rescanning other COM ports.
Version summaries and health replies come from running firmware; they are neither signatures nor certification of functional completeness.

<a id="update-completion"></a>

### Completion guidance and next steps

- Percentages indicate progress within measurable phases.
- While awaiting replies or App restart, show an animated wait bar and `waiting...`.
- After full update conditions pass, the Tool shows one completion dialog and retains `[COMPLETE]` plus next steps in the status bar and shared image area.
- Starting another operation, switching TAB or loading a file returns the UI to current-operation prerequisite checks.
- Past results remain available in Log and reports.
- After disconnecting, an explicit `Open + Probe Host` resets progress and stage labels.
- It does not retain the previous 100%.
- State updates within the same connection do not clear active progress.
- Report buttons expose outputs saved for this operation; see [Update reports](#update-html-report).


| Operation result | UI guidance | Next step |
| --- | --- | --- |
| CAN device update and App startup confirmed | `Device App update complete`<br>CRC / App confirmed, Host CAN stopped and COM retained | Check App code and board functions<br>Discover Target again before another update |
| App confirmed and CAN stopped, but Host error counters increased this run | `Device App updated / Host counter warning`<br>Yellow `[COMPLETE / WARNING]` | Update successful<br>Inspect report counter deltas and detailed trace; do not rewrite App to clear warnings |
| App startup confirmed but Host CAN STOP unconfirmed | `Device App updated / CAN stop not confirmed`<br>Yellow `[COMPLETE / WARNING]` | Update succeeded; CAN may remain active<br>Inspect Shared Log and clean up with Disconnect / Close COM before interface changes; do not rewrite App for a stop warning |
| Misc Host App writing and validation pass | `Host App update complete - RUN required`<br>Host remains in Boot | Press `Run Validated Bridge App`<br>If unavailable, Read Bridge Update Info / Probe Host first |
| Misc explicit RUN and reconnection confirmation pass | `Host App startup confirmed`<br>Same COM, board and installed image verified | Check Host App or switch to a device interface |
| END completed, but App unconfirmed, operation failed or canceled | Retain original error / cancellation result<br>No update-success dialog | Check stage, Log and report<br>No automatic rewrite or repeated RUN |

- CAN stops only after APP_READY and live INFO checks, not at Transfer 100% or END ACK.
- This stops the Host CAN controller, without closing COM, cutting device power or stopping App execution.
- After stopping, clear the current live target snapshot.
- Cards reacquire information on the next Discover; the status area retains completion results.


- Both normal cleanup and post-App-confirmation cleanup require a CAN STOP reply as evidence of stopping.
- If `CAN stop is not confirmed` appears, CAN may still be active; update, Enter Boot and interface switching remain disabled.
- Use `Close COM`, then explicitly `Open + Probe Host`.
- After checking Host identity, Tool confirms CAN stopped, then Discover again.
- This retains Host power and Device Flash without repeating erase, END or RUN.


- If UART / I2C ABORT is unconfirmed, Tool retains unconfirmed bus cleanup, disabling device operations, interface switching and Misc update.
- Next: `Close COM` → `Open + Probe Host` → `Discover Target`.
- Reopening must confirm ABORT replies for supported interfaces and CAN STOP.
- This state is separate from App update results: when App is confirmed, unconfirmed cleanup does not imply rewriting.


App startup confirmation covers required initialization and image identity; application functions can be checked separately.

#### Discover Target and Enter Boot

- `Discover Target` is read-only and works in Boot or an App supporting the update protocol, not only devices without an installed App.
- `Enter Boot` explicitly switches a discovered App to Boot.
- After discovering Boot, another ENTER is unnecessary.


| Current device state | UI guidance | Operation order |
| --- | --- | --- |
| Host Probe not yet performed | `Next: Open + Probe Host, then Discover Target.` | Probe → Discover |
| Probe complete, Discover not yet performed | `Next: Discover Target (available in Boot or App mode).` | Discover → continue according to reported mode |
| Discover reports Boot | `Boot mode detected. Enter Boot is not needed` | Check BIN / requirements → Start Device Update<br>Use actual mode regardless of installed App presence |
| Discover reports App | Bold black `Next: Enter Boot.` | Discover → Enter Boot → check BIN / requirements → Start Device Update<br>Return to normal guidance after entering Boot or while busy |

- Each App implements its own App INFO / ENTER replies.
- If a custom App lacks the update protocol, use the project's reset / recovery mechanism to remain in Boot, then Discover.
- The Tool does not infer Boot entry from a missing reply.
- For full operation entry, see [MCU CAN device update](https://released.github.io/slide_simple_renesas_isp_tool/#mcu-can-device).


<a id="tool-ui-fields"></a>

<a id="app-restart-confirmation"></a>

### Restart waits and App confirmation

<a id="uart0-local-reset"></a>

#### UART0 local reset

- F13 Classical, F24 Classical / CAN FD and RH850 Classical / CAN FD Custom Transfer and App support UART0 `z` / `Z` normal MCU reset.
- UART0 uses 115200, 8-N-1<br>Connect Terminal TX to Device UART0 RX and share ground. A one-way Device TX Log wire cannot send this command.
- Reception and reset run in the main loop. App restart follows original Boot / App validation<br>Tool Enter Boot is independent of this local reset.
- Boot retains its original controls during update<br>Completion still requires live App confirmation; UART0 text does not replace it.

- After END CRC passes, the Tool schedules a 1–6 second restart wait using the new App BIN size and measured END CRC duration, then starts read-only APP_READY queries.
- During the wait, it sends no CAN requests, switches no COM and does not repeat END.
- Cancel can still end confirmation.
- This wait stays within the existing 12-second probe deadline; later not-ready probes are at least 100 ms apart.
- Each transaction retains its own timeout bound.
- The wait does not guarantee a maximum startup time for every App.


- Size estimate S: divide App BIN bytes by 1024, round up and multiply by 8 ms.
- Post-update wait is `max(S, END CRC ms) + 500 ms`, limited to 1000–6000 ms.
- 8 ms per KiB is a conservative scheduling baseline for existing examples.
- A slower measured END CRC can increase the wait; this is not an MCU performance specification.


- After `Enter Boot`, estimate `2 × S + 500 ms` from the currently installed App size in live INFO, also limited to 1–6 seconds.
- This reserves two validation passes and does not use the incoming new BIN size.
- Use 6 seconds when installed size is unknown.
- Both waits check Cancel in slices of at most 20 ms.


- For example, assuming END CRC takes no longer than S: 120 KiB waits 1460 ms after update and 2420 ms after Enter Boot.
- For 247 KiB, these are 2476 ms and 4452 ms.
- Actual values are recorded in Log and reports.


For scheduling definitions, see [Wait timing source](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/app_confirmation_timing.h).
This changes neither CAN / UART transaction timeouts, retry counts nor Device CRC / startup checks, and does not hide communication counters.

`phases_ms.app_confirmation` includes restart waiting and App confirmation duration.
`app_reset_quiet_ms` and `app_health_probes` under `details` record configured wait and actual health-probe count.
On timeout, cancellation or live mismatch, retain the fact that END passed and do not automatically rewrite the image.

### Writing and startup confirmation flow

```mermaid
flowchart TD
    A["Validate BIN / live; 1 Metadata and 2 START"] --> B["3 Transfer: block validation and writes"]
    B --> E{"4 END: full CRC passes?"}
    E -->|Yes| W["5 device reset / Boot handoff to App; Tool restart wait"]
    W --> H{"APP_READY and live INFO match?"}
    H -->|Yes| SC["App confirmed; assess completion outcome"]
    H -->|Timeout or mismatch| NO["END passed / App unconfirmed; save result without automatic rewrite"]
    W -->|Cancel| NO
    A -->|Cancellation or error| C["Stop update / cleanup; save result"]
    B -->|Cancellation or error| C
    E -->|No| C
```

### Completion and counter assessment flow

```mermaid
flowchart TD
    A["App confirmed; request Host CAN stop"] --> CS{"CAN STOP confirmed?"}
    CS -->|Yes| CT{"Host error counters increased this run?"}
    CT -->|No increase observed| OK["Completion guidance; retain counter comparison scope"]
    CT -->|Yes| HW["Complete / counter warning; retain deltas and trace"]
    CS -->|No| CW["Complete / CAN stop unconfirmed; retain CAN state"]
    OK --> R["Retain Host COM; save report; check App"]
    HW --> R
    CW --> R
```

### Tool field and status interpretation

- UI information comprises offline BIN, connected device and current-operation settings.
- `UPDATE BIN | OFFLINE` and most shared-image fields come from files, not proof of matching installed board content.
- `Installed Rule (LIVE)` comes from the discovered device.
- Do not fill missing live information from BIN.
- For five-card positions and sources, see [Main window](https://released.github.io/slide_simple_renesas_isp_tool/#tool-operation).


<a id="tool-console-layout"></a>

#### UI groups and data relationships

- The UI uses Windows system gray, white data fields and bold group borders.
- Titles, matching border colors and `OFFLINE` / `LIVE` labels distinguish information sources.
- Green, yellow and red still indicate assessment results.


| Source identity | Matching-color areas | Data source |
| --- | --- | --- |
| Blue-gray | HOST BRIDGE | bridge identity / capabilities read by Probe |
| Teal | DEVICE TARGET、DEVICE BOOT、DEVICE APP | Selected device live INFO<br>Three cards belong to the same device |
| Beige | Second-row UPDATE BIN and three BIN groups on the right | Loaded-file metadata / CRC, without establishing a device write |

- Misc live cards belong to the bridge and use Host blue-gray identification.
- `Installed Rule (LIVE)` has an explicit LIVE label as a device-sourced policy among the lower fields.
- Other BIN fields primarily come from file parsing.
- Source colors do not indicate success or failure.
- Red error backgrounds and status sidebars remain, keeping source identity separate from validation results.


| Group | Position and purpose | Data relationship |
| --- | --- | --- |
| 1. Host Connection | Top<br>COM, Host Baud, Probe, Close, Reset and Cancel | PC ↔ bridge connection<br>Probe first to obtain Host identity and peripheral capabilities |
| 2. Live Status & Update BIN | First row: Host / Device / Boot / App live information<br>Second row: Loaded BIN and compact metadata | Live board replies and loaded files are checked independently |
| 3. Interface & Target | Lower left<br>CAN / I2C / UART / Xmodem / Misc, port, rate, ID / address and discovery | Determines communication path and current target<br>TAB covers only this group |
| 4. Image & Update | Lower center<br>Load BIN, App Start, Compare Metadata, Preflight and update | After loading, group 2 shows parsing results<br>Prerequisites and post-completion next steps appear here |
| 5. Logs & Reports | Lower right<br>Messages, file recording, reports, detailed trace and auto-scroll | Records operations<br>Pause following new messages to read history |

Main-window information responsibilities:

- Identity cards show Host, Device, Boot, installed App and offline BIN<br>Source labels remain; cards do not repeat operation tutorials.
- The status bar shows connection or operation results<br>Image & Update shows the main blocker and next step. View all requirements in `Preflight`; worker still revalidates before writing.
- Custom Transfer uses `Discover Test Target` and `Transfer Test`<br>No BIN or Flash write is required. Update buttons are hidden; offline BIN viewing remains available.
- I2C / UART main view retains data port, diagnostic UART0, ground and voltage conditions. `Connection Details...` provides MCU example pins and address / rate requirements<br>Read-only, opens no COM and is disabled while busy.
- `New App Rule` is the version rule after installing the BIN<br>`Installed Rule (LIVE)` is the rule controlled by the currently valid App.
- Completion guidance shows the next action<br>The status bar retains CRC, App startup and communication cleanup results. Keep explicit warnings for unconfirmed App or unknown cleanup; repeated updates do not resolve unknown outcomes.

| Second-row group | Main-view fields |
| --- | --- |
| BIN validation / layout | CRC Result、Metadata Status、App Range、Image / Capacity |
| BIN update contract | Interface / Rate、Routing / IDs、Allowed Updates、Protocol / Format |
| Compatibility / version rules | Min Boot / IRQ ABI、New App Rule、Installed Rule (LIVE)、Flash / Boot |

- Loaded BIN card provides MCU, version, build and file size.
- `BIN Details...` below opens a read-only window with all 20 fields, full path and current Workflow checks.
- The card uses a four-line summary.
- Long single-line or additional content uses ellipses; hover to view the full text.
- Includes Calculated / Stored CRC, Target, Minimum / Erase and other details.
- No connection is needed, and a BIN incompatible with the current route can still be inspected.
- `Installed Rule (LIVE)` remains explicitly device-sourced; offline BIN never fills live data.
- Details opening is disabled during operations, without interrupting worker or sending commands.


- [Field reference](#tool-ui-metadata) explains each field.
- Hover over long main-view values to read their full text.
- Use Compare Metadata / Preflight for live differences and operation conditions respectively.
- The main window has no vertical scrollbar; only Log history and dropdowns scroll.
- Minimum window height adjusts to font dimensions.


<a id="tool-log-auto-scroll"></a>

#### Message Log auto-scroll

`Auto scroll down` is in the Message Log controls, checked by default and configured separately from `Detailed trace (slower)`.

| Setting | When new messages arrive | Reading behavior |
| --- | --- | --- |
| Checked | Show the bottom after each append | Follow latest messages<br>Rechecking also immediately returns to the bottom |
| Unchecked | Append normally while preserving scroll position and selected text | Scroll upward to read or copy<br>New messages do not move the viewport |

Settings are stored in `FirmwareUpgradeTool.ini` beside the EXE and reused when restarting Tool:

```ini
[ui]
log_auto_scroll=1
```

- `1` follows; `0` pauses following.
- If absent, this setting defaults on.
- This option controls only the view, without stopping communication, canceling operations or affecting enabled file Log recording.
- `Detailed trace` controls message detail volume.
- `Start Log` / `Stop Log` control file recording; all three functions are independent.


- Each `Start Log` creates a separate UTF-8 file; rapid stop / restart does not overwrite the previous Log.
- If conversion, writing or saving fails, Tool stops file recording and shows the reason and path in Message Log.
- Onscreen messages and communication can continue.
- `Export Summary` reports success only after writing and file closing succeed.



<a id="tool-image-loading"></a>

#### Tool startup and existing window

- One Tool is retained per Windows session; renamed, moved and Debug / Release EXE copies share the same identity.
- A second launch attempts to activate the existing window, preserving current image, update and dialogs.
- Startup waiting or notification timeout stops explicitly without opening a second operation window.


#### BIN loading and checks

- `Load Update Image` and startup restoration read, parse and check CRC in the background, displaying an animated `Load BIN / inspect image` wait bar.
- After completion, cards show the content actually read.
- Use `BIN Details` for full offline fields.
- `Cancel` remains available during loading.
- After cancellation or read failure, update remains disabled; select a file again to continue.


- Tool loading is limited to 16 MiB; larger files are rejected before allocating image memory.
- Actual update capacity still follows BIN and Device Flash layout contracts.
- Interface or App Start changes reassess the offline data's applicability.
- At update start, worker and Device still validate image and live information independently.
- PC preflight checks App entry and vector destinations for known RL78 / RH850 IRQ ABI.
- RH850 additionally checks EBASE / 512-entry INTBP.
- A BIN with valid CRC but invalid vector structure is rejected before START.
- Unknown CAN IRQ ABI retains extensibility but must still match live Boot contracts and pass device validation.
- This does not mean PC understands that ABI vector structure.


#### Connection, interface and load fields

| Field / action | Purpose | Normal display / selection | Mismatch interpretation and handling |
| --- | --- | --- | --- |
| COM／Open + Probe Host | Select PC-to-bridge connection and read Host identity / capabilities | `COM6: USB Serial Port (COM6)`<br>After Probe, HOST BRIDGE shows `VERIFIED LINK` | friendly name is not MCU identity<br>If unverified or timed out, check COM, power, occupying programs and Host Baud first |
| Host Baud | PC-to-Host-Link UART rate | `115200`, `460800`, `921600`, negotiated according to Host capabilities | Not CAN bitrate or device update UART<br>Misc updates use fixed `115200`; see [Communication rates](https://released.github.io/slide_simple_renesas_isp_tool/#image-update-policy) |
| Bridge port | Use peripheral port actually reported by Host | Select a listed port after Probe | `N/A - Probe bridge first` means capabilities are unavailable, not a port inferred from MCU model |
| CAN Mode／Nominal／Data | Current CAN mode, arbitration and data rates | `Classical CAN`／`500K`／`N/A` | Classical Data `N/A` is normal<br>Mode and rates must match Host, BIN and device; Tool changes do not alter compiled device Boot settings |
| RX Filter／ID／Mask | Host reply receive filter | `Metadata/default` or a custom filter matching the reply ID | A wrong receive ID may cause timeout<br>Custom mask must be nonzero. This receive filter does not rewrite BIN request / response ID |
| Workflow | Select update or communication test | Use `CAN Upgrade` for updates<br>Use `Custom Transfer` for communication validation | Transfer uses no update BIN and provides no Boot / App metadata<br>See [Custom Transfer](https://released.github.io/slide_simple_renesas_isp_tool/#custom-transfer) |
| Load Update Image／Update image | Read a file and display its actual path | CAN loads `_update.bin`<br>Misc loads `_bridge_update.bin` | The path helps identify the selection, but filename is not validation<br>HEX, MOT, unpackaged BIN or another role's image cannot be used by renaming the extension |
| App Start Override | Additional CAN update start consistency check | `Auto` uses the BIN metadata start | A manual value must match BIN start<br>Does not relocate the image, rebuild vectors or rewrite metadata. Unavailable in Misc |

<a id="tool-ui-status"></a>

#### Status text and colors

- Each color applies only to that field's assessment scope.
- Ordinary numeric fields are not individually compared against live values and colored red.
- Use `Compare Metadata`, `Preflight` and prerequisite for actual differences and unmet requirements.


| Display text / location | Color | Meaning | Next reference |
| --- | --- | --- | --- |
| `VALID`／Metadata Status | Green | CAN image format, fields and layout checks pass<br>Does not guarantee matching CRC or live device compatibility | Also inspect CRC Result, Allowed Updates and Preflight<br>For Misc scope, see [Interface differences](#tool-ui-adapters) |
| `INVALID (see log)`／Metadata Status | Red | CAN metadata violates the image contract<br>Some fields remain `N/A` | Original reason in Shared Log<br>Do not treat undisplayed values as zero |
| `MATCH`／CRC Result | Green | Calculated value matches stored file value | metadata and live device still need checking<br>CRC is not source authentication |
| `MISMATCH`／CRC Result | Red | Calculated and stored values differ | Check truncation, post-packaging edits or a non-update output<br>Rebuild and package again |
| `UNAVAILABLE`／CRC Result | Red | CAN file is too short to read trailing CRC32 | Check file and size; do not update |
| `N/A` / information fields | Gray / neutral | No data, parsing unavailable or operation not applicable | Interpret according to field source<br>Neither zero nor a passed check |
| `N/A - not verified`／HOST BRIDGE<br>`N/A - not discovered`／DEVICE TARGET | Waiting / neutral | Host Probe or device discovery incomplete | Probe first, then discover according to Workflow<br>Loaded BIN MCU does not replace live identity |
| `BOOTLOADER MODE`／`APPLICATION MODE`／DEVICE TARGET | When live information exists, display its state | Current device-reported Boot or App mode | Boot and other update requirements still apply<br>Mode alone does not establish Flash CRC validation |
| `N/A - not installed`／INSTALLED APP | Yellow | Device reports no valid installed App | Distinct from `N/A` before discovery<br>Loading offline BIN does not change it |
| `ENABLED \| same / newer` / version policy | Yellow | Same-or-newer restriction enabled; policy guidance rather than an error | Distinguish BIN from Installed<br>See [Version maintenance](#force-old-version) |
| `DISABLED \| any version` / version policy | Green | No version-order restriction | CRC, MCU, partitions, interface and IRQ checks still apply |
| `RECOVERY \| no valid App`／Installed Policy | Gray / neutral | live device reports no valid App version policy | Follow image / device validation<br>No independently retained minimum version floor |
| `WRONG ROUTE` / loaded image card | Red | Loaded role or allowed interface differs from current TAB | Select correct TAB / image<br>Switching TAB does not convert file format |
| `Ready:`／prerequisite | Green | Current operation prerequisites are met | Operation may start<br>Not an already completed update |
| `[COMPLETE]` / status and shared image area | Green<br>Yellow warning if CAN stop remains unconfirmed | Update / startup checks complete; retain this result and next step | Follow [Completion guidance](#update-completion) to check App or explicitly RUN<br>Needing Boot for the next update does not mean this run failed |
| `Missing:` / prerequisite or disabled button | Yellow<br>May be red for incompatibility | Missing connection, Boot mode, image, capability or another condition<br>Buttons are also disabled while busy | Read that area's text first, then Preflight<br>Not necessarily a BIN error |
| `[BLOCKED] Selected CAN mode/bitrate...` / prerequisite area | Bold black text, error background and border | Loaded BIN does not support selected CAN mode or rate | Follow `Match Interface / Rate` to check `Interface / Rate`, Device Boot and CAN settings<br>Discover / Enter Boot next steps appear only after compatibility |
| `CAN stop is not confirmed` | Bold action guidance | Host CAN stop result unconfirmed | Close COM → Open + Probe Host → Discover<br>No interface switching or updates until confirmed |
| `Host returned I2C_NACK / I2C_ARBITRATION_LOST / I2C_BUS_ERROR` | Error | Host returned an I2C transaction result | Check selected port, 7-bit address, SCL speed, pull-up and Device power<br>Retain original error and Log |
| `Next: Enter Boot.` / prerequisite area | Bold black text with waiting background | Discover confirmed App mode and Enter Boot is available | Enter Boot first, then Start Device Update according to BIN / requirements<br>BIN mode / rate mismatches take priority in blocker guidance |

- `Allowed Updates` and `Min Boot / IRQ ABI` backgrounds currently indicate whether image role / allowed interfaces match the selected TAB.
- Green in both fields does not establish a successful live Boot version or IRQ ABI comparison.
- For actual contract comparison, see [Metadata differences](#tool-metadata-comparison).
- Status `[WORKING]` indicates an active operation; `[ERROR]` / red indicates an original error available again through `Error Details`.


<a id="tool-ui-metadata"></a>

#### BIN Details: 20-field reference

Values below illustrate interpretation and are not fixed for every MCU project.
Example CAN device BIN: `8192` bytes, image start `0x00002000`, final byte at `0x00003FFF`.
CRC example `0x12345678` only illustrates equality between two fields; it is not a measured checksum for this example.

##### File and integrity

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| BIN Size | Actual loaded file length, including vectors, metadata, code and trailing CRC | `8192 bytes (0x00002000)` | Must match packaging and metadata image size<br>Not code size alone |
| Calculated CRC32 | Tool calculates CRC32 over file content preceding the final 4 bytes | `0x12345678` | Excludes stored trailing CRC32<br>Compare with Stored CRC32; not a board Flash readback |
| Stored CRC32 | little-endian CRC32 in the final 4 file bytes | `0x12345678` | Generated by packaging<br>Repackage after BIN edits rather than manually inserting an arbitrary matching number |
| CRC Result | Comparison of the two values above | `MATCH` | `MISMATCH` rejects update<br>`MATCH` only establishes matching file checksum, not suitability for the connected device |
| Metadata Status | Offline image contract check result | `VALID` | Device ISP, Misc and Reference have different boundaries<br>`VALID` still requires destination and live compatibility checks |

##### Identity and format

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| MCU | MCU family / part declared by BIN | `RL78/F13 / R5F10BMG` | Separate from DEVICE TARGET live identity<br>On mismatch, check selected project and target board |
| App Version | BIN App major.minor.patch | `1.2.3` | Used in version-policy comparison<br>Not current board or Boot version |
| Build | BIN build identifier | `20260101` | Date is a project convention<br>build magnitude does not determine downgrade permission |
| Target | target ID declared by BIN | `0x0000F13B` | Must match the device contract<br>Editing ID alone does not make another MCU program usable |
| Protocol / Format | Update protocol ID.version / image format / checksum type | `1.5 / 6 / CRC32` | `1.5` combines protocol ID and version, rather than App version or CAN port<br>On mismatch, check project configuration and packaging |

##### Image range and Flash layout

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| App Range | Whole-image start / final byte address | `0x00002000 / 0x00003FFF` | End address is start + image size - 1, including trailing CRC<br>Not the C entry point or end of the entire available partition |
| Image / Capacity | Current image size / available App image capacity | `8192 / 121856 B` | The former must not exceed the latter<br>Capacity is not remaining space; equality is unnecessary |
| Flash / Boot | MCU code Flash size / Boot reservation size | `131072 / 8192 B` | From project contract, not current Boot consumption<br>Must match live layout |
| Minimum / Erase | Minimum complete image length / Flash erase unit | `516 / 1024 B` | Minimum length includes vectors, metadata and CRC<br>Erase is neither CAN data block size nor total erased amount |

##### Update interface, compatibility and version policy

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| Interface / Rate | Update interface and rate declared by BIN | `Classical; 500K / N/A` | Not current dropdown settings or Host Baud<br>Classical data rate is inapplicable; Misc shows its update UART |
| Routing / IDs | BIN ID format and request / response ID | `STD 0x00000700 / 0x00000701` | CAN shows request / response ID<br>UART shows bridge data channel<br>I2C shows 7-bit address; all require live contract checks |
| Allowed Updates | BIN role and allowed update interfaces | `DEVICE APP \| CAN` | Switching CAN BIN to I2C / Misc does not make it updatable<br>On incompatibility, check destination and compiled contract first |
| Min Boot / IRQ ABI | BIN minimum Boot version / IRQ interface identifier | `1.0.0 / 0x31563146` | live Boot must meet minimum version, with matching IRQ ABI<br>App and Boot versions need not equal; values and colors do not replace live comparison |
| New App Rule | Version-order policy adopted after successfully installing this BIN | `ENABLED \| same / newer` or `DISABLED \| any version` | Does not decide downgrade permission for this update<br>The currently valid App Installed Rule (LIVE) decides |
| Installed Rule (LIVE) | Current valid App policy reported by live device | `ENABLED \| same / newer`<br>Before discovery: `Discover Target required` | Normal updates follow this rule<br>`RECOVERY \| no valid App` and `N/A` do not establish a disabled policy |

- For field editing and generation, see [App configuration and build](https://released.github.io/slide_boot_loader_for_RL78/#device-app-config).
- For each byte offset / Flash address and code, see [Metadata address reference](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).
- This section interprets the UI only.
- Changing display text or filenames does not change project contracts.


<a id="tool-ui-adapters"></a>

<a id="can-misc-與-i2c-的顯示差異"></a>

#### Update interfaces and image formats

- The shared UI displays information according to the detected image format.
- Even on a wrong TAB, file identity may be parsed before update policy rejects the route.


| Operation scope | Format and normal display | Validation scope and inapplicable fields |
| --- | --- | --- |
| CAN device update | CAN device manifest<br>CRC32<br>`DEVICE APP \| CAN` | `Metadata Status = VALID` and `CRC Result = MATCH` are assessed separately<br>Even after both pass, check live identity, partitions, rate, IRQ and version policy |
| UART ISP / Xmodem update | Device image format6 / CRC32<br>`DEVICE APP \| UART`<br>UART baud and data channel | protocol distinguishes UART from Xmodem<br>Compare Device baud, live identity, layout, IRQ and version policy<br>Host Baud is not Device baud |
| I2C ISP update | Device image format6 / CRC32<br>`DEVICE APP \| I2C`<br>kHz and 7-bit address | Compare Slave address, rate, live identity and image contracts<br>Distinct from the Reference raw BIN / CRC16 flow below |
| Misc Host App update | BUR1<br>`Bridge UART contract3 / BUR1`<br>`UART / 115200`<br>`PC -> HOST BRIDGE` | `VALID` includes BUR1 format, layout, file length and CRC checks. `INVALID - HOST APP required` can also indicate length / CRC errors; inspect log. Unrecognized BUR1 may leave CRC as `N/A`<br>Both version-policy fields remain empty; `N/A` does not mean disabled |
| I2C reference raw BIN inspection | `RAW BIN - no manifest`<br>Fields are `Calculated CRC16` / `Stored CRC16`<br>May show `MATCH (G16 reference)` | Without manifest, infer no MCU, version or App start from raw BIN and do not fill offline fields from live data. Matching CRC16 does not enable erase / write<br>Currently a read-only reference workflow |

- I2C reference uses CRC16/XMODEM with initial 0, excluding the final 4 file bytes.
- Stored CRC16 occupies two bytes starting 4 bytes before file end, in little-endian order.
- This scope differs from Device ISP / Misc trailing CRC32; `MATCH` cannot be interpreted interchangeably.
- For Misc update and explicit RUN, see [Host App update](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware).


#### Common combinations and original messages

| UI combination / original log text | Meaning | Checks |
| --- | --- | --- |
| `VALID` + `MISMATCH` | CAN metadata passes, file checksum differs | Obtain or package BIN again<br>No update |
| `MATCH` + `INVALID (see log)` | checksum matches, image contract fails | File type, metadata layout and log reason<br>CRC does not replace format checks |
| `VALID` + `MATCH`, update still disabled | Offline file checks pass, but live requirements or compatibility differences may remain | [Preflight](#tool-preflight), [Metadata differences](#tool-metadata-comparison) and prerequisite text |
| `BIN does not support the selected CAN mode.` | BIN allowed mode differs from Tool selection<br>For example, CAN FD BIN with Classical CAN | Follow `Match Interface / Rate`, check BIN `Interface / Rate` and load a BIN matching Device Boot and CAN Mode<br>No Discover guidance follows in this state |
| `Selected CAN bitrate is not supported by the image.` | BIN allowed nominal / data bitrate differs from options | Check BIN `Interface / Rate`, Device Boot settings and selected rate<br>Tool settings do not change Device Boot rate |
| `App Start Override does not match image metadata (...)` | Manual start differs from BIN<br>Actual addresses appear in parentheses | Return to `Auto` or use a project-matching value<br>Do not relocate BIN through this field |
| `Device image metadata magic is invalid (CAN or ISP required).` | Image identifier mismatch | Check for the correct packaged output rather than HEX, raw BIN or another role's image |
| `Image update policy is missing, malformed or unsupported.` | Update role / interface policy parsing fails | App / project header, generation flow and packaged output |
| `Firmware image length does not match its metadata.` | File size differs from declared size, or violates minimum length / 4-byte alignment | Check truncation, wrong output, incorrect minimum length or data appended after packaging |
| `Reserved metadata extension bytes must be 0xFF for this image format.` | Reserved bytes differ from required `0xFF` | metadata generation settings<br>Do not insert custom data into reserved regions |
| `Firmware CRC32 trailer does not match the calculated CRC32.` | Trailing CRC32 mismatch | Rebuild / package without directly editing the produced BIN |

For full update decisions and data transfer, see [CAN update walkthrough](https://released.github.io/slide_simple_renesas_isp_tool/#can-update-walkthrough).
For communication and device reply error categories, see [Error information](#tool-error-guidance).
UI field implementations:

- [CAN image display](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_image.cpp)
- [Status colors](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_status.cpp)
- [Misc](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_misc.cpp)
- [I2C](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_i2c_image.cpp)

### Differences and phased progress

<a id="force-old-version"></a>

#### Version policy and force upgrade old version firmware

- Version policy has one configuration source: metadata in the currently valid MCU App.
- Tool `Installed Policy` shows the current policy; `New App Rule` shows settings adopted after successful update.
- There is no separate persistent switch.


| Installed App version control | Older BIN | Same-version BIN | Newer BIN |
| --- | --- | --- | --- |
| `0`, disable (default) | Allowed | Allowed | Allowed |
| `1`，enable | Rejected by normal update | Allowed | Allowed |

- Comparison uses App major / minor / patch, not build date or Boot version.
- Even an older BIN setting disable must first satisfy current policy.
- New policy takes effect only after successful update.
- For field editing and address, see [Device App settings](https://released.github.io/slide_boot_loader_for_RL78/#device-app-config).


For an intentional downgrade:

1. Select project-matching CAN Upgrade, UART ISP, XMODEM-CRC or I2C ISP and load the target App BIN<br>Probe host, Discover device and Enter Boot.
2. Check current and target versions. If normal update is blocked by version policy, click `force upgrade old version firmware`.
3. Enter **3036** in the password dialog. Input is masked and not saved in INI or log<br>Cancel or an incorrect password leaves the update unstarted.
4. Confirm current / target version, file, range and CRC again<br>Yes permits only this update.
5. Wait for END and App confirmed; retain the automatic report<br>The report records `force_old_version`, previous version and policy, without the password.

- Worker rereads live device before sending.
- If installed version differs from confirmation, stop and confirm again.
- Boot `FORCE_START 0E` bypasses only that START version comparison; metadata, target, interface, IRQ ABI, minimum Boot, partitions, size and CRC checks remain.
- No unlock state is saved in Boot, Tool or INI.
- The next operation uses normal policy; retries remain within the same update transaction.


- `3036` is a public maintenance confirmation code reducing accidental operation, not authentication.
- CAN requests have no signature or authentication.
- This feature is not a security barrier against intentional firmware modification.
- No independent minimum version is retained.
- If interrupted updating invalidates App, Boot recovery no longer retains the previous version restriction and may update after revalidating the image.


<a id="tool-metadata-comparison"></a>

#### Metadata differences

- Compare Metadata in the shared image area checks Loaded image against Live device for the current Device ISP or Misc workflow.
- The table contains Field, Loaded image, Live device and Check.
- Colors are accompanied by text.


| Check | Color | Meaning |
| --- | --- | --- |
| MATCH | Green | Values match, or meet minimum Boot / allowed-interface conditions |
| CHANGE | Yellow | Incoming version, build or size differs<br>An informational difference, not incompatibility |
| MISMATCH | Red | Identity, partitions, IRQ ABI, interface or another contract differs<br>Update prohibited |

- The footer shows the current phase.
- Transfer percentages use acknowledged blocks; other waiting phases use an animated bar.
- CAN phases: Metadata / START / Transfer / END CRC / Confirm App.
- Misc phases: Metadata / BEGIN / Transfer / CRC-readback.


| UI phase | Progress display | Result currently awaited |
| --- | --- | --- |
| Metadata／START／END CRC | `waiting...` and animated wait bar | Acknowledgment for the corresponding command |
| Transfer | 0～100% | Acknowledged data blocks<br>100% means data transfer complete |
| App restart | `waiting...` and animated wait bar | Restart period without CAN queries, scheduled from image size and END duration |
| Check APP_READY | `waiting...` and animated wait bar | App readiness reply |
| Verify running App | `waiting...` and animated wait bar | Running App identity, version, build, size and other data |
| Completion result | 100% and completion dialog | Show results according to [Completion conditions](#update-confirmation) |

- The animation means Tool is still handling that phase, not an MCU-reported validation percentage.
- Cancel remains available.
- Failure or cancellation stops the animation and retains that result.
- FLASH erase time is included in its block / BEGIN transaction, not separately reported as precise hardware erase time from an estimate.


- Cancel and Close COM are separate.
- Cancel stops worker at transaction boundaries and attempts ABORT / necessary bus cleanup without requiring additional COM disconnection.
- Close COM disconnects after cleanup.
- Cancellation persists through internal cleanup and reconnection.
- Necessary cleanup can finish without consuming the user's cancellation request.
- Only a new explicit operation starts fresh cancellation state.
- If an operation is reconnecting, cancellation may occur before a new COM connection exists.
- A PC button cannot immediately retract a Flash operation already sent.
- Canceling confirmation after END does not restore the image.


### Automatic reports and Host diagnostics

<a id="update-html-report"></a>

- After CAN, UART / Xmodem / I2C updates, Misc updates and Misc RUN, Tool saves same-named UTF-8 JSON and HTML files in `reports/` beside the EXE.
- Success, failure and cancellation are all recorded.
- Time and unique suffixes distinguish files without overwriting existing reports.
- Directory or write failures appear in shared log; manual Export Summary remains available.


#### Open Firmware update report after completion

1. After success, check the completion dialog and `[COMPLETE]`. Reports save automatically without requiring Export Summary first.
2. Press `Open Last Report` in lower-right `Logs & Reports` to open **Firmware update report** in the default browser<br>Tool does not open browsers automatically.
3. First check `operation`, `result` and `message`, then destination, loaded image, CRC, App confirmation and phase timing.
- CAN updates include App startup confirmation.
- Misc writing still requires explicit RUN; RUN confirmation is saved in a separate report.
- For each result, see [Completion guidance and next steps](#update-completion).

4. For retention or sharing, retrieve same-named `update_*.html` and `update_*.json` from `reports/` beside the EXE.
- HTML can be read directly offline.
- Before sharing publicly, review COM, file paths and device information.


Report status appears with operation number, paths and storage errors, independently of the firmware update result.

| Button / status | Opened content |
| --- | --- |
| `Open Last Report` | HTML saved for this operation<br>Any JSON storage failure is listed separately |
| `Open Report JSON` | Only JSON saved for this operation<br>Open with the system default program |
| `Open Previous Report` | No current output is available; button explicitly points to the previously saved report |
| No saved report yet | Button disabled<br>Completion guidance and Log list storage status |

- On report storage failure, retain the confirmed update result and check directory permissions / free space using Log.
- There is no need to reflash App for a report.
- After reopening Tool, access historical reports directly in `reports/`.
- For actual UI, see [MCU CAN device update report example](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example).


| Outputs | Reading and usage |
| --- | --- |
| HTML update report | Open offline in a browser<br>Shows result, Host / Device, BIN CRC / identity, phase timing, counter scope and suggested checks |
| JSON update report | Retains structured fields for tests, record comparison and automation |
| App build report | Records generated BIN, Metadata and vector tables<br>See [Build report](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build-report) |

- An update report describes an actual Tool operation.
- A build report describes build outputs; their purposes differ.
- HTML reports require no external scripts or resources.


- The worker handles generation, encoding and file writing.
- Write temporary files and complete flush first, then publish without overwriting existing files.
- If one format fails to save, log lists completed files and errors separately.
- Report storage failure does not change the device update result.


| Report field | Content / scope |
| --- | --- |
| operation／result／message | Update destination, PASS / PASS_WITH_WARNINGS / FAIL / CANCELED, completion scope or failure reason |
| recorded_at_utc | Report creation time in UTC ISO 8601 |
| failure_guidance | Original error, operation / COM / Host Baud / phase and suggested checks<br>Empty on success |
| host／port／host_baud／can | Selected Host identity, COM / rate and CAN settings |
| elapsed_ms／phases_ms | Whole-operation and per-phase durations<br>Not analyzer-measured bus time |
| details | Image CRC / size / version / build, blocks with ACK, ABORT and App confirmation results |
| device_program | UART / I2C / Xmodem last-confirmed stage, START and END / EOT results, accepted bytes and END / EOT duration<br>null on other update paths |
| host_deltas | Pre/post CAN update deltas for UART overflow, CAN lost / warning / error-passive / TX failure / bus-off / recovery |
| host_counter_assessment／host_counter_note | Counter comparison assessment and scope<br>Recorded separately from image writing / App confirmation |
| host_peaks | Host queue high-water and longest wait / transaction / dispatcher times since boot or CLEAR_STATS<br>Not operation-interval peaks |
| link_retries | Host Link retries this run<br>null after a known reconnection reset; not treated as zero |

`device_program.start/end` is classified as `not_attempted`, `unconfirmed`, `rejected` or `acknowledged`.

- `not_attempted` means exchange has not been called<br>Entering an END progress phase alone does not establish transmission.
- `unconfirmed` means exchange was attempted without valid confirmation; it does not establish that the device did nothing.
- `rejected` means an explicit rejection matching sequence / command / CRC was received.
- `acknowledged` means valid confirmation<br>Update success still requires subsequent App and installed metadata checks.

- `accepted_bytes` is data accepted by this session, not proof that each byte completed Flash programming.
- After END / EOT is attempted, do not use device ABORT, repeated END / EOT or image rewriting to resolve unknown outcomes.
- Host bus reservation cleanup still runs independently.
- Overall `FAIL/CANCELED` coexists with confirmed write stages; the report retains both.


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


<a id="tool-error-guidance"></a>

### Error information and suggested checks

Failure dialogs retain original errors with Layer, operation, COM, Host Baud and available phase.
`Error Details` reopens current-operation errors and suggested checks.

| Category | Information to inspect |
| --- | --- |
| PC／Host Link | COM selection, another terminal occupying it, Host power and Host Baud<br>Boot updates use a fixed rate |
| Host／CAN controller | Returned command / status / CAN error detail, Host clock, transceiver and bus settings |
| Host／Device bus | Bridge port, wiring, termination, Device power, rates and request / response ID<br>Compare analyzer trace |
| Image／Device contract | Preflight, Metadata differences, MCU, partitions, interface, IRQ ABI and CRC |
| Device version policy | Installed version policy and image version<br>For maintenance, see [Version maintenance](#force-old-version) |
| Device Flash | Flash reply, power, Boot recovery and discovery again |
| App confirmation | Separate written / END results from App startup confirmation; retain unconfirmed outcomes and evidence |

- Categories suggest checks; they do not establish a physical root cause.
- Unknown errors retain their original text.
- The Tool never automatically retries erase / write or RUN based on suggested checks.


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


### Host counters and Boot stay reasons

- Host counter saturation, identifiable reset (such as decreasing counts) or missing snapshots show unavailable, never treating incomparable values as zero.
- Counter snapshots contain no boot sequence number.
- If Host counters exceed the previous snapshot after restart, deltas alone cannot identify that restart.
- Misc crosses Boot / App reset, so counter values across those states are not subtracted.
- Timing diagnostics use 1 ms resolution; sub-resolution values may be 0.
- queue levels are expressed in bytes or frames / pending transactions.


| Counter assessment | Meaning |
| --- | --- |
| `NO_RECORDED_ERRORS` | All seven comparable error counters above did not increase<br>Not evidence of passed analyzer waveform or device queue stress testing |
| `WARNING` | At least one comparable error counter increased<br>Other incomparable fields still retain unavailable |
| `UNAVAILABLE` | No confirmed increase, but missing, decreasing or saturated snapshots prevent full comparison<br>Not a zero-error conclusion |

- When update / App confirmation succeeds but Host error counters rise or CAN STOP is unconfirmed, report `PASS_WITH_WARNINGS` with yellow HTML guidance.
- Failure / cancellation remain `FAIL` / `CANCELED`; counter assessment cannot change them to success.
- Nonzero lifetime values alone do not trigger a warning for this operation.
- Tool compares pre/post-operation increases without automatically clearing Host counters or restarting boards.
- Asynchronous event text may appear later.
- To locate the phase, compare original detailed-trace `TRACE UART EVENT` records rather than only summary display time.


| Host Boot stay reason | Interpretation |
| --- | --- |
| No valid App | No valid image marker yet |
| Metadata invalid | metadata structure / reserved mismatch |
| Contract mismatch | MCU / board / partition / update contract mismatch |
| CRC mismatch | Installed image full CRC mismatch |
| SW1 recovery | recovery button requests staying in Boot |
| Flash failure | Flash initialization / erase / write failure |
| ENTER request | App explicitly requests Boot |
| Update complete | END validated; awaiting explicit RUN |

### MCU CAN device health replies and read-only verification

- APP_READY and INFO are separate; INFO is descriptive information.
- APP_READY indicates required initialization and local checks passed.
- Current reference App local checks cover clock, CAN initialization and an observed timer IRQ.
- When adding application functions, include required checks in App readiness assessment.
- This does not require changes to the fixed IRQ forwarding interface.


| CAN frame | Format / meaning |
| --- | --- |
| Health request | control request ID，DLC2：`07 1B` |
| Diagnostics capability | INFO page `1C`, LE32 bit0 health, bit1 Boot VERIFY, bit2 detailed errors<br>Tool enables VERIFY from live bit1, not MCU name / version guesses |
| Health response | response ID，DLC8：`07 status 1B state health0 health1 health2 health3` |
| health byte0 | `01` = READY, `00` = not ready |
| health byte1 | bit0 clock, bit1 CAN, bit2 timer<br>Current all-pass value is `07` |
| health byte2 | bit0 handed off by Boot; bit1 update completed this run |
| health byte3 | MCU RESF reset flags<br>Refer to that MCU hardware manual |
| VERIFY request | control request ID，DLC1：`0D` |
| VERIFY response | response ID, DLC8: `0D status 00 00 crc0 crc1 crc2 crc3`<br>Compare image range with live INFO App start / installed size |

- VERIFY executes in Boot without an active update and only reads Flash.
- Tool enables Verify Installed only when the corresponding device Boot provides it.
- F13 device supports read-only VERIFY.
- App health pages apply to the respective F13 / F24 device reference App.


| Device Boot status | Meaning |
| --- | --- |
| `0A METADATA` | metadata fixed fields or reserved bytes mismatch |
| `0B UPDATE_POLICY` | role, allowed update interface or minimum Boot mismatch |
| `0C IRQ_ABI` | Fixed vector forwarding contract mismatch |
| `0D FLASH_LAYOUT` | App start / capacity / Flash / Boot / erase layout mismatch |
| `0E VERSION_DOWNGRADE` | Valid installed App enables version control and target App is older<br>Normal START rejects before erase / write |
| `09 BAD_IMAGE` | Other image / integrity prerequisites mismatch |

<a id="update-validation-scope"></a>

### Board validation scope

Normal F13 and F24 device CAN App updates have board validation.
F24 reports, post-reset App confirmation and UART counter are maintained in [F24 device update results](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example).

Current public evidence covers:

- Host Link 115200 baud, Classical CAN 500 kbit/s and paired Boot / App.
- Writing, END CRC, post-reset APP_READY, live INFO and F24 UART counter.

The following are outside current board evidence and are not inferred from normal update reports:

- Repeated Host Link 460800 / 921600 baud updates and Misc rate-switching boundaries.
- Independent cancellation during Metadata, Transfer, END / confirmation, plus disconnection / reconnection.
- CAN bus-off / recovery, Device or Host power loss, SW1 reset and interrupted Flash recovery.
- Actual A / B App IRQ behavior, CAN waveforms and electrical properties.

<!-- UPDATE_EVIDENCE_END -->

---

[Previous: Tool connection and operations](operation.html) · [Guide home](index.html) · [Next: CAN / CAN FD App update](can-update.html)
