[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# CAN FD operation

FD+BRS, rates, App updates and communication tests.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**When App is running:** [RL78](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot)?[RH850](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot)?[RA6](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)?[U5L](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [RL78](../slide_boot_loader_for_RL78/project-integration.html#project-integration-walkthrough)／[RH850](../slide_boot_loader_for_RH850/project-integration.html#project-integration-walkthrough)／[RA6](../slide_boot_loader_for_RA6/project-integration.html#project-integration-walkthrough)／[U5L](../slide_boot_loader_for_U5L/project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-partition.html#boot-partition-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RL78/F13](../slide_boot_loader_for_RL78/flash-library-f13.html#flash-only-f13)<br>[RL78/F24](../slide_boot_loader_for_RL78/flash-library-f24.html#flash-only-f24)<br>[RL78/G16](../slide_boot_loader_for_RL78/flash-library-g16.html#flash-only-g16)<br>[RL78/G22](../slide_boot_loader_for_RL78/flash-library-g22.html#flash-only-g22)<br>[RH850/F1KM-S1](../slide_boot_loader_for_RH850/flash-library-rh850.html#flash-only-rh850)<br>[RA6M3](../slide_boot_loader_for_RA6/flash-library-ra6m3.html#flash-only-ra6m3)<br>[R-Car U5L4](../slide_boot_loader_for_U5L/flash-library-u5l4.html#flash-only-u5l4) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- FD_UPDATE_BEGIN -->
<a id="can-fd-update"></a>

## CAN FD App update operation

Configuration and responsibilities:

- Bus: nominal 500 kbit/s, data 2 Mbit/s, BRS and 64-byte FD data frames.
- Tool / MCU CAN host: transport.
- MCU CAN device Boot: image validation and Flash writes.
- F24 evidence scope: normal App writes, END CRC, APP_READY, UART counter, initial Boot update, and App → Enter Boot → update → App confirmation<br>All seven Host error counter deltas after restart were zero.
- RH850: uses the same Tool operations<br>For EVM wiring, 256-byte Flash page and measured durations, see [RH850 projects](https://released.github.io/slide_boot_loader_for_RH850/can-fd-device.html#guide-can-device-5) / [Update timing](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-update-timing).
- Not covered: prolonged repeated updates, queue pressure and fault / power-loss recovery.

### Preparation and settings

| Item | Checks |
| --- | --- |
| PC Tool | Use FirmwareUpgradeTool supporting FD burst |
| MCU CAN host | F24 Bridge App advertises CAN FD bit1 and FD burst bit13<br>Host Boot remains at its existing version |
| MCU CAN device | Paired CAN FD Boot / App<br>Install Boot initially with a programmer |
| Bus | Actual transceiver, analyzer, power, common ground and termination support this FD configuration |
| Tool CAN TAB | CAN FD、Nominal 500K、Data 2M<br>Standard request0x700／response0x701 |
| Update BIN | `RL78_F24_Boot_loader_CAN_FD_app_update.bin`，metadata mode2、nominal mask4、data mask2 |
| PC to Host Link | 115200 can be used initially<br>This rate is configured separately from CAN nominal / data phase |

If the host lacks bit13, the Tool rejects the update before writing.
Use [Misc Host App update](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware)
Load `RL78_F24_Bridge_app_bridge_update.bin`, then explicitly RUN and Probe again to check capabilities.
This updates Host App without changing Host Boot.

### Operation order and results

| Order | Operation | Expected result / mismatch handling |
| --- | --- | --- |
| 1 | Open + Probe Host | Valid Host identity and capabilities<br>On failure, check COM / Host Link first |
| 2 | CAN FD / 500K / 2M; load FD update BIN | Valid Metadata / CRC; interface matches live device settings |
| 3 | Discover Target | Show live Boot or App<br>If no reply, check FD timing / wiring at both ends |
| 4 | Press Enter Boot for a live App | Confirm Boot again<br>ENTER is unnecessary when already in Boot |
| 5 | Start Device Update | Begin block writing only after metadata / policy / version / IRQ / partition checks pass |
| 6 | Wait for END and App confirmation | Full image CRC, APP_READY and live identity comparison pass |
| 7 | Read completion guidance and Firmware update report | After CAN_STOP ACK, clear target session and retain Host COM |

- Reception uses RXMB0 interrupts and an 8-entry RAM queue.
- For Boot / App vectors and Flash handoff, see [FD device reception and interrupts](https://released.github.io/slide_boot_loader_for_RL78/#can-fd-device-rx).
- CAN FD IRQ owner, HANDOFF, update completion and return-to-Boot markers are saved and consumed according to the [RAM handoff contract](/slide_boot_loader_for_RL78/boot-app-contract.html#guide-porting-5).
- App confirmation is still required after Flash CRC passes.
- Keep Tool Log, Firmware update report and device UART Log during hardware checks, confirming separately:


| Stage | Observable result |
| --- | --- |
| Boot installation / Discover | Install Boot HEX with a programmer<br>The Tool shows live Boot, FD mode and matching MCU / partition |
| App update | Load FD App update BIN<br>Start only after metadata / CRC / route checks pass |
| END and App startup | The Tool confirms APP_READY and live version / build / size<br>UART shows `CAN update: completed` |
| App receive path | UART shows `CAN RX: RXMB0 interrupt -> RAM queue=8 -> main; vector=0x4C` and keeps printing the V1 / V2 counter |
| Subsequent update | Discover App → Enter Boot → update again<br>If ENTER has timed out back to App, Discover / Enter Boot again |

- For a valid App, the ENTER session has 30 seconds of inactivity before START.
- If it has returned to App, Discover → Enter Boot again before starting an update.
- After writing starts, a timeout does not jump into an incomplete image.
- START itself does not erase Flash; the Flash driver writes only after block COMMIT validation passes.



- Reports and success / failure fields follow [Update confirmation and validation records](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation).
- For waits and queries after END, see [Restart waits and App confirmation](https://released.github.io/slide_simple_renesas_isp_tool/#app-restart-confirmation).
- Completion guidance and reports retain both image validation results and Host counter warnings.
- For individual Metadata fields, see the [Shared field guide](https://released.github.io/slide_simple_renesas_isp_tool/#tool-ui-fields). Offline BIN information does not replace live device identity.


### Packet format

[CAN FD blocks and Host Link packet format](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) explains three-frame blocks, padding, ACK and Bridge encapsulation.

### Update flow overview

```mermaid
flowchart TD
    HOST["Probe MCU CAN host / FD capabilities"] --> SELECT["CAN FD / 500K / 2M / load BIN"]
    SELECT --> LIVE["Discover MCU CAN device"]
    LIVE --> MODE{"live App？"}
    MODE -->|Yes| ENTER["Enter Boot / reconfirm"]
    MODE -->|No: already in Boot| META["metadata / policy / version / IRQ / partition checks"]
    ENTER --> META
    META -->|Pass| WRITE["START / FD blocks / COMMIT"]
    META -->|Mismatch| STOP["Reject write / show reason"]
    WRITE --> END{"END CRC and App confirmation pass?"}
    END -->|Yes| DONE["CAN_STOP / completion guidance / HTML and JSON reports"]
    END -->|No| ERROR["Record failure / bounded cleanup / reconfirm state"]
```
<!-- FD_UPDATE_END -->

[CAN FD communication test](custom-transfer.html#can-fd-custom-transfer) / [RL78 projects and experiments](../slide_boot_loader_for_RL78/can-fd-device.html) / [RH850 projects and experiments](../slide_boot_loader_for_RH850/can-fd-device.html).

---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
