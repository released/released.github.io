[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot/App porting and Flash

- [Porting starting point](#porting-start)
- [Flash and RAM execution](#flash-ram)
- [Startup and application entry](#startup-porting)

<a id="porting-start"></a>

## Porting starting path

[Boot Flash partition resize examples](#boot-partition-resize)

1. Start with `Sample_Project_RA6M3_UART_printf` for independent Log, 1-ms GPT0 and LED.
2. Select a Transfer interface and check binary RX/TX and diagnostic counters.
3. Define matching Boot/App Flash, RAM, vectors and Metadata contracts.
4. Integrate the Flash adapter and inspect the RAM closure of all busy-time IRQs, helpers and constants.
5. Install the Boot programmer image, then update App BIN through the Tool.
6. Record default/large BIN, reset and fault evidence separately in [experiments](experiments.html).

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## Resize the Boot Flash partition

This example uses the UART Boot/App pair on EK-RA6M3 v1/R7FA6M3AH3CFC. I2C and Xmodem use the same partition concepts, with settings owned by each project.

- The current Boot reservation is 64 KiB, with App starting at `0x10000`.
- The 32/128 KiB layouts are porting designs. They do not establish successful compilation or board acceptance for either layout.
- A partition change requires coordinated Boot, App, image tools and PC validator changes, followed by programmer installation of the new Boot.
- The complete App BIN includes entry, Metadata, descriptor, vectors, code, padding and CRC32. Capacity is larger in scope than application code alone.

### Files and configuration

Paths are relative to the selected `Sample_Project_RA6M3_ISP_Boot_loader_UART` and its `_app` project. Other interfaces substitute their project names while retaining data and Log configuration.

| File | Role | Required changes |
| --- | --- | --- |
| `src/hal/image/ra6m3_image_layout.h` | Boot／App | `RA6M3_IMAGE_BOOT_SIZE`, `RA6M3_IMAGE_APP_START`<br>Capacity is the reserved-region start minus the App start |
| `src/hal/image/image_metadata_profile.c` | Boot／App | The existing arrays contain numeric App start, capacity and Boot reservation constants<br>Update `g_image_metadata_contract` and the App's `g_app_metadata` |
| `src/image_metadata_config.h` | Boot／App | Check the capacity alias and minimum image length<br>`IMAGE_BOOT_VERSION` is a version, not a partition address |
| `scripts/prepare_linker.ps1` | Each project's local copy | Boot Flash limit and RAM-code load-source limit<br>App header, vector gap, code start and length |
| `scripts/package_image.ps1` | App | `Write-AppHex` base, App length limit and capacity-test list<br>Repackage size/CRC32 and HEX addresses |
| `scripts/verify_boot_startup.ps1` | Boot | Move the reset/bootstrap range check to the new Boot limit<br>Keep the RAM-copy-before-FSP check |
| `src/hal/flash/ra6m3_flash.c` | Boot | Physical block count and range in `Ra6m3FlashErase`<br>Preserve the 128-byte writer, FACI protection and RAM closure |
| `.cproject`、`makefile.targets` | Boot／App | Check existing linker/pre/post-build bindings<br>`Debug/isp_layout.lld` is generated output and is not edited directly |
| Tool：`firmware/common/isp_ra6m3/ra6m3_image_layout.h`、`src/core/image_vectors.h` | PC validator | Current A3V1 validation fixes the 64 KiB geometry<br>Add a recognized partition configuration and pair checks while retaining the current configuration |

### Two partition examples

Keep the 2 MiB Code Flash, final 32 KiB protected region and existing A3V1 relative offsets. The protected region still starts at `0x1F8000`.

| Item | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot range | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| `RA6M3_IMAGE_BOOT_SIZE`／`RA6M3_IMAGE_APP_START` | `0x8000` | `0x20000` |
| Complete App capacity | `0x1F0000`，2,031,616 bytes／1984 KiB | `0x1D8000`，1,933,312 bytes／1888 KiB |
| Metadata／descriptor | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| VTOR vectors/code start | `0x8400`／`0x8600` | `0x20400`／`0x20600` |
| Boot `FLASH_LENGTH` | `0x7BC0` | `0x1FBC0` |
| App `FLASH_START`／`FLASH_LENGTH` | `0x8600`／`0x1EFA00` | `0x20600`／`0x1D7A00` |
| App `FLASH_GAP_START`/length | `0x8400`／`0x200` | `0x20400`／`0x200` |
| App `APP_HEADER` start/length | `0x8000`／`0x400` | `0x20000`／`0x400` |

`FLASH_LENGTH` is a linker-region length, not the whole Boot or App capacity. The current FSP Boot code region starts at `0x440`, so the Boot length is the partition limit minus `0x440`. The App code region starts at the App base plus `0x600`.

32 KiB header example:

```c
#define RA6M3_IMAGE_APP_START (0x00008000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00008000UL)
```

128 KiB header example:

```c
#define RA6M3_IMAGE_APP_START (0x00020000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00020000UL)
```

Keep the existing subtraction formula for `RA6M3_IMAGE_APP_CAPACITY`. `RA6M3_IMAGE_FLASH_SIZE`, the Metadata offset, RAM cookie and FSP physical-region definitions keep their original meanings.

### Erase differences in the 32 KiB example

- FSP `num_blocks` counts physical blocks, not the size of an ISP logical range.
- Physical blocks in `0x00000–0x0FFFF` are 8 KiB, with 32 KiB blocks from `0x10000` onward.
- When retaining the ISP 32-KiB logical erase unit, the first range `0x8000–0xFFFF` requires four 8-KiB blocks.
- Current `Ra6m3FlashErase` calls `R_FLASH_HP_Erase(..., 1U)`, which erases only 8 KiB at `0x8000`. The backend block count must change along with the header.
- From `0x10000`, each 32 KiB range still maps to one physical block. The App base for a 128-KiB Boot already lies in this region.

Sources: [FSP Flash HP API](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html) and the project's `ra/fsp/src/bsp/mcu/ra6m3/bsp_feature.h`. Follow the actual device geometry rather than changing the vendor FSP region definitions to fit the partition.

### IDE changes, rebuild and installation

1. Preserve the original Boot/App pair and recovery image. Create a porting pair for the same interface and list the new Boot limit, App start and protected tail.
2. Update both layout headers and metadata arrays. Keep the relative Metadata `+0x100`, descriptor `+0x200`, vector `+0x400` and code `+0x600` offsets.
3. Update header/gap/code regions and ASSERT checks in `prepare_linker.ps1`. Both the Boot Flash limit and RAM load-source limit use the new partition. Preserve the checks.
4. Update the Flash backend, packaging limit, HEX base and test BIN size list together. The 128-KiB example must exclude valid capacity-test images larger than 1888 KiB.
5. Extend PC RA6M3 partition recognition and vector validation. The current GUI has no option to turn 64 KiB into an arbitrary size. Firmware-only changes are rejected by the current Tool.
6. Select the Boot and App projects separately in e² studio and Rebuild each. Check the actual ELF/map, generated linker, metadata, complete vectors, Boot RAM closure and CRC32.
7. Install the new Boot with the on-board J-Link or a suitable programmer, then update with the matching Tool/App BIN. App-only build must preserve the newly built Boot. A preservation list for the old Boot is not pairing evidence.

See [partition-change acceptance](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks). Also check the initial four-block erase in the 32-KiB example and continuous writes on both sides of `0x10000`.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="flash-ram"></a>

## Flash and RAM execution

- FSP Flash HP owns the Code Flash PE chain; the Boot adapter checks ranges and ordering.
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
- Timer ISR counts and raises flags; foreground handles LED, Log and ISP dispatch.
- After FSP generation, inspect data/Log pin assignments, IRQ binding and the linker.
- Normal builds preserve FSP settings.

[RAM cookie and Cortex-M handoff](architecture.html#boot-app-handoff).

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
