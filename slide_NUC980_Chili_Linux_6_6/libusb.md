[指南首頁](index.html) · [上一章：Chili 開機與 USB](board.html) · [下一章：完整安裝與 RGB 操作](product-uart.html)

<a id="article_top"></a>

# libusb 與 M032 LED

[Linux host 範例](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/LinuxHost)使用
libusb-1.0 控制官方或自製 M032 firmware。NUC980 Chili 是參考平台；其他 Linux SoC 使用相符的 compiler、ABI 與 libusb 重新建置。

Linux 範例的主程式入口、檔案分工與編譯方式，集中於本章[第 6 節：原始碼與交叉編譯](#cross-build)。

| 程式 | 目前提供的入口 | 傳輸方式 |
|---|---|---|
| `m032_rgb_usb` | `custom/vendor check`、`static`、`effect`、`off` | **libusb**，本指南主要流程 |
| `m032_usb_probe` | 獨立 descriptor 診斷入口 | libusb，與主程式共用 session source |
| `m032_rgb_host` | 既有 `.rgbpat` 檔案逐幀播放 | hidraw，需另外配置 Kernel 支援及權限 |

主程式的完整命令與 log 見[操作章節](product-uart.html#rgb-command-list)；逐 byte 格式集中於 [USB 協定參考](usb-protocol.html)。

<a id="kernel-path"></a>

## 1. HID interface 與 libusb 的關係

HID 是 USB interface class；libusb 是 Linux application 存取 USB 的函式庫。
程式取得 interface 後，使用其 Interrupt endpoints 傳送命令。

```mermaid
flowchart TD
    accTitle: libusb 控制 M032 的資料路徑
    accDescr: Linux application 編碼 LED 命令，經 libusb、USB device node、Kernel USB Core 與 Host controller 傳到 M032。既有 HID driver 的 interface ownership 在 claim 前協調，結束時釋放及恢復。
    A["m032_rgb_usb：驗證與編碼命令"] --> B["libusb／USB device node"]
    B --> C["Kernel USB Core／Host controller"]
    C --> D["M032 HID interface 0"]
    D --> E["命令解析／SPI + PDMA／LED"]
    H["既有 usbhid driver"] -. "受控 detach／reattach" .-> B
```

- Kernel 與 DTS 需啟用正確 USB Host controller，且 `/dev/bus/usb/` 下有可存取的裝置節點。
- libusb 主流程不需要 `/dev/hidrawN`，也不以 `CONFIG_HIDRAW` 作必要條件。
- 若核心 driver 已占用 interface，先協調 ownership；同一 interface 不交由兩方同時操作。

依據：[libusb device handling](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html)。

<a id="endpoints"></a>

## 2. 裝置、interface 與 endpoints

| 欄位 | 契約值 | 意義 |
|---|---|---|
| VID／PID | `0416:0125` | 兩種 firmware 共用，不能單獨判定 protocol |
| Configuration | `1` | 使用中的配置 |
| Interface／Alternate | `0`／`0` | 程式取得的 HID interface |
| Class | `03` | HID |
| Interrupt OUT | `0x02` | Host → M032 |
| Interrupt IN | `0x81` | M032 → Host |
| Endpoint 最大封包 | 64 bytes | 與各 report 的完整長度分開判讀 |

IN／OUT 以 host 的方向定義。MCU source 的 `EP2`／`EP3` 可能是 controller 內部 slot 名稱，
不能當作 libusb endpoint address。

<a id="protocol-pairing"></a>

### 官方與自製 firmware 配對

| 項目 | `custom` 自製範例 | `vendor` 官方範例 |
|---|---|---|
| MCU source | [M032TD2AE USB RGB](https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB) | [EC_M032_SPI_WS2812B_LED_Strip_V1.00](https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502) |
| Report descriptor | 27 bytes | 84 bytes |
| 基本命令 | 固定 64 bytes，無 Report ID，A5 header／CRC-8 | 固定 8 bytes，含 Report ID |
| 設定／效果 | SET_CONFIG／SET_EFFECT／STOP | SET_STRIPE／SET_MODE |
| 設定保存 | 目前基本 USB 控制使用執行期狀態 | 設定 handler 會寫入 MCU Data Flash |

官方 Data Flash 依機種選用 `0x7F800`／`0x1F800`／`0xF800`；完整巨集與容量條件見
[Global_Variable.h 配置](product-uart.html#vendor-data-flash)。切換 firmware 後，Linux 程式仍需選擇相符 profile。

Windows 自製 [simple_rgb_led_tool](https://github.com/released/simple_rgb_led_tool) 的 Control 分頁使用自製協定。
Windows HID API 的 report-ID 包裝 byte 與 libusb wire data 分開；不能將其 65-byte API buffer 原樣當作 64-byte USB report 傳送。

<a id="ownership"></a>

## 3. 範例的 USB session

| 階段 | 原始碼中的動作 | 用途與失敗出口 |
|---|---|---|
| 枚舉 | `libusb_get_device_list`、device descriptor | 只接受一個 `0416:0125`；零個或多個時結束 |
| 配置核對 | active configuration、interface、endpoint／HID descriptors | 格式不符時停止，不送 LED 命令 |
| 開啟 | `libusb_open` | 權限、離線與其他錯誤保留原始 error |
| 取得介面 | 查 driver，必要時 manual detach，再 claim interface 0 | 只記錄並恢復本程序 detach 的 driver |
| Report 核對 | EP0 Standard Interface GET_DESCRIPTOR | 將完整 27／84 bytes 與指定 profile 比對 |
| 操作 | `libusb_interrupt_transfer` | 檢查 return code 與實際 transferred 長度 |
| 結束 | release、reattach、close、free、exit | 成功與錯誤出口都釋放資源；cleanup 失敗回傳非零 |

本範例使用受控的 manual detach。libusb 另有 auto-detach API；整合時需依實際流程維持 claim／release 的責任。
拔線或強制終止可能使 driver 恢復無法完成，需保留實際錯誤，不能將逾時當作命令未執行。

<a id="usb-probe"></a>

### 用 check 直接讀取 descriptor

在已部署應用程式的 **Chili UART0 shell**，依 MCU firmware 選其中一條：

```sh
m032_rgb_usb custom check
```

```sh
m032_rgb_usb vendor check
```

- `check` 不送 LED mode、設定或 ISP 命令；它會取得 interface 並直接讀 report descriptor。
- 預期 `Custom RGB descriptor matched` 或 `Vendor LED descriptor matched`，以及 session 成功結束。
- 立即輸入 `echo $?` 取得當次結束碼；成功為 `0`，中間執行其他命令會覆蓋狀態。
- descriptor 成功後，再依[完整命令表](product-uart.html#rgb-command-list)測色彩／效果；USB transfer 成功與 LED 實際結果分別確認。

<a id="nuwriter-application"></a>

### 首次映像安裝與後續應用程式更新

| 路徑 | 輸入 | 適用工作 |
|---|---|---|
| NuWriter USB ISP | 完整五項映像組，內含 rootfs、receiver 與 factory app | 空白 SPI NOR／完整系統安裝 |
| UART4 updater | `m032_rgb_usb` ARM ELF | Linux 已開機後更換單一應用程式 |

本產品 rootfs 內建於 `uImage`，因此首次 NuWriter 安裝也會帶入應用程式。
Linux 開機後，程式仍是 filesystem 裡的 ELF，由 shell／init 執行；不能把單一 ELF 當作 Kernel 映像寫入。

<a id="application-update"></a>

UART 接收端將版本保存在 JFFS2，通過完整性及 ELF 檢查後切換 active 狀態。
下一次執行才使用新版本；不自動終止既有程序。完整建置、NuWriter 位址及 UART 操作見[產品安裝章節](product-uart.html)。

<a id="frame"></a>

## 4. RGB、亮度與封包

- RGB 每通道 `0..255`；brightness 亦為 `0..255`，由 firmware 套用縮放。
- WS2812 使用 GRB 線序，LTST-E563CEGBW 使用 RGB；host 參數仍填 logical R、G、B。
- 自製 frame 固定 64 bytes，結尾為 CRC-8；官方基本 report 為含 Report ID 的 8 bytes。
- 自製 `GET_INFO` 為保留 ID，已發布 firmware 沒有 INFO 回覆；識別使用 descriptor `check`。
- 基本設定沒有 application ACK。範例檢查傳輸狀態並保留錯誤，不自動重送。

欄位位置、CRC、色彩縮放、兩種 effect 編號與官方擴充格式見 [USB 逐 byte 參考](usb-protocol.html)。
自製範例每個 report 後等待 100 ms，是前景處理／UART log 的傳送節奏，不代表 MCU ACK 或最差處理時間保證。

<a id="playback"></a>

## 5. 內建效果與逐幀檔案播放

| 用途 | 現有入口 | 資料與執行位置 |
|---|---|---|
| 靜態／呼吸／閃爍／漸層／流動 | `m032_rgb_usb ... static/effect` | Host 傳參數，MCU 持續生成效果 |
| `.rgbpat` 檔案播放 | 獨立 `m032_rgb_host` hidraw player | Linux 排程 frame，再送 SET_PIXELS；需另外驗證傳送節奏 |
| 編輯、預覽與 MCU 程式碼輸出 | Windows RGB tool 的 Pattern / Code 分頁 | 預覽離線 frame，輸出供 MCU 整合的 C code |

目前 libusb CLI 沒有 `play` 或逐顆像素子命令。整合 libusb 逐幀播放時，需將 SET_PIXELS 編碼、
frame duration 與傳送排程接入 session callback，並確認 MCU 接收能力。
hidraw 檔案格式與既有入口見[原始碼說明](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/docs/HIDRAW_PLAYER.md)。

- Host 排程使用 monotonic clock 可避免系統校時干擾 duration；Linux／USB 仍存在 jitter。
- 官方 SET_STRIPE／SET_MODE 會保存 Flash，不能作高頻 frame 串流。
- 官方 AP Sync 是另一個 302-byte Feature report，目前基本 CLI 沒有對應入口。
- Host 離線後無法保證送出 STOP，LED 可能保留最後狀態；失聯熄燈需另有 MCU timeout 機制。

<a id="cross-build"></a>

## 6. 原始碼與交叉編譯

Linux 範例位於 [`LinuxHost/src`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/LinuxHost/src)。
建議閱讀順序為 `usb_control.c` → `usb_probe.c` → `rgb_protocol.c`。

| 檔案 | 用途 |
|---|---|
| [`usb_control.c`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/LinuxHost/src/usb_control.c) | **主程式入口**；解析 custom／vendor 命令並送出 USB 封包 |
| [`usb_probe.c`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/LinuxHost/src/usb_probe.c) | 尋找裝置、確認 descriptor、取得與釋放 USB interface |
| [`rgb_protocol.c`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/LinuxHost/src/rgb_protocol.c) | 自製協定的封包組合與 CRC-8 |

`usb_control.c` 的 `main()` 呼叫 `rgb_usb_control_run()`，再依命令使用共用的 USB session。
`LinuxHost/src/main.c` 則是既有 hidraw player 的入口。

USB 封包每個 byte 的定義，搭配[第 7 章：USB 逐 byte 格式與 RGB 亮度](usb-protocol.html)閱讀。

[`LinuxHost/Makefile`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/LinuxHost/Makefile) 的 `usb` 目標會建置 `m032_rgb_usb`。
Makefile 的預設目標為 `m032_rgb_host`（hidraw player）；以下明確指定 `usb` 目標。
具備 compiler、pkg-config 與 libusb development files 的 Linux host，可在專案根目錄執行：

```sh
make -C LinuxHost usb
```

NUC980 使用其 Buildroot ARM compiler／sysroot；其他 SoC 換成各自的 compiler、ABI 與 library。
先用 `file`、對應 toolchain 的 `readelf -h`／`readelf -d` 核對 ELF、interpreter 與 shared-library 需求。

Chili 每次產品建置仍使用[完整產品流程](product-uart.html)，輸出 NuWriter 檔案組及 UART 更新用 ELF。
sysroot 是編譯／連結輸入，Target rootfs 才是執行時的 library 與檔案；不能混用 Ubuntu x86_64 library。

<a id="permissions"></a>

## 7. 權限與錯誤出口

| 結果 | 常見原因 | 下一步 |
|---|---|---|
| `LIBUSB_ERROR_ACCESS` | USB node 權限不足 | 查 owner／mode，依實際 mdev／udev 設定 |
| `LIBUSB_ERROR_BUSY` | interface 被占用 | 查 driver binding／其他程序 |
| `LIBUSB_ERROR_NO_DEVICE` | 裝置離線 | 停止本次傳輸，重新枚舉及核對 identity |
| `LIBUSB_ERROR_TIMEOUT` | 時限內未完成 | 保存 transferred／命令內容，先確認可能的部分執行 |
| `LIBUSB_ERROR_PIPE` | Stall 或請求不符 | 核對 interface、endpoint、長度與 firmware 支援 |

Chili 預設使用 mdev，不能直接將 udev 規則當成 mdev 配置。產品權限限定於目標裝置，
不對全部 USB nodes 開放寫入。API 語意見 [libusb synchronous I/O](https://libusb.sourceforge.io/api-1.0/group__libusb__syncio.html)。

[下一章：產品安裝、UART 更新與完整 RGB 命令 →](product-uart.html)
