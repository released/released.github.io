[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# UART Bootloader and protocol format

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/uart-device.html) · [RH850](../slide_boot_loader_for_RH850/uart-device.html) · [RA6](../slide_boot_loader_for_RA6/uart-device.html) · [U5L](../slide_boot_loader_for_U5L/uart-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[Step-by-step integration and interface differences](project-integration.html#porting-profile-ra6m3-uart) · [App return to Boot implementation](app-development.html#enter-profile-ra6m3-uart)

- [Projects and wiring](#upgrade-ra6m3-uart)
- [Boot Flash reserve and usage](#boot-flash-usage-ra6m3-uart)
- [Communication settings](#uart-settings)
- [Boot receive and reply mechanism](#uart-boot-flow)
- [Protocol Format](#uart-protocol)
- [Errors, completion and source mapping](#uart-completion)

<a id="upgrade-ra6m3-uart"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | SCI8 | [Transfer／Boot／App](examples.html#project-catalog) | [EVM connectors](serial-device.html#ra6m3-evm-wiring) | [UART](experiments.html#ra6m3-uart-update-measurements) |

<a id="boot-flash-usage-ra6m3-uart"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `15,886` bytes<br>Address span: `16,702` / `65,536` bytes<br>Contiguous tail: `48,834` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |

<a id="uart-settings"></a>

## Communication settings

Default: 115200 baud, 8-N-1. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](serial-device.html#guide-serial-device-2) · [Tool operation](tool-guides.html#tool-links).

<a id="uart-boot-flow"></a>

## Boot receive and reply mechanism

- RX ISR only enqueues into a bounded ring. A full queue drops the newest byte and records it.
- Foreground handles framing, CRC, commands and replies.
- TX_DATA_EMPTY is not completion; pending actions wait for TX_COMPLETE.
- TX has a finite deadline and failure latch, without automatic Flash-command replay.
- App/Transfer can expose read-only UART diagnostics, separating Device lifetime values from Bridge deltas.


<div class="flow-start"></div>

### RA6M3 SCI8 framed ISP

```mermaid
flowchart TD
    accTitle: RA6M3 SCI8 framed ISP
    accDescr: RX interrupts enqueue bounded binary data. Foreground validates complete frames and CRC, dispatches commands and confirms TX_COMPLETE before consuming a pending reset. Overflow and failed TX remain observable.
A[SCI8 RX IRQ] --> B[Bounded RX ring]
    B --> C[Foreground complete-frame CRC check]
    C --> D{Request valid?}
    D -->|No| E[Reject or record RX error]
    D -->|Yes| F[Dispatch and encode reply]
    F --> G{Physical TX_COMPLETE?}
    G -->|Yes| H[Release pending action]
    G -->|Failure or deadline| I[Latch TX failure, cancel pending reset]
```

[Complete Flash update flow](architecture.html#ra6m3-update-flow) · [App ENTER flow](app-development.html#app-enter-boot).

<a id="uart-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/uart-device.html#uart-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="uart-completion"></a>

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
