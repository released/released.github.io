[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot/App porting and Flash

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

**Integrate an application:** [Step-by-step integration from project selection to first update](porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RA6M3](porting.html#boot-partition-resize)

**Find by symptom:** [Connection/transaction errors](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Unconfirmed Enter Boot](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [Warning after update](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Porting starting point](#porting-start)
- [Flash and RAM execution](#flash-ram)
- [Startup and application entry](#startup-porting)

<a id="porting-start"></a>

## Porting starting path

[Integrate an application from the paired example](#project-integration-walkthrough)

[Boot Flash partition resize examples](#boot-partition-resize)

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](experiments.html).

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
| RA6M3 | [UART](#porting-profile-ra6m3-uart)／[I2C](#porting-profile-ra6m3-i2c)／[Xmodem](#porting-profile-ra6m3-xmodem) |

Use the project names, initialization and foreground services from the selected interface table. The eight steps apply to every interface. Refer to that same table for actual functions, IRQ and image settings.

### Steps and acceptance checkpoints

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Check the exact MCU, board, data interface and independent Log<br>Import each project in e² studio through File → Import → Existing Projects into Workspace and check FSP 6.7.0 | Boot and App belong to the same MCU/interface<br>Preserve the original pair and recovery image |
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
| `src/custom_func.c` | Keep the services listed for the selected interface in `hardware_init()` and `loop()`<br>See [interface pairs](#profile-porting-paths) for actual initialization and foreground functions | Keep original initialization/error handling<br>Add bounded application work after existing service |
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

[Actual functions, retained RAM and complete-reply conditions](app-development.html#app-enter-boot) own this mechanism. Check INFO → ENTER → Boot INFO once before performing Flash updates during integration.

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

<a id="porting-profile-ra6m3-i2c"></a>

### RA6M3 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_I2C`<br>`Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `Sample_Project_RA6M3_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](app-development.html#enter-profile-ra6m3-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-ra6m3-uart"></a>

### RA6M3 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_UART`<br>`Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `Sample_Project_RA6M3_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](app-development.html#enter-profile-ra6m3-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-ra6m3-xmodem"></a>

### RA6M3 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem`<br>`Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `Sample_Project_RA6M3_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x10000` / `0x1E8000` / `0x1F8000` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-resize)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Local edit owners | `src/hal/image/ra6m3_image_layout.h`、`image_metadata_profile.c`<br>`scripts/prepare_linker.ps1`、`scripts/package_image.ps1`、`scripts/verify_boot_startup.ps1` |
| Partition constraints | Coordinate physical erase-block counts in `src/hal/flash/ra6m3_flash.c` with linker/VTOR<br>Tool currently fixes the A3V1 contract at 64 KiB; 32/128 KiB needs a coordinated PC profile |
| Retained App service | `src/custom_func.c`: `Ra6m3BoardInit()`, `IspProjectInit()`<br>`loop()`: `IspProjectPoll()`<br>[Actual ENTER, reply and reset path](app-development.html#enter-profile-ra6m3-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## Resize the Boot Flash partition

- The parameters below use UART reference-project names.
- For another interface, replace project names in subsequent steps with the [selected Boot/App pair](#profile-porting-paths)<br>Use that interface table's generator and IRQ settings.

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

See [partition-change acceptance](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks). Also check the initial four-block erase in the 32-KiB example and continuous writes on both sides of `0x10000`.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain; the Boot adapter checks ranges and ordering.
- START validates/opens the session. Each 32-KiB App block is erased on its first WRITE.
- The page writer combines ordered 4-byte input into 128 bytes and pads the final partial page with FF.
- Flash failure latches the session without replaying a possibly executed write.
- The busy-time SCI/IIC/GPT code, callbacks, relevant constants and helper functions must execute from RAM.
- Retain at least 12 initialized bytes after SRAM-executed code and inspect the actual ELF.
- [Fixed regions and tail protection](reference.html#ra6m3-memory-map).

<a id="startup-porting"></a>

## Startup and application entry

- Preserve FSP startup, warm-start, clock and reset-source logic.
- Use the BSP soft-reset clock setting without skipping required initialization through `BSP_CFG_SKIP_INIT`.
- Exclude the RAM cookie from stack/BSS/data initialization and validate its reset source.
- Retain `hardware_init()`, `loop()`, `tmr_1ms_IRQ()` and `SendChar()`.
- Timer ISR counts and raises flags; foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pin assignments, IRQ binding and the linker.
- Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](architecture.html#boot-app-handoff).

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
