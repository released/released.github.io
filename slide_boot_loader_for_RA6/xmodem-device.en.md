[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Xmodem Bootloader and protocol format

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/xmodem-device.html) · [RH850](../slide_boot_loader_for_RH850/xmodem-device.html) · [RA6](../slide_boot_loader_for_RA6/xmodem-device.html) · [U5L](../slide_boot_loader_for_U5L/xmodem-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[Step-by-step integration and interface differences](project-integration.html#porting-profile-ra6m3-xmodem) · [App return to Boot implementation](app-development.html#enter-profile-ra6m3-xmodem)

- [Projects and wiring](#upgrade-ra6m3-xmodem)
- [Boot Flash reserve and usage](#boot-flash-usage-ra6m3-xmodem)
- [Communication settings](#xmodem-settings)
- [Boot receive and reply mechanism](#xmodem-boot-flow)
- [Protocol Format](#xmodem-protocol)
- [Errors, completion and source mapping](#xmodem-completion)

<a id="upgrade-ra6m3-xmodem"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](examples.html#project-catalog) | [EVM connectors](serial-device.html#ra6m3-evm-wiring) | [Xmodem](experiments.html#ra6m3-xmodem-update-measurements) |

<a id="boot-flash-usage-ra6m3-xmodem"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `17,586` bytes<br>Address span: `18,402` / `65,536` bytes<br>Contiguous tail: `47,134` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |

<a id="xmodem-settings"></a>

## Communication settings

Default: 115200 baud, 8-N-1, XMODEM-CRC128. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](serial-device.html#guide-serial-device-2) · [Tool operation](tool-guides.html#tool-links).

<a id="xmodem-boot-flow"></a>

## Boot receive and reply mechanism

- Control retains framed ISP. Data uses the existing 128-byte Xmodem blocks, CRC16 and EOT/ACK.
- Boot feeds valid data into its 128-byte Flash page adapter. END/EOT still validates whole-App CRC32.
- App/Transfer command `0x24` streams into a RAM sink without Flash writes.
- Control-TX failure clears streaming and pending reset so a stale reset cannot execute.


<div class="flow-start"></div>

### RA6M3 XMODEM-CRC128 data path

```mermaid
flowchart TD
    accTitle: RA6M3 XMODEM-CRC128 data path
    accDescr: Framed control starts a CRC128 stream. Valid blocks feed the Boot page writer or the App/Transfer RAM sink; invalid or duplicate blocks follow existing CRC128 rules. A failed control TX clears streaming and pending reset.
A[Framed control selects stream] --> B[Receive CRC128 block]
    B --> C{Block CRC and sequence valid?}
    C -->|No| D[Reject according to CRC128 rules]
    C -->|Yes| E{Role}
    E -->|Boot| F[Ordered page writer and Flash]
    E -->|App or Transfer| G[RAM diagnostic sink]
    F --> H[ACK or final EOT validation]
    G --> H
    H --> I{Control TX complete?}
    I -->|No| J[Clear streaming and pending reset]
    I -->|Yes| K[Continue or complete stream]
```

[Complete Flash update flow](architecture.html#ra6m3-update-flow) · [App ENTER flow](app-development.html#app-enter-boot).

<a id="xmodem-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="xmodem-completion"></a>

## Errors, completion and source mapping

After END/EOT succeeds, the Tool still requires APP_READY and 256-byte installed metadata. Cancellation or an unknown result does not automatically replay erase/END/RUN.

- `src/custom_func.c`: foreground dispatch, timer flags, LED/Log.
- `ra6m3_isp_runtime.c`: roles, framing and pending actions.
- `ra6m3_i2c.c` / `ra6m3_uart.c`: data bus adapters.
- `ra6m3_image.c` / `ra6m3_flash.c`: image and Boot Flash backend.
- Boot is silent by default. App/Transfer SCI7 Log is independent of the data interface.

[Results and reports](tool-guides.html#tool-links).

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
