[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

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

This example uses `Sample_Project_RH850_S1_ISP_Boot_loader_UART` and its `_app` on R7F701684. CAN/CAN FD/I2C/Xmodem check the same contracts through their own project names and build tools.

- The current Boot reservation is 64 KiB and App starts at `0x10000`.
- The 32/128 KiB layouts are porting designs. They do not establish successful compilation or board acceptance for either layout.
- A partition change requires rebuilding and reinstalling Boot before using a compatible App. An App update does not rewrite the Boot partition.
- Current UART Boot has an address span of 33,592 bytes and cannot fit 32 KiB. With 512-byte spare retained, the new image must occupy at most 32,256 bytes. Reduce the image or reorganize placement and validate before programming, as changing values alone is insufficient.
- [Current Boot usage by interface](architecture.html#boot-flash-usage) lists both load bytes and address span. A smaller load count alone does not establish that gaps and spare fit the partition.

### Files and configuration

| File | Role | Required changes |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`, `IMAGE_APPLICATION_CAPACITY`, `IMAGE_RESERVED_SIZE`<br>Keep the device Flash size and relative IRQ offsets |
| `LinkOptionStart-0` in App `.mtpj` | App | Addresses for `APP_ENTRY`, `APP_METADATA.const`, `RESET`, `EIINTTBL.const` and code |
| `hal/device/device_cpu.asm` | Boot/App local copies | Absolute App entry, EBASE and INTBP addresses in `Device_JumpAsm` |
| `tools/device_build.ps1` | Serial Boot/App | post-build `$low`, `$code`, `$table` and Metadata addresses<br>Boot limit/spare guard, output length and HEX name |
| `hal/flash/flash_geometry.c`、`flash_geometry.h` | Boot | Physical block indices, whole-device block count and logical erase mapping |
| `hal/flash/device_flash.c` | Boot | Boundary query in `Device_FlashInit` and count in `Device_FlashErase`<br>Keep FCL RAM copy and error checks |
| `generate_test_bins.ps1`, `app_build_report` producers | App | New capacity limit and each image's metadata size/CRC32 and report |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | R8V1 validates vectors using App-relative offsets<br>BIN and live Boot still require identical partitions |

CAN/CAN FD build entries may use `tools/device_common.ps1`, `prepare_projects.ps1` and `package_images.ps1`. Follow the selected project's `.mtpj` pre/post-build commands to the actual owner rather than applying serial script names to other projects.

### Two partition examples

The App limit for this 1-MiB device example is `0x100000`. Do not subtract the RL78 or RA6 protected-tail size. `IMAGE_RESERVED_SIZE` is the Boot reservation.

| Item | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot range | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| App start/Boot reservation | `0x8000` | `0x20000` |
| Complete App capacity | `0xF8000`，1,015,808 bytes／992 KiB | `0xE0000`，917,504 bytes／896 KiB |
| Metadata／EBASE | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| INTBP/code start | `0x8400`／`0x9000` | `0x20400`／`0x21000` |
| Boot high-address guard | `< 0x7E00`, 512 bytes spare | `< 0x1FE00`, 512 bytes spare |
| Suggested installation HEX range name | `boot0000_7FFF.hex` | `boot0000_1FFFF.hex` |

32 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x00008000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000F8000UL)
#define IMAGE_RESERVED_SIZE (0x00008000UL)
```

128 KiB header example:

```c
#define IMAGE_APPLICATION_START (0x00020000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000E0000UL)
#define IMAGE_RESERVED_SIZE (0x00020000UL)
```

Keep the relative contract: `IMAGE_APP_EXCEPTION_OFFSET=0x200`, `IMAGE_APP_IRQ_OFFSET=0x400`, the 512-entry table and `IMAGE_APP_CODE_OFFSET=0x1000`. RAM cookie, FCL RAM, ECC/monitor RAM protection do not move with Boot capacity.

### Physical blocks and boundary queries

Device blocks 0–7 are 8 KiB each, followed by 32 KiB blocks. The 1 MiB Code Flash has 38 physical blocks. The new App capacity must not determine the whole-device block count.

| Item | Boot 32 KiB | Current 64 KiB | Boot 128 KiB |
| --- | --- | --- | --- |
| First App physical block | `4` | `8` | `10` |
| Last Boot physical block | `3` | `7` | `9` |
| Physical count for the first 32-KiB logical erase | `4`，block 4–7 | `1` | `1` |

- Current `Device_FlashBlockAllowed` uses `8 + (address - IMAGE_APPLICATION_START) / 0x8000`. This is tied to the current start and cannot be reused unchanged for either new example.
- Map from the absolute device region: `address < 0x10000` uses `address / 0x2000`<br>otherwise use `8 + (address - 0x10000) / 0x8000`.
- When keeping `IMAGE_ERASE_BLOCK_SIZE=0x8000` as the logical unit, `0x8000–0xFFFF` maps to four 8-KiB blocks. One 32-KiB block per logical unit starts at `0x10000`.
- Current `Device_FlashInit` queries block `7` and requires its end to equal App start minus one. The new examples query block `3`/`9`, retaining the query and equality check.
- `DEVICE_FLASH_BLOCK_COUNT` must remain the actual device count `38`, rather than continuing to use `8 + AppCapacity / 0x8000`.

### IDE changes, rebuild and installation

1. Preserve the original Boot/App pair and recovery image. Create a porting pair for the same MCU/interface, choose the partition above and check actual Boot ROM with at least 512-byte spare.
2. Synchronize `image_metadata_config.h` in both projects. Move the five App linker Flash entries while retaining existing RAM, FCL, reader and cookie regions.
3. Update the three absolute addresses in `Device_JumpAsm`. Check entry, EBASE and INTBP through the map and disassembly, not the header alone.
4. Update FCL geometry, whole-device block count, Boot boundary query and physical erase count per logical range. Preserve every failure return and RAM execution condition.
5. Update post-build address constants, the Boot 512-byte guard, padded length, HEX output name and App test BIN limit. Regenerate Metadata, vectors and CRC32 from the actual headers.
6. Rebuild the selected Boot and App separately in CS+. Check MOT/HEX/map, all 512-entry IRQ destinations and reports. App-only build must preserve the new paired Boot.
7. Reinstall the new Boot with a suitable programmer, then use Tool Discover to check its new partition and App BIN. Current R8V1 PC vector checks are relative<br>live/BIN pairing and capacity checks remain required.

See [partition-change acceptance](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks). For the 32-KiB example, also test the transition from blocks 4–7 to block 8. For 128-KiB Boot, verify App updates cannot erase blocks 0–9.

---

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
