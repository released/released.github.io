[Knowledge base](../)

<a id="article_top"></a>

# Firmware Upgrade UART Tool Operation Guide

Use `FirmwareUpgradeUartTool.exe` to update a compatible Boot/App over a USB-UART adapter connected directly to the MCU.

The example uses the U5L4 framed UART ISP pair, with **COM11** for ISP and **COM7** for the separate diagnostic terminal. The App in the sample Log is **ISP-DEMO-B v1.0.1**, 21,852 bytes, CRC32 `D25BE831`. COM numbers, file size and CRC depend on the adapter and BIN.

<a id="connection-and-workflow"></a>

## Connection and workflow

- Connect adapter TX to MCU ISP RX, adapter RX to MCU ISP TX, and share GND. Match the MCU I/O voltage and use TTL/CMOS signaling. The connection uses 8-N-1 without flow control.
- Keep the diagnostic terminal on its own UART. The Tool needs exclusive access to the ISP COM.
- Install a compatible Boot and use the App update BIN from its paired project. In the U5L4 example, RLIN30 carries ISP at 115200 baud and RLIN31 carries the diagnostic Log. Perform the update in standalone mode after exiting the e² studio Debug session.

<a id="step-1"></a>

### 1. Select the COM and mode, then open and sync

1. In the first row, select the ISP adapter under **COM** and set **Device baud** to the firmware setting. Use **Refresh** if the adapter is missing.
2. In the second row, select **Direct UART** under **Mode** and click **Open + Sync Device**. For a firmware pair with the matching XMODEM receiver, select **Direct XMODEM**.
3. Check that the group shows the expected MCU and its current **App** or **Boot** role.

Tool Log excerpt from the U5L4 connection

```text
[21:22:25] Direct UART open/sync: COM11 / 115200 / 8-N-1. No Host Link probe or bridge commands.
[21:22:25] Direct sync connected. Idle INFO probes continue; Cancel pauses sync, Close COM stops it.
```

If the COM opens before the MCU responds, the Tool shows `COM open / waiting for sync` and continues read-only INFO probes. Use **Discover / Resume Sync** to explicitly read the current role or restart paused probing. The first line below shows a successful discovery after an earlier connection.

```text
[21:33:08] Live U5L4 / R7F711002AEBFP | Boot | UART / 115200 / 8-N-1 | target 0x00005504; installed metadata read only when valid App is reported.
```

<a id="step-2"></a>

### 2. Load and validate the App BIN

1. Select **Load App BIN** and open the paired project's `_update.bin`.
2. Check **File size**, **Calculated CRC32** and **Trailer CRC32**. The example shows `21852 bytes` and `0xD25BE831` in both CRC fields.
3. Confirm **CRC comparison** is `MATCH` and **Metadata** is `VALID`. Use **Details / Preflight** to check the live MCU, interface, App address, partition, and policy.

The Tool displays `Idle / BIN inspected` after the local inspection. The Tool Log shows the generic completion line below. File size, CRC and Metadata appear in the BIN validation fields.

```text
Operation completed: Operation completed.
```

<a id="step-3"></a>

### 3. Select the path for the current device state

| Current state | Action | Expected feedback |
| --- | --- | --- |
| A valid App is running and the Tool shows **App** | Click **Enter Boot** once. Wait for the Tool to confirm **Boot**, then continue to the update. | Tool Log shows the Boot confirmation below. On U5L4, COM7 shows `ISP ENTER reply complete; reset to Boot`. |
| No valid App is installed and the Tool shows **Boot** | Proceed directly to **Start Device Update** after the BIN checks. | On U5L4, COM7 shows `App blank/invalid; Boot recovery required`. The Tool discovery line shows `\| Boot \|`. |
| A valid App exists but the MCU is already in **Boot** | Confirm the live role is **Boot** and continue to the update before the valid-App inactivity window expires. | The device role remains **Boot** until it returns to App or enters an update. |

Expected Tool Log when **Enter Boot** is acknowledged

```text
ISP Boot confirmed. Start Device Update before the valid-App inactivity window expires.
```

If ENTER's reply is unconfirmed, the Tool checks the live state using read-only INFO. Continue only after the Tool confirms Boot. ENTER is sent once.

<a id="step-4"></a>

### 4. Start the update and follow the stages

1. Click **Start Device Update**.
2. Confirm the target and COM in the dialog. Keep device power on through startup confirmation.
3. Check the progress field while the Tool transfers the image. In Direct UART, metadata and data transfer show progress here. The Tool Log summarizes the confirmed result later. The U5L4 diagnostic Log can be viewed on COM7 in parallel.

| Tool progress | Device or Tool evidence |
| --- | --- |
| `1/5 Metadata` | The Tool sends the validated 256-byte Metadata to Boot. |
| `2/5 Start` | The U5L4 diagnostic Log shows `ISP START bytes=21852 CRC32=0xD25BE831`. |
| `3/5 Write` | Progress advances as the receiver accepts data. On U5L4, `ALIVE ... mode=BOOT active=1` shows that the update session is active. |
| `4/5 END CRC` | The device verifies the image CRC. Once the reply is acknowledged, the Tool starts App confirmation. |
| `5/5 Confirm App` | The Tool waits through the restart, checks APP_READY and compares all installed Metadata bytes. |

```text
[21:33:17] ISP END CRC acknowledged; waiting for APP_READY and installed identity. No automatic rewrite.
```

<a id="step-5"></a>

### 5. Confirm the running App and save the result

Check for **App confirmed** and the `[COMPLETE]` log. The Tool checks the END acknowledgment, the running App and all 256 installed Metadata bytes before it reports success.

```text
[21:33:18] UART ISP; input=21852; CRC32=0xD25BE831; END acknowledged; APP_READY and all256 installed metadata bytes match.
[21:33:18] UART program state: last confirmed=app_confirmed; START=acknowledged; END/EOT=acknowledged; accepted bytes=21852 (session acceptance); END/EOT ms=14
[21:33:18] Report: JSON / HTML saved for this operation.
[21:33:18] Operation completed: [COMPLETE] App CRC and startup confirmed; device bus released; COM open.
```

The corresponding U5L4 COM7 diagnostic Log shows the transition to App

```text
ISP END CRC verified; reply complete; reset to App
U5L4 UART ISP App | ISP-DEMO-B | v1.0.1 build=20261221 | LED toggle=125 ms
App valid bytes=21852 CRC32=0xD25BE831
APP_READY; RLIN30 ISP; RLIN31 Log; Z/z = normal reset
```

Use **Open Last Report** to open the saved report. Successful, failed and canceled updates generate a JSON/HTML report beside the EXE under `reports/`. Use **Start Log** before an operation and **Stop Log** afterward to retain the Tool Log as UTF-8 text. Use **Close COM** when the port is no longer needed. The example shows `COM closed: COM11.`.

<a id="direct-display-and-sync"></a>

## Direct display and sync

- Opening COM enables read-only INFO across MCU reboot. Idle probes pause during explicit commands or while the device reports an active update. **Cancel** pauses idle sync and **Discover / Resume Sync** starts it again.
- **Close COM** releases the port for changes to COM, Mode or Device baud.
- A live INFO reply confirms the device role and reported identity. A device reporting a valid installed App must also return its complete Metadata. Before a write, the worker rechecks the live target and the loaded BIN.
- The status line `Operation completed: Operation completed.` may come from opening COM, discovery or local BIN loading. For an update, look for `app_confirmed` and `[COMPLETE]`.

<a id="device-contract"></a>

## Device contract

| Mode | Data and final exchange |
| --- | --- |
| **Direct UART** | Framed ISP control and ordered WRITE payloads up to 64 bytes, followed by one END. |
| **Direct XMODEM** | Framed ISP control, receiver CRC handshake (`C`), 128-byte XMODEM-CRC blocks, and one EOT. APP_READY and installed Metadata confirmation still follow the final ACK. |

The U5L4 example uses **Direct UART**. Direct XMODEM requires a matching Boot/App contract and an XMODEM-CRC128 receiver in Boot. The Tool's shared progress labels include `4/5 END CRC` in both modes. XMODEM completes its transfer with EOT.

<a id="porting"></a>

## Porting to an MCU project

Bring the ISP receive/reply path up in **both Boot and App**. Start from the firmware pair for the chosen MCU and transport. The paths below are from the U5L4 reference pair.

- **ISP UART and timing.** In `src/App`, integrate `drv_isp_uart.c`, `board.c`, `timer_service.c` and their headers. Adapt the target clock, pin mux, UART RX/TX and IRQ/vector bindings using `src/config/config.h` as a reference. Keep the Log UART on a separate channel.
- **Framing and device operations.** In `src/Middleware/isp`, integrate `isp_protocol.c`, `isp_device.c` and their shared headers. Use `IspStreamFeed`, `IspDeviceProcess` and `IspEncode` in the foreground receive loop. The `INFO` (`0x01`) reply carries the Boot/App role, identity, transport, baud, partition and installed-image state.
- **Boot and App integration.** Wire `hardware_init()` and `loop()` in `src/App/custom_func.c`. Use `boot_session.c` for the Boot residence and handshake. Adapt `drv_handoff.c` and startup/vector files to the target. On `ENTER` (`0x02`), App sends the complete reply before requesting reset into Boot. Build each role with its project defines.
- **Metadata and image.** Keep `u5l_image.c`, its contract headers, `user_def.h`, `section.ld` and image packaging consistent. Bind `READ_METADATA` (`0x08`) and `APP_READY`. Match target ID, part, App start and capacity, IRQ ABI, version policy and CRC.
- **Flash and optional XMODEM.** Bind App-range erase, program, read and verify through the Boot user layer `drv_flash.c` and the target's supported Flash driver. For Direct XMODEM, integrate the matching receiver and EOT/CRC completion path from a compatible XMODEM Boot sample.

Validate integration in this order

1. **Boot-only sync.** With a blank App slot, use **Open + Sync Device** and confirm the correct **Boot** role and identity. A blank App can sync through INFO before any Flash operation.
2. **App sync.** With a valid App, confirm **App** and a complete installed Metadata read. The PC checks the reported role, transport and image contract even when UART bytes are arriving.
3. **App to Boot.** Click **Enter Boot** once and confirm the same target now reports **Boot**. Check the complete ENTER reply and reset on the diagnostic UART.
4. **End-to-end test.** Build the matching App in e² studio for the U5L4 example, load the resulting `_update.bin`, and check the final CRC, APP_READY and all 256 installed Metadata bytes after updating.

<a id="results-and-recovery"></a>

## Results and recovery

- For `Direct sync pending` or a missing reply, check the ISP COM, baud, protocol, crossed TX/RX, common ground and logic voltage. Read the separate MCU startup Log and use **Discover / Resume Sync** to recheck the current state.
- For a failed update, preserve **Error Details**, the report and the MCU Log. `accepted bytes` describes session acceptance. Installed CRC and APP_READY provide the final result.
- If END or EOT is unconfirmed, keep device power and use read-only discovery to establish the live state. The Tool sends the final command once. XMODEM can retry an identical data block under its block-ACK rules.
- Host Link/MCU bridge counters show **NOT_APPLICABLE** on the direct connection. Device UART diagnostics, when supported, are snapshots of the device's current run.
