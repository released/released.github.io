[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [串列共用接線與更新流程](serial-isp.html)

<a id="article_top"></a>

# 串列接線、工程與安裝產物

依 MCU 查閱接線、獨立 Log、IDE 與安裝映像。

<!-- TASK_BODY_BEGIN -->
<a id="serial-wiring"></a>

### 接線與速度

<!-- SERIAL_WIRING_NAV_BEGIN -->
[RL78](#serial-rl78-wiring) · [RH850](https://released.github.io/slide_boot_loader_for_RH850/examples.html#example-wiring) · [RA6](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) · [U5L](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#u5l4-evm-wiring)
<!-- SERIAL_WIRING_NAV_END -->

| 通道 | 設定與接法 |
| --- | --- |
| PC ↔ bridge UART0 | Host Link binary，預設115200<br>Host Baud 與 device 速度獨立 |
| bridge UART1 ↔ device UART1 | Bridge TX P74 接 device RX<br>bridge RX P75 接 device TX<br>Device baud 可選或輸入，8-N-1，範例預設115200 |
| bridge IICA0 ↔ device I2C Slave | Bridge SCL P62／SDA P63 接 device SCL／SDA<br>設定未左移的7-bit address與host宣告的速度，範例預設0x20／100kHz |
| device UART0 ↔ terminal | 診斷文字與 V1／V2 counter<br>115200、8-N-1 |
| 所有連線 | 共地、核對 I/O 電壓<br>I2C 使用適當上拉，不將不相容電位直接相接 |

<a id="serial-rl78-wiring"></a>

#### RL78 Device 腳位

| Device board | UART1 TX／RX | UART0 Log TX／RX | IICA0 SCL／SDA |
| --- | --- | --- | --- |
| F13，R5F10BMG | P74／P75 | P15／P16 | P62／P63 |
| F24，R7F124FPJ5xFB | P74／P75 | P15／P16 | P62／P63 |
| G16，R5F121BCAFP | P11／P10 | P03／P04 | P60／P61 |
| G22，R7F102GGE2DFB | P00／P01 | P12／P11 | P60／P61 |

- F13 UART1：CN1 pin35／34。
- F24 UART1：CN1 pin42／41。
- 兩者 UART0 TX P15 為 CN2 pin5，地可接 TP2／VSS。
- F13／F24 UART1 使用 PIOR42=1。
- G16 使用 SAU0 channels2／3 與對應 PIOR，G22 使用其工程的 SAU0 路由。


- 接線依據：F13 target board R20UT2272XJ0200 第2頁、F24 target board R12UZ0100XJ0101 第2頁、 G16 FPB schematic R12TU0180EJ、G22 FPB schematic R20UT5122EJ。
- 接頭方向與焊橋依各板原理圖核對。
- 表內腳位與韌體 adapter 對照，不表示已量測實體波形。
- RH850 的 RLIN31／RIIC1、獨立 Log 及 EVM 腳位集中於 [RH850 接線速查](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#rh850-serial-wiring)。


### 工程與產物

- 下表為 RL78 工程命名，MCU 取 F13、F24、G16 或 G22。
- 每格代表各 MCU 的獨立工程。
- RH850 工程名稱與安裝檔集中於 [RH850 工程與建置](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2)。


| 協定 | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| UART | RL78_＜MCU＞_ISP_Boot_loader_UART | Boot 名稱加 _app | RL78_＜MCU＞_UART_Transfer |
| Xmodem | RL78_＜MCU＞_ISP_Boot_loader_Xmodem | Boot 名稱加 _app | RL78_＜MCU＞_Xmodem_Transfer |
| I2C | RL78_＜MCU＞_ISP_Boot_loader_I2C | Boot 名稱加 _app | RL78_＜MCU＞_I2C_Slave_Transfer |

Boot／App／Transfer 各自包含來源碼、設定與建置工具，可獨立編譯。
板上配對的 Boot／App 需使用相容的 Metadata、IRQ、Flash 與通訊契約。
範例可直接以 CS+ 開啟 `.mtpj`，使用 **Build／Rebuild**。
<!-- SERIAL_PROJECT_NAV_BEGIN -->
工程設定、建置與產物說明集中於 [RL78 工程](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2)／[RH850 工程](https://released.github.io/slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2)／[RA6 工程](https://released.github.io/slide_boot_loader_for_RA6/serial-device.html#guide-serial-device-2)／[U5L 工程](https://released.github.io/slide_boot_loader_for_U5L/serial-device.html#guide-serial-device-2)。
<!-- SERIAL_PROJECT_NAV_END -->

- RA6M3 以 e² studio 開啟獨立工程。Boot／Transfer 使用 `Debug/*.elf` 或 `Debug/*.hex` 安裝，App 更新使用 `Debug/*_update.bin`。
- RA6M3 的接線、FSP 與建置設定由上述 RA6 工程頁說明，保留該平台的 Flash／IRQ 契約。

| 產物 | 使用方式 |
| --- | --- |
| RL78 Boot DefaultBuild/boot0000_1FFF.hex | 燒錄器安裝8-KiB Boot<br>RH850 安裝檔見上述平台建置章節 |
| App DefaultBuild/＜App工程名＞_update.bin | Tool 載入<br>包括向量、metadata、程式／padding、末端CRC32 |
| App DefaultBuild/app_build_report.html | 瀏覽器核對實際 BIN 的 metadata／IRQ／CRC／雜湊 |
| Transfer DefaultBuild/＜Transfer工程名＞.hex | 燒錄器安裝獨立通訊測試程式<br>不放入 App 更新欄 |

分區、容量、metadata 與 ISR 編輯集中於 [串列 device 工程配置](https://released.github.io/slide_boot_loader_for_RL78/#serial-device-engineering)。
初次 Boot 安裝及 Flash 尾端保留區另見 [Boot 安裝與 App 容量](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor)。

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-isp.html) · [指南入口](index.html)
