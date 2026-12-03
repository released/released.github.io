[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot/App porting and Flash

- [Porting starting point](#porting-start)
- [Flash and RAM execution](#flash-ram)
- [Startup and application entry](#startup-porting)

<a id="porting-start"></a>

## Porting starting point

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](experiments.html?lang=en).

<a id="flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain; the Boot adapter checks ranges and ordering.
- START validates/opens the session. Each 32-KiB App block is erased on its first WRITE.
- The page writer combines ordered 4-byte input into 128-byte pages and FF-pads the final page.
- Flash failure latches the session without replaying a possibly executed write.
- Busy-time SCI/IIC/GPT code, callbacks, relevant constants and helpers must execute from RAM.
- Retain at least 12 initialized bytes after SRAM-executed code and inspect the actual ELF.
- [Fixed regions and tail protection](reference.html?lang=en#ra6m3-memory-map).

<a id="startup-porting"></a>

## Startup and application entry

- Preserve FSP startup, warm-start, clock and reset-source logic.
- Use the BSP soft-reset clock setting without skipping required initialization through `BSP_CFG_SKIP_INIT`.
- Exclude the RAM cookie from stack/BSS/data initialization and validate its reset source.
- Retain `hardware_init()`, `loop()`, `tmr_1ms_IRQ()` and `SendChar()`.
- Timer ISR counts and raises flags; foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pins, IRQ bindings and linker placement. Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](architecture.html?lang=en#boot-app-handoff).

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
