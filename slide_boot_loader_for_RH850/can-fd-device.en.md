[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# CAN FD Bootloader and engineering

- CAN FD configuration, reception, and update contracts.
- Direct entry points for each MCU project.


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

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/can-fd-device.html) · [RH850](../slide_boot_loader_for_RH850/can-fd-device.html) · [RA6 (scope and shared protocol)](../slide_boot_loader_for_RA6/can-fd-device.html) · [U5L](../slide_boot_loader_for_U5L/can-fd-device.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| MCU CAN FD device project settings | [Read](#guide-can-device-5) | [RL78](../slide_boot_loader_for_RL78/can-fd-device.html#guide-can-device-5) |
| Configuration source | [Read](#guide-can-device-6) | [RL78](../slide_boot_loader_for_RL78/can-fd-device.html#guide-can-device-6) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- DEVICE_UPGRADE_PATHS_BEGIN -->
## MCU project and experiment index

- Project settings and board records are listed separately.
- Each entry links directly to its subject.


| MCU/part number | Project settings | Experiment data |
| --- | --- | --- |
| RH850／R7F701684 | [Matching projects and configuration](#upgrade-rh850-can-fd) | [Board records and limits](experiments.html#rh850-can-fd-update-measurements) |


<!-- DEVICE_UPGRADE_PATHS_END -->

<a id="can-fd-device-engineering"></a>
<a id="guide-can-device-5"></a>

## MCU CAN FD device project settings

<a id="guide-can-device-6"></a>

### Configuration source

| Item | FD project configuration | Source to edit |
| --- | --- | --- |
| Mode／BRS | FD+BRS，control8bytes／raw64bytes | FD project `RH850_CAN_FD`, `can_boot_config.h` and adapter |
| Clock／timing | CAN40MHz，nominal500K／data2M | `hal/can/can_config.c` and `rs_canfd.h` timing preset |
| IDs | control700h／reply701h，raw720h | CAN configuration header and per-port exact filters |
| RX | Each enabled port has a 16-depth FIFO and CPU queue | `can_port_config.h` and CAN service |
| IRQ | Shared RX EIINT23<br>tick84 | SC / project table and ISR |
| Image | format6、256-byte Metadata、64KiB Boot、R8V1 IRQ ABI | Neutral image configuration and actual post-build guards |

### Flash and builds

- FD retains this project's 256-byte Flash page and FCL RAM chain.
- Full mapping, outputs and build commands are maintained in [Porting and Flash](https://released.github.io/slide_boot_loader_for_RH850/porting.html) and [App build](https://released.github.io/slide_boot_loader_for_RH850/app-development.html#rh850-build-products).


<!-- RH850_PAGE_BEGIN -->
<a id="rh850-can-page-flow"></a>

<a id="guide-can-device-8"></a>

### Update blocks and Flash handoff

<a id="rh850-can-block-write"></a>

#### CAN blocks and Flash page

The Tool completes BIN / live contract comparisons, metadata staging / seal and START before sending BEGIN / raw data / COMMIT in order.
Each COMMIT is handled as follows.

```mermaid
flowchart TD
    C{"Block complete, CRC and metadata match?"}
    C -- No --> X["Reply with error; reject the block"]
    C -- Yes --> D{"Identical replay of the last block?"}
    D -- Yes --> ACK["ACK: session has accepted data"]
    D -- No --> E["First block of erase region: erase 32KiB"]
    E --> P["Merge 64-byte block into RAM page"]
    P --> W{"page full or image end?"}
    W -- No --> ACK
    W -- Yes --> F["Write 256 bytes at once; pad tail with FF"]
    F --> ACK
```

- CAN Classical raw ID is `0x720..0x727`, with up to 8 bytes per frame.
- CAN FD uses `0x720` / DLC15 / 64 bytes.
- For control frames and byte format, see the [CAN frame reference](https://released.github.io/slide_boot_loader_for_RH850/reference.html#rh850-can-frames).
- Each COMMIT accepts up to 64 bytes.
- ACK means the session has accepted the block; data short of a 256-byte page remains in RAM.
- The RAM cache checks replay of the last block without another erase / write.
- Power loss discards a partially filled RAM page.
- After power returns, full image validation determines whether to remain in Boot or start a valid App. Updates restart from the beginning.


- Erase / write runs through the FCL internal-handler mode RAM chain with IRQ masked.
- The RAM reader temporarily disables VCI data ECC to read possibly blank or interrupted Flash content, then restores the settings.
- PE instruction ECC remains unchanged.
- This checks raw data / CRC, rather than hardware blank check or ECC status.


<!-- RH850_PAGE_END -->
- [CAN FD packet format and Host Link encapsulation](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-wire-format) covers the shared wire contract.
- RH850 Flash page and IRQ configuration still follow this chapter.

<!-- MODEL_DETAILS_BEGIN -->
<a id="upgrade-rh850-can-fd"></a>

### RH850 × CAN FD: project settings

#### Matching projects, wiring, and images

| Item | Settings for this combination |
| --- | --- |
| Device／target | R7F701684／`0x8501` |
| Boot project | `Sample_Project_RH850_S1_Boot_loader_CAN_FD` |
| Boot Flash usage | Allocated sections: `46,704` bytes<br>Address span: `48,252` / `65,536` bytes<br>Contiguous tail: `17,284` bytes<br>[Calculation basis](architecture.html#boot-flash-usage) |
| App project | `Sample_Project_RH850_S1_Boot_loader_CAN_FD_app` |
| Initial installation | The Boot project's `DefaultBuild/boot0000_FFFF.hex`, installed by a programmer<br>Check the MCU and erase range |
| Tool update file | The App project's `DefaultBuild/Sample_Project_RH850_S1_Boot_loader_CAN_FD_app_update.bin`<br>HEX, the combined boot_app image, and a Transfer HEX do not belong in the App update field |
| Flash layout | App starts at `0x10000`, capacity `960 KiB`<br>64 KiB Boot and maximum 960 KiB App<br>Check Flash / debugger reservations against paired projects and programmer settings. |
| Data interface | nominal 500K、data 2M、BRS<br>standard control 0x700／reply 0x701，raw 0x720（64 bytes） |
| RAM handoff | `0xFEDFFFF0..0xFEDFFFFF`<br>Return-to-Boot request: `signature／request／反碼／owner` |

- [Tool CAN FD operation](https://released.github.io/slide_simple_renesas_isp_tool/can-fd.html) covers wiring, Discover, Enter Boot, updating, and outcome confirmation.
- The [Boot receive and validation mechanism](https://released.github.io/slide_boot_loader_for_RH850/can-fd-device.html#can-fd-device-engineering) owns reception, CRC, update commands, and completion replies for this interface.
- [App return to Boot and RAM handoff](https://released.github.io/slide_boot_loader_for_RH850/architecture.html#boot-app-handoff) explains the difference between ENTER and UART0 z/Z<br>The table in this section defines the actual reserved addresses.
- [Experiment data and limits for this combination](https://released.github.io/slide_boot_loader_for_RH850/experiments.html#rh850-can-fd-update-measurements) are presented separately from project settings. Combinations without board records are not inferred to be validated.
- Code entry is `custom_func.c` in each matching project: `hardware_init()`/`loop()`<br>Porting locations are described in [Boot/App porting](https://released.github.io/slide_boot_loader_for_RH850/porting.html).

[Step-by-step integration and interface differences](project-integration.html#porting-profile-rh850-can-fd) · [App return to Boot implementation](architecture.html#enter-profile-rh850-can-fd)
<!-- MODEL_DETAILS_END -->

---

[Previous: CAN Bootloader and engineering](can-device.html) · [Guide home](index.html) · [Next: I2C Bootloader and protocol format](i2c-device.html)
