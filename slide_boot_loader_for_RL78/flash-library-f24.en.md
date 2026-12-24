[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RL78/F24 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library-f24.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-f24)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-f24"></a>

### F24: RFD Type02 setup steps

[Common workflow and acceptance](flash-library.html#flash-library-workshop) · [CS+ project creation](flash-library.html#flash-csplus) · [IRQ/return arrangement](flash-library.html#flash-rl78-handoff)

- Device `R7F124FPJ5xFB`
- this path uses the serial example's CPU `40 MHz`. Do not substitute the CAN comparison example's `4 MHz`.

1. Create the projects with the CS+ steps in the shared section. Add this project's `RFDRL78T02/include` and common/Code Flash sources, preserving their CC-RL settings.
2. Follow the [complete adapter](https://github.com/released/RL78_F24_ISP_Boot_loader_UART/blob/main/hal/flash/f24_flash.c) and [RFD Type02 manual](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111). After confirming CPU clock, call `R_RFD_Init(40U)`.
3. Separate ROM sections `RFD_DATA_n`, `RFD_CMN_f`, `RFD_CF_f` and `DRAM_f` from their RAM execution sections in the linker. The current Boot RAM group starts at `0xF9F00`<br>verify actual intervals in the map.
4. startup must copy ROM sections to RAM before the first Flash call. The current F24 handwritten projection is `generated_projection/cstart.asm`<br>editing only the original SC startup does not change the linked implementation.
5. Place adapter `execute()`, `wait_end()`, failure reset and required constants together in the `DRAM` execution area. The entire Flash programming mode call chain must avoid Code Flash.
6. Save IRQ state and execute DI before entering `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`. Erase at `0x2000` uses block `8` through `R_RFD_EraseCodeFlashReq()`.
7. Wait through `R_RFD_CheckCFDFSeqEndStep1()` and `R_RFD_CheckCFDFSeqEndStep2()`, obtain error status and call `R_RFD_ClearSeqRegister()`. Retain the adapter's bounded waits and failure reset.
8. Program a four-byte RAM buffer at a four-byte-aligned address through `R_RFD_WriteCodeFlashReq()`, using the same completion sequence.
9. Switch to and confirm `R_RFD_ENUM_FLASH_MODE_CODE_TO_NONPROGRAMMABLE` before returning to a Flash-resident caller, readback or restoring IRQ. A failed transition uses the RAM reset path.
10. App text starts at `0x02200`, with IRQ slots from `0x02000`. Match handoff RAM `0xFF710`/`16` bytes with startup clear ranges and vector ownership.

[F24 Boot project and settings](https://github.com/released/RL78_F24_ISP_Boot_loader_UART) · [F24 App startup/IRQ reference](https://github.com/released/RL78_F24_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
