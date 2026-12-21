[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# CAN Bootloader and engineering

EVM, CAN port, receive resources, update owner and Boot startup flow.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RH850/F1KM-S1](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RH850/F1KM-S1](flash-library-rh850.html#flash-only-rh850) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-device.html) · [RH850](../slide_boot_loader_for_RH850/can-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-device.html) · [U5L](../slide_boot_loader_for_U5L/can-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and purposes | [Read](#guide-can-device-1) | [RL78](../slide_boot_loader_for_RL78/can-device.html#guide-can-device-1) |
| Board and update settings | [Read](#guide-can-device-2) | [RL78](../slide_boot_loader_for_RL78/can-device.html#guide-can-device-2) |
| Flash layout | [Read](#guide-can-device-3) | [RL78](../slide_boot_loader_for_RL78/can-device.html#guide-can-device-3) |
| Boot startup and update | [Read](#guide-can-device-4) | [RL78](../slide_boot_loader_for_RL78/can-device.html#f13-boot-decision) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| RH850／R7F701684 | [Matching projects and configuration](#upgrade-rh850-can) | [Board records and limits](experiments.html#rh850-can-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- RH850_DEVICE_BEGIN -->
<a id="rh850-can-device"></a>

## RH850 MCU CAN device projects

- The R7F701684 EVM uses independent Classical CAN and CAN FD projects.
- App release settings and IRQ mapping are edited in C header files.
- The CS+ pre-build hook automatically generates identity / vector tables; the post-build hook checks the actual image and packages the BIN.


<a id="guide-can-device-1"></a>

### Projects and purposes

| Mode | Transfer | Boot | App |
| --- | --- | --- | --- |
| Classical CAN | `Sample_Project_RH850_S1_CAN_Transfer` | `Sample_Project_RH850_S1_Boot_loader_CAN` | `Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| CAN FD | `Sample_Project_RH850_S1_CAN_FD_Transfer` | `Sample_Project_RH850_S1_Boot_loader_CAN_FD` | `Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |

- These names identify projects.
- Source download URLs are not provided here.
- Boot, App and Transfer each contain their own CAN adapter, configuration and build tools and compile independently.
- For source responsibilities and entry points, see [Project directories and program entry points](boot-app-contract.html#rh850-project-entry).


For shared Transfer communication validation and operation, see [Custom Transfer](https://released.github.io/slide_simple_renesas_isp_tool/#custom-transfer).
For normal updates and reports, see [Tool operations](https://released.github.io/slide_simple_renesas_isp_tool/#tool-operation).

<a id="guide-can-device-2"></a>

### Board and update settings

| Item | Project configuration | Reference / code location |
| --- | --- | --- |
| MCU | RH850/F1KM-S1、R7F701684、100 pins、1 MiB Code Flash | EVM manual and CS+ device |
| Clock | X1 16 MHz、CPU 120 MHz、CAN communication clock 40 MHz | SC configuration, `generated_projection/evm_clock.c` and `Device_ClockInherited()` |
| CAN | CAN1 TX P10_7 Alt4／RX P10_6 Alt4<br>CAN4 TX P0_10 Alt5／RX P0_9 Alt5 | `can_port_config.h`、`hal/can/can_board.c` |
| Classical | nominal 500 kbit/s<br>standard request／response `0x700`／`0x701` | `can_boot_config.h` and `Device_CanInit()` |
| FD | nominal 500 kbit/s、data 2 Mbit/s、BRS、64-byte raw data frame | Corresponding FD project configuration and adapter |
| Transfer IDs | request／response `0x710`／`0x711` | `can_transfer_config.h` in each Transfer |
| UART log | UART0 TX P0_2、115200 bit/s | SC UART0<br>Bounded main-loop waits; UART CPU IRQ remains masked |
| RX | Each enabled port has an independent FIFO / 16-slot SPSC queue (15 usable), sharing EIINT23 | `Device_CanRxIsr()`<br>Reads at most 16 frames per invocation in total; no receive polling fallback |
| Tick | OSTM0、EIINT84、1 ms | SC OSTM0 and `ostmr_1ms_IRQ()` |

- Hardware settings follow the clock, Port, RS-CANFD and interrupt chapters of the [RH850/F1KM hardware manual](https://www.renesas.com/en/document/mah/rh850f1km-rh850f1kh-users-manual-hardware).
- Both EVM manuals list CAN / CAN FD transceivers.
- 2 Mbit/s wiring, termination and actual waveforms still require board checks.


<a id="rh850-evm-can-ports"></a>

#### EVM connections, port selection and CAN RAM

References: [BLDC Starter Kit V2 manual](https://www.renesas.com/en/document/mat/rh850f1km-s1-bldc-starter-kit-v2-users-manual) §4.1.8.3, Tables27 / 28,
and [Starter Kit V3 manual](https://www.renesas.com/en/document/mat/rh850f1km-s1-starter-kit-v3-user-manual-hardware) §4.2.7.3, Tables24 / 25.
The board's **CAN0 / CAN1 connectors** connect to **MCU CAN1 / CAN4**, respectively.

| MCU channel | Board connector | BLDC V2 routing | ASK V3 routing |
| --- | --- | --- | --- |
| CAN1 | CAN0／CN6 | S7_6、S7_5 ON | J20 1-2、3-4 |
| CAN4 | CAN1／CN8 | S7_4、S7_2 ON<br>S7_3、S7_1 OFF | J20 5-6、7-8 |

- For independent bus tests, keep S4_3 / S4_4 OFF to prevent an onboard link between the two buses.
- S4_1 / S4_2 control each bus termination resistor; configure them according to the actual bus ends.
- Configure each board's USB / power and UART jumpers according to its manual.


- Project-root `can_port_config.h` selects the project's CAN port.
- Configure compatible port, rate and ID in the paired installed Boot / App.
- Transfer uses its own settings.
- Set each item to 0 or 1 and enable at least one port:


```c
#define ENABLE_PORT_CAN0 (0U)
#define ENABLE_PORT_CAN1 (1U)
#define ENABLE_PORT_CAN2 (0U)
#define ENABLE_PORT_CAN3 (0U)
#define ENABLE_PORT_CAN4 (1U)
#define ENABLE_PORT_CAN5 (0U)
```

- Established pin mapping for the other four channels follows.
- Board wiring and transceivers require separate configuration when using them.
- The source is hardware manual Tables2C.41 / 2C.47, 100-pin alternative functions.


| MCU channel | TX | RX |
| --- | --- | --- |
| CAN0 | P0_0 Alt2 | P0_1 Alt7 |
| CAN1 | P10_7 Alt4 | P10_6 Alt4 |
| CAN2 | P0_4 Alt1 | P0_5 Alt7 |
| CAN3 | P0_8 Alt5 | P0_7 Alt7 |
| CAN4 | P0_10 Alt5 | P0_9 Alt5 |
| CAN5 | P0_14 Alt5 | P0_13 Alt7 |

| Resource | Allocation | Default CAN1 / CAN4 configuration |
| --- | --- | --- |
| Hardware RX FIFO | index = MCU channel, depth 16 per channel | FIFO1／FIFO4 |
| RX rule | Independent exact control ID per channel<br>Boot additionally has a raw rule | No routing across FIFO boundaries |
| CPU RAM queue | Allocated only for enabled port, 16 slots / 15 usable | Two independent queue / counter groups |
| TX buffer | local buffer0 of each channel | status index32／128 |
| CPU TX queue | 4 per channel, including unread completion credits | ISP waits for one protocol reply at a time<br>Actual RAM / stack is checked separately by the linker guard |
| RX Message Buffer / shared TX-RX FIFO | Not allocated | 0 |

- The RX / FIFO RAM formula in hardware manual §24.10.1.5 sums `depth × (12 + payload bytes)`.
- Available capacity across six channels is `3584 × 6 = 21504 bytes`, excluding fixed TX buffer space.
- Classical uses 320 bytes per channel.
- FD uses 1216 bytes per channel, 2432 bytes for two and 7296 bytes for six.
- The code checks the 64-byte payload upper bound at compile time.
- CPU RAM queue usage is calculated separately from CAN RAM.


- The shared RX IRQ reads enabled FIFO in rotation, at most 16 frames in total per invocation.
- It requests another interrupt after a full batch.
- Main loop reads RAM queue from each channel in rotation and sends each response on the request's source bus.
- The IRQ counter counts entries where the ISR actually obtains a frame for that port; an empty FIFO does not increment it.
- Queue / drop / error observations are recorded per port.
- A hardware lost indication is not an exact lost-frame count.


<a id="rh850-can-service"></a>

<a id="guide-can-device-7"></a>

### Reception and interrupts

#### CAN service, reply completion and error handling

Classical / FD Boot, App and Transfer share the MultiCHv4 service / driver core.
Each project owns hardware settings and its protocol adapter, using this page's EVM, mode, ID, rate and IRQ configuration.

```mermaid
flowchart TD
    IRQ["RX IRQ: read enabled FIFO in rotation within budget"] --> RX["Queue a complete frame in the source port RAM queue"]
    RX --> MAIN["Foreground: read frame, execute protocol and validation"]
    MAIN --> TX["Queue reply on the same port TX queue with a tag"]
    TX --> PROCESS["Can_Process: submit TX, observe completion or abort"]
    PROCESS --> RESULT{"Result for that tag?"}
    RESULT -- DONE --> OK["Reply complete; END / ENTER may proceed to restart"]
    RESULT -- timeout / abort / unconfirmed --> FAIL["Report failure; no automatic restart or protocol retransmission"]
```

| File / layer | Responsibility | Editable location |
| --- | --- | --- |
| `can_port_config.h` | Enabled MCU channel, static RX queue / CAN RAM upper bounds | Each project root |
| `hal/can/can_config.c` | Per-channel FIFO, timing, exact control / raw ID filters and pre-initialization resource checks | Project communication configuration |
| `hal/can/can_board.c` | EVM pin mux, actual clock checks, INTC and channel-local operations | Board porting |
| `hal/can/can_service.c/.h` | Complete frame queue, IRQ budget, TX tag / completion, timeout / cancel / diagnostics | Shared core |
| `hal/can/rs_canfd*` | frame / DLC / FIFO / rule / shared RAM validation and register driver | Shared core |
| `rh850_can_ports.c/.h` | ISP API, source channel replies, wire format checks and TX completion assessment | Protocol integration |
| `device_can.c`／`rh850_can.c` | Existing Boot / App / Transfer interfaces | Projects for each mode |

Each project uses its own `hal/can` service / driver and adapter.
Firmware builds use project-local copies, without separately obtaining standalone v4 or installing another runtime.

- `CanPorts_Read()` calls `Can_Process()` for TX / status, then reads the RAM queue.
- The main loop does not poll an IRQ-owned FIFO.
- The RX ISR does not parse protocols, output UART text or wait for TX.
- `CanPorts_Send()` succeeds only after receiving `CAN_TX_DONE` for the same tag; queue admission is not transmission completion.
- The existing END / ENTER reset gate therefore still requires reply completion; the original protocol separately checks metadata / Flash / CRC / version policy.


| State / operation | Behavior |
| --- | --- |
| RX queue full | Retain queued data, drop the new frame and increment that port drop observation |
| TX timeout | If incomplete 100 ms after submission, request one abort, then observe its result for at most 100 ms |
| TX result unconfirmed | Lock TX on that channel<br>No automatic retransmission or CAN restart; other channel operation remains independent |
| `Can_StopChannel()`／`Can_RecoverChannel()` | Foreground C API<br>Recovery clears that channel CPU RX queue, retains completion / diagnostics and does not reconfigure other channel resources or global CAN RAM |
| `Can_CancelTx(channel, tag)` | Cancel the oldest matching outstanding tag<br>A hardware completion race still returns DONE; an unconfirmed result is not reported as canceled |
| Status / diagnostic reads | Retain hardware error flags<br>`CLEAR_STATS` handles protocol statistics only, without resetting CAN or clearing hardware error evidence |

- Stop / recover / cancel do not add Tool operations or CAN ISP commands.
- Custom code using these API calls first ends the current protocol transaction and saves diagnostics.
- They do not release the Boot update owner or bypass update protection.
- Boot update workspace rules are maintained in [Multi-port update workspace](#rh850-update-port-owner).


<a id="rh850-update-port-owner"></a>

#### Multi-port update workspace

Transfer protocol context, statistics and replay cache are independent per port.
Boot has only one App Flash and metadata staging area, with a single update owner:

```mermaid
flowchart TD
    RX["An enabled CAN port receives a request"] --> Q{"Update owner already exists?"}
    Q -- No --> C{"Metadata RESET 0A？"}
    C -- Yes --> L["Record source port and begin staging"]
    C -- No --> READ["Provide discovery / INFO; START requires an owner"]
    Q -- Yes --> SAME{"Same port as owner?"}
    SAME -- No --> RO["Provide discovery / INFO only; reject session mutation"]
    SAME -- Yes --> G["Handle update through metadata / CRC / policy gates"]
    L --> G
    G --> X{"owner ABORT or reset?"}
    X -- Yes --> FREE["Release update owner"]
    G -- Idle for 30 seconds before START --> FREE
```

- Mutation commands from a non-owner return `BAD_STATE=2`, with the owner MCU channel in detail.
- raw data / BEGIN receives no reply and does not enter the workspace.
- discovery / INFO on another bus does not extend the existing staging lease.
- After START, ownership is not automatically released or transferred to another port.
- The owner ends the session with ABORT or reset.
- ABORT clears the RAM session without restoring an erased / written App.


- For individual tests, connect the host to CAN1 and complete Transfer or an update.
- Then connect to CAN4 and repeat the same procedure.
- The Tool Bridge port menu selects the **host port**; actual wiring and the compile-time settings above determine the device port.


<a id="guide-can-device-3"></a>

### Flash layout

Boot64KiB, App start 10000h and RAM monitor / FCL configuration are maintained in [Flash and image layout](boot-app-contract.html#rh850-flash-layout).
Check App, Transfer and programmer file ranges against their respective packaged outputs.

<a id="guide-can-device-9"></a>

### Projects and builds

Boot / App / Transfer each open their own `.mtpj` directly in CS+ for **Build / Rebuild**.
For the complete output table, see [Building and using outputs](https://released.github.io/slide_boot_loader_for_RH850/app-development.html#rh850-build-products).

<a id="guide-can-device-10"></a>

### Validation items

| Item | Project checks |
| --- | --- |
| Clock／pin | R7F701684, 16MHz, CPU120 / CAN40MHz and CAN1 / CAN4 routing |
| Reception | Shared RX IRQ, per-port FIFO and CPU queue, overflow / drop observations |
| Reply | source port, TX tag / DONE and reset only after complete reply |
| Update contract | Metadata／target／mode／rate／layout／policy／CRC／vectors |
| Flash | FCL RAM chain, 38 blocks, 256-byte page and Boot range protection |
| App | EBASE / full INTBP, APP_READY, live identity and independent counter |

<a id="rh850-boot-flow"></a>

<a id="guide-can-device-4"></a>

### Boot startup and update

#### Update and startup flow

- App validity includes metadata, CRC, entry, exception and the 512-entry IRQ table.
- After update, the Tool confirms App using APP_READY and live identity / version / build / size comparisons.
- 100% alone is not evidence that the App has executed.


- Stop the peripherals enabled by this Boot run before handoff.
- The CAN adapter's `CanPorts_Stop()` checks service readiness with `Can_IsReady()`.
- When directly starting a valid App before CAN is enabled, it returns immediately. If CAN is enabled, it stops the controller and cleans pending transmission data before handing off to App.


```mermaid
flowchart TD
    R["Device reset: initialize and read request"] --> V{"Full App valid?"}
    V -- No --> B["Remain in Boot and enable CAN update"]
    V -- Yes --> E{"ENTER request？"}
    E -- No --> A["Switch EBASE / INTBP, initialize App and APP_READY"]
    E -- Yes --> B
    B -- Valid App and idle for 30 seconds before START --> A
    B --> S{"Metadata seal and START accepted?"}
    S -- No: reply with reason --> B
    S -- Yes --> U["Disable automatic timeout; receive and erase / write App"]
    U --> N{"END full image validation passes?"}
    N -- No: remain in Boot --> B
    N -- Yes: reset after successful ACK --> R
```
<!-- RH850_DEVICE_END -->

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-can"></a>

### RH850 × CAN: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot project | `Sample_Project_RH850_S1_Boot_loader_CAN` |
| Boot Flash usage | Allocated sections: `46,724` bytes<br>Address span: `48,272` / `65,536` bytes<br>Contiguous tail: `17,264` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_FFFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/Sample_Project_RH850_S1_Boot_loader_CAN_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x10000`, capacity `960 KiB`<br>64 KiB Boot and maximum 960 KiB App<br>Check Flash / debugger reservations against paired projects and programmer settings. |
| Data interface | Classical 500K<br>standard control 0x700 / reply 0x701; raw 0x720..0x727 (8 bytes each) |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`<br>Return-to-Boot request: `signature／request／反碼／owner` |

- [Tool CAN operation](https://released.github.io/slide_simple_renesas_isp_tool/can-update.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RH850/can-device.html#guide-can-device-4) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-can-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RH850/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-rh850-can) · [App return to Boot implementation](architecture.html#enter-profile-rh850-can)
<!-- MODEL_DETAILS_END -->

---

[Previous: MCU examples and wiring index](examples.html) · [Guide home](index.html) · [Next: CAN FD Bootloader and engineering](can-fd-device.html)
