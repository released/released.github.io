[指南首頁](index.html) · [上一章：編譯](build.html) · [下一章：libusb](libusb.html)

<a id="article_top"></a>

# Chili 開機與 USB Host

本章確認 UART0、開機元件、VM 檔案傳輸與 USB 枚舉。空白 Flash 的完整安裝與
實際寫入表集中於[產品映像安裝](product-uart.html)，使用同一次建置的五項 NuWriter 輸入。

| 參考板硬體 | 配置 |
|---|---|
| 板卡 | NUC980 Chili／NuMaker-RTU-NUC980 |
| MPU／DDR | NUC980DR61YC／64 MiB |
| SPI NOR | W25Q256JV，256 Mbit＝32 MiB |
| DDR Init | 配合實體 DR61YC；參考為 `NUC980DR61YC.ini-V3.0` |
| 產品 Kernel 分區 | **16 MiB**，由 `board/chili/layout.json` 管理 |

<a id="boot-chain"></a>

## 1. 從上電到 Linux 應用程式

```mermaid
flowchart TD
    accTitle: Chili 開機及應用程式的責任分工
    accDescr: Boot ROM 啟動 U-Boot。U-Boot 載入 Kernel 與 DTB，Kernel 掛載內建根檔案系統並啟動 BusyBox init。啟動服務掛載持久儲存，啟動 UART 接收端；使用者從 shell 執行 USB 控制程式。
    R["Boot ROM／Boot mode"] --> U["U-Boot：載入 uImage 與 DTB"]
    U --> K["Linux Kernel：初始化硬體"]
    K --> F["內建 rootfs／BusyBox init"]
    F --> S["掛載 JFFS2／啟動 UART4 服務"]
    F --> A["Shell：執行 m032_rgb_usb"]
    A --> M["USB Host → M032 → RGB LED"]
```

- Kernel 管理 CPU、記憶體及驅動；DTB 描述板卡硬體與 Flash 分區。
- 本產品的 rootfs 內建於 `uImage`，包括 libusb、USB application 與更新接收服務。
- JFFS2 保存更新後的應用程式版本及 active 狀態；UART 更新不替換 Kernel 或接收服務。
- CAN、PWM、GPIO 或 I²C 可整合在同一支應用程式，也可由多個服務分工。啟動時機由 shell、init 或既有管理服務的設定決定。

<a id="connections"></a>

## 2. UART0 console 與 USB 接頭

| 接頭／介面 | 用途 | 操作條件 |
|---|---|---|
| CON2 Debug VCOM | Windows terminal 讀 U-Boot／Kernel log、執行 Linux shell | 115200、8N1、無流控；VCOM 留給 Windows |
| CON3 USB Host | 連接 M032 的 application USB port | Chili USB0 Host 接法需 **J4 pin 1–2 SHORT** |
| CON4 USB Device／ISP | Windows NuWriter 初次安裝 | 與 CON3 共用 USB0，Host 使用時移除到 PC 的 Device 線 |
| J2 UART4 | Windows UART updater 傳送 Linux ELF | PC.9 TX、PC.10 RX、GND；3.3V TTL，詳見產品安裝章節 |

接頭、電源與開關以板卡 revision 的[原廠 User Manual](https://www.nuvoton.com/export/resource-files/en-us--UM_NuMaker_RTU_NUC980_EN_Rev1.21.pdf)及電路圖為準。
J4 是 USB0_ID 的 Host role 設定；改動前先斷電，依板卡供電規劃恢復上電。

1. CON2 接 Windows，從裝置管理員辨識新增 COM，使用 PuTTY／Tera Term 開啟。
2. 若 VMware 詢問 USB 裝置歸屬，將 Debug VCOM 留在 Windows。
3. 核對 COM、115200／8N1／無流控；保存收到的開機文字。
4. M032 使用其 application USB 接頭。Nu-Link 的 ICE USB 接頭提供燒錄／除錯，不是 RGB firmware 的 USB device port。

<a id="baseline"></a>

## 3. 辨識目前執行階段

| 畫面 | 代表的階段 | 接續操作 |
|---|---|---|
| IBR／SPI-NOR 後持續列印 Timer 秒數 | 原有 Non-OS 程式正在執行 | 依產品安裝章節從 USB ISP 安裝完整 Linux 映像 |
| U-Boot banner 與 `=>` | bootloader console | 查詢版本、environment、DRAM |
| Linux banner 後出現 shell | 已進入 Linux 使用者空間 | 執行本章開機與 USB 查詢 |

更新前保留既有程式、設定與必要 Flash 備份。NuWriter 的 Read 備份需核對起點、實際長度與 SHA256；
本板整顆 SPI NOR 為 **33,554,432 bytes**。備份不等於已驗證可以回復，仍需保留對應的板卡／DDR 配置。

<span id="第一次連接-windows-console"></span>
<span id="原有程式為-non-os-範例時使用-nuwriter-usb-isp"></span>
<span id="32-mib-spi-nor-的完整-read-備份"></span>
<span id="在-ubuntu-核對本地-dts"></span>
<span id="分區容量與映像大小的對照"></span>
<span id="ram-root-與-initramfs-配置"></span>
<span id="核對輸出-dtb-與映像-sha256"></span>
<span id="dtc-warning-的判讀"></span>
<span id="準備寫入表前核對新-u-boot-的編譯參數"></span>
<span id="u-boot-參數與候選寫入表"></span>
<span id="打包映像與驗證資料帶回-windows"></span>
<span id="輸入檔與靜態記憶體範圍"></span>
<span id="windows-nuwriter只寫入-u-boot"></span>
<span id="u-boot-console確認版本與-live-ram"></span>
<span id="ram-配置與-environment"></span>
<span id="windows-nuwriter寫入其餘三項"></span>
<span id="回到-spi-nor-啟動-linux"></span>
<span id="完整產品安裝與-uart-更新"></span>

<a id="uboot"></a>

## 4. 核對 U-Boot、映像與分區

已有 `=>` prompt 時，在 **U-Boot console** 逐項查詢：

```text
version
printenv
bdinfo
```

| 命令 | 用途與預期 |
|---|---|
| `version` | 顯示實際 U-Boot 版本；與交付來源對照 |
| `printenv` | 顯示 bootcmd、bootargs、讀取長度與 RAM 位址；此查詢不保存變更 |
| `bdinfo` | 查 DRAM 起點、容量及 U-Boot relocation 資訊；參考板應識別 64 MiB |

<a id="uboot-first-check"></a>

### 初次安裝使用完整交付組

本範例以**空白 SPI NOR**安裝五項輸入：Loader、environment、uImage、Chili DTB、初始 JFFS2。
完整步驟及 Program／Verify 欄位見[產品安裝章節](product-uart.html)。

| 位址種類 | 意義 | 本產品範例 |
|---|---|---|
| Flash offset | 檔案存放於外部 SPI NOR 的位置 | Kernel `0x00200000`；DTB `0x01200000` |
| 分區大小 | Flash 中保留的長度 | Kernel `0x01000000`＝16 MiB |
| RAM load／entry | bootloader 讀取後放置及跳轉的位置 | 依當次 uImage header／environment 核對 |
| Loader execute address | Boot ROM／loader 的執行設定 | 由配套 NuWriter plan 指定，與 Flash offset 分開 |

本教學統一使用 16 MiB Kernel 分區。容量與各區邊界的計算、DTS 及 environment 的對應，
見[分區教學](product-uart.html#flash-partition-tutorial)；映像與寫入參數使用同次交付組。
本例 `uImage` 已包含 rootfs 與應用程式；Linux ELF 不作為 Kernel 映像直接寫入 Flash。

<a id="linux-write-set"></a>

### 配置來源與核對結果

| 核對位置 | 功能 |
|---|---|
| `board/chili/layout.json` | 本範例的產品分區原稿 |
| Buildroot／Kernel `.config`、Chili DTS | 保存來源及板卡設定 |
| 編譯後 `nuc980-chili.dtb` | 確認實際交付的分區及 UART4 描述 |
| `NuWriter-plan.md`／`SHA256SUMS` | 該次交付組的寫入參數與完整性識別 |
| 板上 `/proc/mtd`／`/proc/cmdline` | 核對實際載入的配置 |

`dtc` 的 warning 與轉換失敗分開判讀。若警告涉及重複節點，需確認實際啟用狀態與 reg／interrupt；
僅有 warning 或 exit 0 都不能替代 DTB 的內容核對。打包腳本會驗證本產品的 NOR 分區與 UART4 契約。

<span id="1-確認-guest-工具、共享名稱及掛載點"></span>
<span id="2-設定-host-共享目錄"></span>
<span id="3-共享可列出但尚未掛載"></span>
<span id="4-複製封包並比對-sha256"></span>

<a id="vmware-transfer"></a>

## 5. VM Shared Folders 與交付檔案

Shared Folders 將 Windows 指定資料夾提供給 Ubuntu VM。以下共享名稱為 `vm_share_folder`，
guest 掛載點為 `/mnt/hgfs`；Windows 實體磁碟路徑由 VM 設定決定。

在 **Ubuntu VM** 查詢：

```sh
command -v vmware-hgfsclient vmhgfs-fuse
vmware-hgfsclient
findmnt -rn -M /mnt/hgfs
ls -ld /mnt/hgfs/vm_share_folder
```

- `command -v` 確認工具是否存在；缺少時先檢查 VMware Tools／open-vm-tools。
- `vmware-hgfsclient` 應列出共享名稱；空白時先檢查 Windows 的 VM settings。
- `findmnt` 查掛載狀態；列出共享名稱不表示已掛載或可寫入。
- `ls -ld` 確認實際目錄與權限；產品建置腳本僅在共享可寫時複製交付組。

<a id="vm-settings-running"></a>

### Ubuntu 已登入時設定共享

1. 按 **Ctrl+Alt** 釋放 VMware 擷取的輸入，回到 Windows 外層視窗。
2. Workstation 17 Player：**Player → Manage → Virtual Machine Settings…**，或按 **Ctrl+D**。
3. Workstation Pro：**VM → Settings…**。
4. 在 **Options → Shared Folders** 啟用共享，名稱設為 `vm_share_folder`，勾選 Enable this share 並取消 Read-only。

![Ubuntu 登入後，由 Player、Manage 開啟 Virtual Machine Settings；Ctrl+D 也可進入](assets/04-vmware-player-settings.png)

此畫面展示設定入口。若選項反灰，先辨識 VM 是 Running、Suspended 或 Powered off；Suspended 需先 Resume。
恢復後仍反灰時，再檢查 VMware Tools、版本及設定檔權限；不直接改寫執行中的 `.vmx`。

共享名稱已列出但尚未掛載時，在 **Ubuntu VM** 執行：

```sh
sudo mkdir -p /mnt/hgfs
sudo vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other
ls -ld /mnt/hgfs/vm_share_folder
```

已有 HGFS 掛載時使用既有路徑，不重複掛載。依據見 [Broadcom Shared Folders](https://knowledge.broadcom.com/external/article/313233)。

產品建置成功後，在 Windows 從共享資料夾匯入本次 `nuwriter-時間戳` 目錄；
[`scripts/import_release.ps1`](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/blob/main/scripts/import_release.ps1)
核對完整 checksum 組，再複製至專案 `build/releases/`。操作命令見[交付組匯入](product-uart.html)。

<a id="linux-check"></a>

## 6. Linux 開機後的確認

在 **Chili UART0 shell** 逐項執行，待 prompt 返回再輸入下一條：

```sh
uname -r
cat /proc/device-tree/model
printf '\n'
cat /proc/cmdline
cat /proc/mtd
cat /proc/mounts
dmesg | grep -Ei 'usb|ehci|ohci'
ls -l /usr/lib/libusb-1.0.so*
```

| 查詢 | 預期與用途 |
|---|---|
| `uname -r`／model | 本次 Kernel 版本、`Nuvoton NUC980 CHILI V1.0`；model 檔案末尾可能沒有換行 |
| `/proc/cmdline` | 此產品使用 RAM root、`console=ttyS0,115200n8`、`rdinit=/sbin/init` |
| `/proc/mtd` | Kernel `01000000`、DTB `00010000`、rootfs `00df0000`，皆為十六進位長度 |
| `/proc/mounts` | 根 `/` 為 RAM rootfs；`/mnt/mtdblock3` 掛載為 JFFS2 |
| `dmesg` | EHCI／OHCI Host controller 初始化，建立 root hubs |
| libusb 檔案 | Target runtime library 存在；執行 ELF 還需相符 loader／libc |

UART4 服務的啟動與 Query device 判讀見[產品安裝與 UART 更新](product-uart.html)。
只看到 root hub 代表 controller 已建立；還需觀察外接的 M032。

<span id="自製-m032-枚舉成功的判讀"></span>

<a id="enumeration"></a>

## 7. J4 SHORT 與 M032 枚舉

本教學的 Chili USB0 Host 接法使用 **J4 pin 1–2 SHORT**，將 USB0_ID 接地。
CON3 接 M032，CON4 到 PC 的 ISP 線移除；供電需依板卡手冊另行維持。

在 **Chili UART0 shell** 執行：

```sh
dmesg | tail -n 50
ls /sys/bus/usb/devices/
for d in /sys/bus/usb/devices/*; do
    if [ -r "$d/idVendor" ] && [ -r "$d/idProduct" ]; then
        echo "$d"
        cat "$d/idVendor" "$d/idProduct"
        [ ! -r "$d/speed" ] || cat "$d/speed"
    fi
done
ls -l /dev/bus/usb/*/*
```

| 觀察 | 結果範例 | 判讀 |
|---|---|---|
| 插入事件 | `new full-speed USB device ... using nuc980-ohci` | 外部裝置已被偵測 |
| VID／PID | `0416`／`0125` | M032 候選裝置；官方／自製使用相同 VID/PID |
| speed | `12` | Full-speed，12 Mbit/s |
| sysfs | `2-1`／`2-1:1.0` | 本次裝置與介面路徑；編號依實際枚舉分配 |
| device node | `/dev/bus/usb/002/002` | libusb 存取入口範例；地址可能不同 |

<a id="root-hubs-only"></a>

### 只有 root hubs 時

`1d6b:0002`／`1d6b:0001` 是 Linux root hubs。若沒有外部裝置事件，依序核對：

1. J4 SHORT、CON3 Host、CON4 已移除，以及 M032 供電。
2. M032 使用 application USB 接頭，資料線可傳資料。
3. 同一條線將 M032 接回 PC，確認選定的 firmware 可枚舉；每次只接一個 USB host。
4. 必要時以已知可用 USB 裝置交叉測試同一 Chili port，保留每次 `dmesg` 結果。

沒有新裝置與 descriptor read error 是不同階段；前者優先檢查 role／供電／接線，後者保留完整錯誤碼。

<span id="driver-指向-usbhid-的意義"></span>

<a id="descriptor-check"></a>

## 8. Interface、endpoint 與 driver

下例使用上一步看到的 `2-1`；若實際路徑不同，先替換兩個變數。

```sh
usbdev=/sys/bus/usb/devices/2-1
usbif=/sys/bus/usb/devices/2-1:1.0
for f in "$usbdev/bConfigurationValue" "$usbif/bInterfaceNumber" "$usbif/bAlternateSetting" "$usbif/bInterfaceClass"; do
    printf '%s: ' "$f"
    cat "$f"
done
ls -l "$usbif/driver"
```

預期 configuration 1、interface 00、alternate 0、HID class 03。`driver -> .../usbhid`
表示 USB interface 由核心 HID transport 接管；libusb 程式會在 session 中協調這個 binding。

<a id="endpoint-check"></a>

### Interrupt endpoints

```sh
for ep in "$usbif/ep_81" "$usbif/ep_02"; do
    echo "$ep"
    for f in bEndpointAddress bmAttributes wMaxPacketSize bInterval; do
        printf '%s: ' "$f"
        cat "$ep/$f"
    done
done
```

| 欄位 | 預期值 | 含義 |
|---|---|---|
| bEndpointAddress | `81`／`02` | Host IN／OUT |
| bmAttributes | `03` | Interrupt transfer |
| wMaxPacketSize | `0040` | 十六進位，64 bytes 最大封包 |
| bInterval | `01` | Full-speed 的 1 ms polling interval，與 LED effect Speed 參數分開 |

<a id="report-descriptor-check"></a>

### Report descriptor 與 sysfs

```sh
for f in "$usbif"/*/report_descriptor; do
    [ -r "$f" ] || continue
    echo "$f"
    wc -c < "$f"
    od -An -v -tx1 "$f"
done
```

`ls -l` 的 4096-byte 屬性大小不代表實際 descriptor 長度。若讀到 0 bytes，
先用 `m032_rgb_usb custom check` 或 `vendor check` 直接向裝置讀取及比對，不單憑 sysfs 空結果判斷 MCU descriptor 損壞。

<a id="hid-driver-check"></a>

HID child 的 driver 與 USB interface 的 `usbhid` 是不同層次。libusb 不要求 `/dev/hidrawN` 或
HID generic driver 存在；當次 session 會讀取 report descriptor，並依選定 profile 核對 27／84-byte 契約。

<a id="troubleshooting"></a>

## 9. 從觀察結果接續操作

| 現象 | 下一步 |
|---|---|
| 沒有 UART0 輸出 | 查 CON2、實際 COM、供電與 115200／8N1 |
| 仍執行 Non-OS 程式 | 依完整產品安裝流程進入 USB ISP |
| Kernel 或分區不符 | 核對同次交付組、environment、DTB 及實際載入內容 |
| 只有 root hubs | 查 J4、Host role、VBUS、M032 接頭與資料線 |
| 裝置出現但 node 不存在 | 查 devtmpfs／mdev／權限 |
| profile mismatch | 停止 LED 命令，核對 MCU firmware 與 custom／vendor 選擇 |
| USB 成功但 LED 不符 | 核對 LED 供電、共地、MOSI、RGB／GRB 與 MCU UART |

完整命令、換色、亮度、效果與對應 log 見[產品安裝與 RGB 控制](product-uart.html#rgb-command-list)。

[下一章：libusb 與 M032 LED →](libusb.html)
