[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Partitions, Boot installation, the debug monitor, Flash RAM execution, and CRC backends.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

**Integrate an application:** [Step-by-step integration from project selection to first update](porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RL78/F13](porting.html#boot-partition-f13) · [RL78/F24](porting.html#boot-partition-f24) · [RL78/G16](porting.html#boot-partition-g16) · [RL78/G22](porting.html#boot-partition-g22)

**Custom protocol: Flash/IDE only：** [RL78/F13](porting.html#flash-only-f13) · [RL78/F24](porting.html#flash-only-f24) · [RL78/G16](porting.html#flash-only-g16) · [RL78/G22](porting.html#flash-only-g22)

**Find by symptom:** [Connection/transaction errors](../slide_simple_renesas_isp_tool/status-and-reports.html#tool-error-guidance) · [Unconfirmed Enter Boot](../slide_simple_renesas_isp_tool/serial-isp.html#serial-app-update) · [Warning after update](../slide_simple_renesas_isp_tool/status-and-reports.html#update-completion)
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Porting starting path | [Read](#porting-start) | [RH850](../slide_boot_loader_for_RH850/porting.html#porting-start) |
| Basic examples and the CAN golden sample | [Read](#guide-porting-1) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-1) |
| 1. Project sources | [Read](#guide-porting-2) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-2) |
| 2. Flash and image layout | [Read](#guide-porting-3) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-3) |
| Key conditions: Boot installation and Flash trailing protection | [Read](#guide-porting-4) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-4) |
| 3. Startup, RAM, and interrupt handoff | [Read](#guide-porting-5) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-5) |
| User code entry and Generate Code | [Read](#guide-porting-6) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-6) |
| Code Flash erase/programming: ROM storage and RAM execution | [Read](#guide-porting-7) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-7) |
| Image CRC32 and hardware CRC | [Read](#guide-porting-8) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-8) |
| 4. Fixed vector interface | [Read](#guide-porting-9) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-9) |
| 5. Configuration files and builds | [Read](#guide-porting-10) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-10) |
| 6. Initial installation and subsequent updates | [Read](#guide-porting-11) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-11) |
| 7. Startup and update workflow | [Read](#guide-porting-12) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-12) |
| 8. App changes and validation | [Read](#guide-porting-13) | [RH850](../slide_boot_loader_for_RH850/porting.html#guide-porting-13) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RL78_PORTING_BEGIN -->
<a id="porting-start"></a>

## Porting starting path

[Integrate an application from the paired example](#project-integration-walkthrough)

[Boot Flash partition resize examples](#boot-partition-resize)

- The change scope determines the starting point.
- Each interface uses its own independent projects. Do not apply CAN-specific settings to serial projects.


| Change scope | Starting point | Related items to check |
| --- | --- | --- |
| Change only App functionality | Select a matching App from the [MCU/interface examples](examples.html#device-upgrade-paths); edit custom_func.c, app_image_config.h, and App IRQ settings | Rebuild the App within the existing image/IRQ contract; check the BIN and report<br>Leave the paired Boot unchanged |
| Change the interface, rate, or address | The selected Boot/App communication header, SC/driver, and metadata profile | Boot, App, and Tool settings agree<br>Retain an independent Log |
| Port to a new MCU/board or change partitions | Create independent Transfer, Boot, and App projects from the closest MCU/interface example | Recheck the Flash library, geometry, RAM, startup, IRQ, image packaging, and board behavior |

### Minimal integration sequence

1. Use the [example index](examples.html) to select the MCU, data interface, and role; check installation HEX, update BIN, and [wiring](examples.html#example-wiring).
2. Check the clock, pin, SC/driver, timer, and independent Log<br>Use the standalone Transfer to confirm the data channel.
3. Configure the Boot/App according to this chapter's Flash/RAM, startup, and vector descriptions, protecting the Boot, reserved RAM, and required trailing region.
4. Configure compatible contracts through [Metadata/IRQ](app-development.html), build, and inspect the actual HEX/BIN, CRC, and app_build_report.html.
5. Initially install the Boot with a programmer, then follow [Tool operation](../slide_simple_renesas_isp_tool/index.html#tool-interfaces) to update the matching App BIN.
6. Confirm the complete image, APP_READY, installed identity, and report<br>Assess cold startup, return to the Boot, and interrupted-update recovery against their own test results.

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
| F13 | [CAN](#porting-profile-f13-can)／[UART](#porting-profile-f13-uart)／[I2C](#porting-profile-f13-i2c)／[Xmodem](#porting-profile-f13-xmodem) |
| F24 | [CAN](#porting-profile-f24-can)／[CAN FD](#porting-profile-f24-can-fd)／[UART](#porting-profile-f24-uart)／[I2C](#porting-profile-f24-i2c)／[Xmodem](#porting-profile-f24-xmodem) |
| G16 | [UART](#porting-profile-g16-uart)／[I2C](#porting-profile-g16-i2c)／[Xmodem](#porting-profile-g16-xmodem) |
| G22 | [UART](#porting-profile-g22-uart)／[I2C](#porting-profile-g22-i2c)／[Xmodem](#porting-profile-g22-xmodem) |

Use the project names, initialization and foreground services from the selected interface table. The eight steps apply to every interface. Refer to that same table for actual functions, IRQ and image settings.

### Steps and acceptance checkpoints

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Check the exact MCU, board, data interface and independent Log<br>Open each `.mtpj` in CS+ with CC-RL | Boot and App belong to the same MCU/interface<br>Preserve the original pair and recovery image |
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

<a id="porting-profile-f13-can"></a>

### RL78/F13 / CAN

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F13_Boot_loader_CAN`<br>`RL78_F13_Boot_loader_CAN_app` |
| Standalone Transfer | `RL78_F13_CAN_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x1DC00` / `0x1FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Comparison table for 16/32 KiB | `B+0x3C` → `0x403C` / `0x803C`<br>`B` is the new App base<br>generator table base and timer/CAN slots must agree |
| Retained App service | `hardware_init()`: `CAN_AppInit()`<br>`loop()`: `CAN_BootRequestProcess()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f13-can) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](can-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/can-update.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f13-uart"></a>

### RL78/F13 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_UART`<br>`RL78_F13_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_F13_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x1DC00` / `0x1FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2080` → `0x4080` / `0x8080`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f13-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f13-i2c"></a>

### RL78/F13 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_I2C`<br>`RL78_F13_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_F13_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x1DC00` / `0x1FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2050` → `0x4050` / `0x8050`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f13-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f13-xmodem"></a>

### RL78/F13 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F13_ISP_Boot_loader_Xmodem`<br>`RL78_F13_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_F13_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x1DC00` / `0x1FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2080` → `0x4080` / `0x8080`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f13-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f24-can"></a>

### RL78/F24 / CAN

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F24_Boot_loader_CAN`<br>`RL78_F24_Boot_loader_CAN_app` |
| Standalone Transfer | `RL78_F24_CAN_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x3DC00` / `0x3FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `tools/prepare_projects.ps1`, `tools/device_common.ps1`, `tools/package_images.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Comparison table for 16/32 KiB | `B+0x5C` → `0x405C` / `0x805C`<br>`B` is the new App base<br>generator table base and timer/CAN slots must agree |
| Retained App service | `hardware_init()`: `Device_BoardInit()`, `Device_CanInit()`<br>`loop()`: `process_control()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f24-can) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](can-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/can-update.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f24-can-fd"></a>

### RL78/F24 / CAN FD

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F24_Boot_loader_CAN_FD`<br>`RL78_F24_Boot_loader_CAN_FD_app` |
| Standalone Transfer | `RL78_F24_CAN_FD_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x3DC00` / `0x3FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `tools/prepare_projects.ps1`, `tools/device_common.ps1`, `tools/package_images.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Comparison table for 16/32 KiB | `B+0x98` → `0x4098` / `0x8098`<br>`B` is the new App base<br>generator table base and timer/CAN slots must agree |
| FD IRQ details | `DEVICE_CAN_APP_SLOT` is generated from `B+0x4C*2`<br>The timer remains `B+0x2E*2`, separate from UART `0x2080` |
| Retained App service | `hardware_init()`: `Device_BoardInit()`, `Device_CanInit()`<br>`loop()`: `process_control()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f24-can-fd) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](can-fd-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/can-fd.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f24-uart"></a>

### RL78/F24 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_UART`<br>`RL78_F24_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_F24_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x3DC00` / `0x3FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `tools/prepare_projects.ps1`, `tools/device_common.ps1`, `tools/package_images.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2080` → `0x4080` / `0x8080`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f24-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f24-i2c"></a>

### RL78/F24 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_I2C`<br>`RL78_F24_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_F24_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x3DC00` / `0x3FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `tools/prepare_projects.ps1`, `tools/device_common.ps1`, `tools/package_images.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2050` → `0x4050` / `0x8050`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f24-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-f24-xmodem"></a>

### RL78/F24 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_F24_ISP_Boot_loader_Xmodem`<br>`RL78_F24_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_F24_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x3DC00` / `0x3FC00` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `tools/prepare_projects.ps1`, `tools/device_common.ps1`, `tools/package_images.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2080` → `0x4080` / `0x8080`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-f24-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g16-uart"></a>

### RL78/G16 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_UART`<br>`RL78_G16_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_G16_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x5C00` / `0x7C00` |
| Partition capacity limits | G16 has 32 KiB Flash; a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair; see [capacity and existing examples](#boot-partition-g16) |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2040`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g16-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g16-i2c"></a>

### RL78/G16 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_I2C`<br>`RL78_G16_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_G16_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x5C00` / `0x7C00` |
| Partition capacity limits | G16 has 32 KiB Flash; a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair; see [capacity and existing examples](#boot-partition-g16) |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2058`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g16-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g16-xmodem"></a>

### RL78/G16 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G16_ISP_Boot_loader_Xmodem`<br>`RL78_G16_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_G16_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0x5C00` / `0x7C00` |
| Partition capacity limits | G16 has 32 KiB Flash; a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair; see [capacity and existing examples](#boot-partition-g16) |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2040`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g16-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g22-uart"></a>

### RL78/G22 / UART

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_UART`<br>`RL78_G22_ISP_Boot_loader_UART_app` |
| Standalone Transfer | `RL78_G22_UART_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0xD800` / `0xF800` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x204C` → `0x404C` / `0x804C`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g22-uart) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](uart-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/uart.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g22-i2c"></a>

### RL78/G22 / I2C

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_I2C`<br>`RL78_G22_ISP_Boot_loader_I2C_app` |
| Standalone Transfer | `RL78_G22_I2C_Slave_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0xD800` / `0xF800` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x2054` → `0x4054` / `0x8054`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g22-i2c) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](i2c-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/i2c.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<a id="porting-profile-g22-xmodem"></a>

### RL78/G22 / Xmodem

| Item | Projects and settings for this interface |
| --- | --- |
| Boot／App | `RL78_G22_ISP_Boot_loader_Xmodem`<br>`RL78_G22_ISP_Boot_loader_Xmodem_app` |
| Standalone Transfer | `RL78_G22_Xmodem_Transfer` |
| Current App start/capacity/exclusive limit | `0x2000` / `0xD800` / `0xF800` |
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x204C` → `0x404C` / `0x804C`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g22-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## Resize the Boot Flash partition

- The parameters below use UART reference-project names.
- For another interface, replace project names in subsequent steps with the [selected Boot/App pair](#profile-porting-paths)<br>Use that interface table's generator and IRQ settings.

Boot reservation is a partition limit; actual usage comes from the linker map. A partition change affects the App start, vector dispatch, Metadata, erase/write protection and image packaging together. Changing a length alone is insufficient.

- The main example uses G22 UART Boot/App, moving from the current 8 KiB to 16/32 KiB.
- These two partitions are porting designs. They do not establish successful compilation or board acceptance.
- F13/F24/G16 use the same checking process, with capacity calculated for the actual part.
- Basic examples own their fixed partitions, manual table and checksum flows. Their filenames and values differ from the ISP Metadata projects in this section.

### Files and configuration

Paths are relative to the selected `RL78_G22_ISP_Boot_loader_UART` and its `_app` project. Each interface keeps its Boot/App pair consistent and generates its own outputs.

| File | Role | Required changes |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`, `IMAGE_APPLICATION_CAPACITY`, `IMAGE_RESERVED_SIZE`<br>Keep the physical Flash and erase size correct for the MCU |
| `generate_irq_contract.ps1` | F13/G16/G22 pairs | Current IRQ ABI check fixing the start at `0x2000`<br>App table base and Boot ISR comparison addresses in the dispatcher |
| `LinkOptionStart-0` in App `.mtpj` | App | Code starts at App base plus `0x200`<br>Update the split HEX output range |
| `ftable.inc`, `app_metadata.generated.asm` and Boot vector ASM | Generated files | Regenerate from configuration<br>Do not hand-edit files overwritten by the next build |
| `generate_update_image.ps1`、`generate_test_bins.ps1` | App | Input HEX/output names, capacity, Boot preservation paths and CRC32<br>Applying padding to an old App BIN does not create an image for the new partition |
| `verify_boot_budget.ps1`、`post_build.ps1` | Boot／App | New Boot limit with at least 512-byte spare<br>Keep ROM/RAM and packaging checks |
| `hal/device/user_def.h`、`hal/flash/device_flash.c` | Boot | Check the sources of `APP_FLASH_START`/`FLASH_UPDATE_MAX_SIZE`<br>Retain the MCU's library, erase unit and protected tail |
| F24：`tools/prepare_projects.ps1`、`device_common.ps1`、`package_images.ps1` | F24 pairs | These F24 owners generate table/metadata/images<br>Update the fixed 8-KiB guard, dispatcher and output ranges |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | Check that the IRQ ABI remains recognized<br>BIN and live Boot must use the same partition |

F13/F24 CAN and CAN FD tools with the same names may differ from the UART projects. Follow the selected `.mtpj` pre/post-build commands to the owner rather than sharing generated files across projects.

<a id="boot-partition-g22"></a>

### Two partition examples

This G22 has 64-KiB Code Flash and preserves the final complete 2-KiB erase block, `0xF800–0xFFFF`. App capacity is the protected-region start minus the App start, including vectors, Metadata, code, padding and the final four CRC32 bytes.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0000–0x3FFF` | `0x0000–0x7FFF` |
| App start/`IMAGE_RESERVED_SIZE` | `0x4000` | `0x8000` |
| `IMAGE_APPLICATION_CAPACITY` | `0xB800`，47,104 bytes／46 KiB | `0x7800`，30,720 bytes／30 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| Boot high-address guard | `< 0x3E00`, 512 bytes spare | `< 0x7E00`, 512 bytes spare |
| Suggested installation HEX range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |

16 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x04000UL)
#define IMAGE_APPLICATION_CAPACITY (0x0B800UL)
#define IMAGE_RESERVED_SIZE (0x04000UL)
```

32 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x08000UL)
#define IMAGE_APPLICATION_CAPACITY (0x07800UL)
#define IMAGE_RESERVED_SIZE (0x08000UL)
```

G22 `IMAGE_ERASE_BLOCK_SIZE` remains `0x800`. The Boot `IMAGE_RESERVED_SIZE` and the Flash protected-tail size represent different regions.

| Current UART example | Code Flash/protected tail | App capacity with 16-KiB Boot | App capacity with 32-KiB Boot |
| --- | --- | --- | --- |
| F13 | 128 KiB／1 KiB | 111 KiB | 95 KiB |
| F24 | 256 KiB／1 KiB | 239 KiB | 223 KiB |
| G16 | 32 KiB／1 KiB | 15 KiB | No valid App space; not applicable |
| G22 | 64 KiB／2 KiB | 46 KiB | 30 KiB |

This table is partition arithmetic, not a guarantee that the current Boot/App fits. For a second valid G16 layout, a 12-KiB Boot gives App start `0x3000`, capacity `0x4C00`/19 KiB, Metadata `0x3100` and code `0x3200`.

### IDE changes, rebuild and installation

1. Preserve the original pair and recovery image. Create a porting pair for the same MCU/interface. Confirm the complete App fits and actual Boot usage leaves at least 512 bytes spare.
2. Synchronize the three partition macros in both projects. Keep the complete 256-byte Metadata at `App+0x100`, code at `App+0x200` and the MCU's complete protected-tail erase block.
3. Update the IRQ generator's fixed App-at-`0x2000` restriction to validate the selected partition. Update every dispatcher absolute comparison instead of deleting checks. For example, G22 UART `0x204C` becomes `0x404C`/`0x804C` for the two layouts.
4. In CS+ linker settings, move the App code and split output range. Regenerate table/metadata/vector files and check jump targets/startup rather than editing generated files.
5. Update the Boot budget guard, packager, HEX names, paired Boot preservation list and test BIN limit. Scripts restricted to 8-KiB Boot need the corresponding range contract updated while preserving spare, RAM, CRC and IRQ checks.
6. Rebuild the selected Boot and App separately in CS+. Check map, vector disassembly, HEX addresses, metadata start/capacity and App BIN CRC32. App-only build must preserve the newly built Boot.
7. Reinstall the new Boot with a suitable programmer, then confirm the partition through Tool Discover. The new Boot accepts only compatible new App BINs. An App linked at the old `0x2000` cannot be reused directly.

Changing IRQ table structure, offset or dispatcher semantics requires defining and supporting the corresponding ABI. Changing the ABI constant alone does not generate vectors or bypass the Tool's known-ABI check.

<!-- MODEL_PARTITION_EXAMPLES_BEGIN -->
<a id="boot-partition-f13"></a>

### RL78/F13: step-by-step resize examples

The pair is `RL78_F13_ISP_Boot_loader_UART` and `RL78_F13_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App start/Boot reservation | `0x4000` | `0x8000` |
| Complete App capacity | `0x1BC00`，113,664 bytes／111 KiB | `0x17C00`，97,280 bytes／95 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR comparison address | `0x4080` | `0x8080` |
| High-address guard | `< 0x3E00` | `< 0x7E00` |
| Boot installation range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX split range | `0x4000–0x1FBFF` | `0x8000–0x1FBFF` |

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x1BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x17C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| Edit location | Changes and checks |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `generate_irq_contract.ps1` copies | Change the fixed `0x2000` check to validate the selected new base<br>Point the UART comparison and timer expression at the new table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_F13.asm` | Move the `.mtpj` code region to the table address<br>Generate table/metadata in pre-build rather than only editing `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Set the Boot limit to the new base minus 512 bytes<br>Update input HEX, Boot name/preservation paths and App capacity together |

#### IDE actions and expected results

1. Open `RL78_F13_ISP_Boot_loader_UART.mtpj` and `RL78_F13_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x1FC00–0x1FFFF` protected and outside writable App capacity.

<a id="boot-partition-f24"></a>

### RL78/F24: step-by-step resize examples

The pair is `RL78_F24_ISP_Boot_loader_UART` and `RL78_F24_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App start/Boot reservation | `0x4000` | `0x8000` |
| Complete App capacity | `0x3BC00`，244,736 bytes／239 KiB | `0x37C00`，228,352 bytes／223 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR comparison address | `0x4080` | `0x8080` |
| High-address guard | `< 0x3E00` | `< 0x7E00` |
| Boot installation range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX split range | `0x4000–0x3FBFF` | `0x8000–0x3FBFF` |

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x37C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| Edit location | Changes and checks |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `tools/prepare_projects.ps1` copies | Check the dispatcher uses the new table base<br>Move the UART comparison from `0x2080` to the new table value |
| Both `tools/package_images.ps1` copies | Update the fixed `8192` partition check in `Test-DeviceBoot` for the new base<br>Keep `$start-512`, RAM/IRQ checks and actual-image validation |
| App `.mtpj`、`tools/device_common.ps1` | `.app_vectors` starts at the App base, with code at App+0x200<br>Regenerate metadata/table from local headers and check saved linker settings |
| `tools/package_images.ps1`、`generate_test_bins.ps1` | Update the `boot0000_1FFF.hex` name and paired preservation references<br>Use the new capacity for App output ranges and test BIN files |

#### IDE actions and expected results

1. Open `RL78_F24_ISP_Boot_loader_UART.mtpj` and `RL78_F24_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x3FC00–0x3FFFF` protected and outside writable App capacity.

<a id="boot-partition-g16"></a>

### RL78/G16: step-by-step resize examples

The pair is `RL78_G16_ISP_Boot_loader_UART` and `RL78_G16_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 12 KiB | Boot 16 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x2FFF` | `0x0–0x3FFF` |
| App start/Boot reservation | `0x3000` | `0x4000` |
| Complete App capacity | `0x4C00`，19,456 bytes／19 KiB | `0x3C00`，15,360 bytes／15 KiB |
| Metadata/code start | `0x3100`／`0x3200` | `0x4100`／`0x4200` |
| UART ISR comparison address | `0x3040` | `0x4040` |
| High-address guard | `< 0x2E00` | `< 0x3E00` |
| Boot installation range name | `boot0000_2FFF.hex` | `boot0000_3FFF.hex` |
| App HEX split range | `0x3000–0x7BFF` | `0x4000–0x7BFF` |

#### 12 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x3000UL)
#define IMAGE_APPLICATION_CAPACITY (0x4C00UL)
#define IMAGE_RESERVED_SIZE (0x3000UL)
```

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3C00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

| Edit location | Changes and checks |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `generate_irq_contract.ps1` copies | Change the fixed `0x2000` check to validate the selected new base<br>Point the UART comparison and timer expression at the new table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_G16.asm` | Move the `.mtpj` code region to the table address<br>Generate table/metadata in pre-build rather than only editing `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Set the Boot limit to the new base minus 512 bytes<br>Update input HEX, Boot name/preservation paths and App capacity together |

#### IDE actions and expected results

1. Open `RL78_G16_ISP_Boot_loader_UART.mtpj` and `RL78_G16_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x7C00–0x7FFF` protected and outside writable App capacity.

<!-- MODEL_PARTITION_EXAMPLES_END -->

<a id="boot-partition-checks"></a>

### Partition-change acceptance

This process also applies to [RH850](../slide_boot_loader_for_RH850/porting.html#boot-partition-resize) and [RA6](../slide_boot_loader_for_RA6/porting.html#boot-partition-resize), using each platform's actual addresses.

| Stage | Checks | On mismatch |
| --- | --- | --- |
| Partition design | Boot/App boundaries align with erase units<br>Deduct the MCU's complete protected tail, with no overlap | Correct geometry/capacity while preserving physical protection |
| Build output | Boot map/RAM load source fits partition and spare<br>App entry, Metadata, IRQ, code and CRC32 addresses agree | Recheck inputs, generators and linker without relaxing guards |
| Installation/discovery | Programmer installs/compares the new Boot<br>Tool live and BIN agree on start, capacity, Boot reserve, erase/ABI | Keep the recovery image and fix the pair or PC profile |
| Update/execution | default/near-limit/limit BINs<br>END, APP_READY, 256-byte installed Metadata, cold start and ENTER | Save results and the last confirmed stage without automatic erase/END replay |
| Negative/protection | Old-partition BINs, oversize and unaligned inputs reject<br>App-only build/updates preserve Boot and the protected tail | Stop publication and inspect range/rejection paths |

Growing Boot can overwrite the old App; shrinking Boot moves the App earlier. Both cases require a new initial-installation plan rather than treating the partition change as an ordinary App version update.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="boot-app-porting"></a>

## Boot/App projects and image contract

This section describes partitions, startup, RAM, vectors, and image generation for the MCU CAN device.
F13 and F24 each maintain independent Boot/App projects using the same workflow concepts and C header configuration approach.
The two projects jointly provide the [engineering baseline](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/DEVICE_GOLDEN_SAMPLE_zh-TW.md) for later MCU models.

Step-by-step Metadata editing and IRQ addition are owned by [Device App configuration](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-vector-workshop).
This section focuses on relationships among project settings during porting.

<a id="basic-vs-golden"></a>

<a id="guide-porting-1"></a>

### Basic examples and the CAN golden sample

[F24 Basic UART/I2C/XMODEM examples](https://released.github.io/slide_boot_loader_for_RL78/basic_uart_i2c/)
Focuses on fixed partitions, Flash API, downloading, and manual interrupt forwarding.
The CAN golden sample integrates the image contract, complete regular IRQ interface, and Tool update workflow.
Basic classifies functionality; it does not imply a smaller Boot ROM footprint.

| Item | F24 Basic Boot／App | MCU CAN device golden sample |
| --- | --- | --- |
| Project category | UART XMODEM/IICA0<br>Each pair has its own settings | Classical CAN：F13／F24<br>CAN FD：F24 |
| Boot / App start | Boot reserves 20 KiB<br>App at `0x5000` | Boot reserves 8 KiB<br>App at `0x2000` |
| Image information | Partitions configured through `user_def.h`, `ftable.inc`, and programmer settings | Independent metadata header/parser<br>256-byte metadata |
| Integrity check | CRC at the fixed partition end<br>SW CRC32/HW CRC16 depends on the project pair | Based on actual BIN length; the final 4 bytes are CRC32 |
| Interrupt forwarding | The Boot forwards its selected ISR to a fixed App slot according to AA/55 | Complete regular IRQ dispatcher in the Boot; generated jump table in the App |
| Add an IRQ to the App | Check the Boot forwarding entry, manual App table, and ISR | Change the App ISR/mapping within the fixed contract, generate the table, and rebuild the App |
| Checks before programming | The project's own download protocol and integrity-checking workflow | target, role, communication, partitions, IRQ ABI, minimum Boot, and version policy |
| Build inputs/results | Manual `ftable.inc` and each project's checksum packaging command | C header → CS+ pre-build generation → actual image validation/HTML summary |
| Operation entry | Matching projects' XMODEM/I2C download workflow | Tool Discover/Enter Boot/Update/App confirmation and reports |

- The Basic pairs without a suffix and with `_e2` both use software CRC32.
- `_e2` indicates included e2 studio settings.
- The `_CRC` pair includes timer/IICA0 IRQ forwarding.
- The `_HW_CRC` pair uses general-purpose hardware CRC16.
- Sources, feature switches, and packaging ranges for each pair are in the [Basic project index](https://released.github.io/slide_boot_loader_for_RL78/basic_uart_i2c/#basic-projects).
- Each image type uses its matching download workflow. A Basic BIN is not loaded as a CAN metadata image.


<a id="guide-porting-2"></a>

### 1. Project sources

| Project | F13 (MCU CAN device) | F24 (MCU CAN device) |
| --- | --- | --- |
| Boot | [RL78_F13_Boot_loader_CAN](https://github.com/released/RL78_F13_Boot_loader_CAN) | `RL78_F24_Boot_loader_CAN` |
| App | [RL78_F13_Boot_loader_CAN_app](https://github.com/released/RL78_F13_Boot_loader_CAN_app) | `RL78_F24_Boot_loader_CAN_app` |
| MCU | R5F10BMG | R7F124FPJ5xFB |
| Flash driver | FSL | RFD Type02 |
| Target／IRQ ABI | `0xF13B`／F1V1 | `0xF24B`／F2V1 |
| Board clock | X1 4MHz、CPU32／CAN16 | X1 4MHz、PLL80、CPU／CAN40 |
| Project configuration | [F13 startup and update](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision) | [F24 project configuration](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device) |

Each Boot/App/Transfer project owns its sources, configuration header, and build scripts and can be downloaded and built separately.
The installed Boot/App pair uses compatible MCU, Flash partition, communication, and image contracts.
The directory arrangement is shown below. F13 and F24 can be used separately as needed:

```text
examples/
  RL78_F13_Boot_loader_CAN/
  RL78_F13_Boot_loader_CAN_app/
  RL78_F24_Boot_loader_CAN/
  RL78_F24_Boot_loader_CAN_app/
```

After ZIP extraction, keep the directory name aligned with MTPJ reference paths.
F13 sources can be placed in the same directory:

```powershell
git clone https://github.com/released/RL78_F13_Boot_loader_CAN.git
git clone https://github.com/released/RL78_F13_Boot_loader_CAN_app.git
```

#### Select configuration entries by change goal

| Change goal | Main editing location | Does the Boot need matching changes? |
| --- | --- | --- |
| App functionality, version, or regular IRQ | App `custom_func.c`、ISR、`app_image_config.h`、`app_irq_handlers.h` | No Boot rebuild within the contract and existing forwarding scope<br>Check the report after App Rebuild |
| Update interface, rate, or ID/address | Boot/App communication header, SC/driver, metadata profile, and Tool options | Yes<br>Configure each single-interface project separately and retain the diagnostic UART |
| Flash partitions or capacity | `image_metadata_config.h`, linker, startup, packaging, and Flash backend | Yes<br>Check erase/write units, protected ranges, and installation method |
| New MCU/board | MCU header, clock/pin, IRQ layout, RAM, Flash library, and the contracts above | Yes<br>First complete independent Boot/App/Transfer builds and board validation |

<a id="guide-porting-3"></a>

### 2. Flash and image layout

| Region | F13 device | F24 device |
| --- | --- | --- |
| Boot | 0x0000..0x1FFF，8 KiB | 0x0000..0x1FFF，8 KiB |
| Available App region | 0x2000..0x1FBFF，119 KiB | 0x2000..0x3FBFF，247 KiB |
| App jump table | 0x2000..0x20FF | 0x2000..0x20FF |
| Metadata core | 0x2100..0x217F | 0x2100..0x217F |
| Metadata reserved FF | 0x2180..0x21FF | 0x2180..0x21FF |
| App code start | 0x2200 | 0x2200 |
| Trailing Flash protection | 0x1FC00..0x1FFFF，1 KiB | 0x3FC00..0x3FFFF，1 KiB |
| Image CRC32 | Last 4 bytes of the actual BIN, LE32 | Last 4 bytes of the actual BIN, LE32 |

The first 512 bytes of the App comprise a 256-byte vector table and 256-byte metadata.
The linker map determines actual BIN length, aligned to four bytes with a trailing CRC32.

- Each project's `image_metadata_config.h` defines its image contract.
- `can_boot_config.h` defines CAN; `boot_app_handoff.h` defines the RAM handoff.
- Complete editing ownership is in [configuration files and outputs](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-vector-workshop).
- Independent `hal/image/image_metadata.c/.h` with the project-specific `image_metadata_profile.c`.
- The API and porting approach are described in [the Metadata C module](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-parser).
- Per-byte addresses are in [the Flash/metadata reference](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).


<a id="device-debug-monitor"></a>

<a id="guide-porting-4"></a>

#### Key conditions: Boot installation and Flash trailing protection

- **For an App using the full 120 KiB on F13 or 248 KiB on F24, install the Boot only with Renesas Flash Programmer (RFP).
- ** **Do not install the Boot through CS+ Download and Debug and then perform a full-capacity App update.
- The update may pass END CRC while App startup, UART Log, or the CAN connection still fails.
- **


- A CS+ Debug download places a debug monitor at the end of Code Flash and uses the debug startup path.
- Removing the E2 Lite or leaving Debug mode does not establish that the monitor was removed from Flash.
- An update that erases/programs that region damages contents required by debug startup.
- Passing END CRC alone does not establish successful restart.


| Layout | F13 device | F24 device（Classical CAN／CAN FD） |
| --- | --- | --- |
| Code Flash／Boot | 128／8 KiB | 256／8 KiB |
| Current CS+ monitor range | `0x1FE00..0x1FFFF`，512 bytes | `0x3FF00..0x3FFFF`，256 bytes |
| Default protected range | `0x1FC00..0x1FFFF`，1 KiB | `0x3FC00..0x3FFFF`，1 KiB |
| Default maximum App BIN | **119 KiB**（121856 bytes） | **247 KiB**（252928 bytes） |
| Boot installation with the default layout | CS+ Debug download or RFP | CS+ Debug download or RFP |
| Custom full-capacity App BIN | **120 KiB: Boot installed with RFP only** | **248 KiB: Boot installed with RFP only** |

- Monitor size varies by MCU and debug options.
- The table describes the current project settings.
- Flash erases in 1 KiB units, so the complete final block is reserved rather than subtracting only the monitor's 256/512 bytes.
- App BIN capacity includes vectors, metadata, code/padding, and the final 4 bytes of CRC32.
- 1 KiB＝1024 bytes。


Full capacity requires adjusting both project layout and installation method:

1. Set `IMAGE_APPLICATION_CAPACITY` in each project's `image_metadata_config.h`: `0x1E000` for F13 and `0x3E000` for F24.
2. Rebuild the paired Boot and App. Confirm Flash erase/program boundaries, generated metadata, packaging range, and Tool live capacity agree<br>Regenerate the test BIN files.
3. **Install the paired Boot HEX with RFP**, then update the App BIN through the Tool<br>A CS+ Debug download cannot substitute for this installation.
4. If a CS+ Debug download is used again later, reinstall the Boot with RFP before another full-capacity update.

Switching only to RFP without changing the matching projects leaves the default Boot accepting App images up to 119/247 KiB.
References: the Renesas [E1/E20/E2/E2 Lite RL78 supplementary manual](https://www.renesas.com/en/document/mat/e1e20e2-emulator-e2-emulator-lite-additional-document-users-manual-notes-connection-rl78) §3.3.1 (monitor region), §3.5.1 (self-programming), and §3.8.2 (standalone operation after leaving debugging).

<a id="guide-porting-5"></a>

### 3. Startup, RAM, and interrupt handoff

| Item | Project settings and check locations |
| --- | --- |
| Project device／CC-RL | MCU, memory model, and Flash driver |
| Startup | stack, data/bss initialization, and App start |
| No-init RAM | `0xFF710..0xFF71F` owner/handoff/update marker<br>startup and linker reserve this region |
| ENTER marker | F13: `0xFF700`<br>F24: `0xFF71C`<br>Read/handoff logic is in each Boot's `custom_func.c` |
| IRQ owner | `0xAA`：Boot<br>`0x55`：App |
| RAM／stack | The linker map confirms separation from the no-init range |
| Flash execution path | The F24 RFD programming-mode path and required data reside in RAM |
| Build events | App pre-build table generation<br>post-build validation and packaging |

Before handoff, the Boot disables interrupts, prepares peripheral state, and writes the App owner.
After initialization through its own startup, the App enables required peripherals and IRQ sources.

- The RAM handoff contract applies to CAN, CAN FD, and serial ISP.
- The paired projects' `boot_app_handoff.h`, board accesses, and linker determine actual addresses.
- Flash metadata/CRC validation and the RAM handoff serve different stages.


| Marker | Purpose and lifecycle | Position in the RL78 handoff region |
| --- | --- | --- |
| IRQ owner | Boot=`0xAA`, App=`0x55`<br>Used by interrupt forwarding | Base + 0, 1 byte |
| HANDOFF | The Boot writes `0x46444E48` after image validation and before entering the App<br>The App clears it after reading | Base + 4, 4 bytes |
| UPDATE_COMPLETE | A successful update writes `0x44505543`<br>The App reads it once and clears it for the update-complete log | Base + 8, 4 bytes |

The App writes a return-to-Boot request after completing the communication reply. The Boot consumes it and selects the recovery workflow. Paired-project layouts are as follows:

| Matching project | 16-byte handoff region | Return-to-Boot request |
| --- | --- | --- |
| F13 Classical CAN | `0xFF710..0xFF71F` | Independent `0xFF700` |
| F24 Classical CAN／CAN FD | `0xFF710..0xFF71F` | `0xFF71C` |
| F13／F24／G16 UART、I2C、Xmodem ISP | `0xFF710..0xFF71F` | `0xFF71C` |
| G22 UART、I2C、Xmodem ISP | `0xFEF10..0xFEF1F` | `0xFEF1C` |

- A No-init region requires an actual absolute-address variable or linker reservation. A fixed-address pointer describes an access location; RAM allocation must still be provided.
- The Stack range, stack initialization, `.bss` clearing, `.data` copying, and RAM/ECC initialization must avoid the handoff region<br>Check the actual map and selected startup.
- Cold startup initializes handoff state according to MCU reset/ECC rules<br>The Boot validates Flash and establishes this handoff again. RAM marker retention does not extend to power-loss persistence.
- `END CRC` confirms the image-validation stage<br>Completed updates still require App startup, APP_READY, and live identity confirmation. App behavior after marker loss depends on the project; it may return to the Boot or lack startup-origin information.

```mermaid
flowchart TD
    V["The Boot validates metadata / vectors / CRC"] --> H["Write HANDOFF and the App owner"]
    H --> S["App startup: preserve no-init handoff RAM"]
    S --> C["The App reads and consumes one-time markers"]
    C --> A["Initialize App peripherals and IRQ sources"]
    A --> R["The Tool confirms APP_READY and the live image"]
```

RH850 uses an independent retention RAM/signature/request/complement layout; see [RH850 startup handoff](https://released.github.io/slide_boot_loader_for_RH850/porting.html#rh850-startup-handoff).

The F13 `f13_board_support` and startup user-area clock hook own clock handoff.
The F24 `hal/device`, `hal/flash`, and startup projection own board initialization and the RFD RAM layout.
These sources remain in their respective projects.

<a id="device-project-entry"></a>

<a id="guide-porting-6"></a>

#### User code entry and Generate Code

Project initialization and foreground work are owned by `custom_func.c`.
Add App initialization in `hardware_init()` and call foreground work from `loop()`.
Protocol, Flash, and metadata modules remain independent. IRQ declarations and App mapping are described in [App interrupt settings](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership).

- Each Boot, App, and Transfer includes its required API and build tools.
- `custom_func.c` retains initialization and foreground orchestration.
- Low-level functionality belongs in `hal` by purpose; it does not obtain sources from another project.


| API directory | Contents |
| --- | --- |
| `hal/can` | CAN service, controller driver, and communication adapter |
| `hal/device` | MCU, clock, peripherals, CPU handoff, and board API |
| `hal/image` | Metadata parser/profile, image validation, and CRC |
| `hal/flash` | Flash access and geometry API |
| `hal/isp` | Update/Transfer protocol and data handling |

- Each project retains the functional directories it actually uses.
- The Flash library and vendor-generated code under `src` retain their original structure.
- The App's `app_image_config.h`/`app_irq_handlers.h`, plus the MCU/Flash, communication, and handoff configuration header files, reside at the project root.
- When changing the installed Boot/App pair's contract, update local settings in both projects, then rebuild and check.


```mermaid
flowchart LR
    ENTRY["Project-selected main / startup"] --> INIT["custom_func.c: hardware_init"]
    ENTRY --> LOOP["custom_func.c: loop"]
    INIT --> API["This project's hal API"]
    LOOP --> API
    CFG["This project's C configuration header"] --> API
    CFG --> BUILD["This project's CS+ pre/post-build"]
    BUILD --> IMAGE["Vectors / metadata / BIN / HTML"]
```

| Location | Responsibility and editing approach |
| --- | --- |
| `custom_func.c`：`hardware_init()` | One-time initialization<br>Preserve the existing clock, handoff, peripheral, and IRQ enable order, then add App initialization |
| `custom_func.c`：`loop()` | Foreground handling<br>Preserve existing communication-service calls, then add returning App work |
| The main program's user code area or project-owned entry | Call initialization and the loop<br>The MTPJ selects the project's single entry point |
| `src/code_gen`／`src/smc_gen` | Code Generator/Smart Configurator output<br>Implement functionality in the user-owned sources above |
| Startup、vector、pre/post-build | Handle image startup, vector placement, and packaging validation while retaining the paired-project settings |

A regular App/Transfer calls the functions as follows:

```c
void main(void)
{
    hardware_init();
    for (;;)
    {
        loop();
    }
}
```

- Some RL78 Boot projects call `boot_main()` from startup, return to startup after Boot work, then transfer to the App.
- These projects retain the existing return convention.
- User functionality still enters through `custom_func.c`.


After Generate Code, check the MTPJ compilation sources to confirm the user entry remains selected,
then perform the normal build and inspect linked metadata, IRQ, ROM/RAM, and packaged outputs.
SC peripheral changes also require matching ISR, initialization, and flag-handling changes.

<a id="flash-ram-execution"></a>

<a id="guide-porting-7"></a>

#### Code Flash erase/programming: ROM storage and RAM execution

- During Code Flash programming mode, the F24 cannot fetch instructions or read data from Code Flash.
- The RAM execution range therefore includes the Flash API, caller wait/error paths, and data/constants needed during that interval.
- Copying only erase/write functions to RAM is insufficient, while placing the entire Boot in RAM is unnecessary.
- Reference: the [RFD RL78 Type02 manual](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111) §1 precautions and §2.3.1.1 Code Flash sections.


| Stage | Execution location/action | Project check location |
| --- | --- | --- |
| Compilation and installation | Initial bytes of RAM code remain stored in the Boot ROM image | The linker's ROM-to-RAM section mapping<br>The installation HEX includes initial bytes |
| Startup | Copy code and initialized data to RAM before calling the Flash API | `cstart.asm` copy source, destination, and length |
| Enter programming mode | Execute the mode switch from RAM<br>Stage bytes to program in RAM beforehand | Mode-switch function, call chain, and programming buffer |
| erase/write/wait | Execute entirely along accessible RAM paths<br>Check timeout/error branches | RFD API, polling functions, error/reset paths, and disassembly |
| Leave programming mode | Confirm readable mode before returning to ROM code | Mode restoration/check and return location |

```mermaid
flowchart TD
    ROM["Boot ROM: retain initial bytes of RAM code"] --> COPY["Startup: copy code/data to RAM"]
    COPY --> PREP["Prepare the RAM buffer; restrict interrupts"]
    PREP --> RAM["RAM: switch mode → erase/write → wait/check"]
    RAM --> MODE{"Readable mode restored?"}
    MODE -->|Yes| RETURN["Return to ROM; restore normal flow and interrupts"]
    MODE -->|No| FAIL["Error/reset paths in RAM"]
```

| F24 project | RAM layout source |
| --- | --- |
| Basic | `cstart.asm` copies `RFD_CMN`, `RFD_CF`, `SMP_CMN`, `SMP_CF`, and data sections<br>Aligned with `-rom` and RAM section placement |
| CAN／CAN FD golden sample | `DRAM` in `hal/flash/f24_flash.c` contains `execute()`, `wait_end()`, and `fail_reset()`<br>`generated_projection/cstart.asm` copies RFD/DRAM sections |

- F24 CAN projects use DI/EI in the Flash critical section.
- Regular Flash-resident IRQ paths do not execute during this interval.
- Software vector forwarding does not remove the Flash busy restriction.
- The physical vector, stub, dispatcher, ISR, and data must all be accessible.
- Data Flash instruction-fetch conditions differ from Code Flash. Configure them according to the corresponding RFD chapter rather than applying the same conclusion.
- The F13 uses its FSL library/user-code layout. Check the FSL internal-processing or user-processing mode as selected.
- Do not reuse F24 RFD section names.


After porting, verify execution addresses and the complete call chain using the linker map and disassembly, then validate erase/write, error branches, and restart.
A RAM section or successful compilation alone does not establish that execution avoids Code Flash while busy.

<a id="crc-backends"></a>

<a id="guide-porting-8"></a>

#### Image CRC32 and hardware CRC

- Separate the CRC format contract from the calculation backend. Comparing the same data requires identical width, polynomial, initial value, bit/byte order, and final processing.
- The current CAN golden sample uses software CRC32 so the Tool, metadata/blocks, and MCU Flash image share one algorithm.
- The choice prioritizes consistent results and portability; it does not assume software is always faster than hardware.


| Item | Golden sample software CRC32 | F13／F24 general-purpose CRC | F13／F24 high-speed CRC |
| --- | --- | --- | --- |
| Width/polynomial | CRC32/ISO-HDLC<br>normal `0x04C11DB7`、reflected `0xEDB88320` | CRC16-CCITT `0x1021`<br>Also includes SENT 4-bit mode | CRC16-CCITT |
| Data range | Caller-selected RAM/Flash bytes; supports incremental operation | The CPU feeds selected data into `CRCIN` one byte at a time | From Flash address 0, within the hardware-selected range |
| CPU work | Software calculation consumes instruction time | The CPU moves data; hardware calculates | Calculation after the CPU enters HALT |
| Use as the current BIN CRC32 | Directly usable | A CRC16 result cannot directly replace CRC32 | Neither width nor range directly matches the App BIN |

- Current CRC32 parameters: init=`0xFFFFFFFF`, refin/refout=true, xorout=`0xFFFFFFFF`.
- Calculate over all App BIN bytes except the last 4 bytes. Store the CRC as LE32 in the final 4 bytes.
- The check value for `123456789` is `0xCBF43926`, stored as bytes `26 39 F4 CB`.
- Source: `hal/image/sw_crc32.c` in each Boot.
- Basic `_HW_CRC` calls general-purpose CRC16, rather than high-speed CRC.


- Hardware references: [F13/F14/F15 Safety Function](https://www.renesas.com/en/document/apn/rl78f13-f14-f15-safety-function-rev250) and [F23/F24 Safety Function](https://www.renesas.com/en/document/apn/rl78f23-f24-safety-function-rev110), each §2/§3.
- General-purpose CRC can process CPU-selected data.
- The limitation is the algorithm result, rather than an ability to read only a fixed Flash range.


- When porting to an MCU with compatible hardware CRC32, replace the calculation backend while retaining the image format.
- First check polynomial, init, reflection, feed order, xorout, range, and endian, then compare known vectors, segmented calculations, and the complete BIN result.
- Performance depends on CPU data movement, hardware startup, and image size and requires measurement in the actual project.
- CRC detects data corruption. It does not authenticate firmware origin or provide a tamper-resistant signature.


<a id="guide-porting-9"></a>

### 4. Fixed vector interface

Regular IRQ owner selection, 16-bit physical entry, App slot calculation, and forwarding cost are owned by
[Boot/App interrupt ownership](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership).
App ISR addition and source lookup are described in [IRQ settings and source references](https://released.github.io/slide_boot_loader_for_RL78/#device-app-irq).

<a id="device-irq-porting"></a>

- The fixed Boot and App jump tables can reuse the same design concept.
- Across MCU models, establish project configuration for the target hardware and compiler.


| Item | Items to check for each MCU | Sources and check results |
| --- | --- | --- |
| IRQ layout | Valid vector, reserved slots, special interrupts, and return rules | Hardware-manual Interrupt Functions, project `iodefine.h`, generated table, and actual RETI/RETB |
| Flash partitions | Boot size, App start, erase unit, and protected range | Hardware manual, `image_metadata_config.h`, linker map, and packaged image range |
| startup／linker | Section placement, near/far branches, and ISR compilation rules | startup, MTPJ options, low-address Boot stub range, and actual App BR destination |
| RAM/handoff | owner, stack, peripheral stop, and pending-interrupt clearing | `boot_app_handoff.h`, no-init section, handoff functions, and App initialization |
| Flash update | Matching Flash library, RAM execution requirements, and interrupt conditions during erase/programming | That MCU's FSL/RFD manual, RAM copy range, DI/EI, and Flash call paths |

- Software vector forwarding determines the execution destination of regular IRQ sources.
- Instruction fetching, constant reads, and interrupt handling during Flash erase/programming still follow MCU and Flash library restrictions.
- If interrupts must remain enabled during erase/programming, check accessibility of the complete physical vector, stub, dispatcher, handler, and data path.


<a id="guide-porting-10"></a>

### 5. Configuration files and builds

| Contents | F13 device | F24 device |
| --- | --- | --- |
| App information | `app_image_config.h` | `app_image_config.h` |
| IRQ mapping | `app_irq_handlers.h` | `app_irq_handlers.h` |
| pre-build | `generate_irq_contract.ps1 -Mode App` | `prepare_projects.ps1 -Kind app` |
| post-build | `generate_update_image.ps1` | `package_images.ps1 -Kind app` |
| App-only update | App update BIN | App update BIN |

Open the selected project's `.mtpj` in CS+ and run **Build/Rebuild**.
The existing pre/post-build hooks automatically generate tables, validate, and package outputs.
When moving or renaming sources, update source/include/hook paths, the map, and output filenames together.
CS+ operation and the optional command line are owned by [generation and builds](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build).

<a id="guide-porting-11"></a>

### 6. Initial installation and subsequent updates

Tool operation is described in [CAN device updates](https://released.github.io/slide_simple_renesas_isp_tool/#mcu-can-device).
When installing with a programmer, check address ranges and erase settings for both Boot and App files.
App raw ABS/MOT is for compilation/debugging. The packaged App HEX is for initial programmer installation.

| Purpose | F13 device | F24 device |
| --- | --- | --- |
| Initial installation with a programmer | Boot `DefaultBuild/boot0000_1FFF.hex`＋App `DefaultBuild/flash_app_variable_CRC.hex` | Boot `DefaultBuild/boot0000_1FFF.hex`＋App `DefaultBuild/flash_app_variable_CRC.hex` |
| CAN App update | `DefaultBuild/*_update.bin` | `DefaultBuild/*_update.bin` |
| Debug inspection | Retain Boot physical vectors and load App symbols | Retain Boot physical vectors and load App symbols |

<a id="guide-porting-12"></a>

### 7. Startup and update workflow

```mermaid
flowchart TD
    RESET["MCU CAN device reset / Boot startup"] --> CHECK{"Complete valid App and no update request?"}
    CHECK -->|Yes| HAND["Peripheral handoff and App owner"]
    HAND --> APP["App startup / normal functionality"]
    CHECK -->|No| UPDATE["The Boot receives an update / validates metadata"]
    UPDATE --> FLASH["Program App Flash in order"]
    FLASH --> END{"Full-image validation passed?"}
    END -->|No, or update interrupted| RECOVERY["The Boot waits for a complete update"]
    END -->|Yes| RESET
```

Each Boot handles its project's markers, timeout, and Flash operations.
F13 state conditions are in [F13 Boot startup and update](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision).
F24 state paths are in [F24 device project configuration](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device).

<a id="guide-porting-13"></a>

### 8. App changes and validation

| Change | Check scope |
| --- | --- |
| App functionality, version, and regular IRQ | App sources, C header, initialization, generated table, and update BIN |
| MCU, Flash partitions, RAM, and IRQ ABI | Shared Boot/App contract, linker, and packaging |
| Update interface, CAN IDs/speed | Boot/App communication, metadata, and the Tool target adapter |

For an App update, retain the Boot image hash to verify the scope of App-only work.
Static checks include the BR entry, RETI/RETB, metadata, CRC, and ROM/RAM/stack.
Board validation includes power-on, ENTER, post-update App behavior, each IRQ, replay, disconnection, and power-loss recovery.
<!-- RL78_PORTING_END -->

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF (Traditional Chinese)](FLASH_LIBRARY_WORKSHOP_RL78_zh-Hant.pdf) · [PDF (English)](FLASH_LIBRARY_WORKSHOP_RL78_en.pdf)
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

<a id="flash-csplus"></a>

### RL78: create two projects in CS+

1. Use `File → New → Create New Project` for independent Boot and App projects. Select `RL78`, `CC-RL` and the full part number in the selected model's steps.
2. Select the compiler in Project Tree and add this project's include directories, library and sections in Property compile/link settings. Labels may follow the installed IDE language.
3. F13 uses Code Generator. F24, G16 and G22 use their own Smart Configurator settings for clock, timer and required data peripherals, then include the generated code.
4. Use `Add → Add Files` in the file groups for the library, adapter, startup and vector files listed below. Exclude duplicate startup/vector sources and sources from the other project.
5. Configure Boot/App section starts and ROM-to-RAM copy pairs in the linker. The map must identify each execution and storage range.
6. Keep device-correct option bytes/security ID in the projects. App installation/update ranges exclude Boot's low-address option area.
7. Use `Build → Rebuild Project` on the selected project and inspect its output directory, map, HEX and timestamp. Bind programming to that exact output path rather than assuming the last debug session uses it.

<a id="flash-rl78-handoff"></a>

### RL78: common IRQ and return arrangement

1. Boot owns hardware reset/normal vectors. App must not emit a second table at hardware vector addresses.
2. Retain the selected project's `*_boot_vectors.asm`, App `app_irq_table.inc`, `app_irq_config.h` and `app_irq_handlers.h`. Each vector has a four-byte `BR !!handler` slot.

For the custom-format App, retain the IRQ wrapper without the Metadata assembly emission:

- In F13/G16/G22 `ftable_RL78_*.asm`, retain `app_irq_table.inc` and remove the Metadata data area beginning with `.appmeta .CSEG AT APP_MANIFEST_TABLE`. In `ftable.inc`, retain only the vector binding `FLASH_TABLE .EQU 0x2000`.
- F24 Metadata is in `ftable.inc`; remove its `.appmeta` data area. Keep `app_irq_table.inc` in `ftable_RL78_F24.asm` and place `.app_vectors` at `0x02000` in the linker.
- Exclude the original example's full image-generation hook so a later build does not restore Metadata. Keep every vector slot; do not remove the table with the metadata area.
3. The App table's reset slot is at `APP_BASE`; a normal-vector slot is at `APP_BASE + 2 * vector`. For example, G16 timer vector `0x1C` maps to `0x2038`.
4. For a new ISR, update App handler mapping, generate the complete table and verify branches/RETI in the map/disassembly. Keep a default ISR for unused vectors.
5. After raw-image validation, Boot stops data/timer activity, executes DI, writes the handoff signature and App owner `0x55`, then branches to `APP_BASE` through the selected assembly's `Device_Jump()`.
6. App enters startup through its reset slot and initializes its stack, data/BSS and peripherals. A direct `main()` call bypasses required startup work.
7. After the custom return event, App waits in foreground for complete reply transmission and Flash idle, writes `0xAA55AA55` at handoff offset `+12`, then uses the selected project's `IspBoardReset()`.
8. Boot startup captures and consumes the request, clears it and sets IRQ owner to Boot `0xAA`. A valid request keeps Boot active rather than immediately launching App when the App checksum is correct.

After stopping peripherals and writing handoff and owner as described above, use the minimal CC-RL branch helper below. Add this assembly file to Boot and retain only one `_Device_Jump` definition.

```asm
.PUBLIC _Device_Jump
.SECTION .text, TEXT
_Device_Jump:
    DI
    BR !!0x02000
```

The existing F24 helper already stops peripherals and writes handoff; retain it without adding a duplicate. If another project has only a C extern declaration without an assembly body, add the definition above and confirm the map resolves it in this project.

RAM owner/request values form a local startup/IRQ contract independent of the wire protocol and example Metadata. Replacing it requires matching changes to Boot/App, startup and vector dispatcher.

<a id="flash-only-f13"></a>

### F13: FSL Type01 setup steps

[Common workflow and acceptance](#flash-library-workshop) · [CS+ project creation](#flash-csplus) · [IRQ/return arrangement](#flash-rl78-handoff)

Device `R5F10BMG`; this walkthrough retains the serial example's CPU `32 MHz` and Boot `8 KiB`.

1. Create the projects with the CS+ steps above. Add vendor `FSL/lib/fsl.lib`, `fsl.h` and `fsl_types.h`; use this project's `FSL/lib` for include/library search paths.
2. Use the [complete Flash adapter](https://github.com/released/RL78_F13_ISP_Boot_loader_UART/blob/main/hal/flash/fsl_flash_interface.c) as the adapter reference. `init_fcl()` is its historical function name; the implementation uses FSL.
3. After confirming clock/PLL operation, set descriptor values `FULL_SPEED_MODE`, `FREQUENCY_32M` and `INTERNAL_MODE`. Call `FSL_Init()` and require `FSL_OK`.
4. Call `FSL_Open()`, `FSL_PrepareFunctions()` and, when extension functions are needed, `FSL_PrepareExtFunctions()`. Do not erase/program before preparation completes.
5. Retain Boot linker sections `FSL_FCD`, `FSL_RCD`, `FSL_BCD` and `FSL_BECD`, with ROM starting at `0x000D8`. Ordinary data/BSS starts at `0xFE500`; reserve `.boot_info` at `0xFF700`.
6. Check the selected part's self-RAM in the [FSL manual](https://www.renesas.com/en/document/mat/rl78-family-flash-self-programming-library-type01-users-manual); do not allocate ordinary variables in the library work area. This configuration uses internal status checking and masks ordinary interrupts during Flash operations.
7. For erase at `0x2000`, the block number is `0x2000 >> 10 = 8`. Call `FSL_Erase(8)` only when `FSL_BlankCheck(8)` reports a blank-check error; stop on other errors.
8. Use `__near fsl_write_t` and a RAM source for programming. destination `0x2000` and word count `1` specify four bytes. Check `FSL_Write()` and perform readback of those four bytes.
9. End the library lifecycle with `FSL_Close()`, establish readable Flash and restore IRQ state. The custom Host sends a segment and waits for its completion reply during this interval.
10. Retain ordinary App text at `0x02200`, with complete IRQ slots from `0x02000`. Handoff RAM is `16` bytes at `0xFF710`; apply the RL78 handoff steps above.

This F13 part uses FSL self-RAM `0xFDF00..0xFE2FF`, excluded from ordinary data. The [vendor self-RAM list](https://www.renesas.com/en/document/mat/rl78-family-self-ram-list-flash-self-programming-library-rev305) also excludes stack, library buffer/arguments, ISR branch destination and DMA source/destination from `0xFFE20..0xFFEDF` during rewriting.

[F13 Boot project and settings](https://github.com/released/RL78_F13_ISP_Boot_loader_UART) · [F13 App startup/IRQ reference](https://github.com/released/RL78_F13_ISP_Boot_loader_UART_app)

<a id="flash-only-f24"></a>

### F24: RFD Type02 setup steps

[Common workflow and acceptance](#flash-library-workshop) · [CS+ project creation](#flash-csplus) · [IRQ/return arrangement](#flash-rl78-handoff)

Device `R7F124FPJ5xFB`; this path uses the serial example's CPU `40 MHz`. Do not substitute the CAN comparison example's `4 MHz`.

1. Create the projects with the CS+ steps above. Add this project's `RFDRL78T02/include` and common/Code Flash sources, preserving their CC-RL settings.
2. Follow the [complete adapter](https://github.com/released/RL78_F24_ISP_Boot_loader_UART/blob/main/hal/flash/f24_flash.c) and [RFD Type02 manual](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111). After confirming CPU clock, call `R_RFD_Init(40U)`.
3. Separate ROM sections `RFD_DATA_n`, `RFD_CMN_f`, `RFD_CF_f` and `DRAM_f` from their RAM execution sections in the linker. The current Boot RAM group starts at `0xF9F00`; verify actual intervals in the map.
4. startup must copy ROM sections to RAM before the first Flash call. The current F24 handwritten projection is `generated_projection/cstart.asm`; editing only the original SC startup does not change the linked implementation.
5. Place adapter `execute()`, `wait_end()`, failure reset and required constants together in the `DRAM` execution area. The entire Flash programming mode call chain must avoid Code Flash.
6. Save IRQ state and execute DI before entering `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`. Erase at `0x2000` uses block `8` through `R_RFD_EraseCodeFlashReq()`.
7. Wait through `R_RFD_CheckCFDFSeqEndStep1()` and `R_RFD_CheckCFDFSeqEndStep2()`, obtain error status and call `R_RFD_ClearSeqRegister()`. Retain the adapter's bounded waits and failure reset.
8. Program a four-byte RAM buffer at a four-byte-aligned address through `R_RFD_WriteCodeFlashReq()`, using the same completion sequence.
9. Switch to and confirm `R_RFD_ENUM_FLASH_MODE_CODE_TO_NONPROGRAMMABLE` before returning to a Flash-resident caller, readback or restoring IRQ. A failed transition uses the RAM reset path.
10. App text starts at `0x02200`, with IRQ slots from `0x02000`. Match handoff RAM `0xFF710`/`16` bytes with startup clear ranges and vector ownership.

[F24 Boot project and settings](https://github.com/released/RL78_F24_ISP_Boot_loader_UART) · [F24 App startup/IRQ reference](https://github.com/released/RL78_F24_ISP_Boot_loader_UART_app)

<a id="flash-only-g16"></a>

### G16: RFSP Type01 setup steps

[Common workflow and acceptance](#flash-library-workshop) · [CS+ project creation](#flash-csplus) · [IRQ/return arrangement](#flash-rl78-handoff)

Device `R5F121BCAFP`, CPU `16 MHz`, Code Flash `32 KiB`, RAM `2 KiB`. Retain Boot `8 KiB`; this path does not enlarge Boot to `32 KiB`.

1. Create the projects with the CS+ steps above. Add `RFSPRL78T01/include` and common/Code Flash sources; do not add the F24/G22 RFD driver.
2. Use the [complete adapter](https://github.com/released/RL78_G16_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and [Renesas Flash library selection](https://www.renesas.com/en/software-tool/code-flash-libraries-flash-self-programming-libraries) for G16 RFSP Type01. After clock confirmation, call `R_RFSP_Init(16U)`.
3. G16 uses CPU stall mode; do not copy the F24 library RAM scheme into `2 KiB` RAM. The Host must still wait for each Flash operation before sending the next segment.
4. Ordinary Boot ROM starts at `0x000D8`, App text at `0x02200`. data/BSS starts at `0xFF720`; reserve `512` stack bytes from `0xFFC20`, with saddr from `0xFFE20`.
5. Handoff RAM is `16` bytes at `0xFF710`; exclude it from data/BSS clearing. Retain the selected device's CC-RL option bytes, especially rather than substituting IAR no-WDT values.
6. Save IRQ state, execute DI and enter `R_RFSP_ENUM_FLASH_MODE_CODE_PROGRAMMING`. Erase at `0x2000` uses block `8` through `R_RFSP_EraseCodeFlashReq()`.
7. Wait for both seq-end stages and read seq error status. Program with `R_RFSP_WriteCodeFlashReq()`, using four-byte-aligned addresses and RAM buffers.
8. Confirm `R_RFSP_ENUM_FLASH_MODE_NONPROGRAMMABLE` before restoring IRQ and readback. The adapter's critical-section Exit does not execute EI independently, preserving the outer owner's IRQ restoration.
9. Configure complete `g16_boot_vectors.asm` and App IRQ tables, following the RL78 handoff above. App ends at `0x07C00`; a successful Boot compile does not establish spare capacity or stack safety.

[G16 Boot project and settings](https://github.com/released/RL78_G16_ISP_Boot_loader_UART) · [G16 App startup/IRQ reference](https://github.com/released/RL78_G16_ISP_Boot_loader_UART_app)

<a id="flash-only-g22"></a>

### G22: RFD Type01 setup steps

[Common workflow and acceptance](#flash-library-workshop) · [CS+ project creation](#flash-csplus) · [IRQ/return arrangement](#flash-rl78-handoff)

Device `R7F102GGE2DFB`, CPU `32 MHz`, using G22 RFD Type01 with a `2 KiB` erase unit.

1. Create the projects with the CS+ steps above. Add this project's `RFDRL78T01/include` and common/Code Flash sources rather than G16 RFSP.
2. Follow the [complete adapter](https://github.com/released/RL78_G22_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and [RFD Type01 manual](https://www.renesas.com/en/document/man/renesas-flash-driver-rl78-type-01-users-manual-rl78g23). After clock confirmation, call `R_RFD_Init(32U)`.
3. Boot ROM starts at `0x000D8`. data/BSS starts at `0xFEF20`, RAM execution sections at `0xFF400`, stack at `0xFFC20`, and handoff at `0xFEF10`/`16` bytes.
4. startup copies `RFD_DATA_n`, `RFD_CMN_f`, `RFD_CF_f` and `DRAM_f` to matching RAM sections. Preserve adjacent `RFD_EXEC_TAIL` with `10` prefetch bytes.
5. Follow F24's RAM call-chain/IRQ-preservation pattern using this device's driver, addresses and enums. The block number for erase at `0x2000` is `0x2000 >> 11 = 4`, rather than F24's `8`.
6. Use programming mode `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`; this project's adapter handles four-byte program, both seq end stages, error status and clear register.
7. Before returning, switch to and confirm `R_RFD_ENUM_FLASH_MODE_UNPROGRAMMABLE`. Do not copy the F24 mode name into G22.
8. App text starts at `0x02200`, IRQ slots at `0x02000`; use complete `g22_boot_vectors.asm` and App mapping. Apply the RL78 request/reset/consume sequence above to remain in Boot.
9. The protected tail starts at `0x0F800`; reserve the full `2 KiB` block rather than a `1 KiB` debug tail.

[G22 Boot project and settings](https://github.com/released/RL78_G22_ISP_Boot_loader_UART) · [G22 App startup/IRQ reference](https://github.com/released/RL78_G22_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

---

[Previous: shared serial ISP engineering and protocol contracts](serial-device.html) · [Guide home](index.html) · [Next: Flash, Metadata, and CAN packet references](reference.html)
