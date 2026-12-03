[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# App Metadata and IRQ

- [App settings and outputs](#app-settings)
- [Adding IRQs and validating vectors](#app-vectors)
- [App commands and return to Boot](#app-enter-boot)

<a id="app-settings"></a>

## App settings and outputs

- Edit versions and update policy in the selected App's `app_image_config.h`.
- `isp_project_config.h` and FSP settings define the data interface and must match the paired Boot.
- The IDE build hook `package_image.ps1` produces Metadata, whole-image CRC and update BIN from the actual ELF.
- App HEX/BIN contain only the App region. App-only builds preserve the paired Boot.
- [Byte-level fields and address conversion](reference.html?lang=en#ra6m3-metadata).

<a id="app-vectors"></a>

## Adding IRQs and validating vectors

1. Configure the App peripheral and IRQ callback in `configuration.xml`.
2. After Generate Project Content, inspect `ra_gen/vector_data.*` and `hal_data.*`.
3. Preserve the 112-entry A3V1 table and 512-byte alignment.
4. Build and inspect the entry prefix, descriptor and every vector.

A present handler must be a Thumb address in App code, outside Metadata, RAM, FF gaps and the CRC trailer. Unused ICU entries are zero. Boot uses its own RAM IRQ closure during Code Flash PE.

<a id="app-enter-boot"></a>

## App commands and return to Boot

INFO and metadata readback report the installed image. ENTER resets only after a complete physical reply. Failure, expiry or abandonment cancels the pending reset.

App also retains PING, ECHO and counters. Xmodem App diagnostic streams use a RAM sink without Flash writes. The diagram focuses on the INFO and ENTER handoff paths.

See the [shared protocol owner](protocols.html?lang=en) for complete commands and Status.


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

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
