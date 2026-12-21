[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Flash, Metadata and A3V1 reference

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/reference.html) · [RH850](../slide_boot_loader_for_RH850/reference.html) · [RA6](../slide_boot_loader_for_RA6/reference.html) · [U5L](../slide_boot_loader_for_U5L/reference.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Flash and RAM layout](#ra6m3-memory-map)
- [Metadata and offset decode](#ra6m3-metadata)
- [References](#reference-sources)

<a id="ra6m3-memory-map"></a>

## Flash and RAM layout

| Region | Address / size |
| --- | --- |
| Code Flash | `0x00000000–0x001FFFFF`，2 MiB |
| Boot | `0x00000000–0x0000FFFF`，64 KiB |
| App | `0x00010000–0x001F7FFF`，1,998,848 bytes／1952 KiB |
| Reserved tail | `0x001F8000–0x001FFFFF`, 32 KiB, excluded from ISP erase/program |
| RAM | `0x1FFE0000–0x2007FFFF`，640 KiB |
| RAM handoff | `0x2007FFE0–0x2007FFFF`，32 bytes |
| App erase／program | 32 KiB／128 bytes |

Minimum update BIN length is `0x608`. Whole-image CRC32 occupies the final four bytes.

<a id="ra6m3-metadata"></a>

## Metadata and offset decode

| App BIN offset | Contents |
| --- | --- |
| `+0x000` | SP / Thumb reset entry, matching the first two full vectors |
| `+0x100..0x1FF` | Metadata format 6，128-byte core＋128-byte reserved FF |
| `+0x200..0x21F` | A3V1 descriptor, eight LE32 words |
| `+0x400..0x5BF` | 112 vectors，512-byte alignment |
| `+0x600` | Start of executable code |

Flash address = `0x10000 + BIN offset`. Metadata-relative offsets start at `0x10100`.

- Target ID：`0xA603`。IRQ ABI：`0x31563341`（A3V1）。
- descriptor：`A3V1, 0x400, 112, 0x600, 0x1FFE0000, 0x2007FFE0, 0, 0`。
- [Shared byte-level Metadata and UPD1](../slide_boot_loader_for_RL78/reference.html#guide-reference-5) owns field definitions.
- [CRC types and coverage](../slide_boot_loader_for_RL78/reference.html#guide-reference-3) owns the shared definitions.

<a id="reference-sources"></a>

## References

- [RL78 Bootloader](../slide_boot_loader_for_RL78/): shared wire, Metadata and CRC.
- [RH850 Bootloader](../slide_boot_loader_for_RH850/): parallel chapters and platform comparisons.
- [EK-RA6M3 v1 manual](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual): EVM wiring and boot/debug straps.
- [FSP 6.7.0](https://github.com/renesas/fsp/releases/tag/v6.7.0): SDK and e² studio compatibility.
- Project `ra_gen/pin_data.c`, `hal_data.c` and `ra_cfg/`: generated pins, IRQs, clocks and driver settings.
- Project `ra6m3_image_layout.h` and `ra6m3_image_contract.h`: fixed image values and vector validation.

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
