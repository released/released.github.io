[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader architecture

Boot/App/Host responsibilities, startup validation, update workflow, and RAM handoff.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and platform comparison</summary>

| Chapter / specification | This page | Other platform |
| --- | --- | --- |
| Boot, App, and Host responsibilities | [Read](#boot-architecture) | [RH850](../slide_boot_loader_for_RH850/architecture.html#boot-architecture) |
| Startup, update, and handoff | [Read](#boot-app-handoff) | [RH850](../slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="boot-architecture"></a>

## Boot, App, and Host responsibilities

| Component | Responsibility | Configuration and mechanism |
| --- | --- | --- |
| PC Tool | Read the BIN, check the live device, schedule updates, confirm outcomes, and generate reports | [Tool operation](https://released.github.io/slide_simple_renesas_isp_tool/) |
| MCU Host／bridge | Carry Host Link, forward data over the selected interface, and report bus outcomes | [Host engineering](https://released.github.io/slide_simple_renesas_isp_tool/host-firmware.html) |
| Device Boot | Validate the image, manage the App partition and update state, and hand off only after entry/IRQ/CRC checks pass | [Interface mechanisms](index.html#boot-interfaces)/[Flash and porting](porting.html) |
| Device App | Run foreground work, reply with identity and supported queries, and accept requests to return to the Boot | [Metadata／IRQ](app-development.html) |

- Successful Host transport does not establish successful Device Flash validation.
- A valid complete-image CRC also does not establish that the App finished initialization.
- The Tool's completion criteria are owned by [update confirmation and reports](https://released.github.io/slide_simple_renesas_isp_tool/status-and-reports.html#app-restart-confirmation).


<a id="boot-app-handoff"></a>

## Startup, update, and handoff

```mermaid
flowchart TD
    accTitle: Boot, App, and Host update lifecycle
    accDescr: After reset, the Boot validates the App. When an update is needed, it receives and validates the image and restarts after a complete reply. The App's ENTER request uses reserved RAM to return to the Boot. UART0 z is an independent normal reset.
    RESET[Reset] --> BOOT[Boot initialization and handoff-data read]
    BOOT --> CHECK{Valid App image and no stay request?}
    CHECK -->|Yes| APP[Hand off to the App/initialization and foreground work]
    CHECK -->|No| WAIT[Boot waits for an update]
    WAIT --> META[Validate the Metadata/START contract]
    META --> WRITE[Receive in order/check blocks/write the App range]
    WRITE --> END{Complete image, CRC, entry, and IRQ valid?}
    END -->|No| WAIT
    END -->|Yes| REPLY[Allow restart only after the complete reply]
    REPLY --> RESET
    APP --> ENTER{Valid ENTER and complete reply?}
    ENTER -->|Yes| MARK[Write the return-to-Boot request]
    MARK --> RESET
    APP --> Z[UART0 z/Z: normal reset when the bus is idle]
    Z --> RESET
```

- **The RAM handoff is part of the startup contract.** Linker reservation, stack, BSS/data, and ECC initialization must agree<br>Each MCU project table specifies the reserved addresses and request fields.
- ENTER and UART0 z/Z respectively mean a request to stay in the Boot and a normal MCU reset<br>Each interface chapter defines the protocol command values and complete-reply conditions.
- A cold power-on cannot assume a valid RAM marker<br>The Boot must still validate the Flash image. Normal update records do not automatically cover cold startup, power loss, or fault recovery.
- The specific editing locations for interrupt entry, Metadata, and the Flash backend are in [App configuration](app-development.html), [per-byte decode](reference.html), and [porting](porting.html).

- The [RL78 and RH850 platform differences](../slide_boot_loader_for_RH850/architecture.html#platform-differences) compare Flash, IRQ, RAM/ECC, and peripherals in one location.
- The [packet index](protocols.html) groups content by communication layer and interface.

<!-- MODEL_BOOT_FLOWS_BEGIN -->
<a id="model-boot-flows"></a>

## Model-specific Boot flows

- The lifecycle is shared.
- Startup order, stay conditions and the CPU handoff remain project-specific.

| Model / interface | Startup | Stay / return | App handoff |
| --- | --- | --- | --- |
| <a id="boot-flow-f13-can"></a>F13 / CAN | Initialize clocks and CAN peripherals; read and consume the return request.<br>Startup checks Metadata and image CRC. | A return request or invalid App keeps Boot resident.<br>Update waiting enables timeout only with a valid installed App. | Close FSL when needed and hand off the App table through the existing Boot adapter.<br>Keep IRQ owner and no-init RAM contracts paired. |
| <a id="boot-flow-f13-uart"></a>F13 / UART | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-f13-i2c"></a>F13 / I2C | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-f13-xmodem"></a>F13 / Xmodem | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-f24-can"></a>F24 / CAN | Initialize the Device board, then check Metadata, CRC and the App table. | Start directly only with a valid App, no return request and P137 high.<br>Distinguish update requests from hardware stay conditions. | Device_Jump performs handoff.<br>Successful END resets before revalidation.<br>Failure or an invalid image retains recovery state. |
| <a id="boot-flow-f24-can-fd"></a>F24 / CAN FD | Initialize the Device board, then check Metadata, CRC and the App table. | Start directly only with a valid App, no return request and P137 high.<br>Distinguish update requests from hardware stay conditions. | Device_Jump performs handoff.<br>Successful END resets before revalidation.<br>Failure or an invalid image retains recovery state. |
| <a id="boot-flow-f24-uart"></a>F24 / UART | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>F24 uses Device_Jump directly. |
| <a id="boot-flow-f24-i2c"></a>F24 / I2C | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>F24 uses Device_Jump directly. |
| <a id="boot-flow-f24-xmodem"></a>F24 / Xmodem | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>F24 uses Device_Jump directly. |
| <a id="boot-flow-g16-uart"></a>G16 / UART | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-g16-i2c"></a>G16 / I2C | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-g16-xmodem"></a>G16 / Xmodem | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-g22-uart"></a>G22 / UART | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-g22-i2c"></a>G22 / I2C | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |
| <a id="boot-flow-g22-xmodem"></a>G22 / Xmodem | Consume the return marker, initialize the board, then check Metadata, CRC and the App table. | Start a valid App when no return request is present.<br>After ENTER, exit only when not active, the idle timeout expires and the App is valid. | Stop the data interface and timer before switching the IRQ owner.<br>Clear boot-running state and return to the startup adapter's App branch. |

Source entry: each project's `custom_func.c` (`src/custom_func.c` on RA6M3), startup adapter and local handoff/Flash modules. Transfer never enters this Boot/App path.

<!-- MODEL_BOOT_FLOWS_END -->

---

[Guide home](index.html) · [Next: ISP packet format index](protocols.html)
