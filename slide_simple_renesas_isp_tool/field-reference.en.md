[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Fields, update confirmation and reports](status-and-reports.html)

<a id="article_top"></a>

# Tool fields and BIN Details

Look up BIN, live identity, status colors and image fields.

<!-- TASK_BODY_BEGIN -->
<a id="tool-ui-fields"></a>

<!-- GUIDE_TASK_FIELDS -->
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

- Identity cards show Host, Device, Boot, installed App and offline BIN<br>Source labels remain<br>cards do not repeat operation tutorials.
- The status bar shows connection or operation results<br>Image & Update shows the main blocker and next step. View all requirements in `Preflight`<br>worker still revalidates before writing.
- Custom Transfer uses `Discover Test Target` and `Transfer Test`<br>No BIN or Flash write is required. Update buttons are hidden<br>offline BIN viewing remains available.
- I2C / UART main view retains data port, diagnostic UART0, ground and voltage conditions. `Connection Details...` provides MCU example pins and address / rate requirements<br>Read-only, opens no COM and is disabled while busy.
- `New App Rule` is the version rule after installing the BIN<br>`Installed Rule (LIVE)` is the rule controlled by the currently valid App.
- Completion guidance shows the next action<br>The status bar retains CRC, App startup and communication cleanup results. Keep explicit warnings for unconfirmed App or unknown cleanup<br>repeated updates do not resolve unknown outcomes.

| Second-row group | Main-view fields |
| --- | --- |
| BIN validation / layout | CRC Result、Metadata Status、App Range、Image / Capacity |
| BIN update contract | Interface / Rate、Routing / IDs、Allowed Updates、Protocol / Format |
| Compatibility / version rules | Min Boot / IRQ ABI、New App Rule、Installed Rule (LIVE)、Flash / Boot |

- Loaded BIN card provides MCU, version, build and file size.
- `BIN Details...` below opens a read-only window with all 20 fields, full path and current Workflow checks.
- The card uses a four-line summary.
- Long single-line or additional content uses ellipses<br>hover to view the full text.
- Includes Calculated / Stored CRC, Target, Minimum / Erase and other details.
- No connection is needed, and a BIN incompatible with the current route can still be inspected.
- `Installed Rule (LIVE)` remains explicitly device-sourced<br>offline BIN never fills live data.
- Details opening is disabled during operations, without interrupting worker or sending commands.


- [Field reference](#tool-ui-metadata) explains each field.
- Hover over long main-view values to read their full text.
- Use Compare Metadata / Preflight for live differences and operation conditions respectively.
- The main window has no vertical scrollbar<br>only Log history and dropdowns scroll.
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

- `1` follows<br>`0` pauses following.
- If absent, this setting defaults on.
- This option controls only the view, without stopping communication, canceling operations or affecting enabled file Log recording.
- `Detailed trace` controls message detail volume.
- `Start Log` / `Stop Log` control file recording<br>all three functions are independent.


- Each `Start Log` creates a separate UTF-8 file<br>rapid stop / restart does not overwrite the previous Log.
- If conversion, writing or saving fails, Tool stops file recording and shows the reason and path in Message Log.
- Onscreen messages and communication can continue.
- `Export Summary` reports success only after writing and file closing succeed.



<a id="tool-image-loading"></a>

#### Tool startup and existing window

- One Tool is retained per Windows session<br>renamed, moved and Debug / Release EXE copies share the same identity.
- A second launch attempts to activate the existing window, preserving current image, update and dialogs.
- Startup waiting or notification timeout stops explicitly without opening a second operation window.


#### BIN loading and checks

- `Load Update Image` and startup restoration read, parse and check CRC in the background, displaying an animated `Load BIN / inspect image` wait bar.
- After completion, cards show the content actually read.
- Use `BIN Details` for full offline fields.
- `Cancel` remains available during loading.
- After cancellation or read failure, update remains disabled<br>select a file again to continue.


- Tool loading is limited to 16 MiB<br>larger files are rejected before allocating image memory.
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
| Host Baud | PC-to-Host-Link UART rate | `115200`, `460800`, `921600`, negotiated according to Host capabilities | Not CAN bitrate or device update UART<br>Misc updates use fixed `115200`<br>see [Communication rates](https://released.github.io/slide_simple_renesas_isp_tool/#image-update-policy) |
| Bridge port | Use peripheral port actually reported by Host | Select a listed port after Probe | `N/A - Probe bridge first` means capabilities are unavailable, not a port inferred from MCU model |
| CAN Mode／Nominal／Data | Current CAN mode, arbitration and data rates | `Classical CAN`／`500K`／`N/A` | Classical Data `N/A` is normal<br>Mode and rates must match Host, BIN and device<br>Tool changes do not alter compiled device Boot settings |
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
| `UNAVAILABLE`／CRC Result | Red | CAN file is too short to read trailing CRC32 | Check file and size<br>do not update |
| `N/A` / information fields | Gray / neutral | No data, parsing unavailable or operation not applicable | Interpret according to field source<br>Neither zero nor a passed check |
| `N/A - not verified`／HOST BRIDGE<br>`N/A - not discovered`／DEVICE TARGET | Waiting / neutral | Host Probe or device discovery incomplete | Probe first, then discover according to Workflow<br>Loaded BIN MCU does not replace live identity |
| `BOOTLOADER MODE`／`APPLICATION MODE`／DEVICE TARGET | When live information exists, display its state | Current device-reported Boot or App mode | Boot and other update requirements still apply<br>Mode alone does not establish Flash CRC validation |
| `N/A - not installed`／INSTALLED APP | Yellow | Device reports no valid installed App | Distinct from `N/A` before discovery<br>Loading offline BIN does not change it |
| `ENABLED \| same / newer` / version policy | Yellow | Same-or-newer restriction enabled<br>policy guidance rather than an error | Distinguish BIN from Installed<br>See [Version maintenance](update-results.html#force-old-version) |
| `DISABLED \| any version` / version policy | Green | No version-order restriction | CRC, MCU, partitions, interface and IRQ checks still apply |
| `RECOVERY \| no valid App`／Installed Policy | Gray / neutral | live device reports no valid App version policy | Follow image / device validation<br>No independently retained minimum version floor |
| `WRONG ROUTE` / loaded image card | Red | Loaded role or allowed interface differs from current TAB | Select correct TAB / image<br>Switching TAB does not convert file format |
| `Ready:`／prerequisite | Green | Current operation prerequisites are met | Operation may start<br>Not an already completed update |
| `[COMPLETE]` / status and shared image area | Green<br>Yellow warning if CAN stop remains unconfirmed | Update / startup checks complete<br>retain this result and next step | Follow [Completion guidance](update-results.html#update-completion) to check App or explicitly RUN<br>Needing Boot for the next update does not mean this run failed |
| `Missing:` / prerequisite or disabled button | Yellow<br>May be red for incompatibility | Missing connection, Boot mode, image, capability or another condition<br>Buttons are also disabled while busy | Read that area's text first, then Preflight<br>Not necessarily a BIN error |
| `[BLOCKED] Selected CAN mode/bitrate...` / prerequisite area | Bold black text, error background and border | Loaded BIN does not support selected CAN mode or rate | Follow `Match Interface / Rate` to check `Interface / Rate`, Device Boot and CAN settings<br>Discover / Enter Boot next steps appear only after compatibility |
| `CAN stop is not confirmed` | Bold action guidance | Host CAN stop result unconfirmed | Close COM → Open + Probe Host → Discover<br>No interface switching or updates until confirmed |
| `Host returned I2C_NACK / I2C_ARBITRATION_LOST / I2C_BUS_ERROR` | Error | Host returned an I2C transaction result | Check selected port, 7-bit address, SCL speed, pull-up and Device power<br>Retain original error and Log |
| `Next: Enter Boot.` / prerequisite area | Bold black text with waiting background | Discover confirmed App mode and Enter Boot is available | Enter Boot first, then Start Device Update according to BIN / requirements<br>BIN mode / rate mismatches take priority in blocker guidance |

- `Allowed Updates` and `Min Boot / IRQ ABI` backgrounds currently indicate whether image role / allowed interfaces match the selected TAB.
- Green in both fields does not establish a successful live Boot version or IRQ ABI comparison.
- For actual contract comparison, see [Metadata differences](update-results.html#tool-metadata-comparison).
- Status `[WORKING]` indicates an active operation<br>`[ERROR]` / red indicates an original error available again through `Error Details`.


<a id="tool-ui-metadata"></a>

#### BIN Details: 20-field reference

Values below illustrate interpretation and are not fixed for every MCU project.
Example CAN device BIN: `8192` bytes, image start `0x00002000`, final byte at `0x00003FFF`.
- CRC example `0x12345678` only illustrates equality between two fields
- it is not a measured checksum for this example.

##### File and integrity

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| BIN Size | Actual loaded file length, including vectors, metadata, code and trailing CRC | `8192 bytes (0x00002000)` | Must match packaging and metadata image size<br>Not code size alone |
| Calculated CRC32 | Tool calculates CRC32 over file content preceding the final 4 bytes | `0x12345678` | Excludes stored trailing CRC32<br>Compare with Stored CRC32<br>not a board Flash readback |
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
| Image / Capacity | Current image size / available App image capacity | `8192 / 121856 B` | The former must not exceed the latter<br>Capacity is not remaining space<br>equality is unnecessary |
| Flash / Boot | MCU code Flash size / Boot reservation size | `131072 / 8192 B` | From project contract, not current Boot consumption<br>Must match live layout |
| Minimum / Erase | Minimum complete image length / Flash erase unit | `516 / 1024 B` | Minimum length includes vectors, metadata and CRC<br>Erase is neither CAN data block size nor total erased amount |

##### Update interface, compatibility and version policy

| UI field | Source and purpose | Example display | Interpretation and handling |
| --- | --- | --- | --- |
| Interface / Rate | Update interface and rate declared by BIN | `Classical; 500K / N/A` | Not current dropdown settings or Host Baud<br>Classical data rate is inapplicable<br>Misc shows its update UART |
| Routing / IDs | BIN ID format and request / response ID | `STD 0x00000700 / 0x00000701` | CAN shows request / response ID<br>UART shows bridge data channel<br>I2C shows 7-bit address<br>all require live contract checks |
| Allowed Updates | BIN role and allowed update interfaces | `DEVICE APP \| CAN` | Switching CAN BIN to I2C / Misc does not make it updatable<br>On incompatibility, check destination and compiled contract first |
| Min Boot / IRQ ABI | BIN minimum Boot version / IRQ interface identifier | `1.0.0 / 0x31563146` | live Boot must meet minimum version, with matching IRQ ABI<br>App and Boot versions need not equal<br>values and colors do not replace live comparison |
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
| Misc Host App update | BUR1<br>`Bridge UART contract3 / BUR1`<br>`UART / 115200`<br>`PC -> HOST BRIDGE` | `VALID` includes BUR1 format, layout, file length and CRC checks. `INVALID - HOST APP required` can also indicate length / CRC errors<br>inspect log. Unrecognized BUR1 may leave CRC as `N/A`<br>Both version-policy fields remain empty<br>`N/A` does not mean disabled |
| I2C reference raw BIN inspection | `RAW BIN - no manifest`<br>Fields are `Calculated CRC16` / `Stored CRC16`<br>May show `MATCH (G16 reference)` | Without manifest, infer no MCU, version or App start from raw BIN and do not fill offline fields from live data. Matching CRC16 does not enable erase / write<br>Currently a read-only reference workflow |

- I2C reference uses CRC16/XMODEM with initial 0, excluding the final 4 file bytes.
- Stored CRC16 occupies two bytes starting 4 bytes before file end, in little-endian order.
- This scope differs from Device ISP / Misc trailing CRC32<br>`MATCH` cannot be interpreted interchangeably.
- For Misc update and explicit RUN, see [Host App update](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware).


#### Common combinations and original messages

| UI combination / original log text | Meaning | Checks |
| --- | --- | --- |
| `VALID` + `MISMATCH` | CAN metadata passes, file checksum differs | Obtain or package BIN again<br>No update |
| `MATCH` + `INVALID (see log)` | checksum matches, image contract fails | File type, metadata layout and log reason<br>CRC does not replace format checks |
| `VALID` + `MATCH`, update still disabled | Offline file checks pass, but live requirements or compatibility differences may remain | [Preflight](/slide_simple_renesas_isp_tool/operation.html#tool-preflight), [Metadata differences](update-results.html#tool-metadata-comparison) and prerequisite text |
| `BIN does not support the selected CAN mode.` | BIN allowed mode differs from Tool selection<br>For example, CAN FD BIN with Classical CAN | Follow `Match Interface / Rate`, check BIN `Interface / Rate` and load a BIN matching Device Boot and CAN Mode<br>No Discover guidance follows in this state |
| `Selected CAN bitrate is not supported by the image.` | BIN allowed nominal / data bitrate differs from options | Check BIN `Interface / Rate`, Device Boot settings and selected rate<br>Tool settings do not change Device Boot rate |
| `App Start Override does not match image metadata (...)` | Manual start differs from BIN<br>Actual addresses appear in parentheses | Return to `Auto` or use a project-matching value<br>Do not relocate BIN through this field |
| `Device image metadata magic is invalid (CAN or ISP required).` | Image identifier mismatch | Check for the correct packaged output rather than HEX, raw BIN or another role's image |
| `Image update policy is missing, malformed or unsupported.` | Update role / interface policy parsing fails | App / project header, generation flow and packaged output |
| `Firmware image length does not match its metadata.` | File size differs from declared size, or violates minimum length / 4-byte alignment | Check truncation, wrong output, incorrect minimum length or data appended after packaging |
| `Reserved metadata extension bytes must be 0xFF for this image format.` | Reserved bytes differ from required `0xFF` | metadata generation settings<br>Do not insert custom data into reserved regions |
| `Firmware CRC32 trailer does not match the calculated CRC32.` | Trailing CRC32 mismatch | Rebuild / package without directly editing the produced BIN |

For full update decisions and data transfer, see [CAN update walkthrough](https://released.github.io/slide_simple_renesas_isp_tool/#can-update-walkthrough).
For communication and device reply error categories, see [Error information](reports-and-recovery.html#tool-error-guidance).
UI field implementations:

- [CAN image display](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_image.cpp)
- [Status colors](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_status.cpp)
- [Misc](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_misc.cpp)
- [I2C](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_i2c_image.cpp)

<!-- TASK_BODY_END -->

---

[Reading tasks](status-and-reports.html) · [Guide home](index.html)
