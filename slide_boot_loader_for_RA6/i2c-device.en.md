[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# I2C Bootloader and protocol format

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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/i2c-device.html) · [RH850](../slide_boot_loader_for_RH850/i2c-device.html) · [RA6](../slide_boot_loader_for_RA6/i2c-device.html) · [U5L](../slide_boot_loader_for_U5L/i2c-device.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

[Step-by-step integration and interface differences](project-integration.html#porting-profile-ra6m3-i2c) · [App return to Boot implementation](app-development.html#enter-profile-ra6m3-i2c)

- [Projects and wiring](#upgrade-ra6m3-i2c)
- [Boot Flash reserve and usage](#boot-flash-usage-ra6m3-i2c)
- [Communication settings](#i2c-settings)
- [Boot receive and reply mechanism](#i2c-boot-flow)
- [Protocol Format](#i2c-protocol)
- [Errors, completion and source mapping](#i2c-completion)

<a id="upgrade-ra6m3-i2c"></a>

## Projects and wiring

| EVM／MCU | Interface | Project | Wiring | Experiments |
| --- | --- | --- | --- | --- |
| EK-RA6M3 v1<br>R7FA6M3AH3CFC | IIC2 | [Transfer／Boot／App](examples.html#project-catalog) | [EVM connectors](serial-device.html#ra6m3-evm-wiring) | [I2C](experiments.html#ra6m3-i2c-update-measurements) |

<a id="boot-flash-usage-ra6m3-i2c"></a>

## Boot Flash reserve and usage

| Item | Value |
| --- | --- |
| Boot Flash usage | Allocated sections: `17,726` bytes<br>Address span: `18,542` / `65,536` bytes<br>Contiguous tail: `46,994` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |

<a id="i2c-settings"></a>

## Communication settings

Default: 100 kHz, 7-bit address `0x20`. This is an example configuration. Align `configuration.xml`, `isp_project_config.h` and paired images after changes, then compare live INFO/metadata.

[IDE and build](serial-device.html#guide-serial-device-2) · [Tool operation](tool-guides.html#tool-links).

<a id="i2c-boot-flow"></a>

## Boot receive and reply mechanism

- A STOP boundary forms one complete request candidate. Trailing bytes reject the request.
- The reply window remains 111 bytes. The Driver reserves two additional FF look-ahead bytes to preserve FSP prefetch accounting.
- The ISR wrapper captures NACK/STOP before FSP clears flags.
- Exactly 111 read bytes, master NACK and STOP must agree before reply completion.
- Preloading, short reads, restart, unread replies and expiry do not trigger a pending reset.


<div class="flow-start"></div>

### RA6M3 IIC2 STOP and reply completion

```mermaid
flowchart TD
    accTitle: RA6M3 IIC2 STOP and reply completion
    accDescr: IIC2 latches a STOP-delimited request for foreground decoding. Driver preload is not completion; only a full 111-byte read with master NACK and STOP permits a pending reset.
A[IIC2 RX events] --> B[Latch complete STOP candidate]
    B --> C[Foreground frame validation and dispatch]
    C --> D[Snapshot encoded reply]
    D --> E[Driver preload with two FF look-ahead bytes]
    E --> F{111 wire bytes, master NACK and STOP?}
    F -->|Yes| G[Confirm reply completion]
    F -->|No| H[Short or abandoned reply cancels pending reset]
```

[Complete Flash update flow](architecture.html#ra6m3-update-flow) · [App ENTER flow](app-development.html#app-enter-boot).

<a id="i2c-protocol"></a>

## Protocol Format

The [RL78 shared source](../slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) owns the complete format. RA6M3 retains command numbers, payload definitions and CRC contracts.

[Status and error definitions](/slide_boot_loader_for_RL78/serial-protocol.html#serial-status-codes).

<a id="i2c-completion"></a>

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
