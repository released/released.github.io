[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# UART Bootloader and protocol format

Data UART, receive interrupts, framed ISP updates, packet examples and diagnostics.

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/uart-device.html) · [RH850](../slide_boot_loader_for_RH850/uart-device.html) · [RA6](../slide_boot_loader_for_RA6/uart-device.html) · [U5L](../slide_boot_loader_for_U5L/uart-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and wiring | [Read](#guide-uart-device-1) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-1) |
| Communication settings | [Read](#guide-uart-device-2) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-2) |
| Boot execution workflow | [Read](#guide-uart-device-3) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-3) |
| Protocol Format | [Read](#guide-uart-device-4) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-4) |
| Faults and completion conditions | [Read](#guide-uart-device-5) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-5) |
| Code references and diagnostics | [Read](#guide-uart-device-6) | [RH850](../slide_boot_loader_for_RH850/uart-device.html#guide-uart-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| F13／R5F10BMG | [Matching projects and configuration](#upgrade-f13-uart) | [Board records and limits](experiments.html#f13-uart-update-measurements) |
| F24／R7F124FPJ5xFB | [Matching projects and configuration](#upgrade-f24-uart) | [Board records and limits](experiments.html#f24-uart-update-measurements) |
| G16／R5F121BCAFP | [Matching projects and configuration](#upgrade-g16-uart) | [Board records and limits](experiments.html#g16-uart-update-measurements) |
| G22／R7F102GGE2DFB | [Matching projects and configuration](#upgrade-g22-uart) | [Board records and limits](experiments.html#g22-uart-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- UART_DEVICE_BEGIN -->
<a id="uart-bootloader"></a>


- This chapter uses framed UART ISP.
- Each Boot, App and Transfer is an independent project.
- UART data and diagnostic Log use separate wiring.
- The Tool also configures Host Baud and Device baud separately.


<a id="guide-uart-device-1"></a>

### Projects and wiring

| Purpose | Project or connection | Details |
| --- | --- | --- |
| Boot／App／Transfer | Select the corresponding project with UART in its name<br>Each contains its own sources and build tools | [Platform projects and peripherals](serial-device.html#guide-serial-device-1) |
| ISP data | Connect Bridge data UART TX to device RX, and RX to TX<br>Share ground and check voltage | [Tool wiring and operation](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#uart-device-operation) |
| Diagnostic text | Connect the Device's separate Log UART to a terminal | [Platform projects and peripherals](serial-device.html#guide-serial-device-1) |
| Build and programming files | Open `.mtpj` in CS+ and run Build / Rebuild<br>Use the Boot installation file and App update BIN for their respective purposes | [Editing, generation, and builds](serial-device.html#guide-serial-device-2) |

- An App-only build uses the App's own contract and tools.
- The Boot installed on the board must remain compatible with the App.
- Custom Transfer is a standalone communication diagnostic image and does not erase or write App Flash.


<a id="guide-uart-device-2"></a>

### Communication settings

| Source to edit | Purpose | Also check |
| --- | --- | --- |
| The `isp_transport_config.h`'s `ISP_UART_BAUD` | Device data UART rate; the example uses 115200 bit/s and 8-N-1 | Peripheral divisors, INFO, BIN Metadata and Tool Device baud of the paired Boot / App |
| `ISP_POLICY_UART_BAUD` | UART baud declared by the image contract | Must match actual initialization and the rate above |
| `.scfg` or each project's board adapter | Peripheral, pins, source clock and divisors | [SC configuration and regeneration](serial-device.html#guide-serial-device-4) |
| `ISP_INTERBYTE_TIMEOUT_MS` | Receive idle deadline for an incomplete packet; the example uses 200 ms | Must match actual transmission and receive handling |
| `ISP_BOOT_IDLE_TIMEOUT_MS` | Idle return deadline after a valid App enters Boot and before an update starts; the example uses 30000 ms | This idle return does not apply to an update already in progress |

When changing baud, rebuild the paired Boot / App and install the updated Boot.
Available rates and requirements are maintained in [Communication settings and update requirements](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-update-requirements).
For Metadata field locations, see [Metadata offset and protocol configuration](serial-device.html#guide-serial-device-3).

<a id="guide-uart-device-3"></a>
<a id="uart-boot-flow"></a>

### Boot execution workflow

```mermaid
flowchart LR
    subgraph RECEIVE["Startup and reception"]
        direction TB
        A["Initialize clock / UART / tick"] --> B{"Valid App<br/>and no request to stay in the Boot?"}
        B -->|Yes| APP["Validate / hand off to the App"]
        B -->|No| RX["RX IRQ / bounded queue"]
        RX --> PARSE["Parse frame in the main loop<br/>CRC / sequence / role"]
    end
    subgraph UPDATE["Commands and writes"]
        direction TB
        CMD{"Query or update?"} -->|Query| INFO["INFO / read-only reply"]
        CMD -->|Update| META{"Metadata / START<br/>Contract and version accepted?"}
        META -->|No| ERR["Reply with error / remain in Boot"]
        META -->|Yes| WRITE["Sequential WRITE<br/>erase at an erase boundary"]
    end
    subgraph COMPLETE["Validation and startup"]
        direction TB
        END{"END: full image<br/>CRC / IRQ valid?"} -->|No| FAIL["Reply with error / no reset"]
        END -->|Yes| REPLY["Complete reply transmitted"]
        REPLY --> CHECK["Reset / Boot validation / App"]
        CHECK --> READY["Tool confirms App ready"]
    end
    RECEIVE -->|Valid command| UPDATE
    UPDATE -->|Write complete / END| COMPLETE
```

- The main loop also replies to read-only commands such as INFO.
- The ISR only handles received data and error status.
- Metadata staging and START do not erase Flash.
- Only the first valid WRITE starts Flash operations according to erase boundaries.


<a id="guide-uart-device-4"></a>
<a id="uart-protocol"></a>

### Protocol Format

UART sends the shared ISP frame as a byte stream. The receiver locates the CRC32 trailer using the header's payload length,
without treating UART idle, a newline or terminal text as a command terminator.

| Layer | Content and length | Reference |
| --- | --- | --- |
| Frame | 10-byte header + 0..96-byte payload + 4-byte CRC32, up to 110 bytes | [Packets by byte and command table](serial-protocol.html#guide-serial-device-5) |
| METADATA `03` | LE16 Metadata offset + 4..64 bytes<br>Stage all 256 bytes in order | Offset is relative to the start of Metadata |
| START `04` | LE32 full BIN bytes + LE32 image trailer CRC32 | Validate staged Metadata, layout and version policy |
| WRITE `05` | LE32 BIN offset + up to 64 bytes<br>Non-final blocks contain 64 bytes | Offset is relative to the BIN start; physical address = App start + offset |
| END `06` | Empty payload | Revalidate the complete written image, then reply with the result |

- CRC32 has two uses: the frame trailer protects that header / payload.
- The final 4 bytes of the BIN protect the image content preceding the trailer.
- They are calculated separately. A valid packet CRC does not establish a valid Flash image.


#### Complete packet examples

- The following INFO request has sequence = 1, command = 01 and an empty payload.
- It can be sent to Boot, App or Transfer.
- The final four bytes contain the CRC32 of the preceding ten bytes in little-endian order.


```text
49 53 01 00 01 00 01 00 00 00 F1 8D B0 75
```

- The actual 88-byte INFO payload depends on the board's role, MCU, partitions and installed App.
- See the shared contract for field definitions.


#### Successful and error reply examples

- The following packet examples are calculated from the format, rather than captured from a board.
- For the Transfer role, PING echoes the payload unchanged.
- An unknown command returns `BAD_COMMAND=1`; both replies carry the request's sequence / command.


```text
PING request: 49 53 01 00 02 00 20 00 03 00 12 34 56 1F 91 6C 3F
PING reply:   49 53 01 01 02 00 20 00 03 00 12 34 56 21 FA AE D0
Unknown request: 49 53 01 00 03 00 7F 00 00 00 55 FB 98 B3
Error reply:     49 53 01 01 03 00 7F 01 00 00 D6 9A 2D 14
```

- The Header response byte changes from 00 to 01.
- status 00 indicates success, and 01 indicates an unknown command.


- The final 4bytes of each row are the CRC32 calculated from that row's header and payload.
- An error reply also has its own valid CRC.



<a id="guide-uart-device-5"></a>

### Faults and completion conditions

| Observation | Device/Tool behavior | What to check |
| --- | --- | --- |
| Incomplete Frame or CRC error | Do not execute the command<br>Clear the partial frame after its configured deadline | baud, wiring, queue / hardware errors and packet length |
| Retransmission with the same sequence | Accept only an exactly identical request and replay the cached reply | Do not treat a replay as a second write |
| START / WRITE rejected | Reply with the corresponding status; an erroneous request does not authorize Flash operations | [Status codes and command conditions](serial-protocol.html#serial-status-codes) |
| END validation succeeds | reset only after the complete reply has been transmitted | Device transmission completion and Tool reply reception are assessed separately |
| App confirmation has not succeeded | Keep the report and read live state | Do not automatically repeat erase / END / RUN to infer the result |

For operations and report interpretation, see [Tool serial operations](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html).
Platform and board-validation coverage is described in [validation scope](serial-device.html#guide-serial-device-9).

<a id="guide-uart-device-6"></a>

### Code references and diagnostics

| Code location | Entry point or API | Responsibility |
| --- | --- | --- |
| `custom_func.c` | `hardware_init()`／`loop()` | Platform initialization, packet processing and handoff order after reply completion |
| `hal/isp/isp_protocol.c` | `IspStreamFeed()`／`IspEncode()` | Stream framing, length and frame CRC32 |
| `hal/isp/isp_device.c` | `IspDeviceProcess()`／`IspDeviceWrite()`／`IspDeviceFinish()` | Command, role, version, range and update state |
| `hal/device` | Platform UART RX / Error ISR and board API | Bounded queue, peripheral initialization and transmission completion |
| `hal/image`／`hal/flash` | Image validation and Flash API | Metadata, full CRC, IRQ and actual erase / write |

<a id="serial-uart-diagnostics"></a>

<a id="guide-serial-device-6"></a>

#### UART diagnostic format

- Command0x25 has no payload.
- Query it only when INFO advertises bit6.
- The reply contains 24bytes as shown below; integers spanning more than one byte use little-endian.
- The reply uses the same sequence caching rules.
- Replaying the same request does not reread hardware.


| Offset | Bytes | Content and examples |
| --- | --- | --- |
| 00 | 1 | Format 1 |
| 01 | 1 | Diagnostic kind 1: Device UART |
| 02..03 | 2 | Field mask0x000F indicates all four counter / queue groups in this table are available |
| 04..07 | 4 | RX hardware error count |
| 08..0B | 4 | Count of new data dropped by the RX queue |
| 0C..0F | 4 | Local TX timeout count |
| 10..13 | 4 | Peak RX queue usage in bytes |
| 14..17 | 4 | Pending RX queue bytes at the snapshot |

- RL78 hardware error / drop / TX counters saturate at 65535.
- Fields are still serialized uniformly as 32bits.
- Peak and pending values are bytes, rather than CAN frame counts.
- Counts restart after reset and do not claim accumulation across restarts.
- The snapshot briefly saves and restores the corresponding IRQ mask without draining the receive queue or resetting peripherals.
- `CLEAR_STATS` clears protocol counters only, leaving this hardware diagnostic snapshot's cumulative counts intact.
- The Tool distinguishes supported, unavailable and read-failed results.
- For UI and report usage, see [Device serial diagnostics](/slide_simple_renesas_isp_tool/serial-diagnostics.html#serial-device-diagnostics).
<!-- UART_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-f13-uart"></a>

### F13 × UART: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F10BMG／`0xF13B` |
| Boot project | `RL78_F13_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `6,761` bytes<br>Address span: `6,836` / `8,192` bytes<br>Contiguous tail: `1,356` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F13_ISP_Boot_loader_UART_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F13_ISP_Boot_loader_UART_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `119 KiB`<br>8 KiB Boot; maximum App is 119 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | UART framed ISP; 115200 / 8-N-1 are example values |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f13-uart-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f13-uart) · [App return to Boot implementation](architecture.html#enter-profile-f13-uart)

<a id="upgrade-f24-uart"></a>

### F24 × UART: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F124FPJ5xFB／`0xF24B` |
| Boot project | `RL78_F24_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `7,051` bytes<br>Address span: `7,116` / `8,192` bytes<br>Contiguous tail: `1,076` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F24_ISP_Boot_loader_UART_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F24_ISP_Boot_loader_UART_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `247 KiB`<br>8 KiB Boot; maximum App is 247 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | UART framed ISP; 115200 / 8-N-1 are example values |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f24-uart-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f24-uart) · [App return to Boot implementation](architecture.html#enter-profile-f24-uart)

<a id="upgrade-g16-uart"></a>

### G16 × UART: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F121BCAFP／`0x016B` |
| Boot project | `RL78_G16_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `6,854` bytes<br>Address span: `6,918` / `8,192` bytes<br>Contiguous tail: `1,274` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_G16_ISP_Boot_loader_UART_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G16_ISP_Boot_loader_UART_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `23 KiB`<br>8 KiB Boot; maximum App is 23 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | UART framed ISP; 115200 / 8-N-1 are example values |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g16-uart-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).


- [G16 Boot console / Security ID](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#g16-boot-console-security).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g16-uart) · [App return to Boot implementation](architecture.html#enter-profile-g16-uart)

<a id="upgrade-g22-uart"></a>

### G22 × UART: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F102GGE2DFB／`0x022B` |
| Boot project | `RL78_G22_ISP_Boot_loader_UART` |
| Boot Flash usage | Allocated sections: `7,203` bytes<br>Address span: `7,267` / `8,192` bytes<br>Contiguous tail: `925` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_G22_ISP_Boot_loader_UART_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G22_ISP_Boot_loader_UART_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App region `0x02000–0x0F7FF`, with a full BIN limit of 54 KiB. Code Flash erase units are 2 KiB; `0x0F800–0x0FFFF` is reserved. |
| Data interface | UART framed ISP; 115200 / 8-N-1 are example values |
| RAM handoff | `0xFEF10..0xFEF1F`, with return-to-Boot request at `0xFEF1C`; cold startup first initializes the handoff signature |

- [Tool UART operation](https://released.github.io/slide_simple_renesas_isp_tool/uart.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Board results for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g22-uart-update-measurements) own the image sizes and validation outcomes.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g22-uart) · [App return to Boot implementation](architecture.html#enter-profile-g22-uart)
<!-- MODEL_DETAILS_END -->

---

[Previous: I2C Bootloader and protocol format](i2c-device.html) · [Guide home](index.html) · [Next: Xmodem Bootloader and protocol format](xmodem-device.html)
