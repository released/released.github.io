[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# Integrate an application using the examples

Select paired projects, retain update services, build an image and complete the first update.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/project-integration.html) · [RH850](../slide_boot_loader_for_RH850/project-integration.html) · [RA6](../slide_boot_loader_for_RA6/project-integration.html) · [U5L](../slide_boot_loader_for_U5L/project-integration.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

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
| 6. Create the App image | Set version/policy in `app_image_config.h` and configure IRQ by the platform table<br>Partition edits coordinate Boot/App through the [model examples](flash-partition.html#boot-partition-resize) | After IDE Rebuild, check map/ELF or MOT, metadata, full vectors and CRC32<br>Use the newly generated update BIN |
| 7. Install and update | If the contract changes, install new Boot with a programmer first<br>For a running App, Discover, Enter Boot and confirm before updating App | live Boot and BIN agree on MCU, interface, partition and ABI<br>Wait for APP_READY and complete installed metadata confirmation |
| 8. Accept and recover | Follow [partition/update acceptance](flash-partition.html#boot-partition-checks)<br>Record application functions, cold start, return to Boot and protected ranges | Oversized/mismatched images reject and Boot remains recoverable<br>Save reports on unknown outcomes without automatic erase/END replay |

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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f13)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-f24)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Partition capacity limits | G16 has 32 KiB Flash<br>a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair<br>see [capacity and existing examples](flash-partition.html#boot-partition-g16) |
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
| Partition capacity limits | G16 has 32 KiB Flash<br>a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair<br>see [capacity and existing examples](flash-partition.html#boot-partition-g16) |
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
| Partition capacity limits | G16 has 32 KiB Flash<br>a 32 KiB Boot leaves no valid App space<br>This path retains the 8 KiB pair<br>see [capacity and existing examples](flash-partition.html#boot-partition-g16) |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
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
| Two target layouts and complete process | [Values, edit files, IDE rebuild, installation and acceptance](flash-partition.html#boot-partition-g22)<br>Apply this table's interface differences rather than another interface's ISR constants |
| Generation/packaging owners | `generate_irq_contract.ps1`, `verify_boot_budget.ps1`, `generate_update_image.ps1`<br>Also check App `.mtpj`, `app_irq_handlers.h` and `generate_test_bins.ps1` |
| Interface ISR comparison | `0x204C` → `0x404C` / `0x804C`<br>Check the generator's fixed comparison and the timer slot generated from the App base |
| Retained App service | `hardware_init()`: `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`: `IspRuntimePoll()`<br>[Actual ENTER, reply and reset path](architecture.html#enter-profile-g22-xmodem) |
| Execution and acceptance | [Eight-step integration](#project-integration-walkthrough) → [Interface configuration](xmodem-device.html) → [Tool operation](../slide_simple_renesas_isp_tool/xmodem.html)<br>Install new Boot with a programmer, use the new App update BIN, and confirm App execution and a subsequent Enter Boot |

<!-- PROFILE_PORTING_PATHS_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
