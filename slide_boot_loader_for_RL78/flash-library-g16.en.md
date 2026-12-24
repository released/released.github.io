[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RL78/G16 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library-g16.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-g16)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-g16"></a>

### G16: RFSP Type01 setup steps

[Common workflow and acceptance](flash-library.html#flash-library-workshop) · [CS+ project creation](flash-library.html#flash-csplus) · [IRQ/return arrangement](flash-library.html#flash-rl78-handoff)

- Device `R5F121BCAFP`, CPU `16 MHz`, Code Flash `32 KiB`, RAM `2 KiB`. Retain Boot `8 KiB`
- this path does not enlarge Boot to `32 KiB`.

1. Create the projects with the CS+ steps in the shared section. Add `RFSPRL78T01/include` and common/Code Flash sources<br>do not add the F24/G22 RFD driver.
2. Use the [complete adapter](https://github.com/released/RL78_G16_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and [Renesas Flash library selection](https://www.renesas.com/en/software-tool/code-flash-libraries-flash-self-programming-libraries) for G16 RFSP Type01. After clock confirmation, call `R_RFSP_Init(16U)`.
3. G16 uses CPU stall mode<br>do not copy the F24 library RAM scheme into `2 KiB` RAM. The Host must still wait for each Flash operation before sending the next segment.
4. Ordinary Boot ROM starts at `0x000D8`, App text at `0x02200`. data/BSS starts at `0xFF720`<br>reserve `512` stack bytes from `0xFFC20`, with saddr from `0xFFE20`.
5. Handoff RAM is `16` bytes at `0xFF710`<br>exclude it from data/BSS clearing. Retain the selected device's CC-RL option bytes, especially rather than substituting IAR no-WDT values.
6. Save IRQ state, execute DI and enter `R_RFSP_ENUM_FLASH_MODE_CODE_PROGRAMMING`. Erase at `0x2000` uses block `8` through `R_RFSP_EraseCodeFlashReq()`.
7. Wait for both seq-end stages and read seq error status. Program with `R_RFSP_WriteCodeFlashReq()`, using four-byte-aligned addresses and RAM buffers.
8. Confirm `R_RFSP_ENUM_FLASH_MODE_NONPROGRAMMABLE` before restoring IRQ and readback. The adapter's critical-section Exit does not execute EI independently, preserving the outer owner's IRQ restoration.
9. Configure complete `g16_boot_vectors.asm` and App IRQ tables, following the RL78 handoff in the shared section. App ends at `0x07C00`<br>a successful Boot compile does not establish spare capacity or stack safety.

[G16 Boot project and settings](https://github.com/released/RL78_G16_ISP_Boot_loader_UART) · [G16 App startup/IRQ reference](https://github.com/released/RL78_G16_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
