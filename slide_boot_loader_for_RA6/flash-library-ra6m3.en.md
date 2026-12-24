[Knowledge base](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RA6M3 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library-ra6m3.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-ra6m3)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-ra6m3"></a>

### RA6M3: e² studio, FSP Flash HP and handoff steps

[Complete the common workflow and acceptance setup first](flash-library.html#flash-library-workshop)

The board is EK-RA6M3 with device `R7FA6M3AH3CFC`, using project-matched FSP `6.7.0` and LLVM22.1.0.

#### 1. Create e² studio Boot/App projects

1. Select `File → New → Renesas C/C++ Project → Renesas RA` for independent Boot and App projects. Choose EK-RA6M3/`R7FA6M3AH3CFC`, FSP `6.7.0`, LLVM22.1.0 and bare-metal.
2. Open `configuration.xml`, configure clocks, GPIO, SCI Log and GPT tick, then select `Generate Project Content`. Confirm that MCU/board packages and FSP versions resolve.
3. In Stacks, select `New Stack → Storage → Flash (r_flash_hp)` and name the instance `g_flash`. Enable Code Flash Programming<br>disable Data Flash Programming and Data Flash Background Operation.
4. Regenerate and check `g_flash_ctrl`/`g_flash_cfg` in `hal_data.h` and Code Flash enable in `ra_cfg/fsp_cfg/r_flash_hp_cfg.h`. An ordinary App without Flash writes may omit this stack.
5. In Project Properties → C/C++ Build → Settings linker settings, select the local linker script. Retain FSP `script/fsp.lld` section/copy-table structure and set addresses in a controlled local script rather than an output overwritten by generation.
6. Boot FLASH is `[0, 0x10000)`. App retains a hole at `[0x10000, 0x10400)`, vectors at `0x10400`, code from `0x10600` and its final four-byte checksum at `0x1F7FFC`.
7. SRAM origin is `0x1FFE0000`<br>ordinary sections/stack end at `0x2007FFE0`, followed by a `32`-byte handoff area. Check linker RAM length `0x9FFE0`.
8. Reserve `112` words for App vectors: `16` core vectors followed by `96` ICU slots. Match FSP vector/ELC event tables to App's own generated configuration.

Add the following values to the controlled linker configuration and preserve FSP fixed vectors/options:

```text
Boot:
  FLASH_START = 0x440;
  FLASH_LENGTH = 0xFBC0;
App:
  FLASH_START = 0x10600;
  FLASH_LENGTH = 0x1E79FC;
  FLASH_GAP_START = 0x10400;
  FLASH_GAP_LENGTH = 0x200;
Both:
  RAM_START = 0x1FFE0000;
  RAM_LENGTH = 0x9FFE0;
```

FSP retains Boot's low-address fixed vectors/options. App places `.fixed_vectors` followed by `.application_vectors` in `FLASH_GAP`, using `448` bytes padded to `512` bytes. Place BSP initialization tables from `__flash_readonly_gap$$` in `FLASH` so they do not occupy the vector area.

Exclude `image_metadata_profile.c` from App, along with `.app_prefix`, `.app_metadata`, `.app_descriptor` and example image-descriptor validation. Retain standard `Reset_Handler`, FSP core/ICU vectors and startup checks for the App-entry cookie.
9. Use `Build Project` on the selected project. In `Run → Debug Configurations`, verify Project and C/C++ Application identify its current ELF, preventing a stale ELF from another project being downloaded.

The [existing Boot linker configuration reference](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/scripts/prepare_linker.ps1) shows RAM sections and boundary assertions. A custom project needs the platform placement, not example Metadata header/descriptor sections or packaging commands.

#### 2. Flash HP initialization, erase and program

1. Check APIs in the [FSP Flash HP documentation](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html). Apply RA6M3 FCLK limits: the current adapter requires `20..60 MHz`, rather than another RA device's minimum clock.
2. Call `R_FLASH_HP_Open(&g_flash_ctrl, &g_flash_cfg)` and require `FSP_SUCCESS`. Keep Data Flash BGO disabled<br>Code Flash operations in this path are blocking.
3. Place Boot Code Flash P/E drivers, busy-time helpers, constants and required IRQ closures in RAM. Preserve FSP `.ram_from_flash`/`.ram_code_from_flash`, startup copy tables and linker placement.
4. To service I2C/SCI or timer during Flash busy time, place ISR bodies, their full callees and data in RAM, with VTOR pointing to a `512`-byte-aligned RAM vector table.
5. Use `Ra6m3FlashInit()` in the [complete Flash adapter](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/flash/ra6m3_flash.c) to check RAM vector ranges. Marking only the API itself as RAM does not establish a safe IRQ call chain.
6. Erase the first App block with `R_FLASH_HP_Erase(&g_flash_ctrl, 0x10000U, 1U)`. count `1` means one `32 KiB` block, not one byte.
7. Program with `R_FLASH_HP_Write(&g_flash_ctrl, source, destination, 128U)`. source is a four-byte-aligned RAM buffer valid throughout the call<br>destination is `128`-byte aligned.
8. Program each physical `128`-byte unit once. Accumulate smaller data in a RAM page and pad the final page with `0xFF` before programming, avoiding Flash error from repeated programming of a page.
9. Perform readback after API success and read-mode restoration<br>verify the whole-image checksum after all data. Call `R_FLASH_HP_Close()` only when usage is complete and idle is confirmed.
10. Validate updates in standalone operation. Terminate the debug session and power-cycle before assessing Host streaming<br>a debugger-stopped CPU is not a valid streaming test.

#### 3. Boot-to-App and optional App-to-Boot

1. raw-image checks in Boot require aligned MSP in allowed RAM, reset-vector Thumb bit `1`, and entry/nonblank IRQ handlers inside App bounds.
2. Follow `Ra6m3LaunchApp()` in the [complete handoff source](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/device/ra6m3_handoff.c), preserving CPU cleanup and the naked assembly branch.
3. Stop data, GPT, Log and SysTick<br>disable/clear NVIC pending and clear PendSV/SysTick pending. App's own FSP startup rebuilds ICU event links.
4. Disable Boot stack monitoring before changing MSP, preserving the source SPMON unlock/disable sequence. PRIMASK cannot block an NMI caused by incorrect stack bounds.
5. Establish the App-entry cookie, set VTOR to `0x10400` and reset required FPU state. assembly sets MSP, CONTROL/BASEPRI/FAULTMASK and branches to App's reset handler.
6. After a complete reply, App's return adapter calls `Ra6m3RequestReset(RA6M3_RESET_ENTER)` in foreground. Preserve magic/reason/complement, barriers and `NVIC_SystemReset()` rather than calling Boot main.
7. Boot startup preserves the RAM request before ordinary BSS clearing and consumes it. `Ra6m3TakeBootRequest()` checks software reset/POR and clears the request and sticky reset flags to prevent unintended Boot retention.
8. Without an App return service, Boot still needs an explicit hardware recovery condition and must remain updateable with an invalid App. A PC Tool cannot supply absent device functionality.

[RA6M3 Boot project](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART) · [RA6M3 App project](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
