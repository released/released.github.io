[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# CAN Bootloader and engineering

Boot/App projects and startup workflows for F13/F24 Classical CAN and F24 CAN FD.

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-device.html) · [RH850](../slide_boot_loader_for_RH850/can-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-device.html) · [U5L](../slide_boot_loader_for_U5L/can-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Projects and purposes | [Read](#guide-can-device-1) | [RH850](../slide_boot_loader_for_RH850/can-device.html#guide-can-device-1) |
| Board and update settings | [Read](#guide-can-device-2) | [RH850](../slide_boot_loader_for_RH850/can-device.html#guide-can-device-2) |
| Flash layout | [Read](#guide-can-device-3) | [RH850](../slide_boot_loader_for_RH850/can-device.html#guide-can-device-3) |
| Boot startup and update | [Read](#f13-boot-decision) | [RH850](../slide_boot_loader_for_RH850/can-device.html#guide-can-device-4) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| F13／R5F10BMG | [Matching projects and configuration](#upgrade-f13-can) | [Board records and limits](experiments.html#device-update-timing) |
| F24／R7F124FPJ5xFB | [Matching projects and configuration](#upgrade-f24-can) | [Board records and limits](experiments.html#device-update-timing) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<!-- RL78_CAN_INDEX_BEGIN -->
<a id="guide-can-device-1"></a>

### Projects and purposes

| Mode/MCU | Transfer | Boot | App |
| --- | --- | --- | --- |
| Classical CAN／F13 | `RL78_F13_CAN_Transfer` | `RL78_F13_Boot_loader_CAN` | `RL78_F13_Boot_loader_CAN_app` |
| Classical CAN／F24 | `RL78_F24_CAN_Transfer` | `RL78_F24_Boot_loader_CAN` | `RL78_F24_Boot_loader_CAN_app` |
| CAN FD／F24 | `RL78_F24_CAN_FD_Transfer` | `RL78_F24_Boot_loader_CAN_FD` | `RL78_F24_Boot_loader_CAN_FD_app` |

| MCU/mode | Boot reserve | Default complete App capacity | Compiled bus conditions |
| --- | --- | --- | --- |
| F13 Classical CAN | 8KiB | 119KiB | nominal500K |
| F24 Classical CAN | 8KiB | 247KiB | nominal500K |
| F24 CAN FD | 8KiB | 247KiB | nominal500K／data2M、BRS |

- The Boot, App, and standalone Transfer are built independently.
- Download/output selection is owned by the [download entry](https://released.github.io/slide_simple_renesas_isp_tool/downloads.html).
- Board settings and startup branches follow this page's F13/F24 project descriptions.
- Full addresses and trailing protection are owned by [porting and Flash](porting.html).

<!-- RL78_CAN_INDEX_END -->

## F13 (MCU CAN device): Boot startup and update

<!-- F13_BOOT_DECISION_BEGIN -->
<a id="f13-boot-decision"></a>

- This section describes the Boot startup and update states for F13 (MCU CAN device).
- The workflow entry points are `hardware_init()`/`loop()` in `custom_func.c`.
- `r_main.c` retains the startup adapter. `hal/isp/can_boot_transport.c` handles CAN commands.


#### A. app validity checks on every reset: all must pass before startup

| Check | Required by the current F13 build |
| --- | --- |
| Reset entry | The first DWORD at `0x2000` is not `0xFFFFFFFF`<br>This only checks for non-erased contents; it does not fully disassemble or validate the branch destination |
| Metadata header | At `0x2100`, magic=`0x004E4143`<br>format6, core length128, flags=`0x0003`<br>protocol ID1/version5, checksum type1 (CRC32), target=`0xF13B`, and Classical CAN/standard ID format must all match |
| Metadata reserved | The latter 128 bytes (`0x2180..0x21FF`) of the complete 256 bytes region must all be `0xFF` |
| Metadata policy | UPD1 version3/size32, DEVICE_APP/CAN, F1V1 IRQ ABI<br>minimum Boot is no higher than the current Boot<br>`0x74..0x77` version control is 0 or 1; UART baud and the other reserved fields are 0 |
| Image size | The manifest size includes the trailing CRC4 bytes, ranges from 516 to 121856 bytes, and is 4-byte aligned |
| App version | `0x00MMmmpp`<br>Startup checks that the field is valid. Update version comparison occurs at START according to the valid installed App's version control<br>build does not participate in comparison |
| Flash layout | app start=`0x2000`, capacity=`0x1DC00`, code Flash=`0x20000`, boot reserve=`0x2000`, erase=`0x400`, and minimum=`0x204` must match the compiled boot settings |
| CAN contract | nominal mask=`0x04` (500K), data mask=0, request ID=`0x700`, and response ID=`0x701` must match the compiled boot settings |
| CRC32 | Calculate CRC32 over `[app_start, app_start + image_size - 4)`; it must equal the LE32 stored CRC in the last 4 bytes of that image |

- The Boot directly compares the MCU ASCII family/part, requires an initialized build, and checks the UPD1 update policy, IRQ ABI, and minimum boot version.
- The PC must still independently compare image/live device information.
- CRC provides integrity, rather than a signature or authentication.
- A minimum boot version does not mean app rollback protection.


#### B. ENTER marker and startup path

1. A valid app without an ENTER marker returns normally to startup and branches to the app table at `0x2000`.
2. When the app receives an explicit ENTER request with standard data ID=`0x700`, DLC1, and data=`06`,
   it first attempts to send ACK (ID=`0x701`, DLC2, `06 00`), then writes `0xAA55AA55` to
   no-init RAM `0xFF700` and finally performs a software reset. The ACK does not guarantee reliable delivery before reset.
3. The boot clears the marker immediately after reading it. It requests update mode for this startup rather than permanently locking the boot.
   P13.7/INTP0 does not participate in the boot decision. Normal app startup does not require an online tool or analyzer.
4. Invalid app: no branch to the app<br>When CAN is ready, stay in the boot for a complete update. If clock/CAN initialization fails,
   retry through a software reset without permitting an invalid app to run.
5. A valid app with a request to enter the boot, but failed clock/CAN initialization: the current implementation returns to the valid app,
- rather than remaining permanently in the boot.
- CAN ready/FSL ready is not an additional gate required for every normal startup.

6. Immediately before handoff, disable interrupts, write the handoff signature at `0xFF714`, and set the ISR owner at `0xFF710`
   to app (`0x55`). startup then performs the branch to the app table. These are boot outputs rather than additional external startup requirements.

```mermaid
flowchart TD
    RESET["Reset; initialize clock/CAN<br/>Check entry, metadata, and CRC"] --> VALID{"All App checks valid?"}
    VALID -->|No| RECOVERY{"CAN ready？"}
    RECOVERY -->|No| RETRY["Block the app; retry through software reset"]
    RECOVERY -->|Yes| MUST["Stay in the boot; do not enable the inactivity timer"]
    VALID -->|Yes| ENTER{"One-time ENTER marker present?"}
    ENTER -->|No| JUMP["DI；handoff / owner=app<br/>startup branch 0x2000"]
    ENTER -->|Yes: clear the marker| CAN{"CAN ready？"}
    CAN -->|No| JUMP
    CAN -->|Yes| WAIT["Stay in the boot; initialize the Flash driver<br/>Enable 30s inactivity"]
```

#### C. 30-second inactivity, START, failures, and successful updates

- After Enter Boot in the Tool, leaving file selection or a confirmation dialog open without starting an update may let the original valid App run again when inactivity expires.
- First use `Discover Target` to read the current mode.
- If it reports App, use `Enter Boot` again, confirm Boot Ready, then run `Start Device Update`.
- Operation diagrams are owned by the [Device App update operation diagrams](https://released.github.io/slide_simple_renesas_isp_tool/#device-update-example).


| Event | Actual boot result |
| --- | --- |
| Original app valid; after ENTER, before accepting START | After 30 consecutive seconds without a CAN request meeting the low-level receive conditions, close the initialized FSL and return to the original app |
| Continuous INFO/HELLO/other qualifying frame reception | All refresh inactivity<br>This is neither a fixed 30 seconds after power-on nor refreshed only by DATA<br>Unknown command values/incorrect DLC may also refresh it |
| Original app invalid | The inactivity timer is disabled from the beginning and is not automatically enabled after accepting START<br>Communication loss still leaves the boot waiting for another attempt |
| START rejected (protocol/target/size/FSL not ready) | The started state was not entered<br>This rejection does not establish that the app was erased/programmed<br>If the original app is valid and the timer enabled, inactivity can still return to it |
| inactivity expires after accepting START | If the timer was enabled for this session, return a session-timeout error, remain in the boot, and disable further automatic return<br>Do not branch to a potentially partial app |
| ABORT/erase-write error/END metadata or CRC error | The error returns to the main loop, disables further automatic return, and stays in the boot for a new session<br>ABORT takes this stay-in-boot path even before START |
| Incomplete END length/state | Return an error but retain the session<br>Do not announce success or branch to the app first |
| END complete, metadata size equals START size, and Flash metadata and CRC are valid | Send a successful ACK, close the FSL, write the update-complete marker at `0xFF718`, then perform a software reset<br>On the next reset, section A and the ENTER decision must pass again before entering the app |
| Power loss during erase/programming | Run section A again on the next power-on<br>A valid image without ENTER can start; otherwise stay in the boot<br>This does not guarantee dual-image recovery |

- Low-level receive conditions are standard/non-RTR, ID700 or 720..727, and DLC > 0.
- Meeting those conditions refreshes the timer before the command is checked.
- Timing accumulates through the 1ms TMRJ0 IRQ. When Flash operations disable IRQ, it is not a strict wall-clock 30 seconds.
- When the timer is disabled or was never enabled, loss of the PC does not imply that the target will automatically timeout/reset.
- The tool's bounded wait/ABORT does not replace board validation of power, Flash, IRQ, or power-loss behavior.


```mermaid
flowchart TD
    WAIT["Boot receive loop"] --> EVENT{"Event"}
    EVENT -->|"Before START; timer expires"| OLD["Only when the original app is valid and the timer enabled<br/>Return to the unchanged original app"]
    EVENT -->|"Original app invalid/timer disabled"| STAY["Stay in the boot; wait for a complete new session"]
    EVENT -->|"START accepted; timer expires"| STAY
    EVENT -->|"ABORT／Flash／END metadata-CRC error"| STAY
    EVENT -->|"END complete and validated"| RESET["ACK；Flash driver close；update marker<br/>software reset"]
    RESET --> CHECK["Recheck every boot decision<br/>Do not branch unconditionally to the app"]
```
#### App project settings

The fixed vector interface and ISR registration are described in [Device IRQ settings](https://released.github.io/slide_boot_loader_for_RL78/#device-app-irq).
Metadata and App-only build commands are described in [the Device App build](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build).

<!-- F13_BOOT_DECISION_END -->

<!-- F24_DEVICE_BEGIN -->
<a id="f24-can-device"></a>

## F24 (MCU CAN device): Boot/App project configuration

- The F24 CAN device uses independent Transfer, Boot, and App projects.
- The board is the RL78/F24 Target Board R7F124FPJ5xFB.
- Normal CAN App updates have been board-validated. Operation follows the F13 device workflow: load the matching BIN, Discover, Enter Boot when needed, update, and confirm the App.
- Reports and the UART counter are in [F24 device update results](https://released.github.io/slide_simple_renesas_isp_tool/#f24-device-update-example).


<a id="guide-can-device-2"></a>

### Board and update settings

| Item | Setting |
| --- | --- |
| X1／CPU／CAN clock | 4 MHz／40 MHz／40 MHz，PLL80 |
| CAN backend | RS-CANFD，Classical CAN 500K |
| CAN pins | P10 TX、P11 RX、P12 STB LOW |
| Diagnostic UART | P15 TX、P16 RX、115200 |
| Flash driver | RFD Type02; the programming-mode path executes in RAM |
| Target／IRQ ABI | `0xF24B`／F2V1 |
| IRQ owner | `0xAA`：Boot<br>`0x55`：App |
| CAN IDs | Control `0x700`、response `0x701`、raw `0x720..0x727` |
| Update format | App image format6、CAN protocol5、64-byte blocks |

<a id="guide-can-device-3"></a>

### Flash layout

| Absolute address | Purpose |
| --- | --- |
| `0x00000..0x01FFF` | 8 KiB Boot, including physical vector/option |
| `0x02000..0x020FF` | App jump table with 64 4-byte entries |
| `0x02100..0x0217F` | 128-byte metadata core |
| `0x02180..0x021FF` | 128-byte metadata reserved FF |
| `0x02200..` | App startup／code／far constants |
| `app_start + image_size - 4` | App CRC32 trailer |
| `0x3FC00..0x3FFFF` | Final 1 KiB reserved, including the debug monitor |

The maximum App capacity is `0x3DC00` (247 KiB). The erase unit is 1 KiB; the programming unit is 4 bytes.
Build checks retain at least 512 bytes of Boot ROM spare space. The Boot UART log is disabled by default.
Complete field definitions are in [the Device metadata address table](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).

### Boot startup and update

- The Boot checks metadata, the jump table, and the full-image CRC.
- SW1 (P137 LOW) or an ENTER marker enters update mode.
- An ENTER session for a valid App uses 30-second inactivity.
- Flash operations update the App range through the RFD execution path in RAM.


```mermaid
flowchart TD
    RESET["MCU CAN device reset"] --> CHECK{"Valid App and no update request?"}
    CHECK -->|Yes| APP["Set the App owner / handoff<br/>Run App startup"]
    CHECK -->|No| WAIT["The Boot receives a CAN update"]
    WAIT --> META["Stage the complete metadata / SEAL"]
    META --> BLOCK["START version policy / complete blocks / CRC checks"]
    BLOCK --> FLASH["The Flash driver programs the App"]
    FLASH --> END{"END full-image validation passed?"}
    END -->|Yes| RESET
    END -->|No| WAIT
```

<a id="guide-can-device-9"></a>

### Projects and builds

Each project owns its `hal` API, configuration header, SC, and MTPJ and builds independently.
Directory responsibilities are described in [project directories and code entry points](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry).

- Open the selected project's `.mtpj` in CS+, select `DefaultBuild`, and run **Build/Rebuild**.
- For the IDE build workflow, see [CS+ build and artifact checks](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-app-build).
- The CS+ hooks run table generation and packaging in order.
- Scripts check the map, ROM/RAM, vectors, metadata, and CRC.


- C header editing, ISR, and App-only commands are owned by [Device App configuration and builds](https://released.github.io/slide_boot_loader_for_RL78/#device-app-build).
- Initial installation uses the Boot `boot0000_1FFF.hex` plus App `flash_app_variable_CRC.hex`. Check both address ranges.
- A CAN update uses the App `*_update.bin`.
- App table generation produces `ftable.inc`, `app_identity.h`, and `app_irq_table.inc`, assembled by `ftable_RL78_F24.asm`.
- The two C header files remain the editing entry points.


<a id="guide-can-device-10"></a>

### Validation items

- Software checks cover compilation, vectors/RETI, IRQ stack, the RFD RAM path, and metadata/block handling.
- Normal 500K CAN App programming, END CRC, post-reset APP_READY/live INFO, and the UART timer counter have been confirmed.
- CAN waveform measurement, 250K/1M, other IRQ sources, extended stress, cancellation, disconnection, and power-loss recovery require separate validation; see the [update validation matrix](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation).

<!-- F24_DEVICE_END -->



---

[Guide home](index.html) · [Next: App, Metadata, IRQ, and update duration](app-development.html)

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-f13-can"></a>

### F13 × CAN: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R5F10BMG／`0xF13B` |
| Boot project | `RL78_F13_Boot_loader_CAN` |
| Boot Flash usage | Allocated sections: `7,310` bytes<br>Address span: `7,386` / `8,192` bytes<br>Contiguous tail: `806` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F13_Boot_loader_CAN_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F13_Boot_loader_CAN_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `119 KiB`<br>8 KiB Boot; maximum App is 119 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | Classical 500K<br>standard control 0x700 / reply 0x701; raw 0x720..0x727 (8 bytes each) |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF700` |

- [Tool CAN operation](https://released.github.io/slide_simple_renesas_isp_tool/can-update.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f13-boot-decision) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#device-update-timing) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f13-can) · [App return to Boot implementation](architecture.html#enter-profile-f13-can)

<a id="upgrade-f24-can"></a>

### F24 × CAN: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F124FPJ5xFB／`0xF24B` |
| Boot project | `RL78_F24_Boot_loader_CAN` |
| Boot Flash usage | Allocated sections: `7,609` bytes<br>Address span: `7,674` / `8,192` bytes<br>Contiguous tail: `518` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `RL78_F24_Boot_loader_CAN_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_1FFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/RL78_F24_Boot_loader_CAN_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x02000` with capacity `247 KiB`<br>8 KiB Boot; maximum App is 247 KiB<br>The last 1 KiB is reserved. The App capacity includes vectors, Metadata, padding, and CRC. |
| Data interface | Classical 500K<br>standard control 0x700 / reply 0x701; raw 0x720..0x727 (8 bytes each) |
| RAM handoff | `0xFF710..0xFF71F`<br>Return-to-Boot request: `0xFF71C` |

- [Tool CAN operation](https://released.github.io/slide_simple_renesas_isp_tool/can-update.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f13-boot-decision) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RL78/experiments.html#device-update-timing) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-f24-can) · [App return to Boot implementation](architecture.html#enter-profile-f24-can)
<!-- MODEL_DETAILS_END -->

---

[Previous: MCU examples and wiring index](examples.html) · [Guide home](index.html) · [Next: CAN FD Bootloader and engineering](can-fd-device.html)
