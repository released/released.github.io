[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# Flash and IDE tutorial for a custom protocol

Keep a custom Host and protocol while creating independent Boot / App projects.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF (Traditional Chinese)](FLASH_LIBRARY_WORKSHOP_RL78_zh-Hant.pdf) · [PDF (English)](FLASH_LIBRARY_WORKSHOP_RL78_en.pdf)
<!-- FLASH_WORKSHOP_DOWNLOADS_END -->

<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="flash-library-workshop"></a>

## Custom protocol: Flash library and IDE walkthrough

This path covers Renesas Boot/App projects, Flash library integration and handoff for a design with an existing custom Host and production protocol.

- The example Metadata, ISP Tool, INFO, ENTER and update packets are not prerequisites.
- The retained platform mechanisms are CPU startup, Flash drivers, RAM execution, interrupts and handoff.
- Addresses below retain the current serial examples' conservative partitions. Unused Metadata/descriptor areas can contain `0xFF`<br>those fields do not authorize startup.
- These are project-creation and design examples. Existing board results do not establish acceptance of a new project, custom protocol or partition.

### Reading order and deliverables

1. Complete the common workflow, then follow the selected model's IDE, library and handoff steps in the model detail pages.
2. Create independent `Boot` and `App` projects and a shared `boot_layout.h` contract.
3. Complete Flash and handoff before connecting the custom protocol adapter.
4. Produce the Boot installation HEX/MOT/ELF, the App installation image and a raw BIN for a fixed range.
5. Validate on the selected board and Host in the acceptance order in the common acceptance steps.

### Common step 1: fix the memory contract

Ranges below are half-open: the start is included and the end is excluded. Updates must not erase or program at/after `APP_LIMIT` or before `APP_BASE`.

| Model | `APP_BASE` | `APP_LIMIT` | erase/program units | App entry/vectors in this walkthrough |
| --- | --- | --- | --- | --- |
| F13 | `0x02000` | `0x1FC00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| F24 | `0x02000` | `0x3FC00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G16 | `0x02000` | `0x07C00` | `1024`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G22 | `0x02000` | `0x0F800` | `2048`／`4` bytes | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| RH850/F1KM-S1 | `0x10000` | `0x100000` | App `32768`／`256` bytes | entry `0x10000`<br>EBASE `0x10200`<br>INTBP `0x10400` |
| RA6M3 | `0x10000` | `0x1F8000` | App `32768`／`128` bytes | vectors `0x10400`<br>code `0x10600` |

1. Put the selected row's `APP_BASE`, `APP_LIMIT` and erase/program units in `boot_layout.h`. Include this contract in both Boot and App.
2. Set the same addresses and lengths in the linker. Source constants do not relocate linker sections automatically.
3. Reserve the IRQ, library and handoff RAM specified by the model steps. Neither startup may clear the handoff area.
4. Check the map: the highest Boot load address is below `APP_BASE`, and all App load addresses lie inside its range.
5. For a partition change, complete the [partition changes and limits](flash-partition.html#boot-partition-resize) before continuing.

### Common step 2: create projects independent of the example protocol

1. Create two IDE projects using the model steps, with the same MCU, compiler, clock and board.
2. First verify GPIO, timer and independent Log in each ordinary project. ISR code counts or raises flags<br>foreground code performs the work.
3. Relocate App to the listed addresses and add the model's startup/IRQ/handoff mechanisms. First install Boot and App with a programmer to establish handoff.
4. Add the Flash library and adapter to Boot. An ordinary App needs only the return request and reset, rather than the complete Flash library.
5. Exclude the example `hal/isp` parser, `image_metadata.c`, `image_metadata_profile.c` and pre/post-build steps that generate update BINs.
6. If the Flash adapter includes `user_def.h` or an image header, bind its geometry dependencies to equal constants in `boot_layout.h`. Preserve range checks and vendor types.
7. Retain vendor startup, section copy, option bytes, BSP and Flash library source required by the IDE. After peripheral generation, check each vector/callback has one implementation.

### Common step 3: fixed-length raw BIN and startup validation

This walkthrough gives a concrete configuration without the example Metadata: fill the App range and store a little-endian CRC32 in its final four bytes. An existing product may substitute its own integrity format.

1. Set the App linker's usable end to `APP_LIMIT - 4`, reserving the checksum footer.
2. Extract addressed data for `[APP_BASE, APP_LIMIT - 4)` from the App HEX/MOT/ELF. Fill holes with `0xFF`<br>do not treat the whole programmer file as raw bytes.
3. Use CRC32 with reflected polynomial `0xEDB88320`, initial `0xFFFFFFFF` and final XOR `0xFFFFFFFF`, excluding the final four bytes.
4. Append that checksum to the BIN. Its total length must equal `APP_LIMIT - APP_BASE`. Host and Boot validate the same range.
5. For first installation with a programmer, App HEX/MOT must also contain the same checksum at `APP_LIMIT - 4`. This walkthrough's Boot startup rejects an ordinary App output without that footer.
6. At startup, Boot checks the entry/vectors and recomputes the checksum from Flash. A blank image, invalid entry or checksum mismatch keeps Boot active.
7. Start an update by erasing the first App block to invalidate the old entry, then complete the remaining erase/program sequence. Launch only after page checks and the whole-image checksum succeed.

- A single App area permits recovery through Boot after an update failure
- it does not provide old-App rollback or cryptographic validation. CRC is not firmware-origin authentication.

### Common step 4: the custom protocol boundary

The custom protocol adapter supplies four events below. These names describe software boundaries in the walkthrough, not required changes to existing wire commands.

| Event | Complete Boot platform operation | Reply timing |
| --- | --- | --- |
| begin | Check update length and target range<br>Initialize library<br>Reject busy or mismatched state | May reject before erase/program<br>Accept data only on success |
| data | Stage data in RAM buffer<br>Erase the block before complete program units<br>Compare readback | After program and readback complete |
| finish | Pad the final program unit<br>Check total length and Flash checksum<br>Restore read mode | After all checks complete |
| return | App finishes data/reply transmission<br>Record the one-shot Boot request and reset | Only reset after the complete reply leaves the peripheral |

- Before each call, check `address >= APP_BASE`, `length <= APP_LIMIT - address` and alignment. Check the address upper bound before subtraction to prevent integer overflow.
- Keep the buffer valid for the complete library call. Fill the last page with `0xFF` first and program each physical unit only once.
- Apply the model-specific receive/reply strategy during Flash busy time. Continuous streaming that worked on another platform may lose data on this platform.
- Do not automatically repeat erase/write after a library error, cancellation or timeout. Preserve the original status, establish read mode and actual affected range, then let the existing protocol control recovery.

### Common step 5: Flash operations owned by App

Boot normally programs App during firmware update. For App-owned parameter storage, do not use Boot's App-erase API on the currently executing program area.

1. Reserve a complete erase block in the linker contract and subtract it from App capacity.
2. Prefer Data Flash when supported by the device. Code Flash and Data Flash differ in APIs, units, BGO and read restrictions.
3. For Code Flash, build a separately bounded adapter with the same model-specific RAM/IRQ/busy rules. Exclude executing App code and Boot from erase ranges.
4. Allow one Flash owner at a time. Finish parameter writes or updates before transferring library ownership<br>do not call concurrently from an ISR or two tasks.

### Acceptance and failure-check order

1. Inspect partitions, startup, RAM copy ranges, stack, handoff RAM and IRQ in the IDE map before executing Flash operations.
2. Install Boot and App with a programmer, close the debug session and power-cycle. Confirm Boot launches App and timer/data/Log interrupts work.
3. Use the custom Host for discovery/status and return only. Confirm App returns to Boot after a complete reply. Without return support, use a hardware recovery condition to enter Boot.
4. First test erase, blank check, one-page program and readback in the final allowed App block. Do not test on Boot or option areas.
5. Update a small image, then a maximum-size image. Compare original Host bytes, Flash readback and whole-image checksum rather than relying on an ACK alone.
6. After power interruption/cancellation during update, startup must remain in Boot. Test first/last pages, wrong addresses, overflow, duplicate/missing pages and incorrect checksum.
7. For library initialization failure, inspect MCU, clock, voltage, library Type and work RAM. For post-write execution failure, inspect read mode, vectors, stack, entry and the actual downloaded image.

- When installing RL78 with CS+ Debug, retain the listed tail area for the debug monitor. To use that capacity, follow the partition chapter's RFP installation path
- merely unplugging the debugger is insufficient.

<a id="flash-csplus"></a>

### RL78: create two projects in CS+

1. Use `File → New → Create New Project` for independent Boot and App projects. Select `RL78`, `CC-RL` and the full part number in the selected model's steps.
2. Select the compiler in Project Tree and add this project's include directories, library and sections in Property compile/link settings. Labels may follow the installed IDE language.
3. F13 uses Code Generator. F24, G16 and G22 use their own Smart Configurator settings for clock, timer and required data peripherals, then include the generated code.
4. Use `Add → Add Files` in the file groups for the library, adapter, startup and vector files listed in the model detail pages. Exclude duplicate startup/vector sources and sources from the other project.
5. Configure Boot/App section starts and ROM-to-RAM copy pairs in the linker. The map must identify each execution and storage range.
6. Keep device-correct option bytes/security ID in the projects. App installation/update ranges exclude Boot's low-address option area.
7. Use `Build → Rebuild Project` on the selected project and inspect its output directory, map, HEX and timestamp. Bind programming to that exact output path rather than assuming the last debug session uses it.

<a id="flash-rl78-handoff"></a>

### RL78: common IRQ and return arrangement

1. Boot owns hardware reset/normal vectors. App must not emit a second table at hardware vector addresses.
2. Retain the selected project's `*_boot_vectors.asm`, App `app_irq_table.inc`, `app_irq_config.h` and `app_irq_handlers.h`. Each vector has a four-byte `BR !!handler` slot.

For the custom-format App, retain the IRQ wrapper without the Metadata assembly emission:

- In F13/G16/G22 `ftable_RL78_*.asm`, retain `app_irq_table.inc` and remove the Metadata data area beginning with `.appmeta .CSEG AT APP_MANIFEST_TABLE`. In `ftable.inc`, retain only the vector binding `FLASH_TABLE .EQU 0x2000`.
- F24 Metadata is in `ftable.inc`<br>remove its `.appmeta` data area. Keep `app_irq_table.inc` in `ftable_RL78_F24.asm` and place `.app_vectors` at `0x02000` in the linker.
- Exclude the original example's full image-generation hook so a later build does not restore Metadata. Keep every vector slot<br>do not remove the table with the metadata area.
3. The App table's reset slot is at `APP_BASE`<br>a normal-vector slot is at `APP_BASE + 2 * vector`. For example, G16 timer vector `0x1C` maps to `0x2038`.
4. For a new ISR, update App handler mapping, generate the complete table and verify branches/RETI in the map/disassembly. Keep a default ISR for unused vectors.
5. After raw-image validation, Boot stops data/timer activity, executes DI, writes the handoff signature and App owner `0x55`, then branches to `APP_BASE` through the selected assembly's `Device_Jump()`.
6. App enters startup through its reset slot and initializes its stack, data/BSS and peripherals. A direct `main()` call bypasses required startup work.
7. After the custom return event, App waits in foreground for complete reply transmission and Flash idle, writes `0xAA55AA55` at handoff offset `+12`, then uses the selected project's `IspBoardReset()`.
8. Boot startup captures and consumes the request, clears it and sets IRQ owner to Boot `0xAA`. A valid request keeps Boot active rather than immediately launching App when the App checksum is correct.

After stopping peripherals and writing handoff and owner as described above, use the minimal CC-RL branch helper below. Add this assembly file to Boot and retain only one `_Device_Jump` definition.

```asm
.PUBLIC _Device_Jump
.SECTION .text, TEXT
_Device_Jump:
    DI
    BR !!0x02000
```

- The existing F24 helper already stops peripherals and writes handoff
- retain it without adding a duplicate. If another project has only a C extern declaration without an assembly body, add the definition above and confirm the map resolves it in this project.

- These RAM owner / request are local startup / IRQ contracts, independent of the wire protocol and example Metadata format.
- This contract may be replaced, but Boot / App, startup and the vector dispatcher must be updated together.



<!-- TASK_AID_BEGIN -->
### Choose a model implementation

- [RL78/F13](flash-library-f13.html#flash-only-f13)
- [RL78/F24](flash-library-f24.html#flash-only-f24)
- [RL78/G16](flash-library-g16.html#flash-only-g16)
- [RL78/G22](flash-library-g22.html#flash-only-g22)
<!-- TASK_AID_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
