[知識庫首頁](../index.html) · [Nuvoton 平台專題](../index.html#nuvoton)

<a id="article_top"></a>

# NUC980 安裝過程紀錄（Chili board）

從 Ubuntu 虛擬機開始，建立 NUC980 Chili board 的 Buildroot 與 Linux 6.6 開發環境，再理解 USB Host 如何透過 libusb 控制 M032 RGB LED。

<a id="quick-links"></a>

## 下載與操作入口

- **Linux 範例程式導讀**：[主程式入口與檔案分工](libusb.html#cross-build)，從 `usb_control.c` 開始，接續 USB session 與封包組合。
- **Linux host 範例**：[NUC980_Linux_USB_RGB_UART_Update](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update)，包含 libusb 程式、UART 接收服務與完整映像建置腳本。
- **Windows UART updater**：[下載完整 ZIP（含 EXE）](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/archive/refs/heads/main.zip)，解壓後執行 `build/NUC980AppUpdater.exe`。
- **官方 M032 LED 範例**：[EC_M032_SPI_WS2812B_LED_Strip_V1.00](https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502)，搭配 Linux `vendor` 命令。
- **自製 M032 LED 範例**：[M032TD2AE USB RGB firmware](https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB)，搭配 Linux `custom` 命令及 [simple_rgb_led_tool](https://github.com/released/simple_rgb_led_tool)。

官方範例的 [Data Flash 配置](product-uart.html#vendor-data-flash)依 M032KI／SE／LD 容量選擇。
各程式的執行平台與配對關係見[範例與工具](product-uart.html#firmware-examples)。

<a id="board-scope"></a>

## 適用板卡與設定基準

**本指南使用 NUC980 Chili board（NuMaker-RTU-NUC980）。** Board configuration 與 Device Tree 均選擇 Chili；其他 NUC980 EVB 的接頭、記憶體、DTS、儲存與開機配置需依各自手冊調整。

| 項目 | 本指南使用的值 | 作用 |
|---|---|---|
| Buildroot | OpenNuvoton `buildroot_2024`，2024.02 系列 | 整合 toolchain、Kernel、bootloader、rootfs 與套件 |
| Board defconfig | `nuvoton_nuc980_chili_defconfig` | 載入 Chili 的整體系統設定起點 |
| Kernel | OpenNuvoton `NUC980-linux-6.6.y` | 含 NUC980 平台與周邊驅動的廠商 BSP |
| Kernel defconfig | `nuc980` | 對應 Kernel 內的 `nuc980_defconfig` |
| In-tree DTS name | `nuvoton/nuc980-chili` | 指定 Chili 板級硬體描述 |
| CPU | ARM926EJ-S／ARMv5TE，soft-float | 選擇正確的 ARM compiler 與 ABI |
| Rootfs | BusyBox init、mdev | 啟動使用者空間與管理裝置節點 |
| USB application | libusb-1.0 | 使用者空間存取 USB interface／endpoints |

Buildroot 的版本、Kernel 的版本與板卡 revision 分別管理。`master` 是可變分支；可重現建置需要另存完整 commit／下載版本與設定。板卡與 BSP 入口見 [Nuvoton MPU resources](https://github.com/OpenNuvoton/MPU-Family#nuc980)及 [Chili 產品資料](https://www.nuvoton.com/products/iot-solution/iot-platform/numaker-rtu-nuc980/)。

<a id="reading-route"></a>

## 閱讀順序

| 章節 | 可完成的工作 | 主要執行位置 |
|---|---|---|
| [1. Ubuntu VM 開發環境](environment.html) | 啟動 VM、檢查資源、理解 Terminal 與 Host dependencies | Windows／Ubuntu VM |
| [2. Buildroot 與 Chili 設定](configuration.html) | 選 Linux 6.6、Chili DTS、libusb，保存設定 | Ubuntu VM |
| [3. Kernel configure 與 BSP 編譯](build.html) | 理解首次耗時、保存 log、核對 Kernel config 與 images | Ubuntu VM |
| [4. Chili 開機與 USB Host](board.html) | 建立 UART baseline，理解映像及 USB 枚舉的確認方式 | Chili UART／Ubuntu VM |
| [5. libusb 與 M032 LED](libusb.html) | 理解 USB 資源接管、兩種協定與現有程式能力 | Linux host／Chili |
| [6. 產品映像、UART 更新與 RGB 控制](product-uart.html) | 完整安裝、UART4 更新、自製／官方命令與 log、Linux 原始碼 | Ubuntu VM／Windows／Chili |
| [7. USB 逐 byte 格式與 RGB 亮度](usb-protocol.html) | 64／8-byte 格式、Report ID、CRC、RGB 與亮度換算 | Linux host／協定整合 |

RGB 操作可直接閱讀[自製命令與 log](product-uart.html#rgb-command-list)、
[官方模式與封包](product-uart.html#vendor-command-list)及[Linux 端原始碼](product-uart.html#linux-source)。
每個 byte 的定義及色彩縮放見 [USB 協定參考](usb-protocol.html)。

從空白 Flash 開始時，先完成第 1～3 章的 BSP／toolchain 準備，再依第 6 章產生及安裝完整產品映像。
第 4 章提供 UART、開機與 USB 查詢方法；已有可開機產品映像時，可直接用第 6 章驗證控制命令。

本範例的產品 Kernel 分區為 **16 MiB**，位址由 `board/chili/layout.json` 定義。
映像、environment、DTB 與 Flash 配置需成套使用；其他板卡或原廠預設配置另行核對。

<a id="roles"></a>

## 四個角色與資料方向

```mermaid
flowchart TD
    accTitle: NUC980 Chili 開發及 LED 控制角色
    accDescr: Windows 承載 Ubuntu VM。Ubuntu 交叉編譯 ARM images 給 Chili。Chili 上的 libusb application 經 USB 傳命令給 M032，再由 M032 的 SPI 與 PDMA 控制 LED。
    W["Windows PC<br/>VMware／UART／文件"] --> U["Ubuntu VM：Build Host<br/>Buildroot／ARM Cross Compiler"]
    U --> I["Kernel／DTB／Rootfs／Application"]
    I --> N["NUC980 Chili：Target<br/>Linux 6.6／libusb"]
    N -->|"USB 命令"| M["M032：USB Device<br/>命令解析／SPI + PDMA"]
    M --> L["RGB LED chain"]
```

- Ubuntu VM 負責建置，在 x86_64 上產生 ARM 程式。
- NUC980 執行 libusb 控制程式，傳送靜態色、亮度與內建效果參數。
- M032 持續產生選定效果；檔案逐幀播放的現有入口及範圍見 [libusb 章節](libusb.html#playback)。
- M032 負責微秒等級的 LED 訊號時序。
- Windows PC tool 與 NUC980 是不同 USB host 使用情境；同一個 M032 USB device port 每次連接一個 host。

Linux User Space 的排程與 USB 傳輸存在延遲，適合安排動畫 frame；WS2812 的高低脈衝由 M032 產生。

<a id="terms"></a>

## 名稱與執行位置

| 名稱 | 含義 | 例子 |
|---|---|---|
| Host | 建置 BSP 的 Ubuntu VM | `make menuconfig`、`make linux-configure` |
| Target | 執行產物的 Chili Linux | `uname -r`、USB application |
| Cross Compiler | 在 Host 執行、產生 Target code 的工具 | `arm-nuvoton-linux-gnueabi-gcc`，以實際檔名為準 |
| Kernel | 管理 CPU、記憶體與裝置驅動 | USB Host controller、filesystem |
| Device Tree | 描述板級硬體連接與配置 | `.dts` 原始碼、`.dtb` 編譯產物 |
| Root filesystem | Linux 使用者空間的檔案系統 | BusyBox、啟動腳本、libusb、application |
| U-Boot | Linux 前面的 bootloader | 載入 Kernel／DTB 並交接執行 |

本指南在指令前標明位置。Shell prompt（例如 `user@ubuntu:...$`）不是輸入內容；本文的 log 範例用來說明判讀，不能代替當次執行結果。

<a id="sources"></a>

## 原廠與介面參考

- [Sample code：NUC980_Linux_USB_RGB_UART_Update](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update)：Linux libusb 控制、UART 接收服務、Windows 更新工具與 Chili 建置腳本。原始碼取得及各元件入口見[產品安裝章節](product-uart.html#sample-source)。
- [NUC980 Linux 6.6.y](https://github.com/OpenNuvoton/NUC980-linux-6.6.y)：Kernel source、defconfig 與 DTS。
- [OpenNuvoton Buildroot 2024](https://github.com/OpenNuvoton/buildroot_2024)：板卡系統配置與套件整合。
- [Buildroot manual](https://buildroot.org/downloads/manual/manual.html)：建置、設定保存、rootfs customization 與 package 流程。
- [libusb API](https://libusb.sourceforge.io/api-1.0/)：裝置枚舉、interface 與 transfer API。

[開始：Ubuntu VM 開發環境 →](environment.html)
