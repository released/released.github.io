[Knowledge base](../)

<a id="article_top"></a>

# Simple Renesas UART ISP Tool

Direct UART ISP tooling for R-Car U5L, including firmware updates, log interpretation and Boot/App integration.

Use `FirmwareUpgradeUartTool.exe` to install an App BIN over a USB-UART adapter connected directly to the MCU. The MCU needs a compatible ISP Boot already installed.

The example uses these R-Car U5L4 Basic Boot Loader projects.

- Boot: `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART`
- App: `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app`

The data connection uses framed UART ISP. The ISP COM is the USB-UART adapter connected to RLIN30. The diagnostic COM is the onboard VCOM connected to RLIN31. Use the port names currently shown in Windows Device Manager and match them to the adapter wiring. The log excerpts use `<ISP COM>` for the port selected in the Tool.

The text logs below retain the hardware example from Tool v0.1.0.006, updating **ISP-DEMO-B v1.0.1** to **ISP-DEMO-C v1.0.2**. Both BINs are 21,684 bytes, with CRC32 values `375F6FA9` and `1878DDEC`, respectively.

The screenshots show several operations in Tool v0.1.0.009. COM numbers and local paths are masked. The values shown depend on the BIN selected for each operation.

<a id="connection-and-workflow"></a>

## Connection and workflow

- Connect adapter TX to MCU ISP RX, adapter RX to MCU ISP TX, and share GND. Match the MCU I/O voltage and use TTL/CMOS signaling. The connection uses 8-N-1 without flow control.
- Keep the diagnostic terminal on its own UART. The Tool needs exclusive access to the ISP COM.
- After installing the Boot in e² studio, exit Debug and check the diagnostic UART for a Boot or App startup message. Update the paired App BIN in standalone mode. In the U5L4 example, RLIN30 carries ISP at 115200 baud and RLIN31 carries the diagnostic log.

<a id="step-1"></a>

### 1. Select COM and Device baud, then open and sync

1. In the first row, select the ISP adapter under **COM** and set **Device baud** to the firmware setting. Use **Refresh** if the adapter is missing.
2. Click **Open + Sync Device** to open the Direct UART ISP connection.
3. Check that the group shows the expected MCU and its current **App** or **Boot** role.

![Direct connection panel with COM, Device baud, Refresh and Open + Sync Device controls](screenshots/direct-connection.png)

*In **Direct connection**, select the ISP adapter and Device baud, then click **Open + Sync Device**.*

Tool Log excerpt from the U5L4 connection

```text
[21:22:25] Direct UART open/sync: <ISP COM> / 115200 / 8-N-1. No Host Link probe or bridge commands.
[21:22:25] Direct sync connected. Idle INFO probes continue; Cancel pauses sync, Close COM stops it.
```

If the COM opens before the MCU responds, the Tool shows `COM open / waiting for sync` and continues read-only INFO probes. Use **Discover / Resume Sync** to explicitly read the current role or restart paused probing. These hardware Log excerpts show discovery in each device role.

```text
[21:33:08] Live U5L4 / R7F711002AEBFP | Boot | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
[22:02:01] Live U5L4 / R7F711002AEBFP | App | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
```

<a id="step-2"></a>

### 2. Load and validate the App BIN

1. Select **Load App BIN** and open `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app_update.bin` from the App project's `e2studio/Debug` folder.
2. Check **File size**, **Calculated CRC32** and **Trailer CRC32**. Load the 1.0.2 BIN for this example. The UI shows `21684 bytes` and `0x1878DDEC` in both CRC fields.
3. Confirm **CRC comparison** is `MATCH` and **Metadata** is `VALID`. Use **Details / Preflight** to check the live MCU, interface, App address, partition, and policy.

The Tool displays `Idle / BIN inspected` after the local inspection. The Tool Log shows the generic completion line below. File size, CRC and Metadata appear in the BIN validation fields.

```text
[22:02:04] Operation completed: Operation completed.
```

![BIN validation shows size, calculated CRC32, trailer CRC32, MATCH and VALID](screenshots/bin-validation.png)

*Compare both CRC32 fields, then check **MATCH** under **CRC comparison** and **VALID** under **Metadata**.*

<a id="step-3"></a>

### 3. Select the path for the current device state

![Update panel with Enter Boot and Start Device Update disabled before sync](screenshots/update-panel.png)

***Enter Boot** and **Start Device Update** are disabled before sync.*

| Current state | Action | Expected feedback |
| --- | --- | --- |
| A valid App is running and the Tool shows **App** | Click **Enter Boot** once. Wait for the Tool to confirm **Boot**, then continue to the update. | Tool Log shows the Boot confirmation below. On U5L4, the diagnostic terminal shows `ISP ENTER reply complete; reset to Boot`. |
| No valid App is installed and the Tool shows **Boot** | Proceed directly to **Start Device Update** after the BIN checks. | On U5L4, the diagnostic terminal shows `App blank/invalid; Boot recovery required`. The Tool discovery line shows `\| Boot \|`. |
| A valid App exists but the MCU is already in **Boot** | Confirm the live role is **Boot** and continue to the update before the valid-App inactivity window expires. | The device role remains **Boot** until it returns to App or enters an update. |

![Connection status shows App, with Enter Boot enabled and Start Device Update disabled](screenshots/app-before-enter-boot.png)

*When the Tool is synced to **App**, click **Enter Boot** and wait for **Boot** in the connection status.*

When entering Boot from App, the diagnostic terminal shows the completed ENTER reply, then Boot reset request `1` and FACI0 initialization. A `Flash initialization failed` message means Boot will block writes.

```text
[22:02:05.839] ISP ENTER reply complete; reset to Boot
[22:02:05.871] RRAM boot request ready; reset request=1
[22:02:05.871] Flash initialization ready; FACI0
```

The Tool confirms the same device is now in Boot.

```text
[22:02:06] ISP Boot confirmed. Start Device Update before the valid-App inactivity window expires.
```

If ENTER's reply is unconfirmed, the Tool checks the live state using read-only INFO. Continue only after the Tool confirms Boot. ENTER is sent once.

<a id="step-4"></a>

### 4. Start the update and follow the stages

1. Click **Start Device Update**.
2. Confirm the target, COM, BIN size and CRC32 in the dialog. Keep device power on through startup confirmation.
3. Check the progress field while the Tool transfers the image. In Direct UART, metadata and data transfer show progress here. The Tool Log summarizes the confirmed result later. The U5L4 diagnostic Log can be viewed on the diagnostic terminal in parallel.

![Confirm App update dialog showing the MCU, BIN size and CRC32 with Boot status in the background](screenshots/confirm-app-update.png)

*The dialog lists the target MCU, port, BIN size and CRC32. Check these values before writing.*

| Tool progress | Device or Tool evidence |
| --- | --- |
| `1/5 Metadata` | The Tool sends the validated 256-byte Metadata to Boot. |
| `2/5 Start` | The U5L4 diagnostic Log shows `ISP START bytes=21684 CRC32=0x1878DDEC`. |
| `3/5 Write` | Progress advances as the receiver accepts data. On U5L4, `ALIVE ... mode=BOOT active=1` shows that the update session is active. |
| `4/5 END CRC` | The device verifies the image CRC. Once the reply is acknowledged, the Tool starts App confirmation. |
| `5/5 Confirm App` | The Tool waits through the restart, checks APP_READY and compares all installed Metadata bytes. |

The diagnostic terminal shows START acceptance, the active update and completion of the CRC check and reply.

```text
[22:02:15.919] ISP START bytes=21684 CRC32=0x1878DDEC
[22:02:16.906] ALIVE count=11 | mode=BOOT active=1
[22:02:19.186] ISP END CRC verified; reply complete; reset to App
```

The Tool Log for the same update then shows that it is waiting for App startup.

```text
[22:02:19] ISP END CRC acknowledged; waiting for APP_READY and installed identity. No automatic rewrite.
```

![MCU log showing ENTER, Boot reset request 1, START, active=1, END CRC verification and reset request 2](screenshots/mcu-boot-update-log.png)

*In another update, the 125 ms App enters Boot. START accepts 21,692 bytes with CRC32 `41A72C76`. After END CRC verification, the MCU restarts.*

<a id="step-5"></a>

### 5. Confirm the running App and save the result

Check for **App confirmed** and the `[COMPLETE]` log. The Tool checks the END acknowledgment, the running App and all 256 installed Metadata bytes before it reports success. The captured log labels the END state `END/EOT`. Current builds display `END`.

![Tool completion dialog with COMPLETE, JSON and HTML reports and App confirmed](screenshots/tool-update-complete.png)

*The Tool shows **App confirmed** after checking the END response, App startup and all 256 bytes of installed metadata.*

```text
[22:02:20] UART ISP; input=21684; CRC32=0x1878DDEC; END acknowledged; APP_READY and all256 installed metadata bytes match.
[22:02:20] UART program state: last confirmed=app_confirmed; START=acknowledged; END/EOT=acknowledged; accepted bytes=21684 (session acceptance); END/EOT ms=14
[22:02:20] Report: JSON / HTML saved for this operation.
[22:02:20] Operation completed: [COMPLETE] App CRC and startup confirmed; device bus released; COM open.
```

The diagnostic terminal shows reset request `2` after the update, the new App version and CRC, then `APP_READY` and one `ALIVE` line per second.

```text
[22:02:19.186] RRAM boot request ready; reset request=2
[22:02:19.219] U5L4 UART ISP App | ISP-DEMO-C | v1.0.2 build=20261221 | LED toggle=125 ms
[22:02:19.250] App valid bytes=21684 CRC32=0x1878DDEC
[22:02:19.250] APP_READY; RLIN30 ISP; RLIN31 Log; Z/z = normal reset
[22:02:20.221] ALIVE count=1 | mode=APP demo=ISP-DEMO-C LED toggle=125 ms active=0
[22:02:21.240] ALIVE count=2 | mode=APP demo=ISP-DEMO-C LED toggle=125 ms active=0
```

![MCU log confirms App validity, CRC32 41A72C76, LED toggle=1000 ms, APP_READY and ALIVE](screenshots/mcu-app-ready-log.png)

*The board update with Tool v0.1.0.009 confirmed 21,692 bytes, CRC32 `41A72C76` and all 256 bytes of installed metadata. The diagnostic log shows **ISP-DEMO-B v1.0.1**, `LED toggle=1000 ms`, `APP_READY` and one `ALIVE` line per second.*

Use **Open Last Report** to open the saved report. Successful, failed and canceled updates generate a JSON/HTML report beside the EXE under `reports/`. Use **Start Log** before an operation and **Stop Log** afterward to retain the Tool Log as UTF-8 text. Use **Close COM** when the port is no longer needed. The example shows `COM closed: <ISP COM>.`.

![Log and reports panel with Start Log, Stop Log, Open Last Report and saved COM absent messages](screenshots/log-reports.png)

*Use **Log / reports** to record a log or open a report. If **Saved COM is absent** appears, select the ISP adapter again in the connection panel.*

<a id="direct-display-and-sync"></a>

## Direct display and sync

- Opening COM enables read-only INFO across MCU reboot. Idle probes pause during explicit commands or while the device reports an active update. **Cancel** pauses idle sync and **Discover / Resume Sync** starts it again.
- **Close COM** releases the port for changes to COM or Device baud.
- A live INFO reply confirms the device role and reported identity. A device reporting a valid installed App must also return its complete Metadata. Before a write, the worker rechecks the live target and the loaded BIN.
- The status line `Operation completed: Operation completed.` may come from opening COM, discovery or local BIN loading. For an update, look for `app_confirmed` and `[COMPLETE]`.

<a id="device-contract"></a>

## Device contract

The Tool uses framed UART ISP. Each WRITE carries up to 64 bytes and the Tool sends END once. After Boot acknowledges END, the Tool checks APP_READY and all installed Metadata bytes.

<a id="boot-app-flow"></a>

## Boot and App flows

### Boot startup, handshake and update

```mermaid
flowchart TD
  accTitle: R-Car U5L Boot entry conditions and UART ISP update
  accDescr: Boot checks the installed App. A reset after an update goes directly to the verified App. Other valid App states follow the handshake window. An invalid App stays in recovery.
  Reset([Reset into Boot]) --> Check[Initialize FACI0 and ISP UART, then validate App]
  Check --> Valid{Valid App?}
  Valid -- No --> Ready[Remain in Boot to handle INFO and update commands]
  Valid -- Yes --> Done{Reset request 2?}
  Done -- Yes --> App([Hand off to App])
  Done -- No --> Wait[Wait 500 ms after a normal reset or 30 s after ENTER]
  Wait -- Idle window expires --> App
  Wait -- INFO handshake received --> Ready
  Ready -- Idle with a valid App --> App
  Ready -- START received --> Flash{Flash ready and Metadata and range checks passed?}
  Flash -- No --> Ready
  Flash -- Yes --> Write[Accept WRITE and program the App partition]
  Write --> End{Full CRC valid and END reply complete?}
  End -- No --> Hold[Remain in Boot and inspect the device state]
  End -- Yes --> Again[Set request 2 and reset]
  Again --> Reset
```

### App startup, synchronization and ENTER

```mermaid
flowchart TD
  accTitle: R-Car U5L App synchronization and ENTER handoff
  accDescr: The verified App announces readiness and replies to read-only queries. It requests reset into Boot only after transmitting a complete ENTER reply.
  App([Boot hands off to App]) --> Ready[Initialize ISP UART and report APP_READY]
  Ready --> Loop[Handle foreground commands and log ALIVE once per second]
  Loop -- INFO or READ_METADATA --> Info[Reply with App identity or installed Metadata]
  Info --> Loop
  Loop -- Valid ENTER --> Reply{ENTER reply completely sent?}
  Reply -- No --> Loop
  Reply -- Yes --> Boot([Set request 1 and reset into Boot])
```

<a id="porting"></a>

## Porting to an MCU project

Bring the ISP receive/reply path up in **both Boot and App**. Start from the firmware pair for the chosen MCU and transport. The paths below are from the U5L4 reference pair.

- **ISP UART and timing.** In `src/App`, integrate `drv_isp_uart.c`, `board.c`, `timer_service.c` and their headers. Adapt the target clock, pin mux, UART RX/TX and IRQ/vector bindings using `src/config/config.h` as a reference. Keep the Log UART on a separate channel.
- **Framing and device operations.** In `src/Middleware/isp`, integrate `isp_protocol.c`, `isp_device.c` and their shared headers. Use `IspStreamFeed`, `IspDeviceProcess` and `IspEncode` in the foreground receive loop. The `INFO` (`0x01`) reply carries the Boot/App role, identity, transport, baud, partition and installed-image state.
- **Boot and App integration.** Wire `hardware_init()` and `loop()` in `src/App/custom_func.c`. Use `boot_session.c` for the Boot residence and handshake. Adapt `drv_handoff.c` and startup/vector files to the target. On `ENTER` (`0x02`), App sends the complete reply before requesting reset into Boot. Build each role with its project defines.
- **Metadata and image.** Keep `u5l_image.c`, its contract headers, `user_def.h`, `section.ld` and image packaging consistent. Bind `READ_METADATA` (`0x08`) and `APP_READY`. Match target ID, part, App start and capacity, IRQ ABI, version policy and CRC.
- **Flash operations.** Bind App-range erase, program, read and verify through the Boot user layer `drv_flash.c` and the target's supported Flash driver.

Validate integration in this order.

1. **Boot-only sync.** With a blank App slot, use **Open + Sync Device** and confirm the correct **Boot** role and identity. A blank App can sync through INFO before any Flash operation.
2. **App sync.** With a valid App, confirm **App** and a complete installed Metadata read. The PC checks the reported role, transport and image contract even when UART bytes are arriving.
3. **App to Boot.** Click **Enter Boot** once and confirm the same target now reports **Boot**. Check the complete ENTER reply and reset on the diagnostic UART.
4. **End-to-end test.** Build the matching App in e² studio for the U5L4 example, load the resulting `_update.bin`, and check the final CRC, APP_READY and all 256 installed Metadata bytes after updating.

<a id="results-and-recovery"></a>

## Results and recovery

- For `Direct sync pending` or a missing reply, check the ISP COM, baud, protocol, crossed TX/RX, common ground and logic voltage. Read the separate MCU startup Log and use **Discover / Resume Sync** to recheck the current state.
- For a failed update, preserve **Error Details**, the report and the MCU Log. `accepted bytes` describes session acceptance. Installed CRC and APP_READY provide the final result.
- If END is unconfirmed, keep device power and use read-only discovery to establish the live state. The Tool sends END once.
- Host Link/MCU bridge counters show **NOT_APPLICABLE** on the direct connection. Device UART diagnostics, when supported, are snapshots of the device's current run.
