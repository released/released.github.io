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
| ISP Tool operation | [Settings, updates, transfer tests and results](../slide_simple_renesas_isp_tool/index.html?lang=en#tool-interfaces) |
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
| I2C | Transfer / Boot / App | [Projects, flow and format](#i2c-device__article_top) |
| UART | Transfer / Boot / App | [Projects, flow and format](#uart-device__article_top) |
| Xmodem | Transfer / Boot / App | [Projects, flow and format](#xmodem-device__article_top) |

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

## Boot, App and Host responsibilities

The RL78 guide owns the [shared responsibilities and lifecycle](../slide_boot_loader_for_RL78/architecture.html?lang=en#boot-architecture). PC Tool, MCU Host Bridge, Device Boot and App retain the same layers.

- Boot validates images and owns the protected update entry and Flash backend.
- App serves INFO and metadata readback, then uses ENTER to return to Boot.
- Transfer is a standalone programmer image with no Flash erase/program callbacks.
- RA6M3 uses Cortex-M VTOR, MSP and a Thumb entry. See the [A3V1 reference](#reference__article_top).

<a id="architecture__boot-app-handoff"></a>

## Startup, update and handoff

The handoff area is `0x2007FFE0–0x2007FFFF`, excluded from stack/data allocation.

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

| Topic | RL78 / RH850 reference | RA6M3 |
| --- | --- | --- |
| Packets | [Shared format owner](#protocols__article_top) | Same commands and CRC contracts |
| Flash driver | Device-specific FSL / RFD / RFSP / FCL | FSP Flash HP<br>128-byte program / 32-KiB App erase |
| IRQ | RL78 dispatcher / RH850 R8V1 | A3V1, 112 vectors, VTOR/MSP |
| App boundary | Platform-specific | 64-KiB Boot<br>Final 32 KiB reserved |
| IDE and peripherals | CS+ / family-specific peripherals | e² studio / FSP<br>SCI8 data, SCI7 Log, IIC2 |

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

- Code Flash programming uses 128-byte units.
- `RA6M3_BOOT_LOG_ENABLE` in `src/isp_project_config.h` defaults to `0`, disabling Boot startup, START, page and error text. Set it to `1` and rebuild the same e² studio project to enable diagnostics.
- Maskable interrupts are saved and masked while issuing `E8 → word count → 64 halfwords → D0`.
- The original interrupt state is restored after D0 and the barrier, before waiting for FRDY. Erase and full program-completion waits retain existing IRQ service.
- The busy chain, IRQ/callback/configuration closure and first-fault snapshot reside in RAM. When Log is enabled, SCI7 text is emitted after leaving PE mode.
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
- Flash initializers for RAM execution are included. BSS and monitor/option regions outside Boot are excluded.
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

# ISP packet formats

- [Transport and image layers](#protocols__packet-layers)
- [Formats by interface](#protocols__device-wire-formats)

<a id="protocols__packet-layers"></a>

## Transport and image layers

- PC to Host Bridge uses Host Link v2. Bridge and Device command numbers belong to different layers.
- Device UART, I2C and Xmodem control retain framed ISP.
- Xmodem data uses XMODEM-CRC128.
- App BIN uses Metadata format 6, UPD1 policy and whole-image CRC32. RA6M3 uses A3V1 as its IRQ ABI.

[Shared frame, command, INFO and Status](../slide_boot_loader_for_RL78/serial-device.html?lang=en#guide-serial-device-5).

<a id="protocols__device-wire-formats"></a>

## Formats by interface

| Interface | Canonical complete format | RA6M3 implementation |
| --- | --- | --- |
| CAN | [CAN control / raw data](../slide_boot_loader_for_RL78/reference.html?lang=en#guide-reference-10) | Not provided by this set |
| CAN FD | [FD+BRS and raw blocks](../slide_boot_loader_for_RL78/can-fd-device.html?lang=en) | Not provided by this set |
| I2C | [STOP / reply window](../slide_boot_loader_for_RL78/i2c-device.html?lang=en#i2c-protocol) | [IIC2 adapter](#i2c-device__article_top) |
| UART | [Framed ISP](../slide_boot_loader_for_RL78/uart-device.html?lang=en#uart-protocol) | [SCI8 adapter](#uart-device__article_top) |
| Xmodem | [CRC128 / EOT / ACK](../slide_boot_loader_for_RL78/xmodem-device.html?lang=en#xmodem-protocol) | [Stream and page writer](#xmodem-device__article_top) |

Byte offsets, endianness, command payloads and CRC coverage stay in those owners. Platform pages do not define another wire format.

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

The [GitHub sample catalog](../slide_simple_renesas_isp_tool/downloads.html?lang=en#sample-repositories-ra6) lists the available Transfer, Boot and App projects.

<a id="examples__example-roles"></a>

## Transfer, Boot and App

| Role | Installation / input | Responsibility |
| --- | --- | --- |
| Transfer | Its own ELF / HEX | PING / ECHO / counters<br>No App BIN or Flash erase/program |
| Boot | Paired Boot ELF / HEX | Resident update, image validation and Flash backend |
| App | Paired `_update.bin` | App behavior, INFO / readback and ENTER |

UART_printf is the Log/timer/LED starting point. Each ISP project owns its sources, FSP configuration and build tools independently.

<a id="examples__project-catalog"></a>

## Independent project names

### I2C

- Transfer: `Sample_Project_RA6M3_I2C_Slave_Transfer`
- Boot: `Sample_Project_RA6M3_ISP_Boot_loader_I2C`
- App: `Sample_Project_RA6M3_ISP_Boot_loader_I2C_app`

### UART

- Transfer: `Sample_Project_RA6M3_UART_Transfer`
- Boot: `Sample_Project_RA6M3_ISP_Boot_loader_UART`
- App: `Sample_Project_RA6M3_ISP_Boot_loader_UART_app`

### Xmodem

- Transfer: `Sample_Project_RA6M3_Xmodem_Transfer`
- Boot: `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`
- App: `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app`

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

- [Shared CAN engineering and format](../slide_boot_loader_for_RL78/can-device.html?lang=en).
- [RH850 CAN comparison](../slide_boot_loader_for_RH850/can-device.html?lang=en).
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

- [Shared CAN FD engineering and format](../slide_boot_loader_for_RL78/can-fd-device.html?lang=en).
- [RH850 CAN FD comparison](../slide_boot_loader_for_RH850/can-fd-device.html?lang=en).
- [RA6M3 project index](#examples__article_top).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="i2c-device__article_top"></a>

# I2C Bootloader and protocol format

- [Projects and wiring](#i2c-device__upgrade-ra6m3-i2c)
- [Boot Flash reserve and usage](#i2c-device__boot-flash-usage-ra6m3-i2c)
- [Communication settings](#i2c-device__i2c-settings)
- [Boot receive and reply mechanism](#i2c-device__i2c-boot-flow)
- [Protocol Format](#i2c-device__i2c-protocol)
- [Errors, completion and source mapping](#i2c-device__i2c-completion)

<a id="i2c-device__upgrade-ra6m3-i2c"></a>

## Projects and wiring

| EVM / MCU | Interface | Projects | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | IIC2 | [Transfer / Boot / App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [I2C](#experiments__ra6m3-i2c-update-measurements) |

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
- The wire reply window remains 111 bytes. Two driver-only FF look-ahead bytes preserve FSP prefetch accounting.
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

The [RL78 shared source](../slide_boot_loader_for_RL78/i2c-device.html?lang=en#i2c-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](../slide_boot_loader_for_RL78/serial-device.html?lang=en#serial-status-codes).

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

- [Projects and wiring](#uart-device__upgrade-ra6m3-uart)
- [Boot Flash reserve and usage](#uart-device__boot-flash-usage-ra6m3-uart)
- [Communication settings](#uart-device__uart-settings)
- [Boot receive and reply mechanism](#uart-device__uart-boot-flow)
- [Protocol Format](#uart-device__uart-protocol)
- [Errors, completion and source mapping](#uart-device__uart-completion)

<a id="uart-device__upgrade-ra6m3-uart"></a>

## Projects and wiring

| EVM / MCU | Interface | Projects | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer / Boot / App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [UART](#experiments__ra6m3-uart-update-measurements) |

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

The [RL78 shared source](../slide_boot_loader_for_RL78/uart-device.html?lang=en#uart-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](../slide_boot_loader_for_RL78/serial-device.html?lang=en#serial-status-codes).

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

- [Projects and wiring](#xmodem-device__upgrade-ra6m3-xmodem)
- [Boot Flash reserve and usage](#xmodem-device__boot-flash-usage-ra6m3-xmodem)
- [Communication settings](#xmodem-device__xmodem-settings)
- [Boot receive and reply mechanism](#xmodem-device__xmodem-boot-flow)
- [Protocol Format](#xmodem-device__xmodem-protocol)
- [Errors, completion and source mapping](#xmodem-device__xmodem-completion)

<a id="xmodem-device__upgrade-ra6m3-xmodem"></a>

## Projects and wiring

| EVM / MCU | Interface | Projects | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer / Boot / App](#examples__project-catalog) | [EVM connectors](#serial-device__ra6m3-evm-wiring) | [Xmodem](#experiments__ra6m3-xmodem-update-measurements) |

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

The [RL78 shared source](../slide_boot_loader_for_RL78/xmodem-device.html?lang=en#xmodem-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](../slide_boot_loader_for_RL78/serial-device.html?lang=en#serial-status-codes).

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

- [App settings and outputs](#app-development__app-settings)
- [Adding IRQs and validating vectors](#app-development__app-vectors)
- [App commands and return to Boot](#app-development__app-enter-boot)

<a id="app-development__app-settings"></a>

## App settings and outputs

- Edit versions and update policy in the selected App's `app_image_config.h`.
- `isp_project_config.h` and FSP settings define the data interface and must match the paired Boot.
- The IDE build hook `package_image.ps1` produces Metadata, whole-image CRC and update BIN from the actual ELF.
- App HEX/BIN contain only the App region. App-only builds preserve the paired Boot.
- [Byte-level fields and address conversion](#reference__ra6m3-metadata).

<a id="app-development__app-vectors"></a>

## Adding IRQs and validating vectors

1. Configure the App peripheral and IRQ callback in `configuration.xml`.
2. After Generate Project Content, inspect `ra_gen/vector_data.*` and `hal_data.*`.
3. Preserve the 112-entry A3V1 table and 512-byte alignment.
4. Build and inspect the entry prefix, descriptor and every vector.

A present handler must be a Thumb address in App code, outside Metadata, RAM, FF gaps and the CRC trailer. Unused ICU entries are zero. Boot uses its own RAM IRQ closure during Code Flash PE.

<a id="app-development__app-enter-boot"></a>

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
- The Tool enables updates only after confirming the same target is in Boot. See the [shared operation flow](../slide_simple_renesas_isp_tool/serial-isp.html?lang=en#serial-app-update) for read-only reconciliation of an unconfirmed reply.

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


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="serial-device__article_top"></a>

# Serial projects, EVM and wiring

- [EK-RA6M3 wiring](#serial-device__ra6m3-evm-wiring)
- [J-Link, J15 and J16](#serial-device__ra6m3-debug-boot)
- [Configuration and sources](#serial-device__guide-serial-device-1)
- [e² studio build and outputs](#serial-device__guide-serial-device-2)

<a id="serial-device__ra6m3-evm-wiring"></a>

## EK-RA6M3 wiring

EVM: **EK-RA6M3 v1**. MCU: **R7FA6M3AH3CFC, LQFP176**. Data connects to the MCU Host Bridge; SCI7 Log uses a separate USB-UART.

| Purpose | MCU signal | EVM connector |
| --- | --- | --- |
| UART / Xmodem TX | SCI8 / P105 | PMOD2 J25-2 |
| UART / Xmodem RX | SCI8 / P104 | PMOD2 J25-3 |
| I2C SCL | IIC2 / P512 | J24-10 |
| I2C SDA | IIC2 / P511 | J24-9 |
| Log TX | SCI7 / P613 | J23-2 |
| Log RX | SCI7 / P614 | J23-1 |
| Common ground | GND | For example J25-5 / J25-11 |
| LED1 | P403, active-high | Blue LED, E27 connected |

- Cross UART TX to peer RX, and RX to peer TX.
- Use compatible 3.3 V signals and a common ground.
- R11/R41 provide 1.5 kΩ I2C pull-ups to 3.3 V. Account for pull-ups on other modules.
- Avoid competing outputs on shared PMOD, mikroBUS and shield signals.
- Device UART0 Log in the Tool guide maps to SCI7 here. SCI8 is not a Bridge port number.

Source: [EK-RA6M3 v1 manual](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual), connector tables and schematics.

<a id="serial-device__ra6m3-debug-boot"></a>

## J-Link, J15 and J16

- J10 DEBUG USB provides the onboard SEGGER J-Link. Select SWD for download/debug.
- Use J8 pins 1–2, J9 open, and all four J29 pairs fitted.
- Keep J16 open for user Flash and this Boot/App pair.
- Closing J16 and resetting selects the MCU ROM SCI/USB loader.
- Reserve P201/MD as the hardware boot-mode strap, without a GPIO output assignment.
- J15 defaults to pins 1–2 and selects the USB FS power path.
- SCI7 Log is routed from J23 separately from J-Link debug USB.

<a id="serial-device__guide-serial-device-1"></a>

## Configuration and sources

| Editable input | Responsibility |
| --- | --- |
| `configuration.xml` | FSP Stacks / Pins / Clocks |
| `src/isp_project_config.h` | Bus rate, I2C address, Log enable |
| `src/app_image_config.h` | App version, build, version policy |
| `src/custom_func.c/.h` | hardware_init / loop, timer flags, LED / Log |
| `src/hal/` | ISP, bus, image and Flash adapters |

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

## Porting starting point

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](#experiments__article_top).

<a id="porting__flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain; the Boot adapter checks ranges and ordering.
- START validates/opens the session. Each 32-KiB App block is erased on its first WRITE.
- The page writer combines ordered 4-byte input into 128-byte pages and FF-pads the final page.
- Flash failure latches the session without replaying a possibly executed write.
- Busy-time SCI/IIC/GPT code, callbacks, relevant constants and helpers must execute from RAM.
- Retain at least 12 initialized bytes after SRAM-executed code and inspect the actual ELF.
- [Fixed regions and tail protection](#reference__ra6m3-memory-map).

<a id="porting__startup-porting"></a>

## Startup and application entry

- Preserve FSP startup, warm-start, clock and reset-source logic.
- Use the BSP soft-reset clock setting without skipping required initialization through `BSP_CFG_SKIP_INIT`.
- Exclude the RAM cookie from stack/BSS/data initialization and validate its reset source.
- Retain `hardware_init()`, `loop()`, `tmr_1ms_IRQ()` and `SendChar()`.
- Timer ISR counts and raises flags; foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pins, IRQ bindings and linker placement. Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](#architecture__boot-app-handoff).

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)


<div class="chapter-start"></div>

[RA6 Bootloader](#index__article_top) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="reference__article_top"></a>

# Flash, Metadata and A3V1 reference

- [Flash and RAM layout](#reference__ra6m3-memory-map)
- [Metadata and offset decoding](#reference__ra6m3-metadata)
- [References](#reference__reference-sources)

<a id="reference__ra6m3-memory-map"></a>

## Flash and RAM layout

| Region | Address / size |
| --- | --- |
| Code Flash | `0x00000000–0x001FFFFF`, 2 MiB |
| Boot | `0x00000000–0x0000FFFF`, 64 KiB |
| App | `0x00010000–0x001F7FFF`, 1,998,848 bytes / 1952 KiB |
| Reserved tail | `0x001F8000–0x001FFFFF`, 32 KiB, excluded from ISP erase/program |
| RAM | `0x1FFE0000–0x2007FFFF`, 640 KiB |
| RAM handoff | `0x2007FFE0–0x2007FFFF`, 32 bytes |
| App erase / program | 32 KiB / 128 bytes |

Minimum update BIN length is `0x608`. Whole-image CRC32 occupies the final four bytes.

<a id="reference__ra6m3-metadata"></a>

## Metadata and offset decoding

| App BIN offset | Content |
| --- | --- |
| `+0x000` | SP / Thumb reset entry, matching the first two full vectors |
| `+0x100..0x1FF` | Metadata format 6, 128-byte core + 128 reserved FF bytes |
| `+0x200..0x21F` | A3V1 descriptor, eight LE32 words |
| `+0x400..0x5BF` | 112 vectors, 512-byte alignment |
| `+0x600` | Start of executable code |

Flash address = `0x10000 + BIN offset`. Metadata-relative offsets start at `0x10100`.

- Target ID: `0xA603`. IRQ ABI: `0x31563341` (A3V1).
- Descriptor: `A3V1, 0x400, 112, 0x600, 0x1FFE0000, 0x2007FFE0, 0, 0`.
- [Shared byte-level Metadata and UPD1](../slide_boot_loader_for_RL78/reference.html?lang=en#guide-reference-5) owns field definitions.
- [CRC types and coverage](../slide_boot_loader_for_RL78/reference.html?lang=en#guide-reference-3) owns the shared definitions.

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

# Experiments by interface

- [Evidence and confirmation scope](#experiments__experiment-scope)
- [Measurement conditions and sources](#experiments__measurement-method)
- [I2C ISP board measurements](#experiments__ra6m3-i2c-update-measurements)
- [UART ISP board measurements](#experiments__ra6m3-uart-update-measurements)
- [UART Custom Transfer board record](#experiments__ra6m3-uart-transfer-measurements)
- [Xmodem ISP board measurements](#experiments__ra6m3-xmodem-update-measurements)
- [Xmodem Custom Transfer board record](#experiments__ra6m3-xmodem-transfer-measurements)

<a id="experiments__experiment-scope"></a>

## Evidence and confirmation scope

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

Project existence, compilation and board acceptance are separate. Use each interface's measurement table and source records; UART results do not establish acceptance of another interface.

| Interface | Update records | Transfer records |
| --- | --- | --- |
| I2C | [Measurements](#experiments__ra6m3-i2c-update-measurements) | No board record |
| UART | [Measurements and limits](#experiments__ra6m3-uart-update-measurements) | [Standalone Transfer record](#experiments__ra6m3-uart-transfer-measurements) |
| Xmodem | [Measurements and limits](#experiments__ra6m3-xmodem-update-measurements) | [Standalone Transfer record](#experiments__ra6m3-xmodem-transfer-measurements) |

An em dash means unavailable data, rather than 0 ms, a failed update or an unimplemented project.

<a id="experiments__measurement-method"></a>

## Measurement conditions and sources

- Every interface uses the same fields: App BIN, Bytes, CRC32, write, App confirmation, total, measurement summary and source report.
- Timings use ms and the report definitions used by [RL78](../slide_boot_loader_for_RL78/experiments.html?lang=en) and [RH850](../slide_boot_loader_for_RH850/experiments.html?lang=en).
- Each record identifies EVM/MCU, Tool/firmware versions, Host/Device settings, image and report provenance.
- Separate default and sized BINs, and separate Transfer from physical Flash updates.
- Preserve COMPLETE/WARNING/FAIL/CANCELED and counter semantics from the report.
- Without board evidence, baud, image size and model timing are not measurement values.

<a id="experiments__ra6m3-i2c-update-measurements"></a>

## I2C ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No board record | — | — | — | — | — | No summary | No source report |

[Projects and wiring](#i2c-device__upgrade-ra6m3-i2c).

<a id="experiments__ra6m3-uart-update-measurements"></a>

## UART ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Formal App | 21,508 | 0x63DEEB13 | 32,247 | 1,897 | 35,240 | [Summary](data/ra6m3_uart_21508b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x27EE7C6D | 98,229 | 1,929 | 101,315 | [Summary](data/ra6m3_uart_65536b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xB56C86BF | 196,474 | 2,425 | 200,091 | [Summary](data/ra6m3_uart_131072b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0xC1B93D70 | 392,838 | 3,498 | 397,576 | [Summary](data/ra6m3_uart_262144b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xDF9C25FC | 785,917 | 5,547 | 792,899 | [Summary](data/ra6m3_uart_524288b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x4B84C660 | 1,572,192 | 6,892 | 1,580,821 | [Summary](data/ra6m3_uart_1048576b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xFC4E4E56 | 2,999,119 | 6,925 | 3,008,372 | [Summary](data/ra6m3_uart_1998848b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_1998848b.json) |

[Projects and wiring](#uart-device__upgrade-ra6m3-uart).

- Conditions: EK-RA6M3 v1, UART ISP, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and all 256 installed metadata bytes.
- Every size in this table is PASS, with zero Bridge UART RX errors and drops.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.

Previous measurement (separate from the table above): 1952 KiB / PASS_WITH_WARNINGS / Bridge RX errors +26. [JSON](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.json) / [HTML](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.html?lang=en)

<a id="experiments__ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_uart_transfer.json).

<a id="experiments__ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP board measurements

Current measurement configuration: `RA6M3_BOOT_LOG_ENABLE=0`.

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Formal App | 22,532 | 0x457A8D3C | 35,800 | 3,217 | 42,509 | [Summary](data/ra6m3_xmodem_22532b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_22532b_log_off.json) |
| 64 KiB | 65,536 | 0xAFB8AF5F | 53,938 | 1,959 | 58,048 | [Summary](data/ra6m3_xmodem_65536b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_65536b_log_off.json) |
| 128 KiB | 131,072 | 0xEB105964 | 104,673 | 2,472 | 109,344 | [Summary](data/ra6m3_xmodem_131072b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_131072b_log_off.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 210,503 | 3,496 | 216,262 | [Summary](data/ra6m3_xmodem_262144b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_262144b_log_off.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 416,448 | 5,543 | 424,415 | [Summary](data/ra6m3_xmodem_524288b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_524288b_log_off.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 836,341 | 6,904 | 845,956 | [Summary](data/ra6m3_xmodem_1048576b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b_log_off.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,581,809 | 6,936 | 1,592,083 | [Summary](data/ra6m3_xmodem_1998848b_log_off.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_log_off.json) |

[Projects and wiring](#xmodem-device__upgrade-ra6m3-xmodem).

- Conditions: EK-RA6M3 v1, XMODEM-CRC128, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and all 256 installed metadata bytes.
- Every size in this table is PASS, with zero Bridge UART RX errors and drops.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.
- This table uses `RA6M3_BOOT_LOG_ENABLE=0`, with Boot startup, START, page and error text disabled.
- FACI command protection and complete-reply/reset gates remain enabled.
- Formal App and size tests come from the individually identified sessions. Timings are observations.

### Independent measurements with per-page Boot Log enabled

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 64 KiB | 65,536 | 0xAFB8AF5F | 57,463 | 1,928 | 61,496 | [Summary](data/ra6m3_xmodem_65536b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_65536b.json) |
| 128 KiB | 131,072 | 0xEB105964 | 115,023 | 2,473 | 119,698 | [Summary](data/ra6m3_xmodem_131072b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_131072b.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 230,212 | 3,450 | 235,928 | [Summary](data/ra6m3_xmodem_262144b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_262144b.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 460,513 | 5,435 | 468,374 | [Summary](data/ra6m3_xmodem_524288b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_524288b.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 922,089 | 6,908 | 931,758 | [Summary](data/ra6m3_xmodem_1048576b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,756,865 | 6,940 | 1,767,140 | [Summary](data/ra6m3_xmodem_1998848b.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b.json) |

- These timings include per-page text output and remain separate from current Boot-Log-off measurements.

### Other confirmed updates (Boot Log setting not independently observed)

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1952 KiB | 1,998,848 | 0x83503740 | 3,226,331 | 6,956 | 3,238,491 | [Summary](data/ra6m3_xmodem_1998848b_additional_05bae1ee.html?lang=en)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_additional_05bae1ee.json) |

- 1952 KiB / 3,238,491 ms / Tool `link_retries=1`.
- `link_retries` is not a Device XMODEM retransmission count and does not establish the cause of timing differences.

Earlier formal App measurement: 22,532 bytes, 21,470 ms, PASS. It used the earlier Boot without per-page Log and is separate from the current table. [JSON](data/ra6m3_xmodem_22532b_previous_default_3e851280.json) / [HTML](data/ra6m3_xmodem_22532b_previous_default_3e851280.html?lang=en)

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

# Tool operation and transfer-test entries

- [Canonical Tool operation](#tool-guides__tool-links)

<a id="tool-guides__tool-links"></a>

## Canonical Tool operation

The [Simple Renesas ISP Tool guide](../slide_simple_renesas_isp_tool/) owns Tool operation. RA6M3 requires A3V1 image support; PC to MCU Host Bridge retains Host Link v2.

| Task | Direct entry |
| --- | --- |
| Connect, probe Host and update | [Shared operation](../slide_simple_renesas_isp_tool/operation.html?lang=en) |
| I2C ISP / Custom Transfer | [I2C operation](../slide_simple_renesas_isp_tool/i2c.html?lang=en) |
| UART ISP / Custom Transfer | [UART operation](../slide_simple_renesas_isp_tool/uart.html?lang=en) |
| XMODEM-CRC / Xmodem Transfer | [Xmodem operation](../slide_simple_renesas_isp_tool/xmodem.html?lang=en) |
| Completion, cancellation, unknown result and reports | [Result interpretation](../slide_simple_renesas_isp_tool/status-and-reports.html?lang=en) |
| EVM wiring | [EK-RA6M3 connectors](#serial-device__ra6m3-evm-wiring) |

For an installed App, send ENTER once and confirm live Boot. App confirmation requires successful END CRC, APP_READY and all 256 matching installed metadata bytes. Preserve reports for an unknown result, then reconcile through read-only information.

---

[RA6 Bootloader](#index__article_top) · [Chapters](#index__reader-tasks)
