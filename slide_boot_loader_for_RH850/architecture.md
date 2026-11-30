[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Bootloader 整體架構

Boot／App／Host 分工、啟動驗證、更新流程與 RAM 交接。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與另一平台對照</summary>

| 章節／規格 | 本頁 | 另一平台 |
| --- | --- | --- |
| Boot、App 與 Host 的責任 | [閱讀](#boot-architecture) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-architecture) |
| 啟動、更新與交接 | [閱讀](#boot-app-handoff) | [RL78](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="boot-architecture"></a>

## Boot、App 與 Host 的責任

[共用整體架構與生命週期](../slide_boot_loader_for_RL78/architecture.html#boot-architecture)集中說明 Tool、bridge、Boot 與 App 分工。

<a id="boot-app-handoff"></a>

## 啟動、更新與交接

RH850 保留 64 KiB Boot，App 以 R8V1 契約交接 EBASE／INTBP；RAM 與 ECC 初始化須避開交接區。各介面的實際保留位址見該頁 MCU 工程表。

- [共用啟動與更新流程圖](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff)：適用共用 ISP 生命週期，不代表沿用 RL78 位址或 Flash driver。
- [ENTER、正常 reset 與保留 RAM 的共用條件](../slide_boot_loader_for_RL78/architecture.html#boot-app-handoff)
- [RH850 startup、FCL RAM 與 Flash 移植](porting.html)
- [512-entry IRQ table 與 App 設定](app-development.html)

<a id="platform-differences"></a>

## RL78 與 RH850 的實作差異

| 項目 | RL78 | RH850/F1KM |
| --- | --- | --- |
| Boot 分區與 App 起點 | 依型號與工程配置，不由其他系列容量推定 | 本系列範例保留 64 KiB Boot，App 從 0x10000 開始 |
| Flash backend | F13 FSL、F24 RFD Type02、G16 RFSP、G22 RFD Type01 | FCL；準備環境與需要的程式／資料位於 RAM |
| App IRQ 交接 | 各 MCU 的固定向量／dispatcher 與 IRQ ABI | R8V1、EBASE／INTBP 與 512-entry IRQ table |
| RAM 交接 | 保留區與 startup／stack／BSS 設定依各 MCU 工程 | 保留 0xFEDFFFF0..0xFEDFFFFF，ECC 初始化避開交接區 |
| 通訊周邊 | 各工程的 CAN、SAU UART 或 IICA | CAN／CAN FD、RLIN31 或 RIIC1；RLIN30 為獨立 Log |

各介面的收包、CRC、完整回覆與失敗狀態由介面流程說明：[CAN](can-device.html#guide-can-device-4)／[CAN FD](can-fd-device.html#can-fd-device-engineering)／[I2C](i2c-device.html#i2c-boot-flow)／[UART](uart-device.html#uart-boot-flow)／[Xmodem](xmodem-device.html#xmodem-boot-flow)。

---

[指南入口](index.html) · [下一主題：ISP 封包格式入口](protocols.html)
