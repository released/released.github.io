[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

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

## Start with paired projects

This tutorial uses the F24 Bridge. Projects with USB-UART wired directly to Basic Boot start with the [Direct UART App integration tutorial](../simple_renesas_isp_uart_tool/#porting).

[Select projects and retained programs by MCU/interface](#profile-porting-paths)

- For subsequent steps, replace project names with the selected interface pair. Common steps apply to each interface
- consult its settings for actual API and IRQ bindings.

| Step | Location and action | Checkpoint/next action |
| --- | --- | --- |
| 1. Select the pair | Import Boot／App for the same interface in e² studio<br>verify MCU, board and independent Log. | Retain the original pair and recovery images. |
| 2. Establish the original example | Follow the wiring page to install Boot, then update the paired App using the F24 bridge. | Confirm INFO, APP_READY and the installed image. |
| 3. Add application functions | Add application sources to App and retain initialization and foreground services in `custom_func.c`. | Do not add a second main, startup, vector or formatter. |
| 4. Retain update services | Retain parsing, reply completion and deferred reset for the selected interface on each foreground iteration. | App remains queryable and can return to Boot. |
| 5. Adapt board and IRQ | Adapt clock, pin, timer and peripherals in Driver<br>retain shared packets in Middleware. | Verify actual vectors and interrupt sources<br>GPIO activity does not establish update success. |
| 6. Prepare images | Select the version in `src/config/user_def.h`<br>partition changes separately synchronize linker, startup and metadata. | Use the fresh update BIN after IDE Build Project. |
| 7. Install and update | Install a new Boot when the contract changes. With App running, discover, Enter Boot and confirm the contract first. | Require complete replies, CRC32 and matching installed identity. |
| 8. Validate and recover | Validate cold startup, return to Boot, mismatched images, range protection and interrupted updates. | Retain reports<br>never automatically repeat erase／END for an unknown outcome. |

`src/App/custom_func.c` · `src/Middleware/isp` · `src/App/drv_flash.c` · `src/PE0`

[App → Boot](app-development.html#app-enter-boot)
[CAN](#porting-profile-u5l4-can) · [CAN-FD](#porting-profile-u5l4-can-fd) · [I2C](#porting-profile-u5l4-i2c) · [UART](#porting-profile-u5l4-uart) · [XMODEM](#porting-profile-u5l4-xmodem)
<!-- PROJECT_INTEGRATION_END -->

<a id="profile-porting-paths"></a>

<a id="porting-profile-u5l4-can"></a>

### CAN

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-can)

<a id="porting-profile-u5l4-can-fd"></a>

### CAN FD

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-can-fd)

<a id="porting-profile-u5l4-i2c"></a>

### I2C

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-i2c)

<a id="porting-profile-u5l4-uart"></a>

### UART

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-uart)

<a id="porting-profile-u5l4-xmodem"></a>

### Xmodem

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-xmodem)

<!-- PROFILE_PORTING_PATHS_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
