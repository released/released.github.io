[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# CAN FD Bootloader and engineering

- CAN FD configuration, reception, and update contracts.
- Direct entry points for each MCU project.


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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| MCU CAN FD device project settings | [Read](#guide-can-device-5) | [RH850](../slide_boot_loader_for_RH850/can-fd-device.html#guide-can-device-5) |
| Configuration source | [Read](#guide-can-device-6) | [RH850](../slide_boot_loader_for_RH850/can-fd-device.html#guide-can-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| F24／R7F124FPJ5xFB | [Matching projects and configuration](#upgrade-f24-can-fd) | [Board records and limits](experiments.html#device-update-timing) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- FD_DEVICE_BEGIN -->
<a id="can-fd-device-engineering"></a>

<a id="guide-can-device-5"></a>

## MCU CAN FD device project settings

- The F24 device uses independent `RL78_F24_Boot_loader_CAN_FD` and `RL78_F24_Boot_loader_CAN_FD_app` projects.
- Each includes local sources and tools and can be built separately.
- The App uses its own `hal` API, metadata settings, and build tools.
- App releases and IRQ editing follow the [C header workflow](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-vector-workshop).


<a id="guide-can-device-6"></a>

### Configuration source

| Editable source | Purpose/example value |
| --- | --- |
| App `app_image_config.h` | Version, build, target, role, allowed update interfaces, and version policy |
| App `app_irq_handlers.h` | App-local IRQ mapping<br>No vect ISR |
| Boot `image_metadata_config.h` | Flash/metadata format/IRQ ABI/minimum Boot compatibility contract |
| Boot `can_boot_config.h` | mode2, nominal mask4, data mask2, and ID |
| Boot `hal/device/f24_device_config.h` | Actual 40MHz CAN clock timing, FD mode, 64-byte RXMB, and interrupt source |
| Boot `boot_app_handoff.h` | owner Boot=AA／App=55、no-init RAM |
| `image_metadata_profile.c` | Project contract compared by the independent metadata parser |
| `tools/device_common.ps1` | Read the above C headers and generate metadata |

- bit1 in the mode mask represents CAN FD.
- bit2 in the nominal mask represents 500K.
- The data mask's bit1 represents 2M.
- These values describe compiled settings and do not reconfigure peripherals.
- When changing rates, the Boot/App actual timing, metadata, and Tool selection must remain aligned.


| Timing input | Nominal | Data |
| --- | --- | --- |
| fCAN | 40MHz | 40MHz |
| BRP register | 3 | 1 |
| Actual divider | 4 | 2 |
| TSEG1/TSEG2/SJW (time quanta) | 15／4／1 | 7／2／1 |
| Calculation | 40M/(4×(1+15+4))=500K | 40M/(2×(1+7+2))=2M |
| Sample point | 80% | 80% |

- The preinclude overrides CLOE=0, FDOE=1, and RXMB RMPLS=7 (64bytes) after the SC header.
- After regenerating SC, run the project's prepare and clean build and check the actual linked outputs.
- Hardware reference: [Renesas F24 Target Board](https://www.renesas.com/en/design-resources/boards-kits/rtk7f124fpc01000bj).
- Confirm the 4MHz resonator and peripheral wiring against the actual board revision.


<a id="can-fd-device-rx"></a>

<a id="guide-can-device-7"></a>

### Reception and interrupts

- The Boot and App each link `hal/can/device_can.c`, using a compact RXMB0 ISR and an 8-entry RAM queue.
- The main loop owns commands, metadata, CRC, and Flash workflows.
- The ISR checks frame type/length and moves data. It does not parse update commands, output UART text, or wait for TX.
- The main loop does not poll RXMB0 directly.
- TX completion still uses bounded polling.


| Item | Settings and sources |
| --- | --- |
| RXMB0 | `CAN_CFG_NRXMB=1`, `CAN_CFG_RMPLS=7`<br>RMNB=0x0701; retain the complete 64-byte payload |
| Receive rules | Boot receives standard 0x700 and 0x720<br>App receives 0x700<br>exact mask 0x7FF; store only in RXMB0 |
| Hardware interrupts | RMIEC bit0=1<br>After initialization: RCANGRVCMK=0 |
| Driver ISR setting | `CAN_CFG_INTRCANGRVC_USE=0` disables only the driver's own vect ISR<br>`Device_CanRxIsr` handles the hardware RXMB interrupt |
| Receive FIFO | RF0/RF1 disabled; no duplicate storage alongside RXMB0 |
| Vector source | `INTRCANGRVC=0x004C` in the App `iodefine.h`, matching this MCU's hardware-manual interrupt table |
| Boot owner=AA | The Boot physical vector 0x4C → complete dispatcher → Boot `Device_CanRxIsr` |
| App owner=55 | The same physical vector → slot 0x2098 in the App table → App `Device_CanRxIsr` |
| App configuration source | `X(0x4C, Device_CanRxIsr)` in `app_irq_handlers.h`<br>The function uses a global interrupt pragma without `vect=` and returns through RETI |

Slot calculation, Boot/App ISR names, and regular IRQ forwarding rules are described in
[interrupt ownership and vector forwarding](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership).
Builds check the complete vectors, actual CAN ISR slot, RETI, and physical vector ownership.

- The queue uses 9 storage slots to provide capacity for 8 entries.
- The producer publishes head and the consumer releases tail only after copying is complete.
- A full queue drops the newest arrival and preserves existing order.
- After confirming RMND, the ISR reads RXMB0 while saving/restoring the CAN RAM window.
- If another message arrives during the read, that copy is not queued.


| Diagnostics | Meaning and collection method |
| --- | --- |
| `Device_CanRxFaults()` bit0 | Drops when the queue is full or CAN is not yet ready |
| bit1 | Overwrite during an RXMB0 read |
| bit2 | Frames that do not match standard data/FD+BRS/supported lengths |
| `Device_CanRxDrops()` | Observed drop count, saturating at 255<br>Not an exact count of all frames lost on the wire |
| Observation location | The App shows nonzero faults/drops beside the UART counter<br>For the Boot, inspect `g_rx_faults`/`g_device_rx_drops` through the debugger, using addresses from that build's map |
| Reset scope | These values reset only at CAN initialization<br>Normal request/reply operation should keep them at 0 |

<a id="guide-can-device-8"></a>

### Update blocks and Flash handoff

- A block's BEGIN8, DATA64, and COMMIT8 can enter the queue first, then be processed in order by the Boot main loop.
- Flash programming is allowed only after checking metadata, partitions, version policy, replay sequence, and block CRC.
- The HAL fixes Boot replies to standard response ID, FD+BRS, and an 8-byte payload.
- Reply routing and length are not copied from received frames.


```mermaid
flowchart TD
    BUS["MCU CAN device / RXMB0 interrupt"] --> QUEUE["RAM queue / BEGIN8 + DATA64 + COMMIT8"]
    QUEUE --> MAIN["The Boot main loop dequeues in order"]
    MAIN --> GATE{"metadata / range / sequence / CRC valid?"}
    GATE -->|No| REJECT["Reject programming / reply with status"]
    GATE -->|Yes| RAM["DI / RAM-only Flash call chain"]
    RAM --> FLASH["Required erase / write / bounded completion wait"]
    FLASH --> READ["Restore readable mode / EI"]
    READ --> ACK["COMMIT ACK / Host then sends the next block"]
```

- While Flash is busy, the RFD call chain and required data reside in RAM, with global interrupts disabled.
- Interrupts are re-enabled only after readable mode is restored.
- An 8-entry RAM queue does not mean the hardware can retain an additional 8 frames during DI.
- RXMB0 still has capacity for only one hardware entry.
- The Host waits for COMMIT ACK before sending the next block.
- Timeout and disconnection retain bounded retries and explicit failure. Automatic reset does not hide these outcomes.



### Flash and builds

`RL78_F24_Boot_loader_CAN_FD`, `RL78_F24_Boot_loader_CAN_FD_app`, and `RL78_F24_CAN_FD_Transfer`
Each includes its own sources and build tools and can be built independently.
The installed Boot/App pair uses compatible contracts.
Source ownership is described in [project directories and code entry points](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry).
Detailed dependency and generated-path checks are described in [project publication](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/GITHUB_PUBLISH_zh-TW.md#fd-publication-layout).
After regenerating SC, check project settings and run Rebuild in CS+.

| Absolute address | Purpose |
| --- | --- |
| 0x0000..0x1FFF | 8KiB Boot and physical vectors |
| 0x2000..0x20FF | Complete 64-slot App jump table |
| 0x2100..0x217F |128-byte metadata core |
| 0x2180..0x21FF |128-byte reservedFF |
| From 0x2200 | App startup／code |
| App start + image_size -4 | Full-image CRC32 tail |
| 0x3FC00..0x3FFFF | Protected region |

- Open the selected FD Boot or App `.mtpj` in CS+ and run **Build/Rebuild**.
- The project's existing pre/post-build hooks automatically perform validation and packaging.
- For the IDE build workflow, see [CS+ build and artifact checks](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-app-build).
- Packaging retains at least 512-byte of Boot spare space, the complete IRQ table, RAM-only RFD, and partition boundaries.
- An App-only build does not modify the Boot.
- Operation is described in [CAN FD updates](https://released.github.io/slide_simple_renesas_isp_tool/#can-fd-update).


| Outputs | Usage |
| --- | --- |
| Boot `DefaultBuild/boot0000_1FFF.hex` | Install the FD Boot with a programmer |
| App `DefaultBuild/flash_app_variable_CRC.hex` | Install the App including metadata/CRC with a programmer |
| App `boot_app.hex` | Combined Boot/App initial installation |
| App `DefaultBuild/RL78_F24_Boot_loader_CAN_FD_app_update.bin` | Tool CAN FD update |
| App `DefaultBuild/app_build_report.html` | Report of actual BIN metadata/CRC/hash/IRQ |

<a id="can-fd-wire-format"></a>

### CAN FD packet format

- Each block contains at most 64 useful image bytes.
- Control and ACK also use FD+BRS.
- Control payload retains each command's original length.
- The following LE values are little-endian. The offset begins at 0 at the start of the App BIN.


| CAN ID／payload | Byte position | Meaning |
| --- | --- | --- |
| 0x700 BEGIN，8 bytes | 0 | 0x0B |
| Same as above | 1..3 | Block offset, LE24, 64-byte alignment |
| Same as above | 4..7 | CRC32 of the actual useful block data |
| 0x720 DATA，64 bytes、wire DLC15 | 0..N-1 | N=min(64,image_size-offset) image bytes |
| Same as above | N..63 | Pad the final block to 64 with FF<br>The Boot checks padding per byte; padding is excluded from the block CRC |
| 0x700 COMMIT，8 bytes | 0／1..3／4..7 | 0x0C/same offset/same CRC |
| 0x701 ACK，8 bytes | 0／1／2..3／4..7 | 0x0C/status/LE16 block sequence/LE32 next absolute programming address |

- A complete block uses BEGIN8 + DATA64 + COMMIT8, totaling 3 frames.
- version2 of Host Link command22 packages them in an 101-byte payload, below the 128-byte limit.
- After Header12 bytes, each entry contains LE16 standard ID, wire DLC, and decoded-length data.
- All version2 frames and the expected reply use FD+BRS. header byte9 is fixed at 0x0C.
- This extension accepts only DLC0..8 or 15 (64bytes).
- Classical version1/bit12 retains its original format.
- The Host only decodes and transports frames. It does not interpret BEGIN, the Flash address, or device metadata.


- The same block may be retried within a bound after explicit timeout/CRC/sequence outcomes.
- The Boot accepts identical duplicate frames, rejects conflicting frames, and does not program the most recently committed block again on replay.
- Programming does not resume automatically after link loss.
- Reconnect and confirm device state before further operation.


<!-- FD_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-f24-can-fd"></a>

### F24 × CAN FD: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F124FPJ5xFB／`0xF24B` |
| Boot project | `RL78_F24_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `7,570` bytes<br>Address span: `7,636` / `8,192` bytes<br>Contiguous tail: `556` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F24_Boot_loader_CAN_FD_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F24_Boot_loader_CAN_FD_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `247 KiB`<br>8 KiB Boot; maximum App is 247 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | nominal 500K、data 2M、BRS<br>standard control 0x700／reply 0x701，raw 0x720（64 bytes） |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool CAN FD operation](https://released.github.io/slide_simple_renesas_isp_tool/can-fd.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-device-engineering) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#device-update-timing) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f24-can-fd) · [App return to Boot implementation](architecture.html#enter-profile-f24-can-fd)
<!-- MODEL_DETAILS_END -->

---

[Previous: CAN Bootloader and engineering](can-device.html) · [Guide home](index.html) · [Next: I2C Bootloader and protocol format](i2c-device.html)
