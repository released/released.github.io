[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RL78/G22 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library-g22.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-g22)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-g22"></a>

### G22: RFD Type01 setup steps

[Common workflow and acceptance](flash-library.html#flash-library-workshop) · [CS+ project creation](flash-library.html#flash-csplus) · [IRQ/return arrangement](flash-library.html#flash-rl78-handoff)

Device `R7F102GGE2DFB`, CPU `32 MHz`, using G22 RFD Type01 with a `2 KiB` erase unit.

1. Create the projects with the CS+ steps in the shared section. Add this project's `RFDRL78T01/include` and common/Code Flash sources rather than G16 RFSP.
2. Follow the [complete adapter](https://github.com/released/RL78_G22_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and [RFD Type01 manual](https://www.renesas.com/en/document/man/renesas-flash-driver-rl78-type-01-users-manual-rl78g23). After clock confirmation, call `R_RFD_Init(32U)`.
3. Boot ROM starts at `0x000D8`. data/BSS starts at `0xFEF20`, RAM execution sections at `0xFF400`, stack at `0xFFC20`, and handoff at `0xFEF10`/`16` bytes.
4. startup copies `RFD_DATA_n`, `RFD_CMN_f`, `RFD_CF_f` and `DRAM_f` to matching RAM sections. Preserve adjacent `RFD_EXEC_TAIL` with `10` prefetch bytes.
5. Follow F24's RAM call-chain/IRQ-preservation pattern using this device's driver, addresses and enums. The block number for erase at `0x2000` is `0x2000 >> 11 = 4`, rather than F24's `8`.
6. Use programming mode `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`<br>this project's adapter handles four-byte program, both seq end stages, error status and clear register.
7. Before returning, switch to and confirm `R_RFD_ENUM_FLASH_MODE_UNPROGRAMMABLE`. Do not copy the F24 mode name into G22.
8. App text starts at `0x02200`, IRQ slots at `0x02000`<br>use complete `g22_boot_vectors.asm` and App mapping. Apply the RL78 request/reset/consume sequence in the shared section to remain in Boot.
9. The protected tail starts at `0x0F800`<br>reserve the full `2 KiB` block rather than a `1 KiB` debug tail.

[G22 Boot project and settings](https://github.com/released/RL78_G22_ISP_Boot_loader_UART) · [G22 App startup/IRQ reference](https://github.com/released/RL78_G22_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
