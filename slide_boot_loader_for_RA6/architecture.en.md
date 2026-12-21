[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Bootloader architecture

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Boot, App and Host responsibilities](#boot-architecture)
- [Startup, update and handoff](#boot-app-handoff)
- [Platform differences](#platform-differences)
- [Receive raw data, validate and program](#ra6m3-update-flow)
- [Xmodem Boot FACI commands and Log](#ra6m3-xmodem-faci)
- [Model-specific Boot flows](#model-boot-flows)

<a id="boot-architecture"></a>

## Boot, App, and Host responsibilities

The RL78 guide owns the [shared responsibilities and lifecycle](../slide_boot_loader_for_RL78/architecture.html#boot-architecture). PC Tool, MCU Host Bridge, Device Boot and App retain the same layers.

- Boot validates images and owns the protected update entry and Flash backend.
- App serves INFO and metadata readback, then uses ENTER to return to Boot.
- Transfer is a standalone programmer image with no Flash erase/program callbacks.
- RA6M3 uses Cortex-M VTOR, MSP and a Thumb entry. See the [A3V1 reference](reference.html).

<a id="boot-app-handoff"></a>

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

<a id="platform-differences"></a>

## Platform differences

| Item | RL78 / RH850 reference | RA6M3 |
| --- | --- | --- |
| Packets | [Shared format owner](protocols.html) | Same commands and CRC contracts |
| Flash driver | Device-specific FSL / RFD / RFSP / FCL | FSP Flash HP<br>128-byte program／32-KiB App erase |
| IRQ | RL78 dispatcher／RH850 R8V1 | A3V1、112 vectors、VTOR／MSP |
| App boundary | Platform-specific | 64-KiB Boot<br>Final 32 KiB reserved |
| IDE and peripherals | CS+ / family-specific peripherals | e² studio／FSP<br>SCI8 data、SCI7 Log、IIC2 |

<a id="ra6m3-update-flow"></a>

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

<a id="ra6m3-xmodem-faci"></a>

## Xmodem Boot FACI commands and Log

- Code Flash program units contain 128 bytes.
- `RA6M3_BOOT_LOG_ENABLE` in `src/isp_project_config.h` defaults to `0`, disabling Boot startup, START, page and error text. Set it to `1` and rebuild the same e² studio project to enable diagnostics.
- Save and mask maskable interrupts while issuing `E8`, the word count, 64 halfword values and `D0`.
- The original interrupt state is restored after D0 and the barrier, before waiting for FRDY. Erase and full program-completion waits retain existing IRQ service.
- The Busy chain, IRQ/callback/configuration closure and first-fault snapshot reside in RAM. With Log enabled, SCI7 text is emitted after leaving PE mode.
- With Log enabled, startup includes `faci=atomic1` and each successful page logs its address, duration and Device UART counters before the corresponding Xmodem block ACK.
- `FLASH_CMD`/`FLASH_CURSOR` retain the first observed stage, FCMDR, FSADDR and driver cursors. Stage 255 means no earlier command stage was observed.
- Log failure does not retry Flash or change the update result. Boot has no terminal reset command handler.
- [Update timings and source reports](experiments.html#ra6m3-xmodem-update-measurements) separate Boot-Log-off measurements from runs with per-page Log enabled.

<a id="model-boot-flows"></a>

## Model-specific Boot flows

- The lifecycle is shared.
- Startup order, stay conditions and the CPU handoff remain project-specific.

| Model / interface | Startup | Stay / return | App handoff |
| --- | --- | --- | --- |
| <a id="boot-flow-ra6m3-i2c"></a>RA6M3 / I2C | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |
| <a id="boot-flow-ra6m3-uart"></a>RA6M3 / UART | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |
| <a id="boot-flow-ra6m3-xmodem"></a>RA6M3 / Xmodem | Load executable RAM before FSP initialization and image validation. | Start a valid App when no ENTER request is present.<br>An intact idle App can resume after 30 seconds before writing starts. | Stop peripherals and IRQs, release MSP/PSP monitors, then hand off VTOR/MSP.<br>App FSP reenables its own stack monitor. |

Source entry: each project's `custom_func.c` (`src/custom_func.c` on RA6M3), startup adapter and local handoff/Flash modules. Transfer never enters this Boot/App path.

<a id="boot-flash-usage"></a>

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

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
