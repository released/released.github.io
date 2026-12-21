<a id="article_top"></a>

# App Metadata and IRQ

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App is running:** [Enter Boot mechanism and App integration requirements](app-development.html#app-enter-boot)

<details>
<summary>Porting, partitions and result lookup</summary>

| Reading task | Direct entry |
| --- | --- |
| Integrate an application | [From project selection to the first update](project-integration.html#project-integration-walkthrough) |
| Resize the Boot partition | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| Flash / IDE with a custom protocol | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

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

<a id="app-settings"></a>

## Image and vector layout

Boot reserves `0x00000000..0x00007FFF`. App starts at `0x00008000`, and the current update range ends at `0x001FFFFF`. The remaining physical Flash is outside this update contract.

- App offset `0x100..0x1FF` holds complete 256-byte Metadata: the first 128 bytes form the core, and the remaining 128 bytes stay `FF`.

- App offset `0x200` holds the U5V1 descriptor, `0x800` holds the 213-entry vector table, and code begins at `0x1000`.

- The final four bytes hold CRC32. Its coverage includes the image prefix, Metadata, descriptor, vectors, code and padding, excluding the trailing CRC32 itself.

<a id="app-enter-boot"></a>

## How App returns to Boot

1. `hardware_init()` initializes the update interface, and `loop()` polls packet services. Enter Boot cannot work if these services are removed while retaining only application logic.

2. A valid ENTER command produces a reply. UART and CAN wait for successful transmission; I2C waits for the complete reply read and STOP before permitting reset.

3. `Device_RequestReset(U5L_RESET_ENTER_BOOT)` writes the four RRAM request words and complements, then performs a software reset. Boot accepts a request only when reset-source and integrity conditions match.

4. Boot clears the consumed request. Uninitialized ECC-protected RRAM is not read directly; initialization touches only the four reserved words.


<a id="enter-profile-u5l4-can"></a>

### CAN App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](project-integration.html#porting-profile-u5l4-can)

<a id="enter-profile-u5l4-can-fd"></a>

### CAN FD App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`

`hardware_init()` / `loop()` → `Device_CanInit()` → `Device_CanRead()` → `Device_CanSend()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](project-integration.html#porting-profile-u5l4-can-fd)

<a id="enter-profile-u5l4-i2c"></a>

### I2C App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_I2cReplyComplete()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](project-integration.html#porting-profile-u5l4-i2c)

<a id="enter-profile-u5l4-uart"></a>

### UART App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](project-integration.html#porting-profile-u5l4-uart)

<a id="enter-profile-u5l4-xmodem"></a>

### Xmodem App → Boot

`Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`

`hardware_init()` / `loop()` → `IspDeviceInit()` → `protocol_poll()` → `Device_UartSend()` → `perform_action()` → `IspXmodemFeed()` → `stream_send()` → `Device_RequestReset(U5L_RESET_ENTER_BOOT)`

`Device_BootRequest()` / `drv_handoff.c` / U5V1

[Integration](project-integration.html#porting-profile-u5l4-xmodem)

<!-- PROFILE_ENTER_PATHS_END -->

## App version selection

Enable exactly one of `ENABLE_APP_VER_101`／`ENABLE_APP_VER_102` in `src/config/user_def.h`; the image version and Log label change together. The timer ISR counts the LED period and foreground flag handling services it.

---

[U5L Bootloader](index.html)
