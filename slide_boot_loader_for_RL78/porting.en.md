[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Boot/App porting and Flash

Partitions, Boot installation, the debug monitor, Flash RAM execution, and CRC backends.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

**Integrate an application:** [Step-by-step integration from project selection to first update](porting.html#project-integration-walkthrough)

**Partition resize examples by MCU:** [RL78/F13](porting.html#boot-partition-f13) · [RL78/F24](porting.html#boot-partition-f24) · [RL78/G16](porting.html#boot-partition-g16) · [RL78/G22](porting.html#boot-partition-g22)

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

---

[Previous: shared serial ISP engineering and protocol contracts](serial-device.html) · [Guide home](index.html) · [Next: Flash, Metadata, and CAN packet references](reference.html)
