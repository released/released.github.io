[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Fields, update confirmation and reports](status-and-reports.html)

<a id="article_top"></a>

# Update results and Warning

Interpret completion requirements, App confirmation, progress, differences and version policy.

<!-- TASK_BODY_BEGIN -->
<a id="update-confirmation"></a>

## Update confirmation, differences and reports

- The update flow records data writing separately from App execution.
- The Tool automatically confirms App after Device ISP update.
- Misc RUN still requires explicit user execution.
- [MD source](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.md) / [PDF (Traditional Chinese)](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.pdf) provide offline explanations and test tables.


| Operation | Success conditions | If unconfirmed |
| --- | --- | --- |
| CAN Start Device Update | metadata, START, all blocks and END CRC pass<br>Receive APP_READY on the same CAN bus, then obtain live INFO matching loaded BIN version / build / actual size | Show END completed but App unconfirmed<br>No automatic rewrite |
| UART／Xmodem／I2C Start Device Update | Full image CRC passes<br>Obtain APP_READY and live INFO after restart<br>compare installed metadata with the loaded image | Retain the known written result<br>No automatic rewrite while confirmation remains incomplete |
| Misc Update HOST APP | Full image CRC, valid marker and 256-byte metadata readback pass | Remain in Boot<br>show stage and reason |
| Misc Run Validated Bridge App | Send RUN once<br>Tool reconnects on the same COM at 115200 and checks matching board ID, APP mode, full metadata, version / build / size | Show RUN unconfirmed<br>No repeated RUN or automatic erase / write |
| Compare Metadata | Open Loaded image / Live device differences | Do not fill unavailable live information from BIN as live data |
| Verify Installed | CAN device remains in Boot without an update session<br>Recalculate installed image CRC and compare the trailing CRC | Report metadata / CRC / state error without erase / write |

Reconnection has time and attempt bounds and can be ended with Cancel.
CAN confirmation reuses the current Host Link and CAN route, without rescanning other COM ports.
- Version summaries and health replies come from running firmware
- they are neither signatures nor certification of functional completeness.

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
- Report buttons expose outputs saved for this operation<br>see [Update reports](reports-and-recovery.html#update-html-report).


| Operation result | UI guidance | Next step |
| --- | --- | --- |
| CAN device update and App startup confirmed | `Device App update complete`<br>CRC / App confirmed, Host CAN stopped and COM retained | Check App code and board functions<br>Discover Target again before another update |
| App confirmed and CAN stopped, but Host error counters increased this run | `Device App updated / Host counter warning`<br>Yellow `[COMPLETE / WARNING]` | Update successful<br>Inspect report counter deltas and detailed trace<br>do not rewrite App to clear warnings |
| App startup confirmed but Host CAN STOP unconfirmed | `Device App updated / CAN stop not confirmed`<br>Yellow `[COMPLETE / WARNING]` | Update succeeded<br>CAN may remain active<br>Inspect Shared Log and clean up with Disconnect / Close COM before interface changes<br>do not rewrite App for a stop warning |
| Misc Host App writing and validation pass | `Host App update complete - RUN required`<br>Host remains in Boot | Press `Run Validated Bridge App`<br>If unavailable, Read Bridge Update Info / Probe Host first |
| Misc explicit RUN and reconnection confirmation pass | `Host App startup confirmed`<br>Same COM, board and installed image verified | Check Host App or switch to a device interface |
| END completed, but App unconfirmed, operation failed or canceled | Retain original error / cancellation result<br>No update-success dialog | Check stage, Log and report<br>No automatic rewrite or repeated RUN |

- CAN stops only after APP_READY and live INFO checks, not at Transfer 100% or END ACK.
- This stops the Host CAN controller, without closing COM, cutting device power or stopping App execution.
- After stopping, clear the current live target snapshot.
- Cards reacquire information on the next Discover<br>the status area retains completion results.


- Both normal cleanup and post-App-confirmation cleanup require a CAN STOP reply as evidence of stopping.
- If `CAN stop is not confirmed` appears, CAN may still be active<br>update, Enter Boot and interface switching remain disabled.
- Use `Close COM`, then explicitly `Open + Probe Host`.
- After checking Host identity, Tool confirms CAN stopped, then Discover again.
- This retains Host power and Device Flash without repeating erase, END or RUN.


- If UART / I2C ABORT is unconfirmed, Tool retains unconfirmed bus cleanup, disabling device operations, interface switching and Misc update.
- Next: `Close COM` → `Open + Probe Host` → `Discover Target`.
- Reopening must confirm ABORT replies for supported interfaces and CAN STOP.
- This state is separate from App update results: when App is confirmed, unconfirmed cleanup does not imply rewriting.


- App startup confirmation covers required initialization and image identity
- application functions can be checked separately.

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




<a id="app-restart-confirmation"></a>

### Restart waits and App confirmation

<a id="uart0-local-reset"></a>

#### UART0 local reset

- F13 Classical, F24 Classical / CAN FD and RH850 Classical / CAN FD Custom Transfer and App support UART0 `z` / `Z` normal MCU reset.
- UART0 uses 115200, 8-N-1<br>Connect Terminal TX to Device UART0 RX and share ground. A one-way Device TX Log wire cannot send this command.
- Reception and reset run in the main loop. App restart follows original Boot / App validation<br>Tool Enter Boot is independent of this local reset.
- Boot retains its original controls during update<br>Completion still requires live App confirmation<br>UART0 text does not replace it.

- After END CRC passes, the Tool schedules a 1–6 second restart wait using the new App BIN size and measured END CRC duration, then starts read-only APP_READY queries.
- During the wait, it sends no CAN requests, switches no COM and does not repeat END.
- Cancel can still end confirmation.
- This wait stays within the existing 12-second probe deadline<br>later not-ready probes are at least 100 ms apart.
- Each transaction retains its own timeout bound.
- The wait does not guarantee a maximum startup time for every App.


- Size estimate S: divide App BIN bytes by 1024, round up and multiply by 8 ms.
- Post-update wait is `max(S, END CRC ms) + 500 ms`, limited to 1000–6000 ms.
- 8 ms per KiB is a conservative scheduling baseline for existing examples.
- A slower measured END CRC can increase the wait<br>this is not an MCU performance specification.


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


<!-- GUIDE_TASK_PROGRESS -->
### Differences and phased progress

<a id="force-old-version"></a>

#### Version policy and force upgrade old version firmware

- Version policy has one configuration source: metadata in the currently valid MCU App.
- Tool `Installed Policy` shows the current policy<br>`New App Rule` shows settings adopted after successful update.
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
5. Wait for END and App confirmed<br>retain the automatic report<br>The report records `force_old_version`, previous version and policy, without the password.

- Worker rereads live device before sending.
- If installed version differs from confirmation, stop and confirm again.
- Boot `FORCE_START 0E` bypasses only that START version comparison<br>metadata, target, interface, IRQ ABI, minimum Boot, partitions, size and CRC checks remain.
- No unlock state is saved in Boot, Tool or INI.
- The next operation uses normal policy<br>retries remain within the same update transaction.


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
- Transfer percentages use acknowledged blocks<br>other waiting phases use an animated bar.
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

<!-- TASK_BODY_END -->

---

[Reading tasks](status-and-reports.html) · [Guide home](index.html)
