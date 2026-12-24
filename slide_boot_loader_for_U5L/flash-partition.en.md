[Knowledge base](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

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

## Resize the Boot partition

- Boot currently reserves `32KiB`, with App at `0x8000`. A change requires both projects and their outputs to remain consistent
- changing one linker length is insufficient.

1. In both projects, edit `U5L_IMAGE_BOOT_SIZE`／`U5L_IMAGE_APP_START`／`U5L_IMAGE_APP_CAPACITY` in `src/Middleware/isp/u5l_image_contract.h`.

2. Synchronize the ROM origin and length in both Boot／App linker files, App entry prefix and descriptor constants, and image geometry checks in `scripts/package_image.ps1`.

3. The Flash driver’s `32KiB` logical update group must align with the new App start. Low-address physical blocks are `16KiB`, and upper blocks are `64KiB`<br>each complete physical erase block must exclude Boot.

4. For example, with `64KiB`, App starts at `0x10000` and capacity is `0x1F0000`. Recheck every vector address, packaging geometry, the Tool contract and erase protection.

- `16KiB` requires reducing Boot and changing the Flash logical group
- the current projects cannot use it directly. After compilation, confirm actual Boot occupancy and the final available region before board recovery validation.

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
