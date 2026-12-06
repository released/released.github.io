[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# CAN FD 範圍與共用協定

<!-- GUIDE_ENTRY_HINTS_BEGIN -->
**App 已在執行時：** [Enter Boot 為何有效、App 要保留哪些程式](app-development.html#app-enter-boot)

**導入自己的應用：** [從選工程到首次更新的移植步驟](porting.html#project-integration-walkthrough)

**依 MCU 查分區修改範例：** [RA6M3](porting.html#boot-partition-resize)
<!-- GUIDE_ENTRY_HINTS_END -->

- [RA6M3 範例範圍](#interface-scope)

<a id="interface-scope"></a>

## RA6M3 範例範圍

此套 RA6M3 工程目前提供 I2C、UART、Xmodem 的 Transfer／Boot／App，未提供 CAN FD 範例。此狀態描述工程範圍，不推定其他 RA MCU 或 EVM 的硬體能力。

- [共用 CAN FD 工程與格式](../slide_boot_loader_for_RL78/can-fd-device.html)。
- [RH850 CAN FD 對照](../slide_boot_loader_for_RH850/can-fd-device.html)。
- [RA6M3 可用工程索引](examples.html)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
