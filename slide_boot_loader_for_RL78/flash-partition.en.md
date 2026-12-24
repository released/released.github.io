[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# Resize the Boot Flash partition

Update Boot, App, IRQ and image ranges together for the selected model.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-partition.html) · [RH850](../slide_boot_loader_for_RH850/flash-partition.html) · [RA6](../slide_boot_loader_for_RA6/flash-partition.html) · [U5L](../slide_boot_loader_for_U5L/flash-partition.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html)
<!-- TASK_AID_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## Resize the Boot Flash partition

- The parameters below use UART reference-project names.
- For another interface, replace project names in subsequent steps with the [selected Boot/App pair](project-integration.html#profile-porting-paths)<br>Use that interface table's generator and IRQ settings.

- Boot reservation is a partition limit
- actual usage comes from the linker map. A partition change affects the App start, vector dispatch, Metadata, erase/write protection and image packaging together. Changing a length alone is insufficient.

- The main example uses G22 UART Boot/App, moving from the current 8 KiB to 16/32 KiB.
- These two partitions are porting designs. They do not establish successful compilation or board acceptance.
- F13/F24/G16 use the same checking process, with capacity calculated for the actual part.
- Basic examples own their fixed partitions, manual table and checksum flows. Their filenames and values differ from the ISP Metadata projects in this section.

### Files and configuration

Paths are relative to the selected `RL78_G22_ISP_Boot_loader_UART` and its `_app` project. Each interface keeps its Boot/App pair consistent and generates its own outputs.

| File | Role | Required changes |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`, `IMAGE_APPLICATION_CAPACITY`, `IMAGE_RESERVED_SIZE`<br>Keep the physical Flash and erase size correct for the MCU |
| `generate_irq_contract.ps1` | F13/G16/G22 pairs | Current IRQ ABI check fixing the start at `0x2000`<br>App table base and Boot ISR comparison addresses in the dispatcher |
| `LinkOptionStart-0` in App `.mtpj` | App | Code starts at App base plus `0x200`<br>Update the split HEX output range |
| `ftable.inc`, `app_metadata.generated.asm` and Boot vector ASM | Generated files | Regenerate from configuration<br>Do not hand-edit files overwritten by the next build |
| `generate_update_image.ps1`、`generate_test_bins.ps1` | App | Input HEX/output names, capacity, Boot preservation paths and CRC32<br>Applying padding to an old App BIN does not create an image for the new partition |
| `verify_boot_budget.ps1`、`post_build.ps1` | Boot／App | New Boot limit with at least 512-byte spare<br>Keep ROM/RAM and packaging checks |
| `hal/device/user_def.h`、`hal/flash/device_flash.c` | Boot | Check the sources of `APP_FLASH_START`/`FLASH_UPDATE_MAX_SIZE`<br>Retain the MCU's library, erase unit and protected tail |
| F24：`tools/prepare_projects.ps1`、`device_common.ps1`、`package_images.ps1` | F24 pairs | These F24 owners generate table/metadata/images<br>Update the fixed 8-KiB guard, dispatcher and output ranges |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | Check that the IRQ ABI remains recognized<br>BIN and live Boot must use the same partition |

F13/F24 CAN and CAN FD tools with the same names may differ from the UART projects. Follow the selected `.mtpj` pre/post-build commands to the owner rather than sharing generated files across projects.

<a id="boot-partition-g22"></a>

### Two partition examples

- This G22 example has 64-KiB Code Flash and protects the final complete 2-KiB erase block: `0xF800–0xFFFF`.
- App capacity is the protected-region start minus the App start, including vectors, Metadata, code, padding and the final four CRC32 bytes.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0000–0x3FFF` | `0x0000–0x7FFF` |
| App start/`IMAGE_RESERVED_SIZE` | `0x4000` | `0x8000` |
| `IMAGE_APPLICATION_CAPACITY` | `0xB800`，47,104 bytes／46 KiB | `0x7800`，30,720 bytes／30 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| Boot high-address guard | `< 0x3E00`, 512 bytes spare | `< 0x7E00`, 512 bytes spare |
| Suggested installation HEX range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |

16 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x04000UL)
#define IMAGE_APPLICATION_CAPACITY (0x0B800UL)
#define IMAGE_RESERVED_SIZE (0x04000UL)
```

32 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x08000UL)
#define IMAGE_APPLICATION_CAPACITY (0x07800UL)
#define IMAGE_RESERVED_SIZE (0x08000UL)
```

G22 `IMAGE_ERASE_BLOCK_SIZE` remains `0x800`. The Boot `IMAGE_RESERVED_SIZE` and the Flash protected-tail size represent different regions.

| Current UART example | Code Flash/protected tail | App capacity with 16-KiB Boot | App capacity with 32-KiB Boot |
| --- | --- | --- | --- |
| F13 | 128 KiB／1 KiB | 111 KiB | 95 KiB |
| F24 | 256 KiB／1 KiB | 239 KiB | 223 KiB |
| G16 | 32 KiB／1 KiB | 15 KiB | No valid App space<br>not applicable |
| G22 | 64 KiB／2 KiB | 46 KiB | 30 KiB |

This table is partition arithmetic, not a guarantee that the current Boot/App fits. For a second valid G16 layout, a 12-KiB Boot gives App start `0x3000`, capacity `0x4C00`/19 KiB, Metadata `0x3100` and code `0x3200`.

### IDE changes, rebuild and installation

1. Preserve the original pair and recovery image. Create a porting pair for the same MCU/interface. Confirm the complete App fits and actual Boot usage leaves at least 512 bytes spare.
2. Synchronize the three partition macros in both projects. Keep the complete 256-byte Metadata at `App+0x100`, code at `App+0x200` and the MCU's complete protected-tail erase block.
3. Update the IRQ generator's fixed App-at-`0x2000` restriction to validate the selected partition. Update every dispatcher absolute comparison instead of deleting checks. For example, G22 UART `0x204C` becomes `0x404C`/`0x804C` for the two layouts.
4. In CS+ linker settings, move the App code and split output range. Regenerate table/metadata/vector files and check jump targets/startup rather than editing generated files.
5. Update the Boot budget guard, packager, HEX names, paired Boot preservation list and test BIN limit. Scripts restricted to 8-KiB Boot need the corresponding range contract updated while preserving spare, RAM, CRC and IRQ checks.
6. Rebuild the selected Boot and App separately in CS+. Check map, vector disassembly, HEX addresses, metadata start/capacity and App BIN CRC32. App-only build must preserve the newly built Boot.
7. Reinstall the new Boot with a suitable programmer, then confirm the partition through Tool Discover. The new Boot accepts only compatible new App BINs. An App linked at the old `0x2000` cannot be reused directly.

Changing IRQ table structure, offset or dispatcher semantics requires defining and supporting the corresponding ABI. Changing the ABI constant alone does not generate vectors or bypass the Tool's known-ABI check.

<!-- MODEL_PARTITION_EXAMPLES_BEGIN -->
<a id="boot-partition-f13"></a>

### RL78/F13: step-by-step resize examples

The pair is `RL78_F13_ISP_Boot_loader_UART` and `RL78_F13_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App start/Boot reservation | `0x4000` | `0x8000` |
| Complete App capacity | `0x1BC00`，113,664 bytes／111 KiB | `0x17C00`，97,280 bytes／95 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR comparison address | `0x4080` | `0x8080` |
| High-address guard | `< 0x3E00` | `< 0x7E00` |
| Boot installation range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX split range | `0x4000–0x1FBFF` | `0x8000–0x1FBFF` |

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x1BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x17C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| Edit location | Change and check |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `generate_irq_contract.ps1` copies | Change the fixed `0x2000` check to validate the selected new base<br>Point the UART comparison and timer expression at the new table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_F13.asm` | Move the `.mtpj` code region to the table address<br>Generate table/metadata in pre-build rather than only editing `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Set the Boot limit to the new base minus 512 bytes<br>Update input HEX, Boot name/preservation paths and App capacity together |

#### IDE actions and expected results

1. Open `RL78_F13_ISP_Boot_loader_UART.mtpj` and `RL78_F13_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x1FC00–0x1FFFF` protected and outside writable App capacity.

<a id="boot-partition-f24"></a>

### RL78/F24: step-by-step resize examples

The pair is `RL78_F24_ISP_Boot_loader_UART` and `RL78_F24_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App start/Boot reservation | `0x4000` | `0x8000` |
| Complete App capacity | `0x3BC00`，244,736 bytes／239 KiB | `0x37C00`，228,352 bytes／223 KiB |
| Metadata/code start | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR comparison address | `0x4080` | `0x8080` |
| High-address guard | `< 0x3E00` | `< 0x7E00` |
| Boot installation range name | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX split range | `0x4000–0x3FBFF` | `0x8000–0x3FBFF` |

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x37C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| Edit location | Change and check |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `tools/prepare_projects.ps1` copies | Check the dispatcher uses the new table base<br>Move the UART comparison from `0x2080` to the new table value |
| Both `tools/package_images.ps1` copies | Update the fixed `8192` partition check in `Test-DeviceBoot` for the new base<br>Keep `$start-512`, RAM/IRQ checks and actual-image validation |
| App `.mtpj`、`tools/device_common.ps1` | `.app_vectors` starts at the App base, with code at App+0x200<br>Regenerate metadata/table from local headers and check saved linker settings |
| `tools/package_images.ps1`、`generate_test_bins.ps1` | Update the `boot0000_1FFF.hex` name and paired preservation references<br>Use the new capacity for App output ranges and test BIN files |

#### IDE actions and expected results

1. Open `RL78_F24_ISP_Boot_loader_UART.mtpj` and `RL78_F24_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x3FC00–0x3FFFF` protected and outside writable App capacity.

<a id="boot-partition-g16"></a>

### RL78/G16: step-by-step resize examples

The pair is `RL78_G16_ISP_Boot_loader_UART` and `RL78_G16_ISP_Boot_loader_UART_app`. Preserve the working 8-KiB pair before creating the porting pair.

Both examples require coordinated Boot/App, generator, linker and packaging changes. They describe edits and do not claim compilation or board acceptance of the new partitions.

| Item | Boot 12 KiB | Boot 16 KiB |
| --- | --- | --- |
| Boot range | `0x0–0x2FFF` | `0x0–0x3FFF` |
| App start/Boot reservation | `0x3000` | `0x4000` |
| Complete App capacity | `0x4C00`，19,456 bytes／19 KiB | `0x3C00`，15,360 bytes／15 KiB |
| Metadata/code start | `0x3100`／`0x3200` | `0x4100`／`0x4200` |
| UART ISR comparison address | `0x3040` | `0x4040` |
| High-address guard | `< 0x2E00` | `< 0x3E00` |
| Boot installation range name | `boot0000_2FFF.hex` | `boot0000_3FFF.hex` |
| App HEX split range | `0x3000–0x7BFF` | `0x4000–0x7BFF` |

#### 12 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x3000UL)
#define IMAGE_APPLICATION_CAPACITY (0x4C00UL)
#define IMAGE_RESERVED_SIZE (0x3000UL)
```

#### 16 KiB: update both headers

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3C00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

| Edit location | Change and check |
| --- | --- |
| Boot/App `image_metadata_config.h` | Use one selected set of the three values above<br>Keep this part's physical Flash, erase size, RAM and protocol configuration |
| Both `generate_irq_contract.ps1` copies | Change the fixed `0x2000` check to validate the selected new base<br>Point the UART comparison and timer expression at the new table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_G16.asm` | Move the `.mtpj` code region to the table address<br>Generate table/metadata in pre-build rather than only editing `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Set the Boot limit to the new base minus 512 bytes<br>Update input HEX, Boot name/preservation paths and App capacity together |

#### IDE actions and expected results

1. Open `RL78_G16_ISP_Boot_loader_UART.mtpj` and `RL78_G16_ISP_Boot_loader_UART_app.mtpj` separately in CS+ and confirm edits belong to this selected pair.
2. Apply the header and generation/check edits listed above, retaining this part's Flash library and complete protected tail.
3. In the App CC-RL build-tool properties, set code placement through **Link Options → Section → Section start address**. Save and check `.mtpj` `LinkOptionStart-0` and the App HEX output range.
4. Rebuild Boot, then Rebuild App. Check the Boot high address against the table guard, matching App/Metadata/code addresses and a complete BIN within the new capacity.
5. Install this new Boot with a programmer, Discover again to confirm the live partition, then select the new App update BIN. A BIN linked at the original `0x2000` does not match this pair.
6. After updating, check App execution, cold start and Enter Boot. Record CRC/metadata/Boot-protection results following [partition-change acceptance](#boot-partition-checks).

`IMAGE_RESERVED_SIZE` is the Boot reservation. Keep `0x7C00–0x7FFF` protected and outside writable App capacity.

<!-- MODEL_PARTITION_EXAMPLES_END -->

<a id="boot-partition-checks"></a>

### Partition-change acceptance

This process also applies to [RH850](/slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize) and [RA6](/slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize), using each platform's actual addresses.

| Stage | Check | On mismatch |
| --- | --- | --- |
| Partition design | Boot/App boundaries align with erase units<br>Deduct the MCU's complete protected tail, with no overlap | Correct geometry/capacity while preserving physical protection |
| Build output | Boot map/RAM load source fits partition and spare<br>App entry, Metadata, IRQ, code and CRC32 addresses agree | Recheck inputs, generators and linker without relaxing guards |
| Installation/discovery | Programmer installs/compares the new Boot<br>Tool live and BIN agree on start, capacity, Boot reserve, erase/ABI | Keep the recovery image and fix the pair or PC profile |
| Update/execution | default/near-limit/limit BINs<br>END, APP_READY, 256-byte installed Metadata, cold start and ENTER | Save results and the last confirmed stage without automatic erase/END replay |
| Negative/protection | Old-partition BINs, oversize and unaligned inputs reject<br>App-only build/updates preserve Boot and the protected tail | Stop publication and inspect range/rejection paths |

- Growing Boot can overwrite the old App
- shrinking Boot moves the App earlier. Both cases require a new initial-installation plan rather than treating the partition change as an ordinary App version update.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
