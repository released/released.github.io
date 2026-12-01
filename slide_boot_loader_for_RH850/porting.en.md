[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Addresses, HAL entry points, FCL RAM execution, startup and image handoff.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and platform comparison</summary>

| Chapter / specification | This page | Other platform |
| --- | --- | --- |
| Porting starting path | [Read](#porting-start) | [RL78](../slide_boot_loader_for_RL78/porting.html#porting-start) |
| Basic examples and the CAN golden sample | [Read](#guide-porting-1) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-1) |
| 1. Project sources | [Read](#guide-porting-2) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-2) |
| 2. Flash and image layout | [Read](#guide-porting-3) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-3) |
| Key conditions: Boot installation and Flash trailing protection | [Read](#guide-porting-4) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-4) |
| 3. Startup, RAM, and interrupt handoff | [Read](#guide-porting-5) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-5) |
| User code entry and Generate Code | [Read](#guide-porting-6) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-6) |
| Code Flash erase/programming: ROM storage and RAM execution | [Read](#guide-porting-7) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-7) |
| Image CRC32 and hardware CRC | [Read](#guide-porting-8) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-8) |
| 4. Fixed vector interface | [Read](#guide-porting-9) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-9) |
| 5. Configuration files and builds | [Read](#guide-porting-10) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-10) |
| 6. Initial installation and subsequent updates | [Read](#guide-porting-11) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-11) |
| 7. Startup and update workflow | [Read](#guide-porting-12) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-12) |
| 8. App changes and validation | [Read](#guide-porting-13) | [RL78](../slide_boot_loader_for_RL78/porting.html#guide-porting-13) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_PORTING_CHAPTER_BEGIN -->
<a id="porting-start"></a>

## Porting starting path

1. Select Boot / App / Transfer from [RH850 MCU / interface examples](examples.html#device-upgrade-paths), then check [Board wiring](examples.html#example-wiring) first.
2. Use [Shared change scope and minimum integration order](../slide_boot_loader_for_RL78/porting.html#porting-start) to choose App functionality, communication settings or new-board scope<br>That sequence is maintained in the RL78 chapter.
3. Replace platform-specific portions with the RH850 contracts below, then build and validate using this chapter.

| RH850 platform item | Implementation to check | Chapter entry |
| --- | --- | --- |
| Clock／pin | R7F701684, X1 16 MHz / CPU 120 MHz and actual interface / independent Log routing | [Projects and wiring](examples.html#example-wiring) |
| Flash／RAM | 64 KiB Boot for this family<br>FCL copy / prepare and required RAM regions must be checked for the target device | [Flash / RAM layout](#guide-porting-3) |
| Startup／IRQ | R8V1, EBASE / INTBP, 512-entry IRQ table<br>ECC initialization skips 16-byte retention RAM | [Startup and IRQ](#guide-porting-5) |
| Pairing and outputs | Actual metadata, entry / IRQ / CRC and App update BIN<br>App-only build preserves paired Boot | [Configuration and build](#guide-porting-10) |

## Boot/App projects and image contract

<a id="guide-porting-1"></a>

### Basic examples and the CAN golden sample

This guide uses ISP projects with Metadata, IRQ, version policy and full image CRC as its configuration baseline.
When comparing a simple Boot or integrating another RH850 project, use the table below to select contracts to retain.

| Item | This RH850 ISP project specification | Checks when integrating another Boot |
| --- | --- | --- |
| Update entry | Boot / App with one data interface and independent diagnostic Log | Wiring, protocol, reply completion and reset |
| Image | App entry, 256-byte Metadata, exception, 512-entry INTBP, code and CRC | linker / packaging / Boot validation use the same layout |
| Project configuration | C header / CS+ pre-build generation and post-build actual image checks | Separate editable inputs from generated outputs |
| Startup protection | profile / range / IRQ destinations / CRC / valid App version policy | Apply the same contracts at startup and during update |
| Flash | FCL RAM execution, geometry and App range protection | Use the target MCU supported library and RAM configuration |

<a id="guide-porting-2"></a>

### 1. Project sources

- CAN / CAN FD Boot, App and Transfer are independent projects.
- Serial ISP projects also own their sources and tools.
- For names, see [Projects and roles](can-device.html#rh850-can-device) and [Serial projects](serial-device.html).
- Start App functionality changes in that App's `custom_func.c`, `app_image_config.h` and `app_irq_handlers.h`.


#### Select configuration entries by change goal

| Change goal | Main editing location | Does the Boot need matching changes? |
| --- | --- | --- |
| App functionality, version, or regular IRQ | App `custom_func.c`、ISR、`app_image_config.h`、`app_irq_handlers.h` | No Boot rebuild within the contract and existing forwarding scope<br>Check the report after App Rebuild |
| Update interface, rate, or ID/address | Boot/App communication header, SC/driver, metadata profile, and Tool options | Yes<br>Configure each single-interface project separately and retain the diagnostic UART |
| Flash partitions or capacity | `image_metadata_config.h`, linker, startup, packaging, and Flash backend | Yes<br>Check erase/write units, protected ranges, and installation method |
| New MCU/board | MCU header, clock/pin, IRQ layout, RAM, Flash library, and the contracts above | Yes<br>First complete independent Boot/App/Transfer builds and board validation |

<a id="guide-porting-3"></a>

### 2. Flash and image layout

<a id="rh850-flash-layout"></a>

### Flash and RAM addresses

The following byte address ranges include both endpoints.
Check Flash erase / write units against [Flash hardware interface](https://www.renesas.com/en/document/mah/rh850f1k-users-manual-flash-hardware-interface) and FCL device information.

| Region | Address / size | Purpose and source |
| --- | --- | --- |
| Boot | `0x00000000..0x0000FFFF`，64 KiB | reset / Boot INTBP / FCL / validation<br>Retain at least 512 bytes of build headroom |
| App entry | `0x00010000..0x000100FF` | Initial `jr32 __start` and reserved space<br>`app_entry.asm` |
| App metadata | `0x00010100..0x000101FF`，256 bytes | core128＋reserved128<br>`image_metadata_profile.c` |
| App exception table | `0x00010200..0x000103FF`，512 bytes | EBASE<br>32 exception slots of 16-byte each |
| App EIINT table | `0x00010400..0x00010BFF`，2048 bytes | INTBP<br>512 LE32 handler address entries |
| App code／constants | Starting at `0x00011000` | `device_build.ps1` linker layout |
| App capacity | `0x00010000..0x000FFFFF`，960 KiB | The final 4 bytes of the actual image contain CRC32, located according to image size |
| Flash erase | Boot block0..7: 8 KiB each<br>App block8..37: 32 KiB each | FCL initialization checks 38 blocks, block7 end and the last block end |
| Flash program | 256-byte aligned page | `flash_geometry.c`、`Device_FlashWritePage()` |
| General RAM / stack | Starting at `0xFEDF0000`, restricted to addresses below `0xFEDF4800` | post-build map guard |
| CS+ Work RAM reservation | `0xFEDF4800..0xFEDF6DFF` | This project uses global alias `0xFEBF4800`, 9728 bytes |
| RAM reader | `0xFEDF7000..0xFEDF7FFF`，4 KiB | copied `RAM_READ.text`<br>Parse possibly blank Flash data |
| FCL copy reservation | `0xFEDF8000..0xFEDFEFFF`，28 KiB | `FCL_RAM_ADDRESS`<br>post-build checks section order and copy extent |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`，16 bytes | signature / request / complement / owner<br>`boot_app_handoff.h` |

- The final Code Flash erase block is `0x000F8000..0x000FFFFF`, 32 KiB.
- The maximum 960 KiB App occupies exactly 30 blocks of 32 KiB.
- Flash writes use a 256-byte page; the last page is `0x000FFF00..0x000FFFFF`.
- Boot64 KiB and App960 KiB cover the entire 1 MiB Code Flash.
- App capacity includes entry, Metadata, IRQ, padding and trailing CRC, without a separately reserved Flash block.


- The vendor [E2 / E2 Lite / E1 / E20 RH850/F1KM connection supplement §4.3.21](https://www.renesas.com/en/document/mat/e1e20-emulator-e2-emulator-additional-document-users-manual-notes-connection-rh850f1kh-and-rh850f1km) states that debugger Flash downloads, Memory changes and software breakpoint operations use internal RAM as a workspace.
- This differs from the Code Flash addresses at the App tail.
- There is currently no basis for treating the last 32 KiB as a separate monitor reservation.
- Check Work RAM size and address against debug tool / project settings; 9728 bytes in the table is this project's configuration.


- A connected Debugger may initialize RAM and affect ECC observations and startup state.
- Validate connected execution separately from full power-up after disconnection.
- When updating through Boot FCL, also check CS+ manual self-programming, software break and Flash cache settings.
- A debugger display alone does not establish standalone execution or Flash readback.


- Cold reset initializes handoff RAM ECC.
- Boot→App and software reset retain the initialized cookie.
- EVM startup LRAM ECC initialization starts at `0xFEDE0000` and covers 96 KiB LRAM.
- The table above shows the subregions actually configured by this project.
- The Cookie carries startup handoff information; it provides neither authentication nor persistent version-control storage after power loss.

<a id="guide-porting-4"></a>

#### Key conditions: Boot installation and Flash trailing protection

| Item | Configuration / checks for this R7F701684 project |
| --- | --- |
| Boot installation file | `boot0000_FFFF.hex`, range 0..FFFF<br>Check the target MCU and programming range first |
| Full App capacity | 960KiB, start 10000h, upper limit FFFFFh<br>Length includes Metadata, IRQ, padding and CRC |
| Full-capacity CRC location | FFFFCh..FFFFFh<br>Determined by actual image_size, rather than separately reserved data |
| CS+ Work RAM | Project-reserved RAM FEDF4800h..FEDF6DFFh<br>global alias FEBF4800h, 9728bytes |
| After CS+ download | Check actual Boot image, clock and Work RAM settings<br>After leaving debug, test under standalone conditions |
| After programmer installation | Check the Boot range using programmer readback / compare<br>Then validate startup with the same App BIN |

The linker / post-build guard separately protects monitor RAM, RAM reader and FCL regions in this project.
When changing MCU, debug tool or partitioning, recheck corresponding tool settings and the full image tail rather than reusing another MCU reservation.

<a id="guide-porting-5"></a>

### 3. Startup, RAM, and interrupt handoff

<a id="rh850-startup-handoff"></a>



#### Startup, RAM and IRQ handoff

- The EVM uses R7F701684 and external 16 MHz; the project configures CPU 120 MHz and CAN communication clock 40 MHz.
- Boot establishes clock and RAM / ECC state.
- App checks the inherited clock, then initializes its own peripherals.


| Item | Boot / App configuration | Sources for changes |
| --- | --- | --- |
| Boot partitions | Start 0<br>Reserve 64 KiB | `image_metadata_config.h`, linker and actual map |
| App entry | Jump entry at `0x10000` | `app_entry.asm` and actual packaged BIN |
| Exception table | App EBASE points to `0x10200` | App startup／exception stub |
| EIINT table | App INTBP points to `0x10400`, 512 entries | `app_irq_handlers.h`, table generator and linker |
| RAM cookie | signature, request, complement and AA / 55 owner | Local `boot_app_handoff.h` and handoff API |
| FCL／RAM reader | Dedicated RAM region and executable ranges | Flash / image API, linker and post-build guard |

Boot→App handoff first masks interrupts, stops Boot peripherals and updates the RAM cookie, then sets App EBASE / INTBP through the assembly entry.

RH850 CAN / CAN FD and serial ISP projects each retain `boot_app_handoff.h`, using 16-byte retention RAM at `0xFEDFFFF0..0xFEDFFFFF`:

| Relative position | Contents | Purpose |
| --- | --- | --- |
| +0 | signature | Identify the handoff structure |
| +4 | request | One-shot requests such as ENTER / update completion |
| +8 | request complement | Check request integrity |
| +12 | owner／updated flag | Boot=`0xAA`, App=`0x55`, plus update state bits |

- General stack / `.bss` / data initialization skips this region<br>On cold reset, Boot initializes it according to ECC rules before use.
- Request consumption and Flash metadata / CRC validation remain separate<br>Addresses and fields do not reuse the RL78 layout.

- Normal App EIINT obtains the handler directly from the App table.
- For the full path and IRQ addition steps, see [IRQ editing](app-development.html#rh850-app-editing).




<a id="guide-porting-6"></a>

#### User code entry and Generate Code

<a id="rh850-project-entry"></a>

##### Project directories and user entry points

Boot, App and Custom Transfer each contain sources, configuration and build tools.
Open the selected project's `.mtpj` in CS+ and use **Build / Rebuild** to build only that project.
`hardware_init()` in `custom_func.c` initializes hardware; `loop()` handles subsequent foreground work.

| Location | Responsibility | Common changes |
| --- | --- | --- |
| `custom_func.c` | Initialization order, foreground protocol handling, App tasks and text Log | Add App initialization and periodic tasks |
| `hal/can` | CAN profile、pin／clock binding、RX queue、TX completion | CAN port, timing and board configuration |
| `hal/device` | MCU / peripheral and board API | UART, timer, GPIO and board porting |
| `hal/image` | Metadata profile / parser, image, CRC and handoff API | Image contracts and architecture-specific validation |
| `hal/flash` | FCL, Flash geometry and erase / write adapter | Target Flash geometry and RAM execution layout |
| `hal/isp` | CAN or serial update / Transfer engine | Communication state, packets, staging and retransmission |
| Configuration header in the project root | App release, MCU / Flash, interface, IRQ and RAM handoff | Editable inputs for corresponding contracts |
| `src`／`generated_projection` | SC originals and project-controlled outputs | SC configuration<br>Generated files are maintained by the build flow |

- Each project retains the directories it actually uses.
- Vendor Flash library files retain their existing structure.
- English source comments explain API boundaries and key conditions.
- For full App editing steps, see [App configuration and IRQ](app-development.html#rh850-app-editing).


```mermaid
flowchart LR
    MAIN["Project main / startup"] --> INIT["custom_func.c<br/>hardware_init"]
    MAIN --> LOOP["custom_func.c<br/>loop"]
    INIT --> HAL["This project's HAL APIs"]
    LOOP --> HAL
    HEAD["This project's C configuration header"] --> BUILD["CS+ pre / post build"]
    BUILD --> OUT["identity / vectors / BIN / HTML"]
```



- SC originals and custom entry points are maintained separately: configure peripherals in SC, generate code, then use the project's controlled projection and source registration.
- `main.c` / startup adapter connects `hardware_init()` and `loop()`.
- Add App functionality in `custom_func.c` without adding a second main.


<a id="guide-porting-7"></a>

#### Code Flash erase/programming: ROM storage and RAM execution

<a id="rh850-flash-ram"></a>



##### Flash library and RAM execution

Boot uses RH850 FCL internal-handler mode.
`Device_FlashInit()` runs `R_FCL_Init()`, `R_FCL_CopySections()` and `R_FCL_CMD_PREPARE_ENV` in order, then reads back and checks Flash block count and boundaries.
Code sections and the call chain must satisfy FCL RAM execution requirements; the transport interface does not call the library directly.

| Stage | Corresponding code / action | Checks |
| --- | --- | --- |
| Setting | Project-registered `fcl_descriptor.c` and FCL configuration | MCU, clock, workspace and library mode |
| Establish execution environment | The `hal/flash/device_flash.c`'s `Device_FlashInit()` | RAM address, successful copy, PREPARE_ENV and geometry |
| Erase | `Device_FlashErase()` | Completed initialization, App block boundaries and Boot protection |
| Write | `Device_FlashWritePage()` | 256-byte page alignment, buffer alignment and App range |
| Read / validate | Image and RAM reader API in `hal/image` | Metadata, full CRC, entry and IRQ destinations |
| Post-build checks | `tools/device_build.ps1` and related guard | Actual linker map, RAM copy extent and constrained execution chain |

CAN 64-byte update blocks accumulate in RAM and are written only when a full 256-byte Flash page is ready.
The last partial page is padded with FF. Block ACK, physical page write and END full image validation represent different stages.

```mermaid
flowchart TD
    INIT["FCL Init / CopySections / PREPARE_ENV"] --> GEOM{"Flash geometry matches the project?"}
    GEOM -- No --> BLOCK["Retain diagnostics and reject erase / write"]
    GEOM -- Yes --> STAGE["Validate update contract and accumulate RAM page"]
    STAGE --> RANGE{"App range and alignment valid?"}
    RANGE -- No --> BLOCK
    RANGE -- Yes --> FLASH["Execute FCL RAM erase / write chain with IRQ masked"]
    FLASH --> VERIFY["Full image / CRC / entry / IRQ checks"]
    VERIFY --> REPLY["Handoff or reset after successful reply transmission completes"]
```

- The RAM reader handles possibly blank or interrupted-update Flash data, temporarily applying data ECC control through the existing API and then restoring settings.
- This is the image data read flow.
- Validate electrical timing, ECC fault and interrupt / power-loss behavior separately under board conditions.




<a id="guide-porting-8"></a>

#### Image CRC32 and hardware CRC

| Item | Project specification / selection rationale |
| --- | --- |
| Full image CRC | CRC32/ISO-HDLC，reflected polynomial EDB88320h，initial／final XOR FFFFFFFFh |
| Calculation range | App BIN excluding trailing 4bytes<br>Includes entry, Metadata, exception / INTBP, code and padding |
| Software backend | `Device_Crc32Update()` / `Device_Crc32()` in `hal/image/device_image.c` |
| Flash reads | A safe read callback supplies RAM data<br>The CRC algorithm does not directly depend on CAN, FCL or peripheral registers |
| Purpose of software CRC | The PC packager and each MCU use identical input, byte order and check vector for comparison byte by byte |
| Replacing with a hardware backend | Check poly, reflection, seed, final XOR, feeding order and remainder handling, then compare identical vectors and actual BIN |

- The standard check string `123456789` yields `CBF43926h`.
- Changing the CRC backend can preserve the same image format.
- The platform API still owns Code Flash ECC and RAM execution requirements.
- For the algorithm and full address range, see [CRC reference](reference.html#rh850-crc-reference).


<a id="guide-porting-9"></a>

### 4. Fixed vector interface

| Item | RH850 App specification |
| --- | --- |
| App entry | Jump entry at 10000h |
| Exception table | EBASE=10200h, 32 slots of 16-byte each |
| EIINT table | INTBP=10400h, 512 handler addresses of 4-byte each |
| Mapping input | `app_irq_handlers.h`; numbers are EIINT channel index values |
| At handoff | Boot masks IRQ, stops peripherals, sets App EBASE / INTBP and PSW.EBV, then enters App startup |
| During App IRQ | table reference uses the App table directly<br>CC-RH ISR returns with EIRET |

- For full ISR and mapping addition steps, see [App Vector Table](app-development.html#rh850-app-editing).
- Table location and size are fixed.
- Boot / App link and validate destinations independently.


<a id="guide-porting-10"></a>

### 5. Configuration files and builds

| Type | Editable inputs | Build checks |
| --- | --- | --- |
| App identity／IRQ | `app_image_config.h`／`app_irq_handlers.h` | pre-build generates identity / 512-entry table |
| MCU／Flash／ISP | `image_metadata_config.h` and interface configuration header | Both image contracts, linker, actual timing / pin |
| RAM／Flash API | `hal/device`／`hal/image`／`hal/flash` | ECC, FCL copy extent, Flash geometry and constrained call chain |
| User flow | `custom_func.c` | source registration, linked entry and initialization order |

- Open the selected project's `.mtpj` in CS+ and run **Build/Rebuild**.
- CS+ automatically executes the project's existing pre/post-build hooks.
- The optional command-line entry is described in [CS+ builds and optional command line](app-development.html#rh850-build-products).
- Each run builds only the selected project.
- App-only needs no Boot checkout and does not rebuild or modify Boot outputs.


<a id="guide-porting-11"></a>

### 6. Initial installation and subsequent updates

1. Prepare Boot and App according to board MCU, clock and project contracts<br>Retain addressed files recognized by the programmer / CS+.
2. Install Boot with `boot0000_FFFF.hex`<br>Install App directly with `flash_app_variable_CRC.hex`; check each programming range.
3. For ISP App updates, load that App's `*_update.bin` in the Tool<br>Enter Boot according to discovery results, then update.
4. After completion, check END, App confirmation, live identity and independent Log<br>The Tool retains reports.

Output differences are maintained in [Building and using outputs](app-development.html#rh850-build-products); for operation steps, see [Tool entry points](tool-guides.html).

<a id="guide-porting-12"></a>

### 7. Startup and update workflow

Boot checks the image and vectors at every startup, also checks Metadata / policy before update, and proceeds to handoff only after the complete reply is transmitted.
States and branches are maintained in [Boot startup and update](can-device.html#rh850-boot-flow); for Flash accumulation, see [Update blocks and Flash handoff](can-fd-device.html#rh850-can-page-flow).

<a id="guide-porting-13"></a>

### 8. App changes and validation

#### Platform porting checks



| Change | Items to check together |
| --- | --- |
| MCU / Flash capacity | device header, FCL support, block geometry and RAM / ECC ranges |
| Boot size / App start | Both projects' image contract, entry, EBASE / INTBP, linker, packaging and Tool contract |
| IRQ mapping | Hardware EIINT index, global ISR, SC, table generation and actual destinations |
| CAN port / rate | pins / transceiver, driver timing, resource allocation, Boot / App metadata and Tool |
| UART／I2C／Xmodem | Independent data interface, Log, rate / address, IRQ and action after complete reply |

Use an App-only build for App functionality, version and established IRQ mapping changes.
For cross-image configuration changes, update and check the paired installed Boot and App separately.
<!-- RH850_PORTING_CHAPTER_END -->

---

[Previous: shared serial ISP engineering and protocol contracts](serial-device.html) · [Guide home](index.html) · [Next: Flash, Metadata, and CAN packet references](reference.html)
