[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader architecture

Boot/App/Host responsibilities, startup validation, update workflow, and RAM handoff.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

| Chapter / specification | This page | Corresponding section |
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
- The Tool's completion criteria are owned by [update confirmation and reports](/slide_simple_renesas_isp_tool/update-results.html#app-restart-confirmation).


<a id="boot-app-handoff"></a>

## Startup, update, and handoff

The diagram summarizes shared update principles. See the [selected interface program](#enter-profile-f13-can) for actual F13 CAN reply and reset conditions.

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

<!-- APP_ENTER_MECHANISM_BEGIN -->
<a id="app-enter-boot"></a>

[Actual App return programs by MCU/interface](#profile-enter-paths)

## App-to-Boot return mechanism

The installed App retains an ISP command service to respond to the Tool's **Enter Boot** action. App and its paired Boot implement this mechanism together.

1. The App foreground loop keeps processing data-interface packets and returns INFO and installed-image data.
2. The Tool sends ENTER. App validates and replies to the request, leaving the return-to-Boot action pending.
3. See [interface programs](#profile-enter-paths) for actual reply/return conditions. UART uses complete transmission; I2C uses the complete READY reply and final NACK/STOP. The F13 CAN transmission result does not gate reset, as described in its interface entry.
4. App writes the return request to reserved RAM, then requests an MCU reset. This step does not erase or program App Flash.
5. Boot startup reads and consumes the return request, validates the installed image and remains in the update service as requested.
6. The Tool confirms that the same target is in Boot and checks the communication and image contracts before enabling updates.

### Integration points and platform conditions

- In `custom_func.c`, `hardware_init()` and `loop()` retain initialization and foreground services for the selected interface.
- Each project's `boot_app_handoff.h` defines reserved RAM and return requests. Linker, startup, stack and data-clearing ranges must share that contract.
- F13, F24, G16 and G22 use project-specific reserved addresses and startup adapter implementations. See [flows by model and interface](#model-boot-flows).
- CAN/CAN FD control commands and serial packets have separate definitions in the [packet index](protocols.html). Reply completion uses the selected interface implementation.
- UART/I2C/Xmodem reply failure, expiry or abandonment cancels the pending return action.
- UART0 z/Z requests a normal reset without creating an ENTER stay request. Standalone Transfer is also outside the paired App return flow.
- For an unconfirmed ENTER reply, the Tool preserves the original error and uses bounded read-only queries to confirm state. It does not automatically resend ENTER or erase/program commands. See [operation and confirmation conditions](/slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update).

[RH850 implementation](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) · [RA6M3 implementation](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot)
<!-- APP_ENTER_SOURCE_BINDINGS_BEGIN -->
### Actual retention points in UART App

This table covers each part's UART App. Every local `custom_func.c` retains service implementation/state, not only call names. Other interfaces use their own complete-reply conditions rather than applying UART completion checks to I2C or CAN.

| Model | App initialization/foreground service | Return after reply completion |
| --- | --- | --- |
| F13 | `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` calls `IspRuntimePoll()` | After successful `IspUartSend`, ENTER writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>Then calls `IspBoardReset()` |
| F24 | `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` calls `IspRuntimePoll()` | After successful `IspUartSend`, ENTER writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>Then calls `IspBoardReset()` |
| G16 | `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` calls `IspRuntimePoll()` | After successful `IspUartSend`, ENTER writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>Then calls `IspBoardReset()` |
| G22 | `IspBoardInit()`, `IspRuntimeInit(ISP_MODE_APP)`<br>`loop()` calls `IspRuntimePoll()` | After successful `IspUartSend`, ENTER writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE`<br>Then calls `IspBoardReset()` |

Boot `hardware_init()` reads the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12`, clears the one-shot request and decides whether to stay based on the image/request. Use the selected project's retained RAM header rather than copying addresses between parts.

Removing foreground service, blocking `loop()`, overwriting retained RAM or omitting reply-completion gates changes return behavior. [Integration steps and checkpoints](project-integration.html#project-integration-walkthrough) identify the retained pieces when adding application functions.


<!-- APP_ENTER_SOURCE_BINDINGS_END -->
<!-- APP_ENTER_MECHANISM_END -->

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

<a id="boot-flash-usage"></a>

## Boot Flash usage

- Figures come from each project's DefaultBuild linker map or Debug ELF load sections.
- Address span includes gaps and alignment from Boot start to its final used address.
- Contiguous tail is reserved space minus address span.
- Flash initializers for RAM execution are included. BSS and monitor / option regions outside Boot are excluded.
- HEX text length and partition-filling bytes do not represent code usage.
- Compiler and build options can change these figures. Existing project budget guards still apply.

Unit: bytes. [Build-source identities](data/boot_flash_usage.json).

| Model / interface | Boot reserve | Allocated sections | Address span | Contiguous tail |
| --- | ---: | ---: | ---: | ---: |
| F13 / CAN | `8,192` | `7,310` | `7,386` | `806` |
| F13 / UART | `8,192` | `6,761` | `6,836` | `1,356` |
| F13 / I2C | `8,192` | `7,146` | `7,222` | `970` |
| F13 / Xmodem | `8,192` | `7,257` | `7,332` | `860` |
| F24 / CAN | `8,192` | `7,609` | `7,674` | `518` |
| F24 / CAN FD | `8,192` | `7,570` | `7,636` | `556` |
| F24 / UART | `8,192` | `7,051` | `7,116` | `1,076` |
| F24 / I2C | `8,192` | `7,459` | `7,524` | `668` |
| F24 / Xmodem | `8,192` | `7,547` | `7,612` | `580` |
| G16 / UART | `8,192` | `6,854` | `6,918` | `1,274` |
| G16 / I2C | `8,192` | `6,530` | `6,594` | `1,598` |
| G16 / Xmodem | `8,192` | `7,342` | `7,406` | `786` |
| G22 / UART | `8,192` | `7,203` | `7,267` | `925` |
| G22 / I2C | `8,192` | `6,885` | `6,949` | `1,243` |
| G22 / Xmodem | `8,192` | `7,602` | `7,667` | `525` |
<!-- MODEL_BOOT_FLOWS_END -->


<!-- PROFILE_ENTER_PATHS_BEGIN -->
<a id="profile-enter-paths"></a>

### App return programs by MCU and interface

The entries below identify actual App foreground service, reply conditions and the paired Boot consumer. Retain them with their parser, driver, timer, metadata, IRQ and retained RAM contract.

The current F13 CAN ENTER path attempts a reply but does not use the `CAN_AppTransmit()` result to decide whether to reset. Its transmission-failure behavior does not carry the successful-reply gating guarantee of other projects. Tool still needs a live Boot-state check.

<a id="enter-profile-f13-can"></a>

#### RL78/F13 / CAN

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F13_Boot_loader_CAN_app` |
| Initialization and foreground service | `hardware_init()`：`CAN_AppInit()`<br>`loop()`：`CAN_BootRequestProcess()` |
| Reply/action condition | `CAN_BootRequestProcess()` attempts `CAN_AppTransmit()` then calls `request_bootloader_update()`<br>The current code ignores the transmission result rather than gating reset on success |
| Request, reset and Boot consumer | `request_bootloader_update()` → `reset_to_bootloader` → `RL78_soft_reset(1)`<br>Boot `condition_check()` reads and clears the request at `0xFF700` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f13-can)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f13-uart"></a>

#### RL78/F13 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F13_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | The ENTER action runs only after successful `IspUartSend()` |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f13-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f13-i2c"></a>

#### RL78/F13 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F13_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | `IspI2cReplyComplete()` authorizes `perform_action()`<br>`IspI2cReplyIdle()` clears pending action when the reply is abandoned |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f13-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f13-xmodem"></a>

#### RL78/F13 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F13_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | framed ENTER requires successful `IspUartSend()`<br>Keep `IspXmodemPoll()`/`IspXmodemFeed()` and `IspXmodemAbort()` on control-transmission failure |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f13-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f24-can"></a>

#### RL78/F24 / CAN

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F24_Boot_loader_CAN_app` |
| Initialization and foreground service | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()` |
| Reply/action condition | `process_control()` returns only after successful `Device_CanSend()` and zero reply status |
| Request, reset and Boot consumer | `Device_RequestBoot()` writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE` and resets<br>Boot `hardware_init()` reads and clears `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f24-can)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f24-can-fd"></a>

#### RL78/F24 / CAN FD

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F24_Boot_loader_CAN_FD_app` |
| Initialization and foreground service | `hardware_init()`：`Device_BoardInit()`、`Device_CanInit()`<br>`loop()`：`process_control()` |
| Reply/action condition | `process_control()` returns only after successful `Device_CanSend()` and zero reply status |
| Request, reset and Boot consumer | `Device_RequestBoot()` writes `BOOT_APP_RESET_TO_BOOT_SIGNATURE` and resets<br>Boot `hardware_init()` reads and clears `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f24-can-fd)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f24-uart"></a>

#### RL78/F24 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F24_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | The ENTER action runs only after successful `IspUartSend()` |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f24-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f24-i2c"></a>

#### RL78/F24 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F24_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | `IspI2cReplyComplete()` authorizes `perform_action()`<br>`IspI2cReplyIdle()` clears pending action when the reply is abandoned |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f24-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-f24-xmodem"></a>

#### RL78/F24 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_F24_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | framed ENTER requires successful `IspUartSend()`<br>Keep `IspXmodemPoll()`/`IspXmodemFeed()` and `IspXmodemAbort()` on control-transmission failure |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-f24-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g16-uart"></a>

#### RL78/G16 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G16_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | The ENTER action runs only after successful `IspUartSend()` |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g16-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g16-i2c"></a>

#### RL78/G16 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G16_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | `IspI2cReplyComplete()` authorizes `perform_action()`<br>`IspI2cReplyIdle()` clears pending action when the reply is abandoned |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g16-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g16-xmodem"></a>

#### RL78/G16 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G16_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | framed ENTER requires successful `IspUartSend()`<br>Keep `IspXmodemPoll()`/`IspXmodemFeed()` and `IspXmodemAbort()` on control-transmission failure |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g16-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g22-uart"></a>

#### RL78/G22 / UART

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G22_ISP_Boot_loader_UART_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | The ENTER action runs only after successful `IspUartSend()` |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g22-uart)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g22-i2c"></a>

#### RL78/G22 / I2C

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G22_ISP_Boot_loader_I2C_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | `IspI2cReplyComplete()` authorizes `perform_action()`<br>`IspI2cReplyIdle()` clears pending action when the reply is abandoned |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g22-i2c)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<a id="enter-profile-g22-xmodem"></a>

#### RL78/G22 / Xmodem

| Retention point | Actual program and condition |
| --- | --- |
| App project | `RL78_G22_ISP_Boot_loader_Xmodem_app` |
| Initialization and foreground service | `hardware_init()`：`IspBoardInit()`、`IspRuntimeInit(ISP_MODE_APP)`<br>`loop()`：`IspRuntimePoll()` |
| Reply/action condition | framed ENTER requires successful `IspUartSend()`<br>Keep `IspXmodemPoll()`/`IspXmodemFeed()` and `IspXmodemAbort()` on control-transmission failure |
| Request, reset and Boot consumer | `BOOT_APP_RESET_TO_BOOT_SIGNATURE` → `IspBoardReset()`<br>Boot `hardware_init()` consumes the marker at `BOOT_APP_SHARED_RAM_ADDRESS + 12` |
| Integration and checks | [Interface projects, partition and operations](project-integration.html#porting-profile-g22-xmodem)<br>Check INFO → ENTER → Boot INFO before enabling updates |

<!-- PROFILE_ENTER_PATHS_END -->

---

[Guide home](index.html) · [Next: ISP packet format index](protocols.html)
