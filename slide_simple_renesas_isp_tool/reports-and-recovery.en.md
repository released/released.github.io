[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Fields, update confirmation and reports](status-and-reports.html)

<a id="article_top"></a>

# Reports, errors and recovery

Review reports, diagnostic counters, unconfirmed results and recovery conditions.

<!-- TASK_BODY_BEGIN -->
### Automatic reports and Host diagnostics

<a id="update-html-report"></a>

- After CAN, UART / Xmodem / I2C updates, Misc updates and Misc RUN, Tool saves same-named UTF-8 JSON and HTML files in `reports/` beside the EXE.
- Success, failure and cancellation are all recorded.
- Time and unique suffixes distinguish files without overwriting existing reports.
- Directory or write failures appear in shared log<br>manual Export Summary remains available.


#### Open Firmware update report after completion

1. After success, check the completion dialog and `[COMPLETE]`. Reports save automatically without requiring Export Summary first.
2. Press `Open Last Report` in lower-right `Logs & Reports` to open **Firmware update report** in the default browser<br>Tool does not open browsers automatically.
3. First check `operation`, `result` and `message`, then destination, loaded image, CRC, App confirmation and phase timing.
- CAN updates include App startup confirmation.
- Misc writing still requires explicit RUN<br>RUN confirmation is saved in a separate report.
- For each result, see [Completion guidance and next steps](update-results.html#update-completion).

4. For retention or sharing, retrieve same-named `update_*.html` and `update_*.json` from `reports/` beside the EXE.
- HTML can be read directly offline.
- Before sharing publicly, review COM, file paths and device information.


Report status appears with operation number, paths and storage errors, independently of the firmware update result.

| Button / status | Opened content |
| --- | --- |
| `Open Last Report` | HTML saved for this operation<br>Any JSON storage failure is listed separately |
| `Open Report JSON` | Only JSON saved for this operation<br>Open with the system default program |
| `Open Previous Report` | No current output is available<br>button explicitly points to the previously saved report |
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
- A build report describes build outputs<br>their purposes differ.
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
| link_retries | Host Link retries this run<br>null after a known reconnection reset<br>not treated as zero |

`device_program.start/end` is classified as `not_attempted`, `unconfirmed`, `rejected` or `acknowledged`.

- `not_attempted` means exchange has not been called<br>Entering an END progress phase alone does not establish transmission.
- `unconfirmed` means exchange was attempted without valid confirmation<br>it does not establish that the device did nothing.
- `rejected` means an explicit rejection matching sequence / command / CRC was received.
- `acknowledged` means valid confirmation<br>Update success still requires subsequent App and installed metadata checks.

- `accepted_bytes` is data accepted by this session, not proof that each byte completed Flash programming.
- After END / EOT is attempted, do not use device ABORT, repeated END / EOT or image rewriting to resolve unknown outcomes.
- Host bus reservation cleanup still runs independently.
- Overall `FAIL/CANCELED` coexists with confirmed write stages<br>the report retains both.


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
- `MATCH` and `MISMATCH` use green / red<br>informational differences such as version use yellow `CHANGE`.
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
| Device version policy | Installed version policy and image version<br>For maintenance, see [Version maintenance](update-results.html#force-old-version) |
| Device Flash | Flash reply, power, Boot recovery and discovery again |
| App confirmation | Separate written / END results from App startup confirmation<br>retain unconfirmed outcomes and evidence |

- Categories suggest checks<br>they do not establish a physical root cause.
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
- Timing diagnostics use 1 ms resolution<br>sub-resolution values may be 0.
- queue levels are expressed in bytes or frames / pending transactions.


| Counter assessment | Meaning |
| --- | --- |
| `NO_RECORDED_ERRORS` | All seven comparable error counters above did not increase<br>Not evidence of passed analyzer waveform or device queue stress testing |
| `WARNING` | At least one comparable error counter increased<br>Other incomparable fields still retain unavailable |
| `UNAVAILABLE` | No confirmed increase, but missing, decreasing or saturated snapshots prevent full comparison<br>Not a zero-error conclusion |

- When update / App confirmation succeeds but Host error counters rise or CAN STOP is unconfirmed, report `PASS_WITH_WARNINGS` with yellow HTML guidance.
- Failure / cancellation remain `FAIL` / `CANCELED`<br>counter assessment cannot change them to success.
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
| Update complete | END validated<br>awaiting explicit RUN |

### MCU CAN device health replies and read-only verification

- APP_READY and INFO are separate<br>INFO is descriptive information.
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
| health byte2 | bit0 handed off by Boot<br>bit1 update completed this run |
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

<!-- TASK_BODY_END -->

---

[Reading tasks](status-and-reports.html) · [Guide home](index.html)
