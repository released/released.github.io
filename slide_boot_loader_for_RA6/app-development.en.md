[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# App Metadata and IRQ

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [RA6M3](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [RA6M3](flash-library-ra6m3.html#flash-only-ra6m3) |

**Find by symptom:**

- [Connection / transaction errors](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot unconfirmed](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [Warning after an update](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/app-development.html) · [RH850](../slide_boot_loader_for_RH850/app-development.html) · [RA6](../slide_boot_loader_for_RA6/app-development.html) · [U5L](../slide_boot_loader_for_U5L/app-development.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[IDE settings and special-file operations](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [App settings and outputs](#app-settings)
- [Adding IRQs and validating vectors](#app-vectors)
- [App commands and return to Boot](#app-enter-boot)

<a id="app-settings"></a>

## App settings and outputs

- Edit versions and update policy in the selected App's `app_image_config.h`.
- `isp_project_config.h` and FSP settings define the data interface and must match the paired Boot.
- The IDE build hook `package_image.ps1` produces Metadata, whole-image CRC and update BIN from the actual ELF.
- App HEX/BIN contain only the App region. App-only builds preserve the paired Boot.
- [Fields by byte and address conversion](reference.html#ra6m3-metadata).

<a id="app-vectors"></a>

## Adding IRQs and validating vectors

1. Configure the App FSP peripheral and IRQ callback in `configuration.xml`.
2. After Generate Project Content, inspect `ra_gen/vector_data.*` and `hal_data.*`.
3. Preserve the 112-entry A3V1 table and 512-byte alignment.
4. Build and inspect the entry prefix, descriptor and all vectors.

A present handler must be a Thumb address in App code, outside Metadata, RAM, FF gaps and the CRC trailer. Unused ICU entries are zero. Boot uses its own RAM IRQ closure during Code Flash PE.

<a id="app-enter-boot"></a>

[Actual App return programs by MCU/interface](#profile-enter-paths)

## App commands and return to Boot

INFO and metadata readback report the installed image. ENTER resets only after a complete physical reply. Failure, expiry or abandonment cancels the pending reset.

1. The `loop()` in `src/custom_func.c` keeps calling `IspProjectPoll()` to process data-interface commands.
2. App replies to a valid ENTER first. UART/Xmodem confirms complete transmission; I2C confirms the full READY reply and final NACK/STOP.
3. Only after reply completion does `PerformAction()` call `Ra6m3RequestReset(RA6M3_RESET_ENTER)`, write a one-shot cookie and request a software reset.
4. Boot uses `Ra6m3TakeBootRequest()` to check the cookie, inverse words and software-reset source, consume the request and remain in the update service.

- `src/hal/isp/ra6m3_isp_runtime.c` owns command handling and the reply-completion action gate.
- `src/hal/device/ra6m3_handoff.c` owns the cookie, reset and App handoff.
- Reserved RAM is `0x2007FFE0..0x2007FFFF`, excluded from stack/data allocation.
- ENTER does not erase or program App Flash. UART Log z/Z and x/X request a normal reset, separately from the ENTER stay request.
- The Tool enables updates only after confirming the same target is in Boot. See the [shared operation flow](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update) for read-only reconciliation of an unconfirmed reply.

App also retains PING, ECHO and counters. Xmodem App diagnostic streams use a RAM sink without Flash writes. The diagram focuses on the INFO and ENTER handoff paths.

See the [shared protocol owner](protocols.html) for complete commands and Status.


<div class="flow-start"></div>

### RA6M3 App ENTER and one-shot Boot request

```mermaid
flowchart TD
    accTitle: RA6M3 App ENTER and one-shot Boot request
    accDescr: The App verifies its Boot-supplied entry marker and image, serves read-only commands, and resets into resident Boot only after completing the ENTER acknowledgement. Abandoned replies cancel the pending reset.
A[Boot-supplied marker and App reset entry] --> B[Check marker and installed image]
    B --> C[Initialize data link and foreground loop]
    C --> D{CRC-valid command}
    D -->|INFO or readback| E[Return live state and metadata]
    D -->|ENTER| F[Prepare acknowledgement]
    F --> G{Complete physical reply confirmed?}
    G -->|No| H[Cancel pending reset]
    G -->|Yes| I[Write one-shot ENTER cookie]
    I --> J[Software reset, Boot waits for update]
```

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### App return programs by MCU and interface

The entries below identify actual App foreground service, reply conditions and the paired Boot consumer. Retain them with their parser, driver, timer, metadata, IRQ and retained RAM contract.

<a id="enter-profile-ra6m3-i2c"></a>

#### RA6M3 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-ra6m3-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-ra6m3-uart"></a>

#### RA6M3 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-ra6m3-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-ra6m3-xmodem"></a>

#### RA6M3 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `src/custom_func.c`：`Ra6m3BoardInit()`、`IspProjectInit()`<br>`loop()`：`IspProjectPoll()` |
| Reply/action condition | `src/hal/isp/ra6m3_isp_runtime.c`: `Ra6m3BusReplyComplete()` authorizes `PerformAction()`<br>`Ra6m3BusReplyAbandoned()` or expiry clears pending |
| Request, reset and Boot consumer | `Ra6m3RequestReset(RA6M3_RESET_ENTER)` → reset<br>`Ra6m3TakeBootRequest()` in `src/hal/device/ra6m3_handoff.c` consumes the one-shot cookie |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-ra6m3-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<!-- PROFILE_ENTER_PATHS_END -->
