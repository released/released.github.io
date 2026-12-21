[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Xmodem Bootloader and protocol format

Framed control, XMODEM-CRC128, streaming writes, retries and final ACK.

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and wiring | [Read](#guide-xmodem-device-1) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-1) |
| Communication settings | [Read](#guide-xmodem-device-2) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-2) |
| Boot execution workflow | [Read](#guide-xmodem-device-3) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-3) |
| Protocol Format | [Read](#guide-xmodem-device-4) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-4) |
| Faults and completion conditions | [Read](#guide-xmodem-device-5) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-5) |
| Code references and diagnostics | [Read](#guide-xmodem-device-6) | [RH850](../slide_boot_loader_for_RH850/xmodem-device.html#guide-xmodem-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| F13／R5F10BMG | [Matching projects and configuration](#upgrade-f13-xmodem) | [Board records and limits](experiments.html#f13-xmodem-update-measurements) |
| F24／R7F124FPJ5xFB | [Matching projects and configuration](#upgrade-f24-xmodem) | [Board records and limits](experiments.html#f24-xmodem-update-measurements) |
| G16／R5F121BCAFP | [Matching projects and configuration](#upgrade-g16-xmodem) | [Board records and limits](experiments.html#g16-xmodem-update-measurements) |
| G22／R7F102GGE2DFB | [Matching projects and configuration](#upgrade-g22-xmodem) | [Board records and limits](experiments.html#g22-xmodem-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- XMODEM_DEVICE_BEGIN -->
<a id="xmodem-bootloader"></a>


- This chapter uses framed ISP control with XMODEM-CRC / 128-byte block.
- Select the corresponding function under **UART / Xmodem → Workflow** in the Tool.
- The Device uses an independent Xmodem project and retains a separate Log UART.


<a id="guide-xmodem-device-1"></a>

### Projects and wiring

| Purpose | Project or connection | Details |
| --- | --- | --- |
| Boot／App／Transfer | Select the corresponding project with Xmodem in its name; each builds independently | [Platform projects and peripherals](serial-device.html#guide-serial-device-1) |
| Data and text | Wire the data UART and separate Log UART independently | [Tool wiring and operation](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#uart-device-operation) |
| App update | Load the packaged `_update.bin` in the Tool and update with the XMODEM-CRC Workflow | [Build outputs](serial-device.html#guide-serial-device-2) |
| Transfer diagnostics | Use STREAM_TEST to receive into a RAM CRC32 sink | No Flash erase<br>Does not report a successful installed App update |

<a id="guide-xmodem-device-2"></a>

### Communication settings

| Source or conditions to change | Purpose | Also check |
| --- | --- | --- |
| `ISP_UART_BAUD`／`ISP_POLICY_UART_BAUD` | Data UART rate; the example uses 115200 bit/s and 8-N-1 | Divisors, INFO, Metadata and Tool Device baud of the paired Boot / App |
| `.scfg` or board adapter | UART, pin, clock and receive interrupts | [SC configuration and regeneration](serial-device.html#guide-serial-device-4) |
| XMODEM-CRC128 | Fixed 128-byte block with CRC16/XMODEM | Must match the Tool's XMODEM-CRC Workflow |
| `ISP_BOOT_IDLE_TIMEOUT_MS` | Boot idle window for a valid App before an update begins | Example: 30000 ms<br>raw streaming has a separate receive deadline |

- The Metadata protocol is Xmodem.
- Its update transport is UART.
- Shared data pins do not make UART framed WRITE interchangeable with Xmodem raw block.
- For configuration requirements, see [Communication settings and update requirements](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-update-requirements).


<a id="guide-xmodem-device-3"></a>
<a id="xmodem-boot-flow"></a>

### Boot execution workflow

```mermaid
flowchart LR
    subgraph CONTROL["Startup and control"]
        direction TB
        INIT["Initialize UART / Log / tick"] --> VALIDAPP{"Valid App<br/>and no request to stay in the Boot?"}
        VALIDAPP -->|Yes| APP["Validate / hand off to the App"]
        VALIDAPP -->|No| A["Framed Metadata / START"]
        A --> START{"Metadata / size<br/>Version accepted?"}
        START -->|No| ERR["Error reply / framed mode"]
        START -->|Yes| C["START reply complete / send C"]
    end
    subgraph STREAM["Raw block"]
        direction TB
        BLOCK["SOH / block / 128 bytes / CRC16"] --> VALID{"Order / complement<br/>CRC16 valid?"}
        VALID -->|No| NAK["NAK or cancel / do not commit an invalid block"]
        NAK -->|Retry allowed| BLOCK
        VALID -->|Yes| WRITE["Write new block / ACK<br/>Only ACK an exact duplicate"]
        WRITE --> EOT{"EOT received?"}
        EOT -->|No| BLOCK
    end
    subgraph COMPLETE["Validation and completion"]
        direction TB
        END{"Full size / CRC32<br/>Metadata / IRQ valid?"} -->|No| CANCEL["Cancel / no reset"]
        END -->|Yes| FINAL["Final ACK fully transmitted successfully"]
        FINAL --> RESET["Reset / Boot validation / App"]
        RESET --> READY["Tool confirms App ready"]
    end
    CONTROL -->|START succeeds| STREAM
    STREAM -->|EOT| COMPLETE
```

Boot updates bind the stream to staged Metadata and the full BIN size, excluding final-block padding.
App / Transfer STREAM_TEST uses the same block reception method, but sends data only to a RAM CRC32 sink.

<a id="guide-xmodem-device-4"></a>
<a id="xmodem-protocol"></a>
<a id="guide-serial-device-8"></a>

### Protocol Format

| Byte / control | Meaning |
| --- | --- |
| 0 | SOH01 |
| 1／2 | 8-bit block number / ones complement, with wrap |
| 3..130 | 128-byte payload; fill final-block unused positions with 1A |
| 131／132 | CRC16/XMODEM high／low byte，poly1021、init0 |
| C／ACK／NAK／CAN | 43 / 06 / 15 / 18<br>Two CAN bytes cancel |
| EOT04 | Full image or diagnostic CRC32 finalization; send once only |

| Stage | Wire format | Decision criteria |
| --- | --- | --- |
| Preparation | Shared ISP framed INFO / ENTER / METADATA / START | [Shared header, commands and INFO](serial-protocol.html#guide-serial-device-5) |
| Raw data | SOH, block number, complement, 128 bytes and CRC16: 133 bytes total | CRC16 covers only the 128-byte payload; send the high byte of the trailer first |
| Final block | Fill positions beyond the available 128 bytes with 1A | Commit only the useful bytes declared by START |
| Termination | EOT and final ACK | Boot completes only after full BIN CRC32 / Metadata / IRQ validation passes |

- CRC16/XMODEM uses polynomial 1021h, initial 0000h, no reflection and no final XOR.
- `123456789` produces 31C3h.
- It protects a single block.
- The shared control frame and full image each still use CRC32.


#### Block example

```text
01 01 FE [payload: 00 01 02 ... 7F，共 128 bytes] E8 0A
```

- The first 01 is SOH, the second 01 is the block number, and FE is its ones complement.
- E8 0A are the CRC16 high / low byte for these 128 bytes.
- The block number uses 8-bit wrap from FF to 00.


#### Successful and error reply examples

| Request / state | Device reply | Meaning |
| --- | --- | --- |
| The block above passes CRC, ordering and write checks | `06` ACK | The next block can be sent<br>The full image still awaits EOT validation |
| CRC error or partial block timeout | `15` NAK | Resend the same block<br>Do not advance to the next block |
| Exactly identical duplicate | `06` ACK | Replay acceptance without writing again |
| EOT and full image validation pass | `06` final ACK; reset after transmission completes | The Tool separately confirms App ready |
| Cancellation or full image validation failure | `18 18` CAN CAN | Do not infer success from ACK or restart<br>Save results, then query state |

- ACK / NAK are raw single-byte controls without an ISP frame CRC.
- A framed error reply is used only during framed control.



<a id="guide-xmodem-device-5"></a>

### Faults and completion conditions

| Condition | Handling | Completion criteria |
| --- | --- | --- |
| Block CRC16 / order error | NAK<br>The Tool makes at most three attempts for the same block | The invalid block has not been committed |
| Exact duplicate block | Replay ACK only when all 128-byte content matches | Do not write Flash again |
| Partial block idle for 200 ms | NAK and clear the partial block | Wait for a valid block |
| Streaming idle for 10 seconds or two CAN bytes received | Cancel streaming and return to the framed parser | Do not execute pending reset |
| Local C / ACK / NAK transmission failure | Cancel streaming and clear pending reset | An incomplete reply does not authorize restart |
| EOT full validation succeeds | reset only after the final ACK is fully transmitted | The Tool separately confirms reconnection and App ready |

- EOT is sent once only.
- If the final ACK is lost, keep the image and report, then query live state. Do not infer the result by repeating EOT or reflashing.
- Platform and board-validation coverage is described in [validation scope](serial-device.html#guide-serial-device-9).


<a id="guide-xmodem-device-6"></a>

### Code references and diagnostics

| Code location | Entry point or API | Responsibility |
| --- | --- | --- |
| `custom_func.c` | `hardware_init()` / `loop()` and streaming callback | framed / raw mode transitions, sink and actions after reply completion |
| `hal/isp/isp_protocol.c`／`isp_device.c` | `IspStreamFeed()`／`IspDeviceProcess()` | Metadata, START, version and role contracts |
| `hal/isp/isp_xmodem.c` | `IspXmodemInit()`／`IspXmodemFeed()`／`IspXmodemPoll()` | block, CRC16, duplicate, cancel and receive deadlines |
| The same Xmodem module | `IspXmodemCrc()` | CRC16/XMODEM |
| `hal/image`／`hal/flash` | Image validation and Flash API | Boot writes and full BIN validation<br>The diagnostic sink does not use Flash |

The Tool's Xmodem Transfer uses 389 useful bytes, covering final-block padding and CRC32.
UART queue and hardware error fields follow the [UART diagnostic format](uart-device.html#serial-uart-diagnostics).
Tool operations and reports are maintained in [Serial operations](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html).
<!-- XMODEM_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-f13-xmodem"></a>

### F13 × Xmodem: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F10BMG／`0xF13B` |
| Boot project | `RL78_F13_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `7,257` bytes<br>Address span: `7,332` / `8,192` bytes<br>Contiguous tail: `860` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F13_ISP_Boot_loader_Xmodem_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F13_ISP_Boot_loader_Xmodem_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `119 KiB`<br>8 KiB Boot; maximum App is 119 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | XMODEM-CRC128 raw blocks, framed control and 115200 / 8-N-1 |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f13-xmodem-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f13-xmodem) · [App return to Boot implementation](architecture.html#enter-profile-f13-xmodem)

<a id="upgrade-f24-xmodem"></a>

### F24 × Xmodem: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F124FPJ5xFB／`0xF24B` |
| Boot project | `RL78_F24_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `7,547` bytes<br>Address span: `7,612` / `8,192` bytes<br>Contiguous tail: `580` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F24_ISP_Boot_loader_Xmodem_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F24_ISP_Boot_loader_Xmodem_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `247 KiB`<br>8 KiB Boot; maximum App is 247 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | XMODEM-CRC128 raw blocks, framed control and 115200 / 8-N-1 |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#f24-xmodem-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f24-xmodem) · [App return to Boot implementation](architecture.html#enter-profile-f24-xmodem)

<a id="upgrade-g16-xmodem"></a>

### G16 × Xmodem: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F121BCAFP／`0x016B` |
| Boot project | `RL78_G16_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `7,342` bytes<br>Address span: `7,406` / `8,192` bytes<br>Contiguous tail: `786` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_G16_ISP_Boot_loader_Xmodem_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G16_ISP_Boot_loader_Xmodem_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `23 KiB`<br>8 KiB Boot; maximum App is 23 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | XMODEM-CRC128 raw blocks, framed control and 115200 / 8-N-1 |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g16-xmodem-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).


- [G16 Boot console / Security ID](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#g16-boot-console-security).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g16-xmodem) · [App return to Boot implementation](architecture.html#enter-profile-g16-xmodem)

<a id="upgrade-g22-xmodem"></a>

### G22 × Xmodem: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F102GGE2DFB／`0x022B` |
| Boot project | `RL78_G22_ISP_Boot_loader_Xmodem` |
| Boot Flash usage | Allocated sections: `7,602` bytes<br>Address span: `7,667` / `8,192` bytes<br>Contiguous tail: `525` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_G22_ISP_Boot_loader_Xmodem_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_G22_ISP_Boot_loader_Xmodem_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App region `0x02000–0x0F7FF`, with a full BIN limit of 54 KiB. Code Flash erase units are 2 KiB; `0x0F800–0x0FFFF` is reserved. |
| Data interface | XMODEM-CRC128 raw blocks, framed control and 115200 / 8-N-1 |
| RAM handoff | `0xFEF10..0xFEF1F`, with return-to-Boot request at `0xFEF1C`; cold startup first initializes the handoff signature |

- [Tool Xmodem operation](https://released.github.io/slide_simple_renesas_isp_tool/xmodem.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Board results for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#g22-xmodem-update-measurements) own the image sizes and validation outcomes.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-g22-xmodem) · [App return to Boot implementation](architecture.html#enter-profile-g22-xmodem)
<!-- MODEL_DETAILS_END -->

---

[Previous: UART Bootloader and protocol format](uart-device.html) · [Guide home](index.html) · [Next: App Metadata and IRQ](app-development.html)
