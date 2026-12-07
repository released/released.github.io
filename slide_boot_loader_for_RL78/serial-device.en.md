[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Shared serial ISP engineering and protocol contracts

Platform configuration, C header, builds, Metadata, SC, and shared Frame/commands/INFO/Status.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same-topic guides:** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Configuration and data sources | [Read](#guide-serial-device-1) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-1) |
| Editing, generation, and builds | [Read](#guide-serial-device-2) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2) |
| Metadata offset and protocol configuration | [Read](#guide-serial-device-3) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-3) |
| SC settings and regeneration | [Read](#guide-serial-device-4) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-4) |
| Framed control and INFO | [Read](#guide-serial-device-5) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-5) |
| Validation coverage | [Read](#guide-serial-device-9) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-9) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- SERIAL_DEVICE_GUIDE_BEGIN -->
<a id="serial-device-engineering"></a>

## MCU serial ISP project configurations

- F13, F24, G16, and G22 each provide independent UART, Xmodem, and I2C Boot/App/Transfer projects.
- Each Device Boot compiles only one selected update interface/protocol.
- UART0 remains available for diagnostic text.
- Tool operation and wiring are in [serial device operation](https://released.github.io/slide_simple_renesas_isp_tool/#uart-device-operation). This section owns project editing and data contracts.
- Items that must align across Tool selections, Boot/App initialization, live INFO, and BIN are owned by [communication settings and update prerequisites](https://released.github.io/slide_simple_renesas_isp_tool/#serial-update-requirements).


<a id="guide-serial-device-1"></a>

### Configuration and data sources

`custom_func.c` in UART/I2C/Xmodem App and Transfer owns the UART0 console:

- `isp_console.inc` prints valid-packet sequence, command, length, and complete payload in the main loop<br>The ISR neither parses text nor performs reset.
- Xmodem trace covers framed ISP control request/reply<br>An independent receiver handles CRC128 data streaming. Diagnostic UART service continues during a stream; z/Z permits normal reset only after the stream releases the bus.
- After a complete framed request is decoded, G16 Xmodem reuses idle parser bytes to transmit the synchronous reply<br>Only after that reply completes does the same union switch to Xmodem receive state. Retain the existing 512-byte stack and no-init RAM partition.
- F13/F24/G22 retain bounded packet snapshots<br>G16 preserves its existing stack and borrows the existing request/reply for at most 200ms, then releases it and records dropped text.
- UART0 `z`/`Z` requests only a normal reset<br>The data interface must finish its current reply before reset, including the final I2C NACK/STOP. A stalled diagnostic TX does not block an otherwise permitted reset indefinitely.
- The I2C backend distinguishes complete replies from abandoned transactions. An incomplete mailbox is cleared 2 seconds after its last activity<br>The App/Transfer also cancels that reply's pending action and incomplete text. Abandonment is not a successful ACK.
- After abandonment, an explicit UART0 `z/Z` still requires bus idle and no active update<br>There is no automatic reset or reuse of the canceled ENTER action.
- Boot/App metadata, IRQ, Flash geometry, UART1 binary, and I2C mailbox formats retain their own contracts. UART0 wiring and operation are owned by [serial device operation](https://released.github.io/slide_simple_renesas_isp_tool/#uart-device-operation).

| MCU | CPU/clock | Code Flash／RAM | Maximum complete App BIN | Trailing protected region |
| --- | --- | --- | --- | --- |
| F13 | 32MHz／X1 4MHz | 128KiB／8KiB | 119KiB | 0x1FC00..0x1FFFF |
| F24 | 40MHz／X1 4MHz | 256KiB／24KiB | 247KiB | 0x3FC00..0x3FFFF |
| G16 | 16MHz／HOCO | 32KiB／2KiB | 23KiB | 0x07C00..0x07FFF |
| G22 | 32MHz／HOCO | 64KiB／4KiB | 54KiB | 0x0F800..0x0FFFF |

- Each project's Boot is 0x0000..0x1FFF (8KiB); build checks require at least 512-byte spare space.
- The App table is 0x2000..0x20FF, metadata is 0x2100..0x21FF, and code starts at 0x2200.
- The complete BIN includes these contents, padding, and the trailing 4-byte CRC32.
- Trailing protection and installation are described in [the Flash end and debug monitor](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor).


| MCU | Update UART RX vector | IICA0 vector | 1-ms timer vector | Flash implementation |
| --- | --- | --- | --- | --- |
| F13 | 0x40 | 0x28 | 0x1E | FSL Type01; the Flash busy chain resides in RAM |
| F24 | 0x40 | 0x28 | 0x2E | RFD Type02; the Flash busy chain resides in RAM |
| G16 | 0x20 | 0x2C | 0x1C | RFSP Type01; CPU execution stops during Code Flash operations |
| G22 | 0x26 | 0x2A | 0x2E | RFD Type01; startup copies the Flash driver to RAM |

- Vector values are the MCU physical vector byte address, sourced from the hardware-manual vector table and project iodefine.h.
- G16/G22 UART1 uses SAU0 channels2/3.
- Each board adapter owns actual pin and PIOR values.
- ROM storage and RAM execution of Flash functions are explained in [Flash execution location](https://released.github.io/slide_boot_loader_for_RL78/#flash-ram-execution).


- `isp_transport_config.h` declares the UART rate.
- INFO, metadata, and peripheral divisors must agree.
- `isp_bus_contract.h` checks the declared values.
- The SAU adapter generates SDR from the selected UART source clock. `isp_uart_timing.h` rejects unrepresentable combinations or error exceeding 2%.
- UART0 Log retains an independent divisor.
- If a rate requires another SPS clock source, adjust the board adapter and its source clock first, then rebuild the Boot/App pair.
- Passing configuration checks does not replace actual electrical or communication-timing validation.


<a id="guide-serial-device-2"></a>

### Editing, generation, and builds

| Input/source | Purpose and editing time |
| --- | --- |
| App app_image_config.h | Release version, build, target, DEVICE_APP, update transport, and version control<br>Each define has a comment |
| App app_irq_handlers.h | Physical vector and global ISR mapping<br>Edit when adding an interrupt |
| App custom_func.c | hardware_init/loop entry, business functionality, APP_LOG_TAG, and counter observations<br>[Entry and code generation](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry) |
| Each project's image_metadata_config.h | MCU/Flash, App start/capacity, format, IRQ ABI, and Boot identity |
| Each project's isp_transport_config.h | Compiled UART/I2C/Xmodem contract, rate, address, and timeout |
| Each project's boot_app_handoff.h | owner and RAM reservation, ENTER/update-complete marker |
| Project-named .scfg | MCU, clock, UART/IICA, and pin layout for SC projects; see [SC settings and regeneration](#serial-scfg-workflow) |
| image_metadata.c/.h、image_metadata_profile.c | Neutral parser and expected profile<br>No UART/I2C/Flash operations |
| Generated INC/identity/vectors | Pre-build output<br>Generated from the C headers above; do not edit manually |

Each Boot/App/Transfer owns its API, configuration header, and build tools without a neighboring-project dependency.
Directory responsibilities are described in [project directories and code entry points](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry).
1. Open the selected project's `.mtpj` in CS+ and use its configured CC-RL.
2. Select `DefaultBuild` and run **Build/Rebuild**.
3. Confirm compilation, linking, and pre/post-build checks all succeed in Output.

CS+ automatically runs the existing table-generation, validation, and packaging hooks.
The optional command-line entry is described in [CS+ builds and optional command line](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-app-build).

- Pre-build generates the complete table and metadata.
- post-build checks the actual linked image, ISR return rules, CRC, and ROM/RAM ranges before producing _update.bin and app_build_report.html.
- The HTML lists the actual BIN metadata bytes, IRQ, CRC, and hashes.
- It is a compilation report, rather than an on-board update result.


- F13 UART/I2C/Xmodem App reserves `0xFF710..0xFF71F` as no-init handoff RAM through `.boot_info`<br>startup does not clear owner, HANDOFF, update-complete, or return-to-Boot markers.
- F13 App post-build checks the actual map for non-overlap among handoff, stack, and normal RAM initialization ranges, with at least 512 bytes of stack<br>Dynamic stack use still needs validation for the App workload. Marker lifecycles and address differences are in [the RAM handoff contract](https://released.github.io/slide_boot_loader_for_RL78/porting.html#guide-porting-5).

```mermaid
flowchart TD
    H["App C headers / MCU and ISP project configuration"] --> P["Pre-build checks configuration and generates identity / metadata / App IRQ table"]
    S["SC projects: edit .scfg"] --> G["Generate Code: generate peripheral settings"]
    G --> P
    P --> C["CS+ compiles/links Boot and App separately"]
    C --> V["Check actual image / complete table / ROM and RAM ranges"]
    V -- Mismatch --> E["Stop packaging / preserve the error"]
    V -- Match --> B["Package _update.bin / complete CRC32 / HTML summary"]
    B --> T["Tool offline validation / comparison with the live Device"]
```

- The Boot owns the complete physical vector table.
- AA selects the Boot; 55 forwards through the App table.
- An App ISR is global, uses an interrupt pragma without vect=, and is listed in app_irq_handlers.h.
- One project cannot define the same ISR name twice.
- Separately linked Boot/App projects can use identical names.
- Adding an IRQ also requires C source registration, peripheral initialization, and flag clearing.
- The complete workflow is in [App IRQ editing](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership).


<a id="guide-serial-device-3"></a>

### Metadata offset and protocol configuration

- Total length 256bytes: core128bytes; the remaining 128 are FF.
- Except for ASCII and byte fields, multi-byte integers use little-endian.
- The following offset values are relative to metadata starting at 0x2100.
- For example, version is at 0x2110 and policy at 0x2174.


| Offset | Bytes | Contents/source |
| --- | --- | --- |
| 00 | 4 | 49 53 50 00, ISP plus NUL<br>Not a peripheral name |
| 04 | 4 | 0x00038006：format6、core128、flags3 |
| 08 | 4 | 0x01010055 UART、0x01010049 I2C、0x01010058 Xmodem |
| 0C | 4 | MCU target：F13B／F24B／016B／022B |
| 10／14 | 4 each | App version/build from the App header |
| 18 | 4 | Actual complete BIN length, generated by post-build |
| 1C／20／24／28／2C | 4 each | App start/capacity/Code Flash/Boot/erase bytes |
| 30／34／38／3C | 4 each | I2C uses compiled Hz/7-bit address/0/0, example 100000/20h/0/0<br>UART and Xmodem are all 0 |
| 40..4F／50..5B | 16／12 | MCU part/family, ASCII and NUL padding |
| 5C | 4 | Minimum complete image: BIN516bytes |
| 60 | 4 | UPD1 policy magic |
| 64 | 4 | UART/Xmodem=04012003h, I2C=02012003h<br>policy3, 32bytes, DEVICE_APP, and allowed transport |
| 68／6C | 4 each | MCU IRQ ABI/minimum Boot version |
| 70 | 4 | Compiled UART/Xmodem baud, example 115200<br>I2C=0 |
| 74 | 4 | version control: 0 allows any version; 1 allows the same/newer version |
| 78..7F／80..FF | 8／128 | Zero/FF |

- Versions use 00MMmmpp; build is reported separately.
- A minimum Boot does not require equal App/Boot version numbers.
- Only a fully validated installed App supplies the version floor.
- FORCE_START bypasses version ordering only for its transaction. Other format, identity, layout, IRQ, and CRC checks remain unchanged.


<a id="serial-scfg-workflow"></a>

<a id="guide-serial-device-4"></a>

### SC settings and regeneration

F24, G16, and G22 UART/Xmodem/I2C Boot, App, and Transfer each own a project-named `.scfg`.
F13 uses its project's Code Generator and board settings, retaining the same metadata and App IRQ editing approach.

| Layout | SC component | Runtime responsibility |
| --- | --- | --- |
| UART／Xmodem | UART0 Log, UART1 update, TAU0_1 one-millisecond tick, and r_bsp clock data | Bounded RX queue, protocol handling, and transmit-completion decisions |
| I2C | UART0 Log, IICA0 Slave, TAU0_1 one-millisecond tick, and r_bsp clock data | Mailbox, STOP/NACK, and reset conditions after reply completion |

- Xmodem and UART use the same peripheral configuration.
- Protocol code handles XMODEM-CRC128 data.
- Each MCU's pins are listed in the project README.
- The G16 16MHz clock follows [the vendor device specification](https://www.renesas.com/en/products/rl78-g16/part-details/r5f121bcana-40).


G16 UART/I2C/Xmodem Boot, App, and Transfer use the same 16 MHz debug settings:

- CC-RL User option bytes are `EEF7F9`; the OCD option byte is `85`<br>These correspond to `EE F7 F9 85` at Flash `0xC0..0xC3`.
- Keep the Security option byte disabled and empty<br>This field differs from the separate 10-byte OCD Security ID.
- CC-RL explicitly sets `C0=EE`, disabling WDT and standby counting. The IAR-only default `EF` generated by SC without a configured WDT does not apply<br>Retain generated files; linker options determine the CC-RL image.
- Check other option bytes against the generated BSP settings. BSP macros marked for IAR do not replace CC-RL project settings.
- Pre-build checks configuration<br>post-build directly checks the four linked HEX bytes before packaging. The App update BIN starts at `0x2000` and excludes Boot option bytes<br>An App-only build does not rewrite the paired Boot.

G16 option bytes have these restrictions; bit definitions are in [G16 hardware-manual chapter 21](https://www.renesas.com/en/document/mah/rl78g16-users-manual-hardware):

- `WDTON=0、WDSTBYON=1` in `C0=EF` is prohibited<br>This configuration uses `EE`.
- `C2=F9` selects 16 MHz; `F8` is prohibited.
- The low 7 OCD bits are fixed at `0000101`; use `C3=85` for enabled debugging. G16 does not support selecting `84` to erase Flash on failed ID authentication.

1. Open the selected project in CS+, enter its Smart Configurator node, and open the project-named `.scfg`.
2. Communication-setting changes also require checking the paired Boot's `isp_transport_config.h` and each Boot/App/Transfer SC configuration.
- UART1 baud must match the compiled contract.
- UART0 retains independent Log settings.

3. The I2C contract and Tool use a 7-bit address. The SC address field corresponds to the SVA register value: `SVA = 7-bit address << 1`.
- For example, 7-bit `0x20` corresponds to SVA `0x40`, entered as decimal `64` in SC.
- 7-bit `0x42` corresponds to SVA `0x84`, decimal `132`.

4. Run **Generate Code** in SC, then **Rebuild** in CS+.
5. Check `PASS SC MCU/pins/clocks/serial/timer and actual generated registers` in the build output.
   After the App build completes, open `DefaultBuild/app_build_report.html` and inspect the actual BIN metadata and IRQ contents.

- Pre-build compares `.scfg`, actual `src/smc_gen` output, and the C header contract. It projects validated clock, UART0 divisors, timer, and IICA timing into the project's own `sc_peripheral_config.generated.h` for runtime initialization.
- This header is generated output, not a separate editing entry.
- After changing settings, regenerate through SC and run Rebuild.


- A `SC consistency` or `Regenerate SC` error stops the build before table generation and packaging.
- The message identifies the MCU, pin, clock, rate, address, or stale output.
- Adjust the corresponding input, then regenerate.
- The current board adapter owns the listed clock and pin routes.
- Other pins or clock sources also require changes to the adapter and its checks.


- Each project retains its startup and IRQ entry.
- SC peripheral settings enter through the header above.
- Default UART/IICA callback ISR implementations are not additionally linked; the App does not generate a second physical vector set.
- App interrupt additions still follow the [App IRQ editing workflow](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership).
- SC regeneration and build checks do not establish board communication, dynamic stack, or Flash-operation validation.


<!-- SERIAL_WIRE_REFERENCE_BEGIN -->
<a id="guide-serial-device-5"></a>

### Framed control and INFO

| Frame byte | Bytes | Meaning |
| --- | --- | --- |
| 0..1 | 2 | 49 53 marker |
| 2／3 | 1 each | framing version1/request0 or response1 |
| 4..5 | 2 | sequence LE16，1..65535 |
| 6／7 | 1 each | command／status，request status0 |
| 8..9 | 2 | payload length LE16, 0..96 |
| 10.. | 0..96 | payload |
| After the payload | 4 | CRC32 of the header and payload, LE32 |

- CRC32/ISO-HDLC：reflected polynomial EDB88320，initial／final XOR FFFFFFFF。
- 123456789=CBF43926。
- The Frame is at most 110bytes.
- UART partial frame200ms timeout.
- The same sequence permits replay only of an identical request.


| Command | Purpose |
| --- | --- |
| 01 INFO | 88-byte live contract／mode／MCU／geometry／installed App／capabilities |
| 02 ENTER | After reply completion, reset to the Boot<br>The Boot directly returns ACK |
| 03 METADATA | LE16 offset plus 4..64bytes; stage256 in order without erasing Flash |
| 04 START／0E FORCE_START | LE32 complete size plus LE32 trailing CRC<br>Validate metadata and policy first |
| 05 WRITE／06 END | UART/I2C: ordered64-byte write and full-image validation<br>The Xmodem Boot rejects this and uses raw block/EOT instead |
| 07 ABORT | Clear session/staging without restoring erased/programmed contents |
| 08 READ_METADATA／09 VERIFY | Read back valid App metadata/Boot read-only full-image recalculation |
| 20 PING／21 ECHO | The App/Transfer returns 0..96bytes |
| 22 STATS／23 CLEAR_STATS | App/Transfer four LE32 values: requests, replays, errors, written |
| 24 STREAM_TEST | Xmodem App/Transfer declares size1..65536 and CRC32, then enters the RAM diagnostic sink |
| 25 DIAGNOSTICS | A capability-advertising UART/Xmodem App/Transfer replies with a read-only 24-byte UART snapshot |

The following offset values are relative to INFO payload byte 0. Multi-byte integers use little-endian.

#### INFO payload：88 bytes

| Offset | Bytes | Field and meaning |
| --- | --- | --- |
| 00 | 1 | contract：UART＝1、I2C＝2、Xmodem＝3 |
| 01 | 1 | mode：Boot＝0、App＝1、Transfer＝2 |
| 02 | 1 | transport：I2C＝02、UART／Xmodem＝04 |
| 03 | 1 | max-write：UART／I2C＝64、Xmodem＝128 |
| 04..05 | 2 | MCU target ID |
| 06／07 | 1 each | installed App valid/update active |
| 08..0B | 4 | App start |
| 0C..0F | 4 | Complete App BIN capacity |
| 10..13 | 4 | Code Flash bytes |
| 14..17 | 4 | Reserved Boot bytes |
| 18..1B | 4 | Flash erase bytes |
| 1C..1F／20..23 | 4 each | Boot version／build |
| 24..27 | 4 | Compiled bus rate: UART baud or I2C Hz |
| 28..2B／2C..2F／30..33 | 4 each | installed App version/build/complete BIN size |
| 34／35 | 1 each | installed version-control policy／App ready |
| 36..37 | 2 | capabilities bitmap |
| 38..47 | 16 | part ASCII，NUL padding |
| 48..53 | 12 | family ASCII，NUL padding |
| 54..57 | 4 | IRQ ABI |

- Boot capability 0F, App3C, Transfer10.
- The Transfer does not report installed App/Boot partitions or IRQ ABI; corresponding values are zero.
- An App/Transfer with a UART diagnostic callback additionally advertises capability bit6 (0x40).
- The Boot does not add this bit.


#### Update command payload

| Command | Payload offset | Bytes | Meaning |
| --- | --- | --- | --- |
| 03 METADATA | 00..01 | 2 | Metadata offset, 4-byte aligned |
| 03 METADATA | 02.. | 4..64 | Metadata bytes<br>Each chunk is a multiple of 4, sequentially covering 256 bytes |
| 04 START／0E FORCE_START | 00..03 | 4 | Complete BIN bytes, including vectors, Metadata, padding, and trailing CRC |
| 04 START／0E FORCE_START | 04..07 | 4 | CRC32 value stored at the BIN end |
| 05 WRITE | 00..03 | 4 | offset from the BIN start |
| 05 WRITE | 04.. | 4..64 | UART/I2C bytes programmed in this transaction<br>Non-final blocks use 64 bytes; the final block uses the actual remainder |
| 06 END／07 ABORT／09 VERIFY | None | 0 | END complete validation, ABORT clears the transaction, VERIFY read-only validation |
| 08 READ_METADATA | 00..01／02 | 2／1 | Metadata offset/requested bytes<br>Requires a valid installed App |
| 24 STREAM_TEST | 00..03／04..07 | 4 each | Xmodem App/Transfer useful size/CRC32 |

- Successful replies retain the request sequence and command, with type=response and status=00.
- Commands with data include their corresponding payload.
- A decodable but rejected command returns an error status and an empty payload.


<a id="serial-status-codes"></a>

#### Status and error handling

| Status | Name | Meaning and checks |
| --- | --- | --- |
| 00 | OK | Command accepted<br>Completed updates still require END/EOT validation and App confirmation |
| 01 | BAD_COMMAND | Command is outside the current role, protocol, or capability |
| 02 | BAD_SIZE | payload, offset alignment, or data-block length does not meet the requirements |
| 03 | BAD_STATE | Incomplete Metadata staging, no START, or the current state rejects the command |
| 04 | BAD_SEQUENCE | Command sequence/replay contents or Metadata/BIN offset is out of order |
| 05 | BAD_METADATA | MCU, interface, layout, size, IRQ, or image-contract mismatch |
| 06 | BAD_VERSION | A valid installed App enables version control and the incoming version is older |
| 07 | FLASH_ERROR | Actual erase or write API failure |
| 08 | CRC_ERROR | Full-image or VERIFY validation failed |

Data that cannot form a valid frame executes no command and is not guaranteed a status reply.
Status names/values come from project-local `hal/isp/isp_protocol.h`; `isp_device.c` checks command conditions.

#### Bootloader and protocol format by interface

| Interface | Boot workflow | Protocol Format |
| --- | --- | --- |
| UART | [Reception, interrupts, and updates](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) | [UART frames and diagnostics](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-protocol) |
| I2C | [Slave mailbox and updates](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) | [I2C request／reply window](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) |
| Xmodem | [Control/raw block and completion](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) | [XMODEM-CRC128](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) |

<!-- SERIAL_WIRE_REFERENCE_END -->

<a id="guide-serial-device-9"></a>

### Validation coverage

- Shared driver fixes require separate applicability checks for each MCU, interface, and Boot/App/Transfer role.
- Synchronized sources, target builds, update BIN files, and capacity-test BIN files are distinct outputs.
- After source synchronization, an existing BIN still contains its original executable code.


- F13, F24, G16, and G22 I2C projects each compile their local driver<br>Evaluate both Boot and App for a fix.
- An App-only build preserves the paired Boot<br>Boot replacement uses its installation workflow separately.
- After rebuilding the App, regenerate capacity-test BIN files and check source hash, CRC, length, and protected range<br>Reload that file in the Tool.
- Other interfaces and RH850 are assessed against their actual driver/IRQ/timer. Do not directly apply RL78 register changes.

Operation and capacity-test order are in [the Tool I2C workflow](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#i2c-test-bin-sequence).

- F24 I2C normal updates cover the original App and 8/24/56/120/247 KiB images: successful END, App ready, and all installed metadata match. UART0 also records continued post-restart operation.
- Environment, phase durations, and limits are owned by [F24 I2C update measurements](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-i2c-update-measurements).
- These results do not establish validation of other MCU/interface combinations, cold startup, power-loss recovery, or the original fault's root cause.


- Offline checks include actual App BIN files, the production PC client, C engine, transport loop/receiver, four-family IICA register models, and CS+ linked metadata/vector/ROM/RAM guards.
- An App-only build compares Boot source/output hashes to confirm they were not rewritten.
- These checks do not replace board electrical, Flash timing, interrupt, dynamic stack, restart, or power-loss tests.
- F24 Xmodem has independent board records for Transfer and original App/8..247 KiB updates.
- Complete-image CRC, post-restart APP_READY, and installed metadata match; UART0 trace and counter observations can be cross-checked.
- Transfer cumulative RX errors=44 and earlier connection errors are retained as separate limits.
- Other models, manual z/Z reset, cold startup, and power-loss recovery are not inferred from these records.
- See [F24 Xmodem measurements and limits](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-xmodem-update-measurements).


- The F24 Xmodem original App and 8..247 KiB images have correlated EOT/END CRC, APP_READY, all installed metadata, and UART0 restart/continuing counter records.
- The standalone Transfer has framed trace, with cumulative RX errors=44 retained.
- Measured conditions and limits are in [F24 Xmodem measurements](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-xmodem-update-measurements).
- This is not board evidence for other MCU models, manual z/Z reset, cold startup, or power-loss recovery.


- F13 UART ISP and Xmodem each have independent wiring, update steps, and Boot/App workflows.
- [UART ISP measurements](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f13-uart-update-measurements) and [Xmodem measurements](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f13-xmodem-update-measurements) cover original App and 24/56/119 KiB update results plus UART0 output conditions.
- Transfer cumulative RX errors and post-update App snapshots are presented separately.
- These update records do not establish cold startup, power-loss recovery, or manual z/Z operation.


<a id="g16-boot-console-security"></a>

### G16 Boot diagnostics and download authentication

- UART/Xmodem Boot retains diagnostic code and configures silence after Board initialization and before the App check<br>There are no UART0 `0`/`1` log controls during execution. App/Transfer UART0 console handling is separate from the Boot.
- The G16 on-chip debug Security ID is at `0xC4..0xCD`, length 10 bytes<br>The example linker and CS+ debugger ID are both `00000000000000000000`. Build checks validate the actual ID in linked output and split Boot HEX, avoiding an unset region being filled with FF.
- OCD `0xC3=0x85` remains enabled<br>Failed authentication on G16 does not automatically erase Flash. This ID differs from the Flash programmer serial programming security ID. [G16 hardware manual](https://www.renesas.com/en/document/mah/rl78g16-users-manual-hardware)

- G16 settings and measurements are grouped by interface: [I2C](experiments.html#g16-i2c-update-measurements)/[UART](experiments.html#g16-uart-update-measurements)/[Xmodem](experiments.html#g16-xmodem-update-measurements).
- Each table separately lists evidence coverage for normal updates and standalone Transfer.
- Normal updates do not establish cold-start results.


<!-- SERIAL_DEVICE_GUIDE_END -->

---

[Previous: App Metadata and IRQ](app-development.html) · [Guide home](index.html) · [Next: Boot/App porting and Flash](porting.html)
