[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# Custom Transfer communication validation

Independent F13 / F24 / RH850 Classical CAN and F24 / RH850 CAN FD communication tests.

<a id="custom-transfer"></a>

## Custom Transfer: MCU CAN device communication validation

<!-- TRANSFER_EXAMPLES_BEGIN -->
Custom Transfer uses the device's independent Transfer project.
Tests include DEVICE_INFO, PING, ECHO, PATTERN and STATS, without App Flash erase / write or an update BIN.

### CAN_Transfer example categories

| MCU device / mode | Example sources | Tool settings | Operations and references |
| --- | --- | --- | --- |
| F13 Classical CAN | [RL78_F13_CAN_Transfer](https://github.com/released/RL78_F13_CAN_Transfer) | Classical CAN／500K | [F13 measurement example](https://released.github.io/slide_simple_renesas_isp_tool/#f13-transfer-example) |
| F24 Classical CAN | [RL78_F24_CAN_Transfer](https://github.com/released/RL78_F24_CAN_Transfer) | Classical CAN／500K | [F24 operations and screenshots](https://released.github.io/slide_simple_renesas_isp_tool/#f24-custom-transfer-example) |
| F24 CAN FD | [RL78_F24_CAN_FD_Transfer](https://github.com/released/RL78_F24_CAN_FD_Transfer) | CAN FD／500K／2M、BRS | [CAN FD operations and interrupt reception](https://released.github.io/slide_simple_renesas_isp_tool/#can-fd-custom-transfer) |
| RH850 Classical CAN | [Projects and EVM wiring](https://released.github.io/slide_boot_loader_for_RH850/can-device.html#rh850-can-device) | Classical CAN／500K | Device enables CAN1 / CAN4; test each according to actual wiring |
| RH850 CAN FD | [Projects and FD settings](https://released.github.io/slide_boot_loader_for_RH850/can-device.html#guide-can-device-5) | CAN FD／500K／2M、BRS | Use FD Transfer and check 8-byte commands and 64-byte ECHO |

### Classical CAN operation

1. Program the device Transfer project and power it on.
2. Select Custom Transfer and Classical500K in the Tool.
3. Press `Discover Test Target` and check returned part / target / protocol.
4. Press `Transfer Test`.
5. Compare sequence, command, payload, CRC and counters across PC log, device UART TRACE and analyzer trace.
6. Export results with `Export Summary`.

Request uses standard `0x710`, response `0x711`, with DLC8.
The Payload Byte7 is CRC-8/ATM.

<!-- TRANSFER_EXAMPLES_END -->

<!-- TRANSFER_DIAGNOSTICS_BEGIN -->
<a id="transfer-diagnostics"></a>

### Custom Transfer diagnostics

Device UART (P15 / P16, 115200) startup and errors help correlate initialization, CAN connection and packet handling.

| Device UART field | Meaning and checks |
| --- | --- |
| `CAN init: OK/FAIL`、`result` | CAN initialization result<br>`0x0000` means success; nonzero values follow the MCU driver definition |
| `global_status`／`channel_status` | Raw F24 controller status<br>Retain the full value for diagnostics; do not directly compare status numbers with F13 |
| `stage` | F24 initialization stage<br>`5` means ready; see incomplete `1..4` stages below |
| `CAN config` | Compiled settings: Classical 500K, request `0x710`, response `0x711`, filter `0x710/0x7FF` |
| `STB=P12_LOW/HIGH` | MCU P12 output latch<br>LOW after success and HIGH after initialization failure. This is not a power or pin-voltage measurement |
| `TRACE CT RX/TX` | ID, DLC, full data, sequence, command and CRC<br>TX means driver acceptance, not received CAN ACK |
| `TRACE CT CAN_ERROR` | Captured Classical CAN error flags and names<br>Printed at most once per 250 ms during repeated faults |

| F24 stage 1..4 | Check location | Checks when unsuccessful |
| ---: | --- | --- |
| 1 | driver configuration | Retain result and check SC / clock / CAN configuration |
| 2 | ID／global／channel reset state | Check request ID and controller raw status |
| 3 | start communication | Check driver result and mode transition |
| 4 | communication active | Bounded wait<br>Timeout reports WAITING; check controller / bus state |

F24 `clock status: OK` indicates a passed clock initialization check, not a frequency measurement.
If clock initialization fails, the program retains standby and avoids UART output before clock requirements are met.

- GET_STATS index 7 / 8 / 9 are captured warning / error-passive / bus-off counts; index 11 is the last captured error flags.
- F13 captures them in the error ISR.
- F24 polls and clears observed flags in the main loop, without text formatting in the ISR.
- Hardware flags may merge multiple events; counts represent software captures.
- counter saturates at `0xFFFF`.
- `CLEAR_STATS` resets statistics; a zero record does not establish a measurement free of physical errors.


Packet comparison and measurement conditions:

- Packet comparison: enable Tool `Detailed trace (slower)` and Log, and separately save device UART and analyzer trace.
- F13 receive rule: one standard data `0x710／0x7FF` into RX FIFO0<br>Boot `0x700` and raw-block IDs do not apply to Transfer.
- Link checks: `tools/verify_transfer_filter.ps1 -CheckImage` reads map / MOT to check the actually linked rule table; CS+ builds also run this automatically.
- Startup message: `F13 Custom Transfer: UART0 ready; starting CAN` appears before CAN initialization<br>If absent, check startup / clock / UART; `TX_END` does not establish normal Device main-program execution.
- Speed measurements: set device `CAN_TRANSFER_UART_TRACE_ENABLE` to `0U`, rebuild and disable Tool detailed trace<br>Error capture and GET_STATS remain active.

For complete byte / command / counter definitions, see [Communication test protocol](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/F13_TRANSFER_PROTOCOL.md).
<!-- TRANSFER_DIAGNOSTICS_END -->

An Analyzer can send DEVICE_INFO page0:
ID `0x710`, data `A5 01 01 01 00 00 00 DC`.
The F13 example replies with ID `0x711`, `5A 01 01 01 00 01 00 8D`.
Tool discovery reads each subsequent page in order.

<a id="f13-transfer-example"></a>

### F13 Classical CAN Transfer measurement example

<figure><img src="img/benchmark_pcan.jpg" alt="Custom Transfer request and response"><figcaption>CAN analyzer request / response and error counter.</figcaption></figure>

<figure><img src="img/benchmark_mcu_log.jpg" alt="Device UART TRACE RX/TX"><figcaption>MCU UART sequence, command, payload and CRC messages.</figcaption></figure>

<!-- CUSTOM_TRANSFER_MEDIA_BEGIN -->
<a id="f24-custom-transfer-example"></a>

### F24 (MCU CAN device): Custom Transfer operation example

- The example uses `RL78_F24_CAN_Transfer`, Classical CAN 500K and request / response `0x710／0x711`.
- Operation screenshots and MCU UART correlate discovery, test commands and results.
- Click images to view their original size.


- The F13 App BIN retained above is **OFFLINE** file information; Custom Transfer does not use this BIN.
- The connected device is identified by the **DEVICE TARGET** live reply.
- This example is `R7F124FP`, target `0xF24B`.
- Custom Transfer does not report Boot / App metadata; `N/A` in the corresponding LIVE INFO is normal in this mode.


#### 1. Tool: select communication testing

After Host connection, select `Custom Transfer` and Classical 500K on the CAN page, then run `Discover Test Target`.

[![Tool selects Custom Transfer before device discovery](images/custom_transfer/CAN_custom_transfer_1.png)](images/custom_transfer/CAN_custom_transfer_1.png)

Figure: Host connected, device not yet discovered. This mode uses communication test commands and disables update buttons.

#### 2. MCU UART: Discovery replies

- `DEVICE_INFO` sequence 1..7 replies contain protocol, target, part prefix and capabilities in order.
- RX / TX in the screenshot are `0x710／0x711`, with `crc=OK` for each record.
- The target page's `4B F2` is little-endian `0xF24B`.


[![MCU UART DEVICE_INFO sequence 1 to 7 exchange](images/custom_transfer/CAN_custom_transfer_mcu_log_1.png)](images/custom_transfer/CAN_custom_transfer_mcu_log_1.png)

Figure: Device discovery CAN request / response; compare matching sequence, command, payload and CRC.

#### 3. Tool: Transfer Test completed

After discovery, DEVICE TARGET shows `R7F124FP / 0xF24B / protocol 1.0`.
After `Transfer Test`, Log shows `Custom Transfer test completed successfully` and progress reaches 100%.

[![Tool shows F24 device identity and completed Custom Transfer test](images/custom_transfer/CAN_custom_transfer_2.png)](images/custom_transfer/CAN_custom_transfer_2.png)

- Figure: Normal communication test completion.
- Log `F24 counters: CAN RX=22, TX=22` contains **MCU host** statistics.
- `Custom Transfer statistic[index]` comes from **MCU device** GET_STATS replies.


#### 4. MCU UART: test commands and statistics

Sequence 8..22 corresponds to PING (`0x02`), ECHO (`0x03`), PATTERN_TEST (`0x04`) and GET_STATS (`0x05`).
Each UART request / response shows `crc=OK`, allowing cross-checks with Tool results.

[![MCU UART PING ECHO PATTERN and GET_STATS exchanges](images/custom_transfer/CAN_custom_transfer_mcu_log_2.png)](images/custom_transfer/CAN_custom_transfer_mcu_log_2.png)

Figure: Device test commands and statistics. For Counter definitions and interpretation, see [Custom Transfer diagnostics](#transfer-diagnostics).

- These operation records show normal discovery / communication tests.
- They do not include CAN waveform measurements, fault injection, disconnected recovery or Boot / App erase / write validation.

<!-- CUSTOM_TRANSFER_MEDIA_END -->

<!-- FD_TRANSFER_BEGIN -->
<a id="can-fd-custom-transfer"></a>

## CAN FD Custom Transfer communication tests

Custom Transfer validates MCU CAN host / MCU CAN device transmission and reception without update BIN or Flash erase / write.
The FD example uses the `RL78_F24_CAN_FD_Transfer` independent full-device image, installed with a programmer.
This image includes its own SC project and `hal/can` backend, installed as a standalone Transfer program with a programmer.

- Reception uses RX Message Buffer 0 (64-byte capacity) and interrupts, delivering data to the main loop through an 8-entry RAM queue.
- The Standard 0x710 / mask 0x7FF rule stores only to RXMB0.
- Receive FIFO is disabled; the main loop still polls TX completion.
- The startup message is `CAN RX backend: RXMB0 interrupt -> RAM queue=8 -> main; payload=64 TX=polling`.
- For ISR, queue and main-loop responsibilities, see [Interrupt reception path](#can-fd-transfer-rx-interrupt).


### Operations and checks

| Step | Setting / operation | Expected result |
| --- | --- | --- |
| 1 | Program `DefaultBuild/RL78_F24_CAN_FD_Transfer.hex` | UART115200 shows `FD 500K/2M BRS payload=8/64` and CAN init OK |
| 2 | Tool Open + Probe Host | Host supports CAN FD, standard ID and generic TX_WAIT_RX<br>F24 Host App1.7.0 is supported |
| 3 | CAN TAB → Custom Transfer | BIN and metadata do not participate<br>The retained OFFLINE file above does not represent the live target |
| 4 | CAN FD、Nominal500K、Data2M、RX Filter Metadata/default | standard request0x710／response0x711、mask0x7FF |
| 5 | Discover Test Target | Read 7 DEVICE_INFO pages and display live target / capabilities |
| 6 | Transfer Test | PING / ECHO / PATTERN, 3 FD64 ECHO groups and 12 statistics pass |
| 7 | Disconnect | Other settings can be selected after ending the CAN session |

- Existing Classical device firmware uses Classical CAN and its compiled rate.
- FD mode does not automatically add FD support to Classical firmware.
- Nodes on the test bus must support the selected frame format and rate.
- Bridge Self Test is a separate Classical function, distinct from `Transfer Test` FD64 validation.


```mermaid
flowchart TD
    SELECT["Select Custom Transfer / CAN FD / 500K / 2M"] --> DISC["Discover Test Target / live capabilities"]
    DISC --> SMALL["FD+BRS 8-byte PING / ECHO / PATTERN"]
    SMALL --> CAP{"FD64 capability bit6?"}
    CAP -->|Available| LARGE["3 groups of 64-byte ECHO / 59-byte data and CRC8 checks"]
    CAP -->|None| MISSING["Indicate FD64 validation was not performed"]
    LARGE --> RESULT{"Reply complete and correct?"}
    RESULT -->|Yes| STATS["Read 12 GET_STATS items"]
    RESULT -->|No| FAIL["Record ID / mode / BRS / length / data or CRC errors"]
    STATS --> ALL{"All 12 statistics completed?"}
    ALL -->|Yes| DONE["Full test passes"]
    ALL -->|No| DIAG["Record failed index / compare device STATE and REGS"]
```

### Frame format and capabilities

- Discovery, PING, ECHO, PATTERN and statistics retain 8-byte payload; FD mode uses FDF=1 and BRS=1.
- Classical commands and formats retain their existing behavior.
- The device advertises FD64 through DEVICE_INFO page6 bit6 (0x0040).
- The full example capabilities value is 0x007F.
- Without this capability, the Tool does not treat an 8-byte test alone as a passed 64-byte test.


| 64-byte FD payload location | Request | Response |
| --- | --- | --- |
| byte0 | A5 | 5A |
| byte1 | Protocol major1 | Same as request |
| byte2 | Nonzero sequence | Same as request |
| byte3 | ECHO_FD64 command07 | Same as request |
| byte4..62 | 59 test data bytes | Return all data unchanged |
| byte63 | CRC8-ATM covers byte0..62 | CRC8-ATM covers response byte0..62 |
| CAN frame | standard0x710、FDF/BRS、wire DLC15 | standard0x711、FDF/BRS、wire DLC15 |

- CRC8-ATM uses poly0x07, init0 and no reflection / xorout.
- The Tool tests incrementing, reversed and alternating AA/55 data.
- Each frame has 64bytes actual payload: 5bytes protocol fields and 59bytes test data.
- Device retains the full reply for an identical request replay.
- The same sequence with changed data, a CRC error or invalid 64-byte format is counted and discarded.
- Tool reports failure for mode / BRS / ID / DLC / sequence / data / CRC mismatches.
- Waits and retries retain finite bounds.
- UART trace distinguishes `wire_dlc=15 bytes=64` and lists the full data.
- Disable device UART trace and Tool detailed trace for throughput measurements; retain them for normal test comparison.


<a id="can-fd-transfer-rx-interrupt"></a>

### Interrupt reception path

| Execution context | Work | Corresponding code / configuration |
| --- | --- | --- |
| Hardware reception | standard 0x710 writes RXMB0 and raises INTRCANGRVC | `add_rule()`<br>RMNB=0x0701, RMIEC=0x0001<br>Physical vector 0x4C |
| Renesas ISR | Capture source and acknowledge / clear RMND, then invoke callback | `r_can_glb_rxmb_isr()`<br>`CAN_CFG_INTRCANGRVC_USE=1` |
| Callback | Call InHandler, copy complete header / payload, then publish queue head | `my_can_glb_rxmb_callback()`、`R_CAN_ReadRXMBInHandler()` |
| Main loop | Read the queue, validate frame format, protocol and CRC, then handle request / reply and UART log | `Device_CanRead()`、`CAN_TransferProtocol_Process()` |

- The ISR already handles RMND, so callback uses `R_CAN_ReadRXMBInHandler()`.
- This API saves / restores the RAM window and checks for overwrite during reads.
- ISR does not parse protocols, print UART text or wait for TX.
- The main loop only consumes RAM queue and does not read RXMB0 directly by polling.


```mermaid
flowchart TD
    BUS["FD+BRS request / standard 0x710"] --> MB["RXMB0 / 64-byte payload"]
    MB --> IRQ["INTRCANGRVC / vector 0x4C / vendor ISR"]
    IRQ --> READ["Acknowledge RMND / callback / ReadRXMBInHandler"]
    READ --> VALID{"Read successful without overwrite?"}
    VALID -->|No| DROP["Record overwritten or api_errors / return"]
    VALID -->|Yes| SPACE{"RAM queue has room?"}
    SPACE -->|No| FULL["Drop new item / increment drops / preserve existing order"]
    SPACE -->|Yes| QUEUE["Copy header and payload / publish head / return"]
    QUEUE --> MAIN["Main loop dequeues / releases tail"]
    MAIN --> CHECK["Format and CRC / protocol handling / UART log"]
    CHECK --> TX["Reply on 0x711 / poll TX completion"]
```

- The RAM queue holds 8 complete messages.
- The implementation uses 9 slots to distinguish empty from full.
- ISR is the sole producer and the main loop the sole consumer; slot ownership changes only after the complete copy.
- When the queue is full, drop new arrivals and accumulate `drops`.
- Do not overwrite unprocessed data.
- RXMB0 itself still holds only one hardware message.
- Hardware overwrite during reads and RAM queue fullness are counted separately.
- This configuration belongs to the standalone Transfer image.
- For update-project receive configuration, see [FD device projects](https://released.github.io/slide_boot_loader_for_RL78/#can-fd-device-engineering).


- This Custom Transfer interrupt receive configuration passed normal request / reply board validation.
- The result covers communication testing.
- Validate Flash updates, full queue, continuous traffic and power interruption separately.


<a id="can-fd-transfer-diagnostics"></a>

### Timeout and RXMB / TX diagnostics

`Host returned TIMEOUT for command 0x21.` means the Host returned a CAN transaction timeout through UART.
Interpret separately from `Host Link response timeout after retries.`, where the PC received no Host UART reply.
The Tool retains the original error and also shows `attempts`, `last_tx_result` and the failed `GET_STATS index`.

| Tool diagnostics | Meaning / checks |
| --- | --- |
| `attempts=2` | Host made two CAN transaction attempts, including the initial transmission |
| `last_tx_result=2 (TX_END)` | The final CAN TX completed<br>Does not establish that device software dequeued or processed the request |
| `TRANSMITTING`／`ABORT_OVER`／`END_WITH_ABORT` | Transmission did not complete normally or included abort<br>Check together with final CAN controller status |
| `invalid diagnostic payload` | Reply length or reserved fields differ; Tool does not interpret it as a valid TX result |
| `GET_STATS index=3` | Stopped while reading the device TX failure counter<br>Does not mean the counter itself caused the fault |

- Device `CAN_TRANSFER_RUNTIME_DIAGNOSTICS_ENABLE` follows `CAN_TRANSFER_UART_TRACE_ENABLE` by default.
- When enabled, initialization, every 16 received messages and TX anomalies print `TRACE CT STATE`, `TRACE CT IRQ` and two `TRACE CT REGS` lines.
- Without new reception, idle snapshots print at most once per second, for at most three consecutive groups.
- Reception restarts the count.
- Idle snapshots also appear during normal waiting and do not alone indicate an error.


| Device UART field | Meaning |
| --- | --- |
| `reason` | `INIT`, `RX_CHECKPOINT`, `IDLE_WAIT` or the specific TX timeout / abort reason |
| `tick`／`seq`／`cmd` | device tick and most recently received protocol sequence / command<br>Not PC time |
| `sw_tx` | Software state: 0 idle, 1 sending, 2 aborting, 3 fault<br>A sending snapshot may simply precede completion polling |
| `rx`／`tx`／`last_driver`／`errors` | Software RX / TX counts, latest HAL result and captured CAN error flags |
| `RMNB` | RXMB configuration<br>This example uses 0x0701: 1 RXMB with 64-byte capacity |
| `RMND` | Receive completion flag<br>bit0=1 means RXMB0 has a new message; vendor ISR acknowledges / clears it |
| `reads`／`overwritten` | Successful receive API reads / overwrite detections during reads; both are saturating 16-bit software observation counts |
| `before`／`after` | RMND before and after InHandler inside callback<br>The ISR already acknowledged the flag, so `before=0` is normal |
| `entries` | RXMB callback count<br>No copy for a zero source or not-ready state; need not equal protocol RX count |
| `queued`／`dequeued` | Successfully queued / main-loop dequeued counts<br>Should match with no pending data; stop interpreting differences after saturation |
| `depth`／`peak` | Current pending count / peak since initialization, range 0..8 |
| `drops`／`api_errors` | New messages dropped due to full RAM queue / other receive API errors or invalid lengths |
| `RMIEC`／`mask`／`pending` | RXMB interrupt enable bit, CPU mask before snapshot and CPU request flag<br>Normal startup: RMIEC=1, mask=0 |
| `window` | Raw CAN RAM window values<br>Read RXMB0 data through page2, then restore the original window |
| `TMC0`／`TMSTS0`／`last_tmsts` | Current TX control / status and raw values saved by TX polling before normal completion-flag clearing |
| `GSTS`／`C0STSL`／`C0ERFLL`／`STB` | Global / channel state, current error flags and transceiver standby level |

- The main-loop snapshot temporarily masks RXMB interrupts to obtain consistent ISR software counters, then restores the original mask.
- It does not clear receive flags, consume queue, reset or automatically retry.
- Hardware may still receive meanwhile; registers are read sequentially.
- `before` / `after` alone do not establish communication integrity.
- For ISR / InHandler usage, see [Renesas RS-CANFD Lite driver documentation](https://www.renesas.com/en/document/apn/rl78f24-rs-canfd-lite-module-software-integration-system); for receive registers, see [Receive buffer documentation](https://www.renesas.com/en/document/apn/rl78f24-rs-canfd-lite-configuration-reception-and-transmission-rev100).


- On timeout, retain Tool detailed trace and the final device UART RX / TX, `STATE` / `IRQ` / `REGS`.
- First compare request arrival, RMND / reads / overwritten changes and TX completion before choosing further action.
- UART output increases main-loop latency.
- For throughput measurements, set both trace switches to `0U` and rebuild.


- For repeated testing, run `Transfer Test` in the same connection, check all 12 statistics in each round and observe cumulative UART `rx` passing 16, 32 and 64.
- The same session can continue receiving.
- RXMB0 is not reinitialized based on cumulative count.
- In normal request / reply testing, `drops`, `overwritten` and `api_errors` should remain 0; after dequeue, `depth=0` and `queued=dequeued`.
- If `entries` does not increase, first check RMIEC / mask / pending and the actual vector.
- If `entries` increases but `dequeued` stalls, compare queue and main-loop state.
- After power cycling, reconnect device UART and begin recording before checking `INIT`, `CAN init` and `STB`.
- An LED heartbeat alone does not establish CAN readiness.


### Projects and outputs

- FD Transfer includes its own `hal` sources, header and build tools and builds independently without a Boot checkout.
- Open FD Transfer `.mtpj` in CS+ and run **Build / Rebuild**.
- Build only FD Transfer, without rebuilding Boot or App.
- MTPJ pre/post-build hooks automatically run project-local preparation and checks.
- After SC regeneration, check project configuration and run Rebuild.
- The optional command-line entry is described in [CS+ builds and optional command line](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-app-build).
- The formal output is `DefaultBuild/RL78_F24_CAN_FD_Transfer.hex` for programmer installation, not CAN Upgrade input.
- Installing standalone Transfer replaces the existing board program.
- Check actual MCU, image and erase range before programming.
- For CRC / diagnostic fields, see [Custom Transfer diagnostics](https://released.github.io/slide_simple_renesas_isp_tool/#transfer-diagnostics).
- Normal interrupt reception and Transfer Test have board validation.
- Record queue pressure, waveform and fault tests separately.

<!-- FD_TRANSFER_END -->

---

[Previous: UART / Xmodem / I2C operations](serial-isp.html) · [Guide home](index.html) · [Next: MCU host firmware and self-update](host-firmware.html)
