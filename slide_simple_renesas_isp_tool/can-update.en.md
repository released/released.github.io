[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# CAN operation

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

- Classical CAN：F13／F24／RH850。
- CAN FD：F24／RH850。


<a id="f13-device-update"></a>

- The operation order applies to F13 / F24 / RH850 device projects supporting this update contract.
- The Classical operation screenshots below use F13.
- For platform addresses, IRQ and Flash write units, see [RL78 projects](../slide_boot_loader_for_RL78/can-device.html) / [RH850 projects](../slide_boot_loader_for_RH850/can-device.html).
- For CAN FD mode, BRS and data frames, see [CAN FD operations](#can-fd-update).


<a id="mcu-can-device"></a>

## MCU CAN device: App update

F13 and F24 device each provide independent Boot / App projects.
The Tool uses the same CAN Upgrade operations and checks MCU / update requirements using actual BIN and live device metadata.

- BIN size includes trailing CRC; capacity is the available App region.
- App Start uses BIN metadata.
- A manual override provides an additional check value.


<!-- TOOL_DEVICE_MEDIA_BEGIN -->
<a id="device-update-example"></a>

> **Important: default App capacity is F13 119 KiB and F24 247 KiB, protecting the final 1 KiB of Flash in both.**
> **If configured to use the full 120 / 248 KiB, install Boot only with RFP<br>A full-capacity update after CS+ Debug Boot download may cause App malfunction.**
> For paired project configuration, monitor addresses and installation, see [Boot programming methods and Flash tail protection](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).

### Device App update screenshots

- Complete Host Probe first, then select `CAN Upgrade`, Bridge port and the device bitrate on the CAN page.
- The following screenshots use F13 (MCU CAN device); field values come from the loaded BIN and live device.
- Choose operation order according to the reported mode.
- Normal F13 and F24 device CAN App updates have board validation using the same load, discovery, Boot entry, update and App confirmation flow.
- For F24 completion reports and execution screenshots, see [F24 device update results](#f24-device-update-example).
- Full [Field and status interpretation](https://released.github.io/slide_simple_renesas_isp_tool/#tool-ui-fields) is maintained in Tool operation.


#### 1. Load Device App BIN

- Select `RL78_F13_Boot_loader_CAN_app_update.bin` using `Load Update Image`; check MCU, App version, Metadata VALID and CRC MATCH.
- Before Discover, LIVE information is N/A.
- Offline validation does not establish a device connection.


[![CAN loads Device App BIN and checks offline metadata](images/tool_operation/tool_CAN_update1_load_image.jpg)](images/tool_operation/tool_CAN_update1_load_image.jpg)

#### 2. Discover Target

- `Discover Target` reads current mode, Boot and installed App information.
- The screenshot shows `APPLICATION MODE`; Enter Boot is next.
- If it reports `BOOTLOADER MODE`, proceed to step 4.


[![Discover Target reports the running Device App](images/tool_operation/tool_CAN_update2_discover_target.jpg)](images/tool_operation/tool_CAN_update2_discover_target.jpg)

#### 3. Enter Boot and operation wait time

Press `Enter Boot` and wait for DEVICE TARGET to report `BOOTLOADER MODE` and prerequisite Ready.

- In F13 Boot, **when the original App is valid and START has not been accepted after ENTER**, approximately **30 seconds without an eligible CAN request** returns to the original App.
- This is an inactivity timer, not a fixed 30-second wait after ENTER.
- An eligible request such as INFO refreshes the timer.
- A long confirmation-dialog wait may allow the device to return to App, preventing immediate update.


- Run `Discover Target` again in that case.
- If in App, `Enter Boot` again, confirm current Boot state and run `Start Device Update`.
- Previously displayed Boot information does not guarantee continuous connectivity.
- For an invalid original App, accepted START or error-handling behavior, see [Boot timeout and update states](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision). The return-to-original-App condition does not apply.


[![Confirm Boot mode and Ready after Enter Boot](images/tool_operation/tool_CAN_update3_enter_boot.jpg)](images/tool_operation/tool_CAN_update3_enter_boot.jpg)

#### 4. Confirm and start the update

- Press `Start Device Update`, check MCU, file, version, size, CRC and write range in the confirmation dialog, then confirm writing.
- If state changes, Boot is not ready or a timeout occurs, refresh mode using step 3 and recheck update requirements.
- The Tool rereads mode before the actual update.
- `Device is no longer in Boot; update not started.` means no update started; Discover / Enter Boot again.


[![Check image and Flash range before Device update](images/tool_operation/tool_CAN_update4_start_update.jpg)](images/tool_operation/tool_CAN_update4_start_update.jpg)

#### 5. Update in progress

- Observe phase, progress and Log.
- Maintain power and the CAN connection.
- `Cancel` cancels the current operation; `Close COM` cancels and closes the connection.
- Loss of communication after START acceptance does not use step 3's automatic return-to-original-App behavior.
- For cancellation, errors and incomplete images, see the Boot state chapter.


[![Device App phased update and progress](images/tool_operation/tool_CAN_update5_during_update.jpg)](images/tool_operation/tool_CAN_update5_during_update.jpg)

#### 6. Update completion and App confirmation

- Only after END / CRC, APP_READY and live INFO checks complete does the Tool show `[COMPLETE]` and Device App update complete.
- Normal completion stops Host CAN and retains COM (Host UART) for App and board-function checks.
- DEVICE TARGET returning to N/A and requesting another Discover therefore indicates completed cleanup.
- If App or CAN STOP remains unconfirmed, follow [Completion guidance and next steps](https://released.github.io/slide_simple_renesas_isp_tool/#update-completion) without automatic rewriting.
- The Tool automatically saves the Firmware update report.
- Use `Open Last Report` under `Logs & Reports` at bottom right. See [Update reports](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report).


[![Device update confirms App, stops CAN and retains COM](images/tool_operation/tool_CAN_update6_after_update.jpg)](images/tool_operation/tool_CAN_update6_after_update.jpg)

```mermaid
flowchart TD
    LOAD["Load Device App BIN<br/>Check metadata / CRC"] --> DISCOVER["Discover Target / live information"]
    DISCOVER --> MATCH{"MCU / partition / update policy match?"}
    MATCH -->|No| STOP["BLOCKED / show reason"]
    MATCH -->|Yes| MODE{"Currently in App mode?"}
    MODE -->|Yes| ENTER["Enter Boot / confirm Boot Ready"]
    MODE -->|Already in Boot| UPDATE["Start Device Update / accept START"]
    ENTER --> WAIT{"State before START acceptance"}
    WAIT -->|Still in Boot / confirm writing| UPDATE
    WAIT -->|Original App valid / inactivity expires| RETURN["Returned to original App<br/>Discover again, then Enter Boot"]
    RETURN --> DISCOVER
    UPDATE --> END["Transfer / END validation / reset"]
    END --> APP["Confirm APP_READY and live INFO"]
    APP --> DONE["Stop Host CAN / retain COM<br/>Show completion or stop warning"]
```

<a id="f24-device-update-example"></a>

### F24 (MCU CAN device): update results and App execution

F24 device normal CAN App updates are confirmed end to end: paired Boot validates the image and writes App,
END / CRC passes, APP_READY is reported after reset, and the Tool checks live INFO and stops Host CAN.
Use the six steps above, selecting `RL78_F24_Boot_loader_CAN_app_update.bin` instead,
and check the F24 device's own MCU, target, Flash layout and IRQ ABI.

#### Update report

`PASS | CAN device update` and `[COMPLETE]` in the HTML report indicate completed writes, CRC and App startup confirmation,
without judging success solely from 100% progress. The screenshot uses Host Link 115200 and Classical CAN 500K.

[![F24 device CAN App report shows PASS and confirmed App startup](images/tool_operation/firmware_update_report.png)](images/tool_operation/firmware_update_report.png)

| Report item | Interpretation |
| --- | --- |
| `Target before operation` | Pre-update device mode and installed App<br>Not the post-update version |
| `Input bytes` | Length of the App BIN loaded and transmitted in this run, separate from Flash capacity |
| `App version / Build / Image bytes` comparison | The live values in the full HTML match the loaded BIN, identifying this App after restart |
| `CAN stopped; Host COM remains open` | Stop CAN after App confirmation and retain Host COM<br>Discover again before the next update |

Opening, full fields and error interpretation are maintained in [Update reports](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report).

#### Device UART execution record

- UART shows `boot-validated`, `CAN update: completed` and a `log(timer)-V1` counter incrementing from 0.
- Together with Tool APP_READY / live INFO, this confirms App startup and continued timer / main-loop operation.
- V1 is an editable observation tag, not a replacement for the metadata version.
- For its edit location, see [App runtime tags](https://released.github.io/slide_boot_loader_for_RL78/#device-app-runtime-log).


[![F24 device App UART shows V1 and an incrementing counter after update](images/tool_operation/MCU_F24_Device_app_log.png)](images/tool_operation/MCU_F24_Device_app_log.png)

These results confirm normal 115200 Host Link / 500K CAN updates and App execution.
For 250K / 1M, prolonged stress, other IRQ, cancellation, disconnection and power-loss recovery, retain separate results under the [Board validation matrix](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation).
<!-- TOOL_DEVICE_MEDIA_END -->

<a id="can-upgrade-performance"></a>

### Update speed and records

Each 64-byte block uses one ACK; each raw frame carries up to 8 bytes.
Image size, Host Link / CAN rates, Flash and trace load jointly determine update duration.

Retain BIN, interface rates, duration, CRC and retry / error / overflow counters for measurements.
Packet and Flash handling details are maintained in the layer-by-layer walkthrough below.

[CAN FD operations](can-fd.html).

---

[Previous: Fields, update confirmation and reports](status-and-reports.html) · [Guide home](index.html) · [Next: CAN update walkthrough](can-protocol.html)
