[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Addresses, HAL entry points, FCL RAM execution, startup and image handoff.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

**Integrate an application:** [Step-by-step integration from project selection to first update](porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RH850/F1KM-S1](porting.html#boot-partition-resize)

**Custom protocol: Flash/IDE only：** [RH850/F1KM-S1](porting.html#flash-only-rh850)

**Find by symptom:** [Connection/transaction errors](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Unconfirmed Enter Boot](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [Warning after update](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

| Chapter / specification | This page | Corresponding section |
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

[Integrate an application from the paired example](#project-integration-walkthrough)

[Boot Flash partition resize examples](#boot-partition-resize)

1. Select Boot / App / Transfer from [RH850 MCU / interface examples](examples.html#device-upgrade-paths), then check [Board wiring](examples.html#example-wiring) first.
2. Use [Shared change scope and minimum integration order](../slide_boot_loader_for_RL78/porting.html#porting-start) to choose App functionality, communication settings or new-board scope<br>That sequence is maintained in the RL78 chapter.
3. Replace platform-specific portions with the RH850 contracts below, then build and validate using this chapter.

| RH850 platform item | Implementation to check | Chapter entry |
| --- | --- | --- |
| Clock／pin | R7F701684, X1 16 MHz / CPU 120 MHz and actual interface / independent Log routing | [Projects and wiring](examples.html#example-wiring) |
| Flash／RAM | 64 KiB Boot for this family<br>FCL copy / prepare and required RAM regions must be checked for the target device | [Flash / RAM layout](#guide-porting-3) |
| Startup／IRQ | R8V1, EBASE / INTBP, 512-entry IRQ table<br>ECC initialization skips 16-byte retention RAM | [Startup and IRQ](#guide-porting-5) |
| Pairing and outputs | Actual metadata, entry / IRQ / CRC and App update BIN<br>App-only build preserves paired Boot | [Configuration and build](#guide-porting-10) |

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="project-integration-walkthrough"></a>

## Integrate an application from the paired example

[Select projects and retained programs by MCU/interface](#profile-porting-paths)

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
| RH850 | [CAN](#porting-profile-rh850-can)／[CAN FD](#porting-profile-rh850-can-fd)／[UART](#porting-profile-rh850-uart)／[I2C](#porting-profile-rh850-i2c)／[Xmodem](#porting-profile-rh850-xmodem) |

Use the project names, initialization and foreground services from the selected interface table. The eight steps apply to every interface. Refer to that same table for actual functions, IRQ and image settings.

### Steps and acceptance checkpoints

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Check the exact MCU, board, data interface and independent Log<br>Open each `.mtpj` in CS+ with CC-RH | Boot and App belong to the same MCU/interface<br>Preserve the original pair and recovery image |
| 2. Establish the original example | Wire data and Log through the [wiring entry](examples.html#example-wiring)<br>Check Transfer first, then install original Boot and update original App | Original App starts, answers INFO and enters Boot<br>Follow the [Tool workflow](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) |
| 3. Add application functions | Add application C/H files and dependent sources to App<br>Merge application initialization/work into existing `hardware_init()`/`loop()` | Keep the original partition/hardware first<br>Do not add a second main, startup, vector or retarget implementation |
| 4. Retain ISP service | Retain initialization, command parsing and reply completion from the selected interface table’s retained App services<br>Allow command and reply processing on each foreground iteration | App continues answering INFO/metadata and Enter Boot works<br>Split blocking work into bounded stages or flags |
| 5. Adapt the board and IRQ | Change clock, pin, timer, data and Log peripherals through this project's vendor inputs<br>After generation, check actual callback/IRQ and handwritten adapters | Initialized clocks, data pins and metadata link settings agree<br>Timer ISR counts/raises flags, with work in the foreground |
| 6. Create the App image | Set version/policy in `app_image_config.h` and configure IRQ by the platform table<br>Partition edits coordinate Boot/App through the [model examples](#boot-partition-resize) | After IDE Rebuild, check map/ELF or MOT, metadata, full vectors and CRC32<br>Use the newly generated update BIN |
| 7. Install and update | If the contract changes, install new Boot with a programmer first<br>For a running App, Discover, Enter Boot and confirm before updating App | live Boot and BIN agree on MCU, interface, partition and ABI<br>Wait for APP_READY and complete installed metadata confirmation |
| 8. Accept and recover | Follow [partition/update acceptance](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks)<br>Record application functions, cold start, return to Boot and protected ranges | Oversized/mismatched images reject and Boot remains recoverable<br>Save reports on unknown outcomes without automatic erase/END replay |

For ordinary App changes on the same part/board, step 5 can retain checked settings. When replacing the MCU/board, a blinking GPIO does not validate the Flash library, RAM/IRQ handoff or update configuration.

### Programs retained in App

| Location | Retain | Adding application work |
| --- | --- | --- |
| `custom_func.c` | Keep the services listed for the selected interface in `hardware_init()` and `loop()`<br>See [interface pairs](#profile-porting-paths) for actual initialization and foreground functions | Keep original initialization/error handling<br>Add bounded application work after existing service |
| `hal/isp`、`hal/image` | Reception, parser, state, INFO/ENTER, metadata and reply-completion gates | Keep the selected interface implementation<br>Copying a poll call alone is insufficient |
| `hal/device`, generated peripherals | Selected data interface, timer, reset, IRQ and platform handoff | Change this platform adapter when hardware changes<br>Check actual generated/handwritten source bindings |
| image／handoff header、linker／startup | Flash/RAM, entry, metadata, IRQ and retained requests | Keep the original contract for ordinary App work<br>Coordinate the full change for capacity/platform edits |

- `custom_func.c` already owns `hardware_init()`/`loop()`. If the application has functions with the same names, merge its application work while preserving sample initialization, command service and return handling.
- Keep the selected interface's parser, protocol, runtime, driver, timer, metadata and handoff sources, together with project-local include/pre/post-build bindings.
- Boot is the owner of Flash erase/program. App keeps its existing query/ENTER path rather than importing the entire Boot main/Flash update flow into App.
- `boot_app_handoff.h` or the platform handoff settings, linker, startup, stack and initialization ranges share the same retained-RAM contract.
- Add ordinary App IRQ within the existing complete dispatch contract. Changes to table structure, partition or handoff-semantic changes also update Boot and validators.

### Why App can return to Boot

**App must retain command service.** Tool cannot send an arbitrary running program without ISP service back to Boot. The samples already integrate command handling, reply confirmation, retained return requests and reset.

The full sequence is ENTER reception, validation/reply preparation, complete-reply confirmation, retained RAM request, MCU reset and Boot consumption/stay. It is not simply an App call to a fixed Boot address.

[Actual functions, retained RAM and complete-reply conditions](architecture.html#app-enter-boot) own this mechanism. Check INFO → ENTER → Boot INFO once before performing Flash updates during integration.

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
<a id="profile-porting-paths"></a>

## Complete integration for the selected MCU and interface

Select the actual interface below, then follow the [eight integration steps](#project-integration-walkthrough). Steps 1, 4, 5 and 6 use this interface's projects, services, IRQ and packaging settings.

- Open the listed Boot/App in the IDE, establish the default pair, then add application work.
- Coordinate the selected Boot/App headers, generators, linker, Flash guards and packaging for partition changes. Ordinary App work preserves the paired Boot.
- Transfer uses its own programmer HEX. It neither accepts an App update BIN nor moves with the Boot/App partition.
- Build in CS+ or e² studio. The listed `.ps1` files are local project build hooks, normally invoked through the IDE.

<a id="porting-profile-rh850-can"></a>

### RH850/F1KM-S1 / CAN

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_Boot_loader_CAN`<br>`Sample_Project_RH850_S1_Boot_loader_CAN_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_CAN_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0xF0000` / `0x100000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `image_metadata_config.h`, `.mtpj`, `hal/device/device_cpu.asm`, `tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` and `hal/flash/device_flash.c` check physical blocks |
| Partition constraints | Move EBASE at `B+0x200`, INTBP at `B+0x400` and code at `B+0x1000` together<br>For 32 KiB, check [actual Boot usage](architecture.html#boot-flash-usage) and spare; reduce/rearrange and revalidate when the limit is exceeded |
| Retained App service | `hardware_init()`: `RuntimeStart()`, `Device_CanInit()`<br>`loop()`: `Device_CanRead()` and control-command processing<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-rh850-can) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](can-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/can-update.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-rh850-can-fd"></a>

### RH850/F1KM-S1 / CAN FD

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_Boot_loader_CAN_FD`<br>`Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_CAN_FD_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0xF0000` / `0x100000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `image_metadata_config.h`, `.mtpj`, `hal/device/device_cpu.asm`, `tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` and `hal/flash/device_flash.c` check physical blocks |
| Partition constraints | Move EBASE at `B+0x200`, INTBP at `B+0x400` and code at `B+0x1000` together<br>For 32 KiB, check [actual Boot usage](architecture.html#boot-flash-usage) and spare; reduce/rearrange and revalidate when the limit is exceeded |
| Retained App service | `hardware_init()`: `RuntimeStart()`, `Device_CanInit()`<br>`loop()`: `Device_CanRead()` and control-command processing<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-rh850-can-fd) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](can-fd-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/can-fd.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-rh850-uart"></a>

### RH850/F1KM-S1 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_UART`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0xF0000` / `0x100000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `image_metadata_config.h`, `.mtpj`, `hal/device/device_cpu.asm`, `tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` and `hal/flash/device_flash.c` check physical blocks |
| Partition constraints | Move EBASE at `B+0x200`, INTBP at `B+0x400` and code at `B+0x1000` together<br>For 32 KiB, check [actual Boot usage](architecture.html#boot-flash-usage) and spare; reduce/rearrange and revalidate when the limit is exceeded |
| Retained App service | `hardware_init()`: `RuntimeStart()`<br>`loop()`: `RuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-rh850-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-rh850-i2c"></a>

### RH850/F1KM-S1 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_I2C`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0xF0000` / `0x100000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `image_metadata_config.h`, `.mtpj`, `hal/device/device_cpu.asm`, `tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` and `hal/flash/device_flash.c` check physical blocks |
| Partition constraints | Move EBASE at `B+0x200`, INTBP at `B+0x400` and code at `B+0x1000` together<br>For 32 KiB, check [actual Boot usage](architecture.html#boot-flash-usage) and spare; reduce/rearrange and revalidate when the limit is exceeded |
| Retained App service | `hardware_init()`: `RuntimeStart()`<br>`loop()`: `RuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-rh850-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-rh850-xmodem"></a>

### RH850/F1KM-S1 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RH850_S1_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0xF0000` / `0x100000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `image_metadata_config.h`, `.mtpj`, `hal/device/device_cpu.asm`, `tools/device_build.ps1`<br>`hal/flash/flash_geometry.c` and `hal/flash/device_flash.c` check physical blocks |
| Partition constraints | Move EBASE at `B+0x200`, INTBP at `B+0x400` and code at `B+0x1000` together<br>For 32 KiB, check [actual Boot usage](architecture.html#boot-flash-usage) and spare; reduce/rearrange and revalidate when the limit is exceeded |
| Retained App service | `hardware_init()`: `RuntimeStart()`<br>`loop()`: `RuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-rh850-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## Resize the Boot Flash partition

- The parameters below use UART reference-project names.
- For another interface, replace project names in subsequent steps with the [selected Boot/App pair](#profile-porting-paths)<br>Use that interface table's generator and IRQ settings.

This example uses `Sample_Project_RH850_S1_ISP_Boot_loader_UART` and its `_app` on R7F701684. CAN/CAN FD/I2C/Xmodem check the same contracts through their own project names and build tools.

- The current Boot reservation is 64 KiB and App starts at `0x10000`.
- The 32/128 KiB layouts are porting designs. They do not establish successful compilation or board acceptance for either layout.
- A partition change requires rebuilding and reinstalling Boot before using a compatible App. An App update does not rewrite the Boot partition.
- Current UART Boot has an address span of 33,592 bytes and cannot fit 32 KiB. With 512-byte spare retained, the new image must occupy at most 32,256 bytes. Reduce the image or reorganize placement and validate before programming, as changing values alone is insufficient.
- [Current Boot usage by interface](architecture.html#boot-flash-usage) lists both load bytes and address span. A smaller load count alone does not establish that gaps and spare fit the partition.

### Files and configuration

| File | Role | Required changes |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`, `IMAGE_APPLICATION_CAPACITY`, `IMAGE_RESERVED_SIZE`<br>Keep the device Flash size and relative IRQ offsets |
| `LinkOptionStart-0` in App `.mtpj` | App | Addresses for `APP_ENTRY`, `APP_METADATA.const`, `RESET`, `EIINTTBL.const` and code |
| `hal/device/device_cpu.asm` | Boot/App local copies | Absolute App entry, EBASE and INTBP addresses in `Device_JumpAsm` |
| `tools/device_build.ps1` | Serial Boot/App | post-build `$low`, `$code`, `$table` and Metadata addresses<br>Boot limit/spare guard, output length and HEX name |
| `hal/flash/flash_geometry.c`、`flash_geometry.h` | Boot | Physical block indices, whole-device block count and logical erase mapping |
| `hal/flash/device_flash.c` | Boot | Boundary query in `Device_FlashInit` and count in `Device_FlashErase`<br>Keep FCL RAM copy and error checks |
| `generate_test_bins.ps1`, `app_build_report` producers | App | New capacity limit and each image's metadata size/CRC32 and report |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | R8V1 validates vectors using App-relative offsets<br>BIN and live Boot still require identical partitions |

CAN/CAN FD build entries may use `tools/device_common.ps1`, `prepare_projects.ps1` and `package_images.ps1`. Follow the selected project's `.mtpj` pre/post-build commands to the actual owner rather than applying serial script names to other projects.

### Two partition examples

The App limit for this 1-MiB device example is `0x100000`. Do not subtract the RL78 or RA6 protected-tail size. `IMAGE_RESERVED_SIZE` is the Boot reservation.

| Item | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot range | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| App start/Boot reservation | `0x8000` | `0x20000` |
| Complete App capacity | `0xF8000`，1,015,808 bytes／992 KiB | `0xE0000`，917,504 bytes／896 KiB |
| Metadata／EBASE | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| INTBP/code start | `0x8400`／`0x9000` | `0x20400`／`0x21000` |
| Boot high-address guard | `< 0x7E00`, 512 bytes spare | `< 0x1FE00`, 512 bytes spare |
| Suggested installation HEX range name | `boot0000_7FFF.hex` | `boot0000_1FFFF.hex` |

32 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x00008000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000F8000UL)
#define IMAGE_RESERVED_SIZE (0x00008000UL)
```

128 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x00020000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000E0000UL)
#define IMAGE_RESERVED_SIZE (0x00020000UL)
```

Keep the relative contract: `IMAGE_APP_EXCEPTION_OFFSET=0x200`, `IMAGE_APP_IRQ_OFFSET=0x400`, the 512-entry table and `IMAGE_APP_CODE_OFFSET=0x1000`. RAM cookie, FCL RAM, ECC/monitor RAM protection do not move with Boot capacity.

### Physical blocks and boundary queries

Device blocks 0–7 are 8 KiB each, followed by 32 KiB blocks. The 1 MiB Code Flash has 38 physical blocks. The new App capacity must not determine the whole-device block count.

| Item | Boot 32 KiB | Current 64 KiB | Boot 128 KiB |
| --- | --- | --- | --- |
| First App physical block | `4` | `8` | `10` |
| Last Boot physical block | `3` | `7` | `9` |
| Physical count for the first 32-KiB logical erase | `4`，block 4–7 | `1` | `1` |

- Current `Device_FlashBlockAllowed` uses `8 + (address - IMAGE_APPLICATION_START) / 0x8000`. This is tied to the current start and cannot be reused unchanged for either new example.
- Map from the absolute device region: `address < 0x10000` uses `address / 0x2000`; otherwise use `8 + (address - 0x10000) / 0x8000`.
- When keeping `IMAGE_ERASE_BLOCK_SIZE=0x8000` as the logical unit, `0x8000–0xFFFF` maps to four 8-KiB blocks. One 32-KiB block per logical unit starts at `0x10000`.
- Current `Device_FlashInit` queries block `7` and requires its end to equal App start minus one. The new examples query block `3`/`9`, retaining the query and equality check.
- `DEVICE_FLASH_BLOCK_COUNT` must remain the actual device count `38`, rather than continuing to use `8 + AppCapacity / 0x8000`.

### IDE changes, rebuild and installation

1. Preserve the original Boot/App pair and recovery image. Create a porting pair for the same MCU/interface, choose the partition above and check actual Boot ROM with at least 512-byte spare.
2. Synchronize `image_metadata_config.h` in both projects. Move the five App linker Flash entries while retaining existing RAM, FCL, reader and cookie regions.
3. Update the three absolute addresses in `Device_JumpAsm`. Check entry, EBASE and INTBP through the map and disassembly, not the header alone.
4. Update FCL geometry, whole-device block count, Boot boundary query and physical erase count per logical range. Preserve every failure return and RAM execution condition.
5. Update post-build address constants, the Boot 512-byte guard, padded length, HEX output name and App test BIN limit. Regenerate Metadata, vectors and CRC32 from the actual headers.
6. Rebuild the selected Boot and App separately in CS+. Check MOT/HEX/map, all 512-entry IRQ destinations and reports. App-only build must preserve the new paired Boot.
7. Reinstall the new Boot with a suitable programmer, then use Tool Discover to check its new partition and App BIN. Current R8V1 PC vector checks are relative; live/BIN pairing and capacity checks remain required.

See [partition-change acceptance](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks). For the 32-KiB example, also test the transition from blocks 4–7 to block 8. For 128-KiB Boot, verify App updates cannot erase blocks 0–9.

---

<!-- BOOT_PARTITION_RESIZE_END -->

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

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF (Traditional Chinese)](FLASH_LIBRARY_WORKSHOP_RH850_zh-Hant.pdf) · [PDF (English)](FLASH_LIBRARY_WORKSHOP_RH850_en.pdf)
<!-- FLASH_WORKSHOP_DOWNLOADS_END -->

<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="flash-library-workshop"></a>

## Custom protocol: Flash library and IDE walkthrough

This path covers Renesas Boot/App projects, Flash library integration and handoff for a design with an existing custom Host and production protocol.

- The example Metadata, ISP Tool, INFO, ENTER and update packets are not prerequisites.
- The retained platform mechanisms are CPU startup, Flash drivers, RAM execution, interrupts and handoff.
- Addresses below retain the current serial examples' conservative partitions. Unused Metadata/descriptor areas can contain `0xFF`; those fields do not authorize startup.
- These are project-creation and design examples. Existing board results do not establish acceptance of a new project, custom protocol or partition.

### Reading order and deliverables

1. Complete the common workflow, then follow the selected model's IDE, library and handoff steps below.
2. Create independent `Boot` and `App` projects and a shared `boot_layout.h` contract.
3. Complete Flash and handoff before connecting the custom protocol adapter.
4. Produce the Boot installation HEX/MOT/ELF, the App installation image and a raw BIN for a fixed range.
5. Validate on the selected board and Host in the acceptance order at the end of this section.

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
5. For a partition change, complete the [partition changes and limits](#boot-partition-resize) before continuing.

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

<a id="flash-only-rh850"></a>

### RH850/F1KM-S1: CS+, FCL and handoff steps

[Complete the common workflow and acceptance setup first](#flash-library-workshop)

This path uses `R7F701684`, CPU `120 MHz`, Code Flash `1 MiB` and the current EVM. Other F1KM parts require their own capacity/block table.

#### 1. Create CS+ Boot/App projects

1. Select `File → New → Create New Project` for separate Boot and App projects, using `RH850`, `CC-RH` and device `R7F701684`.
2. Configure board clocks: external `16 MHz`, CPU `120 MHz`. Establish GPIO/timer/independent Log before Flash integration; the data peripheral is not a Flash initialization prerequisite.
3. Use `Add → Add Files` for this project's vendor startup, generated clock/system code, library, assembly adapter and required reset/IRQ helpers. Register only one reset and interrupt-table implementation.
4. Keep Boot reset at `0` and all Boot load addresses below `0x10000`. App entry is `0x10000`, exception table `0x10200`, complete INTBP table `0x10400`, ordinary code `0x11000`.
5. In compiler Property linker sections, compare the `.mtpj` files in the [Boot project](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART) and [App project](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app), preserving section names and CPU ABI.
6. The custom-protocol project excludes Metadata/descriptor sources and example packaging hooks. Preserve entry, exception/IRQ space and unused holes, then package with the common raw BIN workflow.

#### 2. Add FCL and RAM placement

1. Add vendor source/header files from `FCL` and `FCL_user` and the local include paths, following the [FCL Type T01 manual](https://www.renesas.com/en/document/apn/rh850-code-flash-libraries).
2. Retain `R_FCL_NO_BFA_SWITCH` and `R_FCL_HANDLER_CALL_INTERNAL` in `FCL_user/fcl_cfg.h`. These select the F1KM path; do not substitute another device's FCU-copy options.
3. Set CPU frequency `120` and work RAM `0xFEDF8000` in `fcl_descriptor.h`. Place `FCL_RESERVED` there in the linker with size `0x7000`; exclude it from ordinary Boot/App RAM and stack.
4. In ordinary read mode, call `R_FCL_Init()` followed by `R_FCL_CopySections()` on success. With the current internal-handler mode, wrap `R_FCL_Execute()` with `FCLUser_Open()`/`FCLUser_Close()`.
5. Set the first request to `R_FCL_CMD_PREPARE_ENV` and require final status `R_FCL_OK`. Keep the request and data buffer valid in RAM, saving/masking IRQ state for the complete call.
6. Query `R_FCL_CMD_GET_BLOCK_CNT` and `R_FCL_CMD_GET_BLOCK_END_ADDR` to verify capacity and the first App block. After eight low-address `8 KiB` blocks, App uses `32 KiB` blocks.
7. For example, App address `0x10000` maps to erase index `8`, and `0x18000` to index `9`. request `R_FCL_CMD_ERASE` with count `1` means one block; `address / 0x8000` is not the index.
8. `R_FCL_CMD_WRITE` uses a destination address, count `1` and a four-byte-aligned RAM buffer for one `256`-byte page. Perform readback after page completion and read-mode restoration.
9. Use the [complete Flash adapter](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and geometry checks for range guards. Do not print Log, run Flash-resident ISRs or start another request during Flash busy time.

#### 3. IRQ, Boot-to-App and App-to-Boot

1. Retain the complete App `512`-entry IRQ table and exception table; unused entries point to a default handler. Add peripheral IRQ mapping from the selected device configuration.
2. Both Boot and App startup initialize required RAM ECC and preserve handoff at `0xFEDFFFF0`. Follow device ECC-safe handling before reading uninitialized Flash/RAM.
3. Boot validates the raw-image checksum, entry and complete vectors. After stopping data/timer activity and saving handoff, use `Device_JumpAsm()` from the [actual CPU assembly](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/device/device_cpu.asm).
4. This path executes DI, sets INTBP `0x10400`, EBASE `0x10200` and PSW state, executes `synci` and branches to `0x10000`. App startup establishes its stack, gp/ep and data/BSS.
5. After the custom return service sends its complete reply, App calls `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`. Retain this function and reset helper from current `custom_func.c`; the ISP parser is unnecessary.
6. Boot checks request/complement and reset cause, consumes the one-shot request and stays active. Cold startup does not trust residual RAM requests; an invalid App also keeps Boot active.

For RH850 raw image checksum/readback, retain `hal/device/device_read.c`: first copy the RAM reader with `Device_ReadPrepare()`, then use `Device_FlashRead()`. Preserve `RAM_READ` and `READ_RAM` sections and ECC save/restore to avoid exceptions when reading unprogrammed areas after an interrupted update.

If App origin changes, update assembly INTBP, EBASE, entry and the App linker together. A capacity change in a C header does not alter fixed branches.
<!-- FLASH_LIBRARY_WORKSHOP_END -->

---

[Previous: shared serial ISP engineering and protocol contracts](serial-device.html) · [Guide home](index.html) · [Next: Flash, Metadata, and CAN packet references](reference.html)
