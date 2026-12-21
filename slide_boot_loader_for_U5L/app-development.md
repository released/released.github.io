<a id="article_top"></a>

# App Metadata 與 IRQ

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

<details>
<summary>移植、分區與結果查找</summary>

| 閱讀目的 | 直接入口 |
| --- | --- |
| 導入自己的應用 | [從選工程到首次更新的移植步驟](project-integration.html#project-integration-walkthrough) |
| 修改 Boot 分區 | [R-Car U5L4](flash-partition.html#boot-partition-resize) |
| 自訂協定的 Flash／IDE | [R-Car U5L4](flash-library-u5l4.html#flash-only-u5l4) |

**依現象查找：**

- [連線／交易錯誤](../slide_simple_renesas_isp_tool/reports-and-recovery.html#tool-error-guidance)
- [Enter Boot 未確認](../slide_simple_renesas_isp_tool/serial-app-update.html#serial-app-update)
- [更新後 Warning](../slide_simple_renesas_isp_tool/update-results.html#update-completion)

</details>
<!-- GUIDE_ENTRY_HINTS_END -->

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/app-development.html) · [RH850](../slide_boot_loader_for_RH850/app-development.html) · [RA6](../slide_boot_loader_for_RA6/app-development.html) · [U5L](../slide_boot_loader_for_U5L/app-development.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

<a id="app-settings"></a>

## 映像與向量配置

Boot 保留 `0x00000000..0x00007FFF`。App 起點為 `0x00008000`，目前更新範圍止於 `0x001FFFFF`。實體 Flash 的其餘範圍不納入此更新契約。

- App offset `0x100..0x1FF` 為完整 256-byte Metadata，前 128 bytes 為 core，後 128 bytes 保持 `FF`。

- App offset `0x200` 為 U5V1 描述子，`0x800` 為 213-entry 向量表，程式從 `0x1000` 開始。

- 尾端四 bytes 為 CRC32，計算範圍包含映像前綴、Metadata、描述子、向量、程式與 padding，排除尾端 CRC32 本身。

<a id="app-enter-boot"></a>

## App 為何可以返回 Boot

1. `hardware_init()` 初始化更新介面，`loop()` 持續輪詢封包服務。只保留應用邏輯而移除這些服務時，Enter Boot 無法運作。

2. 有效 ENTER 命令產生回覆。UART 及 CAN 等待成功傳送完成，I2C 等待完整讀回及 STOP，才允許重設。

3. `Device_RequestReset(U5L_RESET_ENTER_BOOT)` 寫入 RRAM 四字請求與反碼，執行軟體重設。Boot 只接受符合重設來源與完整性條件的請求。

4. Boot 清除已消耗的請求。ECC 尚未初始化的 RRAM 不直接讀取，初始化僅觸及保留的四字範圍。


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

## App 版本切換

`src/config/user_def.h` 的 `ENABLE_APP_VER_101`／`ENABLE_APP_VER_102` 僅啟用一組，對應版本與 Log label 一起切換。LED 週期由 timer ISR 計數、前景旗標服務。

---

[U5L Bootloader](index.html)
