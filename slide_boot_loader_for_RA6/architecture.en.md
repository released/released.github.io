[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Bootloader architecture

- [Boot, App and Host responsibilities](#boot-architecture)
- [Startup, update and handoff](#boot-app-handoff)
- [Platform differences](#platform-differences)
- [Receive raw data, validate and program](#ra6m3-update-flow)

<a id="boot-architecture"></a>

## Boot, App and Host responsibilities

The RL78 guide owns the [shared responsibilities and lifecycle](../slide_boot_loader_for_RL78/architecture.html?lang=en#boot-architecture). PC Tool, MCU Host Bridge, Device Boot and App retain the same layers.

- Boot validates images and owns the protected update entry and Flash backend.
- App serves INFO and metadata readback, then uses ENTER to return to Boot.
- Transfer is a standalone programmer image with no Flash erase/program callbacks.
- RA6M3 uses Cortex-M VTOR, MSP and a Thumb entry. See the [A3V1 reference](reference.html?lang=en).

<a id="boot-app-handoff"></a>

## Startup, update and handoff

The handoff area is `0x2007FFE0–0x2007FFFF`, excluded from stack/data allocation.

- ENTER cookies validate signature, inverse words and software-reset source, and are consumed once.
- Cold or external reset does not trust a stale RAM request.
- Boot validates Metadata, all vectors and whole-image CRC, then stops peripherals and IRQs before entering App.
- App checks the Boot-supplied entry marker. Jumping directly to App `main()` does not implement this contract.
- After ENTER, an intact idle App can resume after 30 seconds. Once writing starts, Boot retains update/recovery state.


<div class="flow-start"></div>

### RA6M3 Boot startup and App handoff

```mermaid
flowchart TD
    accTitle: RA6M3 Boot startup and App handoff
    accDescr: Boot consumes a software-reset request once, checks the installed image, stays in Boot for ENTER or invalid images, and otherwise starts the App through its Cortex-M vector table.
A[FSP startup and hardware_init] --> B[Consume reset source and one-shot cookie]
    B --> C{Metadata, vectors and whole-image CRC valid?}
    C -->|No| E[Initialize resident Boot and data link]
    C -->|Yes| D{ENTER request?}
    D -->|Yes| E
    D -->|No| F[Stop peripherals, NVIC and SysTick]
    F --> G[Set App marker, VTOR and MSP]
    G --> H[Branch to Thumb reset entry]
    E --> I[Foreground IspProjectPoll]
```

<a id="platform-differences"></a>

## Platform differences

| Topic | RL78 / RH850 reference | RA6M3 |
| --- | --- | --- |
| Packets | [Shared format owner](protocols.html?lang=en) | Same commands and CRC contracts |
| Flash driver | Device-specific FSL / RFD / RFSP / FCL | FSP Flash HP<br>128-byte program / 32-KiB App erase |
| IRQ | RL78 dispatcher / RH850 R8V1 | A3V1, 112 vectors, VTOR/MSP |
| App boundary | Platform-specific | 64-KiB Boot<br>Final 32 KiB reserved |
| IDE and peripherals | CS+ / family-specific peripherals | e² studio / FSP<br>SCI8 data, SCI7 Log, IIC2 |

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

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
