<a id="article_top"></a>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="index__article_top"></a>

# RA6 Bootloader

- [EVM and scope](#index__ra6-evm)
- [Choose a reading task](#index__reader-tasks)
- [Choose an interface](#index__boot-interfaces)

This guide covers Boot/App architecture and update flow, Metadata/IRQ, packet formats, MCU configuration, Flash porting and experiments.

<a id="index__ra6-evm"></a>

## EVM and scope

EVM: **Renesas EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**.

- RA6M3 Device examples use e² studio and FSP 6.7.0.
- UART, I2C and Xmodem each have independent Transfer, Boot and App projects.
- [EVM wiring, voltage and jumpers](#serial-device__ra6m3-evm-wiring).
- [Project, board-evidence and measurement scope](#experiments__experiment-scope).

<a id="index__reader-tasks"></a>

## Choose a reading task

| Reading task | Direct entry |
| --- | --- |
| ISP architecture and update flow | [Boot/App lifecycle](#architecture__article_top) |
| App-to-Boot return mechanism | [ENTER, reply completion and reset](#app-development__app-enter-boot) |
| App Metadata and IRQ | [Image and interrupt configuration](#app-development__article_top) |
| ISP packet formats by interface | [Communication layers and packet formats](#protocols__article_top) |
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| Project integration and Flash porting | [Porting starting point](#porting__porting-start) |
| MCU, interface and role examples | [Project and example index](#examples__device-upgrade-paths) |
| MCU/EVM configuration and wiring | [Data, Log and board settings](#serial-device__ra6m3-evm-wiring) |
| Update timings, measurements and source reports | [Experiments by interface](#experiments__experiment-scope) |

<a id="index__boot-interfaces"></a>

## Choose an interface

| Interface | Example scope | Direct entry |
| --- | --- | --- |
| CAN | Not provided by this RA6M3 project set | [Scope and shared protocol](#can-device__article_top) |
| CAN FD | Not provided by this RA6M3 project set | [Scope and shared protocol](#can-fd-device__article_top) |
| I2C | Transfer／Boot／App | [Projects, flow and format](#i2c-device__article_top) |
| UART | Transfer／Boot／App | [Projects, flow and format](#uart-device__article_top) |
| Xmodem | Transfer／Boot／App | [Projects, flow and format](#xmodem-device__article_top) |

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="architecture__article_top"></a>

# Bootloader architecture

- [Boot, App and Host responsibilities](#architecture__boot-architecture)
- [Startup, update and handoff](#architecture__boot-app-handoff)
- [Platform differences](#architecture__platform-differences)
- [Receive raw data, validate and program](#architecture__ra6m3-update-flow)
- [Xmodem Boot FACI commands and Log](#architecture__ra6m3-xmodem-faci)
- [Model-specific Boot flows](#architecture__model-boot-flows)

<a id="architecture__boot-architecture"></a>

## Boot, App, and Host responsibilities

The RL78 guide owns the [shared responsibilities and lifecycle](../slide_boot_loader_for_RL78/architecture.html#boot-architecture). PC Tool, MCU Host Bridge, Device Boot and App retain the same layers.

- Boot validates images and owns the protected update entry and Flash backend.
- App serves INFO and metadata readback, then uses ENTER to return to Boot.
- Transfer is a standalone programmer image with no Flash erase/program callbacks.
- RA6M3 uses Cortex-M VTOR, MSP and a Thumb entry. See the [A3V1 reference](#reference__article_top).

<a id="architecture__boot-app-handoff"></a>

## Startup, update, and handoff

The RAM handoff area is `0x2007FFE0–0x2007FFFF`, excluded from stack/data allocation.

- ENTER cookies validate signature, inverse words and software-reset source, and are consumed once.
- Cold or external reset does not trust a stale RAM request.
- Boot validates Metadata, all vectors and whole-image CRC, then stops peripherals and IRQs before entering App.
- Boot first loads executable RAM using Flash-resident `Ra6m3BootCopyWords()`, then calls FSP `SystemInit()`. Flash-busy libc/IRQ functions must be initialized before first use.
- Handoff releases the Boot MSP/PSP Stack Pointer Monitor before selecting the App VTOR/MSP and Thumb Reset Handler.
- The App's FSP `SystemInit()` installs and enables its own stack monitor. Boot and App own independent stack ranges; masking ordinary IRQs does not replace this handoff.
- App checks the Boot-supplied entry marker. Jumping directly to App `main()` does not implement this contract.
- After ENTER, an intact idle App can resume after 30 seconds. Once writing starts, Boot retains update/recovery state.


<div class="flow-start"></div>

### RA6M3 Boot startup and App handoff

```mermaid
flowchart TD
    accTitle: RA6M3 Boot startup and App handoff
    accDescr: Boot consumes a software-reset request once, checks the installed image, stays in Boot for ENTER or invalid images, and otherwise starts the App through its Cortex-M vector table.
PRE[Boot Flash copies executable RAM without libc] --> A[FSP SystemInit and hardware_init]
    A --> B[Consume reset source and one-shot cookie]
    B --> C{Metadata, vectors and whole-image CRC valid?}
    C -->|No| E[Initialize resident Boot and data link]
    C -->|Yes| D{ENTER request?}
    D -->|Yes| E
    D -->|No| F[Stop peripherals, NVIC and SysTick]
    F --> MON[Unlock and disable Boot MSP and PSP monitors]
    MON --> G[Set App marker, VTOR and MSP]
    G --> H[Branch to Thumb reset entry]
    H --> APPINIT[App FSP installs its own stack monitor and initializes C data]
    APPINIT --> APPLOOP[Validate App marker and image, then foreground service]
    E --> I[Foreground IspProjectPoll]
    I --> IDLE{Valid intact App and 30 seconds idle?}
    IDLE -->|Yes| F
    IDLE -->|No| I
```

<a id="architecture__platform-differences"></a>

## Platform differences

| Item | RL78 / RH850 reference | RA6M3 |
| --- | --- | --- |
| Packets | [Shared format owner](#protocols__article_top) | Same commands and CRC contracts |
| Flash driver | Device-specific FSL / RFD / RFSP / FCL | FSP Flash HP<br>128-byte program／32-KiB App erase |
| IRQ | RL78 dispatcher／RH850 R8V1 | A3V1、112 vectors、VTOR／MSP |
| App boundary | Platform-specific | 64-KiB Boot<br>Final 32 KiB reserved |
| IDE and peripherals | CS+ / family-specific peripherals | e² studio／FSP<br>SCI8 data、SCI7 Log、IIC2 |

<a id="architecture__ra6m3-update-flow"></a>

## Receive raw data, validate and program

The same wire commands reach the Device engine through each interface's foreground parser. Metadata is fully validated before writes, and the whole image is checked at completion. RA6M3 adapters retain platform-specific Flash and cookie protection.

<div class="flow-start"></div>

### RA6M3 receive, validate and program

```mermaid
flowchart TD
    accTitle: RA6M3 receive, validate and program
    accDescr: Complete requests pass frame CRC and metadata policy before programming. The first write in each block erases it, four-byte input is accumulated into 128-byte pages, and reset requires full-image validation and a complete physical reply.
A[Complete UART frame or I2C STOP candidate] --> B{Frame CRC and command valid?}
    B -->|No| X[Reject request, preserve confirmed state]
    B -->|Yes| C[Stage and validate all metadata]
    C --> D{START policy and geometry match?}
    D -->|No| X
    D -->|Yes| E[First WRITE in block erases 32 KiB]
    E --> F[Accumulate ordered input into 128-byte pages]
    F --> G{END or EOT, full image valid?}
    G -->|No| X
    G -->|Yes| H[Send complete reply]
    H --> I{Physical completion confirmed?}
    I -->|No| Y[Cancel pending reset, retain unknown result]
    I -->|Yes| J[Software reset, Boot validates and starts App]
```

<a id="architecture__ra6m3-xmodem-faci"></a>

## Xmodem Boot FACI commands and Log

- Code Flash program units contain 128 bytes.
- `RA6M3_BOOT_LOG_ENABLE` in `src/isp_project_config.h` defaults to `0`, disabling Boot startup, START, page and error text. Set it to `1` and rebuild the same e² studio project to enable diagnostics.
- Save and mask maskable interrupts while issuing `E8`, the word count, 64 halfword values and `D0`.
- The original interrupt state is restored after D0 and the barrier, before waiting for FRDY. Erase and full program-completion waits retain existing IRQ service.
- The Busy chain, IRQ/callback/configuration closure and first-fault snapshot reside in RAM. With Log enabled, SCI7 text is emitted after leaving PE mode.
- With Log enabled, startup includes `faci=atomic1` and each successful page logs its address, duration and Device UART counters before the corresponding Xmodem block ACK.
- `FLASH_CMD`/`FLASH_CURSOR` retain the first observed stage, FCMDR, FSADDR and driver cursors. Stage 255 means no earlier command stage was observed.
- Log failure does not retry Flash or change the update result. Boot has no terminal reset command handler.
- [Update timings and source reports](#experiments__ra6m3-xmodem-update-measurements) separate Boot-Log-off measurements from runs with per-page Log enabled.

<a id="architecture__model-boot-flows"></a>

## Model-specific Boot flows

- The lifecycle is shared.
- Startup order, stay conditions and the CPU handoff remain project-specific.

| Model / interface | Startup | Stay / return | App handoff |
| --- | --- | --- | --- |
| <a id="architecture__boot-flow-ra6m3-i2c"></a>RA6M3 / I2C | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |
| <a id="architecture__boot-flow-ra6m3-uart"></a>RA6M3 / UART | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |
| <a id="architecture__boot-flow-ra6m3-xmodem"></a>RA6M3 / Xmodem | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |

Source entry: each project's `custom_func.c` (`src/custom_func.c` on RA6M3), startup adapter and local handoff/Flash modules. Transfer never enters this Boot/App path.

<a id="architecture__boot-flash-usage"></a>

## Boot Flash usage

- Figures come from each project's DefaultBuild linker map or Debug ELF load sections.
- Address span includes gaps and alignment from Boot start to its final used address.
- Contiguous tail is reserved space minus address span.
- Flash initializers for RAM execution are included. BSS and monitor / option regions outside Boot are excluded.
- HEX text length and partition-filling bytes do not represent code usage.
- Compiler and build options can change these figures. Existing project budget guards still apply.

Unit: bytes. [Build-source identities](data/boot_flash_usage.json).

| Model / interface | Boot reserve | Allocated sections | Address span | Contiguous tail |
| --- | ---: | ---: | ---: | ---: |
| RA6M3 / I2C | `65,536` | `17,726` | `18,542` | `46,994` |
| RA6M3 / UART | `65,536` | `15,886` | `16,702` | `48,834` |
| RA6M3 / Xmodem | `65,536` | `17,586` | `18,402` | `47,134` |

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="protocols__article_top"></a>

# ISP packet format index

- [Transport and image layers](#protocols__packet-layers)
- [Formats by interface](#protocols__device-wire-formats)

<a id="protocols__packet-layers"></a>

## Communication layers and image formats

- PC to Host Bridge uses Host Link v2. The Bridge command number and Device command number belong to different layers.
- Device UART, I2C and Xmodem control retain framed ISP.
- Xmodem data uses XMODEM-CRC128.
- App BIN uses Metadata format 6, UPD1 policy and whole-image CRC32. RA6M3 uses A3V1 as its IRQ ABI.

[Shared frame, command, INFO and Status](/slide_boot_loader_for_RL78/serial-protocol.html#guide-serial-device-5).

<a id="protocols__device-wire-formats"></a>

## Formats by interface

| Interface | Canonical complete format | RA6M3 implementation |
| --- | --- | --- |
| CAN | [CAN control／raw data](../slide_boot_loader_for_RL78/reference.html#guide-reference-10) | Not provided by this set |
| CAN FD | [FD+BRS and raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html) | Not provided by this set |
| I2C | [STOP／reply window](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) | [IIC2 adapter](#i2c-device__article_top) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) | [SCI8 adapter](#uart-device__article_top) |
| Xmodem | [CRC128／EOT／ACK](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) | [Stream and page writer](#xmodem-device__article_top) |

Complete byte offset, endianness, command payload and CRC coverage definitions remain in those owners. Platform pages do not define another wire format.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="examples__article_top"></a>

# MCU examples and wiring index

- [Select EVM and interface](#examples__device-upgrade-paths)
- [Transfer, Boot and App](#examples__example-roles)
- [Independent project names](#examples__project-catalog)

<a id="examples__device-upgrade-paths"></a>

## Select EVM and interface

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

| Interface | Configuration and mechanism | Wiring | Board evidence |
| --- | --- | --- | --- |
| I2C | [IIC2](#i2c-device__upgrade-ra6m3-i2c) | [Connectors](#serial-device__ra6m3-evm-wiring) | [I2C](#experiments__ra6m3-i2c-update-measurements) |
| UART | [SCI8](#uart-device__upgrade-ra6m3-uart) | [Connectors](#serial-device__ra6m3-evm-wiring) | [UART](#experiments__ra6m3-uart-update-measurements) |
| Xmodem | [CRC128](#xmodem-device__upgrade-ra6m3-xmodem) | [Connectors](#serial-device__ra6m3-evm-wiring) | [Xmodem](#experiments__ra6m3-xmodem-update-measurements) |

Project names identify roles and pairs.

The [GitHub sample catalog](../slide_simple_renesas_isp_tool/downloads.html#sample-repositories-ra6) lists the available Transfer, Boot and App projects.

<a id="examples__example-roles"></a>

## Transfer, Boot, and App

| Role | Installation / input | Responsibility |
| --- | --- | --- |
| Transfer | Its own ELF / HEX | PING / ECHO / counters<br>No App BIN or Flash erase/program |
| Boot | Paired Boot ELF / HEX | Resident update, image validation and Flash backend |
| App | Paired `_update.bin` | App behavior, INFO / readback and ENTER |

UART_printf is the Log/timer/LED starting point. Each ISP project owns its sources, FSP configuration and build tools independently.

<a id="examples__project-catalog"></a>

## Independent project names

### I2C

- Transfer：`Sample_Project_RA6M3_I2C_Slave_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_I2C`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app`

### UART

- Transfer：`Sample_Project_RA6M3_UART_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_UART`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_UART_app`

### Xmodem

- Transfer：`Sample_Project_RA6M3_Xmodem_Transfer`
- Boot：`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`
- App：`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app`

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="can-device__article_top"></a>

# CAN scope and shared protocol

- [RA6M3 example scope](#can-device__interface-scope)

<a id="can-device__interface-scope"></a>

## RA6M3 example scope

This RA6M3 project set provides I2C, UART and Xmodem Transfer/Boot/App, without a CAN example. This describes project scope rather than the hardware capabilities of other RA MCUs or EVMs.

- [Shared CAN engineering and format](../slide_boot_loader_for_RL78/can-device.html).
- [RH850 CAN comparison](../slide_boot_loader_for_RH850/can-device.html).
- [RA6M3 project index](#examples__article_top).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="can-fd-device__article_top"></a>

# CAN FD scope and shared protocol

- [RA6M3 example scope](#can-fd-device__interface-scope)

<a id="can-fd-device__interface-scope"></a>

## RA6M3 example scope

This RA6M3 project set provides I2C, UART and Xmodem Transfer/Boot/App, without a CAN FD example. This describes project scope rather than the hardware capabilities of other RA MCUs or EVMs.

- [Shared CAN FD engineering and format](../slide_boot_loader_for_RL78/can-fd-device.html).
- [RH850 CAN FD comparison](../slide_boot_loader_for_RH850/can-fd-device.html).
- [RA6M3 project index](#examples__article_top).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="i2c-device__article_top"></a>

# I2C Bootloader and protocol format

[Step-by-step integration and interface differences](#porting__porting-profile-ra6m3-i2c) · [App return to Boot implementation](#app-development__enter-profile-ra6m3-i2c)

- [Projects and wiring](#i2c-device__upgrade-ra6m3-i2c)
- [Boot Flash reserve and usage](#i2c-device__boot-flash-usage-ra6m3-i2c)
- [Communication settings](#i2c-device__i2c-settings)
- [Boot receive and reply mechanism](#i2c-device__i2c-boot-flow)
- [Protocol Format](#i2c-device__i2c-protocol)
- [Errors, completion and source mapping](#i2c-device__i2c-completion)

<a id="i2c-device__upgrade-ra6m3-i2c"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | IIC2 | [Transfer／Boot／App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [I2C](#experiments__ra6m3-i2c-update-measurements) |

<a id="i2c-device__boot-flash-usage-ra6m3-i2c"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `17,726` bytes<br>Address span: `18,542` / `65,536` bytes<br>Contiguous tail: `46,994` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |

<a id="i2c-device__i2c-settings"></a>

## Communication settings

Default: 100 kHz, 7-bit address `0x20`. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](#serial-device__guide-serial-device-2) · [Tool operation](#tool-guides__tool-links).

<a id="i2c-device__i2c-boot-flow"></a>

## Boot receive and reply mechanism

- A STOP boundary forms one complete request candidate. Trailing bytes reject the request.
- The reply window remains 111 bytes. The Driver reserves two additional FF look-ahead bytes to preserve FSP prefetch accounting.
- The ISR wrapper captures NACK/STOP before FSP clears flags.
- Exactly 111 read bytes, master NACK and STOP must agree before reply completion.
- Preloading, short reads, restart, unread replies and expiry do not trigger a pending reset.


<div class="flow-start"></div>

### RA6M3 IIC2 STOP and reply completion

```mermaid
flowchart TD
    accTitle: RA6M3 IIC2 STOP and reply completion
    accDescr: IIC2 latches a STOP-delimited request for foreground decoding. Driver preload is not completion; only a full 111-byte read with master NACK and STOP permits a pending reset.
A[IIC2 RX events] --> B[Latch complete STOP candidate]
    B --> C[Foreground frame validation and dispatch]
    C --> D[Snapshot encoded reply]
    D --> E[Driver preload with two FF look-ahead bytes]
    E --> F{111 wire bytes, master NACK and STOP?}
    F -->|Yes| G[Confirm reply completion]
    F -->|No| H[Short or abandoned reply cancels pending reset]
```

[Complete Flash update flow](#architecture__ra6m3-update-flow) · [App ENTER flow](#app-development__app-enter-boot).

<a id="i2c-device__i2c-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="i2c-device__i2c-completion"></a>

## Errors, completion and source mapping

After END/EOT succeeds, the Tool still requires APP_READY and 256-byte installed metadata. Cancellation or an unknown result does not automatically replay erase/END/RUN.

- `src/custom_func.c`: foreground dispatch, timer flags, LED/Log.
- `ra6m3_isp_runtime.c`: roles, framing and pending actions.
- `ra6m3_i2c.c` / `ra6m3_uart.c`: data bus adapters.
- `ra6m3_image.c` / `ra6m3_flash.c`: image and Boot Flash backend.
- Boot is silent by default. App/Transfer SCI7 Log is independent of the data interface.

[Results and reports](#tool-guides__tool-links).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="uart-device__article_top"></a>

# UART Bootloader and protocol format

[Step-by-step integration and interface differences](#porting__porting-profile-ra6m3-uart) · [App return to Boot implementation](#app-development__enter-profile-ra6m3-uart)

- [Projects and wiring](#uart-device__upgrade-ra6m3-uart)
- [Boot Flash reserve and usage](#uart-device__boot-flash-usage-ra6m3-uart)
- [Communication settings](#uart-device__uart-settings)
- [Boot receive and reply mechanism](#uart-device__uart-boot-flow)
- [Protocol Format](#uart-device__uart-protocol)
- [Errors, completion and source mapping](#uart-device__uart-completion)

<a id="uart-device__upgrade-ra6m3-uart"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [UART](#experiments__ra6m3-uart-update-measurements) |

<a id="uart-device__boot-flash-usage-ra6m3-uart"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `15,886` bytes<br>Address span: `16,702` / `65,536` bytes<br>Contiguous tail: `48,834` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |

<a id="uart-device__uart-settings"></a>

## Communication settings

Default: 115200 baud, 8-N-1. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](#serial-device__guide-serial-device-2) · [Tool operation](#tool-guides__tool-links).

<a id="uart-device__uart-boot-flow"></a>

## Boot receive and reply mechanism

- RX ISR only enqueues into a bounded ring. A full queue drops the newest byte and records it.
- Foreground handles framing, CRC, commands and replies.
- TX_DATA_EMPTY is not completion; pending actions wait for TX_COMPLETE.
- TX has a finite deadline and failure latch, without automatic Flash-command replay.
- App/Transfer can expose read-only UART diagnostics, separating Device lifetime values from Bridge deltas.


<div class="flow-start"></div>

### RA6M3 SCI8 framed ISP

```mermaid
flowchart TD
    accTitle: RA6M3 SCI8 framed ISP
    accDescr: RX interrupts enqueue bounded binary data. Foreground validates complete frames and CRC, dispatches commands and confirms TX_COMPLETE before consuming a pending reset. Overflow and failed TX remain observable.
A[SCI8 RX IRQ] --> B[Bounded RX ring]
    B --> C[Foreground complete-frame CRC check]
    C --> D{Request valid?}
    D -->|No| E[Reject or record RX error]
    D -->|Yes| F[Dispatch and encode reply]
    F --> G{Physical TX_COMPLETE?}
    G -->|Yes| H[Release pending action]
    G -->|Failure or deadline| I[Latch TX failure, cancel pending reset]
```

[Complete Flash update flow](#architecture__ra6m3-update-flow) · [App ENTER flow](#app-development__app-enter-boot).

<a id="uart-device__uart-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="uart-device__uart-completion"></a>

## Errors, completion and source mapping

After END/EOT succeeds, the Tool still requires APP_READY and 256-byte installed metadata. Cancellation or an unknown result does not automatically replay erase/END/RUN.

- `src/custom_func.c`: foreground dispatch, timer flags, LED/Log.
- `ra6m3_isp_runtime.c`: roles, framing and pending actions.
- `ra6m3_i2c.c` / `ra6m3_uart.c`: data bus adapters.
- `ra6m3_image.c` / `ra6m3_flash.c`: image and Boot Flash backend.
- Boot is silent by default. App/Transfer SCI7 Log is independent of the data interface.

[Results and reports](#tool-guides__tool-links).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="xmodem-device__article_top"></a>

# Xmodem Bootloader and protocol format

[Step-by-step integration and interface differences](#porting__porting-profile-ra6m3-xmodem) · [App return to Boot implementation](#app-development__enter-profile-ra6m3-xmodem)

- [Projects and wiring](#xmodem-device__upgrade-ra6m3-xmodem)
- [Boot Flash reserve and usage](#xmodem-device__boot-flash-usage-ra6m3-xmodem)
- [Communication settings](#xmodem-device__xmodem-settings)
- [Boot receive and reply mechanism](#xmodem-device__xmodem-boot-flow)
- [Protocol Format](#xmodem-device__xmodem-protocol)
- [Errors, completion and source mapping](#xmodem-device__xmodem-completion)

<a id="xmodem-device__upgrade-ra6m3-xmodem"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [Xmodem](#experiments__ra6m3-xmodem-update-measurements) |

<a id="xmodem-device__boot-flash-usage-ra6m3-xmodem"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `17,586` bytes<br>Address span: `18,402` / `65,536` bytes<br>Contiguous tail: `47,134` bytes<br>[Calculation basis](#architecture__boot-flash-usage) |

<a id="xmodem-device__xmodem-settings"></a>

## Communication settings

Default: 115200 baud, 8-N-1, XMODEM-CRC128. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](#serial-device__guide-serial-device-2) · [Tool operation](#tool-guides__tool-links).

<a id="xmodem-device__xmodem-boot-flow"></a>

## Boot receive and reply mechanism

- Control retains framed ISP. Data uses the existing 128-byte Xmodem blocks, CRC16 and EOT/ACK.
- Boot feeds valid data into its 128-byte Flash page adapter. END/EOT still validates whole-App CRC32.
- App/Transfer command `0x24` streams into a RAM sink without Flash writes.
- Control-TX failure clears streaming and pending reset so a stale reset cannot execute.


<div class="flow-start"></div>

### RA6M3 XMODEM-CRC128 data path

```mermaid
flowchart TD
    accTitle: RA6M3 XMODEM-CRC128 data path
    accDescr: Framed control starts a CRC128 stream. Valid blocks feed the Boot page writer or the App/Transfer RAM sink; invalid or duplicate blocks follow existing CRC128 rules. A failed control TX clears streaming and pending reset.
A[Framed control selects stream] --> B[Receive CRC128 block]
    B --> C{Block CRC and sequence valid?}
    C -->|No| D[Reject according to CRC128 rules]
    C -->|Yes| E{Role}
    E -->|Boot| F[Ordered page writer and Flash]
    E -->|App or Transfer| G[RAM diagnostic sink]
    F --> H[ACK or final EOT validation]
    G --> H
    H --> I{Control TX complete?}
    I -->|No| J[Clear streaming and pending reset]
    I -->|Yes| K[Continue or complete stream]
```

[Complete Flash update flow](#architecture__ra6m3-update-flow) · [App ENTER flow](#app-development__app-enter-boot).

<a id="xmodem-device__xmodem-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="xmodem-device__xmodem-completion"></a>

## Errors, completion and source mapping

After END/EOT succeeds, the Tool still requires APP_READY and 256-byte installed metadata. Cancellation or an unknown result does not automatically replay erase/END/RUN.

- `src/custom_func.c`: foreground dispatch, timer flags, LED/Log.
- `ra6m3_isp_runtime.c`: roles, framing and pending actions.
- `ra6m3_i2c.c` / `ra6m3_uart.c`: data bus adapters.
- `ra6m3_image.c` / `ra6m3_flash.c`: image and Boot Flash backend.
- Boot is silent by default. App/Transfer SCI7 Log is independent of the data interface.

[Results and reports](#tool-guides__tool-links).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="app-development__article_top"></a>

# App Metadata and IRQ

[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [App settings and outputs](#app-development__app-settings)
- [Adding IRQs and validating vectors](#app-development__app-vectors)
- [App commands and return to Boot](#app-development__app-enter-boot)

<a id="app-development__app-settings"></a>

## App settings and outputs

- Edit versions and update policy in the selected App's `app_image_config.h`.
- `isp_project_config.h` and FSP settings define the data interface and must match the paired Boot.
- The IDE build hook `package_image.ps1` produces Metadata, whole-image CRC and update BIN from the actual ELF.
- App HEX/BIN contain only the App region. App-only builds preserve the paired Boot.
- [Fields by byte and address conversion](#reference__ra6m3-metadata).

<a id="app-development__app-vectors"></a>

## Adding IRQs and validating vectors

1. Configure the App FSP peripheral and IRQ callback in `configuration.xml`.
2. After Generate Project Content, inspect `ra_gen/vector_data.*` and `hal_data.*`.
3. Preserve the 112-entry A3V1 table and 512-byte alignment.
4. Build and inspect the entry prefix, descriptor and all vectors.

A present handler must be a Thumb address in App code, outside Metadata, RAM, FF gaps and the CRC trailer. Unused ICU entries are zero. Boot uses its own RAM IRQ closure during Code Flash PE.

<a id="app-development__app-enter-boot"></a>

[Actual App return programs by MCU/interface](#app-development__profile-enter-paths)

## App commands and return to Boot

INFO and metadata readback report the installed image. ENTER resets only after a complete physical reply. Failure, expiry or abandonment cancels the pending reset.

1. The `loop()` in `src/custom_func.c` keeps calling `IspProjectPoll()` to process data-interface commands.
2. App replies to a valid ENTER first. UART/Xmodem confirms complete transmission; I2C confirms the full READY reply and final NACK/STOP.
3. Only after reply completion does `PerformAction()` call `Ra6m3RequestReset(RA6M3_RESET_ENTER)`, write a one-shot cookie and request a software reset.
4. Boot uses `Ra6m3TakeBootRequest()` to check the cookie, inverse words and software-reset source, consume the request and remain in the update service.

- `src/hal/isp/ra6m3_isp_runtime.c` owns command handling and the reply-completion action gate.
- `src/hal/device/ra6m3_handoff.c` owns the cookie, reset and App handoff.
- Reserved RAM is `0x2007FFE0..0x2007FFFF`, excluded from stack/data allocation.
- ENTER does not erase or program App Flash. UART Log z/Z and x/X request a normal reset, separately from the ENTER stay request.
- The Tool enables updates only after confirming the same target is in Boot. See the [shared operation flow](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update) for read-only reconciliation of an unconfirmed reply.

App also retains PING, ECHO and counters. Xmodem App diagnostic streams use a RAM sink without Flash writes. The diagram focuses on the INFO and ENTER handoff paths.

See the [shared protocol owner](#protocols__article_top) for complete commands and Status.


<div class="flow-start"></div>

### RA6M3 App ENTER and one-shot Boot request

```mermaid
flowchart TD
    accTitle: RA6M3 App ENTER and one-shot Boot request
    accDescr: The App verifies its Boot-supplied entry marker and image, serves read-only commands, and resets into resident Boot only after completing the ENTER acknowledgement. Abandoned replies cancel the pending reset.
A[Boot-supplied marker and App reset entry] --> B[Check marker and installed image]
    B --> C[Initialize data link and foreground loop]
    C --> D{CRC-valid command}
    D -->|INFO or readback| E[Return live state and metadata]
    D -->|ENTER| F[Prepare acknowledgement]
    F --> G{Complete physical reply confirmed?}
    G -->|No| H[Cancel pending reset]
    G -->|Yes| I[Write one-shot ENTER cookie]
    I --> J[Software reset, Boot waits for update]
```

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="app-development__profile-enter-paths"></a>

### App return programs by MCU and interface

The entries below identify actual App foreground service, reply conditions and the paired Boot consumer. Retain them with their parser, driver, timer, metadata, IRQ and retained RAM contract.

<a id="app-development__enter-profile-ra6m3-i2c"></a>

#### RA6M3 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](#porting__porting-profile-ra6m3-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="app-development__enter-profile-ra6m3-uart"></a>

#### RA6M3 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](#porting__porting-profile-ra6m3-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="app-development__enter-profile-ra6m3-xmodem"></a>

#### RA6M3 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](#porting__porting-profile-ra6m3-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<!-- PROFILE_ENTER_PATHS_END -->


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="serial-device__article_top"></a>

# Serial projects, EVM and wiring

[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [EK-RA6M3 wiring](#serial-device__ra6m3-evm-wiring)
- [J-Link, J15 and J16](#serial-device__ra6m3-debug-boot)
- [Configuration and sources](#serial-device__guide-serial-device-1)
- [e² studio build and outputs](#serial-device__guide-serial-device-2)

<a id="serial-device__ra6m3-evm-wiring"></a>

## EK-RA6M3 wiring quick reference

EVM: **EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**. Data connects to the MCU Host Bridge; SCI7 Log uses a separate USB-UART.

| Purpose | MCU signal | EVM connector |
| --- | --- | --- |
| UART／Xmodem TX | SCI8／P105 | PMOD2 J25-2 |
| UART／Xmodem RX | SCI8／P104 | PMOD2 J25-3 |
| I2C SCL | IIC2／P512 | J24-10 |
| I2C SDA | IIC2／P511 | J24-9 |
| Log TX | SCI7／P613 | J23-2 |
| Log RX | SCI7／P614 | J23-1 |
| Common ground | GND | For example J25-5 / J25-11 |
| LED1 | P403，active-high | Blue LED, E27 connected |

- Cross UART TX to peer RX, and RX to peer TX.
- Use compatible 3.3 V I/O signals and a common ground.
- R11/R41 provide 1.5 kΩ I2C pull-ups to 3.3 V. Account for pull-ups on other modules.
- Avoid competing outputs on shared PMOD, mikroBUS and shield signals.
- Device UART0 Log in the Tool guide maps to SCI7 here. SCI8 is not a Bridge port number.

Source: [EK-RA6M3 v1 manual](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual), connector tables and schematics.

<a id="serial-device__ra6m3-debug-boot"></a>

## J-Link, J15, and J16

- J10 DEBUG USB provides the onboard SEGGER J-Link. Select SWD for download/debug.
- Use J8 pins 1–2, J9 open, and all four J29 pairs fitted.
- Keep J16 open for user Flash and this Boot/App pair.
- Closing J16 and resetting selects the MCU ROM SCI/USB loader.
- Reserve P201/MD as the hardware boot-mode strap, without a GPIO output assignment.
- J15 defaults to pins 1–2 and selects the USB FS power path.
- SCI7 Log is routed from J23 separately from J-Link debug USB.

<a id="serial-device__guide-serial-device-1"></a>

## Configuration and data sources

| Editable input | Purpose |
| --- | --- |
| `configuration.xml` | FSP Stack／Pins／Clock |
| `src/isp_project_config.h` | bus rate、I2C address、Log enable |
| `src/app_image_config.h` | App version、build、version policy |
| `src/custom_func.c/.h` | hardware_init／loop、timer flags、LED／Log |
| `src/hal/` | ISP、bus、image、Flash adapters |

Defaults: 24-MHz crystal, 240-MHz PLL, CPU/PCLKA/PCLKD at 120 MHz, PCLKB/FCLK at 60 MHz. GPT0 counts every 1 ms and raises flags; foreground services LED/Log.

<a id="serial-device__guide-serial-device-2"></a>

## e² studio build and outputs

1. Import the selected project with Existing Projects into Workspace.
2. Select R7FA6M3AH3CFC, FSP 6.7.0 and LLVM22.1.0.
3. Inspect Stacks, Pins and Clocks in `configuration.xml`.
4. Run Generate Project Content after editing FSP configuration.
5. Use Project → Build Project.

- `Debug/*.elf`: J-Link download/debug.
- `Debug/*.hex`: programmer image for the selected role.
- App `Debug/*_update.bin`: ISP update image.
- App `test_bins/auto/`: code-preserving 64/128/256/512/1024/1952-KiB test images.
- Normal builds validate existing FSP output without resetting editable settings.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="porting__article_top"></a>

# Boot/App porting and Flash

- [Porting starting point](#porting__porting-start)
- [Flash and RAM execution](#porting__flash-ram)
- [Startup and application entry](#porting__startup-porting)

<a id="porting__porting-start"></a>

## Porting starting path

[Integrate an application from the paired example](#porting__project-integration-walkthrough)

[Boot Flash partition resize examples](#porting__boot-partition-resize)

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](#experiments__article_top).

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="porting__project-integration-walkthrough"></a>

## Integrate an application from the paired example

[Select projects and retained programs by MCU/interface](#porting__profile-porting-paths)

Use the Boot/App pair and default partition for the selected model and data interface. Add application features to App before changing the board, interface or partition.

### Project roles and file purposes

| Name | Responsibility | Usage |
| --- | --- | --- |
| Host／Bridge | Connects the PC to the Device | Use the existing Host<br>F24 Host App and F24 Device App are separate projects |
| Device Transfer | Standalone data-link/wiring test | Install its own HEX with a programmer<br>No App update BIN and no App-region erase |
| Device Boot | Reset entry, App validation, updates and handoff | Initially install Boot HEX with a programmer<br>Reinstall when the partition or platform contract changes |
| Device App | Application functions and ISP query/ENTER service | Generate the update BIN from its paired project<br>Update through ISP Tool with a contract matching Boot |
| Metadata／linker | Image identity, bounds, IRQ and actual placement | Metadata, generators, linker, packaging and Boot validation must agree |

| MCU | Select the pair and retained services by interface |
| --- | --- |
| RA6M3 | [UART](#porting__porting-profile-ra6m3-uart)／[I2C](#porting__porting-profile-ra6m3-i2c)／[Xmodem](#porting__porting-profile-ra6m3-xmodem) |

Use the project names, initialization and foreground services from the selected interface table. The eight steps apply to every interface. Refer to that same table for actual functions, IRQ and image settings.

### Steps and acceptance checkpoints

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Check the exact MCU, board, data interface and independent Log<br>Import each project in e² studio through File → Import → Existing Projects into Workspace and check FSP 6.7.0 | Boot and App belong to the same MCU/interface<br>Preserve the original pair and recovery image |
| 2. Establish the original example | Wire data and Log through the [wiring entry](examples.html#example-wiring)<br>Check Transfer first, then install original Boot and update original App | Original App starts, answers INFO and enters Boot<br>Follow the [Tool workflow](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 3. Add application functions | Add application C/H files and dependent sources to App<br>Merge application initialization/work into existing `hardware_init()`/`loop()` | Keep the original partition/hardware first<br>Do not add a second main, startup, vector or retarget implementation |
| 4. Retain ISP service | Retain initialization, command parsing and reply completion from the selected interface table’s retained App services<br>Allow command and reply processing on each foreground iteration | App continues answering INFO/metadata and Enter Boot works<br>Split blocking work into bounded stages or flags |
| 5. Adapt the board and IRQ | Change clock, pin, timer, data and Log peripherals through this project's vendor inputs<br>After generation, check actual callback/IRQ and handwritten adapters | Initialized clocks, data pins and metadata link settings agree<br>Timer ISR counts/raises flags, with work in the foreground |
| 6. Create the App image | Set version/policy in `app_image_config.h` and configure IRQ by the platform table<br>Partition edits coordinate Boot/App through the [model examples](#porting__boot-partition-resize) | After IDE Rebuild, check map/ELF or MOT, metadata, full vectors and CRC32<br>Use the newly generated update BIN |
| 7. Install and update | If the contract changes, install new Boot with a programmer first<br>For a running App, Discover, Enter Boot and confirm before updating App | live Boot and BIN agree on MCU, interface, partition and ABI<br>Wait for APP_READY and complete installed metadata confirmation |
| 8. Accept and recover | Follow [partition/update acceptance](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks)<br>Record application functions, cold start, return to Boot and protected ranges | Oversized/mismatched images reject and Boot remains recoverable<br>Save reports on unknown outcomes without automatic erase/END replay |

For ordinary App changes on the same part/board, step 5 can retain checked settings. When replacing the MCU/board, a blinking GPIO does not validate the Flash library, RAM/IRQ handoff or update configuration.

### Programs retained in App

| Location | Retain | Adding application work |
| --- | --- | --- |
| `src/custom_func.c` | Keep the services listed for the selected interface in `hardware_init()` and `loop()`<br>See [interface pairs](#porting__profile-porting-paths) for actual initialization and foreground functions | Keep original initialization/error handling<br>Add bounded application work after existing service |
| `src/hal/isp`、`src/hal/image` | Reception, parser, state, INFO/ENTER, metadata and reply-completion gates | Keep the selected interface implementation<br>Copying a poll call alone is insufficient |
| `src/hal/device`, generated peripherals | Selected data interface, timer, reset, IRQ and platform handoff | Change this platform adapter when hardware changes<br>Check actual generated/handwritten source bindings |
| image／handoff header、linker／startup | Flash/RAM, entry, metadata, IRQ and retained requests | Keep the original contract for ordinary App work<br>Coordinate the full change for capacity/platform edits |

- `custom_func.c` already owns `hardware_init()`/`loop()`. If the application has functions with the same names, merge its application work while preserving sample initialization, command service and return handling.
- Keep the selected interface's parser, protocol, runtime, driver, timer, metadata and handoff sources, together with project-local include/pre/post-build bindings.
- Boot is the owner of Flash erase/program. App keeps its existing query/ENTER path rather than importing the entire Boot main/Flash update flow into App.
- `boot_app_handoff.h` or the platform handoff settings, linker, startup, stack and initialization ranges share the same retained-RAM contract.
- Add ordinary App IRQ within the existing complete dispatch contract. Changes to table structure, partition or handoff-semantic changes also update Boot and validators.

### Why App can return to Boot

**App must retain command service.** Tool cannot send an arbitrary running program without ISP service back to Boot. The samples already integrate command handling, reply confirmation, retained return requests and reset.

The full sequence is ENTER reception, validation/reply preparation, complete-reply confirmation, retained RAM request, MCU reset and Boot consumption/stay. It is not simply an App call to a fixed Boot address.

[Actual functions, retained RAM and complete-reply conditions](#app-development__app-enter-boot) own this mechanism. Check INFO → ENTER → Boot INFO once before performing Flash updates during integration.

### Common stopping points

| Symptom | Inspect | Action |
| --- | --- | --- |
| App runs but does not answer INFO | Initialization, data service in `loop()`, pins and link settings | Confirm foreground service is still called<br>Working independent Log does not establish a ready data interface |
| INFO works but ENTER fails | ENTER handler, complete-reply gate, retained RAM/reset and Boot startup read | Preserve the original error and check live state<br>Keep the complete-reply condition before reset |
| An old image is used after App Rebuild | Selected IDE project, post-build and actual BIN path | Check the current ELF/MOT, metadata version, CRC32 and loaded path |
| Original sample works but application integration fails | Added IRQs, blocking loops, duplicate driver/startup, RAM and stack | Add one function at a time and recheck INFO/ENTER<br>Preserve the last working pair |

---

<!-- PROJECT_INTEGRATION_END -->

<!-- PROFILE_PORTING_PATHS_BEGIN -->
<a id="porting__profile-porting-paths"></a>

## Complete integration for the selected MCU and interface

Select the actual interface below, then follow the [eight integration steps](#porting__project-integration-walkthrough). Steps 1, 4, 5 and 6 use this interface's projects, services, IRQ and packaging settings.

- Open the listed Boot/App in the IDE, establish the default pair, then add application work.
- Coordinate the selected Boot/App headers, generators, linker, Flash guards and packaging for partition changes. Ordinary App work preserves the paired Boot.
- Transfer uses its own programmer HEX. It neither accepts an App update BIN nor moves with the Boot/App partition.
- Build in CS+ or e² studio. The listed `.ps1` files are local project build hooks, normally invoked through the IDE.

<a id="porting__porting-profile-ra6m3-i2c"></a>

### RA6M3 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_I2C`<br>`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RA6M3_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#porting__boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](#app-development__enter-profile-ra6m3-i2c) |
| Execution and acceptance | [Eight-step integration](#porting__project-integration-walkthrough) → [Interface configuration](#i2c-device__article_top) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting__porting-profile-ra6m3-uart"></a>

### RA6M3 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_UART`<br>`Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RA6M3_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#porting__boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](#app-development__enter-profile-ra6m3-uart) |
| Execution and acceptance | [Eight-step integration](#porting__project-integration-walkthrough) → [Interface configuration](#uart-device__article_top) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting__porting-profile-ra6m3-xmodem"></a>

### RA6M3 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RA6M3_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#porting__boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](#app-development__enter-profile-ra6m3-xmodem) |
| Execution and acceptance | [Eight-step integration](#porting__project-integration-walkthrough) → [Interface configuration](#xmodem-device__article_top) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="porting__boot-partition-resize"></a>

## Resize the Boot Flash partition

- The parameters below use UART reference-project names.
- For another interface, replace project names in subsequent steps with the [selected Boot/App pair](#porting__profile-porting-paths)<br>Use that interface table's generator and IRQ settings.

This example uses the UART Boot/App pair on EK-RA6M3 v1/R7FA6M3AH3CFC. I2C and Xmodem use the same partition concepts, with settings owned by each project.

- The current Boot reservation is 64 KiB, with App starting at `0x10000`.
- The 32/128 KiB layouts are porting designs. They do not establish successful compilation or board acceptance for either layout.
- A partition change requires coordinated Boot, App, image tools and PC validator changes, followed by programmer installation of the new Boot.
- The complete App BIN includes entry, Metadata, descriptor, vectors, code, padding and CRC32. Capacity is larger in scope than application code alone.

### Files and configuration

Paths are relative to the selected `Sample_Project_RA6M3_ISP_Boot_loader_UART` and its `_app` project. Other interfaces substitute their project names while retaining data and Log configuration.

| File | Role | Required changes |
| --- | --- | --- |
| `src/hal/image/ra6m3_image_layout.h` | Boot／App | `RA6M3_IMAGE_BOOT_SIZE`, `RA6M3_IMAGE_APP_START`<br>Capacity is the reserved-region start minus the App start |
| `src/hal/image/image_metadata_profile.c` | Boot／App | The existing arrays contain numeric App start, capacity and Boot reservation constants<br>Update `g_image_metadata_contract` and the App's `g_app_metadata` |
| `src/image_metadata_config.h` | Boot／App | Check the capacity alias and minimum image length<br>`IMAGE_BOOT_VERSION` is a version, not a partition address |
| `scripts/prepare_linker.ps1` | Each project's local copy | Boot Flash limit and RAM-code load-source limit<br>App header, vector gap, code start and length |
| `scripts/package_image.ps1` | App | `Write-AppHex` base, App length limit and capacity-test list<br>Repackage size/CRC32 and HEX addresses |
| `scripts/verify_boot_startup.ps1` | Boot | Move the reset/bootstrap range check to the new Boot limit<br>Keep the RAM-copy-before-FSP check |
| `src/hal/flash/ra6m3_flash.c` | Boot | Physical block count and range in `Ra6m3FlashErase`<br>Preserve the 128-byte writer, FACI protection and RAM closure |
| `.cproject`、`makefile.targets` | Boot／App | Check existing linker/pre/post-build bindings<br>`Debug/isp_layout.lld` is generated output and is not edited directly |
| Tool：`firmware/common/isp_ra6m3/ra6m3_image_layout.h`、`src/core/image_vectors.h` | PC validator | Current A3V1 validation fixes the 64 KiB geometry<br>Add a recognized partition configuration and pair checks while retaining the current configuration |

### Two partition examples

Keep the 2 MiB Code Flash, final 32 KiB protected region and existing A3V1 relative offsets. The protected region still starts at `0x1F8000`.

| Item | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot range | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| `RA6M3_IMAGE_BOOT_SIZE`／`RA6M3_IMAGE_APP_START` | `0x8000` | `0x20000` |
| Complete App capacity | `0x1F0000`，2,031,616 bytes／1984 KiB | `0x1D8000`，1,933,312 bytes／1888 KiB |
| Metadata／descriptor | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| VTOR vectors/code start | `0x8400`／`0x8600` | `0x20400`／`0x20600` |
| Boot `FLASH_LENGTH` | `0x7BC0` | `0x1FBC0` |
| App `FLASH_START`／`FLASH_LENGTH` | `0x8600`／`0x1EFA00` | `0x20600`／`0x1D7A00` |
| App `FLASH_GAP_START`/length | `0x8400`／`0x200` | `0x20400`／`0x200` |
| App `APP_HEADER` start/length | `0x8000`／`0x400` | `0x20000`／`0x400` |

`FLASH_LENGTH` is a linker-region length, not the whole Boot or App capacity. The current FSP Boot code region starts at `0x440`, so the Boot length is the partition limit minus `0x440`. The App code region starts at the App base plus `0x600`.

32 KiB header example:

```c
#define RA6M3_IMAGE_APP_START (0x00008000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00008000UL)
```

128 KiB header example:

```c
#define RA6M3_IMAGE_APP_START (0x00020000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00020000UL)
```

Keep the existing subtraction formula for `RA6M3_IMAGE_APP_CAPACITY`. `RA6M3_IMAGE_FLASH_SIZE`, the Metadata offset, RAM cookie and FSP physical-region definitions keep their original meanings.

### Erase differences in the 32 KiB example

- FSP `num_blocks` counts physical blocks, not the size of an ISP logical range.
- Physical blocks in `0x00000–0x0FFFF` are 8 KiB, with 32 KiB blocks from `0x10000` onward.
- When retaining the ISP 32-KiB logical erase unit, the first range `0x8000–0xFFFF` requires four 8-KiB blocks.
- Current `Ra6m3FlashErase` calls `R_FLASH_HP_Erase(..., 1U)`, which erases only 8 KiB at `0x8000`. The backend block count must change along with the header.
- From `0x10000`, each 32 KiB range still maps to one physical block. The App base for a 128-KiB Boot already lies in this region.

Sources: [FSP Flash HP API](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html) and the project's `ra/fsp/src/bsp/mcu/ra6m3/bsp_feature.h`. Follow the actual device geometry rather than changing the vendor FSP region definitions to fit the partition.

### IDE changes, rebuild and installation

1. Preserve the original Boot/App pair and recovery image. Create a porting pair for the same interface and list the new Boot limit, App start and protected tail.
2. Update both layout headers and metadata arrays. Keep the relative Metadata `+0x100`, descriptor `+0x200`, vector `+0x400` and code `+0x600` offsets.
3. Update header/gap/code regions and ASSERT checks in `prepare_linker.ps1`. Both the Boot Flash limit and RAM load-source limit use the new partition. Preserve the checks.
4. Update the Flash backend, packaging limit, HEX base and test BIN size list together. The 128-KiB example must exclude valid capacity-test images larger than 1888 KiB.
5. Extend PC RA6M3 partition recognition and vector validation. The current GUI has no option to turn 64 KiB into an arbitrary size. Firmware-only changes are rejected by the current Tool.
6. Select the Boot and App projects separately in e² studio and Rebuild each. Check the actual ELF/map, generated linker, metadata, complete vectors, Boot RAM closure and CRC32.
7. Install the new Boot with the on-board J-Link or a suitable programmer, then update with the matching Tool/App BIN. App-only build must preserve the newly built Boot. A preservation list for the old Boot is not pairing evidence.

See [partition-change acceptance](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks). Also check the initial four-block erase in the 32-KiB example and continuous writes on both sides of `0x10000`.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="porting__flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain; the Boot adapter checks ranges and ordering.
- START validates/opens the session. Each 32-KiB App block is erased on its first WRITE.
- The page writer combines ordered 4-byte input into 128 bytes and pads the final partial page with FF.
- Flash failure latches the session without replaying a possibly executed write.
- The busy-time SCI/IIC/GPT code, callbacks, relevant constants and helper functions must execute from RAM.
- Retain at least 12 initialized bytes after SRAM-executed code and inspect the actual ELF.
- [Fixed regions and tail protection](#reference__ra6m3-memory-map).

<a id="porting__startup-porting"></a>

## Startup and application entry

- Preserve FSP startup, warm-start, clock and reset-source logic.
- Use the BSP soft-reset clock setting without skipping required initialization through `BSP_CFG_SKIP_INIT`.
- Exclude the RAM cookie from stack/BSS/data initialization and validate its reset source.
- Retain `hardware_init()`, `loop()`, `tmr_1ms_IRQ()` and `SendChar()`.
- Timer ISR counts and raises flags; foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pin assignments, IRQ binding and the linker.
- Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](#architecture__boot-app-handoff).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="porting__flash-library-workshop"></a>

## Custom protocol: Flash library and IDE walkthrough

This path covers Renesas Boot/App projects, Flash library integration and handoff for a design with an existing custom Host and production protocol.

- The example Metadata, ISP Tool, INFO, ENTER and update packets are not prerequisites.
- The retained platform mechanisms are CPU startup, Flash drivers, RAM execution, interrupts and handoff.
- Addresses below retain the current serial examples' conservative partitions. Unused Metadata/descriptor areas can contain `0xFF`; those fields do not authorize startup.
- These are project-creation and design examples. Existing board results do not establish acceptance of a new project, custom protocol or partition.

### Reading order and deliverables

1. Complete the common workflow, then follow the selected model's IDE, library and handoff steps in the model detail pages.
2. Create independent `Boot` and `App` projects and a shared `boot_layout.h` contract.
3. Complete Flash and handoff before connecting the custom protocol adapter.
4. Produce the Boot installation HEX/MOT/ELF, the App installation image and a raw BIN for a fixed range.
5. Validate on the selected board and Host in the acceptance order in the common acceptance steps.

### Common step 1: fix the memory contract

Ranges below are half-open: the start is included and the end is excluded. Updates must not erase or program at/after `APP_LIMIT` or before `APP_BASE`.

| Model | `APP_BASE` | `APP_LIMIT` | erase/program units | App entry/vectors in this walkthrough |
| --- | --- | --- | --- | --- |
| F13 | `0x02000` | `0x1FC00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| F24 | `0x02000` | `0x3FC00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G16 | `0x02000` | `0x07C00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G22 | `0x02000` | `0x0F800` | `2048`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| RH850/F1KM-S1 | `0x10000` | `0x100000` | App `32768`／`256` bytes | entry `0x10000`<br>EBASE `0x10200`<br>INTBP `0x10400` |
| RA6M3 | `0x10000` | `0x1F8000` | App `32768`／`128` bytes | vectors `0x10400`<br>code `0x10600` |

1. Put the selected row's `APP_BASE`, `APP_LIMIT` and erase/program units in `boot_layout.h`. Include this contract in both Boot and App.
2. Set the same addresses and lengths in the linker. Source constants do not relocate linker sections automatically.
3. Reserve the IRQ, library and handoff RAM specified by the model steps. Neither startup may clear the handoff area.
4. Check the map: the highest Boot load address is below `APP_BASE`, and all App load addresses lie inside its range.
5. For a partition change, complete the [partition changes and limits](#porting__boot-partition-resize) before continuing.

### Common step 2: create projects independent of the example protocol

1. Create two IDE projects using the model steps, with the same MCU, compiler, clock and board.
2. First verify GPIO, timer and independent Log in each ordinary project. ISR code counts or raises flags; foreground code performs the work.
3. Relocate App to the listed addresses and add the model's startup/IRQ/handoff mechanisms. First install Boot and App with a programmer to establish handoff.
4. Add the Flash library and adapter to Boot. An ordinary App needs only the return request and reset, rather than the complete Flash library.
5. Exclude the example `hal/isp` parser, `image_metadata.c`, `image_metadata_profile.c` and pre/post-build steps that generate update BINs.
6. If the Flash adapter includes `user_def.h` or an image header, bind its geometry dependencies to equal constants in `boot_layout.h`. Preserve range checks and vendor types.
7. Retain vendor startup, section copy, option bytes, BSP and Flash library source required by the IDE. After peripheral generation, check each vector/callback has one implementation.

### Common step 3: fixed-length raw BIN and startup validation

This walkthrough gives a concrete configuration without the example Metadata: fill the App range and store a little-endian CRC32 in its final four bytes. An existing product may substitute its own integrity format.

1. Set the App linker's usable end to `APP_LIMIT - 4`, reserving the checksum footer.
2. Extract addressed data for `[APP_BASE, APP_LIMIT - 4)` from the App HEX/MOT/ELF. Fill holes with `0xFF`; do not treat the whole programmer file as raw bytes.
3. Use CRC32 with reflected polynomial `0xEDB88320`, initial `0xFFFFFFFF` and final XOR `0xFFFFFFFF`, excluding the final four bytes.
4. Append that checksum to the BIN. Its total length must equal `APP_LIMIT - APP_BASE`. Host and Boot validate the same range.
5. For first installation with a programmer, App HEX/MOT must also contain the same checksum at `APP_LIMIT - 4`. This walkthrough's Boot startup rejects an ordinary App output without that footer.
6. At startup, Boot checks the entry/vectors and recomputes the checksum from Flash. A blank image, invalid entry or checksum mismatch keeps Boot active.
7. Start an update by erasing the first App block to invalidate the old entry, then complete the remaining erase/program sequence. Launch only after page checks and the whole-image checksum succeed.

A single App area permits recovery through Boot after an update failure; it does not provide old-App rollback or cryptographic validation. CRC is not firmware-origin authentication.

### Common step 4: the custom protocol boundary

The custom protocol adapter supplies four events below. These names describe software boundaries in the walkthrough, not required changes to existing wire commands.

| Event | Complete Boot platform operation | Reply timing |
| --- | --- | --- |
| begin | Check update length and target range<br>Initialize library<br>Reject busy or mismatched state | May reject before erase/program<br>Accept data only on success |
| data | Stage data in RAM buffer<br>Erase the block before complete program units<br>Compare readback | After program and readback complete |
| finish | Pad the final program unit<br>Check total length and Flash checksum<br>Restore read mode | After all checks complete |
| return | App finishes data/reply transmission<br>Record the one-shot Boot request and reset | Only reset after the complete reply leaves the peripheral |

- Before each call, check `address >= APP_BASE`, `length <= APP_LIMIT - address` and alignment. Check the address upper bound before subtraction to prevent integer overflow.
- Keep the buffer valid for the complete library call. Fill the last page with `0xFF` first and program each physical unit only once.
- Apply the model-specific receive/reply strategy during Flash busy time. Continuous streaming that worked on another platform may lose data on this platform.
- Do not automatically repeat erase/write after a library error, cancellation or timeout. Preserve the original status, establish read mode and actual affected range, then let the existing protocol control recovery.

### Common step 5: Flash operations owned by App

Boot normally programs App during firmware update. For App-owned parameter storage, do not use Boot's App-erase API on the currently executing program area.

1. Reserve a complete erase block in the linker contract and subtract it from App capacity.
2. Prefer Data Flash when supported by the device. Code Flash and Data Flash differ in APIs, units, BGO and read restrictions.
3. For Code Flash, build a separately bounded adapter with the same model-specific RAM/IRQ/busy rules. Exclude executing App code and Boot from erase ranges.
4. Allow one Flash owner at a time. Finish parameter writes or updates before transferring library ownership; do not call concurrently from an ISR or two tasks.

### Acceptance and failure-check order

1. Inspect partitions, startup, RAM copy ranges, stack, handoff RAM and IRQ in the IDE map before executing Flash operations.
2. Install Boot and App with a programmer, close the debug session and power-cycle. Confirm Boot launches App and timer/data/Log interrupts work.
3. Use the custom Host for discovery/status and return only. Confirm App returns to Boot after a complete reply. Without return support, use a hardware recovery condition to enter Boot.
4. First test erase, blank check, one-page program and readback in the final allowed App block. Do not test on Boot or option areas.
5. Update a small image, then a maximum-size image. Compare original Host bytes, Flash readback and whole-image checksum rather than relying on an ACK alone.
6. After power interruption/cancellation during update, startup must remain in Boot. Test first/last pages, wrong addresses, overflow, duplicate/missing pages and incorrect checksum.
7. For library initialization failure, inspect MCU, clock, voltage, library Type and work RAM. For post-write execution failure, inspect read mode, vectors, stack, entry and the actual downloaded image.

When installing RL78 with CS+ Debug, retain the listed tail area for the debug monitor. To use that capacity, follow the partition chapter's RFP installation path; merely unplugging the debugger is insufficient.

<a id="porting__flash-only-ra6m3"></a>

### RA6M3: e² studio, FSP Flash HP and handoff steps

[Complete the common workflow and acceptance setup first](#porting__flash-library-workshop)

The board is EK-RA6M3 with device `R7FA6M3AH3CFC`, using project-matched FSP `6.7.0` and LLVM22.1.0.

#### 1. Create e² studio Boot/App projects

1. Select `File → New → Renesas C/C++ Project → Renesas RA` for independent Boot and App projects. Choose EK-RA6M3/`R7FA6M3AH3CFC`, FSP `6.7.0`, LLVM22.1.0 and bare-metal.
2. Open `configuration.xml`, configure clocks, GPIO, SCI Log and GPT tick, then select `Generate Project Content`. Confirm that MCU/board packages and FSP versions resolve.
3. In Stacks, select `New Stack → Storage → Flash (r_flash_hp)` and name the instance `g_flash`. Enable Code Flash Programming; disable Data Flash Programming and Data Flash Background Operation.
4. Regenerate and check `g_flash_ctrl`/`g_flash_cfg` in `hal_data.h` and Code Flash enable in `ra_cfg/fsp_cfg/r_flash_hp_cfg.h`. An ordinary App without Flash writes may omit this stack.
5. In Project Properties → C/C++ Build → Settings linker settings, select the local linker script. Retain FSP `script/fsp.lld` section/copy-table structure and set addresses in a controlled local script rather than an output overwritten by generation.
6. Boot FLASH is `[0, 0x10000)`. App retains a hole at `[0x10000, 0x10400)`, vectors at `0x10400`, code from `0x10600` and its final four-byte checksum at `0x1F7FFC`.
7. SRAM origin is `0x1FFE0000`; ordinary sections/stack end at `0x2007FFE0`, followed by a `32`-byte handoff area. Check linker RAM length `0x9FFE0`.
8. Reserve `112` words for App vectors: `16` core vectors followed by `96` ICU slots. Match FSP vector/ELC event tables to App's own generated configuration.

Add the following values to the controlled linker configuration and preserve FSP fixed vectors/options:

```text
Boot:
  FLASH_START = 0x440;
  FLASH_LENGTH = 0xFBC0;
App:
  FLASH_START = 0x10600;
  FLASH_LENGTH = 0x1E79FC;
  FLASH_GAP_START = 0x10400;
  FLASH_GAP_LENGTH = 0x200;
Both:
  RAM_START = 0x1FFE0000;
  RAM_LENGTH = 0x9FFE0;
```

FSP retains Boot's low-address fixed vectors/options. App places `.fixed_vectors` followed by `.application_vectors` in `FLASH_GAP`, using `448` bytes padded to `512` bytes. Place BSP initialization tables from `__flash_readonly_gap$$` in `FLASH` so they do not occupy the vector area.

Exclude `image_metadata_profile.c` from App, along with `.app_prefix`, `.app_metadata`, `.app_descriptor` and example image-descriptor validation. Retain standard `Reset_Handler`, FSP core/ICU vectors and startup checks for the App-entry cookie.
9. Use `Build Project` on the selected project. In `Run → Debug Configurations`, verify Project and C/C++ Application identify its current ELF, preventing a stale ELF from another project being downloaded.

The [existing Boot linker configuration reference](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/scripts/prepare_linker.ps1) shows RAM sections and boundary assertions. A custom project needs the platform placement, not example Metadata header/descriptor sections or packaging commands.

#### 2. Flash HP initialization, erase and program

1. Check APIs in the [FSP Flash HP documentation](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html). Apply RA6M3 FCLK limits: the current adapter requires `20..60 MHz`, rather than another RA device's minimum clock.
2. Call `R_FLASH_HP_Open(&g_flash_ctrl, &g_flash_cfg)` and require `FSP_SUCCESS`. Keep Data Flash BGO disabled; Code Flash operations in this path are blocking.
3. Place Boot Code Flash P/E drivers, busy-time helpers, constants and required IRQ closures in RAM. Preserve FSP `.ram_from_flash`/`.ram_code_from_flash`, startup copy tables and linker placement.
4. To service I2C/SCI or timer during Flash busy time, place ISR bodies, their full callees and data in RAM, with VTOR pointing to a `512`-byte-aligned RAM vector table.
5. Use `Ra6m3FlashInit()` in the [complete Flash adapter](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/flash/ra6m3_flash.c) to check RAM vector ranges. Marking only the API itself as RAM does not establish a safe IRQ call chain.
6. Erase the first App block with `R_FLASH_HP_Erase(&g_flash_ctrl, 0x10000U, 1U)`. count `1` means one `32 KiB` block, not one byte.
7. Program with `R_FLASH_HP_Write(&g_flash_ctrl, source, destination, 128U)`. source is a four-byte-aligned RAM buffer valid throughout the call; destination is `128`-byte aligned.
8. Program each physical `128`-byte unit once. Accumulate smaller data in a RAM page and pad the final page with `0xFF` before programming, avoiding Flash error from repeated programming of a page.
9. Perform readback after API success and read-mode restoration; verify the whole-image checksum after all data. Call `R_FLASH_HP_Close()` only when usage is complete and idle is confirmed.
10. Validate updates in standalone operation. Terminate the debug session and power-cycle before assessing Host streaming; a debugger-stopped CPU is not a valid streaming test.

#### 3. Boot-to-App and optional App-to-Boot

1. raw-image checks in Boot require aligned MSP in allowed RAM, reset-vector Thumb bit `1`, and entry/nonblank IRQ handlers inside App bounds.
2. Follow `Ra6m3LaunchApp()` in the [complete handoff source](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/device/ra6m3_handoff.c), preserving CPU cleanup and the naked assembly branch.
3. Stop data, GPT, Log and SysTick; disable/clear NVIC pending and clear PendSV/SysTick pending. App's own FSP startup rebuilds ICU event links.
4. Disable Boot stack monitoring before changing MSP, preserving the source SPMON unlock/disable sequence. PRIMASK cannot block an NMI caused by incorrect stack bounds.
5. Establish the App-entry cookie, set VTOR to `0x10400` and reset required FPU state. assembly sets MSP, CONTROL/BASEPRI/FAULTMASK and branches to App's reset handler.
6. After a complete reply, App's return adapter calls `Ra6m3RequestReset(RA6M3_RESET_ENTER)` in foreground. Preserve magic/reason/complement, barriers and `NVIC_SystemReset()` rather than calling Boot main.
7. Boot startup preserves the RAM request before ordinary BSS clearing and consumes it. `Ra6m3TakeBootRequest()` checks software reset/POR and clears the request and sticky reset flags to prevent unintended Boot retention.
8. Without an App return service, Boot still needs an explicit hardware recovery condition and must remain updateable with an invalid App. A PC Tool cannot supply absent device functionality.

[RA6M3 Boot project](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART) · [RA6M3 App project](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="reference__article_top"></a>

# Flash, Metadata and A3V1 reference

- [Flash and RAM layout](#reference__ra6m3-memory-map)
- [Metadata and offset decode](#reference__ra6m3-metadata)
- [References](#reference__reference-sources)

<a id="reference__ra6m3-memory-map"></a>

## Flash and RAM layout

| Region | Address / size |
| --- | --- |
| Code Flash | `0x00000000–0x001FFFFF`，2 MiB |
| Boot | `0x00000000–0x0000FFFF`，64 KiB |
| App | `0x00010000–0x001F7FFF`，1,998,848 bytes／1952 KiB |
| Reserved tail | `0x001F8000–0x001FFFFF`, 32 KiB, excluded from ISP erase/program |
| RAM | `0x1FFE0000–0x2007FFFF`，640 KiB |
| RAM handoff | `0x2007FFE0–0x2007FFFF`，32 bytes |
| App erase／program | 32 KiB／128 bytes |

Minimum update BIN length is `0x608`. Whole-image CRC32 occupies the final four bytes.

<a id="reference__ra6m3-metadata"></a>

## Metadata and offset decode

| App BIN offset | Contents |
| --- | --- |
| `+0x000` | SP / Thumb reset entry, matching the first two full vectors |
| `+0x100..0x1FF` | Metadata format 6，128-byte core＋128-byte reserved FF |
| `+0x200..0x21F` | A3V1 descriptor, eight LE32 words |
| `+0x400..0x5BF` | 112 vectors，512-byte alignment |
| `+0x600` | Start of executable code |

Flash address = `0x10000 + BIN offset`. Metadata-relative offsets start at `0x10100`.

- Target ID：`0xA603`。IRQ ABI：`0x31563341`（A3V1）。
- descriptor：`A3V1, 0x400, 112, 0x600, 0x1FFE0000, 0x2007FFE0, 0, 0`。
- [Shared byte-level Metadata and UPD1](../slide_boot_loader_for_RL78/reference.html#guide-reference-5) owns field definitions.
- [CRC types and coverage](../slide_boot_loader_for_RL78/reference.html#guide-reference-3) owns the shared definitions.

<a id="reference__reference-sources"></a>

## References

- [RL78 Bootloader](../slide_boot_loader_for_RL78/): shared wire, Metadata and CRC.
- [RH850 Bootloader](../slide_boot_loader_for_RH850/): parallel chapters and platform comparisons.
- [EK-RA6M3 v1 manual](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual): EVM wiring and boot/debug straps.
- [FSP 6.7.0](https://github.com/renesas/fsp/releases/tag/v6.7.0): SDK and e² studio compatibility.
- Project `ra_gen/pin_data.c`, `hal_data.c` and `ra_cfg/`: generated pins, IRQs, clocks and driver settings.
- Project `ra6m3_image_layout.h` and `ra6m3_image_contract.h`: fixed image values and vector validation.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="experiments__article_top"></a>

# Experiment data by interface

- [Evidence and confirmation scope](#experiments__experiment-scope)
- [Measurement conditions and sources](#experiments__measurement-method)
- [I2C ISP board measurements](#experiments__ra6m3-i2c-update-measurements)
- [I2C Custom Transfer board record](#experiments__ra6m3-i2c-transfer-measurements)
- [UART ISP board measurements](#experiments__ra6m3-uart-update-measurements)
- [UART Custom Transfer board record](#experiments__ra6m3-uart-transfer-measurements)
- [Xmodem ISP board measurements](#experiments__ra6m3-xmodem-update-measurements)
- [Xmodem Custom Transfer board record](#experiments__ra6m3-xmodem-transfer-measurements)

<a id="experiments__experiment-scope"></a>

## Experiment data and confirmed scope

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

Project existence, compilation and board acceptance are separate. Use each interface's measurement table and source records; UART results do not establish acceptance of another interface.

| Interface | Update records | Transfer records |
| --- | --- | --- |
| I2C | [Measurements and limits](#experiments__ra6m3-i2c-update-measurements) | [Standalone Transfer record](#experiments__ra6m3-i2c-transfer-measurements) |
| UART | [Measurements and limits](#experiments__ra6m3-uart-update-measurements) | [Standalone Transfer record](#experiments__ra6m3-uart-transfer-measurements) |
| Xmodem | [Measurements and limits](#experiments__ra6m3-xmodem-update-measurements) | [Standalone Transfer record](#experiments__ra6m3-xmodem-transfer-measurements) |

An em dash means unavailable data, rather than 0 ms, a failed update or an unimplemented project.

<a id="experiments__measurement-method"></a>

## Measurement conditions and sources

- Every interface uses the same fields: App BIN, Bytes, CRC32, write, App confirmation, total, measurement summary and source report.
- Timings use ms and the report definitions used by [RL78](../slide_boot_loader_for_RL78/experiments.html) and [RH850](../slide_boot_loader_for_RH850/experiments.html).
- Each record identifies EVM/MCU, Tool/firmware versions, Host/Device settings, image and report provenance.
- List default BIN and sized test BIN separately. List Transfer and physical Flash updates separately.
- Preserve COMPLETE/WARNING/FAIL/CANCELED and counters semantics from the report.
- Without board evidence, baud, BIN size and model timing do not establish measured values.

<a id="experiments__ra6m3-i2c-update-measurements"></a>

## I2C ISP board measurements

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 23,044 | 0x284BD661 | 39,533 | 1,977 | 42,651 | [Summary](data/ra6m3_i2c_23044b.html)<br>PASS | [JSON](data/ra6m3_i2c_23044b.json) |
| 64 KiB | 65,536 | 0xE7ABD0FE | 112,521 | 2,005 | 115,747 | [Summary](data/ra6m3_i2c_65536b.html)<br>PASS | [JSON](data/ra6m3_i2c_65536b.json) |
| 128 KiB | 131,072 | 0x36E3855F | 224,891 | 2,519 | 228,633 | [Summary](data/ra6m3_i2c_131072b.html)<br>PASS | [JSON](data/ra6m3_i2c_131072b.json) |
| 256 KiB | 262,144 | 0xA909CBC4 | 450,022 | 3,586 | 454,879 | [Summary](data/ra6m3_i2c_262144b.html)<br>PASS | [JSON](data/ra6m3_i2c_262144b.json) |
| 512 KiB | 524,288 | 0x7963D4E3 | 903,792 | 5,590 | 910,873 | [Summary](data/ra6m3_i2c_524288b.html)<br>PASS | [JSON](data/ra6m3_i2c_524288b.json) |
| 1024 KiB | 1,048,576 | 0x24872AF6 | 1,802,289 | 7,064 | 1,811,183 | [Summary](data/ra6m3_i2c_1048576b.html)<br>PASS | [JSON](data/ra6m3_i2c_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xF9B89CBA | 3,446,398 | 6,999 | 3,455,777 | [Summary](data/ra6m3_i2c_1998848b.html)<br>PASS | [JSON](data/ra6m3_i2c_1998848b.json) |

[Projects and wiring](#i2c-device__upgrade-ra6m3-i2c).

- Conditions: EK-RA6M3 v1, IIC2, 100 kHz and 7-bit address `0x20`.
- The default App and 64 / 128 / 256 / 512 / 1024 / 1952 KiB test BIN images all report PASS.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- All six App → Boot transitions were confirmed by live Boot after a single ENTER.
- Tool reports `link_retries=0`. Host counter assessment remains UNAVAILABLE; this does not establish an error-free bus.
- Diagnostic text LOG_DROP on UART is separate from binary I2C packet loss. An incomplete trace cannot establish complete receive/transmit counts.
- Timings use `elapsed_ms` and phase values from each update report, rather than the previous result shown before the next operation.

<a id="experiments__ra6m3-i2c-transfer-measurements"></a>

## I2C Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed, each followed by a successful final live INFO refresh.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_i2c_transfer.json).
- The Transfer UART diagnostic capture contains six LOG_DROP notices. This observation limit is retained.

<a id="experiments__ra6m3-uart-update-measurements"></a>

## UART ISP board measurements

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 21,508 | 0x63DEEB13 | 32,247 | 1,897 | 35,240 | [Summary](data/ra6m3_uart_21508b.html)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x27EE7C6D | 98,229 | 1,929 | 101,315 | [Summary](data/ra6m3_uart_65536b.html)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xB56C86BF | 196,474 | 2,425 | 200,091 | [Summary](data/ra6m3_uart_131072b.html)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0xC1B93D70 | 392,838 | 3,498 | 397,576 | [Summary](data/ra6m3_uart_262144b.html)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xDF9C25FC | 785,917 | 5,547 | 792,899 | [Summary](data/ra6m3_uart_524288b.html)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x4B84C660 | 1,572,192 | 6,892 | 1,580,821 | [Summary](data/ra6m3_uart_1048576b.html)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xFC4E4E56 | 2,999,119 | 6,925 | 3,008,372 | [Summary](data/ra6m3_uart_1998848b.html)<br>PASS | [JSON](data/ra6m3_uart_1998848b.json) |

[Projects and wiring](#uart-device__upgrade-ra6m3-uart).

- Conditions: EK-RA6M3 v1, UART ISP, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- Every size in this table is PASS, with zero Bridge UART RX errors/drops and a value of 0 for both counters.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.

Previous measurement (separate from the table above): 1952 KiB / PASS_WITH_WARNINGS / Bridge RX errors +26. [JSON](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.json) / [HTML](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.html)

<a id="experiments__ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_uart_transfer.json).

<a id="experiments__ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP board measurements

Current measurement configuration: `RA6M3_BOOT_LOG_ENABLE=0`.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 22,532 | 0x457A8D3C | 35,800 | 3,217 | 42,509 | [Summary](data/ra6m3_xmodem_22532b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_22532b_log_off.json) |
| 64 KiB | 65,536 | 0xAFB8AF5F | 53,938 | 1,959 | 58,048 | [Summary](data/ra6m3_xmodem_65536b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b_log_off.json) |
| 128 KiB | 131,072 | 0xEB105964 | 104,673 | 2,472 | 109,344 | [Summary](data/ra6m3_xmodem_131072b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b_log_off.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 210,503 | 3,496 | 216,262 | [Summary](data/ra6m3_xmodem_262144b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b_log_off.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 416,448 | 5,543 | 424,415 | [Summary](data/ra6m3_xmodem_524288b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b_log_off.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 836,341 | 6,904 | 845,956 | [Summary](data/ra6m3_xmodem_1048576b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b_log_off.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,581,809 | 6,936 | 1,592,083 | [Summary](data/ra6m3_xmodem_1998848b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_log_off.json) |

[Projects and wiring](#xmodem-device__upgrade-ra6m3-xmodem).

- Conditions: EK-RA6M3 v1, XMODEM-CRC128, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- Every size in this table is PASS, with zero Bridge UART RX errors/drops and a value of 0 for both counters.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.
- This table uses `RA6M3_BOOT_LOG_ENABLE=0`, with Boot startup, START, page and error text disabled.
- FACI command protection and complete-reply/reset gates remain enabled.
- Formal App and size tests come from the individually identified sessions. Timings are observations.

### Independent measurements with per-page Boot Log enabled

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 64 KiB | 65,536 | 0xAFB8AF5F | 57,463 | 1,928 | 61,496 | [Summary](data/ra6m3_xmodem_65536b.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b.json) |
| 128 KiB | 131,072 | 0xEB105964 | 115,023 | 2,473 | 119,698 | [Summary](data/ra6m3_xmodem_131072b.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 230,212 | 3,450 | 235,928 | [Summary](data/ra6m3_xmodem_262144b.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 460,513 | 5,435 | 468,374 | [Summary](data/ra6m3_xmodem_524288b.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 922,089 | 6,908 | 931,758 | [Summary](data/ra6m3_xmodem_1048576b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,756,865 | 6,940 | 1,767,140 | [Summary](data/ra6m3_xmodem_1998848b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b.json) |

- These timings include per-page text output and remain separate from current Boot-Log-off measurements.

### Other confirmed updates (Boot Log setting not independently observed)

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1952 KiB | 1,998,848 | 0x83503740 | 3,226,331 | 6,956 | 3,238,491 | [Summary](data/ra6m3_xmodem_1998848b_additional_05bae1ee.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_additional_05bae1ee.json) |

- 1952 KiB / 3,238,491 ms / Tool `link_retries=1`.
- `link_retries` is not a Device XMODEM retransmission count and does not establish the cause of timing differences.

Earlier formal App measurement: 22,532 bytes, 21,470 ms, PASS. It used the earlier Boot without per-page Log and is separate from the current table. [JSON](data/ra6m3_xmodem_22532b_previous_default_3e851280.json) / [HTML](data/ra6m3_xmodem_22532b_previous_default_3e851280.html)

<a id="experiments__ra6m3-xmodem-transfer-measurements"></a>

## Xmodem Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_xmodem_transfer.json).
- All three XMODEM-CRC128 RAM-sink streams passed.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="tool-guides__article_top"></a>

# Tool operation and communication-test entries

- [Canonical Tool operation](#tool-guides__tool-links)

<a id="tool-guides__tool-links"></a>

## Canonical Tool operation

The [Simple Renesas ISP Tool guide](../slide_simple_renesas_isp_tool/) owns Tool operation. RA6M3 uses Tool support for A3V1 images. PC to MCU Host Bridge still uses Host Link v2.

| Operation goal | Direct entry |
| --- | --- |
| Connect, probe Host and update | [Shared operation](../slide_simple_renesas_isp_tool/operation.html) |
| I2C ISP／Custom Transfer | [I2C operation](../slide_simple_renesas_isp_tool/i2c.html) |
| UART ISP／Custom Transfer | [UART operation](../slide_simple_renesas_isp_tool/uart.html) |
| XMODEM-CRC／Xmodem Transfer | [Xmodem operation](../slide_simple_renesas_isp_tool/xmodem.html) |
| Completion, cancellation, unknown result and reports | [Result interpretation](../slide_simple_renesas_isp_tool/status-and-reports.html) |
| EVM wiring | [EK-RA6M3 connectors](#serial-device__ra6m3-evm-wiring) |

For an installed App, send ENTER once and confirm live Boot. App confirmation requires successful END CRC, APP_READY and all 256 matching installed metadata bytes. Preserve reports for an unknown result, then reconcile through read-only information.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


---

[RA6 Bootloader](index.html)

<!-- IDE_SETTINGS_PRINT_BEGIN -->
<a id="ide-settings__ide-settings"></a>

## e² studio/FSP settings and special-file operations

<a id="ide-settings__ide-ra6m3"></a>

This page covers EK-RA6M3, `R7FA6M3AH3CFC`, with FSP `6.7.0`. UART, I2C and Xmodem each have independent Boot/App/Transfer projects.

## Toolchain and project import

1. Open the shared e² studio installation. Select **Window → Preferences → Renesas → Renesas Toolchain Integration**, confirm that **LLVM Embedded Toolchain for Arm** `22.1.0` is integrated, then click **Apply and Close**.
2. Select **File → Import → General → Existing Projects into Workspace → Next**.
3. Under **Select root directory → Browse**, select the project root and confirm its name in **Projects**. Clear **Copy projects into workspace** and click **Finish**.
4. Select the project in **Project Explorer**, right-click and choose **Build Configurations → Set Active → Debug**.
5. Right-click that project and select **Properties → C/C++ Build → Settings**. Confirm `Debug` in **Configuration** at the top.
6. In the **Toolchain** Tab, confirm LLVM<br>Retain the existing Compiler/Linker nodes in **Tool Settings**. The original project's default toolchain remains LLVM.

For a new project, use **File → New → Renesas C/C++ Project → Renesas RA**, then **Device and Tools Selection**. Select EK-RA6M3, the matching device, FSP `6.7.0`, **LLVM Embedded Toolchain for Arm** and `22.1.0`, then select a bare-metal template.

<a id="ide-settings__llvm-與獨立-gcc-工程"></a>
<a id="ide-settings__llvm-and-independent-gcc-projects"></a>

## LLVM as the default toolchain

- Since e² studio `2025-01`, LLVM is the default toolchain for new RA projects.
- These examples retain the LLVM settings selected when the original projects were created, preserving their existing FSP, linker, startup and image configuration.
- FSP `6.7.0` uses LLVM as its primary open-source toolchain and still supports a separately integrated GCC<br>The import, settings and output paths on this page refer to the existing LLVM projects.
- Each FSP project's `configuration.xml` and default linker belong to that project<br>Switching Debug/Release does not switch LLVM/GCC.
- Select paired Boot and App projects that use the same toolchain<br>Before downloading, check Project and C/C++ Application in Debug Configurations.

[e² studio default toolchain change](https://www.renesas.com/en/document/rln/e-studio-2025-01-release-note)

## FSP components, Clock, Pins and IRQ

1. Double-click `configuration.xml` at the project root in Project Explorer to open the FSP Configuration editor.
2. Select the **Clocks** Tab and check the external clock, PLL, ICLK, PCLK and FCLK. This board configuration uses a 24 MHz external clock and 120 MHz ICLK.
3. Select the **Stacks** Tab and click an existing stack in the HAL thread. In **Properties**, inspect its instance, channel, rate, callback and interrupt priority.
4. SCI7 is Log, SCI8 is UART/Xmodem ISP data, and IIC2 is I2C data. Retain the components for the selected project and keep Log separate from data.
5. To add Flash to Boot, choose **New Stack → Storage → Flash (r_flash_hp)** and name the instance `g_flash`<br>In Properties, enable Code Flash Programming and disable Data Flash Programming and Data Flash Background Operation.
6. Select the **Pins** Tab, select the actual pin, then inspect its peripheral function, direction and conflict indications.
7. Configure the IRQ callback and priority in its stack's Properties. Click **Generate Project Content**, then inspect `ra_gen/vector_data.c`, `vector_data.h` and `hal_data.c`.
8. `ra_gen` contains generated outputs. Implement callback functions in handwritten project sources and make subsequent changes through FSP settings rather than editing only the vector table.

## linker, ASM and build hooks

1. Right-click the project and select **Properties → C/C++ Build → Settings → Tool Settings**. Expand **Linker → Source** and check **Linker script**.
2. In Project Explorer, expand `script` and open the linker script actually selected by the project. If no editor is associated with the text file, right-click and choose **Open With → Text Editor**.
3. Editable partition sources and generated outputs are listed in [RA6 partition examples](flash-partition.html). For LLVM, `script/fsp.lld` includes `Debug/isp_layout.lld`; the latter is a build output and must not be edited directly.
4. In the same Settings window, select the **Build Steps** Tab and inspect pre-build/post-build<br>Also open `makefile.targets` at the project root to check linker preparation and packaging dependencies.
5. Under **Tool Settings → Compiler → Includes**, inspect **Include file directories**<br>In **Macro Defines** on the same page, inspect the selected role's macros.
6. `.project` and `.cproject` contain Eclipse project settings. Use Properties for ordinary changes<br>Before editing special settings files, confirm the selected project and save it to avoid overwrite by another open IDE.
7. Right-click a source file and choose **Resource Configurations → Exclude from Build** to inspect its configuration-specific source membership<br>Do not add another startup or duplicate vector implementation to the same project.

## Outputs, Debug and standalone execution

1. Select the project in Project Explorer and choose **Project → Build Project**. Open **Window → Show View → Console** to inspect the complete result, and check errors in Problems view.
2. Open that project's `Debug` directory and inspect the current ELF, map, HEX/SREC and App update BIN. An App update BIN does not replace the Boot programmer image.
3. Select **Run → Debug Configurations** and choose this project's Renesas debug configuration on the left.
4. In the **Main** Tab, check **Project** and **C/C++ Application**. Use **Browse** to select the current project's ELF.
5. In the **Debugger** Tab, check J-Link and the actual MCU<br>In the **Startup** Tab, check the existing image-loading settings. Click **Apply** before starting Debug.
6. To finish, select this project's session in **Debug** view and click **Terminate**, then restart standalone execution according to the board's power conditions. Switching editors does not terminate debug.

[Official FSP version and toolchain notes](https://github.com/renesas/fsp/releases/tag/v6.7.0) · [RA6 Flash tutorial](flash-library-ra6m3.html)
<!-- IDE_SETTINGS_PRINT_END -->
