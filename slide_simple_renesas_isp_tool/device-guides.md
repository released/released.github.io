[知識庫首頁](https://released.github.io/) · [Simple Renesas ISP Tool 與 MCU bridge 操作](index.html)

<a id="article_top"></a>

# MCU device 工程入口

Boot／App、Metadata、IRQ 與移植的主題連結。

## Device firmware 與工程說明

**MCU 系列入口：** [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/) · [RA6](../slide_boot_loader_for_RA6/) · [U5L](../slide_boot_loader_for_U5L/)

| 閱讀目的 | RL78 | RH850 | RA6 | U5L |
| --- | --- | --- | --- | --- |
| ISP 架構與更新流程 | [Boot／App 生命週期](../slide_boot_loader_for_RL78/architecture.html) | [Boot／App 生命週期](../slide_boot_loader_for_RH850/architecture.html) | [Boot／App 生命週期](../slide_boot_loader_for_RA6/architecture.html) | [Boot／App 生命週期](../slide_boot_loader_for_U5L/architecture.html) |
| App 返回 Boot 的機制 | [ENTER、回覆完成與重置](../slide_boot_loader_for_RL78/architecture.html#app-enter-boot) | [ENTER、回覆完成與重置](../slide_boot_loader_for_RH850/architecture.html#app-enter-boot) | [ENTER、回覆完成與重置](../slide_boot_loader_for_RA6/app-development.html#app-enter-boot) | [ENTER、回覆完成與重置](../slide_boot_loader_for_U5L/app-development.html#app-enter-boot) |
| App Metadata 與 IRQ | [映像與中斷設定](../slide_boot_loader_for_RL78/app-development.html) | [映像與中斷設定](../slide_boot_loader_for_RH850/app-development.html) | [映像與中斷設定](../slide_boot_loader_for_RA6/app-development.html) | [映像與中斷設定](../slide_boot_loader_for_U5L/app-development.html) |
| 各介面 ISP 封包格式 | [通訊層與封包格式](../slide_boot_loader_for_RL78/protocols.html) | [通訊層與封包格式](../slide_boot_loader_for_RH850/protocols.html) | [通訊層與封包格式](../slide_boot_loader_for_RA6/protocols.html) | [通訊層與封包格式](../slide_boot_loader_for_U5L/protocols.html) |
| 導入自己的專案與 Flash 移植 | [移植起步路徑](../slide_boot_loader_for_RL78/porting.html#porting-start) | [移植起步路徑](../slide_boot_loader_for_RH850/porting.html#porting-start) | [移植起步路徑](../slide_boot_loader_for_RA6/porting.html#porting-start) | [移植起步路徑](../slide_boot_loader_for_U5L/porting.html#porting-start) |
| MCU、介面與角色範例 | [工程與範例索引](../slide_boot_loader_for_RL78/examples.html#device-upgrade-paths) | [工程與範例索引](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths) | [工程與範例索引](../slide_boot_loader_for_RA6/examples.html#device-upgrade-paths) | [工程與範例索引](../slide_boot_loader_for_U5L/examples.html#device-upgrade-paths) |
| MCU／EVM 配置與接線 | [資料、Log 與板卡設定](../slide_boot_loader_for_RL78/examples.html#example-wiring) | [資料、Log 與板卡設定](../slide_boot_loader_for_RH850/examples.html#example-wiring) | [資料、Log 與板卡設定](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) | [資料、Log 與板卡設定](../slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring) |
| 更新耗時、量測與來源報告 | [各介面實驗資料](../slide_boot_loader_for_RL78/experiments.html#experiment-scope) | [各介面實驗資料](../slide_boot_loader_for_RH850/experiments.html#experiment-scope) | [各介面實驗資料](../slide_boot_loader_for_RA6/experiments.html#experiment-scope) | [各介面實驗資料](../slide_boot_loader_for_U5L/experiments.html#experiment-scope) |

- 下列連結保留各主題書籤。
- 完整說明集中於對應平台章節。



<a id="f13-boot-flow"></a>

<!-- F13_BOOT_DECISION_BEGIN -->
<a id="f13-boot-decision"></a>

## F13 (MCU CAN device)：Boot 啟動與更新狀態

[F13 (MCU CAN device)：Boot 啟動與更新狀態](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f13-boot-decision)
<!-- F13_BOOT_DECISION_END -->

<!-- F24_DEVICE_BEGIN -->
<a id="f24-can-device"></a>

## F24 (MCU CAN device)：工程配置

[F24 (MCU CAN device)：工程配置](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#f24-can-device)
<!-- F24_DEVICE_END -->

<!-- DEVICE_WORKSHOP_BEGIN -->
<a id="device-metadata-vector-workshop"></a>

## Device App：Metadata 與 IRQ 設定

[Device App：Metadata 與 IRQ 設定](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-metadata-vector-workshop)
<!-- DEVICE_WORKSHOP_END -->

<!-- FD_DEVICE_BEGIN -->
<a id="can-fd-device-engineering"></a>

## MCU CAN FD device 工程設定

[MCU CAN FD device 工程設定](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#can-fd-device-engineering)
<!-- FD_DEVICE_END -->

<!-- SERIAL_DEVICE_GUIDE_BEGIN -->
<a id="serial-device-engineering"></a>

## 串列 ISP 共用工程與協定契約

[串列 ISP 共用工程與協定契約](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#serial-device-engineering)
<!-- SERIAL_DEVICE_GUIDE_END -->

---

[上一主題：MCU host 韌體與自身更新](host-firmware.html) · [指南入口](index.html)
