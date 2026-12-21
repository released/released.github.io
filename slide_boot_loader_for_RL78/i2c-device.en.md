[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# I2C Bootloader and protocol format

I2C Slave, STOP mailbox, the 111-byte reply window, and update completion conditions.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](flash-partition.html#boot-partition-f13)<br>[RL78/F24](flash-partition.html#boot-partition-f24)<br>[RL78/G16](flash-partition.html#boot-partition-g16)<br>[RL78/G22](flash-partition.html#boot-partition-g22) |
| Flash / IDE with a custom protocol | [RL78/F13](flash-library-f13.html#flash-only-f13)<br>[RL78/F24](flash-library-f24.html#flash-only-f24)<br>[RL78/G16](flash-library-g16.html#flash-only-g16)<br>[RL78/G22](flash-library-g22.html#flash-only-g22) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and wiring | [Read](#guide-i2c-device-1) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-1) |
| Communication settings | [Read](#guide-i2c-device-2) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-2) |
| Boot execution workflow | [Read](#guide-i2c-device-3) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-3) |
| Protocol Format | [Read](#guide-i2c-device-4) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-4) |
| Faults and completion conditions | [Read](#guide-i2c-device-5) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-5) |
| Code references and diagnostics | [Read](#guide-i2c-device-6) | [RH850](../slide_boot_loader_for_RH850/i2c-device.html#guide-i2c-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| F13／R5F10BMG | [Matching projects and configuration](#upgrade-f13-i2c) | [Board records and limits](experiments.html#f13-i2c-update-measurements) |
| F24／R7F124FPJ5xFB | [Matching projects and configuration](#upgrade-f24-i2c) | [Board records and limits](experiments.html#f24-i2c-update-measurements) |
| G16／R5F121BCAFP | [Matching projects and configuration](#upgrade-g16-i2c) | [Board records and limits](experiments.html#g16-i2c-update-measurements) |
| G22／R7F102GGE2DFB | [Matching projects and configuration](#upgrade-g22-i2c) | [Board records and limits](experiments.html#g22-i2c-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- I2C_DEVICE_BEGIN -->
<a id="i2c-bootloader"></a>


The Device uses an I2C Slave; the bridge uses an I2C Master. Each Boot, App, and Transfer is an independent project.
An independent UART also provides diagnostic text.

<a id="guide-i2c-device-1"></a>

### Projects and wiring

| Purpose | Project or connection | Details |
| --- | --- | --- |
| Boot／App | Select matching projects whose names contain ISP_Boot_loader_I2C | [Platform projects and peripherals](serial-device.html#guide-serial-device-1) |
| Custom Transfer | Standalone diagnostic project whose name contains I2C_Slave_Transfer | Validate PING/ECHO/counters through the same mailbox without erasing Flash |
| I2C data | SCL, SDA, and common ground<br>Check pull-up voltage, resistance, and load | [Tool wiring and operation](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#uart-device-operation) |
| Diagnostic text and outputs | Independent Log UART<br>Use the Boot installation file separately from the App update BIN | [Editing, generation, and builds](serial-device.html#guide-serial-device-2) |

Each project includes its own build sources and requires no other project checkout to compile.
The installed Boot/App pair retains the same interface and image contract.

<a id="guide-i2c-device-2"></a>

### Communication settings

| Source to edit | Purpose | Also check |
| --- | --- | --- |
| `ISP_I2C_ADDRESS`／`ISP_LINK_PARAMETER_1` | 7-bit Slave address, example 0x20 | Boot/App slave initialization, BIN Metadata + 0x34, and the address selected in the Tool |
| `ISP_BUS_RATE`／`ISP_LINK_PARAMETER_0` | Compiled bus rate, example 100000 Hz | Slave timing, INFO, BIN Metadata + 0x30, and Tool 100/400 kHz capabilities |
| `.scfg` or each project's board adapter | IICA, pins, clock, and interrupts | [Platform configuration](serial-device.html#guide-serial-device-1), [SC settings](serial-device.html#guide-serial-device-4) |
| `ISP_BOOT_IDLE_TIMEOUT_MS` | Idle return deadline after a valid App enters the Boot but before updating starts | Example 30000 ms<br>This condition does not apply to an active update |

- The Tool takes the 7-bit address 0x20, rather than the address byte 0x40.
- Complete configuration requirements are owned by [communication settings and update prerequisites](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-update-requirements).
- INFO contains no Slave address.
- The Tool uses the actual transaction address and checks the read-back Metadata.


<a id="guide-i2c-device-3"></a>
<a id="i2c-boot-flow"></a>

### Boot execution workflow

```mermaid
flowchart LR
    subgraph REQUEST["Startup and request"]
        direction TB
        A["Initialize Slave / Log / tick"] --> VALID{"Valid App<br/>and no request to stay in the Boot?"}
        VALID -->|Yes| APP["Validate / hand off to the App"]
        VALID -->|No| B["Master writes request / STOP"]
        B --> RX["ISR receives bytes into the mailbox"]
        RX --> MAIN["The main loop parses the frame"]
    end
    subgraph EXECUTE["Validation and execution"]
        direction TB
        GATE{"Command / role / range<br/>Metadata / version match?"} -->|No| ERROR["Publish an error reply"]
        GATE -->|Yes| WORK["Read-only query or controlled Flash programming"]
        WORK --> REPLY["Publish an immutable reply"]
    end
    subgraph COMPLETE["Readback and completion"]
        direction TB
        READ["Master reads a fixed 111 bytes"] --> READY{"Byte 0 equals A5?"}
        READY -->|No / busy| READ
        READY -->|Yes| DONE{"Complete read<br/>and final NACK / STOP?"}
        DONE -->|No| KEEP["Retain the reply / no reset"]
        DONE -->|Yes| ACTION["When the command requests reset<br/>Restart / validate / App"]
    end
    REQUEST -->|Complete request| EXECUTE
    EXECUTE -->|Read the published reply| COMPLETE
```

- START checks the complete staged Metadata.
- WRITE programs in order; END validates the complete image.
- An I2C ACK only indicates reception of a bus byte/transaction. Update results still depend on the framed reply status and App confirmation.


| Stage | Completion condition | Handling while waiting or after failure |
| --- | --- | --- |
| ENTER | Request reset only after a complete successful reply and final NACK/STOP | An unconfirmed reply does not establish entry into the Boot<br>The new BIN has not been sent |
| WRITE | Successful reply matching the sequence/command | Retain the last confirmed offset<br>A bus ACK does not establish successful Flash programming |
| END | Complete-image validation and a successful reply | Preserve the status and validation duration<br>Do not resend END |
| After restart | App ready and all installed metadata match | Assess separately from successful END<br>Schedule waits according to the installed/new image stage |

- Size estimates and quiet-query scheduling are in [Tool I2C updates and waits](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#i2c-image-waits).
- Mailbox last-activity and timeout samples require consistent IRQ protection. This prevents the main loop from declaring a timeout using an older time after an ISR activity update.
- A transaction that truly remains incomplete for more than 2 seconds is still abandoned.
- The App/Transfer cancels that reply's pending action and diagnostic ownership without automatically performing a reset.


<a id="guide-i2c-device-4"></a>
<a id="i2c-protocol"></a>
<a id="guide-serial-device-7"></a>

### Protocol Format

- I2C first writes one complete request delimited by STOP, then reads the fixed 111-byte reply window.
- The ISR handles only bytes and START/NACK/STOP.
- The main loop parses, performs Flash operations, and publishes an immutable reply.


| Transaction/byte | Length and contents | Meaning |
| --- | --- | --- |
| Write | START + address/W + complete ISP frame + STOP | The Frame is a 10-byte header + 0..96 payload + CRC32, at most 110 bytes |
| Read byte 0 | 00 busy or A5 ready | Parse the framed reply only after A5 |
| Read byte 1..N | Complete framed reply, 14..110 bytes | sequence/command matches the request; status reports the command result |
| Remaining Read bytes | FF padding until a total of 111 bytes | The inner frame length determines valid data; exclude padding from the frame CRC |
| Read ending | Master final NACK, followed by STOP | Part of reply completion together with the complete read |

The complete header, each command's payload, INFO, and status are defined in [shared packets and commands](serial-protocol.html#guide-serial-device-5).
UART/I2C use the same command format. The outer I2C mailbox byte is outside the inner CRC range.

#### Address and transaction example

- For 7-bit address = 0x20, the on-wire address byte is 0x40 for writing and 0x41 for reading.
- The following uses an INFO request as an example.
- `[]` denotes explanatory placeholders, rather than on-wire bytes.


```text
S 40 49 53 01 00 01 00 01 00 00 00 F1 8D B0 75 P
S 41 00 [busy read window] NACK P
S 41 A5 [完整 INFO framed reply] [FF padding] NACK P
```

- `S`: START; `P`: STOP.
- Every read window reads 111 bytes.
- After busy, reread only the mailbox. Do not resend the previous Flash request.


#### Successful and error reply examples

- The inner I2C format follows the [complete UART request/reply examples](uart-device.html#uart-protocol).
- For PING, the ready window is `A5` + the PING reply above + `FF` padding to 111bytes.
- An unknown command uses `A5` + error reply + padding.
- `A5` only indicates that a complete reply is available.
- Whether an update was accepted still depends on the inner status.
- The first byte of a busy window is `00`, rather than a `BAD_STATE` or CRC error reply.



<a id="guide-i2c-device-5"></a>

### Faults and completion conditions

| Observation | Device/Tool behavior | What to check |
| --- | --- | --- |
| No address ACK | No valid ISP reply yet | 7-bit address, wiring, voltage, pull-ups, and Slave initialization |
| Byte 0＝00 | Read-only poll waits for ready | Do not resend a Flash request because of busy |
| Short read | Retain the reply<br>Do not perform the pending reset | Fixed 111-byte read, final NACK, and STOP |
| CRC/sequence/command error | An invalid transaction does not authorize Flash<br>A decodable command reports its corresponding status | [Shared status codes](serial-protocol.html#serial-status-codes) |
| Reply completely read | Only the accepted command's pending action can execute | ENTER/END restart conditions and Tool App confirmation |

- The mailbox transaction lease is 2 seconds.
- Clearing mailbox state after a timeout does not restore an already erased/programmed App.
- Updating, cancellation, and reports are described in [Tool serial operation](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html).
- Platform and board-validation coverage is described in [validation scope](serial-device.html#guide-serial-device-9).


<a id="guide-i2c-device-6"></a>

### Code references and diagnostics

| Code location | Entry point or API | Responsibility |
| --- | --- | --- |
| `custom_func.c` | `hardware_init()`／`loop()` | Initialization, main-loop command handling, and pending action |
| `hal/isp/isp_i2c_mailbox.c` | `IspMailboxStart()`／`IspMailboxReceive()`／`IspMailboxNext()`／`IspMailboxNack()`／`IspMailboxStop()` | Bounded transaction data/state; no ISP command parsing |
| The same mailbox module | `IspMailboxGet()`／`Publish()`／`Release()` | The main loop takes a request, then publishes/releases the reply |
| `hal/isp/isp_protocol.c`／`isp_device.c` | `IspStreamFeed()`／`IspDeviceProcess()` | Inner frame and update commands |
| `hal/device` and each platform's I2C adapter | IICA ISR and reply-complete decisions | Registers and STOP/NACK/final-data completion boundaries |

Each platform's peripheral, physical vectors/EIINT, and Flash API are owned by [platform configuration](serial-device.html#guide-serial-device-1).
Metadata, IRQ, and Flash validation retain each platform project's contract.
<!-- I2C_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-f13-i2c"></a>

### F13 × I2C: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F10BMG／`0xF13B` |
| Boot project | `RL78_F13_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `7,146` bytes<br>Address span: `7,222` / `8,192` bytes<br>Contiguous tail: `970` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F13_ISP_Boot_loader_I2C_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F13_ISP_Boot_loader_I2C_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `119 KiB`<br>8 KiB Boot; maximum App is 119 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | I2C framed ISP<br>0x20/100 kHz are example values; Boot/App/BIN/Tool must agree |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f13-i2c-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f13-i2c) · [App return to Boot implementation](architecture.html#enter-profile-f13-i2c)

<a id="upgrade-f24-i2c"></a>

### F24 × I2C: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F124FPJ5xFB／`0xF24B` |
| Boot project | `RL78_F24_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `7,459` bytes<br>Address span: `7,524` / `8,192` bytes<br>Contiguous tail: `668` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F24_ISP_Boot_loader_I2C_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F24_ISP_Boot_loader_I2C_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `247 KiB`<br>8 KiB Boot; maximum App is 247 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | I2C framed ISP<br>0x20/100 kHz are example values; Boot/App/BIN/Tool must agree |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f24-i2c-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f24-i2c) · [App return to Boot implementation](architecture.html#enter-profile-f24-i2c)

<a id="upgrade-g16-i2c"></a>

### G16 × I2C: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F121BCAFP／`0x016B` |
| Boot project | `RL78_G16_ISP_Boot_loader_I2C` |
| Boot Flash usage | Allocated sections: `6,530` bytes<br>Address span: `6,594` / `8,192` bytes<br>Contiguous tail: `1,598` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_G16_ISP_Boot_loader_I2C_app` |
| CC-RL option bytes | User `EEF7F9` / OCD `85`<br>WDT disabled; the low 7 bits of G16 OCD are fixed at `0000101` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G16_ISP_Boot_loader_I2C_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `23 KiB`<br>8 KiB Boot; maximum App is 23 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | I2C framed ISP<br>0x20/100 kHz are example values; Boot/App/BIN/Tool must agree |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g16-i2c-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g16-i2c) · [App return to Boot implementation](architecture.html#enter-profile-g16-i2c)

<a id="upgrade-g22-i2c"></a>

### G22 × I2C: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F102GGE2DFB／`0x022B` |
| Boot project | [`RL78_G22_ISP_Boot_loader_I2C`](https://github.com/released/RL78_G22_ISP_Boot_loader_I2C) |
| Boot Flash usage | Allocated sections: `6,885` bytes<br>Address span: `6,949` / `8,192` bytes<br>Contiguous tail: `1,243` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | [`RL78_G22_ISP_Boot_loader_I2C_app`](https://github.com/released/RL78_G22_ISP_Boot_loader_I2C_app) |
| Transfer project | [`RL78_G22_I2C_Slave_Transfer`](https://github.com/released/RL78_G22_I2C_Slave_Transfer) for PING/ECHO/counter tests |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G22_ISP_Boot_loader_I2C_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | 8 KiB Boot<br>App region `0x02000–0x0F7FF`; complete BIN limit 54 KiB, including vectors, Metadata, padding, and CRC. Erase unit 2 KiB; `0x0F800–0x0FFFF` reserved. |
| Data interface | IICA0 SCL/SDA are P60/P61 respectively; IRQ vector `0x2A`. The example uses 7-bit `0x20`/100 kHz; Boot/App/BIN/Tool settings must agree. |
| RAM handoff | `0xFEF10..0xFEF1F`<br>Return-to-Boot request: `0xFEF1C` |

- [Tool I2C operation](https://released.github.io/slide_simple_renesas_isp_tool/i2c.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Board results for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g22-i2c-update-measurements) own the image sizes and validation outcomes.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g22-i2c) · [App return to Boot implementation](architecture.html#enter-profile-g22-i2c)
<!-- MODEL_DETAILS_END -->

---

[Previous: CAN FD Bootloader and engineering](can-fd-device.html) · [Guide home](index.html) · [Next: UART Bootloader and protocol format](uart-device.html)
