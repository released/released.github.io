[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Flash, Metadata, and CAN packet reference

Addresses, all Metadata bytes, corresponding code, and CAN payload.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/reference.html) · [RH850](../slide_boot_loader_for_RH850/reference.html) · [RA6](../slide_boot_loader_for_RA6/reference.html) · [U5L](../slide_boot_loader_for_U5L/reference.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| 1. Applicable roles and reading approach | [Read](#guide-reference-1) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-1) |
| Absolute Flash addresses, BIN offset, and metadata offset | [Read](#guide-reference-2) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-2) |
| CRC types, calculation ranges, and purposes | [Read](#guide-reference-3) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-3) |
| Contiguous Flash addresses for CRC | [Read](#guide-reference-4) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-4) |
| 2. Every metadata byte: address, example value, and source | [Read](#guide-reference-5) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-5) |
| Per-byte physical addresses and example values | [Read](#guide-reference-6) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-6) |
| Field semantics and editing limits | [Read](#guide-reference-7) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-7) |
| 3. Example code, producers, and editing locations | [Read](#guide-reference-8) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-8) |
| C90 example: read metadata without relying on struct padding | [Read](#guide-reference-9) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-9) |
| 4. Per-byte CAN payload format | [Read](#guide-reference-10) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-10) |
| Difference from Custom Transfer/Bridge Self Test | [Read](#guide-reference-11) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-11) |
| 5. Adapting to a project: change order and validation | [Read](#guide-reference-12) | [RH850](../slide_boot_loader_for_RH850/reference.html#guide-reference-12) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- FLASH_REFERENCE_BEGIN -->
<a id="flash-metadata-can-reference"></a>

<a id="guide-reference-1"></a>

## 1. Applicable roles and reading approach

This section compares App metadata, Flash addresses, and CAN packets for **F13 (MCU CAN device)** and **F24 (MCU CAN device)**.
Each has independent Boot/App projects sharing field formats and update-workflow concepts.

The image identifier is ASCII `CAN\0` (value `0x004E4143`, bytes `43 41 4E 00`).
This is a file-format magic, unrelated to channel numbers such as CAN0/CAN1.
Each MCU project configures the CAN channel and pin; the Tool selects the bridge port.

<a id="guide-reference-2"></a>

#### Field reference index

| Item to check | Metadata offset | Editing or generation source |
| --- | --- | --- |
| App version/build | `0x10..0x17` | `app_image_config.h` |
| Actual size/Flash layout | `0x18..0x2F`、`0x5C..0x5F` | `image_metadata_config.h`, linker, and post-build<br>Packaging generates the actual size |
| Communication mode, rate, and routing | `0x0E..0x0F`、`0x30..0x3F`、`0x70..0x73` | Communication header, driver, and metadata profile<br>Serial interpretation is in each interface chapter |
| Role, interface, IRQ ABI, and minimum Boot | `0x60..0x6F` | Image contract and profile<br>Check against the live Boot |
| Version policy | `0x74..0x77` | `APP_IMAGE_VERSION_CONTROL`<br>The currently valid App determines normal update policy |

- **Metadata offset** starts at the first byte of metadata.
- **BIN offset** starts at the beginning of the complete App image.
- **Flash address** is the absolute MCU address.


- The App image starts with vectors/entry and metadata, separately from the C code start.
- The image size is this BIN's length; capacity is the allowed limit.


The complete 256-byte comparison and source tables below locate fields by the offset above.

### Absolute Flash addresses, BIN offset, and metadata offset

```text
metadata_base = app_start + 0x100
field_flash_address = app_start + 0x100 + metadata_offset
field_bin_offset = 0x100 + metadata_offset
crc_flash_address = app_start + image_size - 4
crc_bin_offset = image_size - 4
```

For example, target_id for both device variants is at metadata offset `0x0C..0x0D`, Flash addresses `0x0210C..0x0210D`, and BIN offset `0x10C..0x10D`.
Multi-byte integers use little-endian order, placing the low byte at the lower address.

| Region | F13 (MCU CAN device) | F24 (MCU CAN device) |
| --- | --- | --- |
| Code Flash | 0x00000..0x1FFFF | 0x00000..0x3FFFF |
| Boot | 0x00000..0x01FFF | 0x00000..0x01FFF |
| Available App range | 0x02000..0x1FBFF | 0x02000..0x3FBFF |
| Fixed App jump table | 0x02000..0x020FF | 0x02000..0x020FF |
| Complete Metadata region | 0x02100..0x021FF | 0x02100..0x021FF |
| Defined core/including UPD1 | 0x02100..0x0217F | 0x02100..0x0217F |
| Reserved FF | 0x02180..0x021FF | 0x02180..0x021FF |
| Linked code start | 0x02200 | 0x02200 |
| Trailing Flash protection | 0x1FC00..0x1FFFF | 0x3FC00..0x3FFFF |
| Image CRC32 | Final 4 bytes of the actual BIN | Final 4 bytes of the actual BIN |

<a id="guide-reference-3"></a>

### CRC types, calculation ranges, and purposes

| Name | Storage/transmission location | Calculation range |
| --- | --- | --- |
| Image CRC32 | Last 4 bytes of BIN/LE32 | BIN[0..image_size-5], including the jump table, metadata, reserved space, and FF gap filling<br>Excludes the CRC itself |
| Metadata staging CRC32 | The command payload of CAN SEAL or Host BEGIN | Complete 256 bytes of metadata<br>Does not consume an additional CRC field inside metadata |
| CAN block CRC32 | Byte4..7 of BLOCK_BEGIN and BLOCK_COMMIT | Actual image bytes in this block, at most 64<br>Excludes the control header and untransmitted padding |
| Custom Transfer CRC8 | Byte7 of the fixed 8-byte payload | Byte0..6 of that Transfer packet<br>Not the fixed Byte7 rule for CAN Upgrade |
| CAN controller link CRC | CAN frame hardware protocol field | Handled by the CAN controller; does not occupy this document's Byte0..7 payload |
| Host Link CRC16 | UART frame header CRC/payload CRC | CRC16/CCITT-FALSE<br>The header covers Byte2..9; the payload CRC covers only the UART payload, rather than the image CRC |
| Intel HEX／S-record checksum | Each textual HEX/MOT record | Programming-file record integrity<br>Not the App image CRC32 |

- Image/metadata/block uses CRC32/ISO-HDLC with reflected polynomial0xEDB88320, init, and xorout0xFFFFFFFF.
- CRC provides integrity, rather than signatures, authentication, or rollback protection.
- The image_size changes with linker output, so the actual CRC address must be recalculated.


<a id="image-crc-linear-address"></a>

<a id="guide-reference-4"></a>

### Contiguous Flash addresses for CRC

- At END and startup checks, the Boot reads the entire App image according to metadata `image_size` and calculates CRC32.
- The read range may cross multiple 64 KiB regions.
- The trailing four CRC bytes are excluded from calculation.


| Example image | Image Flash range | CRC32 storage address |
| --- | --- | --- |
| App 24 KiB | `0x02000..0x07FFF` | `0x07FFC..0x07FFF` |
| App 56 KiB | `0x02000..0x0FFFF` | `0x0FFFC..0x0FFFF` |
| App 119 KiB | `0x02000..0x1FBFF` | `0x1FBFC..0x1FBFF` |
| App 247 KiB | `0x02000..0x3FBFF` | `0x3FBFC..0x3FBFF` |

- The App start in the table is `0x2000`.
- Each project's Flash layout still determines available capacity.
- RFP installation conditions for full 120/248 KiB capacity are in [Flash trailing-protection requirements](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).


CC-RL `__far` pointer addition updates only the low 16 bits.
Contiguous reads use 32-bit integer address arithmetic, then convert back to a `__far` pointer so the byte following `0x0FFFF` is `0x10000`.
This rule also applies at subsequent `0x1FFFF` and `0x2FFFF` boundaries.
Reference: [CC-RL memory layout and Pointer operation](https://tool-support.renesas.com/autoupdate/support/onlinehelp/csp/V8.15.00/CS%2B.chm/Compiler-CCRL.chm/Output/ccrl04c0206y0003.html).

- Each Boot project's `sw_crc32.c` implements the reads and CRC calculation through `F13_Crc32Bytes()`. `caculate_crc32_checksum()` supplies the Flash start/length entry.
- When porting, check the target compiler's integer width, pointer arithmetic, and readable Flash range together.
- Board validation can use [each App's test BIN generation workflow](https://released.github.io/slide_boot_loader_for_RL78/#device-test-images) to check END CRC and post-restart APP_READY for boundary-crossing images separately.
- Offline CRC tests do not replace Flash erase/program validation.


<a id="guide-reference-5"></a>

## 2. Every metadata byte: address, example value, and source

- All table offset values below are relative to metadata_base.
- The address/offset uses 0x notation; value is a two-digit hexadecimal byte, and bytes lengths are decimal.
- Producer sources correspond to the example-code links in the next section.
- Suffixes such as [0]/[1] indicate the byte within that field.
- Each App's `ftable.inc` is the producer source.
- F13 assembles through `ftable_RL78_F13.asm`; F24 assembles through `ftable_RL78_F24.asm`.
- Each App obtains its identity from its own C header; fixed fields come from its own Boot contract.


<!-- METADATA_BYTES_BEGIN -->
### MCU CAN device: Metadata fields and producers

| Metadata offset | bytes | Field | Producer source symbol/location |
| --- | --- | --- | --- |
| 0x00..0x03 | 4 | image_magic (ASCII CAN\0) | IMAGE_MANIFEST_MAGIC |
| 0x04..0x04 | 1 | image_format | IMAGE_MANIFEST_FORMAT_INFO |
| 0x05..0x05 | 1 | core_length | IMAGE_MANIFEST_FORMAT_INFO |
| 0x06..0x07 | 2 | flags | IMAGE_MANIFEST_FORMAT_INFO |
| 0x08..0x09 | 2 | protocol_id | IMAGE_MANIFEST_PROTOCOL |
| 0x0A..0x0A | 1 | protocol_version | IMAGE_MANIFEST_PROTOCOL |
| 0x0B..0x0B | 1 | checksum_type | IMAGE_MANIFEST_PROTOCOL |
| 0x0C..0x0D | 2 | target_id | IMAGE_MANIFEST_TARGET |
| 0x0E..0x0E | 1 | can_mode_mask | IMAGE_MANIFEST_TARGET |
| 0x0F..0x0F | 1 | can_id_format | IMAGE_MANIFEST_TARGET |
| 0x10..0x13 | 4 | app_version | APP_IMAGE_VERSION |
| 0x14..0x17 | 4 | app_build | APP_IMAGE_BUILD |
| 0x18..0x1B | 4 | image_size | IMAGE_SIZE_POST_BUILD / post-build |
| 0x1C..0x1F | 4 | app_start | FLASH_TABLE |
| 0x20..0x23 | 4 | app_capacity | APP_REGION_SIZE |
| 0x24..0x27 | 4 | flash_size | CODE_FLASH_SIZE |
| 0x28..0x2B | 4 | boot_size | BOOT_RESERVED_SIZE |
| 0x2C..0x2F | 4 | erase_size | FLASH_ERASE_BLOCK_SIZE |
| 0x30..0x33 | 4 | nominal_rate_mask | CAN_NOMINAL_BITRATE_MASK |
| 0x34..0x37 | 4 | data_rate_mask | CAN_DATA_BITRATE_MASK |
| 0x38..0x3B | 4 | request_id | CAN_REQUEST_ID |
| 0x3C..0x3F | 4 | response_id | CAN_RESPONSE_ID |
| 0x40..0x4F | 16 | mcu_part ASCII | MCU_PART_0..1 / zero padding |
| 0x50..0x5B | 12 | mcu_family ASCII | MCU_FAMILY_0..1 / zero padding |
| 0x5C..0x5F | 4 | minimum_size | MINIMUM_IMAGE_SIZE |
| 0x60..0x63 | 4 | UPD1 magic | UPD1 policy |
| 0x64..0x64 | 1 | policy_version | UPD1 policy |
| 0x65..0x65 | 1 | policy_size | UPD1 policy |
| 0x66..0x66 | 1 | image_role | UPD1 policy |
| 0x67..0x67 | 1 | update_transports | UPD1 policy |
| 0x68..0x6B | 4 | irq_abi | UPD1 policy |
| 0x6C..0x6F | 4 | minimum_boot | UPD1 policy |
| 0x70..0x73 | 4 | device_uart_baud | UPD1 policy |
| 0x74..0x77 | 4 | version_control | APP_IMAGE_VERSION_CONTROL |
| 0x78..0x7F | 8 | reserved_zero | UPD1 policy |
| 0x80..0xFF | 128 | reserved_FF | reserved region |

- F13 source symbols are generated by ftable.inc.
- The same F24 fields are generated by Get-DeviceMetadata in device_common.ps1 from the App C header/Boot config.


<a id="guide-reference-6"></a>

### Per-byte physical addresses and example values

- Brackets indicate the byte index within a field.
- The LE value's [0] is the least-significant byte.
- ASCII follows character order; reserved follows original order.
- Example values come from the accompanying BIN, rather than fixed values for every project.
- Each metadata byte has its own row, including the 128 reserved FF bytes.

#### Metadata 0x00..0x1F
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0x00 | 0x02100 | 43 | image_magic (ASCII CAN\0)[0] | 0x02100 | 43 | image_magic (ASCII CAN\0)[0] |
| 0x01 | 0x02101 | 41 | image_magic (ASCII CAN\0)[1] | 0x02101 | 41 | image_magic (ASCII CAN\0)[1] |
| 0x02 | 0x02102 | 4E | image_magic (ASCII CAN\0)[2] | 0x02102 | 4E | image_magic (ASCII CAN\0)[2] |
| 0x03 | 0x02103 | 00 | image_magic (ASCII CAN\0)[3] | 0x02103 | 00 | image_magic (ASCII CAN\0)[3] |
| 0x04 | 0x02104 | 06 | image_format[0] | 0x02104 | 06 | image_format[0] |
| 0x05 | 0x02105 | 80 | core_length[0] | 0x02105 | 80 | core_length[0] |
| 0x06 | 0x02106 | 03 | flags[0] | 0x02106 | 03 | flags[0] |
| 0x07 | 0x02107 | 00 | flags[1] | 0x02107 | 00 | flags[1] |
| 0x08 | 0x02108 | 01 | protocol_id[0] | 0x02108 | 01 | protocol_id[0] |
| 0x09 | 0x02109 | 00 | protocol_id[1] | 0x02109 | 00 | protocol_id[1] |
| 0x0A | 0x0210A | 05 | protocol_version[0] | 0x0210A | 05 | protocol_version[0] |
| 0x0B | 0x0210B | 01 | checksum_type[0] | 0x0210B | 01 | checksum_type[0] |
| 0x0C | 0x0210C | 3B | target_id[0] | 0x0210C | 4B | target_id[0] |
| 0x0D | 0x0210D | F1 | target_id[1] | 0x0210D | F2 | target_id[1] |
| 0x0E | 0x0210E | 01 | can_mode_mask[0] | 0x0210E | 01 | can_mode_mask[0] |
| 0x0F | 0x0210F | 00 | can_id_format[0] | 0x0210F | 00 | can_id_format[0] |
| 0x10 | 0x02110 | 01 | app_version[0] | 0x02110 | 03 | app_version[0] |
| 0x11 | 0x02111 | 06 | app_version[1] | 0x02111 | 00 | app_version[1] |
| 0x12 | 0x02112 | 01 | app_version[2] | 0x02112 | 01 | app_version[2] |
| 0x13 | 0x02113 | 00 | app_version[3] | 0x02113 | 00 | app_version[3] |
| 0x14 | 0x02114 | 99 | app_build[0] | 0x02114 | 9B | app_build[0] |
| 0x15 | 0x02115 | 28 | app_build[1] | 0x02115 | 28 | app_build[1] |
| 0x16 | 0x02116 | 35 | app_build[2] | 0x02116 | 35 | app_build[2] |
| 0x17 | 0x02117 | 01 | app_build[3] | 0x02117 | 01 | app_build[3] |
| 0x18 | 0x02118 | 54 | image_size[0] | 0x02118 | 80 | image_size[0] |
| 0x19 | 0x02119 | 4F | image_size[1] | 0x02119 | 10 | image_size[1] |
| 0x1A | 0x0211A | 00 | image_size[2] | 0x0211A | 00 | image_size[2] |
| 0x1B | 0x0211B | 00 | image_size[3] | 0x0211B | 00 | image_size[3] |
| 0x1C | 0x0211C | 00 | app_start[0] | 0x0211C | 00 | app_start[0] |
| 0x1D | 0x0211D | 20 | app_start[1] | 0x0211D | 20 | app_start[1] |
| 0x1E | 0x0211E | 00 | app_start[2] | 0x0211E | 00 | app_start[2] |
| 0x1F | 0x0211F | 00 | app_start[3] | 0x0211F | 00 | app_start[3] |
#### Metadata 0x20..0x3F
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0x20 | 0x02120 | 00 | app_capacity[0] | 0x02120 | 00 | app_capacity[0] |
| 0x21 | 0x02121 | DC | app_capacity[1] | 0x02121 | DC | app_capacity[1] |
| 0x22 | 0x02122 | 01 | app_capacity[2] | 0x02122 | 03 | app_capacity[2] |
| 0x23 | 0x02123 | 00 | app_capacity[3] | 0x02123 | 00 | app_capacity[3] |
| 0x24 | 0x02124 | 00 | flash_size[0] | 0x02124 | 00 | flash_size[0] |
| 0x25 | 0x02125 | 00 | flash_size[1] | 0x02125 | 00 | flash_size[1] |
| 0x26 | 0x02126 | 02 | flash_size[2] | 0x02126 | 04 | flash_size[2] |
| 0x27 | 0x02127 | 00 | flash_size[3] | 0x02127 | 00 | flash_size[3] |
| 0x28 | 0x02128 | 00 | boot_size[0] | 0x02128 | 00 | boot_size[0] |
| 0x29 | 0x02129 | 20 | boot_size[1] | 0x02129 | 20 | boot_size[1] |
| 0x2A | 0x0212A | 00 | boot_size[2] | 0x0212A | 00 | boot_size[2] |
| 0x2B | 0x0212B | 00 | boot_size[3] | 0x0212B | 00 | boot_size[3] |
| 0x2C | 0x0212C | 00 | erase_size[0] | 0x0212C | 00 | erase_size[0] |
| 0x2D | 0x0212D | 04 | erase_size[1] | 0x0212D | 04 | erase_size[1] |
| 0x2E | 0x0212E | 00 | erase_size[2] | 0x0212E | 00 | erase_size[2] |
| 0x2F | 0x0212F | 00 | erase_size[3] | 0x0212F | 00 | erase_size[3] |
| 0x30 | 0x02130 | 04 | nominal_rate_mask[0] | 0x02130 | 04 | nominal_rate_mask[0] |
| 0x31 | 0x02131 | 00 | nominal_rate_mask[1] | 0x02131 | 00 | nominal_rate_mask[1] |
| 0x32 | 0x02132 | 00 | nominal_rate_mask[2] | 0x02132 | 00 | nominal_rate_mask[2] |
| 0x33 | 0x02133 | 00 | nominal_rate_mask[3] | 0x02133 | 00 | nominal_rate_mask[3] |
| 0x34 | 0x02134 | 00 | data_rate_mask[0] | 0x02134 | 00 | data_rate_mask[0] |
| 0x35 | 0x02135 | 00 | data_rate_mask[1] | 0x02135 | 00 | data_rate_mask[1] |
| 0x36 | 0x02136 | 00 | data_rate_mask[2] | 0x02136 | 00 | data_rate_mask[2] |
| 0x37 | 0x02137 | 00 | data_rate_mask[3] | 0x02137 | 00 | data_rate_mask[3] |
| 0x38 | 0x02138 | 00 | request_id[0] | 0x02138 | 00 | request_id[0] |
| 0x39 | 0x02139 | 07 | request_id[1] | 0x02139 | 07 | request_id[1] |
| 0x3A | 0x0213A | 00 | request_id[2] | 0x0213A | 00 | request_id[2] |
| 0x3B | 0x0213B | 00 | request_id[3] | 0x0213B | 00 | request_id[3] |
| 0x3C | 0x0213C | 01 | response_id[0] | 0x0213C | 01 | response_id[0] |
| 0x3D | 0x0213D | 07 | response_id[1] | 0x0213D | 07 | response_id[1] |
| 0x3E | 0x0213E | 00 | response_id[2] | 0x0213E | 00 | response_id[2] |
| 0x3F | 0x0213F | 00 | response_id[3] | 0x0213F | 00 | response_id[3] |
#### Metadata 0x40..0x5F
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0x40 | 0x02140 | 52 | mcu_part ASCII[0] | 0x02140 | 52 | mcu_part ASCII[0] |
| 0x41 | 0x02141 | 35 | mcu_part ASCII[1] | 0x02141 | 37 | mcu_part ASCII[1] |
| 0x42 | 0x02142 | 46 | mcu_part ASCII[2] | 0x02142 | 46 | mcu_part ASCII[2] |
| 0x43 | 0x02143 | 31 | mcu_part ASCII[3] | 0x02143 | 31 | mcu_part ASCII[3] |
| 0x44 | 0x02144 | 30 | mcu_part ASCII[4] | 0x02144 | 32 | mcu_part ASCII[4] |
| 0x45 | 0x02145 | 42 | mcu_part ASCII[5] | 0x02145 | 34 | mcu_part ASCII[5] |
| 0x46 | 0x02146 | 4D | mcu_part ASCII[6] | 0x02146 | 46 | mcu_part ASCII[6] |
| 0x47 | 0x02147 | 47 | mcu_part ASCII[7] | 0x02147 | 50 | mcu_part ASCII[7] |
| 0x48 | 0x02148 | 00 | mcu_part ASCII[8] | 0x02148 | 4A | mcu_part ASCII[8] |
| 0x49 | 0x02149 | 00 | mcu_part ASCII[9] | 0x02149 | 35 | mcu_part ASCII[9] |
| 0x4A | 0x0214A | 00 | mcu_part ASCII[10] | 0x0214A | 78 | mcu_part ASCII[10] |
| 0x4B | 0x0214B | 00 | mcu_part ASCII[11] | 0x0214B | 46 | mcu_part ASCII[11] |
| 0x4C | 0x0214C | 00 | mcu_part ASCII[12] | 0x0214C | 42 | mcu_part ASCII[12] |
| 0x4D | 0x0214D | 00 | mcu_part ASCII[13] | 0x0214D | 00 | mcu_part ASCII[13] |
| 0x4E | 0x0214E | 00 | mcu_part ASCII[14] | 0x0214E | 00 | mcu_part ASCII[14] |
| 0x4F | 0x0214F | 00 | mcu_part ASCII[15] | 0x0214F | 00 | mcu_part ASCII[15] |
| 0x50 | 0x02150 | 52 | mcu_family ASCII[0] | 0x02150 | 52 | mcu_family ASCII[0] |
| 0x51 | 0x02151 | 4C | mcu_family ASCII[1] | 0x02151 | 4C | mcu_family ASCII[1] |
| 0x52 | 0x02152 | 37 | mcu_family ASCII[2] | 0x02152 | 37 | mcu_family ASCII[2] |
| 0x53 | 0x02153 | 38 | mcu_family ASCII[3] | 0x02153 | 38 | mcu_family ASCII[3] |
| 0x54 | 0x02154 | 2F | mcu_family ASCII[4] | 0x02154 | 2F | mcu_family ASCII[4] |
| 0x55 | 0x02155 | 46 | mcu_family ASCII[5] | 0x02155 | 46 | mcu_family ASCII[5] |
| 0x56 | 0x02156 | 31 | mcu_family ASCII[6] | 0x02156 | 32 | mcu_family ASCII[6] |
| 0x57 | 0x02157 | 33 | mcu_family ASCII[7] | 0x02157 | 34 | mcu_family ASCII[7] |
| 0x58 | 0x02158 | 00 | mcu_family ASCII[8] | 0x02158 | 00 | mcu_family ASCII[8] |
| 0x59 | 0x02159 | 00 | mcu_family ASCII[9] | 0x02159 | 00 | mcu_family ASCII[9] |
| 0x5A | 0x0215A | 00 | mcu_family ASCII[10] | 0x0215A | 00 | mcu_family ASCII[10] |
| 0x5B | 0x0215B | 00 | mcu_family ASCII[11] | 0x0215B | 00 | mcu_family ASCII[11] |
| 0x5C | 0x0215C | 04 | minimum_size[0] | 0x0215C | 04 | minimum_size[0] |
| 0x5D | 0x0215D | 02 | minimum_size[1] | 0x0215D | 02 | minimum_size[1] |
| 0x5E | 0x0215E | 00 | minimum_size[2] | 0x0215E | 00 | minimum_size[2] |
| 0x5F | 0x0215F | 00 | minimum_size[3] | 0x0215F | 00 | minimum_size[3] |
#### Metadata 0x60..0x7F
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0x60 | 0x02160 | 55 | UPD1 magic[0] | 0x02160 | 55 | UPD1 magic[0] |
| 0x61 | 0x02161 | 50 | UPD1 magic[1] | 0x02161 | 50 | UPD1 magic[1] |
| 0x62 | 0x02162 | 44 | UPD1 magic[2] | 0x02162 | 44 | UPD1 magic[2] |
| 0x63 | 0x02163 | 31 | UPD1 magic[3] | 0x02163 | 31 | UPD1 magic[3] |
| 0x64 | 0x02164 | 03 | policy_version[0] | 0x02164 | 03 | policy_version[0] |
| 0x65 | 0x02165 | 20 | policy_size[0] | 0x02165 | 20 | policy_size[0] |
| 0x66 | 0x02166 | 01 | image_role[0] | 0x02166 | 01 | image_role[0] |
| 0x67 | 0x02167 | 01 | update_transports[0] | 0x02167 | 01 | update_transports[0] |
| 0x68 | 0x02168 | 46 | irq_abi[0] | 0x02168 | 46 | irq_abi[0] |
| 0x69 | 0x02169 | 31 | irq_abi[1] | 0x02169 | 32 | irq_abi[1] |
| 0x6A | 0x0216A | 56 | irq_abi[2] | 0x0216A | 56 | irq_abi[2] |
| 0x6B | 0x0216B | 31 | irq_abi[3] | 0x0216B | 31 | irq_abi[3] |
| 0x6C | 0x0216C | 02 | minimum_boot[0] | 0x0216C | 01 | minimum_boot[0] |
| 0x6D | 0x0216D | 07 | minimum_boot[1] | 0x0216D | 01 | minimum_boot[1] |
| 0x6E | 0x0216E | 01 | minimum_boot[2] | 0x0216E | 01 | minimum_boot[2] |
| 0x6F | 0x0216F | 00 | minimum_boot[3] | 0x0216F | 00 | minimum_boot[3] |
| 0x70 | 0x02170 | 00 | device_uart_baud[0] | 0x02170 | 00 | device_uart_baud[0] |
| 0x71 | 0x02171 | 00 | device_uart_baud[1] | 0x02171 | 00 | device_uart_baud[1] |
| 0x72 | 0x02172 | 00 | device_uart_baud[2] | 0x02172 | 00 | device_uart_baud[2] |
| 0x73 | 0x02173 | 00 | device_uart_baud[3] | 0x02173 | 00 | device_uart_baud[3] |
| 0x74 | 0x02174 | 00 | version_control[0] | 0x02174 | 00 | version_control[0] |
| 0x75 | 0x02175 | 00 | version_control[1] | 0x02175 | 00 | version_control[1] |
| 0x76 | 0x02176 | 00 | version_control[2] | 0x02176 | 00 | version_control[2] |
| 0x77 | 0x02177 | 00 | version_control[3] | 0x02177 | 00 | version_control[3] |
| 0x78 | 0x02178 | 00 | reserved_zero[0] | 0x02178 | 00 | reserved_zero[0] |
| 0x79 | 0x02179 | 00 | reserved_zero[1] | 0x02179 | 00 | reserved_zero[1] |
| 0x7A | 0x0217A | 00 | reserved_zero[2] | 0x0217A | 00 | reserved_zero[2] |
| 0x7B | 0x0217B | 00 | reserved_zero[3] | 0x0217B | 00 | reserved_zero[3] |
| 0x7C | 0x0217C | 00 | reserved_zero[4] | 0x0217C | 00 | reserved_zero[4] |
| 0x7D | 0x0217D | 00 | reserved_zero[5] | 0x0217D | 00 | reserved_zero[5] |
| 0x7E | 0x0217E | 00 | reserved_zero[6] | 0x0217E | 00 | reserved_zero[6] |
| 0x7F | 0x0217F | 00 | reserved_zero[7] | 0x0217F | 00 | reserved_zero[7] |
#### Metadata 0x80..0x9F
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0x80 | 0x02180 | FF | reserved_FF[0] | 0x02180 | FF | reserved_FF[0] |
| 0x81 | 0x02181 | FF | reserved_FF[1] | 0x02181 | FF | reserved_FF[1] |
| 0x82 | 0x02182 | FF | reserved_FF[2] | 0x02182 | FF | reserved_FF[2] |
| 0x83 | 0x02183 | FF | reserved_FF[3] | 0x02183 | FF | reserved_FF[3] |
| 0x84 | 0x02184 | FF | reserved_FF[4] | 0x02184 | FF | reserved_FF[4] |
| 0x85 | 0x02185 | FF | reserved_FF[5] | 0x02185 | FF | reserved_FF[5] |
| 0x86 | 0x02186 | FF | reserved_FF[6] | 0x02186 | FF | reserved_FF[6] |
| 0x87 | 0x02187 | FF | reserved_FF[7] | 0x02187 | FF | reserved_FF[7] |
| 0x88 | 0x02188 | FF | reserved_FF[8] | 0x02188 | FF | reserved_FF[8] |
| 0x89 | 0x02189 | FF | reserved_FF[9] | 0x02189 | FF | reserved_FF[9] |
| 0x8A | 0x0218A | FF | reserved_FF[10] | 0x0218A | FF | reserved_FF[10] |
| 0x8B | 0x0218B | FF | reserved_FF[11] | 0x0218B | FF | reserved_FF[11] |
| 0x8C | 0x0218C | FF | reserved_FF[12] | 0x0218C | FF | reserved_FF[12] |
| 0x8D | 0x0218D | FF | reserved_FF[13] | 0x0218D | FF | reserved_FF[13] |
| 0x8E | 0x0218E | FF | reserved_FF[14] | 0x0218E | FF | reserved_FF[14] |
| 0x8F | 0x0218F | FF | reserved_FF[15] | 0x0218F | FF | reserved_FF[15] |
| 0x90 | 0x02190 | FF | reserved_FF[16] | 0x02190 | FF | reserved_FF[16] |
| 0x91 | 0x02191 | FF | reserved_FF[17] | 0x02191 | FF | reserved_FF[17] |
| 0x92 | 0x02192 | FF | reserved_FF[18] | 0x02192 | FF | reserved_FF[18] |
| 0x93 | 0x02193 | FF | reserved_FF[19] | 0x02193 | FF | reserved_FF[19] |
| 0x94 | 0x02194 | FF | reserved_FF[20] | 0x02194 | FF | reserved_FF[20] |
| 0x95 | 0x02195 | FF | reserved_FF[21] | 0x02195 | FF | reserved_FF[21] |
| 0x96 | 0x02196 | FF | reserved_FF[22] | 0x02196 | FF | reserved_FF[22] |
| 0x97 | 0x02197 | FF | reserved_FF[23] | 0x02197 | FF | reserved_FF[23] |
| 0x98 | 0x02198 | FF | reserved_FF[24] | 0x02198 | FF | reserved_FF[24] |
| 0x99 | 0x02199 | FF | reserved_FF[25] | 0x02199 | FF | reserved_FF[25] |
| 0x9A | 0x0219A | FF | reserved_FF[26] | 0x0219A | FF | reserved_FF[26] |
| 0x9B | 0x0219B | FF | reserved_FF[27] | 0x0219B | FF | reserved_FF[27] |
| 0x9C | 0x0219C | FF | reserved_FF[28] | 0x0219C | FF | reserved_FF[28] |
| 0x9D | 0x0219D | FF | reserved_FF[29] | 0x0219D | FF | reserved_FF[29] |
| 0x9E | 0x0219E | FF | reserved_FF[30] | 0x0219E | FF | reserved_FF[30] |
| 0x9F | 0x0219F | FF | reserved_FF[31] | 0x0219F | FF | reserved_FF[31] |
#### Metadata 0xA0..0xBF
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0xA0 | 0x021A0 | FF | reserved_FF[32] | 0x021A0 | FF | reserved_FF[32] |
| 0xA1 | 0x021A1 | FF | reserved_FF[33] | 0x021A1 | FF | reserved_FF[33] |
| 0xA2 | 0x021A2 | FF | reserved_FF[34] | 0x021A2 | FF | reserved_FF[34] |
| 0xA3 | 0x021A3 | FF | reserved_FF[35] | 0x021A3 | FF | reserved_FF[35] |
| 0xA4 | 0x021A4 | FF | reserved_FF[36] | 0x021A4 | FF | reserved_FF[36] |
| 0xA5 | 0x021A5 | FF | reserved_FF[37] | 0x021A5 | FF | reserved_FF[37] |
| 0xA6 | 0x021A6 | FF | reserved_FF[38] | 0x021A6 | FF | reserved_FF[38] |
| 0xA7 | 0x021A7 | FF | reserved_FF[39] | 0x021A7 | FF | reserved_FF[39] |
| 0xA8 | 0x021A8 | FF | reserved_FF[40] | 0x021A8 | FF | reserved_FF[40] |
| 0xA9 | 0x021A9 | FF | reserved_FF[41] | 0x021A9 | FF | reserved_FF[41] |
| 0xAA | 0x021AA | FF | reserved_FF[42] | 0x021AA | FF | reserved_FF[42] |
| 0xAB | 0x021AB | FF | reserved_FF[43] | 0x021AB | FF | reserved_FF[43] |
| 0xAC | 0x021AC | FF | reserved_FF[44] | 0x021AC | FF | reserved_FF[44] |
| 0xAD | 0x021AD | FF | reserved_FF[45] | 0x021AD | FF | reserved_FF[45] |
| 0xAE | 0x021AE | FF | reserved_FF[46] | 0x021AE | FF | reserved_FF[46] |
| 0xAF | 0x021AF | FF | reserved_FF[47] | 0x021AF | FF | reserved_FF[47] |
| 0xB0 | 0x021B0 | FF | reserved_FF[48] | 0x021B0 | FF | reserved_FF[48] |
| 0xB1 | 0x021B1 | FF | reserved_FF[49] | 0x021B1 | FF | reserved_FF[49] |
| 0xB2 | 0x021B2 | FF | reserved_FF[50] | 0x021B2 | FF | reserved_FF[50] |
| 0xB3 | 0x021B3 | FF | reserved_FF[51] | 0x021B3 | FF | reserved_FF[51] |
| 0xB4 | 0x021B4 | FF | reserved_FF[52] | 0x021B4 | FF | reserved_FF[52] |
| 0xB5 | 0x021B5 | FF | reserved_FF[53] | 0x021B5 | FF | reserved_FF[53] |
| 0xB6 | 0x021B6 | FF | reserved_FF[54] | 0x021B6 | FF | reserved_FF[54] |
| 0xB7 | 0x021B7 | FF | reserved_FF[55] | 0x021B7 | FF | reserved_FF[55] |
| 0xB8 | 0x021B8 | FF | reserved_FF[56] | 0x021B8 | FF | reserved_FF[56] |
| 0xB9 | 0x021B9 | FF | reserved_FF[57] | 0x021B9 | FF | reserved_FF[57] |
| 0xBA | 0x021BA | FF | reserved_FF[58] | 0x021BA | FF | reserved_FF[58] |
| 0xBB | 0x021BB | FF | reserved_FF[59] | 0x021BB | FF | reserved_FF[59] |
| 0xBC | 0x021BC | FF | reserved_FF[60] | 0x021BC | FF | reserved_FF[60] |
| 0xBD | 0x021BD | FF | reserved_FF[61] | 0x021BD | FF | reserved_FF[61] |
| 0xBE | 0x021BE | FF | reserved_FF[62] | 0x021BE | FF | reserved_FF[62] |
| 0xBF | 0x021BF | FF | reserved_FF[63] | 0x021BF | FF | reserved_FF[63] |
#### Metadata 0xC0..0xDF
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0xC0 | 0x021C0 | FF | reserved_FF[64] | 0x021C0 | FF | reserved_FF[64] |
| 0xC1 | 0x021C1 | FF | reserved_FF[65] | 0x021C1 | FF | reserved_FF[65] |
| 0xC2 | 0x021C2 | FF | reserved_FF[66] | 0x021C2 | FF | reserved_FF[66] |
| 0xC3 | 0x021C3 | FF | reserved_FF[67] | 0x021C3 | FF | reserved_FF[67] |
| 0xC4 | 0x021C4 | FF | reserved_FF[68] | 0x021C4 | FF | reserved_FF[68] |
| 0xC5 | 0x021C5 | FF | reserved_FF[69] | 0x021C5 | FF | reserved_FF[69] |
| 0xC6 | 0x021C6 | FF | reserved_FF[70] | 0x021C6 | FF | reserved_FF[70] |
| 0xC7 | 0x021C7 | FF | reserved_FF[71] | 0x021C7 | FF | reserved_FF[71] |
| 0xC8 | 0x021C8 | FF | reserved_FF[72] | 0x021C8 | FF | reserved_FF[72] |
| 0xC9 | 0x021C9 | FF | reserved_FF[73] | 0x021C9 | FF | reserved_FF[73] |
| 0xCA | 0x021CA | FF | reserved_FF[74] | 0x021CA | FF | reserved_FF[74] |
| 0xCB | 0x021CB | FF | reserved_FF[75] | 0x021CB | FF | reserved_FF[75] |
| 0xCC | 0x021CC | FF | reserved_FF[76] | 0x021CC | FF | reserved_FF[76] |
| 0xCD | 0x021CD | FF | reserved_FF[77] | 0x021CD | FF | reserved_FF[77] |
| 0xCE | 0x021CE | FF | reserved_FF[78] | 0x021CE | FF | reserved_FF[78] |
| 0xCF | 0x021CF | FF | reserved_FF[79] | 0x021CF | FF | reserved_FF[79] |
| 0xD0 | 0x021D0 | FF | reserved_FF[80] | 0x021D0 | FF | reserved_FF[80] |
| 0xD1 | 0x021D1 | FF | reserved_FF[81] | 0x021D1 | FF | reserved_FF[81] |
| 0xD2 | 0x021D2 | FF | reserved_FF[82] | 0x021D2 | FF | reserved_FF[82] |
| 0xD3 | 0x021D3 | FF | reserved_FF[83] | 0x021D3 | FF | reserved_FF[83] |
| 0xD4 | 0x021D4 | FF | reserved_FF[84] | 0x021D4 | FF | reserved_FF[84] |
| 0xD5 | 0x021D5 | FF | reserved_FF[85] | 0x021D5 | FF | reserved_FF[85] |
| 0xD6 | 0x021D6 | FF | reserved_FF[86] | 0x021D6 | FF | reserved_FF[86] |
| 0xD7 | 0x021D7 | FF | reserved_FF[87] | 0x021D7 | FF | reserved_FF[87] |
| 0xD8 | 0x021D8 | FF | reserved_FF[88] | 0x021D8 | FF | reserved_FF[88] |
| 0xD9 | 0x021D9 | FF | reserved_FF[89] | 0x021D9 | FF | reserved_FF[89] |
| 0xDA | 0x021DA | FF | reserved_FF[90] | 0x021DA | FF | reserved_FF[90] |
| 0xDB | 0x021DB | FF | reserved_FF[91] | 0x021DB | FF | reserved_FF[91] |
| 0xDC | 0x021DC | FF | reserved_FF[92] | 0x021DC | FF | reserved_FF[92] |
| 0xDD | 0x021DD | FF | reserved_FF[93] | 0x021DD | FF | reserved_FF[93] |
| 0xDE | 0x021DE | FF | reserved_FF[94] | 0x021DE | FF | reserved_FF[94] |
| 0xDF | 0x021DF | FF | reserved_FF[95] | 0x021DF | FF | reserved_FF[95] |
#### Metadata 0xE0..0xFF
| offset | F13 device address | value | F13 field[byte] | F24 device address | value | F24 field[byte] |
| --- | --- | --- | --- | --- | --- | --- |
| 0xE0 | 0x021E0 | FF | reserved_FF[96] | 0x021E0 | FF | reserved_FF[96] |
| 0xE1 | 0x021E1 | FF | reserved_FF[97] | 0x021E1 | FF | reserved_FF[97] |
| 0xE2 | 0x021E2 | FF | reserved_FF[98] | 0x021E2 | FF | reserved_FF[98] |
| 0xE3 | 0x021E3 | FF | reserved_FF[99] | 0x021E3 | FF | reserved_FF[99] |
| 0xE4 | 0x021E4 | FF | reserved_FF[100] | 0x021E4 | FF | reserved_FF[100] |
| 0xE5 | 0x021E5 | FF | reserved_FF[101] | 0x021E5 | FF | reserved_FF[101] |
| 0xE6 | 0x021E6 | FF | reserved_FF[102] | 0x021E6 | FF | reserved_FF[102] |
| 0xE7 | 0x021E7 | FF | reserved_FF[103] | 0x021E7 | FF | reserved_FF[103] |
| 0xE8 | 0x021E8 | FF | reserved_FF[104] | 0x021E8 | FF | reserved_FF[104] |
| 0xE9 | 0x021E9 | FF | reserved_FF[105] | 0x021E9 | FF | reserved_FF[105] |
| 0xEA | 0x021EA | FF | reserved_FF[106] | 0x021EA | FF | reserved_FF[106] |
| 0xEB | 0x021EB | FF | reserved_FF[107] | 0x021EB | FF | reserved_FF[107] |
| 0xEC | 0x021EC | FF | reserved_FF[108] | 0x021EC | FF | reserved_FF[108] |
| 0xED | 0x021ED | FF | reserved_FF[109] | 0x021ED | FF | reserved_FF[109] |
| 0xEE | 0x021EE | FF | reserved_FF[110] | 0x021EE | FF | reserved_FF[110] |
| 0xEF | 0x021EF | FF | reserved_FF[111] | 0x021EF | FF | reserved_FF[111] |
| 0xF0 | 0x021F0 | FF | reserved_FF[112] | 0x021F0 | FF | reserved_FF[112] |
| 0xF1 | 0x021F1 | FF | reserved_FF[113] | 0x021F1 | FF | reserved_FF[113] |
| 0xF2 | 0x021F2 | FF | reserved_FF[114] | 0x021F2 | FF | reserved_FF[114] |
| 0xF3 | 0x021F3 | FF | reserved_FF[115] | 0x021F3 | FF | reserved_FF[115] |
| 0xF4 | 0x021F4 | FF | reserved_FF[116] | 0x021F4 | FF | reserved_FF[116] |
| 0xF5 | 0x021F5 | FF | reserved_FF[117] | 0x021F5 | FF | reserved_FF[117] |
| 0xF6 | 0x021F6 | FF | reserved_FF[118] | 0x021F6 | FF | reserved_FF[118] |
| 0xF7 | 0x021F7 | FF | reserved_FF[119] | 0x021F7 | FF | reserved_FF[119] |
| 0xF8 | 0x021F8 | FF | reserved_FF[120] | 0x021F8 | FF | reserved_FF[120] |
| 0xF9 | 0x021F9 | FF | reserved_FF[121] | 0x021F9 | FF | reserved_FF[121] |
| 0xFA | 0x021FA | FF | reserved_FF[122] | 0x021FA | FF | reserved_FF[122] |
| 0xFB | 0x021FB | FF | reserved_FF[123] | 0x021FB | FF | reserved_FF[123] |
| 0xFC | 0x021FC | FF | reserved_FF[124] | 0x021FC | FF | reserved_FF[124] |
| 0xFD | 0x021FD | FF | reserved_FF[125] | 0x021FD | FF | reserved_FF[125] |
| 0xFE | 0x021FE | FF | reserved_FF[126] | 0x021FE | FF | reserved_FF[126] |
| 0xFF | 0x021FF | FF | reserved_FF[127] | 0x021FF | FF | reserved_FF[127] |
### Example BIN and CRC location in this table
| Item | F13 (MCU CAN device) | F24 (MCU CAN device) |
| --- | --- | --- |
| image_size | 0x4F54 | 0x1080 |
| stored image CRC32 | 0x0C297B5E | 0x4837111E |
| CRC32 Flash address | 0x06F50..0x06F53 | 0x0307C..0x0307F |
| metadata staging CRC32 | 0x6305ABC5 | 0x1EFB688C |
F13 device example BIN SHA-256: `EBF2B63264968F7D9609C9D99EE4F23DD5AE49F4AB9D15CD4EE2B8FEC136B125`.
F24 device example BIN SHA-256: `CD2B4A51038888FF7E35C0C70A250C598BFCBE1A5760530645C5B6F91E36388C`.
<!-- METADATA_BYTES_END -->

<a id="guide-reference-7"></a>

### Field semantics and editing limits

- core_length=128; the full metadata region is 256 bytes<br>0x80..0xFF is reserved and must be filled entirely with FF under the contract.
- flags=0x0003, protocol ID/version, checksum type, and magic belong to the fixed contract.
- Compare flags against the complete 0x0003 value.
- Changes to bit definitions require matching producer and validator updates.

- The CAN mode mask bit0 represents Classical<br>Current F13 id_format=0 represents standard. nominal_rate_mask bit2 represents 500K; the mask is not decimal 500000.
- target_id/board_id are logical identifiers<br>MCU part/family is null-terminated, otherwise zero-padded ASCII, rather than a Flash address.
- image_size is the actual packaged BIN length including the final 4-byte CRC<br>app_capacity is the maximum capacity allowed by the partition.
- app_version is 0x00MMmmpp; app_build is a 32-bit build identifier.
  post-build generates image_size/CRC from the actual build outputs.
- UPD1 image_role：1=DEVICE_APP、2=HOST_BRIDGE_APP<br>update_transports：bit0 CAN、bit1 I2C、bit2 UART。
- irq_abi identifies the fixed vector interface. minimum_boot is the minimum compatible Boot version, rather than a minimum App version.
- The CAN device uses policy_version=3 and device_uart_baud of 0<br>`version_control` is at `0x74..0x77`; subsequent `0x78..0x7F` is 0.
- The App header generates `version_control`.
- `0` allows any version; with `1`, the Boot restricts normal START to the same or a newer version.
- Operation and maintenance confirmation are in [Tool version policy](https://released.github.io/slide_simple_renesas_isp_tool/#force-old-version).


<a id="guide-reference-8"></a>

## 3. Example code, producers, and editing locations

| Purpose | Source/location | How to read or edit |
| --- | --- | --- |
| F13 metadata generation constants | [ftable.inc](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/ftable.inc) | This file is generated<br>Edit the App's app_image_config.h; the App-mode generator combines it with the Boot contract to generate constants<br>Do not edit .inc manually |
| F13 byte layout/policy | [ftable_RL78_F13.asm](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/ftable_RL78_F13.asm) | .appmeta starts at APP_MANIFEST_TABLE; .DB4 stores 4 bytes in LE order<br>The final 128 bytes are filled with FF |
| F13 actual size/CRC packaging | [generate_update_image.ps1](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/generate_update_image.ps1) | Determine the end from the map, patch image_size, and calculate the trailing CRC<br>ExpectedTargetId and other checks must also match the new project |
| Device metadata decoding/validation | `image_metadata.c/.h`, `image_metadata_config.h`, and `image_metadata_profile.c` in the [Boot sources](https://github.com/released/RL78_F13_Boot_loader_CAN) | ImageMetadataRead32 decodes LE32<br>ImageMetadataValidate checks g_image_metadata_contract<br>The complete API is in [C module porting](https://released.github.io/slide_boot_loader_for_RL78/#device-metadata-parser) |
| CAN metadata staging/SEAL | [can_boot_metadata.inc](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/can_boot_metadata.inc) | MetadataStage checks ordering/replay<br>MetadataSeal calls shared validation and checks the staging CRC; the parser does not erase/program Flash |
| F13 CAN decoding and replies | [can_boot_transport.c](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/hal/isp/can_boot_transport.c)／[can_boot_block.inc](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/hal/isp/can_boot_block.inc) | CAN_BootReceive、CAN_BootSend、BlockBegin／Segment／Check |
| F24 device contract and packaging | `image_metadata_config.h`, `can_boot_config.h`, `tools/device_common.ps1`, and `tools/package_images.ps1`<br>[Project entry](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device) | Get-DeviceMetadata combines image/CAN settings to produce fields; Get-PackagedDeviceApp checks linked contents and CRC |
| Shared policy constants | [image_policy.h](https://github.com/released/simple_renesas_isp_tool/blob/main/firmware/common/image_policy.h) | ROLE/CAN/I2C/UART bits, IRQ ABI, and core/policy lengths |
| Tool image parsing | [firmware_update_profile.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/firmware_update_profile.cpp) | Validate the BIN, metadata, CRC, and destination |
| Tool CAN frame encoding | [f13_boot_profile.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/f13_boot_profile.cpp) | BuildStartRequest, BuildBlockRequest, and Client::StageMetadata/SendBlock; compare against the per-byte table below |

### Relationship between F13 assembly constants and actual byte values

```asm
; Values from the paired F13 CAN example, not a new device configuration.
IMAGE_MANIFEST_FORMAT_INFO .EQU 0x00038006
IMAGE_MANIFEST_PROTOCOL    .EQU 0x01050001
IMAGE_MANIFEST_TARGET      .EQU 0x0001F13B
; .DB4 emits little-endian words:
; metadata 04..07 = 06 80 03 00
; metadata 08..0B = 01 00 05 01
; metadata 0C..0F = 3B F1 01 00
```

For a target_id change, check IMAGE_TARGET_ID in the Boot metadata header and IMAGE_MANIFEST_TARGET in the App,
post-build validation, and Tool live INFO, rather than changing only 0x0210C. CAN ID changes must also prevent overlap between control/response and raw720..727.

<a id="guide-reference-9"></a>

### C90 example: read metadata without relying on struct padding

```c
/* The input is a RAM copy beginning at metadata offset 0x00. */
static unsigned long ReadLe32(const unsigned char *p)
{
    return (unsigned long)p[0] |
           ((unsigned long)p[1] << 8) |
           ((unsigned long)p[2] << 16) |
           ((unsigned long)p[3] << 24);
}

static unsigned long ExampleDeviceAppStart(const unsigned char *metadata)
{
    return ReadLe32(metadata + 0x1C);
}
```

- This example illustrates LE and field offset.
- Complete validation also checks magic, format, length, and CRC.
- Read remote RL78 Flash through the actual compiler's far pointer/read API into RAM. The example near pointer cannot address all Flash directly.
- Flash erase/write must use that MCU's FSL/RFD and protection workflow, rather than ordinary pointer assignment.


<a id="guide-reference-10"></a>

## 4. Per-byte CAN payload format

Byte0..Byte7 refers to the CAN Data payload, excluding ID, DLC, and CAN hardware CRC/ACK. Not every command uses DLC8.
A dash in the table means that byte is not transmitted, rather than requiring 00 padding. All offset/size/CRC values are LE.

### CAN Upgrade：control request（ID0x700）

| Command | DLC | B0 | B1 | B2 | B3 | B4 | B5 | B6 | B7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HELLO | 1 | 01 | - | - | - | - | - | - | - |
| START | 8 | 02 | protocol | target0 | target1 | size0 | size1 | size2 | size3 |
| FORCE_START | 8 | 0E | protocol | target0 | target1 | size0 | size1 | size2 | size3 |
| END | 1 | 04 | - | - | - | - | - | - | - |
| ABORT | 1 | 05 | - | - | - | - | - | - | - |
| ENTER | 1 | 06 | - | - | - | - | - | - | - |
| INFO | 2 | 07 | page | - | - | - | - | - | - |
| METADATA | 8 | 08 | metaOff0 | metaOff1 | 00 | data0 | data1 | data2 | data3 |
| SEAL | 8 | 09 | 00 | 00 | 00 | metaCrc0 | metaCrc1 | metaCrc2 | metaCrc3 |
| METADATA_RESET | 1 | 0A | - | - | - | - | - | - | - |
| BLOCK_BEGIN | 8 | 0B | imageOff0 | imageOff1 | imageOff2 | blockCrc0 | blockCrc1 | blockCrc2 | blockCrc3 |
| BLOCK_COMMIT | 8 | 0C | imageOff0 | imageOff1 | imageOff2 | blockCrc0 | blockCrc1 | blockCrc2 | blockCrc3 |

- The current protocol is 05.
- The current target is 0xF13B, so START B2/B3=3B/F1.
- The App handles only INFO/ENTER.
- HELLO and update commands belong to the Boot. No ENTER is needed when already in the Boot.
- IDs in this table are the current F13 example.
- The Tool must still check metadata/live INFO.
- INFO page0x1A advertises the raw data base ID and block size. They are not in the metadata request_id/response_id fields.
- The three ID groups must not overlap when porting.
- The size is the complete BIN length, rather than capacity.
- metaOff is relative to the 256-byte metadata.
- imageOff is relative to the entire BIN and 64-byte aligned.
- data0..3 contains the 4 raw bytes of this METADATA chunk.
- metaCrc is the complete 256-byte CRC; blockCrc is the actual-length CRC for this block.
- BEGIN and COMMIT must use the same imageOff/blockCrc.
- BEGIN has no ACK. COMMIT returns ACK only after successful validation and programming.


### Raw image frame（ID0x720..0x727）

| Byte | Meaning |
| --- | --- |
| B0 | BIN[imageOff + segment*8 + 0] |
| B1 | BIN[imageOff + segment*8 + 1] |
| B2 | BIN[imageOff + segment*8 + 2] |
| B3 | BIN[imageOff + segment*8 + 3] |
| B4 | BIN[imageOff + segment*8 + 4] |
| B5 | BIN[imageOff + segment*8 + 5] |
| B6 | BIN[imageOff + segment*8 + 6] |
| B7 | BIN[imageOff + segment*8 + 7] |

- segment=CAN_ID-0x720, in the range 0..7.
- All 8 bytes are image data; there is no separate command/sequence/CRC8.
- A final block shorter than 8 but still 4-byte aligned uses DLC4 and transmits only B0..B3.
- Unused bytes are not programmed into Flash.
- Individual raw frames have no reply.


### Response（ID0x701）

| Response | DLC | B0 | B1 | B2 | B3 | B4 | B5 | B6 | B7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HELLO | 8 | 01 | status | protocol | format | target0 | target1 | capKiB0 | capKiB1 |
| INFO | 8 | 07 | status | page | state | value0 | value1 | value2 | value3 |
| ENTER | 2 | 06 | status | - | - | - | - | - | - |
| common ACK／NACK | 8 | echoedCmd | status | detail0 | detail1 | value0 | value1 | value2 | value3 |

- status=00 means success. Interpret nonzero values according to the command/status.
- Examples: 01 BAD_COMMAND, 03 BAD_SEQUENCE, 05 FLASH_ERROR, 06 CRC_ERROR, 09 BAD_IMAGE.
- INFO state=1 App、2 Boot。
- INFO page0 value includes target/protocol/format. Other page definitions are in [the CAN protocol](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/CAN_BOOT_PROTOCOL.md).


| ACK command | detail（B2..3） | value（B4..7） |
| --- | --- | --- |
| START | 0 | Absolute Flash address of the App start |
| METADATA_RESET | 0 | 256 |
| METADATA | Next metadata offset | 256 |
| SEAL | 256 | 256 |
| BLOCK_COMMIT | Low 16 bits of (imageOff / 64) | Next expected absolute Flash address |
| END | Low 16 bits of (image_size / 4) | Complete image CRC32 calculated by the device |
| ABORT | Low 16 bits of the current expected image byte offset / 4 | Current Flash address<br>Does not promise resume after disconnection |

- Read-only INFO example: TX ID0x700 / DLC2 / `07 00`.
- The Boot normally replies with ID0x701 / DLC8 / `07 00 00 02 3B F1 05 06`: command, OK, page0, Boot state, target LE16, protocol, and format.
- The ACK for a successful first 64-byte block is `0C 00 00 00 40 20 00 00`. The final four bytes decode to the next Flash address 0x02040.
- An ACK example is not the complete programming workflow.
- Complete the live comparison, metadata staging/SEAL, and START first. Arbitrary raw frames cannot be programmed directly.


<a id="guide-reference-11"></a>

### Difference from Custom Transfer/Bridge Self Test

| Byte | Transfer request 0x710 | Transfer response 0x711 | Self Test 0x123 |
| --- | --- | --- | --- |
| B0 | A5 magic | 5A magic | 11 |
| B1 | protocol 01 | protocol 01 | 22 |
| B2 | Nonzero sequence | Matching sequence | 33 |
| B3 | command | Matching command<br>7F on error | 44 |
| B4 | argument0 | response0 | 55 |
| B5 | argument1 | response1 | 66 |
| B6 | argument2 | response2 | 77 |
| B7 | CRC8(Byte0..6) | CRC8(Byte0..6) | counter increments from 00 on each Start and wraps to 00 after FF |

- Transfer uses fixed DLC8 and CRC8 polynomial07, init00, xorout00, without reflection.
- Command parameters are in [the Transfer protocol](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/F13_TRANSFER_PROTOCOL.md).
- Self Test is not an update protocol and has no Byte7 CRC.
- Use a CAN analyzer to observe actual bus signals.


<a id="guide-reference-12"></a>

## 5. Adapting to a project: change order and validation

1. Select an MCU CAN device project first. Confirm the hardware manual's Flash/RAM range, CAN clock, and physical vector addresses.
2. Set partitions, target ID, and IRQ ABI in the Boot's `image_metadata_config.h`<br>
   `can_boot_config.h` configures CAN IDs/rate; `boot_app_handoff.h` configures the shared RAM handoff.
   The Linker's App start and vector/metadata layout correspond to the same partition.
3. Edit `app_image_config.h` and `app_irq_handlers.h` in the App.
- F13 generates `ftable.inc` through PowerShell.
- F24 generates metadata INC through `Get-DeviceMetadata`. Both generate tables through the App-local pre-build.

4. After building, check the map, packaged BIN metadata/CRC, and every BR destination.
- The App start is a link setting.
- The Tool's App Start Override is for comparison; it does not relocate the BIN.

5. Load the BIN in the Tool and validate it offline, then use Discover to obtain live device information.
   The update workflow stages/seals the complete metadata through staging/SEAL before permitting START and block programming.
6. Packaging-field or contract changes require matching generator, Boot validator, Tool parser, and test updates.


<!-- FLASH_REFERENCE_END -->


<!-- REPORT_CAN_HEALTH_BEGIN -->
<a id="mcu-can-device-健康回覆與唯讀驗證"></a>

<a id="can-health-reference"></a>

### MCU CAN device health replies and read-only verification

- APP_READY and INFO are separate; INFO is descriptive information.
- APP_READY indicates required initialization and local checks passed.
- Current reference App local checks cover clock, CAN initialization and an observed timer IRQ.
- When adding application functions, include required checks in App readiness assessment.
- This does not require changes to the fixed IRQ forwarding interface.


| CAN frame | Format / meaning |
| --- | --- |
| Health request | control request ID，DLC2：`07 1B` |
| Diagnostics capability | INFO page `1C`, LE32 bit0 health, bit1 Boot VERIFY, bit2 detailed errors<br>Tool enables VERIFY from live bit1, not MCU name / version guesses |
| Health response | response ID，DLC8：`07 status 1B state health0 health1 health2 health3` |
| health byte0 | `01` = READY, `00` = not ready |
| health byte1 | bit0 clock, bit1 CAN, bit2 timer<br>Current all-pass value is `07` |
| health byte2 | bit0 handed off by Boot; bit1 update completed this run |
| health byte3 | MCU RESF reset flags<br>Refer to that MCU hardware manual |
| VERIFY request | control request ID，DLC1：`0D` |
| VERIFY response | response ID, DLC8: `0D status 00 00 crc0 crc1 crc2 crc3`<br>Compare image range with live INFO App start / installed size |

- VERIFY executes in Boot without an active update and only reads Flash.
- Tool enables Verify Installed only when the corresponding device Boot provides it.
- F13 device supports read-only VERIFY.
- App health pages apply to the respective F13 / F24 device reference App.


| Device Boot status | Meaning |
| --- | --- |
| `0A METADATA` | metadata fixed fields or reserved bytes mismatch |
| `0B UPDATE_POLICY` | role, allowed update interface or minimum Boot mismatch |
| `0C IRQ_ABI` | Fixed vector forwarding contract mismatch |
| `0D FLASH_LAYOUT` | App start / capacity / Flash / Boot / erase layout mismatch |
| `0E VERSION_DOWNGRADE` | Valid installed App enables version control and target App is older<br>Normal START rejects before erase / write |
| `09 BAD_IMAGE` | Other image / integrity prerequisites mismatch |
<!-- REPORT_CAN_HEALTH_END -->

---

[Previous: Boot/App porting and Flash](porting.html) · [Guide home](index.html) · [Next: experiment data by interface](experiments.html)
