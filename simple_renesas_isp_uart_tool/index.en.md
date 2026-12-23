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

<a id="u5l4-evm-setup"></a>

## EVM and peripherals

| Item | Configuration |
| --- | --- |
| EVM | **Y-RCAR-U5L-176PIN-PB-T1-V1** |
| Target MCU | **R7F711002AEBFP**, R-Car U5L4, QFP176 |
| e² studio U5L Alpha11 Device | **R7F711002EBFP** |
| Main crystal | **20 MHz crystal in J33**, between the MCU socket and J26. J33 is the crystal socket |
| PC connection | **J15 USB-C** for onboard J-Link debug/VCOM. The target board uses a separate external supply |

Board positions refer to the **component side facing up, with J15 at the bottom left and power jacks J17/J19/J24 at the top right**. MCU socket U1 is in the center and SW1 RESET is at the bottom right.

### Power inputs and jumpers

For operation without a main board, use the starter's external **3.3 V** setup or select the external **5 V** input with the onboard regulator. Both configurations use **3.3 V** for MCU I/O and VCOM. Power off before changing wiring or shunts.

| Connection / jumper | Board position / marking | External 3.3 V (starter default) | External 5 V |
| --- | --- | --- | --- |
| J17 GND | Leftmost of the three power jacks at the top right, black | Supply negative | Supply negative |
| J24 3V3 | Rightmost power jack, red | **+3.3 V** | Disconnected |
| J19 5V0 | Middle power jack, red | Disconnected | **+5.0 V** |
| J18, 3.3 V source | Six-pin header below J19/J24 and above J21/J22 | **Bridge 3–6**, other pairs open | **Bridge 1–4**, other pairs open |
| J20, 5 V source | Right of J22, above J13 | All open | **Bridge 3–4**, 1–2 open |
| J21, P3V3 current bridge | Above J13, left of the adjacent vertical headers | **Bridge 1–2** | **Bridge 1–2** |
| J22, P5V0 current bridge | Right of J21 | The 1–2 shunt may remain fitted. This 3.3 V setup does not use 5 V | **Bridge 1–2** |
| J13, I/O and reference supplies | Above LED4–LED7 on the right. From top to bottom, A0VREFH, A1VREFH, E0VCC, E1VCC, SYSVCC and VDDIOF | Bridge **1–2, 4–5, 7–8, 10–11, 13–14, 16–17** in row order | Same as external 3.3 V |

- Use the pin 1 marking to locate J18 pins. External 3.3 V uses **3–6**. Select one source per J13 row.
- Select either external or main-board power. J15 provides debug/VCOM communication.

### Onboard J-Link, VCOM and LED settings

| Item | Board position / marking | Setting | Purpose |
| --- | --- | --- | --- |
| J16 | Directly below J15 at the bottom left, J-Link COM Port and TXD/RXD | **Bridge 1–2 and 3–4** | Connect RLIN31 to onboard VCOM |
| J37 | Leftmost LED CTRL pair above LED10–LED17 at the top left | **Bridge 1–2** | Connect P18_0 to LED10 |
| J9 | Above J15, RA4M2 RESET | Open | Keep onboard J-Link and VCOM running |
| J11 | Upper-left corner of the SEGGER area at the bottom left, DBG I/F | Open | Onboard J-Link configuration |
| J12 | Below the lower-left corner of U1 and above J7/J8, RESET | **Bridge 1–2** | Onboard J-Link reset path. Pins 2–3 hold the MCU in reset |
| J34/J35/J36 | Along the lower edge of the MCU socket, above J25, marked TRST/FLMD/MODE | All open | Normal user/debug mode |
| J29/J38/J31 | Below J27 and above the MCU socket, in left-to-right order | Open | Configuration without a main board |
| SW1 RESET | Bottom right, below the GreenPAK area | **Center OFF** | Normal operating position |

J12 pins 1–2 select the onboard J-Link reset configuration. For the GreenPAK reset path, check the J12 open setting against the matching board manual.

### J25–J28 connector pins and silkscreen

| Header | Connector-local pins | Board silkscreen = MCU package pins | Position relative to the MCU socket |
| --- | --- | --- | --- |
| J25 | 1–44 | 1–44 | Below |
| J26 | 1–44 | 45–88 | Right |
| J27 | 1–44 | 89–132 | Above |
| J28 | 1–44 | 133–176 | Left |

For example, **J28/11** is connector-local pin 11. Locate silkscreen **143** on the board. Jumpers such as J16 and J37 use their own connector pin numbering.

### RLIN31 Log and LED10 from the starter

| Function | MCU port / package pin | EVM contact / jumper | Purpose |
| --- | --- | --- | --- |
| RLIN31 TX | **P00_5 / 24** | J25/24 (silkscreen 24), J16 **1–2** | MCU log → onboard VCOM → PC |
| RLIN31 RX | **P00_4 / 23** | J25/23 (silkscreen 23), J16 **3–4** | PC → onboard VCOM → MCU, Z/z input |
| LED10 | **P18_0 / 143** | J28/11 (silkscreen 143), J37 **1–2** | Heartbeat LED |
| OSTM0 | — | IRQ28 | 1 ms timebase, one ALIVE message per second |

### RLIN30 ISP data wiring for Basic Boot/App

| USB-UART adapter | R-Car U5L4 device | EVM contact |
| --- | --- | --- |
| **TX** | **RLIN30 RX, P00_3 / 21** | **J25/21 (silkscreen 21)** |
| **RX** | **RLIN30 TX, P00_2 / 20** | **J25/20 (silkscreen 20)** |
| **GND** | GND | Board GND, for example J17 |

- ISP and Log use **115200 baud, 8-N-1, no flow control**. Select the RLIN30 adapter in the Tool and open the onboard VCOM through J15 separately in the diagnostic terminal.
- Use **3.3 V TTL/CMOS** TX, RX and GND for ISP. Supply the target separately and leave adapter VCC disconnected. Keep RS-232 voltage off the MCU pins.
- Keep J16 on the native RLIN31 VCOM path. If earlier signal wires connected RLIN30 to J16, power off, remove those two wires and connect the ISP adapter to RLIN30.

Sources: R20UT5415ED0202 Rev.2.02, power and jumper sections and Tables 7.6–7.9, and schematic D020707_04_S11_V0202.

<a id="connection-and-workflow"></a>

## Connection and workflow

After setting up EVM power and wiring, install Boot in e² studio. End the debug session and confirm Boot or App startup on the RLIN31 diagnostic terminal before updating the paired App BIN in standalone mode.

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

This chapter uses the **Direct UART Basic Boot/App** pair. Connect the PC to U5L4 RLIN30 through a USB-UART adapter and use `FirmwareUpgradeUartTool.exe`. The onboard RLIN31 VCOM still carries the diagnostic log. For CAN, CAN FD, I2C or Xmodem, select the matching project from the [U5L F24 Bridge architecture](https://released.github.io/slide_boot_loader_for_U5L/?lang=en#u5l-f24-bridge).

Both original examples are standalone applications. Start a new App project by copying `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART_app` and move the desired application functions into it. The matching Boot is `Sample_Project_R-CAR_U5L4_Basic_Boot_loader_UART`. Keep the matching Boot and partition layout when adding application functions.

<a id="direct-u5l4-app-settings"></a>

### 1. Keep the Basic App entry, image layout and update service

| Check | App project setting |
| --- | --- |
| e² studio project | Keep the Cortex-M33 target and the Basic App source and include paths. Define `ISP_DEVICE_APP` for both C and assembler. If the project is renamed, check the ELF output name and the packaging dependency in `e2studio/makefile.targets`. |
| `src/config/section.ld` | Boot occupies the first 32 KiB. App runs from `0x00008000` through `0x001FFFFF`. Use the Basic App linker configuration for the entry, Metadata, vector table and CRC trailer. |
| `src/PE0/app_entry.s`, `app_metadata.s`, `cstart_pe0.s`, `vecttable_pe0.s` | Keep the MSP/Reset entry at `0x8000`, 256-byte Metadata at `0x8100`, U5V1 descriptor at `0x8200` and the 213-entry App vector table at `0x8800`. Keep one `Reset_Handler`, one `main()` and the VTOR setup. |
| `src/App/custom_func.c`, `drv_isp_uart.c`, `src/Middleware/isp` | Keep ISP service in `hardware_init()` and `loop()`, with RLIN30 reception and framed replies. Use `INFO` to report the App role and ready state, and `READ_METADATA` to return installed Metadata. Poll ISP regularly from the foreground. |
| `src/App/drv_handoff.c`, `.boot_request` | Keep the 16-byte RRAM request at `0x2C000FF0` outside startup clearing. On receiving `ENTER`, finish transmitting the ACK before requesting a Boot reset through the existing reset driver. |
| `src/config/user_def.h`, `u5l_image_contract.h` and packaging | Check App version, build, version policy, target ID `0x5504`, UART rate `115200`, partition and IRQ ABI `U5V1`. If using the example's selectors, enable exactly one of `ENABLE_APP_VER_101` and `ENABLE_APP_VER_102`. Package Metadata and CRC32 in the App project. Boot owns erase and write. |

Initialize the IRQ28 OSTM0 timebase once. IRQ65/66 are shared RLIN3 vectors. Keep `IntFunc_RLIN3_RX` and `IntFunc_RLIN3_ERR` from Basic App and their dispatch for RLIN30 and RLIN31. Add application initialization and periodic work to the existing foreground flow with one `board_init()`, console driver, timer service and `tiny_printf`.

<a id="direct-u5l4-printf"></a>

### 2. Port the UART_printf example

- Move the startup messages, periodic `tick_ms` output, LED10 logic and console key handling that the application needs from `Sample_Project_R-CAR_U5L4_UART_printf/src/PE0/main_pe0.c`. Put startup work in the Basic App `hardware_init()` and periodic work and key handling in `loop()`. Integrate the existing LED and log tasks so each action runs once per period.
- RLIN30 remains the Boot/App ISP data UART. Keep printf and console input on the onboard RLIN31 VCOM through J16 pairs 1–2 and 3–4. Z/z requests a normal reset from the diagnostic console. The Tool's **Enter Boot** uses the ISP data line and RRAM request.
- After updating, read the App role and complete Metadata in the Tool, then check `tick_ms`, keys and LED10 from the diagnostic console. Verify that **Enter Boot** from App synchronizes to Boot.

<a id="direct-u5l4-adc-pwm-capture"></a>

### 3. Port the ADC/PWM/Input Capture example

- Bring in `src/Driver` files `drv_adc.c`, `drv_pwm.c` and `drv_capture.c` with their headers, plus `src/Middleware/signal_values.c` and `.h` from `Sample_Project_R-CAR_U5L4_ADC_PWM_INPUT_CAPTURE`. Merge `CFG_ADC_*`, `CFG_PWM*`, `CFG_CAPTURE_*` and `CFG_TAUJ_CLOCK_HZ` into the Basic App config. Move the peripheral initialization and measurement/key logic from the original `main_pe0.c` into App initialization and foreground work.
- In e² studio, set `U5L_ADCK_SDK` and `U5L_TAUJ_SDK` under **Window → Preferences → General → Workspace → Linked Resources**. Carry over the Renesas ADCK/TAUJ linked sources and include paths used by the example and confirm that they are in the new App Debug build.
- Bind **IRQ57** to `IntFunc_INTTAUJ1I0` in the Basic App `vecttable_pe0.s` and retain IRQ28 and IRQ65/66. Keep the application pinmux, clocks and drivers for ADCK0 scanning, TAUJ3 PWM and TAUJ1 capture. Run measurement and printf as bounded foreground work so ISP polling continues while measurements are active.
- After deployment, keep the ISP and diagnostic wiring and use the ADC/PWM example's peripheral wiring for acceptance. Check ADCK0 scans, both PWM channels, TAUJ1 capture and keys. Enable measurement logs and repeat Tool sync, Metadata read and **Enter Boot**. Accept each port against its own newly built BIN and board results.

<a id="direct-u5l4-first-update"></a>

### 4. Build, update and verify

1. Build Boot and the new App separately in e² studio. Check the App partition, MSP/Reset, vector table and RRAM reservation in the map. Confirm App packaging produces a fresh `*_update.bin`. The original standalone examples link their programs from `0x00000000`. Build the ported Basic App project to produce the update image.
2. On a blank target, install the matching Basic Boot using the [EVM wiring](#u5l4-evm-setup), exit debug and synchronize to **Boot** with the Direct UART tool. If a valid Basic App is running, synchronize to **App**, then use **Enter Boot** and wait for Boot confirmation. For a target running only the original standalone example, first install the matching Basic Boot and have the paired recovery image available. Preserve the boot protection boundaries and board startup settings.
3. Load the new `*_update.bin`. Check the target, size, partition, CRC and Metadata under **Details / Preflight** before starting the update. Success requires END confirmation, **APP_READY** and all 256 bytes of the installed Metadata to match.
4. Check application functions and cold start. Use the ISP data line to read back the App identity and check **Enter Boot**. If the only signs of operation are the RLIN31 log, LED or PWM, check the RLIN30 ISP service and IRQs. If the END result is unknown, maintain power and check the device state through read-only discovery.

<a id="results-and-recovery"></a>

## Results and recovery

- For `Direct sync pending` or a missing reply, check the ISP COM, baud, protocol, crossed TX/RX, common ground and logic voltage. Read the separate MCU startup Log and use **Discover / Resume Sync** to recheck the current state.
- For a failed update, preserve **Error Details**, the report and the MCU Log. `accepted bytes` describes session acceptance. Installed CRC and APP_READY provide the final result.
- If END is unconfirmed, keep device power and use read-only discovery to establish the live state. The Tool sends END once.
- Host Link/MCU bridge counters show **NOT_APPLICABLE** on the direct connection. Device UART diagnostics, when supported, are snapshots of the device's current run.
