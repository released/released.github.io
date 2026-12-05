[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# RA6 Bootloader

- [使用的 EVM 與範圍](#ra6-evm)
- [依閱讀目的進入](#reader-tasks)
- [依介面選擇](#boot-interfaces)

<a id="ra6-evm"></a>

## 使用的 EVM 與範圍

使用的 EVM：**Renesas EK-RA6M3 v1**。MCU：**R7FA6M3AH3CFC，LQFP176**。

- RA6M3 Device 範例使用 e² studio 與 FSP 6.7.0。
- UART、I2C、Xmodem 各有獨立 Transfer／Boot／App 工程。
- [EVM 接線、電壓與短路帽](serial-device.html#ra6m3-evm-wiring)。
- [工程、實板驗證與量測範圍](experiments.html#experiment-scope)。

<a id="reader-tasks"></a>

## 依閱讀目的進入

| 閱讀目的 | 直接入口 |
| --- | --- |
| 只了解 ISP 流程 | [架構與 Boot／App 交接](architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](app-development.html#app-enter-boot) |
| 只查 command packet 格式 | [ISP 封包格式](protocols.html) |
| 操作 ISP Tool | [Tool 操作入口](tool-guides.html) |
| 移植到自己的工程 | [移植起步與 Flash](porting.html#porting-start) |
| 找 MCU、介面與角色範例 | [RA6M3 工程索引](examples.html) |
| 查 pin assignment | [EK-RA6M3 接線](serial-device.html#ra6m3-evm-wiring) |
| 查更新耗時與來源報告 | [各介面實驗資料](experiments.html) |

<a id="boot-interfaces"></a>

## 依介面選擇

| 介面 | 範例範圍 | 直接入口 |
| --- | --- | --- |
| CAN | 此套 RA6M3 工程未提供 | [範圍與共用協定](can-device.html) |
| CAN FD | 此套 RA6M3 工程未提供 | [範圍與共用協定](can-fd-device.html) |
| I2C | Transfer／Boot／App | [工程、流程與格式](i2c-device.html) |
| UART | Transfer／Boot／App | [工程、流程與格式](uart-device.html) |
| Xmodem | Transfer／Boot／App | [工程、流程與格式](xmodem-device.html) |

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
