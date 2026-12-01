[指南首頁](index.html) · [上一章：libusb 與 M032](libusb.html) · [下一章：USB 逐 byte 格式](usb-protocol.html)

<a id="article_top"></a>

# Chili 完整安裝與 UART 更新

本流程使用 NUC980 Chili／NUC980DR61YC、64 MiB DDR、32 MiB W25Q256 SPI NOR。
Linux rootfs 採內建 initramfs；JFFS2 分區保存應用程式版本與更新狀態。

<a id="sample-source"></a>

## 範例下載與原始碼

[GitHub：NUC980_Linux_USB_RGB_UART_Update](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update)
提供 Linux USB 控制程式、UART 接收服務、Windows 更新工具原始碼與 Chili 建置腳本。

Windows 10／11 x64 可[下載完整專案 ZIP（含 EXE）](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/archive/refs/heads/main.zip)，
解壓後直接執行 `build/NUC980AppUpdater.exe`。也可[單獨下載 UART updater](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/raw/refs/heads/main/build/NUC980AppUpdater.exe)。
偏好設定會儲存在 EXE 旁的 `INI/user_config.ini`；不需要先安裝 Visual Studio。

<a id="firmware-examples"></a>

### Linux host、M032 firmware 與 Windows 工具

| 元件／下載入口 | 執行平台 | 用途與配對 |
|---|---|---|
| [NUC980_Linux_USB_RGB_UART_Update](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update) | NUC980 Chili 或其他 Linux host | `LinuxHost` 的 libusb 範例；以 `custom`／`vendor` 選擇已燒錄的 M032 協定 |
| [官方 EC_M032_SPI_WS2812B_LED_Strip_V1.00](https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502) | M032 EVB | 原始範例使用 M032KI；移植到 SE／LD 時依下方 Data Flash 表調整。Linux 使用 `vendor` |
| [自製 M032 USB RGB firmware](https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB) | **M032TD2AE**，QFN33，64 KiB Flash／8 KiB SRAM | SPI＋PDMA 驅動 WS2812／LTST-E563CEGBW；Linux 使用 `custom` |
| [simple_rgb_led_tool](https://github.com/released/simple_rgb_led_tool) | Windows PC | `Control` 分頁透過 USB 控制自製 M032 firmware；`Pattern / Code` 分頁編輯、預覽及產生 MCU 程式碼 |
| [NUC980AppUpdater.exe](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/raw/refs/heads/main/build/NUC980AppUpdater.exe) | Windows PC | 經 UART4 更新 Linux application；M032 維持連接 Chili 的 USB Host |

- M032 先燒錄所選的官方或自製 firmware，Linux CLI 再選擇相符的 profile。
- Windows RGB tool 與 Chili 分別是 USB host；M032 的 application USB port 每次連接其中一個 host。
- UART updater 經另一條 UART 連接 Chili，傳送的是 Linux ELF；不負責燒錄 M032 firmware。
- 其他 M032 型號需依實際 Flash／SRAM、pinmux、USB 與 LED 接線調整目標專案。

| 用途 | 原始碼入口 |
|---|---|
| Linux host 經 libusb 控制 M032 | [LinuxHost](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/LinuxHost) |
| UART 更新接收服務 | [linux/updater](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/linux/updater) |
| Windows UART 更新工具 | [src](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/src) |
| BSP／NuWriter 建置腳本 | [scripts](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/scripts) |

在 Ubuntu VM 的工作目錄取得原始碼：

```sh
git clone https://github.com/released/NUC980_Linux_USB_RGB_UART_Update.git
cd NUC980_Linux_USB_RGB_UART_Update
```

`git clone` 下載專案及版本紀錄，不會編譯或燒錄板卡；後續建置使用下方已配置的 Buildroot toolchain。

## 1. 主機、板卡與程式角色

```mermaid
flowchart TD
    accTitle: 完整安裝及 UART 應用程式更新的兩條路徑
    accDescr: Ubuntu VM 建置 Kernel、rootfs、啟動服務及 USB 控制程式，Windows NuWriter 初次安裝完整映像到空白 Flash。後續 Windows UART GUI 只傳應用程式到 Chili 的更新服務，USB Host 持續連接 M032。
    B["Ubuntu VM<br/>ARM compiler / Buildroot"] --> I["完整 NuWriter 檔案組<br/>含接收服務與 USB app"]
    I --> W["Windows NuWriter<br/>初次 Program / Verify"]
    W --> N["NUC980 Chili Linux<br/>UART4 receiver / libusb app"]
    B --> E["m032_rgb_usb ARM ELF"]
    E --> G["Windows UART GUI"]
    G -->|"J2 UART4"| N
    N -->|"USB Host"| M["M032 USB Device"]
    M --> L["SPI + PDMA / RGB LEDs"]
```

| 執行位置 | 負責的工作 |
|---|---|
| Ubuntu VM | 編譯 ARM 程式、建置 Linux 與 rootfs、產生完整交付組 |
| Windows NuWriter | 初次經 USB ISP 寫入空白 SPI NOR |
| Windows UART GUI | Linux 已開機後，傳送單一應用程式 ELF |
| Chili UART0 terminal | 開機 log、Linux 查詢與 USB CLI 操作 |
| Chili UART4 | 專用的二進位更新協定，不作 shell／getty |

## 2. Ubuntu 建置前提

Ubuntu VM 需已有已配置的 OpenNuvoton `buildroot_2024`，且完成首次 BSP/toolchain
建置。從全新的 VM 開始，可先依 [Chili 開發環境教學](https://released.github.io/slide_NUC980_Chili_Linux_6_6/)
完成 Ubuntu、Buildroot、Chili DTS、libusb 與 Kernel configure／完整 make。

必要設定：

- Board defconfig：`nuvoton_nuc980_chili_defconfig`。
- Linux：NUC980 Linux 6.6，Chili DTS 包含 `nuvoton/nuc980-chili`。
- Buildroot：libusb、CPIO、built-in initramfs 已啟用。
- Kernel：NUC980 USB Host、UART4、JFFS2、SPI NOR 與裝置節點管理已啟用。
- Compiler：既有 BSP 的 `arm-nuvoton-linux-gnueabi-gcc`；編譯時使用同一份 ARM sysroot。

將本專案 source 解壓到 Ubuntu 的 workspace；路徑避免空白，因為 Buildroot 的
post-build hook 欄位以空白分隔多支腳本。後續命令在**本專案根目錄**執行。

## 3. 產生每次建置的完整交付組

在 **Ubuntu VM** 執行：

```sh
sh scripts/build_product.sh "$HOME/workspace/NUC980/buildroot_2024"
```

此入口依序執行：

1. 建置 `m032_rgb_usb` 與 UART 更新接收程式。
2. 保存有變動的 BSP 設定／DTS 原檔，再加入本專案 post-build hook 與產品分區。
3. 重建 Kernel／DTB，執行完整 Buildroot make，讓本次 rootfs/app 重新納入 uImage。
4. 以獨立的最小 JFFS2 filesystem 初始化持久儲存分區；Linux rootfs 仍在 uImage 內。
5. 核對 uImage header／CRC、ARM ELF、U-Boot 地址、編譯後的 DTB 分區與 UART4 設定。
6. 產生 `build/nuwriter-時間戳/`；VM share 可寫時，複製同名檔案組並核對 SHA256。

**預期結果**：`PRODUCT BUILD OK`，資料夾內包含下表全部五項映像、兩支 Linux ELF、
`release.json`、`SHA256SUMS`、`NuWriter-plan.md`。`build_application.sh` 也會呼叫這個
完整流程，確保每次產品建置仍有可交付給空白 Flash 的檔案組。

**失敗出口**：以第一個 compiler／make／映像契約錯誤為準。打包失敗的資料夾會標示
`INCOMPLETE.txt`，不能用作燒錄組；既有成功交付組保留。建置腳本不會連線或改寫板卡。

### 產品 Flash 配置

`board/chili/layout.json` 是配置來源。本教學使用 **32 MiB SPI NOR、16 MiB Kernel 分區**；
Kernel 分區容納含 initramfs／服務／應用程式的 `uImage`。配置與 environment／DTB／映像須成套使用。

| 區域 | Flash offset | 保留大小 | 輸入檔 |
|---|---|---|---|
| U-Boot Loader | `0x00000000` | `0x00040000` | `u-boot.bin` |
| U-Boot environment | `0x00080000` | `0x00010000` | `env.txt`，由 NuWriter 轉換 |
| Kernel＋built-in rootfs | `0x00200000` | `0x01000000` | `uImage` |
| Chili DTB | `0x01200000` | `0x00010000` | `nuc980-chili.dtb` |
| 持久儲存 JFFS2 | `0x01210000` | `0x00df0000` | `rootfs.jffs2` |

`uImage` 中的 rootfs 已包含 libusb runtime、UART 接收服務、factory app、啟動設定與
命令入口。應用程式仍是使用者空間的 ELF，開機後作為檔案執行。

<a id="flash-partition-tutorial"></a>

### 分區教學：從 Flash 容量計算各區邊界

Flash offset 是相對於 SPI NOR 起點的 byte 位址。每個區域由 **起點 offset＋保留大小 size** 定義，
結束邊界為 `offset + size`，不包含該邊界本身。`1 MiB = 1,048,576 bytes`。

1. **確認總容量**：32 MiB＝33,554,432 bytes＝`0x02000000`，有效位址為 `0x00000000..0x01FFFFFF`。
2. **保留開機空間**：Kernel 從 `0x00200000` 開始，前 2 MiB 放 Loader、environment 與保留區。Loader 與 environment 使用上表各自的 offset，未使用空間不併入 Kernel。
3. **配置 Kernel**：16 MiB＝`0x01000000`。結束邊界為 `0x00200000 + 0x01000000 = 0x01200000`，下一區 DTB 由此開始。
4. **配置 DTB**：64 KiB＝`0x00010000`。結束邊界為 `0x01200000 + 0x00010000 = 0x01210000`，下一區 JFFS2 由此開始。
5. **計算 JFFS2 剩餘大小**：`0x02000000 - 0x01210000 = 0x00DF0000`，即 14,614,528 bytes。

| 區域 | 起點 | 結束邊界（不含） |
|---|---|---|
| Kernel | `0x00200000` | `0x01200000` |
| DTB | `0x01200000` | `0x01210000` |
| JFFS2 | `0x01210000` | `0x02000000` |

JFFS2 分區名稱仍為 `rootfs`，但本產品的 Linux 根 `/` 來自 `uImage` 的 initramfs。
此 JFFS2 掛在 `/mnt/mtdblock3`，用於持久儲存。

### 分區設定需同步的三個位置

| 位置 | 控制的內容 | 本範例的處理 |
|---|---|---|
| [`board/chili/layout.json`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/board/chili/layout.json) | offset、size、Flash 容量與 RAM 位址契約 | 產品配置原稿 |
| Chili DTS／編譯後 DTB | Linux 識別的 MTD partitions | `configure_bsp.py` 更新指定 SPI NOR node；`package_nuwriter.py` 核對實際 DTB |
| [`board/chili/environment.txt`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/board/chili/environment.txt) 與 NuWriter plan | U-Boot 的 Flash 讀取範圍，以及初次寫入位置 | 打包時核對 environment，產生同次交付寫入表 |

Chili DTS 的 SPI NOR 節點為 `/apb/spi@b0060000/flash@0`。其三個資料分區內容對應：

```dts
partition@1 {
    label = "kernel";
    reg = <0x00200000 0x01000000>;
};
partition@2 {
    label = "dtb";
    reg = <0x01200000 0x00010000>;
};
partition@3 {
    label = "rootfs";
    reg = <0x01210000 0x00DF0000>;
};
```

`reg` 內兩個值依序為 offset 與 size。其他儲存控制器可能也有名為 `kernel` 的分區；
修改與核對限定於這個 SPI NOR node，不以全檔取代同名標籤。

對應的 U-Boot environment 內容為：

```text
loadkernel=sf read 0x00007fc0 0x00200000 0x01000000
loaddtb=sf read 0x03000000 0x01200000 0x00010000
bootlinux=bootm 0x00007fc0 - 0x03000000
```

- `sf read` 的三個值是 **RAM 目的位址、Flash offset、讀取長度**。
- Kernel 在 Flash 的 offset 是 `0x00200000`；`0x00007FC0` 是 RAM 中 uImage header 的位置。
- DTB 在 Flash 的 offset 是 `0x01200000`，讀入 RAM 的 `0x03000000`。
- `bootm` 的 `-` 表示沒有另外提供 ramdisk 檔案；此配置的 initramfs 已在 Kernel 內。
- NuWriter Loader 的 execute address 是另一個 RAM 設定，不是上述 Flash offset。

### 分區配置的確認步驟

在 Ubuntu VM 的 **Buildroot 根目錄**執行：

```sh
KDIR=output/build/linux
grep -n -A 32 'flash@0' "$KDIR/arch/arm/boot/dts/nuvoton/nuc980-chili.dts"
stat -c '%n: %s bytes' output/images/uImage output/images/nuc980-chili.dtb
```

| 確認項目 | 判定方式 |
|---|---|
| 來源配置 | DTS 中的 NOR offset／size 與上表一致 |
| 映像容量 | 完整 `uImage` 不超過 16,777,216 bytes；DTB 不超過 65,536 bytes |
| 編譯後的配置 | 產品打包腳本讀取實際 DTB，核對三個 NOR 分區與 UART4 |
| 寫入表 | 同次產生的 `NuWriter-plan.md`、environment 與檔案組一致 |
| 板上結果 | `cat /proc/mtd` 顯示 Kernel `01000000`、DTB `00010000`、rootfs `00df0000` |

分區大小與檔案大小分別核對。例如 `uImage` 為 12,587,480 bytes 時，16 MiB 分區仍有
`16,777,216 - 12,587,480 = 4,189,736 bytes` 空間；後續加入程式或套件後重新讀取大小。
改變分區時，需重建並成套交付 DTB、environment 與映像；JFFS2 若已有版本／設定，先評估資料移轉與備份。

### 從 shared folder 匯入 Windows 專用資料夾

完整流程為 **Ubuntu VM 建置 → shared folder → Windows 專用 release → NuWriter／UART GUI**。
在 Windows 的本專案根目錄執行：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/import_release.ps1 -SourceDirectory (Read-Host 'Shared release folder')
```

在提示中輸入 shared folder 裡本次 `nuwriter-時間戳` 的完整路徑。腳本先核對九項檔案與
checksum，再複製到新的 `build/releases/nuwriter-時間戳/`，核對後才發布資料夾。
已存在的同名 release 不覆寫；缺檔或 hash 不符時停止。NuWriter 與 UART GUI 從此
專用資料夾選檔，避免混用不同 build 或使用尚未複製完成的共享內容。

## 4. 空白 SPI NOR：NuWriter 初次安裝

此步在 **Windows／板卡** 操作。使用該次交付資料夾，先核對 `SHA256SUMS`；確認
板型、DDR Init 與 32 MiB Flash。參考板已使用 `NUC980DR61YC.ini-V3.0`，NuWriter
版本需支援該板的 USB loader 與 SPI NOR。

1. 保留 UART0 console，暫時移開 M032 的 USB Host 連線。
2. 依板上標示切到 USB boot；Chili 參考設定 SW1.1／SW1.2 為 ON／ON，Reset 後由
   USB Device 連接埠接 Windows NuWriter。其他 board revision 依其 boot 表設定。
3. NuWriter 選 SPI，載入對應 DDR Init，Reconnect 後確認裝置連線與 Flash。
4. Flash 已含舊映像時，先保留完整備份，再以 NuWriter 將整顆 SPI NOR Erase，回到本流程的空白狀態。
   此操作會清除既有程式、應用程式版本與設定；已確認空白的 IC 可直接進入下一步。
5. 按以下順序逐項設定 **Image Type／offset**，執行 Program，再執行 Verify。

| 順序 | 檔案 | Image Type | Start offset | Execute address |
|---|---|---|---|---|
| 1 | `u-boot.bin` | Loader | `0x00000000` | `0x00e00000` |
| 2 | `env.txt` | Environment | `0x00080000` | 不適用 |
| 3 | `uImage` | Data | `0x00200000` | 不適用 |
| 4 | `nuc980-chili.dtb` | Data | `0x01200000` | 不適用 |
| 5 | `rootfs.jffs2` | Data | `0x01210000` | 不適用 |

- `env.txt` 是 NuWriter 的文字輸入；Environment 模式產生包含 CRC 的環境資料。
- `m032_rgb_usb`／`nu_uart_updated` 是 Linux ELF，已包在 rootfs 內，不另外當作 Data／Loader 寫入。
- 本流程使用獨立的五項輸入；Buildroot 的其他 `980image` 不屬於此交付組。
- `rootfs.jffs2` 是最小持久儲存初始映像；寫入此檔不等於清除完整 JFFS2 分區，因此初次安裝以空白 Flash 為前提。
- Verify 任一項失敗時，保留工具訊息並處理該項；不能由進度條推定整組 Verify 成功。
- 這是空白 Flash 安裝流程；既有產品的 JFFS2 包含應用程式與設定，重寫它會替換這些資料。

全部完成後，回到板上已確認的 SPI-NOR boot 設定，再 Reset。在 UART0 terminal
使用 115200 8N1 觀察 U-Boot、Linux 與更新服務。詳細輸入表也隨交付檔案保存為
`NuWriter-plan.md`，避免不同 build 的映像混用。

## 5. Linux 開機與更新服務確認

在 **Chili UART0 shell**，逐項執行：

```sh
uname -r
cat /proc/mtd
cat /proc/mounts
ls -l /dev/ttyS4
ps | grep '[n]u_uart_updated'
cat /mnt/mtdblock3/rgb-host/active
```

| 查詢 | 用途與預期 |
|---|---|
| `uname` | 確認目標已進入該次 Linux |
| `/proc/mtd` | Kernel 大小 `01000000`、DTB `00010000`、rootfs `00df0000` |
| `/proc/mounts` | `/mnt/mtdblock3` 是可寫的 JFFS2，根 `/` 仍為 RAM rootfs |
| `/dev/ttyS4` | UART4 裝置節點存在 |
| `ps` | 接收服務在前景由 BusyBox init 管理 |
| `active` | 一行 current／previous SHA256；首次 seed 的 previous 為 `-` |

原廠 Chili 的 `rcS` 不保證掃描 `S??*` 腳本。本專案在既有 board post-build hook 後
加入 `inittab` 的 `respawn` 項目，先確認 JFFS2 掛載，再啟動 UART4 服務。
服務故障／不存在時，先看 UART0 訊息、分區與 mount；不先格式化儲存分區。

## 6. UART4 接線與 PC GUI

| J2 | NUC980 訊號 | USB-UART adapter |
|---|---|---|
| pin10 | PC.9／UART4 TX | RX |
| pin11 | PC.10／UART4 RX | TX |
| pin12 | GND | GND |

使用 3.3V TTL，115200、8N1、無流控。只接 TX、RX、GND；J2 pin1 是 3.3V 電源，
pin2 是 1.8V 電源，這兩腳不接 adapter 電源。UART0 的開機 console 維持原接線。

Windows 開啟 `build/NUC980AppUpdater.exe`：

1. 選取 adapter 的 COM，按 **Query device**。
2. 查詢成功時顯示 `Device query completed. Port closes after this operation.`，
   並更新目標 ELF machine/class 與目前 SHA256。操作結束後 COM 關閉，畫面保留最近回覆。
3. 按 **Browse**，選本次交付資料夾的 `m032_rgb_usb`，按 **Update application**。
4. 觀察接收進度、驗證與提交結果；完成後 GUI 再查詢 active SHA256，確認與傳入檔案一致。
5. 下一次由 UART0 shell 執行 `m032_rgb_usb` 時，使用選定版本。

### Query device 結果判讀

| 畫面欄位 | 意義 |
|---|---|
| `Device query completed` | 已收到並通過協定檢查的 UART4 查詢回覆 |
| `Target machine 40 / ELF32` | Chili 的目標應用程式格式為 ARM、32 位元 ELF |
| `Active SHA256` | 目前選定版本的識別值，可與交付的 `m032_rgb_usb` SHA256 核對 |
| `Port closed` | 本次操作完成後已釋放 COM；再次操作時重新開啟 |

- UART0 console 顯示開機與接收服務啟動訊息，例如 `nu_uart_updated protocol1: /dev/ttyS4 115200 8N1`。
- Query 的二進位請求與回覆經 UART4 傳送；接收端目前不將逐次 Query 印到 UART0 或 `dmesg`。
- GUI 下方紀錄會保留先前操作的錯誤。判讀本次查詢時，核對最後一筆結果與更新後的目標欄位。
- Query 成功確認接收服務可通訊及目前版本，檔案更新與 USB 控燈各有後續的獨立確認步驟。

接收完成前可以取消。COMMIT 期間須等候結果；斷線／timeout 時先重新 Query active SHA256，
不能把沒有回覆視為沒有更新。選取已經 active 的相同 ELF 時，不重送資料。

**Select previous version** 會校驗並選回前一版，於下一次執行生效。此工具不會自動
終止已在執行的動畫程序，也不更新接收服務或 shared libraries。

## 7. 固定 USB 連線測試 M032

完成初次安裝後，Chili 的 USB Host 保留 J4 SHORT，接回 M032 application USB port。
後續 UART 更新不必再拔 USB。先使用板上實際的 firmware 分支。

在 **Chili UART0 shell**，自製 firmware 先作唯讀契約檢查：

```sh
m032_rgb_usb custom check
```

預期 custom descriptor matched、USB session OK、exit 0。再依實際 LED 數量與種類測試：

```sh
m032_rgb_usb custom static 6 grb 255 0 0 32
```

此例設定六顆 WS2812、低亮度紅色；LTST-E563CEGBW 選 `rgb`。觀察 M032 PB.13 UART
命令與 LED；USB transfer 成功不等於 LED 接線／輸出已確認。

<a id="rgb-command-list"></a>

### 自製 firmware：命令與參數

以下命令在 **Chili UART0 shell** 或已部署本程式的 Linux host 執行。
大寫欄位替換為實際參數；數值使用十進位。

```text
m032_rgb_usb --help
m032_rgb_usb custom check
m032_rgb_usb custom static COUNT ORDER R G B BRIGHTNESS
m032_rgb_usb custom effect COUNT ORDER EFFECT R G B SPEED BRIGHTNESS DIRECTION
m032_rgb_usb custom off
```

| CLI | 功能與 USB 操作 |
|---|---|
| `--help` | 顯示格式，不存取 USB |
| `custom check` | 讀取並比對 USB descriptor，不送 LED 控制命令 |
| `custom static` | 先送 SET_CONFIG，再以 SET_EFFECT 選 Static |
| `custom effect` | 先送 SET_CONFIG，再以 SET_EFFECT 選效果與參數 |
| `custom off` | 送 STOP，全部熄滅 |

| 欄位 | 範圍 | 用途 |
|---|---|---|
| `COUNT` | `1..10` | 實際控制顆數 |
| `ORDER` | `grb`／`rgb` | WS2812 使用 `grb`；LTST-E563CEGBW 使用 `rgb` |
| `R G B` | 各 `0..255` | 各 8-bit 色彩值，順序固定為邏輯 RGB |
| `BRIGHTNESS` | `0..255` | 全域亮度；0 全暗，255 為設定色彩的完整輸出 |
| `EFFECT` | `0..4` | Static、Breathing、Blink、Gradient、Flow |
| `SPEED` | `1..255` | 越大越快，數值不是毫秒 |
| `DIRECTION` | `0`／`1` | 協定的 Forward／Reverse 欄位；實際作用見效果表 |

### 靜態換色與亮度

下表固定 **六顆、GRB、亮度 32**。逐條執行即可切換顏色，不必先 off。

| 顏色 | RGB | 命令 |
|---|---|---|
| 紅 | 255／0／0 | `m032_rgb_usb custom static 6 grb 255 0 0 32` |
| 綠 | 0／255／0 | `m032_rgb_usb custom static 6 grb 0 255 0 32` |
| 藍 | 0／0／255 | `m032_rgb_usb custom static 6 grb 0 0 255 32` |
| 黃 | 255／255／0 | `m032_rgb_usb custom static 6 grb 255 255 0 32` |
| 青 | 0／255／255 | `m032_rgb_usb custom static 6 grb 0 255 255 32` |
| 洋紅 | 255／0／255 | `m032_rgb_usb custom static 6 grb 255 0 255 32` |
| 白 | 255／255／255 | `m032_rgb_usb custom static 6 grb 255 255 255 32` |
| 橙 | 255／80／0 | `m032_rgb_usb custom static 6 grb 255 80 0 32` |

下列 log 對照各條命令的 USB 傳送過程。截圖顯示傳送完成與資源釋放；LED 色彩另以實際燈條觀察。

<a id="rgb-static-red-log"></a>

#### 靜態紅色

```sh
m032_rgb_usb custom static 6 grb 255 0 0 32
```

![六顆 GRB 靜態紅色命令與兩筆 64-byte USB OUT log](assets/rgb-command-logs/01-static-red.jpg)

圖中先送 SET_CONFIG（count 6、GRB、亮度 32），再送 SET_EFFECT（Static、RGB 255／0／0）。

<a id="rgb-static-green-log"></a>

#### 靜態綠色

```sh
m032_rgb_usb custom static 6 grb 0 255 0 32
```

![六顆 GRB 靜態綠色命令與 USB 傳送完成 log](assets/rgb-command-logs/02-static-green.jpg)

RGB 改為 0／255／0；count、GRB 與亮度維持相同。

<a id="rgb-static-blue-log"></a>

#### 靜態藍色

```sh
m032_rgb_usb custom static 6 grb 0 0 255 32
```

![六顆 GRB 靜態藍色命令與 USB 傳送完成 log](assets/rgb-command-logs/03-static-blue.jpg)

RGB 改為 0／0／255；命令中的 R、G、B 順序固定，firmware 負責 GRB 線序轉換。

<a id="rgb-static-yellow-log"></a>

#### 靜態黃色

```sh
m032_rgb_usb custom static 6 grb 255 255 0 32
```

![六顆 GRB 靜態黃色命令與 USB 傳送完成 log](assets/rgb-command-logs/04-static-yellow.jpg)

RGB 255／255／0 同時啟用紅、綠分量，形成黃色。

<a id="rgb-static-white-log"></a>

#### 靜態白色

```sh
m032_rgb_usb custom static 6 grb 255 255 255 32
```

![六顆 GRB 靜態白色命令與 USB 傳送完成 log](assets/rgb-command-logs/05-static-white.jpg)

RGB 三個分量均為 255，仍由全域亮度 32 縮放輸出。

<a id="rgb-brightness"></a>

#### 亮度調整

亮度是獨立參數。例如將同一個紅色的亮度由 32 改為 128：

```sh
m032_rgb_usb custom static 6 grb 255 0 0 128
```

自訂色彩可直接填入任意 `0..255` 的 RGB 組合；所有顏色仍受全域亮度縮放。
CLI 每次接收完整設定，調亮度時重新送同一個顏色或效果命令，替換 `BRIGHTNESS`。

### 呼吸、閃爍、漸層與流動

| 效果 | EFFECT | RGB 的作用 | Speed 的作用 | Direction 的實際作用 |
|---|---|---|---|---|
| Static | 0 | 全部 LED 使用指定色 | 不使用 | 不使用 |
| Breathing | 1 | 指定色整體由暗至亮、再變暗 | 呼吸變化速度 | 不使用 |
| Blink | 2 | 指定色與熄滅交替 | 亮／滅切換速度 | 不使用 |
| Gradient | 3 | 指定色在各 LED 形成移動的明暗漸層 | 明暗波形移動速度 | 0 與 1 產生相同明暗波形 |
| Flow | 4 | 使用內建彩虹；RGB 欄位不參與運算 | 彩虹變化速度 | 1 反轉色序，位移方向維持相同 |

以下各命令**分開執行並觀察**；下一條命令會取代前一個效果。

| 效果範例 | 命令 |
|---|---|
| 紅色呼吸 | `m032_rgb_usb custom effect 6 grb 1 255 0 0 200 32 0` |
| 紅色閃爍 | `m032_rgb_usb custom effect 6 grb 2 255 0 0 128 32 0` |
| 綠色明暗漸層 | `m032_rgb_usb custom effect 6 grb 3 0 255 0 128 32 0` |
| 彩虹流動 | `m032_rgb_usb custom effect 6 grb 4 0 0 0 128 32 0` |

<a id="rgb-breathing-log"></a>

#### 紅色呼吸

```sh
m032_rgb_usb custom effect 6 grb 1 255 0 0 200 32 0
```

![紅色呼吸 effect 1、Speed 200、亮度 32 的 USB 命令 log](assets/rgb-command-logs/06-breathing-red.jpg)

SET_EFFECT 的 effect 為 1，Speed 200 在封包中是 `c8`；亮度 32 是 `20`。觀察整條由暗至亮再變暗。

<a id="rgb-blink-log"></a>

#### 紅色閃爍

```sh
m032_rgb_usb custom effect 6 grb 2 255 0 0 128 32 0
```

![紅色閃爍 effect 2、Speed 128、亮度 32 的 USB 命令 log](assets/rgb-command-logs/07-blink-red.jpg)

effect 為 2，RGB 維持紅色；觀察整條亮紅與熄滅交替。

<a id="rgb-gradient-log"></a>

#### 綠色明暗漸層

```sh
m032_rgb_usb custom effect 6 grb 3 0 255 0 128 32 0
```

![綠色明暗漸層 effect 3 與 RGB 0、255、0 的 USB 命令 log](assets/rgb-command-logs/08-gradient-green.jpg)

effect 為 3，指定綠色；觀察不同 LED 的綠色明暗分布隨時間移動。

<a id="rgb-flow-log"></a>

#### 彩虹流動

```sh
m032_rgb_usb custom effect 6 grb 4 0 0 0 128 32 0
```

![彩虹 Flow effect 4、RGB 欄位為零的 USB 命令 log](assets/rgb-command-logs/09-flow-rainbow.jpg)

effect 為 4，firmware 使用內建彩虹。此例 RGB 均為 0，觀察目標仍為多色流動。

<a id="rgb-effect-notes"></a>

- Breathing、Blink、Gradient 可換掉 RGB，使用靜態色表中的組合。
- Gradient 是單一指定色的明暗分布；多色彩虹選 Flow。Gradient 的 RGB 全為 0 時沒有亮燈輸出。
- Flow 的 RGB 為 0 仍顯示內建彩虹；亮度由 `BRIGHTNESS` 控制。
- Direction 欄位保留目前 firmware 行為：Gradient 的三角明暗波形對反相位置對稱，Flow 則反轉色相位置。兩者均不提供反轉移動方向的效果。
- 每次 `effect` 命令會重新開始動畫相位。效果由 M032 持續產生，Linux CLI 結束後仍會運作，直到新命令或 STOP。

例如將呼吸燈切為藍色，其他參數保持相同：

```sh
m032_rgb_usb custom effect 6 grb 1 0 0 255 200 32 0
```

<a id="rgb-off-log"></a>

#### 停止與關燈

停止任一效果：

```sh
m032_rgb_usb custom off
```

![custom off 送出單筆 STOP 命令並釋放 USB 介面的 log](assets/rgb-command-logs/10-off.jpg)

off 只送一筆 command `0x06` STOP，沒有顏色 payload；觀察全部 LED 熄滅。

<a id="rgb-command-results"></a>

### 命令結果與範圍

命令結束、terminal 回到 shell prompt 後，立即查詢結束碼：

```sh
echo $?
```

`0` 表示該命令成功結束。截圖未包含此數值，需另行查詢；中間若先執行其他命令，則取得其他命令的結束碼。

| Log 訊息 | 判讀 |
|---|---|
| `Custom RGB descriptor matched` | 裝置符合選定的自製協定 |
| `USB OUT 02 (64 bytes)` | 向 OUT endpoint `0x02` 傳送報告；後方只列前 12 bytes |
| `USB OUT completed` | 本次所有 USB OUT 已完成，仍需觀察 MCU／LED |
| `Kernel driver reattached` | 本程式接管的核心驅動已恢復 |
| `USB session OK` | 操作成功完成且 USB 資源已釋放 |

| 不符預期的情況 | 下一步 |
|---|---|
| 找不到 `0416:0125` | 核對 J4 SHORT、USB Host 與 M032 application USB 連接埠 |
| `descriptor mismatch` | 核對 M032 實際 firmware 與 `custom`／`vendor` profile，停止 LED 命令測試 |
| COM／USB 介面忙碌 | 確認其他程式是否占用同一介面，再重新執行查詢 |
| USB OUT 失敗或逾時 | 保存完整錯誤及 M032 UART；結果可能部分執行，不自動重送 |
| USB session 成功但燈色／效果不符 | 核對 count、RGB／GRB、亮度、MOSI 接線與 M032 PB.13 UART 命令 |

- 同時觀察 LED 與 M032 PB.13 UART；terminal log 不是 LED 實際畫面或動畫影片。
- 自製命令沒有 application ACK。傳輸失敗可能留下部分執行狀態；先保留錯誤與 MCU 輸出，不作自動重送。
- 此 CLI 提供全條靜態色與 MCU 內建效果。firmware 的 SET_PIXELS 逐顆資料命令尚無對應的 libusb CLI 子命令。

<a id="vendor-command-list"></a>

### 官方 firmware：命令與效果編號

此分支對應[官方 EC_M032_SPI_WS2812B_LED_Strip_V1.00](https://forum.nuvoton.com/zh/mcu-nudeveloper-ecosystem/bsp-example-code/12502)。M032 已燒錄官方 application 後，
先執行唯讀檢查，再測靜態色。切換 M032 firmware 不需要替換 Linux 應用程式。

<a id="vendor-data-flash"></a>

#### 官方範例的 MCU 與 Data Flash 配置

官方範例以 M032KI 板為起點。下列既有巨集採用**保留最後 2 KiB** 的配置，
起點依 `Flash 容量 − 保留容量` 計算，其中保留容量為 `0x800`。
保留容量是軟體配置；硬體的 Flash page 大小依 MCU 型號而異，不能一律視為 2 KiB。
這個 MCU 位址與前述 NUC980 SPI NOR 分區無關。

修改位置為官方 MCU 專案的 **`Global_Variable.h`**。以下以 M032SE 為例，只啟用一個定義：

```c
//#define DATA_FLASH_BASE 0x7F800  // for M032KI
#define DATA_FLASH_BASE 0x1F800   // for M032SE
//#define DATA_FLASH_BASE 0xF800   // for M032LD
```

官方範例會在開機時讀取保存的燈條設定。`SET_STRIPE`／`SET_MODE` 等設定 handler 呼叫
`Flash.c` 的 `WriteNewSetting()`，擦除設定頁並寫入參數，供下次開機使用。

- Data Flash 與程式共用 MCU 內部 Flash，需在 linker 配置保留設定區。
- 設定命令涉及 Flash 擦寫；不以反覆設定 mode 的方式進行高頻逐幀串流。
- 此定義只影響官方 M032 firmware，不改動 Linux host 封包或 Chili 的外部 SPI NOR 分區。

| MCU／Flash 容量 | Data Flash 起點 | LED 設定保留範圍 | 應用程式可用範圍 |
|---|---|---|---|
| M032KI、512 KiB 配置 | `0x7F800` | `0x7F800..0x7FFFF` | `0x00000..0x7F7FF` |
| M032SE3AE、128 KiB | `0x1F800` | `0x1F800..0x1FFFF` | `0x00000..0x1F7FF` |
| M032LD2AE、64 KiB | `0xF800` | `0xF800..0xFFFF` | `0x0000..0xF7FF`（62 KiB） |
| M032TD2AE、64 KiB | `0xF800` | `0xF800..0xFFFF` | `0x0000..0xF7FF`（62 KiB） |

**若改為只保留最後一個 Flash page，需重新計算：**

| MCU／Flash 容量 | 一個 page | 最後一頁起點計算 |
|---|---|---|
| M032KI、512 KiB 配置 | 2,048 bytes（`0x800`） | `0x80000 − 0x800 = 0x7F800` |
| M032SE3AE、128 KiB | 512 bytes（`0x200`） | `0x20000 − 0x200 = 0x1FE00` |
| M032LD2AE、64 KiB | 512 bytes（`0x200`） | `0x10000 − 0x200 = 0xFE00` |
| M032TD2AE、64 KiB | 512 bytes（`0x200`） | `0x10000 − 0x200 = 0xFE00` |

- `Flash.c` 的 `WriteNewSetting()` 只儲存兩條燈帶共 **32 bytes**：八筆 32-bit 寫入，位移為 `0..28`。`ReadStoredSetting()` 讀取同一範圍；目前資料可容納於一個 512-byte page。
- M032SE／LD 保留 2 KiB 時佔四頁；保留一頁時只佔 512 bytes。原有 `0x1F800`／`0xF800` 仍為合法配置，兩種配置的保留容量不同。
- 每次 `WriteNewSetting()` 只呼叫一次 `FMC_Erase(Data_Address)`，擦除資料所在的一頁；保留四頁不代表每次擦除四頁。
- 上方巨集與下方移植步驟維持現有 2 KiB 配置。改用單頁起點時，需同步調整 `DATA_FLASH_BASE`、linker 程式範圍與 CONFIG1，並處理原設定資料的移轉；不只修改位址常數。
- 單頁配置在此作計算說明，未代表已完成該配置的 MCU 建置或實機驗證。

M032LD2AE 的 Flash／SRAM 容量為 64 KiB／8 KiB，見 [Nuvoton 產品資料](https://www.nuvoton.com/products/microcontrollers/arm-cortex-m0-mcus/m032-series/m032ld2ae/?tab=1)。

M032LD2AE 移植需一併核對下列設定；使用 M032SE 時保留對應的 `0x1F800` 與該型號容量：

- `Global_Variable.h`：`DATA_FLASH_BASE` 使用 `0xF800`。
- Keil Target／Flash programming algorithm：選擇 `M032LD2AE`；SRAM 起點 `0x20000000`、大小 `0x2000`。
- Linker 的實際輸出範圍：限制程式於 `0x0000..0xF7FF`，避免程式與 LED 設定重疊；核對 linker command／scatter file 與產生的 map。
- FMC：64 KiB 機種的硬體擦除頁為 **512 bytes**；預留 2 KiB 等於 4 頁。此版本 BSP 的 `PAGE_SIZE_2048` 與 `FMC_FLASH_PAGE_SIZE` 需依目標機種調整，不能把保留區大小當成擦除頁大小。頁大小依據見 [M031／M032 Datasheet，FMC 章節](https://www.nuvoton.com/export/resource-files/DS_M031_Series_EN_Rev1.02.pdf#page=132)。
- `main.c` 的 `Set_Data_Flash_Base()`：核對 CONFIG0 的 Data Flash enable 與 CONFIG1 起點；設定不同時會更新 CONFIG 並重置 MCU。
- RAM：官方範例保留兩條燈帶的緩衝區。Linux 命令填入 6 顆不會縮小編譯時的緩衝區；8 KiB SRAM 仍需核對 RW／ZI、stack／heap 與執行期用量。

<a id="vendor-clock-compatibility"></a>

#### M032LD／TD／TC：PLL、SPI 時脈與 PDMA 差異

目標 MCU 為 **M032TD2AE（QFN33、64 KiB Flash／8 KiB SRAM）**。
以下同時列出 LD EVB 與其他型號的移植差異；LD／TD 的 Flash 容量相同，單頁設定區起點皆為 `0xFE00`。

M032 系列的時脈與周邊依完整型號而異。以下規格依據
[M031／M032 Datasheet 的 M032Tx／Lx／Sx 選型表](https://www.nuvoton.com/export/resource-files/DS_M031_M032_Series_EN_Rev2.02.pdf#page=27)。

| 完整型號 | PLL | PDMA |
|---|---|---|
| M032SE3AE | 96 MHz | 5 channels（0..4） |
| M032LD2AE | 無 | 5 channels（0..4） |
| M032TD2AE | 無 | 5 channels（0..4） |
| M032TC1AE | 無 | 無 |

- 原廠範例的 `main.c` 啟動 96 MHz PLL；`Serial_LED.c` 的 `Bar1_Initial()` 將 SPI0 時脈選為 PLL。移植至 **M032LD2AE／M032TD2AE／M032TC1AE** 時，停用這段 PLL 啟動與 PLL ready 等待，並將 SPI0 clock source 改為 **HIRC**（`CLK_CLKSEL2_SPI0SEL_HIRC`）。
- USB Device 使用 HIRC 48 MHz，因此 USB 能連線仍不足以證明 SPI0 的時脈來源正確。既有 BSP 的 `CLK_WaitClockReady()` 會逾時回傳；原範例沒有檢查該回傳值，可能繼續執行到 USB 初始化。
- PA.0／D11 對應 stripe 1 的 **SPI0 TX／PDMA channel 0**。stripe 2 則使用 PA.10／USCI0 TX／channel 1；PDMA channel 編號與周邊 request source 編號是不同欄位。
- 更換時脈來源後，依 `SPI_Open()` 的整數分頻重算實際頻率。SPI0 以 HIRC 48 MHz、7 MHz 請求值時，`CLKDIV=6`，實際為 `48 MHz / 7 = 6.857143 MHz`；`0xC0` 的高／低時間約為 `291.667 / 875 ns`，`0xFC` 則約為 `875 / 291.667 ns`。
- SPI0 的頻率設定與 stripe 2 的 USCI0 設定分開處理，避免只測 PA.0 時連帶改動另一輸出通道。
- **M032TC1AE 缺少 PDMA**：停用 PLL 後仍不能直接使用這份 SPI＋PDMA 範例；需另改為 SPI polling／interrupt 等資料傳送方式，並重新確認 CPU、RAM 與 LED 波形時序。
- 上述為移植條件；各目標韌體仍需重新建置並量測 PA.0／燈條 DIN 的波形，確認實際 LED 控制。Linux host 的 USB 命令格式不因這些 MCU 時脈設定而改變。

##### 修改位置與截圖

<a id="clock-disable-pll-shot"></a>

1. **`main.c`／`SYS_Init()`：移除 PLL 啟動與等待。** 下圖標黃的是原始的 `CLK_EnablePLL()` 與 PLL ready 等待；無 PLL 的型號不執行這兩段。HIRC 啟動、HCLK 選擇與 USB 的 HIRC 48 MHz 配置保留。

![main.c 的 SYS_Init 原始 PLL 啟動與 PLL ready 等待區塊，無 PLL 型號需移除這兩段](assets/m032-clock-porting/01-disable-pll.png)

<a id="clock-spi0-hirc-shot"></a>

2. **`Serial_LED.c`／`Bar1_Initial()`：SPI0 clock source 改為 HIRC。** 下圖上半部為原始 PLL 設定，下半部為 HIRC 設定。只移除 `main.c` 的 PLL 初始化，SPI0 仍選 PLL 時，LED 輸出路徑仍未完成移植。

![Serial_LED.c 的 Bar1_Initial 對照：上方 SPI0 選 PLL，下方改用 HIRC 48 MHz](assets/m032-clock-porting/02-spi0-hirc.png)

`device.h` 同步定義 SPI0 的 7 MHz 請求值，並由 `Bar1_Initial()` 的 `SPI_Open()` 使用這個常數。
其實際輸出約為 6.857 MHz；不是將 7 MHz 當成量測結果。

<a id="clock-data-flash-shot"></a>

3. **`Global_Variable.h`：選擇對應容量與保留策略的 Data Flash 起點。** 下圖為單頁配置：M032KI 512 KiB 使用 `0x7F800`、M032SE3AE 使用 `0x1FE00`、M032LD2AE 使用 `0xFE00`，只啟用其中一個巨集。

![Global_Variable.h 的單頁 Data Flash 配置：KI 7F800、SE 1FE00 為註解，LD FE00 為啟用](assets/m032-clock-porting/03-data-flash-one-page.png)

截圖的 SE／LD 起點採用 **512-byte 單頁保留**，與前述 `0x1F800`／`0xF800` 的 **2 KiB 保留**不同。
M032TD2AE 的 Flash 容量與 LD2AE 相同，採單頁配置時也使用 `0xFE00`。
切換時同步核對 CONFIG1、linker 程式範圍與原設定資料處理；Data Flash 位址調整不會取代 SPI 時脈修正。

本章 USB log 對應既有 EVB 測試；M032LD2AE 的板級接線、建置與實際運行需另行確認。
USB host 的命令格式不因 Data Flash 起點而改變。

```sh
m032_rgb_usb vendor check
```

預期為 `Vendor LED descriptor matched`、84-byte report descriptor 與 exit 0。
目前 CLI 固定控制 **stripe 1／PA.0**，關閉 AP Sync，顆數限制為 `1..10`。

<a id="vendor-check-log"></a>

![vendor check 讀取 84-byte descriptor 並恢復核心驅動的 log](assets/rgb-vendor-logs/01-check.jpg)

此圖只核對官方 report 格式，未送 LED 控制命令。以下控制 log 的 8 bytes 與 descriptor 的 84 bytes 是不同長度。

```text
m032_rgb_usb vendor static COUNT ORDER R G B BRIGHTNESS
m032_rgb_usb vendor effect COUNT ORDER EFFECT R G B SPEED BRIGHTNESS DIRECTION
m032_rgb_usb vendor off
```

顆數、order、RGB、亮度及 direction 的輸入範圍與 CLI 參數表相同；官方 `EFFECT` 為 `0..10`。
靜態色可沿用色表的 RGB，將命令中的 `custom` 改為 `vendor`。

<a id="vendor-log-capture"></a>

#### 官方 log 擷取順序

先完成上方 `vendor check`。以下每條分開執行，回到 shell prompt 後輸入 `echo $?`；
畫面包含完整命令、USB OUT、session 結果及結束碼。LED 的實際色彩／動畫另作觀察。

| 順序 | 功能 | 官方命令 |
|---:|---|---|
| 1 | 紅色 | `m032_rgb_usb vendor static 6 grb 255 0 0 32` |
| 2 | 綠色 | `m032_rgb_usb vendor static 6 grb 0 255 0 32` |
| 3 | 藍色 | `m032_rgb_usb vendor static 6 grb 0 0 255 32` |
| 4 | 黃色 | `m032_rgb_usb vendor static 6 grb 255 255 0 32` |
| 5 | 白色 | `m032_rgb_usb vendor static 6 grb 255 255 255 32` |
| 6 | 紅色呼吸 | `m032_rgb_usb vendor effect 6 grb 2 255 0 0 128 32 0` |
| 7 | 紅色閃爍／Strobe | `m032_rgb_usb vendor effect 6 grb 3 255 0 0 128 32 0` |
| 8 | Wave 色彩漸變 | `m032_rgb_usb vendor effect 6 grb 7 0 0 0 128 32 0` |
| 9 | Rainbow 彩虹流動 | `m032_rgb_usb vendor effect 6 grb 10 0 0 0 128 32 0` |
| 10 | 關燈 | `m032_rgb_usb vendor off` |

<a id="vendor-static-red-log"></a>

#### 官方靜態紅色

```sh
m032_rgb_usb vendor static 6 grb 255 0 0 32
```

![官方靜態紅色，SET_STRIPE 與 SET_MODE 11 的八個 byte](assets/rgb-vendor-logs/02-static-red.jpg)

第二筆 `03 01 11 ff 00 00 20 80`：Static＝`11`，RGB＝`ff 00 00`，亮度＝`20`。

<a id="vendor-static-green-log"></a>

#### 官方靜態綠色

```sh
m032_rgb_usb vendor static 6 grb 0 255 0 32
```

![官方靜態綠色，SET_MODE 的 RGB 欄位為 00 ff 00](assets/rgb-vendor-logs/03-static-green.jpg)

SET_MODE 的 byte 3..5 改為 `00 ff 00`，count 與亮度維持相同。

<a id="vendor-static-blue-log"></a>

#### 官方靜態藍色

```sh
m032_rgb_usb vendor static 6 grb 0 0 255 32
```

![官方靜態藍色，SET_MODE 的 RGB 欄位為 00 00 ff](assets/rgb-vendor-logs/04-static-blue.jpg)

SET_MODE 的 byte 3..5 改為 `00 00 ff`；GRB 線序不改變此處的 RGB 欄位順序。

<a id="vendor-static-yellow-log"></a>

#### 官方靜態黃色

```sh
m032_rgb_usb vendor static 6 grb 255 255 0 32
```

![官方靜態黃色，SET_MODE 的 RGB 欄位為 ff ff 00](assets/rgb-vendor-logs/05-static-yellow.jpg)

RGB 為 `ff ff 00`，數位輸出再依亮度 32 縮放。

<a id="vendor-static-white-log"></a>

#### 官方靜態白色

```sh
m032_rgb_usb vendor static 6 grb 255 255 255 32
```

![官方靜態白色，SET_MODE 的 RGB 欄位為 ff ff ff](assets/rgb-vendor-logs/06-static-white.jpg)

RGB 為 `ff ff ff`，Brightness byte 仍是 `20`，不是把每個顏色直接輸出為最大值。

<a id="vendor-breathing-log"></a>

#### 官方紅色呼吸

```sh
m032_rgb_usb vendor effect 6 grb 2 255 0 0 128 32 0
```

![官方紅色呼吸，SET_MODE 的 mode byte 為 12](assets/rgb-vendor-logs/07-breathing-red.jpg)

![同一官方紅色呼吸命令的補充截圖，mode byte 仍為 12](assets/rgb-vendor-logs/08-breathing-red-repeat.jpg)

兩張截圖的命令與參數相同：MODE＝2，wire byte＝`0x10 + 2 = 12`。它們記錄 USB 傳送，不是呼吸動畫影片。

<a id="vendor-strobe-log"></a>

#### 官方紅色閃爍

```sh
m032_rgb_usb vendor effect 6 grb 3 255 0 0 128 32 0
```

![官方 Strobe mode 3，SET_MODE 的 mode byte 為 13](assets/rgb-vendor-logs/09-strobe-red.jpg)

mode byte＝`13`，RGB＝紅色，Speed＝128、亮度＝32。

<a id="vendor-wave-log"></a>

#### 官方 Wave 色彩漸變

```sh
m032_rgb_usb vendor effect 6 grb 7 0 0 0 128 32 0
```

![官方 Wave mode 7，SET_MODE 的 mode byte 為 17](assets/rgb-vendor-logs/10-wave.jpg)

mode byte＝`17`；Wave 使用內建色彩，且原廠本版未套用 Brightness。此圖不代表其光度已按 32 縮放。

<a id="vendor-rainbow-log"></a>

#### 官方 Rainbow 彩虹流動

```sh
m032_rgb_usb vendor effect 6 grb 10 0 0 0 128 32 0
```

![官方 Rainbow mode 10，SET_MODE 的 mode byte 為 1a](assets/rgb-vendor-logs/11-rainbow.jpg)

十進位 MODE＝10，wire byte＝`0x10 + 10 = 1a`，不是 `10`。

<a id="vendor-off-log"></a>

#### 官方關燈

```sh
m032_rgb_usb vendor off
```

![官方 off 只送 SET_MODE Off，完整內容為 03 01 10 00 00 00 00 80](assets/rgb-vendor-logs/12-off.jpg)

只送一筆 `03 01 10 00 00 00 00 80`，保留原有燈條配置；觀察全部 LED 熄滅。

<a id="vendor-packet-example"></a>

紅色靜態命令的預期 USB OUT 內容如下，兩筆均為 8 bytes：

```text
SET_STRIPE: 02 01 06 00 00 00 00 00
SET_MODE:   03 01 11 ff 00 00 20 80
```

`11` 是 `0x10 + Static(1)`，`20` 是亮度 32，`80` 是預設 Speed 128。
上方官方截圖可逐 byte 對照此例。截圖未含 `echo $?` 的數值或 LED 實拍，這兩項仍分別確認。

#### 官方完整模式參考

下表範例固定六顆、GRB、亮度 32，逐條執行與觀察：

| 官方效果 | EFFECT | 命令 |
|---|---|---|
| Off | 0 | `m032_rgb_usb vendor off` |
| Static | 1 | `m032_rgb_usb vendor static 6 grb 255 0 0 32` |
| Breathing | 2 | `m032_rgb_usb vendor effect 6 grb 2 255 0 0 128 32 0` |
| Strobe | 3 | `m032_rgb_usb vendor effect 6 grb 3 255 0 0 128 32 0` |
| Cycling | 4 | `m032_rgb_usb vendor effect 6 grb 4 0 0 0 128 32 0` |
| Random | 5 | `m032_rgb_usb vendor effect 6 grb 5 0 0 0 128 32 0` |
| Music | 6 | `m032_rgb_usb vendor effect 6 grb 6 0 0 0 128 32 0` |
| Wave | 7 | `m032_rgb_usb vendor effect 6 grb 7 0 0 0 128 32 0` |
| Spring | 8 | `m032_rgb_usb vendor effect 6 grb 8 255 0 0 128 32 0` |
| Water | 9 | `m032_rgb_usb vendor effect 6 grb 9 255 0 0 128 32 0` |
| Rainbow | 10 | `m032_rgb_usb vendor effect 6 grb 10 0 0 0 128 32 0` |

- Static、Breathing、Strobe、Spring、Water 使用指定 RGB；Cycling、Random、Wave、Rainbow 使用內建色彩。
- 官方本版的主要時間型動畫，Speed 越大越慢；與自製版本相反。各模式公式不同，同值不代表相同週期。
- Music 命令只選模式。原廠工具另傳 SET_VOLUME 音量資料；目前 CLI 沒有音量串流，不能由此命令取得音樂同步效果。
- 原廠 `FUNC_Wave()` 的色彩輸出沒有套用 Brightness；傳入 32 不代表此模式會按亮度 32 縮放。
- Direction 由各官方效果實作處理，Static／Breathing／Strobe 等全條同色效果沒有方向差異。
- 官方設定命令呼叫 `WriteNewSetting()` 寫入 M032 Flash；單次測試後觀察，不放入高頻換色／動畫循環。

### 需求與兩種協定的對照

| 需求 | 自製 `custom` | 官方 `vendor` |
|---|---|---|
| 靜態換色 | `static`，內部 effect 0 | `static`，內部 mode 1 |
| 亮度 | 靜態及五種效果的亮度參數 | 亮度參數由各模式套用；Wave 有上述限制 |
| 呼吸 | effect 1 | mode 2 |
| 閃爍 | effect 2／Blink | mode 3／Strobe |
| 漸層 | effect 3，指定色的空間明暗漸層 | 無同名等價模式；Wave 7 為全條色彩漸變 |
| 流動／彩虹 | effect 4／Flow | mode 10／Rainbow |
| 熄滅 | STOP 命令 | Off mode 0 |

### 底層封包參考

| 協定 | 設定燈條 | 設定模式 | 格式 |
|---|---|---|---|
| 自製 | command `0x02` SET_CONFIG | command `0x05` SET_EFFECT | 64 bytes，A5 header、CRC-8，無 Report ID |
| 官方 | Report ID `0x02` SET_STRIPE | Report ID `0x03` SET_MODE | 8 bytes，含 Report ID，無自製 A5／CRC 格式 |

完整 header／payload 的每個 byte、custom 的零填充／CRC、官方 Report ID／mode offset、
RGB／亮度縮放及原廠擴充格式，集中於 [USB 逐 byte 格式與色彩／亮度](usb-protocol.html)。

兩種 firmware 共用 VID/PID `0416:0125`，但 descriptor 與封包不同。
CLI 每次核對指定 profile 後才送 LED 命令，不能只替換效果編號便混用。
完整操作與建置見[USB 協定與操作](libusb.html)。

## 8. 其他 Linux SoC

<a id="linux-rd-source"></a>
<a id="linux-source"></a>

### Linux 參考原始碼與建置入口

Linux/libusb 的主範例是 **`LinuxHost/src/usb_control.c`**，其中 `main()` 呼叫
`rgb_usb_control_run()` 解析 CLI。原始碼依用途分開：

| 檔案 | 參考重點 |
|---|---|
| `LinuxHost/src/usb_control.c` | CLI、`custom_command()`、`vendor_command()`、USB OUT 與自製命令節奏 |
| `LinuxHost/src/usb_probe.c` | `RGB_USB_SessionRun()`，枚舉、descriptor 核對、detach／claim／release／reattach |
| `LinuxHost/src/usb_session.h` | custom／vendor profile、session callback 介面 |
| `LinuxHost/src/rgb_protocol.c` | 自製 64-byte frame 建立與 CRC-8 |
| `LinuxHost/src/rgb_protocol.h` | 自製命令 ID、frame 常數與封包函式宣告 |
| `LinuxHost/Makefile` | `usb` 目標，連結 libusb-1.0，編譯上述三支 C |
| `LinuxHost/QUICKSTART.md` | Linux 建置、ABI／runtime 條件與逐項測試 |

跨平台整合可使用整個 [LinuxHost](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/LinuxHost) 資料夾。只整合目前 libusb 程式時，使用上表三支 C、
兩個 header 及 Makefile；無需 Windows MFC GUI 或 NUC980 UART 更新服務。

已安裝 compiler、pkg-config、libusb-1.0 development files 的 Linux 主機，從專案根目錄建置：

```sh
make -C LinuxHost usb
```

產物為 `LinuxHost/m032_rgb_usb`。Makefile 預設目標是既有 hidraw player；
libusb 範例使用明確的 **`usb`** 目標。`RGB_USB_PROBE_NO_MAIN` 由此目標設定，
避免同時編入 probe 的獨立測試入口。

- 客戶 SoC 交叉編譯需指定其 `CROSS_COMPILE`，並讓 `PKG_CONFIG` 指向目標 libusb sysroot。
- C99、CPU／ABI、dynamic loader、libc 與 libusb 必須符合目標 Linux；ARM ELF 不直接用於其他 CPU。
- `LinuxHost/src/main.c` 是既有 hidraw player 的入口；目前 libusb CLI 的入口在 `usb_control.c`。
- Chili 的每次產品建置仍走第 3 節完整映像流程，輸出整組 NuWriter 輸入及 UART ELF。
- 整合至既有服務時，可參考 session callback 與兩種封包函式，保留 descriptor、參數範圍檢查及資源清理流程。

### 平台整合範圍

- `LinuxHost` 的 libusb application 不含 NUC980 暫存器／BSP 呼叫。
- 客戶平台使用自己的 compiler、sysroot、libusb 與對應 ELF／C-library ABI 建置。
- UART receiver 使用 POSIX tty／filesystem；需調整裝置節點、持久儲存路徑與 init 整合。
- `board/chili`、NuWriter 與本章 Flash 配置屬 NUC980 參考平台，其他 SoC 使用其自己的系統部署方式。

參考 [Buildroot](https://github.com/OpenNuvoton/buildroot_2024)、
[NuWriter](https://github.com/OpenNuvoton/NUC980_NuWriter) 與
[Chili 平台資料](https://www.nuvoton.com/products/iot-solution/iot-platform/numaker-rtu-nuc980/)。

[回到指南首頁](index.html)
