<a id="article_top"></a>

# Bootloader architecture

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

## System responsibilities

Use the F24 bridge and ISP Tool to update the App over the selected peripheral. Boot／App each have an independent e² studio project.

- The PC uses USB UART to connect to F24; F24 connects to U5L4 over the selected CAN／CAN FD／I2C／UART／Xmodem interface.

- The App layer keeps `hardware_init()`／`loop()` in `custom_func.c`. Packet handling and state machines belong to Middleware; peripheral and Flash access belong to Driver.

```mermaid
flowchart TD
 PC[ISP Tool] --> Host[F24 bridge]
 Host --> Boot[U5L Boot]
 Boot --> Check{Metadata / vectors / CRC32 valid?}
 Check -->|Yes| App[U5L App]
 Check -->|No| Recovery[Stay in Boot recovery]
 App -->|ENTER reply completed, retained request, reset| Boot
```

<a id="boot-flow-u5l4-can"></a>
<a id="boot-flow-u5l4-can-fd"></a>
<a id="boot-flow-u5l4-i2c"></a>
<a id="boot-flow-u5l4-uart"></a>
<a id="boot-flow-u5l4-xmodem"></a>
<a id="boot-flow"></a>

## Startup and update flow

1. Boot runs first and initializes the RRAM request words, board settings, 1ms timer and data interface.

2. Validate the installed App: complete Metadata, image bounds, U5V1 descriptor, complete vector table and trailing CRC32.

3. Normal startup with a valid App provides a `500ms` connection window. A valid handshake extends residence; noise and invalid packets do not.

4. Entry through Enter Boot uses a `30s` session idle limit. The update idle limit is `5s`; expiration discards RAM staging and revalidates the App.

5. A successful update requires END／EOT validation and complete reply transmission before recording update completion and resetting. Boot validates again before handing off to App.

## Differences from other families

- Cortex-M33 uses MSP, a Thumb reset entry and VTOR. U5V1 is not interchangeable with RH850 EBASE／INTBP or the RL78 dispatch table.

- RFD28F runs the Flash busy path in RAM and also handles ECC, read mode, caches and physical erase ranges.

<a id="boot-flash-usage"></a>

## Boot Flash usage

| Model / interface | Boot reserve | Allocated sections | Address span | Contiguous tail |
| --- | ---: | ---: | ---: | ---: |
| U5L4 / UART | `32,768` | `21,744` | `21,744` | `11,024` |
| U5L4 / I2C | `32,768` | `22,904` | `22,904` | `9,864` |
| U5L4 / Xmodem | `32,768` | `22,416` | `22,416` | `10,352` |
| U5L4 / CAN | `32,768` | `28,576` | `28,576` | `4,192` |
| U5L4 / CAN FD | `32,768` | `28,568` | `28,568` | `4,200` |

Sizes come from the actual image and map of each project. Reserved capacity and actual occupancy are listed separately.

---

[U5L Bootloader](index.html)
