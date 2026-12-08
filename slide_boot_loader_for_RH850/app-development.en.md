[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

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
| Resize the Boot partition | [RH850/F1KM-S1](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RH850/F1KM-S1](flash-library-rh850.html#flash-only-rh850) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/app-development.html) · [RH850](../slide_boot_loader_for_RH850/app-development.html) · [RA6](../slide_boot_loader_for_RA6/app-development.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| A. Project configuration and shared interfaces | [Read](#guide-app-development-1) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-1) |
| B. Metadata configuration and generation sources | [Read](#guide-app-development-2) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-2) |
| C. App Vector Table: adding an IRQ | [Read](#guide-app-development-3) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-3) |
| D. Generation and build | [Read](#guide-app-development-4) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-4) |
| E. BIN and vector validation | [Read](#guide-app-development-5) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-5) |
| F. Common errors and the limits of App-only updates | [Read](#guide-app-development-6) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-6) |
| G. Device CAN rates: 250K / 500K / 1M | [Read](#guide-app-development-7) | [RL78](../slide_boot_loader_for_RL78/app-development.html#guide-app-development-7) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_APP_CHAPTER_BEGIN -->
<a id="rh850-app-editing"></a>

## Device development: edit Metadata, add an IRQ, generate and validate the App

<a id="guide-app-development-1"></a>

### A. Project configuration and shared interfaces

#### Metadata: inputs, generation and validation

| Category | Edit location | Generation / usage location |
| --- | --- | --- |
| App release | `app_image_config.h`：version、build、target、role、update transports、version control | pre-build → `generated_projection/app_identity.h` |
| MCU / Flash / format | `image_metadata_config.h` in each project | Boot / App each compile `image_metadata_profile.c` |
| CAN mode / rate / ID | `can_boot_config.h` and `hal/can/can_config.c` in each project | Actual register timing and metadata masks must agree |
| IRQ | The App's `app_irq_handlers.h` | pre-build → `generated_projection/device_vectors.c` |
| Build results | Actual `.mot` / `.map` | post-build → image size, trailing CRC32, update BIN and HTML report |
| Device validation | `hal/image/image_metadata.c/.h`、`device_image.c/.h` | Independent C90 parsing, profile, range, CRC and vector checks |

- When changing MCU, check Flash geometry, FCL support, clock / pins, ECC / RAM, exception / EIINT sources and metadata profile as one project configuration.
- Keep the App release identity, IRQ header, build generation and actual image validation flow consistent.
- Boot / App versions are independent.
- App minimum Boot comes from the paired Boot contract and does not require the App version to equal the Boot version.


- For byte-level field definitions, see the [metadata byte reference](reference.html#rh850-metadata-bytes).
- Each field offset in that table is shared.
- Calculate actual absolute addresses using this section's mapping.
- For example, metadata `0x74..0x77` maps to `0x10174..0x10177` in this project and stores the App version control LE32 value.


- This profile uses target `0x8501` and IRQ ABI `0x31563852` (R8V1).
- `APP_IMAGE_VERSION_CONTROL=0` is the default.
- When the currently valid App sets this to 1, normal START accepts the same or newer version and rejects older versions.
- Maintenance downgrades still check identity, layout, CRC, IRQ and minimum Boot. See [Version policy](https://released.github.io/slide_simple_renesas_isp_tool/#force-old-version) for operation details.
- Without a valid App, no independent version floor is retained.




#### A1. Configuration files and generated artifacts

| File | User-edited content | Build results / verification |
| --- | --- | --- |
| `app_image_config.h` | App version、build、target、role、transport、version control | `generated_projection/app_identity.h` and Metadata in the actual BIN |
| `app_irq_handlers.h` | EIINT index and global ISR symbol | `generated_projection/device_vectors.c` and the complete 512-entry table |
| `image_metadata_config.h` | MCU, Flash, Boot reserve, IRQ ABI and minimum Boot contract | Separate Boot / App profile and linker / packaging checks |
| `can_boot_config.h` | CAN mode, IDs and compile-time rate declarations | Boot / App INFO, Metadata and driver timing agree |
| `boot_app_handoff.h` | RAM cookie、signature／request／owner | startup and handoff API use the same definitions |
| `DefaultBuild/*_update.bin` | Generated by the packager | Load in the Tool<br>Do not edit bytes manually |

<a id="guide-app-development-2"></a>

### B. Metadata configuration and generation sources

#### Edit app_image_config.h

- Edit these six release settings in the selected Classical CAN or CAN FD App root.
- This table uses the CAN App as its example.
- Allowed UART / Xmodem / I2C interfaces are configured by their respective projects.


| Define | Example | Purpose and change conditions |
| --- | --- | --- |
| `APP_IMAGE_VERSION` | `0x00010203UL` | 1.2.3<br>Each byte represents major / minor / patch, rather than a decimal date |
| `APP_IMAGE_BUILD` | `20261027UL` | build identifier, independent of version ordering<br>The YYYYMMDD convention can be used |
| `APP_IMAGE_TARGET_ID` | `0x8501U` | This EVM project contract<br>Changing only the target does not complete a port; a profile mismatch is rejected |
| `APP_IMAGE_ROLE` | `1U` | DEVICE_APP<br>For example, 5 is not a valid role for this App; generation / validation stops |
| `APP_IMAGE_UPDATE_TRANSPORTS` | `0x01U` | CAN=01, I2C=02, UART=04<br>The CAN project must match its Boot update interface |
| `APP_IMAGE_VERSION_CONTROL` | `0U`／`1U` | 0 permits any version<br>When the valid installed App sets 1, normal START accepts only the same or newer version |

```c
/* Example release identity for the existing CAN engineering contract. */
#define APP_IMAGE_VERSION           (0x00010203UL)
#define APP_IMAGE_BUILD             (20261027UL)
#define APP_IMAGE_TARGET_ID         (0x8501U)
#define APP_IMAGE_ROLE              (1U)
#define APP_IMAGE_UPDATE_TRANSPORTS (0x01U)
#define APP_IMAGE_VERSION_CONTROL   (0U)
```

#### Check results by address and byte

| Field | Metadata offset | BIN offset | Flash address of this App |
| --- | --- | --- | --- |
| version／build | `0x10`／`0x14` | `0x110`／`0x114` | `0x10110`／`0x10114` |
| image_size | `0x18` | `0x118` | `0x10118` |
| target | `0x0C` | `0x10C` | `0x1010C` |
| role／transports | `0x66`／`0x67` | `0x166`／`0x167` | `0x10166`／`0x10167` |
| IRQ ABI／minimum Boot | `0x68`／`0x6C` | `0x168`／`0x16C` | `0x10168`／`0x1016C` |
| version control | `0x74` | `0x174` | `0x10174` |

- Four-byte integers use little-endian.
- For example, version1.2.3 is `03 02 01 00` at Metadata0x10..13.
- For all 256 bytes, see [Metadata addresses and examples](reference.html#rh850-metadata-bytes).


#### Metadata generation path

```mermaid
flowchart LR
    H["App C headers"] --> PRE["pre-build: generate identity / vector"]
    PRE --> LINK["CC-RH compilation and linking"]
    LINK --> POST["post-build: check actual MOT / map"]
    POST --> BIN["image_size / CRC32 / update.bin"]
    BIN --> REPORT["HTML build summary / Tool load validation"]
```

#### Metadata C modules and porting entry points

| Module | Responsibility | Porting checks |
| --- | --- | --- |
| `hal/image/image_metadata.c/.h` | Parse and validate the 256-byte format | endian, 32-bit word, length and reserved<br>Does not call CAN / Flash API |
| `hal/image/image_metadata_profile.c` | MCU / Flash / interface / policy expected by this project | Format contract of the paired Boot / App |
| `hal/image/device_image.c/.h` | Full image CRC, entry, exception / INTBP and ranges | RH850 layout, 512 destinations and App code range |
| Project RAM reader | Safely read Code Flash that may be blank or partially updated | ECC control, RAM copy and read results |
| `tools/app_config.ps1`／`tools/device_build.ps1` | C header reading, generation, packaging and actual image checks | Project-local inputs and outputs, without another Boot checkout dependency |

- Port in this order: MCU / Flash contract → reader / Flash API → profile → startup / IRQ → packaging and actual BIN validation.
- Change App release settings within the established project contract.
- Maintain Boot and App versions separately.


<a id="guide-app-development-3"></a>

### C. App Vector Table: adding an IRQ

#### IRQ editing and Boot / App handoff

- Numbers in `app_irq_handlers.h` are **EIINT channel index** values.
- Their sources are this MCU's SC `r_cg_intvector.c` and the hardware manual interrupt table.
- They are not Flash byte address values.
- For example, the channel23 App table entry address is `0x10400 + 23 × 4 = 0x1045C`.


```c
/* App-local normal EIINT handlers; generated table contains all512 entries. */
#define APP_IRQ_HANDLERS(X) \
    X(23U, Device_CanRxIsr) \
    X(84U, r_Config_OSTM0_interrupt)
```

#### C0. Boot / App interrupt entry and handoff

<a id="rh850-irq-entry"></a>

#### IRQ entry and handoff cost

- CAN RX / OSTM0 TB uses table reference; App EIINT does not return to Boot to read the owner on every interrupt.
- `Device_JumpAsm()` switches EBASE / INTBP only during handoff.
- The App EIINT path is CPU → App INTBP entry → App ISR → EIRET.
- Hardware interrupt acceptance, table access and ISR prologue / epilogue still have costs, measured according to CPU / memory wait configuration.
- A GPIO pulse can separately expose IRQ entry and ISR execution time.
- Configuration follows the [Renesas RH850 initialization guidance](https://tool-support.renesas.com/autoupdate/support/onlinehelp/csp/V8.14.00/CS%2B.chm/Compiler-CCRH.chm/Output/ccrh08c0201y.html).


| Item | Project behavior | Source |
| --- | --- | --- |
| reset／Boot table | Boot owns the reset entry and its own complete EIINT table | Boot startup, table generation and linker |
| App table | EBASE=`0x10200`, INTBP=`0x10400`, with 512 entries of 4-byte each | `app_entry.asm`、`device_vectors.c` |
| owner | Boot=`AA`, App=`55`, stored in RAM handoff | `boot_app_handoff.h` |
| App IRQ execution path | CPU → App INTBP entry → App ISR → EIRET | EIINT with table reference enabled / CC-RH pragma |
| channel23 slot | `0x10400 + 23 × 4 = 0x1045C` | EIINT index in the CAN RX |
| Adding IRQ sources | Edit the mapping and rebuild App<br>The fixed 512-entry table size stays unchanged | local generator／post-build guard |

- At CPU120MHz, 1cycle is about 8.33ns and 120cycles equal 1µs.
- This is a unit conversion.
- Measure IRQ acceptance and ISR prologue / epilogue using actual instructions, memory wait and GPIO boundaries.


#### C1. Add a regular ISR and register its source in the App MTPJ

1. Find the actual EIINT index in the RH850 hardware manual interrupt table and SC `r_cg_intvector.c`.
2. Configure the required peripheral clock / pin / IRQ<br>Read data in the ISR and clear or handle flags according to the driver.
3. Define a global ISR using this project's CC-RH interrupt pragma, without `channel=`.
4. Register new `.c` files in the App CS+ source registration<br>A symbol cannot be defined more than once in an image.
5. Keep the existing CAN RX23 and tick84 in `APP_IRQ_HANDLERS(X)`, then add the selected peripheral index / symbol.

```c
/* Add the real peripheral's EIINT index to APP_IRQ_HANDLERS. */
#pragma interrupt app_aux_irq(enable=false, fpu=true, callt=false)
void app_aux_irq(void)
{
    /* Read/acknowledge the configured source and queue bounded work. */
}
```

#### C2. Mapping, generated results and check fields

For example, enable UART1 (RLIN31) RX in SC, check EIINT122 against its generated interrupt table, retain the two original entries and add one:

```c
#define APP_IRQ_HANDLERS(X) \
    X(23U, Device_CanRxIsr) \
    X(84U, r_Config_OSTM0_interrupt) \
    X(122U, app_aux_irq)
```

- Implement `app_aux_irq` data reads, flag handling and queue according to that UART driver.
- mapping does not replace peripheral initialization.


| Change | Expected result |
| --- | --- |
| `X(index, app_aux_irq)` | index is an EIINT index<br>It is neither a Flash address nor an RL78 vector byte offset |
| ISR definition | The generated table's 32-bit address points to App code<br>CC-RH returns with EIRET |
| Unused slots | The generator still fills the default handler without removing table entries |
| SC regeneration | Original SC sources are retained<br>The project uses its controlled no-channel projection to avoid duplicate table / ISR definitions |
| Increase from 4 IRQ groups to 10 | Retain the linker EBASE / INTBP regions<br>Complete source registration, mapping, initialization and flag handling |

<a id="guide-app-development-4"></a>

### D. Generation and build

#### D0. First use: complete one App change step by step

1. Edit version / build in the App project's `app_image_config.h`. The header comments explain target, role, transports and version control<br>When the MCU / Flash / interface contract changes, also check the paired Boot.
2. Find the peripheral EIINT channel index in SC and this MCU's `r_cg_intvector.c` / hardware manual, then edit `app_irq_handlers.h`. CAN RX currently uses 23 and OSTM0 uses 84<br>These numbers are interrupt indices.
3. For the ISR, use a global, non-static EIRET handler without `channel=`. Handle peripheral reads, flag clearing and interrupt enablement according to the selected SC driver sources<br>Each ISR retains only bounded data or events; foreground work belongs in `custom_func.c`.
4. Add new `.c` files to that App's CS+ source registration. The existing linker / 512-entry table supports added mapping without a separate table capacity change when IRQ count grows from 4 to 10.
5. Run **Rebuild** in the App project's CS+. pre-build generates identity / vector, and post-build validates the actual image before generating the update BIN.
6. Open `DefaultBuild/app_build_report.html` and check version, Metadata, CRC, all 512 IRQ entries and destinations. `test_bins/auto/index.html` provides capacity test BIN files generated from the same App<br>Record physical updates separately in the Tool's Firmware update report.

An App-only build uses local sources and configuration without a Boot checkout. The two installed images still require compatible Flash / IRQ / format contracts.

```mermaid
flowchart LR
    HDR["App C headers<br/>image config / IRQ mapping"] --> PRE["pre-build<br/>identity / 512-entry table"]
    PRE --> CC["CS+ / CC-RH<br/>compile and link"]
    CC --> GATE["post-build<br/>metadata / vectors / CRC / ranges"]
    GATE --> OUT["Update BIN / HTML report<br/>Capacity test BIN"]
```

#### D1. App-only build

<!-- RH850_BUILD_BEGIN -->
<a id="rh850-build-products"></a>

#### Building and using outputs

1. Open the selected Boot, App or Transfer project's `.mtpj` in CS+.
2. Select `DefaultBuild` and run **Build / Rebuild** with the project's configured CC-RH.
3. Check Output for successful compilation, linking, pre/post-build checks and packaging.

CS+ automatically executes the project's existing table generation, validation and packaging hooks.

<a id="rh850-command-build"></a>

##### Optional: command-line build

For automated builds, the same `build.ps1` can be used from the selected project's root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
```

This entry uses the existing CS+/CC-RH and the same pre/post-build checks.
The internal hooks use Windows PowerShell, so their existing configuration must be retained.

- Classical CAN and CAN FD projects use the same local build method.
- App sources, configuration and tools are contained in the App project. Building requires no separate Boot checkout and does not rebuild Boot.
- CS+ Rebuild uses the same pre / post checks.
- After SC regeneration, check project configuration and run Rebuild.


| Outputs (`DefaultBuild` in each project) | Purpose |
| --- | --- |
| Boot `boot0000_FFFF.hex` | Programmer installation of the 64 KiB Boot, excluding the App range |
| App `<AppProject>_update.bin` | Input for Tool CAN Upgrade<br>Contains entry, metadata, vectors, code and trailing CRC |
| App `flash_app_variable_CRC.hex` | Direct App installation with a programmer and absolute addresses, excluding Boot |
| App `app_build_report.html` | Browser view of actual BIN size / CRC / SHA256, 256-byte metadata and 512 IRQ entries |
| Transfer `<TransferProject>.mot` | Standalone communication test running from address zero, installed with a programmer |
| Original linker `.mot` / `.abs` / `.map` / `.asm` | Project diagnostics and packaging checks<br>The original App MOT has no packaged image size / trailing CRC and is not update input |

For update operations and reports, see [Tool entry points](tool-guides.html).
After completion, compare App confirmation with the independent UART image tag and incrementing `log(timer)-V1` counter.
<!-- RH850_BUILD_END -->

#### D3. Inspect the build summary in a browser

- Open `DefaultBuild/app_build_report.html` and compare actual packaged BIN size, CRC32, SHA256, version / build, 256-byte Metadata and all 512 IRQ entries.
- The build summary describes the output.
- Verify board startup through Tool App confirmation and the independent Log.


#### Generate FF-padded test images from the existing App BIN

- Successful packaging automatically generates `test_bins/auto/`.
- Open its `index.html` to select actual length and CRC.
- To retain a manual batch, execute `generate_test_bins.bat` in the same App root, or:


```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\generate_test_bins.ps1
```

| Item | RH850 project configuration |
| --- | --- |
| Code Flash／Boot reserve | 1024／64 KiB |
| Maximum full App BIN | 960 KiB, including entry, Metadata, vectors, code, padding and trailing CRC32 |
| Example Flash tiers: 128 / 256 / 512 / 1024 KiB | App BIN sizes: 64 / 192 / 448 / 960 KiB<br>Skip tiers too small for the source App |
| `0xFF` extension | Preserve executable content and IRQ<br>Adjust image_size and recalculate the final 4-byte CRC32 |
| `index.html`／`manifest.csv`／`skipped.csv` | Length, CRC, SHA256, source and reasons for skipping |
| Automatic / manual batches | `auto` replaces only outputs with matching ownership and hashes<br>Manual batches remain independent; `test_bins` is not uploaded |

- Local PowerShell reads that App's contract without a separate Boot project.
- It does not rebuild Boot or change the formal `*_update.bin`.
- For measured durations, see [App BIN update timing reference](experiments.html#rh850-update-timing).


<a id="rh850-runtime-log"></a>

#### D4. App runtime label and per-second counter

- The App's `app_runtime_log.h` sets `APP_RUNTIME_LOG_TAG`, such as V1 / V2.
- `custom_func.c` prints a counter that increments each second in the foreground.
- The ISR only provides tick / events.


```text
app image tag: V1
log(timer)-V1: 0
log(timer)-V1: 1
```

Text output directly uses `tiny_printf()` from project-local `retarget.c` / `retarget.h`.
After including `retarget.h` in `custom_func.c`, the foreground flow can use the following after UART0 initialization:

```c
tiny_printf("log(timer)-" APP_RUNTIME_LOG_TAG ": %lu\r\n", counter++);
tiny_printf("status=0x%08lX byte=0x%02X\r\n", status, (unsigned int)byte);
```

Select formatter mode in project-local `retarget_config.h`, then rebuild:

```c
#define TINY_PRINTF_FULL 1 /* Full C99 format mode; use 0 for Current mode. */
```

| Mode | Formats and behavior | Return value |
| --- | --- | --- |
| `1`: Full, default | C99 formats, dynamic width / precision, full length modifiers, decimal and hexadecimal floating point<br>Fixed C locale and nearest / ties-to-even rounding | Number of characters successfully handed to UART<br>Returns a negative value for format, count overflow, character conversion or UART timeout errors |
| `0`：Current | Retains previous formats and finite-value rounding<br>Fixed numeric width / precision | Counts attempted output characters<br>Does not report UART timeout |

Formats shared by both modes:

| Format | Purpose | Example |
| --- | --- | --- |
| `%s`、`%c`、`%%` | Strings, characters and percent sign | `"name=%s char=%c %%"` |
| `%d`／`%i`、`%u` | Signed / unsigned decimal | `"value=%d count=%u"` |
| `%x`／`%X`、`%o`、`%p` | Hexadecimal, octal and pointers | `"byte=%02X ptr=%p"` |
| `l`／`ll` | `long` / `long long` integers | `"count=%lu total=%llu"` |
| `%f`／`%F`、`%e`／`%E` | Floating point and scientific notation | `"voltage=%.3f value=%.2e"` |
| Width, precision and format flags | Zero padding, left alignment, positive sign and string length | `"[%+08d][%-12.8s]"` |

- Use `%lu` / `%lX` for `unsigned long`.
- Use `%llu` / `%llX` for `unsigned long long`.
- Cast byte / short to `unsigned int` for `%u` / `%X`.
- Cast pointers to `void *` for `%p`.
- Floating-point NaN / Inf display as `nan` / `inf`; uppercase formats use uppercase text.
- Negative zero retains its sign.
- Scientific notation prints the full exponent.
- Decimal digits are streamed according to precision, without a fixed string buffer length limit.
- More digits require more UART output time.


| Additional Full formats | Purpose | Example |
| --- | --- | --- |
| `*` width and `.*` precision | Taken from `int` arguments<br>Negative width means left alignment; negative precision is unspecified | `tiny_printf("[%*.*f]", 12, 3, voltage);` |
| `hh`、`h`、`j`、`z`、`t` | Corresponding narrow integers, `intmax_t`, `size_t` and `ptrdiff_t` | `tiny_printf("size=%zu delta=%td", size, delta);` |
| `L` | Corresponding `long double`<br>Precision still depends on the project's floating-point type settings | `tiny_printf("%.6Lg", value);` |
| `%g`／`%G` | Select fixed or scientific notation according to significant digits | `tiny_printf("%.6g", value);` |
| `%a`／`%A` | Hexadecimal floating point and binary exponent | `tiny_printf("%a", value);` |
| `%n` and its integer length modifiers | Write the current successful output count through a pointer of the corresponding type | `tiny_printf("ABC%n", &count);` |
| `%lc`／`%ls` | ASCII wide character conversion with fixed C locale | `tiny_printf("%lc %ls", L'A', L"ABC");` |

- Full `%#x` produces the `0x` prefix.
- Integer precision 0 with value 0 prints no digits, while `%#.0o` prints `0`.
- Integer precision suppresses the `0` padding flag; left alignment also suppresses `0`.
- `%p` uses `0x` followed by hexadecimal digits; a null pointer is `0x0`.
- This is the formatter's pointer representation.


Format behavior and scope:

- Baseline: Full implements C99 formatting without delegating to CC-RH native `printf`<br>Their coverage differs.
- Locale / rounding: fixed C locale and nearest / ties-to-even, without dynamic locale or floating-point rounding environment switching.
- Wide characters: `%lc` / `%ls` return a negative value for characters outside ASCII<br>`%s` can still print existing encoded strings byte by byte.
- Floating-point types: CC-RH project `double` / `long double` depend on `-Xdbl_size`<br>More printed decimal places do not increase the original floating-point significant digits.
- References: Full formatting follows the [C11 draft §7.21.6](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf)<br>For CC-RH formats and `%p`, see the [vendor sprintf documentation](https://tool-support.renesas.com/autoupdate/support/onlinehelp/csp/V8.14.00/CS%2B.chm/Compiler-CCRH.chm/Output/ccrh07c0407y1300.html).

- `retarget.c` uses C99, and the CS+ project includes the corresponding compiler settings.
- Other handwritten modules retain C90 authoring style.
- `SendChar()` retains the existing UART wait bound, returning the byte when accepted by the data register or `-1` on timeout.
- Full stops that text output and returns a negative value.
- A successful character count does not establish acknowledgment by the receiver on the UART wire.


- The formatter calls `SendChar()` through `putchar()` to output to UART0, retaining a bounded wait for each character.
- Log output belongs in the foreground.
- The ISR retains reception, tick or event recording; text formatting also stays outside Flash erase / write periods.
- CAN, UART / Xmodem and I2C ISP data each use their respective data interface.


- The Log tag does not participate in version ordering.
- Version / build still comes from Metadata.


<a id="guide-app-development-5"></a>

### E. BIN and vector validation

| Check layer | Checks | On mismatch |
| --- | --- | --- |
| pre-build | Effective C header values, IRQ index / symbol and generated-file freshness | Stop compilation or generation |
| linker／post-build | entry, EBASE, 512-entry INTBP and code / RAM / FCL regions | Stop packaging |
| Actual BIN | 256-byte Metadata、identity、layout、IRQ ABI、size、CRC32 | Do not produce a deliverable update file |
| Tool load and discovery | offline BIN and live Boot / App identity, mode, rate, minimum Boot and policy | Disallow START |
| Boot START／END／reset | Full contract, allowed ranges, complete image and vector destinations | Reject erase / write or remain in Boot |
| After update | END success, APP_READY / live identity and independent UART counter | Keep the report and device state; investigate according to actual results |

For full operations and report fields, see [Simple Renesas ISP Tool](/slide_simple_renesas_isp_tool/update-results.html#update-confirmation).

<a id="guide-app-development-6"></a>

### F. Common errors and the limits of App-only updates

| Situation | Check location / handling |
| --- | --- |
| target / role / transport mismatch | App header and installed Boot profile<br>Changing identity values does not automatically port the MCU / interface |
| IRQ symbol fails to link | global definition, source registration, mapping spelling and duplicate ISR |
| table / entry validation fails | Actual BIN EBASE / INTBP, index, handler range and generated files |
| Metadata or CRC mismatch | Rerun normal generation / packaging and check that `*_update.bin` is loaded |
| Same version accepted, older version rejected | Read the valid installed App version control<br>See Tool version policy for maintenance operations |
| Only App functionality, version or established IRQ mapping changes | App-only rebuild<br>Preserve Boot Flash and its outputs |
| Change App start, Boot reserve, IRQ ABI or update interface | Check paired Boot / App contracts, linker and generators together, then install compatible images separately |

<a id="guide-app-development-7"></a>

### G. Device CAN rates: 250K / 500K / 1M

<!-- RH850_CAN_TIMING_BEGIN -->
#### Rates, ID and porting

- When changing CAN nominal / data rate, edit paired Boot / App `hal/can/can_config.c` timing / profile and `can_boot_config.h` masks separately, then rebuild Boot, App and their BIN.
- The Tool rate setting changes only the MCU CAN host, not device registers.
- The 500K nominal mask is `0x04`.
- 250K uses `0x02` and 1M uses `0x10`, corresponding to Tool preset index 2, 1 and 4.
- The mask describes actual compiled timing; changing the mask alone does not change the hardware rate.
- FD data mask `0x02` means 2M; BRS and DLC / length are also checked.
- This page's example uses 500K / FD data2M.
- Calculate other timing using the 40MHz communication clock and verify board conditions.

<!-- RH850_CAN_TIMING_END -->

#### G1. Editing locations and calculation sources

| Input | Files checked together in Boot / App | Verification |
| --- | --- | --- |
| Actual nominal / data timing | The `hal/can/can_config.c`'s `rs_canfd_bit_timing_t` | communication clock40MHz and driver encoded fields |
| Declared bps | `g_can_profiles[].nominal_bps`／`data_bps` | Matches actual register timing |
| Metadata / INFO declarations | nominal / data masks in `can_boot_config.h` | 250K=`02`、500K=`04`、1M=`10`<br>FD2M=`02` |
| channel／ID | `can_port_config.h`、`can_boot_config.h`、filters | Actual wiring, reply bus and request / response / raw IDs |

The values below are calculated from driver encoded fields: `bit/s = 40000000 / ((NBRP+1) × (1+NTSEG1+1+NTSEG2+1))`.

| nominal | NBRP | NTSEG1 | NTSEG2 | NSJW | sample point | Metadata mask |
| --- | --- | --- | --- | --- | --- | --- |
| 250K calculation example | 1 | 58 | 19 | 19 | 75% | 02h |
| Project default 500K | 0 | 58 | 19 | 19 | 75% | 04h |
| 1M calculation example | 0 | 28 | 9 | 9 | 75% | 10h |

- Default FD data phase DBRP / DTSEG1 / DTSEG2 / DSJW values are 0 / 13 / 4 / 4, corresponding to 2M.
- The 250K and 1M table entries are register calculation examples.
- Check actual sample point, transceiver and bus conditions separately.


#### G2. Complete a configuration at 250 kbit/s

- In both paired Boot / App projects, select 250K nominal timing at 40MHz, set profile bps to 250000 and change the existing nominal mask declaration to `0x02`.
- If FD data phase remains 2M, retain its data timing, mask and BRS configuration.
- Rebuild and install compatible Boot, then use the normally packaged App BIN.
- Select matching nominal / data settings in the Tool.
- Transfer is an independent project; check its own timing and declarations when testing that rate.


#### G3. Validation and fault isolation

- First check compiled timing and Metadata, then live INFO, Tool options, channel wiring, termination and transceiver.
- Cross-check request / response, CAN errors and UART Log from the same test run.
- Changing Tool options does not write device timing.
<!-- RH850_APP_CHAPTER_END -->

---

[Previous: Xmodem Bootloader and protocol format](xmodem-device.html) · [Guide home](index.html) · [Next: shared serial ISP engineering and protocol contracts](serial-device.html)
