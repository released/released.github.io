[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# App Metadata and IRQ

Image configuration, Metadata generation, IRQ mapping and build validation.

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](architecture.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RL78/F13](flash-partition.html#boot-partition-f13)<br>[RL78/F24](flash-partition.html#boot-partition-f24)<br>[RL78/G16](flash-partition.html#boot-partition-g16)<br>[RL78/G22](flash-partition.html#boot-partition-g22) |
| Flash / IDE with a custom protocol | [RL78/F13](flash-library-f13.html#flash-only-f13)<br>[RL78/F24](flash-library-f24.html#flash-only-f24)<br>[RL78/G16](flash-library-g16.html#flash-only-g16)<br>[RL78/G22](flash-library-g22.html#flash-only-g22) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/app-development.html) · [RH850](../slide_boot_loader_for_RH850/app-development.html) · [RA6](../slide_boot_loader_for_RA6/app-development.html) · [U5L](../slide_boot_loader_for_U5L/app-development.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| A. Project configuration and shared interfaces | [Read](#guide-app-development-1) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-1) |
| B. Metadata configuration and generation sources | [Read](#guide-app-development-2) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-2) |
| C. App Vector Table: adding an IRQ | [Read](#guide-app-development-3) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-3) |
| D. Generation and build | [Read](#guide-app-development-4) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-4) |
| E. BIN and vector validation | [Read](#guide-app-development-5) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-5) |
| F. Common errors and the limits of App-only updates | [Read](#guide-app-development-6) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-6) |
| G. Device CAN rates: 250K / 500K / 1M | [Read](#guide-app-development-7) | [RH850](../slide_boot_loader_for_RH850/app-development.html#guide-app-development-7) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_WORKSHOP_BEGIN -->
<a id="device-metadata-vector-workshop"></a>

## Device development: edit Metadata, add an IRQ, generate and validate the App

- App configuration and build workflows for **F13 (MCU CAN device)** and **F24 (MCU CAN device)**.
- Both update the App over CAN. pre-build / post-build converts project settings into an image.
- These projects jointly provide the [golden sample](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/DEVICE_GOLDEN_SAMPLE_zh-TW.md) for subsequent MCU families.
- Edit the C header settings and run Build / Rebuild directly in CS+.
- Existing project hooks automatically generate, check and package the image.


<a id="guide-app-development-1"></a>

### A. Project configuration and shared interfaces

| Item | F13 (MCU CAN device) | F24 (MCU CAN device) |
| --- | --- | --- |
| Boot／App | `RL78_F13_Boot_loader_CAN`／`RL78_F13_Boot_loader_CAN_app` | `RL78_F24_Boot_loader_CAN`／`RL78_F24_Boot_loader_CAN_app` |
| MCU／Flash driver | R5F10BMG／FSL | R7F124FPJ5xFB / RFD; code needed while Flash is busy runs in RAM |
| Target／IRQ ABI | `0xF13B`／F1V1 | `0xF24B`／F2V1 |
| Boot / App start | 8 KiB／`0x2000` | 8 KiB／`0x2000` |
| App capacity | `0x1DC00`, 119 KiB<br>The final 1 KiB is protected | `0x3DC00`, 247 KiB<br>The final 1 KiB is protected |
| Update contract | App image format 6、CAN protocol 5、Classical 500K | The format and protocol are shared; identity and geometry differ |
| Version / build configuration source | App `app_image_config.h` | App `app_image_config.h` |
| IRQ configuration source | `app_irq_handlers.h` and registered ISR C source files belonging to each App | Same as the preceding column |

- Each App project contains its settings, source and build scripts and can be built independently.
- Keep the installed Boot / App contracts compatible.
- [Directories and program entry points](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry) describes source ownership.
- F13 sources are available from [Boot](https://github.com/released/RL78_F13_Boot_loader_CAN) / [App](https://github.com/released/RL78_F13_Boot_loader_CAN_app).
- F24 device board settings and build details are covered in [F24 CAN device configuration](https://released.github.io/slide_boot_loader_for_RL78/#f24-can-device).
- A standalone Transfer project is a complete communication-test image, not an App update BIN for the Tool.


#### A1. Configuration files and generated artifacts

| File | Contents | Editing method |
| --- | --- | --- |
| `app_image_config.h` | App version, build and image identity checks | User configuration |
| Each project's `image_metadata_config.h` | Format, MCU / Flash, IRQ ABI, update policy and Boot version | Shared image contract<br>After a change, check Boot / App, the linker, packaging and the Tool |
| Each project's `can_boot_config.h` | CAN ID, advertised rates, commands and receive rules | CAN communication settings<br>Update together with the actual clock / timing |
| Each project's `boot_app_handoff.h` | Shared RAM, IRQ owner and one-time handoff markers | Startup handoff contract<br>Must match the linker / startup / vector generators |
| `hal/image/image_metadata.c/.h` | Runtime field decoding and complete metadata validation | Shared C90 module<br>Compiled separately into Boot and App |
| `image_metadata_profile.c` | The 32-word metadata core accepted by this project | Combines the image contract with ISP settings<br>Does not access driver register |
| `app_irq_handlers.h` | Physical vector to ISR function name | User configuration paired with the App's ISR C source file |
| `.inc`, identity header and vector table | Inputs required for compilation and packaging | Generator output<br>Filenames are listed under [Build products](#device-app-build) |
| `DefaultBuild/app_build_report.html` | Actual BIN metadata, addresses, CRC and vector table | post-build output<br>Open in a browser; see [Build summary](#device-app-build-report) |

Both device projects use the same C header fields. Generators emit the appropriate files for each Boot contract.

- Shared Metadata declarations use `IMAGE_*` names in an independent header.
- Does not include a CAN driver.
- CAN parameters remain recorded in the BIN. Generators and validators read `can_boot_config.h` when assembling the fields, so the metadata header does not maintain another copy of CAN ID or rates.


- For routine App releases, edit `app_image_config.h`.
- For MCU, partition or format changes, check `image_metadata_config.h`.
- For CAN communication changes, check `can_boot_config.h` and the driver.
- The CS+ project tree already lists this project's configuration header.
- Boot / App each retain their own contract.
- When changing the MCU, partitions or communication configuration, update both installed projects separately.


<a id="device-app-json"></a>
<a id="device-app-config"></a>

<a id="guide-app-development-2"></a>

### B. Metadata configuration and generation sources

| Category / field | Edited or generated at | App-only update? |
| --- | --- | --- |
| App version／build | Both edit `APP_IMAGE_VERSION` / `APP_IMAGE_BUILD` in `app_image_config.h` | Yes, within the existing contract |
| Version control | `APP_IMAGE_VERSION_CONTROL`<br>`0U` allows any version by default; `1U` permits the same or a newer version | Yes<br>The successfully updated image supplies the setting |
| image_size / CRC address / CRC32 | Determined by the linker map and post-build packaging | Generated automatically; do not enter an estimated size or modify it with a hex editor |
| Target、MCU part／family、Flash geometry、CAN IDs／rate | The Boot contract, App producer, linker / backend, packaging and live INFO must agree | Shared Boot / App contract |
| Role／transport／IRQ ABI／minimum Boot | Generated by the matching Boot config / producer<br>Validated by both Boot and the Tool | Checked by Boot / Tool |
| Metadata reserved `0x80..0xFF` | The Producer always fills this with `FF` | Update both the producer and validator when adding a field |
| `APP_IMAGE_TARGET_ID`／`APP_IMAGE_ROLE`／`APP_IMAGE_UPDATE_TRANSPORTS` | The App / Boot contract identity check | Target：F13 `0xF13B`、F24 `0xF24B`<br>role `1U`＝DEVICE_APP、transport `0x01U`＝CAN |

- Packed version uses `(major << 16) | (minor << 8) | patch`.
- Each component occupies one byte.
- The versions and dates below illustrate configuration differences.
- build is a decimal integer.
- App version, Boot version and minimum Boot are separate fields.


| Define | Function and purpose | Example / handling of other values |
| --- | --- | --- |
| `APP_IMAGE_VERSION` | The App's own major / minor / patch<br>Used for version comparison | `0x00020103UL` = 2.1.3<br>Does not need to equal the Boot version |
| `APP_IMAGE_BUILD` | App build identifier<br>Not used to order versions | `20261018UL`<br>Does not need to match the Boot build<br>Changing only build still counts as the same version |
| `APP_IMAGE_TARGET_ID` | Checks image identity against the paired Boot; not an MCU selector | F13 `0xF13BU` / F24 `0xF24BU`<br>Changing only this field to `0xF33BU` is rejected by pre-build |
| `APP_IMAGE_ROLE` | Update destination role | Protocol values: `1U` = DEVICE_APP, `2U` = HOST_BRIDGE_APP<br>This project requires `1U`; `2U` or the undefined value `5U` is rejected during generation |
| `APP_IMAGE_UPDATE_TRANSPORTS` | Allowed update-interface bitmask; distinct from peripherals used by the running App | Protocol values: `0x01U` = CAN, `0x02U` = I2C, `0x04U` = UART; `0x03U` = CAN + I2C<br>This CAN project accepts only `0x01U`; other values do not enable another update workflow |
| `APP_IMAGE_VERSION_CONTROL` | Version policy of the valid installed App | `0U` = any version; `1U` = same or newer<br>Other values are rejected during generation<br>Maintenance operation: [force downgrade](https://released.github.io/slide_simple_renesas_isp_tool/#force-old-version) |

- The Boot's own version / build are defined by `IMAGE_BOOT_VERSION` / `IMAGE_BOOT_BUILD` in `image_metadata_config.h`.
- The App producer records that Boot version as the minimum Boot in metadata.
- The board's Boot version must be at least this value.
- For example, Boot 1.7.0 can be paired with App 2.1.3.
- App and Boot versions are not compared for equality.
- Keep the Boot setting when updating only a compatible App.


#### B1. F13: edit app_image_config.h

- The following is an App release-configuration example.
- The six define entries and their accepted values are described in the table above.
- For example, change the version to 1.5.1 and build to 20261016:


```c
#ifndef APP_IMAGE_CONFIG_H
#define APP_IMAGE_CONFIG_H

/* App release: packed major/minor/patch, independent of Boot version. */
#define APP_IMAGE_VERSION           (0x00010501UL)
#define APP_IMAGE_BUILD             (20261016UL)
/* Contract checks: these values must match this project's Boot profile. */
#define APP_IMAGE_TARGET_ID         (0xF13BU)
#define APP_IMAGE_ROLE              (1U)    /* DEVICE_APP */
#define APP_IMAGE_UPDATE_TRANSPORTS (0x01U) /* CAN */
#define APP_IMAGE_VERSION_CONTROL   (0U)    /* 0=any; 1=same/newer */

#endif
```

- The App pre-build reads this project's C header and generates `ftable.inc` / `app_identity.h`.
- `ftable_RL78_F13.asm` lays out the metadata.
- Packaging fills in the actual length and CRC.
- `IMAGE_SIZE_POST_BUILD = 0xFFFFFFFF` is the size placeholder before packaging.


#### B2. F24 device: edit app_image_config.h

- Uses the same six define entries.
- Change version / build for a release; retain project identity as listed below.


| Field | F13 example | F24 example |
| --- | --- | --- |
| `APP_IMAGE_VERSION` | `0x00010501UL`，1.5.1 | `0x00010001UL`，1.0.1 |
| `APP_IMAGE_BUILD` | `20261016UL` | `20261016UL` |
| `APP_IMAGE_TARGET_ID` | `0xF13BU` | `0xF24BU` |
| Role／transport／version control | `1U`／`0x01U`／`0U` | `1U`／`0x01U`／`0U` |

- `tools/prepare_projects.ps1` reads this project's header and generates identity, metadata and the IRQ table.
- `tools/package_images.ps1` checks the compiled contents and project contract, then fills in the actual length and trailing CRC.
- Both use App-local settings and tools.
- An App-only build does not read or modify another Boot project.
- The installed Boot must still satisfy the [Update policy](https://released.github.io/slide_simple_renesas_isp_tool/#image-update-policy).


- `app_image_config.h` uses the six `APP_IMAGE_*` define entries above and a fixed include guard.
- Values are hexadecimal or decimal C integers, optionally followed by `U` / `UL` and enclosed in one pair of parentheses.
- version: `0x00000000..0x00FFFFFF`; build: `0..4294967294`.
- Settings are literal values, without conditional compilation, other include directives or expressions.
- C90 `/* ... */` comments may remain.
- Generators reject missing, duplicate or unknown define entries, contract mismatches and non-integer settings.


#### B3. Checking address and byte results

- The two device projects share the same App start, so the address values below are identical.
- **Field values and image capacity still differ.**
- Complete fields are listed in the [Flash / Metadata byte reference](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).
- Each project's field values are generated from its own App settings and Boot contract.


| Field | Metadata offset | BIN offset | Absolute Flash address | INTP1 example value |
| --- | --- | --- | --- | --- |
| App version | `0x10..0x13` | `0x110..0x113` | `0x2110..0x2113` | F13：`01 05 01 00`<br>F24：`01 00 01 00` |
| App build | `0x14..0x17` | `0x114..0x117` | `0x2114..0x2117` | 20261016，LE32 |
| Actual image size | `0x18..0x1B` | `0x118..0x11B` | `0x2118..0x211B` | Must equal the BIN file length, not capacity |
| Policy／IRQ ABI | `0x60..0x6F` | `0x160..0x16F` | `0x2160..0x216F` | DEVICE_APP, permitted CAN, the applicable ABI and minimum Boot |
| Version control | `0x74..0x77` | `0x174..0x177` | `0x2174..0x2177` | `0U` / `1U`, LE32<br>The Boot compares the installed version during normal START |
| Reserved FF | `0x80..0xFF` | `0x180..0x1FF` | `0x2180..0x21FF` | 128 bytes, all `FF` |
| Tail CRC32 | Outside metadata | `actual size - 4` | `0x2000 + actual size - 4` | CRC32 of all preceding BIN bytes, LE32 |

#### B4. Metadata generation path

```mermaid
flowchart TD
    CONFIG["MCU CAN device App<br/>app_image_config.h"] --> PRE["App pre-build<br/>metadata INC／identity header"]
    IMAGE["image_metadata_config.h<br/>Image format and project configuration"] --> PRE
    CANCFG["can_boot_config.h<br/>CAN communication parameters"] --> PRE
    PRE --> LINK["Linker map: actual code / data ranges"]
    LINK --> PACK["Each project's post-build<br/>Generates or fills in metadata, actual size and tail CRC"]
    PACK --> BIN["Packaged update.bin<br/>Distinct from raw MOT / ABS"]
```

<a id="device-metadata-parser"></a>

#### B5. Metadata C module and porting entry

- The two device projects compile `image_metadata.c` separately into Boot / App. `image_metadata.h` declares the interface.
- The module contains no CAN driver, Flash programming/erase operation or reset operation.
- App INFO field reads and Boot metadata validation use the same interfaces.
- `image_metadata_profile.c` defines the project's `g_image_metadata_contract[32]`, combining the image contract and ISP settings into the expected core.
- CAN staging, ordering/retransmission and SEAL remain in the adapter.


| API | Input and result | Validation coverage |
| --- | --- | --- |
| `ImageMetadataRead32(data, length, offset, &value)` | data points to metadata byte0<br>At least 256 bytes must be available; offset is 0..252<br>Returns 1 on success; returns 0 and clears the output on failure | Reads any LE32 window from an unaligned byte buffer<br>Does not establish that identity or CRC passed |
| `ImageMetadataValidate(words)` | A complete aligned array of 64 native 32-bit words<br>Returns `IMAGE_METADATA_OK` on success | 128-byte core, 128-byte reserved FF, size, version encoding, build, version-control value, minimum Boot, partitions, identity, ISP parameters and IRQ ABI |

- The C90 module requires a 32-bits `unsigned long`; the header checks its width.
- A word pointer mapped directly onto Flash is suitable for an aligned little-endian CPU.
- For a Byte-oriented or big-endian backend, first decode 64 words with `ImageMetadataRead32` into an aligned native word array, then run complete metadata validation.
- The caller verifies length, source range and alignment.
- The example's Flash metadata and RAM staging buffer follow this layout.


Complete metadata validation does not include the whole-image CRC or replace the installed-App version-policy decision at START.
Check field readability, image-contract compatibility and complete-image startup validity separately.

```mermaid
flowchart TD
    RX["ISP adapter<br/>Collects all 256-byte metadata"] --> CHECK["ImageMetadataValidate"]
    PROFILE["Project config / profile"] --> CHECK
    CHECK --> OK{"Metadata contract matches?"}
    OK -->|No| STOP["Report an error; reject the update"]
    OK -->|Yes| NEXT["Boot continues the CRC / update state machine<br/>And complete startup checks"]
    APP["App reads fields"] --> READ["ImageMetadataRead32<br/>Decoding alone does not establish image validity"]
```

- `IMAGE_METADATA_DETAILED_STATUS` is a compile-time diagnostic option; it is not stored in BIN metadata.
- `1U` reports causes such as field / policy / IRQ ABI / layout.
- `0U` reports the common BAD_IMAGE result.
- Both settings use identical acceptance/rejection conditions. The project's ROM-headroom check verifies capacity.


#### Module porting steps

1. Keep `hal/image/image_metadata.c/.h` and adjust `image_metadata_config.h` to the actual MCU / partitions.
2. Combine the project's accepted identity, format and ISP parameters in `image_metadata_profile.c`.
- When changing interfaces, update the corresponding settings and adapter.
- The shared parser does not process communication commands or access a register.

3. Register the C source and header in the Boot / App CS+ project trees<br>Compile each C source once; do not combine C files using include
   The examples already register these files. Boot / App separately compile their own `hal/image` sources.
4. Boot uses shared validation for metadata staging, installed-image checks and END<br>
   CRC, vector checks and Flash protection remain in the Boot workflow.
   App calls `ImageMetadataRead32` to read fields, without another copy of byte shift logic or an unaligned struct overlay.
5. After Clean rebuild, check Boot map / headroom, App metadata / CRC / vectors and the HTML build summary.
   Check valid images, incorrect identity / partition / IRQ, reserved bytes, short data and interrupted updates.

- The shared source is `firmware/common/device_metadata` in the Tool repository.
- Each Boot repository carries the same C / header. Routine MCU builds do not depend on a Tool checkout.
- To maintain the shared module, synchronize from the Tool repository with `scripts/sync_device_metadata.ps1 -F13Boot <Boot checkout> -F24Boot <Boot checkout>`. Add `-CheckOnly` for a read-only check.
- This script does not overwrite project config / profile.


<a id="device-app-irq"></a>

<a id="guide-app-development-3"></a>

### C. App Vector Table: adding an IRQ

- The INTP1 example uses `INTP1 = 0x0A`, defined by both device header files.
- For other IRQ sources, derive vector addresses from each MCU's device header.
- A Vector address is a **physical vector byte address**, not an IRQ index, App slot or peripheral pin.
- INTP1 corresponds to App slot `0x2014`, or BIN offset `0x14`.
- The conversion is explained under [Slot addresses](#device-irq-slot).


<a id="device-irq-ownership"></a>

#### C0. Boot / App interrupt entry and handoff

- In these RL78 projects, the fixed Boot owns the physical vector. A software dispatcher forwards interrupts to the App.
- The App does not write physical vector entries; it supplies a jump table at a fixed location.
- The table's `BR` targets the actual ISR in that App.


- Boot and App are separately compiled and linked images.
- Both images may use the same C ISR name or their own names.
- A function name does not determine ownership of a hardware vector.
- Within one image, each function has one definition and each used vector maps to one handler.


| Item | Boot | App |
| --- | --- | --- |
| Physical vector | Owns the fixed complete ordinary-vector forwarding interface and manages `.VECTOR` | Uses the App BR table generated from `app_irq_handlers.h`; does not declare a physical `vect=` |
| IRQ owner | `0xAA`: executes the Boot handler<br>Unassigned sources use the default RETI | `0x55`: the Boot forwards to the App slot, then enters that App ISR |
| ISR name | Resolves to a Boot code address within the Boot image | Resolves to an App code address within the App image<br>May use the same name as Boot |
| Interrupt enablement | Boot initializes and enables its required sources | After handoff, the App initializes the peripheral, clears pending flag, sets priority / mask and then enables interrupts |

Both Boot images in the Classical CAN examples use a 1 ms timer. CAN reception/transmission and diagnostic UART use polling.
For CAN FD receive interrupts, see [Reception and interrupts](https://released.github.io/slide_boot_loader_for_RL78/#can-fd-device-rx).

| Device | Physical vector / source | Boot ISR | App ISR |
| --- | --- | --- | --- |
| F13 | `0x1E`／INTTRJ0 | `f13_boot_timer_isr` | `r_tmr_rj0_interrupt` |
| F24 | `0x2E`／INTTM01 | `Device_TimerIsr` | `Device_TimerIsr`, compiled separately by both projects |

- An App handler is global, not static, with no `vect=`. It uses an interrupt pragma and a compiler-generated RETI.
- To add an ordinary IRQ, update the App ISR, MTPJ source registration and `app_irq_handlers.h`, regenerate the table and build the App.
- The App also initializes the peripheral, configures priority / mask and handles interrupt flags.
- With the MCU, partitions and IRQ ABI unchanged, an App may use different IRQ sources or an ISR named like the Boot handler without modifying or reprogramming the Boot.
- Continue with [C1](#device-app-irq-source) to add a source.
- Physical-address sources and generated results appear in C2 through C4 below.


```mermaid
flowchart TD
    IRQ["The MCU CAN device / CPU accepts an ordinary IRQ"] --> VECTOR["Boot physical vector"]
    VECTOR --> DISPATCH["Boot fixed stub / dispatcher"]
    DISPATCH --> OWNER{"IRQ owner"}
    OWNER -->|"AA"| BOOT["Boot handler／default RETI"]
    OWNER -->|"55"| SLOT["App fixed jump slot / BR"]
    SLOT --> APP["App ISR → RETI"]
    BOOT --> RETURN["Return to the interrupted execution point"]
    APP --> RETURN
```

- Ordinary IRQ forwarding slots cover `0x04..0x7C`. Unused sources remain masked.
- Reset enters Boot startup, then reaches App startup through validation and handoff.
- Reserved `0x02` and physical BRK `0x7E` do not use ordinary IRQ forwarding.
- The BRK reserved slot in the App table uses RETB, distinct from the RETI used by ordinary ISR handlers.


<a id="device-irq-slot"></a>

##### Slot address and actual ISR

Each RL78 physical vector holds a 16-bit entry address targeting the lower 64 KiB.
This design points hardware entries to a Boot stub, then uses the App table's far `BR` to reach the actual ISR, decoupling hardware entry points from ISR locations.
For hardware entry-address width and jump-table usage, see the [Renesas RL78 ISR description](https://www.renesas.com/en/document/apn/rl78-dual-image-bootloader-example).

Each physical vector entry occupies 2 bytes. The App table has 64 slots of 4-byte `BR`, totaling 256 bytes.
Calculate from the physical vector byte address:

```text
App slot = App start + (physical vector byte address / 2) * 4
         = App start + physical vector byte address * 2

0x2000 + (0x002E / 2) * 4 = 0x205C
```

- The following is a concrete F24 device timer example.
- The shared IRQ path follows the flow above.


| Step | Address / action | Corresponding location |
| --- | --- | --- |
| The CPU reads the physical vector | `0x002E` enters the Boot's fixed stub / dispatcher | `INTTM01` in the App's `iodefine.h`<br>Boot `f24_boot_vectors.asm` |
| owner selects the App | `0x55` forwards to App slot `0x205C` | Boot dispatcher<br>The slot is BIN offset `0x5C` |
| Jump to the ISR | The slot's `BR !!_Device_TimerIsr` instruction (slot) | App `app_irq_table.inc`<br>Generated from `X(0x2E, Device_TimerIsr)` |
| ISR return | After execution, `Device_TimerIsr` returns with RETI | The App's `hal/device/device_board.c` |

`0x205C` is a jump slot, not a fixed code address of the ISR body.
The generator and linker fill in the `BR` target from the App's mapping and actual linked result; no manual ISR address is required.

<a id="device-irq-dispatch-cost"></a>

##### Forwarding latency, CPU load and stack

- Whenever the RL78 **accepts an interrupt and enters this ordinary IRQ entry path**, it executes the stub / dispatcher.
- Enabled sources such as the timer, external interrupts and CAN RX incur this cost; it is not limited to Boot to App handoff.
- A disabled IRQ does not execute the dispatcher.
- If multiple events from one source coalesce into a single pending state, the dispatcher does not run once per individual event.
- Compared with a physical vector targeting the same ISR directly, additional work includes CALL, PUSH / POP, owner / slot calculations and the App BR.


- Convert time using the **CPU clock**, not CAN bitrate or the UART baud rate.
- At 32 MHz, one clock takes 31.25 ns; at 40 MHz, it takes 25 ns.
- An instruction may require multiple clocks.
- Across the complete forwarding path, the additional RL78 latency in this project is **on the order of 1 µs**.


- The following values are **nominal clock estimates from the source assembly and vendor instruction tables, rather than board measurements or worst-case latency guarantees**.
- The assumptions are RL78-S3, instructions executing in Code Flash, and stack/owner in RAM. The corresponding clocks are taken from [RL78 Software Manual](https://www.renesas.com/en/document/mah/rl78-family-users-manual-software-rev230) §5.5.3 Table5-7.
- ROM data reads use the table's Code Flash column.
- The sources are `f13_boot_vectors.asm`/`f24_boot_vectors.asm` in each Boot and `app_irq_table.inc` in the App.


The App path for owner=`0x55` is identical across the three RL78 projects and executes 22 instructions:

| Stage | Included operations | CPU clocks |
| --- | --- | --- |
| Boot stub | `CALL !dispatcher` | 3 |
| Register saving | Three PUSH operations plus `MOV A,ES` | 4 |
| Read the vector and calculate the slot | Set ES, read the return address, read the ROM literal, and calculate the App slot | 12 |
| owner selection | CMP against the RAM owner, followed by a taken BZ | 5 |
| Restore and enter the slot | Write back the return address, POP/restore ES, and RET | 11 |
| App slot | `BR !!App_ISR` | 3 |
| Total | `3 + 4 + 12 + 5 + 11 + 3` | **38** |

- Here, `MOV A,ES:[HL]` reads the vector literal from Code Flash and costs 5 clocks.
- A taken BZ costs 4 clocks.
- `.DB` defines data to read, rather than an instruction to execute.
- These values exclude the CPU's hardware IRQ entry, the compiler-generated ISR prologue/epilogue, the ISR body, and the final RETI.
- The App ISR returns directly to the interrupted location through RETI. It does not return to the Boot dispatcher for a second forwarding pass.


```text
Extra dispatch time (us) = dispatch CPU clocks / CPU frequency (MHz)
```

| Device/execution state | Selected path | Nominal clocks | Estimated additional forwarding time |
| --- | --- | --- | --- |
| F13，CPU32 MHz | App owner | 38 | 1.1875 µs（1187.5 ns） |
| F24 Classical／FD，CPU40 MHz | App owner | 38 | 0.950 µs（950 ns） |
| F13，CPU32 MHz | Boot owner，timer | 43 | 1.34375 µs |
| F24 Classical／FD，CPU40 MHz | Boot owner，timer | 40 | 1.000 µs |
| F24 FD，CPU40 MHz | Boot owner，CAN RX | 45 | 1.125 µs |

The owner and source determine these paths; they do not search all IRQ entries in sequence.
Increasing the number of App IRQ mapping entries, the App BIN length, or the metadata contents does not add another table search to each dispatch.
Changes to the dispatcher, MCU, clock, memory layout, or wait conditions require another check against the assembled output and measurements.

- **Example: `Device_TimerIsr` in the F24 App.
- ** The physical timer vector `0x2E` reaches the ISR through App slot `0x205C`. See the [slot example](#device-irq-slot).
- The current 1 ms tick produces 1000 IRQ entries per second. Forwarding alone uses about 0.95 ms of CPU time per second, or 0.095%.
- For a higher frequency of the same IRQ type, the estimates are as follows.
- These frequencies are load calculations, rather than configurations that have been set or tested.


| Actual IRQ entry rate | Average interval | Additional forwarding time per second | CPU share for dispatch alone |
| --- | --- | --- | --- |
| 1000 per second | 1 ms | 0.95 ms | 0.095% |
| 10000 per second | 100 µs | 9.5 ms | 0.95% |
| 100000 per second | 10 µs | 95 ms | 9.5% |

- The CPU share is `IRQ entries/second × extra dispatch seconds × 100%`.
- For example, if the ISR prologue/body/epilogue, including RETI, adds 2 µs, the total software time for a 1 ms tick is about 2.95 µs.
- Hardware IRQ acceptance time and other blocking are accounted for separately.
- One CAN FIFO IRQ may handle multiple frames. Estimates use the actual IRQ entry count, rather than the CAN frame count directly.


- **Response latency and measurement.
- ** The time from an external event to an App ISR action includes waits for IRQ mask/higher-priority sources, completion of the current instruction, hardware IRQ acceptance, the dispatcher, compiler register saving, and ISR instructions before that action.
- IE remains disabled during the dispatcher, so this interval also belongs in the interrupt acceptance budget.
- Record nominal fixed-path cost separately from jitter caused by system blocking.


- An independent measurement project can apply the same periodic external signal and toggle a GPIO at the first observable point in the ISR. Compare the waveforms for a physical vector going directly to the same ISR and for Boot dispatcher → App slot → the same ISR.
- Use the same CPU clock, priority, GPIO action, and load for both cases, and record the minimum/maximum across multiple samples.
- Event-to-GPIO time is the overall response latency.
- The difference between the cases approximates additional forwarding cost. Also check differences in GPIO operations, prologues, and instruction-fetch placement.
- Measuring only a GPIO pulse width inside the ISR covers the code between the pulse edges. It excludes the dispatcher before ISR entry.


- **Stack。
- ** Forwarding temporarily uses an additional 10 bytes: a CALL return address of 4 bytes plus three PUSH operations totaling 6 bytes.
- These 10 bytes are released before entering the App ISR.
- Hardware IRQ frame, the ISR's own saves/local variables, and nested IRQ are counted separately. Check the overall stack against peak usage at each execution stage.


##### Porting scope

- This forwarding architecture does not depend on hardware boot swap and can serve as a porting baseline for other RL78 projects.
- The shared elements are the design and table-generation workflow.
- Each MCU still needs a matching Boot/App for its vectors, Flash, startup, and RAM layout.
- The [porting checklist](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-porting) owns cross-MCU requirements and interrupt conditions during Flash erase/program operations.


<a id="device-app-irq-source"></a>

#### C1. Add a regular ISR and register its source in the App MTPJ

- Add `app_extra_irq.c` to the selected App and use CS+ to register it among that App's compilation sources.
- The following function only clears the flag and records the event.
- **It does not initialize or enable INTP1**.


```c
#include "r_cg_macrodriver.h"

volatile unsigned char g_app_aux_irq_count;

#pragma interrupt app_aux_irq
void __near app_aux_irq(void)
{
    /* Clear the source flag and capture bounded state only. */
    PIF1 = 0U;
    g_app_aux_irq_count++;
}
```

- The ISR declaration and return rules follow [interrupt ownership](#device-irq-ownership).
- Before enabling the interrupt, initialize the pin, edge, priority, pending flag, and mask for the actual board.
- The example does not provide an INTP1 pin configuration ready for direct wiring.
- Unused IRQ sources should remain under mask.
- After regenerating SC/Code Generator output, check the ISR pragma and remove the App's `vect=` to preserve the Boot's ownership of physical vectors.


#### C2. F13 mapping: retain existing entries and add 0x0A

The Vector address comes from the interrupt definitions in this App's [iodefine.h](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/iodefine.h).
The hardware specifications can be checked against the interrupt-source/vector tables in the RL78/F13 hardware manual's "Interrupt functions" chapter.

| Vector addresses | header definition | ISR name | Function source |
| --- | --- | --- | --- |
| `0x08` | `INTP0 = 0x0008` | `r_intc0_interrupt` | [r_cg_intc_user.c](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/src/code_gen/r_cg_intc_user.c) |
| `0x0A` | `INTP1 = 0x000A` | `app_aux_irq` | `app_extra_irq.c` from C1 in this chapter |
| `0x16` | `INTST0 = 0x0016` | `r_uart0_interrupt_send` | [r_cg_serial_user.c](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/src/code_gen/r_cg_serial_user.c) |
| `0x18` | `INTSR0 = 0x0018` | `r_uart0_interrupt_receive` | The same `r_cg_serial_user.c` |
| `0x1E` | `INTTRJ0 = 0x001E` | `r_tmr_rj0_interrupt` | [r_cg_timer_user.c](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/src/code_gen/r_cg_timer_user.c) |

- Search the header for the peripheral interrupt name, then check `#pragma interrupt` and the function definition in the ISR C file.
- One vector may have CSI/IIC/UART aliases. The peripheral mode enabled in this project determines the actual source.
- Each entry in `APP_IRQ_HANDLERS(X)` uses `X(vector, handler)`. The first argument is the physical vector address; the second is the App's C ISR name.
- The list uses C macro continuation. Keep a trailing `\` on every line except the last entry.
- An empty macro definition is valid when no entries are used.


Before:

```c
#ifndef APP_IRQ_HANDLERS_H
#define APP_IRQ_HANDLERS_H

#define APP_IRQ_HANDLERS(X) \
    X(0x08, r_intc0_interrupt) \
    X(0x16, r_uart0_interrupt_send) \
    X(0x18, r_uart0_interrupt_receive) \
    X(0x1E, r_tmr_rj0_interrupt)

#endif
```

After:

```c
#ifndef APP_IRQ_HANDLERS_H
#define APP_IRQ_HANDLERS_H

#define APP_IRQ_HANDLERS(X) \
    X(0x08, r_intc0_interrupt) \
    X(0x0A, app_aux_irq) \
    X(0x16, r_uart0_interrupt_send) \
    X(0x18, r_uart0_interrupt_receive) \
    X(0x1E, r_tmr_rj0_interrupt)

#endif
```

#### C3. F24 device mapping: retain the project's timer

`iodefine.h` in the F24 App defines `INTTM01 = 0x002E`.
This project's timer ISR is `Device_TimerIsr` in `hal/device/device_board.c`, so the entry is `X(0x2E, Device_TimerIsr)`.
`0x0A` corresponds to `INTP1 = 0x000A` in this App header and uses the `app_aux_irq` example from C1.

Before:

```c
#ifndef APP_IRQ_HANDLERS_H
#define APP_IRQ_HANDLERS_H

#define APP_IRQ_HANDLERS(X) \
    X(0x2E, Device_TimerIsr)

#endif
```

After:

```c
#ifndef APP_IRQ_HANDLERS_H
#define APP_IRQ_HANDLERS_H

#define APP_IRQ_HANDLERS(X) \
    X(0x0A, app_aux_irq) \
    X(0x2E, Device_TimerIsr)

#endif
```

Each App's C header keeps the IRQ list used by that project. Preserve the existing mapping when adding entries.
A function rename must be reflected in the C pragma, function definition, and C header.
Removing a mapping also requires disabling the corresponding peripheral IRQ.

#### C4. Generated output and fields to check

| Check location | Before | After |
| --- | --- | --- |
| vector `0x0A` in the F13 `app_irq_table.inc` | `BR !!f13_app_default_isr` | `BR !!_app_aux_irq`，slot `0x2014` |
| vector `0x0A` in the F24 device `app_irq_table.inc` | `BR !!device_default_isr` | `BR !!_app_aux_irq`<br>table start `0x2000` |
| App map | No new ISR symbol | `_app_aux_irq` has a valid code address<br>It must be an interrupt ISR |
| offset `0x14..0x17` in the final BIN | Points to the original default ISR | `EC` plus the new ISR's absolute 3-byte little-endian address |
| Boot physical vector/source | Fixed forwarding interface | Unchanged by App function names or the active list |

- The generator adds the Assembler symbol prefix `_`. The C header uses the original C function name `app_aux_irq`.
- The table has a fixed 64 4-byte slot layout. Adding an IRQ does not shift subsequent entry positions.
- The App reset slot enters `_start` rather than `main` directly.
- `0x02` remains reserved and cannot be added to the C header.
- F13 fills this slot with `FF`; F24 device generates a default branch.
- Neither case permits enabling a reserved IRQ.
- The physical BRK `0x7E` is not forwarded by the Boot.
- The App's reserved BRK slot uses RETB, rather than the RETI used by a regular IRQ.


#### C5. IRQ generation and execution path

```mermaid
flowchart TD
    C["App C file<br/>global ISR / no vect"] --> M["Register in this App's MTPJ"]
    J["This App's app_irq_handlers.h"] --> GEN["App pre-build validation and table generation"]
    M --> GEN
    GEN --> TABLE["Fixed App table<br/>vector 0A maps to slot2014"]
    TABLE --> LINK["Linker resolves ISR address<br/>post-build validation / CRC"]
    IRQ["Hardware INTP1 IRQ"] --> BOOT["Boot physical vector / owner selection"]
    BOOT -->|"App owner"| SLOT["BR in App slot2014"]
    LINK --> SLOT
    SLOT --> ISR["app_aux_irq → RETI<br/>Return to the interrupted App"]
```

<a id="device-app-build"></a>

<a id="guide-app-development-4"></a>

### D. Generation and build

- Open the selected App's `.mtpj` in CS+, select `DefaultBuild`, and run **Build/Rebuild**.
- CS+ automatically runs the existing pre/post-build hooks; no separate command entry is needed.
- Both projects include their own table-generation, packaging, and validation tools.
- An adjacent Boot checkout is not required.
- Ordinary App feature or IRQ changes require building only the App.
- Changes to partitions, communication, or the image contract also require updating the installed matching Boot according to the [porting checklist](https://released.github.io/slide_boot_loader_for_RL78/porting.html).


#### D0. First use: complete one App change step by step

1. Download the selected App project and confirm that `app_image_config.h`, `app_irq_handlers.h`, and the local build tools are present.
2. Edit the App version/build<br>Field definitions are in [Metadata settings](#device-app-config).
3. When adding an IRQ, follow the [IRQ example](#guide-app-development-3) to complete the ISR, MTPJ source registration, mapping, and peripheral initialization.<br>Skip this step for a version-only change.
4. Run **Rebuild** in the App project's CS+.
5. Confirm that pre-build, linker, and post-build all succeed.<br>In `DefaultBuild/app_build_report.html`, check the actual BIN, metadata, CRC, and IRQ table.
6. Use this build's `*_update.bin` to update and confirm the App following the [Tool CAN update operation](https://released.github.io/slide_simple_renesas_isp_tool/can-update.html).<br>Verify the new IRQ's actual behavior.

- The generator owns the `.inc`, identity, and table outputs.
- These files are not manual editing entry points.
- Adding only a regular App IRQ does not require changing the fixed table size or Boot image.
- The App still implements the ISR, peripheral initialization, and interrupt-flag handling.


<a id="d1-f13-device"></a>
<a id="d2-f24-device"></a>

#### Automatic project generation and packaging

CS+ runs the following hooks automatically through the App `.mtpj`. Routine builds do not require running them individually.

| Project | pre-build | post-build |
| --- | --- | --- |
| F13 App | `generate_irq_contract.ps1 -Mode App -AppProject .` | `generate_update_image.ps1` |
| F24 App | `tools/prepare_projects.ps1 -Kind app -Project . -ArtifactsOnly` | `tools/package_images.ps1 -Kind app -Project .` |

Successful table generation does not establish that a new BIN is complete. Packaging also checks the map, linked vectors, and actual code.
After regenerating SC, check the source/include, MTPJ hooks, map, and output naming, then run Rebuild in CS+.
App sources do not point into another Boot project.

<a id="rl78-command-build"></a>

#### CS+ build and artifact checks

1. Open the selected project's `.mtpj` in CS+ and select `DefaultBuild`.
2. Use the project's configured CC-RL and select **Build / Rebuild**.
3. Check Output for successful compilation, linking and the existing project pre/post-build checks.
4. Check the selected App project's outputs against the table below.

Keep the existing project hooks configuration; CS+ runs them automatically.

| Outputs | F13 device | F24 device |
| --- | --- | --- |
| Metadata `.inc` (generated; do not edit manually) | `ftable.inc` | `ftable.inc` |
| App pre-build identity | `app_identity.h` | `app_identity.h` |
| App vector table | `app_irq_table.inc` | `app_irq_table.inc` |
| Build summary for browser viewing | `DefaultBuild/app_build_report.html` | `DefaultBuild/app_build_report.html` |
| Subsequent CAN updates | `DefaultBuild/RL78_F13_Boot_loader_CAN_app_update.bin` | `DefaultBuild/<MTPJ stem>_update.bin` |
| Initial App installation with a programmer | `DefaultBuild/flash_app_variable_CRC.hex` | `DefaultBuild/flash_app_variable_CRC.hex` |
| Initial matching Boot installation | matching `boot0000_1FFF.hex` plus the packaged App HEX; check their respective address ranges | matching `boot0000_1FFF.hex` plus the packaged App HEX; check the erase range against the programmer settings |

- For initial installation with a programmer, select the Boot HEX and packaged App HEX separately and check both address ranges.
- If any build/guard fails, an earlier BIN may remain. Check the current build result before using it.
- A raw App MOT/ABS may contain low-address physical records. It should not replace the packaged App HEX or update BIN.
- post-build rejects build outputs whose compiled metadata/IRQ tables differ from the C header.
- Perform a clean rebuild after changing a C header.
- F13 also directly compares the App map, actual BR destination, and mapped ISR's RETI. This App check does not depend on a Boot map.
- CheckOnly reports manually edited or stale generated files without repairing them.
- Regenerate first, then perform a clean rebuild.


<a id="device-app-build-report"></a>

#### D3. Inspect the build summary in a browser

- After the App post-build passes the C header, compiled metadata, linker map, and BR/ISR checks and packages the BIN, it generates `app_build_report.html` in the same `DefaultBuild` directory.
- Both device projects use the same PowerShell/.NET reporting code, without additional software installation.
- The HTML can be opened offline.


| Section | Contents available for comparison |
| --- | --- |
| Packaged image | MCU part, App version/build, and the BIN filename and actual length |
| CRC32／SHA-256 | Recalculated CRC32 and its stored trailing value, plus the entire BIN's SHA-256 |
| Flash layout | Boot, App vector table, metadata, code start, and actual trailing CRC address |
| Metadata field summary | Field offset, decoded value, and C header/Boot contract/post-build source |
| App vector table | All 64 slot entries, `iodefine.h` interrupt names, App slot addresses, actual BR bytes/destinations, and configured handler |
| Metadata byte addresses | Expand to list all 256 bytes: metadata offset, BIN offset, Flash address, values, and field indices |

From the App root, run:

```powershell
Start-Process '.\DefaultBuild\app_build_report.html'
Get-FileHash '.\DefaultBuild\RL78_F13_Boot_loader_CAN_app_update.bin' -Algorithm SHA256
```

- The hash command for the F24 device uses `RL78_F24_Boot_loader_CAN_app_update.bin`.
- First confirm that this CS+ build succeeded, then compare the report date and BIN SHA-256.
- After a failed build, an earlier report and BIN may remain in the directory.
- A report describes its associated output; it does not establish that the current source built successfully.


| Report type | Generation time and purpose |
| --- | --- |
| `app_build_report.html` | After MCU App compilation/packaging<br>Check the image, metadata, vector, and program settings |
| Tool `reports/update_*.json` | After one actual update operation<br>Records the outcome, phase durations, retries, counter deltas, and errors; see [update reports](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation) |

- The build summary does not connect to the MCU or establish that Flash has been programmed or the App has started.
- A Tool update report also does not replace inspection of build outputs.
- Board startup and IRQ behavior are checked separately through the [validation steps](#device-app-validation).


<a id="device-test-images"></a>

#### Generate FF-padded test images from the existing App BIN

- After a successful normal build, packaging, and image validation, the App automatically generates large test BIN files under `test_bins/auto/`.
- Build/Rebuild in CS+ automatically runs the project's existing post-build workflow.
- Open `test_bins/auto/index.html` to select a test file by actual BIN size, CRC, and SHA-256.
- The generator does not recompile the Boot or change `DefaultBuild/*_update.bin`.


- Each independent App uses its own metadata, Flash capacity, and IRQ contract.
- The CAN, CAN FD, UART, I2C, and Xmodem update interfaces are inherited from the source BIN and remain unchanged by padding.
- The following are the default capacities for RL78 projects.
- Other MCU models use their matching project configurations:


| MCU | Boot reserve | Maximum complete App BIN | Trailing protection |
| --- | --- | --- | --- |
| F13 | 8 KiB | 119 KiB | Final 1 KiB |
| F24 | 8 KiB | 247 KiB | Final 1 KiB |
| G16 | 8 KiB | 23 KiB | Final 1 KiB |
| G22 | 8 KiB | 54 KiB | Final 2 KiB |

For a separate manual test batch, double-click `generate_test_bins.bat` from the App root, or run:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\generate_test_bins.ps1
```

The script uses Windows PowerShell/.NET and `app_config.ps1` within that App,
reading `DefaultBuild/*_update.bin` without recompiling or changing Boot/App sources.
The source metadata, CRC, vector range, and App C header identity must pass validation before test files are created.

| Output/handling | Contents |
| --- | --- |
| `test_bins/auto/*.bin` | One test set maintained by automatic builds<br>Filenames identify the Flash size tier and actual App BIN size |
| `test_bins/<batch>/*.bin` | The manual entry creates a separate batch on each run without overwriting earlier batches |
| Default Flash size tiers | 16/32/64/128/256/512/1024 KiB<br>Subtract the actual App start and limit to App capacity<br>Automatic output also includes that project's maximum App capacity |
| `0xFF` padding | Preserve the executable App and vector table<br>Pad from the old CRC location up to the new CRC without truncating code |
| Length and CRC | Update image_size at BIN `0x118..0x11B`<br>The last 4 bytes hold the recalculated little-endian CRC32 |
| `index.html`／`manifest.csv` | Actual bytes, CRC, SHA-256, source hash, version, build, update interface, and padding value<br>The HTML provides links to each BIN |
| `skipped.csv` | Explains size tiers that exceed physical Flash or cannot hold the existing App |
| `.owned.csv` | Generator file-ownership and hash record<br>Not a user configuration input |

- 1 KiB equals 1024 bytes.
- The F13 App limit is 119 KiB.
- Both CAN modes on F24 allow 247 KiB, reserving the final 1 KiB.
- For the full 120/248 KiB, project settings and RFP installation limits are described in [Flash trailing protection](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).
- If the existing App grows, size tiers that cannot hold it are skipped.
- Other valid files are still generated, without duplicate outputs of the same length.
- Automatic builds reuse the existing set when the source and outputs are unchanged.
- When the source changes, only automatic outputs with matching ownership and hashes are replaced.
- Manual changes or extra files in `auto` stop replacement with an explanation, preserving the existing files.
- To retain that set, rename the entire `auto` directory, for example to `manual_saved`, then rebuild to create a new `auto`.
- Automatic replacement does not affect existing `test_bins/<batch>` directories.
- Git excludes the entire `test_bins/` directory.


- Version, build, minimum Boot, and update policy are inherited from the source. The Tool still applies its existing checks against board information.
- Use the existing [CAN Device update operation](https://released.github.io/slide_simple_renesas_isp_tool/#mcu-can-device) or [UART/Xmodem/I2C update operation](https://released.github.io/slide_simple_renesas_isp_tool/#uart-device-operation) for each test file's interface. Actual outcomes are retained in [Tool JSON update reports](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation).
- `0xFF` padding describes this particular data pattern.
- Offline checks do not establish successful board updates or write performance for arbitrary data.


<a id="device-app-runtime-log"></a>

#### D4. App runtime label and per-second counter

- The diagnostic UART uses 115200.
- Both App projects print an incrementing per-second counter from the main loop. The timer ISR provides only the timebase/events.
- Text is not formatted or transmitted inside the ISR.


| Device | Editable location | Purpose |
| --- | --- | --- |
| F13 | `APP_RUNTIME_LOG_TAG` in App `custom_func.h` | Select an observation label such as `"V1"`/`"V2"`<br>The main loop in `custom_func.c` prints the counter |
| F24 | `APP_RUNTIME_LOG_TAG` in App `app_runtime_log.h` | Select the same observation label<br>`custom_func.c` calls the App-specific counter formatter each second, then outputs through UART |

```text
app image tag: V1
log(timer)-V1: 0
log(timer)-V1: 1
log(timer)-V1: 2
```

- The counter starts at zero when the App starts and increments in decimal.
- Space alignment does not change its value.
- The label is independent of `APP_IMAGE_VERSION` in the metadata.
- Changing only the label does not change the Tool's version comparison.
- After editing, repackage through the [App-only build](#device-app-build) and load the update BIN. After updating, check both the Tool's App startup confirmation and UART output.


<a id="device-app-validation"></a>

<a id="guide-app-development-5"></a>

### E. BIN and vector validation

| Step | Expected result | If the check fails |
| --- | --- | --- |
| Table generation | The new C header entry maps to the correct slot<br>source contains exactly the corresponding regular ISR | Fix the source/MTPJ/C header rather than manually editing generated files |
| map/vector bytes | The table is at `0x2000` and metadata does not occupy code<br>BR points to App code, and the ISR contains RETI | Do not update the MCU<br>Check the linker/pragma/registration first |
| BIN offline | size equals the file length; metadata reserved is FF; CRC match and role/CAN/ABI are correct | Do not bypass the check by editing Tool fields |
| Tool Load Update Image | Metadata VALID, CRC MATCH, and the new version/build<br>These remain offline information | Recheck the producer/packaging and the file actually loaded |
| Discover live device | Compatible MCU/target/geometry/CAN/IRQ ABI/minimum Boot | Do not send START<br>A loaded BIN identity cannot serve as the live identity |
| Update and reset | After successful END, confirm that App INFO/UART matches the loaded image, existing and new IRQ work, and the Boot region is unchanged | Keep log/trace and separately record END ACK and App execution evidence |

#### E1. Tool validation and post-update App evidence

```mermaid
flowchart TD
    BUILD["App clean rebuild / packaging guards"] --> OFF["Inspect the new BIN<br/>metadata / version / size / CRC"]
    OFF --> LIVE["Tool: Probe host + Discover device<br/>Compare the live contract"]
    LIVE --> OK{"All compatible?"}
    OK -->|"No"| STOP["Stop; no START / no Flash erase"]
    OK -->|"Yes"| CAN["Enter Boot → metadata SEAL<br/>START → blocks → END"]
    CAN --> RESET["After Reset, the Boot validates again"]
    RESET --> APP["Confirm the App version / IRQ behavior<br/>Keep separate evidence that the Boot is unchanged"]
```

- The INTP1 example covers source registration and table generation.
- Actual IRQ behavior still requires board initialization and measurement.
- Normal CAN App updates and startup on F13 and the F24 device have been validated on hardware.
- The F24 reports and UART counter are in [update results](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example).
- Different rates, other IRQ sources, cancellation, and power loss require separate validation.
- CRC provides integrity checking.
- After an interrupted update, the Boot revalidates the existing image on the next startup and enters the App only if it is valid.


<a id="guide-app-development-6"></a>

### F. Common errors and the limits of App-only updates

| Change/error | Handling |
| --- | --- |
| Only the App version/build or compatible regular IRQ changes | Generate tables, rebuild, and package the App<br>An ISR rename alone does not require reprogramming the Boot |
| Change to the MCU/App start/geometry/IRQ ABI/update protocol | This changes the shared contract<br>Synchronize the Boot, App, producer, and Tool/validator, then validate again |
| A Vector address is entered as `0x2014`, an IRQ index, or a reserved/odd vector | Enter a valid physical byte address<br>The INTP1 example uses `0x0A`; check it against the project's header |
| The C file is copied into the directory but not added to the MTPJ | The generator or linker should reject it<br>Correct project registration first |
| The ISR has `vect=`/static/a regular function declaration, or the symbol is misspelled | Use a regular global interrupt ISR, then check the C header and generated table |
| Existing UART/timer mappings are overwritten | Restore the list still in use first<br>Adding an entry does not mean replacing the entire C header |
| Manual edits to `.inc`, the generated table, identity, or BIN bytes/CRC | Change the two C header files/ISR sources and rebuild<br>CheckOnly only validates; it does not update generated files |

The same Boot can support different ISR lists in App A/B, provided the complete shared contract is unchanged.
After adding an IRQ, also check hardware initialization, stack, the pending flag, and actual IRQ behavior.

<a id="device-can-bitrate"></a>

<a id="guide-app-development-7"></a>

### G. Device CAN rates: 250K / 500K / 1M

- This section configures the Classical CAN update rate of the MCU CAN device in kbit/s or Mbit/s.
- The Boot and App use the same rate for INFO/ENTER/update communication.
- The example defaults to 500 kbit/s.
- The Tool's CAN Nominal selector configures the MCU CAN host's bus timing. It does not rewrite device register or metadata.
- The Host Baud between the PC and host remains a separate UART setting.


#### G1. Editing locations and calculation sources

| Device | Actual CAN timing input | How Boot/App reference the settings | Current clock/timing |
| --- | --- | --- | --- |
| F13 | `CAN_CFG_C0_BAUDRATE_L` in **each Boot and App**'s `hal/can/RSCANlite.h` | Edit both driver configurations and check each project's `can_boot_config.h` metadata contract | fCAN 16 MHz<br>SS／TSEG1／TSEG2＝1／11／4 TQ<br>sample point 75% |
| F24 | Boot `hal/device/f24_device_config.h`：`CAN_CFG_NBRP` | The Boot/App CS+ preinclude settings each reference that project's header<br>Retain this configuration rather than directly editing generated `smc_gen` files | fCAN 40 MHz<br>SS／TSEG1／TSEG2＝1／15／4 TQ<br>sample point 80% |

Both use the same formula:

`bitrate = fCAN / ((BRP register + 1) × (1 + TSEG1 + TSEG2))`

- F13: writes `C0CFGL/C0CFGH` in `r_rl78_can_drv.c`.
- F24: writes `C0NCFGL/C0NCFGH` in the generated driver `r_rscanfd_rl78.c`<br>The `CAN_CFG_NMNL_TSEG1/2` setting is converted from the configuration header to register encoding.
- Reference: each project's sources and the MCU hardware manual's CAN bit timing/configuration register definitions.
The original F13 settings are available in [Boot RSCANlite.h](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/hal/can/RSCANlite.h)
and [App RSCANlite.h](https://github.com/released/RL78_F13_Boot_loader_CAN_app/blob/main/hal/can/RSCANlite.h).

- The following changes only BRP, retaining the clock, TSEG1/2, and current SJW above.
- Changing the clock or TSEG requires recalculation.


| Selected rate | F13 `CAN_CFG_BAUDRATEL(...)` parameter | F24 `CAN_CFG_NBRP` | nominal mask/single bit | Metadata LE32 bytes |
| --- | --- | --- | --- | --- |
| 250 kbit/s | `3U`, divide by 4 | `(7)`, divide by 8 | `0x00000002UL`／bit1 | `02 00 00 00` |
| 500 kbit/s | `1U`, divide by 2 | `(3)`, divide by 4 | `0x00000004UL`／bit2 | `04 00 00 00` |
| 1 Mbit/s | `0U`, divide by 1 | `(1)`, divide by 2 | `0x00000010UL`／bit4 | `10 00 00 00` |

- The rate declaration is `CAN_BOOT_NOMINAL_500K_MASK` in each Boot and App's `can_boot_config.h`. Its value is the selected rate's single bit from the table.
- It supplies comparison values for metadata and live INFO; it does not configure the CAN register.
- A device with one fixed rate does not advertise multiple rate bit values.
- For example, `0x16` does not make the Boot automatically detect three rates.
- `CAN_BOOT_DATA_BITRATE_MASK` stays zero for Classical.
- The nominal mask is at metadata `0x30..0x33`, corresponding to BIN offset `0x130..0x133` and, for this layout, Flash `0x2130..0x2133`.


#### G2. Complete one configuration at 250 kbit/s

1. Save the current Boot HEX, App BIN, and configuration files<br>Select the matching MCU CAN device Boot/App.
2. Change the actual timing: for F13, change `CAN_CFG_BAUDRATEL(1U)` to `CAN_CFG_BAUDRATEL(3U)` in **both** `RSCANlite.h` files<br>
   For F24, change `CAN_CFG_NBRP (3)` to `(7)` in `hal/device/f24_device_config.h` in each Boot and App.
3. In each project for that device, set `CAN_BOOT_NOMINAL_500K_MASK` in `can_boot_config.h` to `(0x00000002UL)`.
   The App's metadata/INFO is generated from its local contract. Do not edit the generated INC/BIN manually.
4. Check the App release version/build, then clean rebuild **both Boot and App**, running their existing pre-build/post-build.
   For both F13/F24, run Rebuild on the two `.mtpj` projects in CS+, or run the following from each Boot and App root:

Run **Build/Rebuild** in this App's CS+ project and check table generation, linking, and packaging results in Output.

5. Confirm successful builds, the Boot partition/512-byte spare space, App metadata, BR table, and CRC.
- In `app_build_report.html`, confirm that the nominal mask is `0x02` and check the source timing.
- The report is not a bus waveform measurement.
- For 1 Mbit/s instead, use the table's BRP and mask `0x10`; the remaining workflow is the same.

6. Use a programmer to install the new-rate Boot HEX and packaged App HEX separately.
- Preserve partitions, option bytes, and protected ranges.
- File selection is described in [firmware download and installation](https://released.github.io/slide_simple_renesas_isp_tool/#downloads).
- A CAN update changes only the App. It cannot also replace an installed 500K Boot with a 250K Boot.

7. In the Tool, Open + Probe Host, then select Classical CAN/250K on the CAN page<br>Set the analyzer to 250K as well.
   Load this build's `*_update.bin` and confirm Interface / Rate, Metadata VALID, and CRC MATCH.
8. Discover device and check that the live INFO nominal mask matches the BIN/Tool.
- If the App is running, use Enter Boot followed by Start Device Update.
- After completion, check App confirmation, the UART counter, and the next Discover.


```mermaid
flowchart TD
    RATE["Select the MCU CAN device rate"] --> DRIVER["Actual Boot/App CAN timing"]
    RATE --> META["nominal mask in the CAN contract"]
    DRIVER --> BUILD["Clean rebuild of Boot and App"]
    META --> BUILD
    BUILD --> CHECK["Check packaging/metadata/CRC/partitions"]
    CHECK --> INSTALL["Program the matching Boot/App"]
    INSTALL --> TOOL["Select the same CAN rate in the Tool and analyzer"]
    TOOL --> LIVE{"Discover/BIN/live settings match?"}
    LIVE -->|"Yes"| UPDATE["Enter Boot/update/confirm App"]
    LIVE -->|"No"| STOP["Stop the update; check timing and the contract"]
```

#### G3. Validation and fault isolation

| Observation/check | Where to check and expected result |
| --- | --- |
| Discover timeout | First check the device's actual Boot/App timing, Tool/analyzer rate, clock, ACK, wiring, and termination<br>Before receiving INFO, the BIN declaration cannot establish the board settings |
| BIN or live rate mismatch | Check whether the nominal mask, App producer, and installed Boot/App come from the same paired build<br>Changing only the driver or only the mask is incomplete |
| The App is discoverable, but communication is lost after Enter Boot | Check that the Boot and App actual timing matches<br>For F13, check both `RSCANlite.h` files in particular |
| Post-update App validation | Confirm CRC/App INFO/UART counter separately<br>Use an analyzer to check the actual rate and error frame |
| Rate validation scope | This section lists presets calculated from the existing clock<br>Normal updates are recorded at 500K; repeated updates, restart, and fault recovery at 250K/1M each need separate board evidence |
[App update measurements](experiments.html#device-update-timing).
<!-- DEVICE_WORKSHOP_END -->

---

[Previous: Xmodem Bootloader and protocol format](xmodem-device.html) · [Guide home](index.html) · [Next: Serial ISP project settings](serial-device.html)
