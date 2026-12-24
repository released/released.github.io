[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RL78/F13 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library-f13.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-f13)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-f13"></a>

### F13: FSL Type01 setup steps

[Common workflow and acceptance](flash-library.html#flash-library-workshop) · [CS+ project creation](flash-library.html#flash-csplus) · [IRQ/return arrangement](flash-library.html#flash-rl78-handoff)

- Device `R5F10BMG`
- this walkthrough retains the serial example's CPU `32 MHz` and Boot `8 KiB`.

1. Create the projects with the CS+ steps in the shared section. Add vendor `FSL/lib/fsl.lib`, `fsl.h` and `fsl_types.h`<br>use this project's `FSL/lib` for include/library search paths.
2. Use the [complete Flash adapter](https://github.com/released/RL78_F13_ISP_Boot_loader_UART/blob/main/hal/flash/fsl_flash_interface.c) as the adapter reference. `init_fcl()` is its historical function name<br>the implementation uses FSL.
3. After confirming clock/PLL operation, set descriptor values `FULL_SPEED_MODE`, `FREQUENCY_32M` and `INTERNAL_MODE`. Call `FSL_Init()` and require `FSL_OK`.
4. Call `FSL_Open()`, `FSL_PrepareFunctions()` and, when extension functions are needed, `FSL_PrepareExtFunctions()`. Do not erase/program before preparation completes.
5. Retain Boot linker sections `FSL_FCD`, `FSL_RCD`, `FSL_BCD` and `FSL_BECD`, with ROM starting at `0x000D8`. Ordinary data/BSS starts at `0xFE500`<br>reserve `.boot_info` at `0xFF700`.
6. Check the selected part's self-RAM in the [FSL manual](https://www.renesas.com/en/document/mat/rl78-family-flash-self-programming-library-type01-users-manual)<br>do not allocate ordinary variables in the library work area. This configuration uses internal status checking and masks ordinary interrupts during Flash operations.
7. For erase at `0x2000`, the block number is `0x2000 >> 10 = 8`. Call `FSL_Erase(8)` only when `FSL_BlankCheck(8)` reports a blank-check error<br>stop on other errors.
8. Use `__near fsl_write_t` and a RAM source for programming. destination `0x2000` and word count `1` specify four bytes. Check `FSL_Write()` and perform readback of those four bytes.
9. End the library lifecycle with `FSL_Close()`, establish readable Flash and restore IRQ state. The custom Host sends a segment and waits for its completion reply during this interval.
10. Retain ordinary App text at `0x02200`, with complete IRQ slots from `0x02000`. Handoff RAM is `16` bytes at `0xFF710`<br>apply the RL78 handoff steps in the shared section.

- The FSL self-RAM for this F13 part is `0xFDF00..0xFE2FF`<br>do not allocate ordinary data there.
- The [vendor self-RAM list](https://www.renesas.com/en/document/mat/rl78-family-self-ram-list-flash-self-programming-library-rev305) also excludes stack, library buffer / arguments, ISR branch destination and DMA source / destination from `0xFFE20..0xFFEDF` during programming.

[F13 Boot project and settings](https://github.com/released/RL78_F13_ISP_Boot_loader_UART) · [F13 App startup/IRQ reference](https://github.com/released/RL78_F13_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
