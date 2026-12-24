[Knowledge base](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# Boot / App project and handoff reference

Look up linker, startup, Flash, RAM and project handoff requirements.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/boot-app-contract.html) · [RH850](../slide_boot_loader_for_RH850/boot-app-contract.html) · [RA6](../slide_boot_loader_for_RA6/boot-app-contract.html) · [U5L](../slide_boot_loader_for_U5L/boot-app-contract.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->



<a id="flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain<br>the Boot adapter checks ranges and ordering.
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
- Timer ISR counts and raises flags<br>foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pin assignments, IRQ binding and the linker.
- Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](architecture.html#boot-app-handoff).

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
