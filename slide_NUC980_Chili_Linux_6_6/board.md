[指南首頁](index.html) · [上一章：編譯](build.html) · [下一章：libusb](libusb.html)

<a id="article_top"></a>

# Chili 開機與 USB Host

此章說明從 image 產物進入板卡階段時，要核對的開機元件與觀察方法。適用板卡為 NUC980 Chili；接頭、開機開關與供電依板卡 revision 的原廠手冊確認。

| 本教學的硬體／工具基準 | 設定 |
|---|---|
| MPU | NUC980DR61YC |
| SPI NOR | W25Q256JV 系列（25Q256JVEQ 絲印），256 Mbit＝32 MiB |
| DDR Init | 對應實體 DR61YC 的設定；參考畫面為 `NUC980DR61YC.ini-V3.0` |
| NuWriter 參考版本 | GUI v1.19、FW-V1.46；其他版本的介面／單位仍需核對 |

手冊與其他板卡 Revision 可能使用不同 MPU 料號；DDR Init 依實體器件對應，不單憑 Chili 名稱套用另一型號。

<a id="boot-chain"></a>

## 1. Linux 開機使用哪些元件

```mermaid
flowchart TD
    accTitle: Chili 從上電到 USB application 的開機責任
    accDescr: Boot ROM 依開機設定找到 bootloader，U-Boot 載入 Kernel 與 DTB。Kernel 初始化硬體並取得 rootfs，啟動 BusyBox init，最後由使用者或啟動腳本執行 libusb application。
    P["上電／Reset"] --> R["Boot ROM<br/>依板卡 Boot mode 選擇來源"]
    R --> U["U-Boot<br/>載入 Kernel 與 DTB"]
    U --> K["Linux Kernel<br/>記憶體／儲存／USB driver"]
    K --> F["Root filesystem<br/>initramfs 或設定的儲存路徑"]
    F --> I["BusyBox init／啟動腳本"]
    I --> A["libusb application"]
```

Kernel image、DTB 與 rootfs 有各自的用途。rootfs 可內嵌於 Kernel、由獨立 initramfs 載入，或掛載儲存分區；實際方式取決於完整配置，不由檔名單獨決定。

<a id="connections"></a>

## 2. 連接板卡與 Debug UART

| 連接 | 用途 | 核對項目 |
|---|---|---|
| 板卡電源 | 供應 Chili 系統與 USB Host | 電壓、電流能力及板卡手冊要求 |
| Debug VCOM／UART | 觀察 U-Boot、Kernel log 與 Target shell | 實際 COM port、UART 電平／接線 |
| USB Host port | 連接 M032 USB device | Host role、VBUS、資料線與共用 port 限制 |
| USB Device／ISP port | 依原廠流程供下載工具使用 | 與 Host 角色及供電設定的關係 |

Windows 串口工具使用板卡實際對應的 COM port。此流程採用的 console 設定為：

| 欄位 | 值 |
|---|---|
| Baud rate | 115200 |
| Data bits | 8 |
| Parity | None |
| Stop bits | 1 |
| Flow control | None |

Boot mode 與 USB role 開關需依實際 revision 的絲印及 [Chili User Manual](https://www.nuvoton.com/export/resource-files/en-us--UM_NuMaker_RTU_NUC980_EN_Rev1.21.pdf)確認。Host／Device 共用訊號的 port，不能同時作兩個不同角色通訊。

### 第一次連接 Windows console

原廠手冊第 7 頁將 **CON2 Micro-B** 定義為經 NUC123 提供的 Debug Virtual COM；此接頭用於觀察 NUC980 的原始 console。[接頭說明](https://www.nuvoton.com/export/resource-files/en-us--UM_NuMaker_RTU_NUC980_EN_Rev1.21.pdf#page=7)

1. 以可傳資料的 Micro-USB 線，將板卡 CON2 接至 Windows PC；供電依板卡手冊，先保留現有 Boot／USB role 設定。
2. VMware 若詢問 USB 裝置歸屬，將 Debug VCOM 留在 Windows Host。
3. 由 Windows 裝置管理員「連接埠（COM 和 LPT）」辨識新增的實際 COM 編號，再以 PuTTY／Tera Term 開啟，設定 115200、8N1、Flow control=None。
4. 保存收到的原始文字與 prompt，辨識 U-Boot、Linux login／shell，或沒有輸出。若開機文字已錯過，先記錄目前狀態，再安排開機觀察，避免中斷正在進行的操作。

| 現象 | 判讀與下一步 |
|---|---|
| 新 COM 出現、Terminal 可開啟 | VCOM 辨識與基本串口存取已具備；接續取得 console 文字 |
| 無新 COM | 先查資料線、CON2／NUC123 bridge 的裝置辨識與原廠 VCOM driver |
| 無字或亂碼 | 核對 COM、115200／8N1／Flow control、板卡供電與現有 Boot mode，保留現象 |

NUC123 VCOM bridge 與 NUC980 Kernel 是不同元件；Windows 沒有 COM port 不能直接歸因於新 Linux 映像。此步取得原始狀態，後續依實際 prompt 選擇 U-Boot 或 Linux 查詢。

<a id="baseline"></a>

## 3. 保存原始板卡 baseline

UART 的開機文字先用來辨識目前執行階段；IBR 訊息本身不能當作 Linux 版本或 U-Boot console。

| 觀察到的輸出 | 目前可判讀的階段 | 後續路徑 |
|---|---|---|
| IBR／SPI NOR 後持續列印 Timer 秒數 | 符合 Non-OS Timer 範例的應用程式輸出 | 進入 NuWriter USB ISP，備份原始 Flash，再準備 Linux 開機元件 |
| U-Boot banner 與 prompt | Bootloader console | 依該版命令查詢版本、environment、DRAM／Flash |
| Linux banner、login 或 shell | Linux 已執行至相應階段 | 登入後取得 Kernel、rootfs、MTD 與 USB baseline |

Non-OS 範例持續輸出並不提供 Linux shell 或 U-Boot 命令列。若夾有一小段亂碼而後續文字穩定可讀，先保留原始 log 與現有串口設定，再依需要追查轉換點，避免把局部現象當作整條 UART 失效。

在任何 Flash 更新前，先保存原始開機 UART log。若原有 Linux 可進入 shell，在 **Chili Target** 執行：

```sh
uname -a
cat /proc/cpuinfo
cat /proc/meminfo
cat /proc/mtd
cat /proc/cmdline
mount
dmesg | grep -i usb
```

| 命令 | 功能與用途 |
|---|---|
| `uname -a` | 記錄原始 Kernel／架構，作為更新前後對照 |
| `/proc/cpuinfo` | 查看 Kernel 識別的 CPU／platform |
| `/proc/meminfo` | 查看 Linux 可用記憶體及使用狀況 |
| `/proc/mtd` | 列出實際啟動系統的 MTD partitions |
| `/proc/cmdline` | 查看實際 bootargs，例如 console、root、memory |
| `mount` | 查看 rootfs 與其他檔案系統的實際掛載 |
| `dmesg` | 讀取 Kernel 的初始化與 USB 訊息 |

`/proc` 提供執行中 Kernel 的資訊。原始 log 可用來區分硬體／接線問題與後續 image／配置差異，不應以開發 Host 的 `uname` 代替 Target 結果。

<a id="uboot"></a>

## 4. U-Boot 與映像配置的核對

已有 U-Boot 畫面／prompt 時，依實際提示中斷 autoboot，在 **U-Boot console** 查詢。若目前只有 Non-OS Timer 輸出，使用下一節的 NuWriter 路徑：

```text
version
printenv
bdinfo
```

- `version` 確認實際 bootloader 版本。
- `printenv` 顯示 bootcmd、bootargs、load address 等環境值；查詢本身不保存變更。
- `bdinfo` 查看 board／DRAM 等 U-Boot 資訊。

SPI Flash 識別可依 U-Boot 支援的命令查詢；例如 `sf probe` 會探測 Flash。正式寫入流程需另外確認可靠備份、Flash 容量、各 image 的大小與更新範圍。

### 原有程式為 Non-OS 範例時，使用 NuWriter USB ISP

此路徑不需要原先已有 U-Boot。Boot ROM 進入 USB ISP 後，由 Windows NuWriter 提供 DDR 初始化及在 RAM 執行的 xusb loader，再處理儲存體操作。[原廠工具與手冊](https://github.com/OpenNuvoton/NUC980_NuWriter)

執行位置為 **Windows PC 與實體 Chili 板卡**：

1. CON2 可繼續作 Debug UART；CON3 不接 Host 裝置，以資料線將 CON4 USB Device 接 Windows。Host／Device 共用 USB0 的限制仍適用。
2. 依板上絲印與 [Chili USB boot 設定表](https://www.nuvoton.com/export/resource-files/en-us--UM_NuMaker_RTU_NUC980_EN_Rev1.21.pdf#page=17)，將 SW1.1／SW1.2 設為 ON／ON，再重新上電或 Reset，使 Boot ROM 讀取新模式。現有 Timer 程式會停止；模式切換本身不執行 SPI NOR 燒寫。
3. 將 NUC980 USB ISP 裝置留在 Windows，使用完整 NuWriter 工具資料夾。DDR Init 選項需對應實際 MPU 型號與記憶體，再依該版連線／Re-Connect 流程初始化。
4. 先確認工具版本、ISP 辨識與 DDR Init 選項，接續核對 SPI NOR ID／容量及 Read 對話框，再進行原始內容備份。

| 結果 | 判讀與下一步 |
|---|---|
| Timer 秒數停止，Windows 出現 ISP 裝置 | USB boot 路徑已開始；接續 NuWriter 的連線辨識 |
| 工具可連線、DDR Init 與板型相符 | 核對 SPI NOR ID、容量及 Read 參數 |
| 無裝置或連線失敗 | 保留錯誤，查 Boot switch、CON4 資料線、Windows USB 歸屬及原廠 driver |

- `Read` 備份與 `Program`／`Erase` 分開操作；既有 INI 可能保留舊映像／位址，不直接沿用為 Linux 參數。
- SPI Read 對話框的 Start／Length 若標示 **Blocks**，先核對 block bytes，再由 Flash 容量換算 block 數；不能把 byte 長度直接填入 block 欄位。[NuWriter 手冊](https://github.com/OpenNuvoton/NUC980_NuWriter/blob/master/NUC980%20NuWriter%20User%20Manual%20EN.pdf)
- 完整讀回後保存精確 bytes 與 SHA256，作為原始備份識別。現有應用看似簡單，不代表其他 Flash 區域沒有資料。
- USB ISP 的 Windows→NUC980 通訊屬於下載／維護階段；Linux 完成後的 NUC980 Host→M032 Device 是另一個角色階段。

### 32 MiB SPI NOR 的完整 Read 備份

此 NuWriter 的 [SPI Read 邏輯](https://github.com/OpenNuvoton/NUC980_NuWriter/blob/master/NuWriter/NuWriter/SPIDlg.cpp) 將 Start／Length 以十進位整數解析，再乘以 `64*1024` bytes。此處 **1 Read Block＝64 KiB**；它是工具的計量單位，不等同於任選一種 Flash erase sector 大小。

W25Q256JV 的容量為 256 Mbit，換算為 `256 / 8 = 32 MiB`。[Winbond 容量資料](https://www.winbond.com/productResource-files/Winbond%20Serial%20NOR%20Flash%20Product%20Brief_EN_2024Q3_v1.pdf)

| SPI Read 欄位 | 完整備份設定／預期 |
|---|---|
| Save File | 新檔名，例如 `ReadImage_full_32MiB`；保留先前的局部檔 |
| Start | 十進位 `0` Blocks |
| Length | 十進位 `512` Blocks |
| 讀取總長度 | `512 * 64 * 1024 = 33,554,432 bytes`，即 `0x02000000` |

- 若 Length 保留為 `10`，輸出只會有 `10 * 65,536 = 655,360 bytes`（640 KiB），不能當成整顆 32 MiB 備份。
- 畫面為 Disconnected 時先恢復 USB ISP／Re-Connect，確認 DDR Init 與實體料號相符；進度條或 Loader 的輸入值不是當下連線／寫入成功證據。
- 使用 **Read** 完成讀取並保存完成訊息；原始備份驗證完成後，再準備 Program／Erase 的寫入表。

在存放備份檔的 **Windows PowerShell 目錄**查詢：

```powershell
(Get-Item -LiteralPath .\ReadImage_full_32MiB).Length
Get-FileHash -LiteralPath .\ReadImage_full_32MiB -Algorithm SHA256 | Format-List Path, Hash
```

| 查詢 | 功能與用途 | 預期結果 |
|---|---|---|
| `Get-Item ... .Length` | 讀取精確檔案長度 | 33,554,432 bytes |
| `Get-FileHash ... SHA256` | 保存讀回內容識別，供保存／傳輸後比對 | 一組 64 位十六進位 SHA256 |

此例使用無副檔名的檔案；raw 內容不依賴 `.bin` 副檔名，查詢時使用實際名稱即可。若已另存為 `.bin`，替換命令中的檔名，不需因此重新讀取 Flash。

若已有起始部分的讀回檔，可再比對完整檔的相同前綴，並確認分析期間檔案未被重新寫入；大小、內容或讀取訊息不符時先查原因。二進位字串中出現 U-Boot 或其他程式名稱，只能說明有相應資料，不能單獨證明可啟動或備份完整。檔案核對通過後進入寫入計畫，恢復測試與實際開機另行記錄。

Raw Flash 備份保留於本地，排除 Git／公開 assets。教學中的容量、檔名與指令說明不需要附上原始備份內容。

| 名稱 | 位址所在空間 | 用途 |
|---|---|---|
| Flash offset | SPI NOR 內的偏移 | image 儲存位置 |
| Partition size | 儲存區段大小 | 確認 image 放得下且區段不重疊 |
| Load address | RAM | image 載入到記憶體的位置 |
| Entry address | 執行位址 | 交接執行入口 |
| DTB address | RAM | 傳給 Kernel 的 Device Tree 所在位置 |
| Environment location | Flash／指定儲存配置 | 保存 U-Boot environment |

`uImage` header 的 load address 不是 Flash offset。Linux 5.10 手冊範例與 Linux 6.6 DTS 的 partition 定義也可能不同；應比對當次編譯 source 與實際 U-Boot，而非直接沿用舊表格。

### 在 Ubuntu 核對本地 DTS

執行位置是 **Ubuntu VM 的 Buildroot 根目錄**。以下查詢 source 中的 SPI Flash 分區與預設啟動參數：

```bash
KDIR=output/build/linux
grep -n -A 35 -B 5 'flash@0' "$KDIR/arch/arm/boot/dts/nuvoton/nuc980-chili.dts"
grep -n -A 5 'chosen {' "$KDIR/arch/arm/boot/dts/nuvoton/nuc980-chili.dts"
```

| 命令 | 功能與用途 | 預期結果 |
|---|---|---|
| `KDIR=output/build/linux` | 指定先前確認的 Kernel source 目錄 | 設定目前 Shell 變數，通常沒有輸出 |
| 第一個 `grep` | 顯示 Flash node 及相鄰內容；`-n` 加行號，`-B 5`／`-A 35` 保留上下文 | Flash compatible、uboot／kernel／dtb／rootfs 的 label 與 `reg` |
| 第二個 `grep` | 顯示 `chosen` 節點及預設 `bootargs` | root、console、記憶體等啟動參數，依當次 source 為準 |

- 分區的 `reg` 在此以 offset、size 表示；與映像完整 bytes 逐一比對，並核對區段是否重疊。
- [原廠 Chili DTS](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/arch/arm/boot/dts/nuvoton/nuc980-chili.dts) 可作對照，實際數值取自當次下載的 source。
- 若 bootargs 出現 `root=/dev/ram0`，是 RAM root 啟動配置的線索，還須結合 Kernel initramfs 配置與實際開機結果。`rootfs.jffs2` 存在本身不代表該映像已被選為 root filesystem。
- Source、編譯後 DTB、U-Boot 傳入參數與執行時 `/proc/cmdline` 分別核對；本查詢不修改分區。若無輸出，保存結果並檢查路徑／節點名稱。

### 分區容量與映像大小的對照

下表以 Chili source 分區及一組映像大小示範容量比對。每次 build 需重新取得檔案 bytes，並以當次本地 DTS 為準。

| Source 分區 | Offset | 分區 bytes | 映像 bytes | 剩餘 bytes |
|---|---|---:|---:|---:|
| uboot | `0x00000000` | 262,144 | `u-boot.bin`：197,688 | 64,456 |
| kernel | `0x00200000` | 12,582,912 | `uImage`：12,571,664 | 11,248 |
| dtb | `0x00E00000` | 65,536 | `nuc980-chili.dtb`：29,473 | 36,063 |
| rootfs | `0x00E10000` | 18,808,832 | `rootfs.jffs2`：10,021,628 | 8,787,204 |

- Kernel 範例剩餘約 10.98 KiB；增加套件或 initramfs 內容時，映像可能超出分區。
- 此表只比較完整檔案長度；實際 Flash 容量、bootloader 附加資訊、erase／write 範圍與開機流程另行核對，尚不能直接作為燒錄表。
- DTS 的 `0x00040000..0x001FFFFF` 未命名區域仍可能涉及 U-Boot environment 等配置，需查來源與實際環境。
- 是否使用 JFFS2 rootfs 由啟動配置決定。多個產物同時存在，不表示需全部寫入 Flash。

### RAM root 與 initramfs 配置

Chili DTS 的預設啟動參數可依下列方式判讀，實際值仍取自本地查詢：

| 參數 | 功能與用途 |
|---|---|
| `root=/dev/ram0` | RAM root 路徑的設定線索，配合 initramfs 配置判讀 |
| `console=ttyS0,115200n8` | Kernel console 使用 ttyS0、115200 baud、無同位元、8 data bits |
| `rdinit=/sbin/init` | 指定 early userspace 的 init 執行路徑 |
| `mem=64M` | 傳給 Kernel 的記憶體容量限制參數 |
| `lpj=744448` | 預設 loops_per_jiffy 延遲校正值 |

在 **Ubuntu VM 的 Buildroot 根目錄**查詢兩層配置：

```bash
KDIR=output/build/linux
grep -E '^BR2_TARGET_ROOTFS_(CPIO|INITRAMFS).*=' .config
grep -E '^CONFIG_(BLK_DEV_INITRD|INITRAMFS_SOURCE|INITRAMFS_COMPRESSION_.*|RD_.*)=' "$KDIR/.config"
```

| 查詢 | 功能與用途 | 預期結果 |
|---|---|---|
| Buildroot `.config` | 確認 CPIO 產物與內建 initramfs 整合選項 | 採本教學設定時，包含 `BR2_TARGET_ROOTFS_CPIO=y`、`BR2_TARGET_ROOTFS_INITRAMFS=y` 及 CPIO 格式／壓縮選項 |
| Kernel `.config` | 確認 initrd/initramfs 支援、來源與內建壓縮選項 | `CONFIG_BLK_DEV_INITRD=y`；已整合時 `CONFIG_INITRAMFS_SOURCE` 指向本次 rootfs 來源，並列出啟用的壓縮選項 |

- [Buildroot Kernel 規則](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/linux/linux.mk) 會在啟用 INITRAMFS 時設定 CPIO 來源，並於 rootfs 產生後重建 Kernel。本步讀取已生成配置，確認來源對應。
- [Linux 6.6 Kconfig](https://github.com/torvalds/linux/blob/v6.6/usr/Kconfig) 分別定義來源、內建壓縮方式及 `RD_*` 解壓能力。`RD_GZIP=y` 代表支援解壓，不能單獨證明使用 gzip；`CPIO_NONE` 也不表示其他層均未壓縮。
- 若來源為空、選項未啟用或沒有輸出，保留結果並核對當次配置／build 來源，先維持現有 root 參數。之後再核對編譯後 DTB、映像 hash 及板卡 U-Boot。

以下配置組合描述三個不同層次：

| 選項／欄位 | 設定範例 | 意義 |
|---|---|---|
| `BR2_TARGET_ROOTFS_CPIO_NONE` | `y` | 獨立輸出的 CPIO archive 未壓縮 |
| `BR2_TARGET_ROOTFS_INITRAMFS` | `y` | Buildroot 採用將 rootfs 整合進 Kernel 的流程 |
| `CONFIG_INITRAMFS_SOURCE` | `"${BR_BINARIES_DIR}/rootfs.cpio"` | Kernel 內建 initramfs 的來源 |
| `CONFIG_INITRAMFS_COMPRESSION_GZIP` | `y` | 內建 initramfs 使用 gzip 壓縮 |
| `CONFIG_RD_GZIP`／`CONFIG_RD_XZ` | `y` | Kernel 具備相應解壓能力，並不代表同時選用兩種編碼 |
| uImage header compression | uncompressed | uImage 格式的壓縮欄位，與內部 initramfs 分開判讀 |

- `${BR_BINARIES_DIR}` 由 [Buildroot 的 Kernel 建置環境](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/linux/linux.mk) 提供，對應 images 目錄。變數保留在 `.config` 中為正常設定，不需改成絕對路徑。
- 獨立 CPIO 未壓縮、內建 initramfs 使用 gzip、uImage header 為 uncompressed 可以同時成立。獨立 CPIO 的大小不能直接當作完整 Kernel image 的長度。
- 此配置對應預設 RAM-root 流程；JFFS2 的部署需求另依啟動方案決定。實際載入的映像及成功開機仍需板卡結果確認。

### 核對輸出 DTB 與映像 SHA256

執行位置是 **Ubuntu VM 的 Buildroot 根目錄**。以下讀取編譯後的 Chili DTB，並計算六個映像的內容識別：

```bash
KDIR=output/build/linux
set -o pipefail
"$KDIR/scripts/dtc/dtc" -I dtb -O dts output/images/nuc980-chili.dtb \
    | grep -n -A 30 -B 2 -E 'model =|chosen \{|flash@0|usbh_ehci@|usbh_ohci@'
sha256sum output/images/uImage output/images/nuc980-chili.dtb \
    output/images/u-boot.bin output/images/rootfs.cpio output/images/rootfs.jffs2 \
    output/images/980image
```

| 命令 | 功能與用途 | 預期結果 |
|---|---|---|
| Kernel 內 Host `dtc`，`-I dtb -O dts` | 將輸出 DTB 讀成 DTS 文字，交由 grep 篩選，不寫入新檔 | model 對應 Chili；bootargs、四個 SPI 分區與 EHCI／OHCI 的 okay 與本地 source 值相符 |
| `grep -n -A 30 -B 2 -E ...` | 顯示關鍵欄位及上下文 | 可比較節點數值；前導零、縮排及 source labels 的表示可能改變 |
| `sha256sum ...` | 計算六個映像的內容識別 | 六行 64 位十六進位 hash 與檔名，供備份／傳輸比對 |

- [DTC 手冊](https://github.com/dgibson/dtc/blob/main/Documentation/manual.txt) 說明 DTB／DTS 轉換。此處使用 Kernel 建置出的 Host 工具讀取 DTB，沒有重新編譯 BSP 或修改映像。
- 保留 dtc warning／error；工具缺失、轉換失敗或欄位不一致時，先核對工具與產物來源。`set -o pipefail` 使 pipeline 可反映前段工具失敗。
- SHA256 只識別檔案內容，不能代替開機驗證。板卡實際載入的 DTB、U-Boot environment、讀取長度及 DDR 配置仍需分別核對。

### dtc warning 的判讀

DTB 轉成文字時可能同時顯示 warning。警告與編譯／轉換 error、Linux runtime 的 probe 或枚舉錯誤分別判讀，保留完整訊息及當次命令結果。

| Warning 類型 | 主要檢查內容 | 判讀重點 |
|---|---|---|
| `unit_address_vs_reg`／`simple_bus_reg` | 節點 unit name、reg／ranges、bus 結構 | 依 binding、實際 reg 與 driver 核對；不只為改名而更動硬體位址 |
| `avoid_unnecessary_addr_size` | address／size cells 與子節點需求 | 保留結構檢查資訊，與功能測試分開記錄 |
| `unique_unit_address` | 同層節點使用相同 unit address | 結合 status 與 driver 判斷，不能單憑名稱重複認定執行時資源衝突 |

- 原廠 [NUC980 DTSI](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/arch/arm/boot/dts/nuvoton/nuc980.dtsi) 中，OHCI 與 USBH Lite 選項節點有相同的 controller 位址；[OHCI driver](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/drivers/usb/host/ohci-nuc980.c) 也有區分 Lite 節點的處理。實際啟用狀態仍以當次輸出 DTB 為準。
- 若篩選輸出只顯示部分 Lite 節點，不能據此宣稱所有 Lite 都已核對為 disabled。必要時再查完整相關節點。
- 能列出 model、分區、bootargs 與 USB Host okay，代表相應 DTB 欄位可讀；controller probe、資源取得及 USB 枚舉仍由板卡 log 確認。
- 保留原廠配置與 warning；是否需修正以實際 binding／driver／runtime 證據決定，不將所有 warning 一概標為無害。

### 準備寫入表前，核對新 U-Boot 的編譯參數

原始備份保存後，需將本次 U-Boot ELF／編譯設定與 NuWriter Loader 欄位對上，再安排 Kernel、DTB 與 environment。既有畫面中的執行位址不直接當作本次產物的驗證值。

在 **Ubuntu VM 的 Buildroot 根目錄**執行：

```bash
find output/build -maxdepth 2 -type f -name u-boot.cfg -print \
    -exec grep -E '^#define CONFIG_(SYS_TEXT_BASE|SYS_CONFIG_NAME|ENV_OFFSET|ENV_SIZE|ENV_SECT_SIZE|ENV_IS_IN_.*|BOOTCOMMAND|BOOTARGS|EXTRA_ENV_SETTINGS|SYS_LOAD_ADDR|SYS_SDRAM_BASE|SYS_SDRAM_SIZE|SYS_BOOTM_LEN|OF_LIBFDT|OF_CONTROL|CMD_BOOTM|BAUDRATE|BOOTDELAY)([[:space:]]|$)' {} \;
find output/build -maxdepth 2 -type f -name u-boot -print \
    -exec output/host/bin/arm-nuvoton-linux-gnueabi-readelf -h {} \;
```

| 查詢 | 功能與用途 | 預期結果 |
|---|---|---|
| 尋找 `u-boot.cfg` 並篩選宏 | 核對 text／load address、environment offset／size、bootcmd／bootargs、DRAM 與 DTB 支援；舊版宏可能來自 C header，故不只讀 `.config` | 實際產物路徑及相應 `#define CONFIG_*`；數值依當次編譯輸出 |
| 尋找 ELF `u-boot` 並讀 header | 用已建立的 ARM toolchain 交叉核對 ELF 架構、端序及 entry point | ELF 路徑、ARM／32-bit 等欄位及 Entry point address |

- `find` 可找到帶版本或未帶版本尾綴的 build 目錄；多個候選需與本次 log／配置對照。若無輸出或工具缺失，保存結果再查路徑，不因查詢而重新建置。
- [原廠 Chili U-Boot header](https://github.com/OpenNuvoton/NUC970_U-Boot_v2016.11/blob/master/include/configs/nuc980_chili.h) 用於理解欄位；實際參數仍取自本次編譯輸出。
- U-Boot entry、Kernel entry、Flash offset 與 DTB RAM 位址分開記錄。由這些結果確認 environment 不與其他區段重疊，再產生明確的寫入表／bootcmd。
- 這兩個查詢只讀取既有產物；不呼叫 make，也不對板卡執行 Program／Erase。

### U-Boot 參數與候選寫入表

下列為本教學這次編譯輸出的核對基準；不同 build 需重新取得數值。

| 項目 | 基準值 | 用途 |
|---|---|---|
| U-Boot entry／text／load | `0x00E00000` | NuWriter Loader 的 RAM execute address |
| Environment offset | `0x00080000` | SPI NOR 中的 environment 儲存位置 |
| Environment size／sector | `0x00010000` | 64 KiB 區域與 sector 對應 |
| ELF | ELF32、ARM、little endian、EABI5 soft-float | 確認架構與 ABI |
| OF_LIBFDT／CMD_BOOTM | 啟用 | DTB 及 bootm 開機支援 |
| SYS_BOOTM_LEN | `0x01000000` | U-Boot image 處理長度設定；不能代替 Kernel 實際解壓／BSS 範圍檢查 |

Environment 的 `0x00080000..0x0008FFFF` 位於先前 DTS 未命名區域內，須保留給 U-Boot 使用。Loader 的 RAM entry 與 DTB 的 Flash offset 即使都是 `0x00E00000`，仍屬不同位址空間。

| 候選順序 | 檔案 | NuWriter type | Flash offset | Execute address |
|---|---|---|---|---|
| 1 | u-boot.bin | Loader | `0x00000000` | `0x00E00000` |
| 2 | uImage | Data | `0x00200000` | 不使用 |
| 3 | nuc980-chili.dtb | Data | `0x00E00000` | 不使用 |
| 4 | 定稿後 env.txt | Environment | `0x00080000` | 不使用 |

- 此表是準備階段的候選表。實際輸入檔的 SHA256、header、ELF／RAM 範圍及 Loader 加入的 header／DDR 資料需先核對，才能定稿執行。
- rootfs 已內建於 Kernel，這個方案不另外寫入 rootfs.jffs2 或 980image。
- Kernel payload 的 RAM load 為 `0x00008000`；若 legacy uImage header 為 64 bytes，header 的讀入位置為 `0x00007FC0`。DTB 的 RAM 位置另外規劃，配合 Kernel 解壓／BSS 與 U-Boot 記憶體範圍檢查。
- NuWriter Environment 由文字產生含 CRC 的 64 KiB image；文字使用 ASCII、CRLF、無 BOM，每行需容納於工具的 256-byte line buffer。草稿不直接當作已驗證的 Program 輸入。
- [U-Boot run 實作](https://github.com/OpenNuvoton/NUC970_U-Boot_v2016.11/blob/master/common/cli.c) 支援依序執行多個環境名稱，失敗即返回。實際指令支援與 DTB 位置核對完成後，再定稿 bootcmd／bootargs。

### 打包映像與驗證資料，帶回 Windows

Windows NuWriter 需要取得 Ubuntu 編出的實際檔案。驗證用的 ELF／cfg 同包攜帶，供核對 RAM、entry 及配置；它們不交給 NuWriter 燒錄。

在 **Ubuntu VM 的 Buildroot 根目錄**執行：

```bash
transfer_archive="nuc980-chili-linux66-transfer-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czvf "$transfer_archive" \
    output/images/u-boot.bin output/images/uImage output/images/nuc980-chili.dtb \
    output/build/linux/vmlinux output/build/linux/.config \
    output/build/uboot-custom/u-boot.cfg output/build/uboot-custom/u-boot
tar_rc=$?
printf 'tar exit=%s\n' "$tar_rc"
if [ "$tar_rc" -eq 0 ]; then sha256sum "$transfer_archive"; fi
```

| 命令／內容 | 功能與用途 | 預期結果 |
|---|---|---|
| 日期時間檔名 | 每次使用獨立傳輸包名稱 | `nuc980-chili-linux66-transfer-YYYYMMDD-HHMMSS.tar.gz` |
| `tar -czvf` | 建立 gzip tar 並列出明確選定的七個檔案，不重新編譯 | 七個相對路徑與 `tar exit=0`；非 0 時保留錯誤、先核對來源 |
| u-boot.bin／uImage／DTB | 實際 Loader／Kernel／Device Tree 輸入 | 複製後與既有 size／SHA256 對照 |
| vmlinux／Kernel .config／u-boot.cfg／u-boot ELF | 僅供記憶體／壓縮／指令支援與 entry 核對 | 只作驗證，不 Program |
| `sha256sum` | 記錄整個傳輸包的內容識別 | 64 位十六進位 hash 與包名 |

將成功產出的單一 `.tar.gz`，以現有 VMware 共享或檔案傳輸方式複製到 Windows 工作目錄。先確認七個 member、映像 hash／header、Kernel ELF 的解壓／BSS 與 DTB RAM 候選位置，再定稿 environment 及寫入表。傳輸包與驗證 metadata 保留本地，不直接作為公開下載或加入 Git。

<a id="vmware-transfer"></a>

### 使用 VMware Shared Folders 傳回 Windows

Shared Folders 將 Windows 指定目錄提供給 Ubuntu VM，常用 guest 掛載點為 `/mnt/hgfs`。本節使用共享名稱 `vm_share_folder`；Host 的磁碟路徑與 guest 的 Linux 路徑分別使用。

#### 1. 確認 guest 工具、共享名稱及掛載點

在 **Ubuntu VM 的 Buildroot 根目錄**執行：

```bash
command -v vmware-hgfsclient vmhgfs-fuse
vmware-hgfsclient
findmnt -rn -M /mnt/hgfs
ls -ld /mnt/hgfs/vm_share_folder
```

| 查詢 | 功能與用途 | 預期結果／未符合時的處理 |
|---|---|---|
| `command -v ...` | 確認共享查詢與 FUSE 掛載工具 | 列出兩個執行檔路徑；缺少時先確認 VMware Tools／open-vm-tools 狀態 |
| `vmware-hgfsclient` | 列出 Host 對此 VM 開放的共享名稱 | 包含 `vm_share_folder`；空白或名稱不同時先確認 VMware 設定 |
| `findmnt -rn -M /mnt/hgfs` | 查詢此精確掛載點 | 未掛載時通常無輸出且非 0；另掛於子目錄時仍以實際路徑判讀 |
| `ls -ld ...` | 確認目標目錄存在並查看權限 | 共享目錄可見；列出名稱不等於已掛載，也不保證可寫 |

- `vmware-hgfsclient` 有執行但清單空白時，先確認目前這台 VM 的 Shared Folders 設定；若有錯誤訊息，連同輸出保存。
- Windows Host 資料夾存在，不代表此 VM 已啟用該共享；共享名稱出現後，再確認 guest 掛載路徑。

#### 2. 設定 Host 共享目錄

若清單沒有該共享，在 **Windows VMware 視窗、目前使用的 Ubuntu VM** 設定：

<a id="vm-settings-running"></a>

**Ubuntu 已登入時開啟 VM 設定：**

執行位置為 **Windows 的 VMware 視窗**；開啟設定可保持 Ubuntu 登入，不需先登出或暫停 VM。

1. 若滑鼠／鍵盤已被 Ubuntu 擷取，按 **Ctrl+Alt** 釋放輸入，再操作外層 VMware 選單。
2. 依 VMware 版本使用下表入口；本節的 Workstation 17 Player 也可按 **Ctrl+D**。
3. 開啟 **Virtual Machine Settings** 後，切到 **Options → Shared Folders**，再設定共享目錄。

| VMware 介面 | 開啟設定的選單 |
|---|---|
| Workstation 17 Player | **Player → Manage → Virtual Machine Settings…** |
| Workstation Pro | **VM → Settings…** |

預期出現帶有 Hardware／Options 分頁的設定視窗，Ubuntu 保持登入。個別欄位能否修改仍依 VM 狀態及設定類型判斷；反灰時依下方狀態檢查處理。

![Ubuntu 登入後，Workstation 17 Player 的 Player、Manage 與 Virtual Machine Settings 選單，右側顯示 Ctrl+D](assets/04-vmware-player-settings.png)

圖示為 Windows 外層的 Player 選單；Ubuntu Terminal 留在背景。此畫面展示設定入口，尚未顯示 Shared Folders 已啟用。

**設定共享目錄：**

1. 在 Options → Shared Folders 選 **Always enabled**，新增要接收封包的 Windows 資料夾，Name 設為 **`vm_share_folder`**。
2. 勾選 **Enable this share**，取消 **Read-only**，按 Finish／OK 套用後回 Ubuntu 重跑第 1 步。

設定反灰時，先確認 VM 狀態：

1. 關閉 Settings，回到該 VM 主畫面，辨識 Running、Suspended 或 Powered off。
2. 若為 **Suspended**，按 **Resume this virtual machine／Resume**，待 Ubuntu 恢復回應後重新開啟 Shared Folders。Resume 延續暫停時的執行狀態。
3. 若選項恢復可用，再啟用共享並核對 guest 名稱及掛載路徑。
4. 恢復後仍反灰時，記錄 VMware 版本與完整畫面，接續確認 VMware Tools 狀態及 VM 設定檔存取權限；保留暫停狀態檔與既有工作，不直接編輯 live `.vmx` 或強制關機。

#### 3. 共享可列出但尚未掛載

工具存在且共享名稱正確時，在 **Ubuntu VM** 先檢查掛載位置：

```bash
sudo mkdir -p /mnt/hgfs
findmnt -rn -M /mnt/hgfs
ls -la /mnt/hgfs
```

`mkdir -p` 建立掛載目錄。確認沒有既有掛載、目錄為空（僅 `.`／`..`）後，再執行一次性掛載：

```bash
sudo vmhgfs-fuse .host:/ /mnt/hgfs -o subtype=vmhgfs-fuse,allow_other
ls -ld /mnt/hgfs/vm_share_folder
```

- `.host:/` 對應此 VM 已啟用的 VMware 共享，掛到 `/mnt/hgfs`；`allow_other` 讓一般 guest 帳號可進入由 sudo 掛載的共享，仍受目錄與 Host 權限限制。
- 預期掛載成功且共享子目錄可見。已有掛載、目錄有未知內容或命令報錯時，先核對結果，不疊加掛載；目標路徑已可用時跳過此步。
- 此操作僅供本次傳輸，不修改 `/etc/fstab` 或 systemd 開機設定。

#### 4. 複製封包並比對 SHA256

在 **Ubuntu VM 的 Buildroot 根目錄**執行。下列使用具體範例檔名；其他批次需將第一行改成該次 tar 成功產出的實際檔名：

```bash
transfer_archive="nuc980-chili-linux66-transfer-20261129-231828.tar.gz"
cp -nv -- "$transfer_archive" /mnt/hgfs/vm_share_folder/
copy_rc=$?
printf 'copy exit=%s\n' "$copy_rc"
sha256sum -- "$transfer_archive" "/mnt/hgfs/vm_share_folder/$transfer_archive"
```

| 命令 | 功能與用途 | 預期結果 |
|---|---|---|
| `transfer_archive=...` | 明確指定封包，另開 Terminal 也可設定 | 名稱與本次實際檔案一致 |
| `cp -nv -- ...` | 顯示複製結果，保留同名目的檔 | `copy exit=0`，Windows 目錄可見封包；同名檔可能被略過，仍須核對 hash |
| `sha256sum -- ...` | 比對來源與共享內檔案 | 兩行 hash 相同，且與打包後記錄一致；不同時保留兩份並查明原因 |

在 **Windows PowerShell、接收封包的共享目錄內**，核對 Host 端內容：

```powershell
Get-FileHash -LiteralPath .\nuc980-chili-linux66-transfer-20261129-231828.tar.gz -Algorithm SHA256
```

Hash 應與 Ubuntu 記錄一致，十六進位大小寫不影響數值。確認傳輸後，接續檢查七個 member、各映像的 hash／header 與 Kernel ELF 記憶體範圍。

操作依據：[Broadcom Shared Folders Linux 掛載說明](https://knowledge.broadcom.com/external/article/313233)、[Workstation／open-vm-tools 的 HGFS 設定](https://knowledge.broadcom.com/external/article/316336)。

備份包含需要保留的原始 Flash 與 environment，並記錄檔案大小與 SHA256。RAM boot 也需要確認可用 DRAM 範圍及映像／DTB／解壓區不重疊。未完成這些核對時，保留讀取與診斷流程。

<a id="uboot-first-check"></a>

### 核對輸入後，先建立 U-Boot 啟動與 RAM baseline

初次導入時，先更新 U-Boot Loader 區並取得 console，再接續 Kernel／DTB／environment。這一步會取代原 Loader 區的啟動內容；完整原始 Flash 與 environment 備份需先保存。

#### 輸入檔與靜態記憶體範圍

| 檢查 | 功能與本配置範例 |
|---|---|
| 封包與 member | Windows／Ubuntu SHA256 相同；只接受預定七個一般檔案，排除重複、連結或越界路徑 |
| 映像格式與 CRC | uImage 的 header／data CRC 都需正確；payload 是 ARM zImage，其 gzip 解壓內容與 Kernel ELF 載入段相符 |
| Kernel linked 位址 | 配置 PAGE_OFFSET=`0xC0000000`，依此換算此配置的 RAM 位址，不能直接把 linked LMA 當實體位址 |
| 展開後 Kernel | Image 為 `0x00008000..0x010D1180`，含 BSS 至 `0x011120B8`；結束位址不含該 byte |
| U-Boot 初始位置 | entry=`0x00E00000`，BSS end=`0x00E34B90`；啟動後 relocated 位置另由 console 查詢 |
| DTB 候選位置 | `0x03000000`（48 MiB），高於 Kernel 靜態範圍；仍須確認 U-Boot 保留區及 zImage 解壓工作區 |

展開後的 Kernel 涵蓋 U-Boot 的原始 14 MiB 載入位置。實際 relocation、malloc／stack／保留區需與 Kernel／DTB／解壓區比較，ELF entry 無法代替 live U-Boot 的記憶體配置。

#### Windows NuWriter：只寫入 U-Boot

1. CON2 保留為 Windows UART Terminal（115200／8N1／無 flow control）；依前節進入已確認的 USB ISP 模式，CON4 接 Windows，CON3 暫不接 Host 裝置。
2. NuWriter 使用符合實際晶片的 `NUC980DR61YC.ini-V3.0`，Re-Connect 並確認 Connected。ISP／VCOM 都留在 Windows。
3. Choose type 選 SPI，依下表選擇已核對的 U-Boot 單檔。

| NuWriter 欄位 | 設定 |
|---|---|
| 檔案 | 解包後的 `output/images/u-boot.bin` |
| Image Name | `u-boot` |
| Image Type | **Loader** |
| Image start offset | `0x00000000` |
| Image execute address | `0x00E00000` |

- 欄位已有 `0x` 前綴時，只輸入 `0`／`e00000`。選 `.bin`，驗證用 ELF `u-boot` 不交給 Loader。
- Loader 模式加入 DDR／IBR 開機資料；以本配置的 DR61YC INI 47 組 register/value 計算，DDR2Buf 為 384 bytes，加 32-byte header 與 197,688-byte U-Boot 為 198,104 bytes，小於 256 KiB 槽。
- 這是工具 source 與輸入檔的容量換算，實際內容仍需由 Program／Verify 結果判讀。

4. 按 **Program** 並保存結果。成功後，以相同檔案、類型及位址按 **Verify**。
5. 兩者成功後才進入 U-Boot 開機確認。失敗或完成狀態不明時，保存訊息先核對，不連續重試或繼續寫入其他分區；此流程不執行整顆 Erase。

![NuWriter SPI Loader 設定：u-boot、offset 0、execute e00000 與 Device Connected](assets/05-nuwriter-uboot.png)

畫面包含 Loader 設定與連線狀態；Verify 依工具明確結果判讀，進度條不單獨代表 Verify 成功。

#### U-Boot Console：確認版本與 live RAM

1. 依實際 Chili revision／板上絲印，切回已確認可從 SPI NOR 開機的開關位置，再 Reset／重新上電，保留 CON2 log。
2. 若出現 autoboot 倒數，依畫面提示中斷；預期到達 U-Boot prompt。此 checkpoint 尚未安裝完整 Linux 組合。
3. 在 **U-Boot Console** 執行以下只讀查詢，保存從 IBR 到查詢結束的完整文字：

```text
version
bdinfo
printenv
```

| 命令 | 功能與用途 | 預期結果／判讀 |
|---|---|---|
| `version` | 確認實際 bootloader | 與輸入映像的 U-Boot 2016.11 版本相符；不同時查實際燒錄／開機來源 |
| `bdinfo` | 查看 DRAM banks／容量及 bootloader 記憶體資訊 | 核對 64 MiB 規劃、relocaddr 等欄位；缺欄位時保留原文再補查詢 |
| `printenv` | 查看持久化環境與 runtime defaults | 核對 bootcmd／bootargs 等實際內容；此步不使用 saveenv |

![SPI NOR 開機後顯示 U-Boot 2016.11、64 MiB DRAM、W25Q256 32 MiB 與命令提示符](assets/06-uboot-console.png)

上述命令輸入位置為板卡 UART 的 U-Boot prompt。取得結果後，依下一節核對 RAM 與 environment，接續 Linux 開機及 USB Host 測試。

<a id="linux-write-set"></a>

### 寫入 Kernel／DTB／environment 並啟動 Linux

#### RAM 配置與 environment

本配置的 U-Boot UART 已確認 DRAM 從 `0x00000000` 起、大小 `0x04000000`（64 MiB）。下表使用 end-exclusive 位址，區分載入緩衝區、Kernel 展開區與 bootloader 的 live 位置。

| 用途 | RAM 範圍／值 | 依據與用途 |
|---|---|---|
| Kernel 分區讀入 | `0x00007FC0..0x00C07FC0` | 讀取 12 MiB 分區；64-byte header 後，payload 正好從 `0x00008000` 開始 |
| Kernel 展開及 BSS | `0x00008000..0x011120B8` | 實際 zImage／ELF 比對結果 |
| DTB 緩衝區 | `0x03000000..0x03010000` | 48 MiB 位置，64 KiB 可容納 29,473-byte DTB 與預設 FDT padding |
| U-Boot relocation | `relocaddr=0x03FCB000`，含 BSS 至 `0x03FFFB90` | UART relocation 加上實際 ELF 範圍 |
| Stack | `irq_sp=0x03EBAEF0`，`sp start=0x03EBAEE0` | UART 的 live stack 資訊 |
| U-Boot 交接保留區 | `0x03E00000..0x04000000` | 本方案將高端 62..64 MiB 留給 bootloader；Linux 接管後不另宣告這段為 reserved-memory |

ARM zImage 啟動碼會處理與展開區重疊的壓縮輸入。規劃另留出 Kernel／BSS＋壓縮 payload＋1 MiB 餘裕，其合計上界 `0x01E0F488` 低於 32 MiB，與 48 MiB DTB 分離；這是 source 對照與規劃計算，實際解壓／Linux 開機仍需由板卡 log 驗證。[ARM head.S 參考](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/arch/arm/boot/compressed/head.S) 屬版本參考，遠端 master 不代替本次下載的 source identity。

環境文字內容：

```text
baudrate=115200
bootdelay=3
stdin=serial
stdout=serial
stderr=serial
bootargs=root=/dev/ram0 console=ttyS0,115200n8 rdinit=/sbin/init mem=64M lpj=744448
fdt_high=0xffffffff
setspi=sf probe 0 30000000
loadkernel=sf read 0x00007fc0 0x00200000 0x00c00000
loaddtb=sf read 0x03000000 0x00e00000 0x00010000
bootlinux=bootm 0x00007fc0 - 0x03000000
bootcmd=run setspi loadkernel loaddtb bootlinux
```

| 設定 | 功能與用途 |
|---|---|
| baudrate／stdin／stdout／stderr | UART 115200 與 serial console |
| bootdelay | 自動開機前等待 3 秒，供中斷並進入 U-Boot prompt |
| bootargs | 選用內建 RAM root、ttyS0／115200、`/sbin/init`、64 MiB；沿用 Chili 的 lpj 值 |
| setspi | 探測 SPI Flash，指定 30 MHz |
| loadkernel／loaddtb | 分別從 Flash offset `0x00200000`／`0x00E00000` 讀到各自 RAM 緩衝區 |
| bootlinux | 以 legacy uImage header 位址啟動；`-` 表示沒有外掛 initrd，第三個參數指定 DTB |
| fdt_high | `0xffffffff` 讓 FDT 保持在已規劃位置；依 [U-Boot FDT 處理](https://github.com/OpenNuvoton/NUC970_U-Boot_v2016.11/blob/master/common/image-fdt.c) 判讀 |
| bootcmd | 依序執行 probe、Kernel read、DTB read 與 boot；`run` 任一步失敗即返回 |

`env.txt` 使用 ASCII、CRLF、無 BOM、最後一行也有 CRLF，每行小於工具的 256-byte buffer。NuWriter 的 Environment 模式會產生含 CRC 的 64 KiB environment；輸入為文字檔，不另輸入預先包 CRC 的 binary。自行編輯時保留上述文字格式。

#### Windows NuWriter：寫入其餘三項

1. 保留 CON2 UART，切回先前已確認的 USB ISP 模式，CON4 接 Windows，CON3 暫不接 Host 裝置。
2. NuWriter 使用相同 DR61YC DDR Init，Re-Connect 並確認 Connected；Choose type 保持 SPI。
3. 依下表順序操作，每一項 **Program 成功後立即以相同檔案／類型／offset 做 Verify**，保存明確結果，再處理下一項。

| 順序 | 檔案 | Image Name | Image Type | Image start offset |
|---|---|---|---|---|
| 1 | `uImage` | `kernel` | **Data** | `0x00200000` |
| 2 | `nuc980-chili.dtb` | `dtb` | **Data** | `0x00E00000` |
| 3 | `env.txt` | `env` | **Environment** | `0x00080000` |

![NuWriter SPI 清單顯示 uImage 與 DTB 為 DATA、env 為 ENV，三個 Flash offset 對應寫入表](assets/07-nuwriter-linux-set.png)

清單用於核對檔案類型與位址；Program／Verify 依明確結果判讀，後續開機則由 UART 的 Kernel／init／shell 階段確認。

- GUI 左側已有 `0x` 時，只填數字部分 `200000`、`e00000`、`80000`。Data／Environment 不使用 RAM execute address。
- environment 最後寫入，使自動開機設定在 Kernel／DTB 已安裝後生效；三項完成前維持 USB ISP。
- 目前 U-Boot 已能從 SPI NOR 啟動，後續不重複 Program U-Boot。若先前尚未完成其 Verify，可在 ISP 用原 Loader 檔案／參數補做 Verify。
- rootfs 已內建於 uImage，本組不另外寫入 rootfs.jffs2 或 980image，也不執行整顆 Erase。
- 任一操作失敗或完成狀態不明時，保留精確訊息及目前項目，先核對再決定下一步，不自動重送或混入其他 build 的檔案。

#### 回到 SPI NOR 啟動 Linux

三項 Program／Verify 都成功後，切回先前已確認的 SPI NOR 開機設定，再 Reset／重新上電。CON2 Terminal 維持 115200／8N1／無 flow control，保存完整開機文字。

預期依序看到 U-Boot、Flash probe／讀取、uImage 資訊與 checksum、DTB 處理、`Starting kernel ...`，接著是 Linux 6.6 啟動與 init／login／shell。這些為預期里程碑，不能由 Program 或 Verify 成功代替。登入後再確認版本、cmdline、MTD 及 USB Host。

若停在 U-Boot 錯誤、`Starting kernel ...` 或 Kernel panic，保留從 IBR 開始的完整 log；先依最後完成的階段核對 image／DTB／bootargs，不先 clean、重編或重新燒錄。

<a id="linux-check"></a>

## 5. Linux 6.6 啟動後的確認

在 **Chili Target shell** 執行：

```sh
uname -r
cat /proc/device-tree/model
cat /proc/cmdline
cat /proc/mtd
cat /proc/mounts
dmesg | grep -Ei 'usb|ehci|ohci'
ls -l /dev/bus/usb
ls -l /usr/lib/libusb-1.0.so*
```

| 命令 | 功能與用途 | 預期結果／判讀 |
|---|---|---|
| `uname -r` | 確認執行中的 Kernel | 本組映像預期 `6.6.93` |
| `cat /proc/device-tree/model` | 確認執行中的 DTB model | `Nuvoton NUC980 CHILI V1.0` |
| `cat /proc/cmdline` | 核對實際 bootargs | 包含 ttyS0／115200、rdinit=/sbin/init、mem=64M 等本次設定 |
| `cat /proc/mtd` | 查看實際 MTD 分區 | uboot／kernel／dtb／rootfs，與四個既有範圍相符 |
| `cat /proc/mounts` | 確認 root 與額外 JFFS2 掛載 | 分別判讀 `/` 與 `/mnt/mtdblock3`，不僅依 mount banner 判定成功 |
| `dmesg ...` | 保存 Host controller／hub／HID baseline | EHCI／OHCI init done 與 root hubs；外部 M032 另行比較 |
| `ls -l /dev/bus/usb` | 確認 libusb 的 device-node 入口 | 可見 USB bus 目錄；尚未看到外部 M032 不代表 root hub 初始化失敗 |
| `ls -l /usr/lib/libusb-1.0.so*` | 查看動態 libusb runtime | 預期 library／symlink；缺少時保存輸出，回查 Buildroot package／shared-static 配置 |

若 model 不符，需追查實際載入的 DTB。root hub 出現仍不代表外部 M032 已枚舉，還要比較接入前後的 USB 狀態。

本流程使用內建 initramfs 啟動。`[Mount JFFS2]: /dev/mtdblock3 --> /mnt/mtdblock3` 指向額外掛載位置，實際成功與否及 root filesystem 類型由 `/proc/mounts` 分別確認。Target shell 中的查詢不修改 Flash 或配置。

`/proc/mtd` 的 erasesize 以執行中的 Kernel driver 為準。本配置啟用 `CONFIG_MTD_SPI_NOR_USE_4K_SECTORS=y`，可見 `0x1000`（4 KiB）；U-Boot 的64 KiB erase資訊與NuWriter Read的64 KiB Block分別屬於其他介面，讀取／擦除單位需依各自契約使用。

`/dev/bus/usb` 的001／002目錄只確認bus目錄可見，下一節再查看其內的character nodes。libusb的symlink及目標檔存在也只確認檔案層，實際載入／USB呼叫另由application驗證。`ls`輸出的 `\x1B[...]` 是logger呈現的終端色彩碼，不是檔名的一部分。

<a id="enumeration"></a>

## 6. 插入 M032 並觀察 USB 枚舉

先完成供電與 Host 接線條件：

- CON2 保留為 Windows UART。本教學的 Chili USB0 Host 接法使用 **J4 pin 1–2 SHORT**，將 USB0_ID 接 VSS／GND；先斷電設定，再恢復供電與查詢。其他板卡 revision 先核對對應線路。
- CON3／CON4 共用 USB0；接 M032 前移除 CON4 到 PC 的 ISP／Device 連線。若板卡供電依賴該線，先依手冊建立可維持供電的方式。
- M032 的 USB Device 接 Chili CON3 Host；LED 電源容量、共地及防回灌依原電路規劃。先枚舉，再選定對應 vendor／custom protocol 後送 LED 命令。

在**Chili Target shell**先保存未接M032的baseline，完成Host接線後再執行同一組，對照新增device及character node：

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

| 查詢 | 功能與用途 | 預期結果／判讀 |
|---|---|---|
| `dmesg ...` | 比較插入前後事件 | 新USB device／descriptor／HID事件；失敗時保留完整錯誤碼 |
| sysfs目錄與for迴圈 | 列出device路徑、VID／PID、speed | M032候選為0416／0125；bus／port編號依實際分配 |
| `ls -l /dev/bus/usb/*/*` | 查看各bus內的device nodes | 可見character device，插入後新增相應位址；僅有001／002目錄不足以完成此項核對 |

root hub也會出現在sysfs中，先比較新增的外部device。libusb需要可存取的device node；只有sysfs而沒有node時，再查devtmpfs／mdev／permissions。記錄M032目前燒的是vendor或custom韌體；兩者VID/PID相同，枚舉通過後仍需核對report descriptor／protocol再送命令。此階段只查詢，不發送mode、ISP或LED控制命令。

如果系統已提供完整 usbutils，可額外使用 `lsusb`、`lsusb -t`。只有 BusyBox 的環境需先查 `command -v lsusb`、`busybox --list`；缺少某個 `lsusb` 選項不等於 USB controller 故障。

#### 自製 M032 枚舉成功的判讀

| 項目 | 結果範例 | 意義 |
|---|---|---|
| Host 事件 | `usb 2-1: new full-speed USB device number 2 using nuc980-ohci` | 外部 device 已由 OHCI 偵測，與 root hub 分開 |
| sysfs | `2-1`、`2-1:1.0` | 外部裝置及其 interface 0 已出現 |
| VID／PID／speed | `0416`／`0125`／`12` | 自製 M032 的候選識別與 Full-speed 12 Mb/s |
| USB character node | `/dev/bus/usb/002/002`，類型 `c` | 外部裝置已有 usbfs 存取節點；仍須由 application 驗證 open／claim／transfer |

- `2-1`、device number 2 與 `002/002` 是此接法的範例，重新接線或開機後可能改變；Host application 依 VID／PID 與 descriptor 枚舉，不能固定寫死節點名稱。
- J4 的 Host 設定與外部 device 枚舉完成後，接續 configuration／interface／endpoint 核對；libusb 傳輸與 LED 效果分別驗證。

<a id="root-hubs-only"></a>

### 6.1 只有 root hubs 時的接線與交叉測試

| 觀察值 | 意義 |
|---|---|
| `usb1`、`1d6b:0002`、`480` | Linux USB 2.0 root hub；480 Mb/s 不是 M032 的速度 |
| `usb2`、`1d6b:0001`、`12` | Linux USB 1.1 root hub；12 Mb/s 也不能代表 M032 已連線 |
| `/dev/bus/usb/001/001`、`002/001`，類型為 `c` | 兩個 root hubs 的 character nodes 已存在；外部裝置還要有自己的列舉結果 |
| 只有上述節點，未見外部 `0416:0125` | 尚未完成 M032 枚舉；先查連線／供電／Host role，尚未進入 libusb claim 或 RGB 命令階段 |

`EHCI over-current active level high...` 是驅動印出的極性設定，不是已偵測到過流的通知；[原廠 EHCI driver](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/drivers/usb/host/ehci-nuc980.c) 可供對照，遠端 master 不代替本次 build 的 source identity。

參考線路為 `NK-RTU980.pdf` Rev1.0 第3／11頁與 `NuMaker-M032SE_V1.3_Schemaitc.pdf` 第1／2頁。

- Chili線路第11／11頁將USB0_ID接地的兩針元件標為 **J4**。
- Chili使用手冊第23／40頁寫 **JP4**，接頭描述也有差異；保留此命名差異。
- 本教學以線路圖J4的1–2 SHORT作USB0 Host接法；其他實板先核對revision及配置。

| 板卡／位置 | 線路功能與檢查重點 |
|---|---|
| Chili CON2 | NUC123 VCOM；保留 UART。其 USB 電源經 D2 進入 VIN，UART 正常不能代替 Host VBUS 量測 |
| Chili CON3 | Type-A Host；VBUS 由 VIN 經 F1 供應。量測 VBUS 對 GND，空載與接 M032 後應接近 5V，並記錄是否明顯掉壓 |
| Chili CON4 | Micro-B Device／ISP；與 CON3 共用 USB0 D+/D−。Host 測試時不接 PC；先維持 CON2 或符合線路的獨立供電 |
| Chili線路圖 J4／手冊文字 JP4 | J4 pin1為USB0_ID、pin2為VSS；USB0 Host接法為1–2 SHORT。依實板revision核對元件，斷電後再調整；不將手冊JP4直接當作另一個已確認的元件 |
| M032 J2／HJ2 | Target MCU 的 USB Device 接頭，依實裝版本使用；連接 Chili CON3，沿用 PC 工具可正常辨識的資料線 |
| M032 ICEJ3 | Nu-Link2-Me USB；不是 RGB firmware 的 USB Device 介面 |

Chili CON4 的 `980_USB5V` 透過分壓送到 PE11 作感測；CON3 的電源路徑是 VIN→F1，不能把 PE11 當作 Host 5V power-enable。

交叉測試依序進行，每次只改一項並保留結果：

1. 核對上表接頭、USB0_ID 與供電；先確認 M032 的 MCU 已供電並執行自製 firmware。
2. 將一個在 PC 可正常辨識的有線 USB 滑鼠接到同一個 Chili CON3，查下面兩項輸出。重點是是否新增外部 device，並非是否已有滑鼠游標或輸入程式。
3. 換回 M032，插入後再查相同兩項。若有 descriptor error，保存完整錯誤碼；若仍完全無新裝置，保留接頭、J4 狀態與 VBUS 量測結果。
4. M032 改接 PC，使用相同資料線與自製 RGB tool 確認枚舉／連線。這是獨立對照，不在 CON3／CON4 共用資料線上同時接 PC。

在 **Chili Target shell**，每次插入測試裝置後執行，兩條分別貼上，等待 prompt 回來：

```sh
dmesg | tail -n 30
ls /sys/bus/usb/devices/
```

| 交叉測試結果 | 下一步 |
|---|---|
| 滑鼠與 M032 均未新增裝置 | 優先追查 Chili 接頭／VBUS／role／PHY 路徑；尚不能由此直接認定 Kernel 或硬體損壞 |
| 滑鼠可見，M032 在 PC 也無法辨識 | 優先檢查 M032 USB Device 接頭、資料線、供電及 firmware 是否正常執行 |
| 滑鼠可見，M032 在 PC 正常但 Chili 不可見 | 保存兩側結果與裝置速度，再追查 M032 與 Chili 的 full-speed 連線／列舉相容性 |
| M032 出現 `0416:0125` | 核對該 device 的速度與 character node，再進 descriptor／protocol 查詢 |

<a id="descriptor-check"></a>

### 6.2 Configuration／interface／driver 查詢

在 **Chili Target shell**，先用唯讀sysfs查詢active configuration、interface與driver。以下沿用枚舉結果 `2-1`／`2-1:1.0`；若重新接線後路徑改變，改用當次VID／PID查到的實際路徑。

```sh
usbdev=/sys/bus/usb/devices/2-1
usbif=/sys/bus/usb/devices/2-1:1.0
for f in "$usbdev/bConfigurationValue" "$usbif/bInterfaceNumber" "$usbif/bAlternateSetting" "$usbif/bInterfaceClass"; do
    printf '%s: ' "$f"
    cat "$f"
done
ls -l "$usbif/driver"
```

| 查詢 | 功能與用途 | 自製firmware預期／未符合時處理 |
|---|---|---|
| `bConfigurationValue` | 讀取目前active configuration | `1`；空值或不同值時先保存輸出，不以寫入sysfs強制切換 |
| `bInterfaceNumber`／`bAlternateSetting` | 確認之後claim的介面 | interface `00`、alternate `0`；數字顯示格式可不同，以值為準 |
| `bInterfaceClass` | 確認介面類別 | `03`，HID；VID／PID相同仍須核對此層 |
| `driver` symlink | 確認Kernel是否已綁定interface | 記錄實際driver；沒有symlink表示目前未綁定，不能據此判定枚舉失敗。此步不unbind／detach |

此查詢不讀取完整HID report descriptor，也不取代endpoint／report長度核對。後續與[自製M032介面契約](https://github.com/released/M031BSP_RGBLED_SPI_PDMA_USB/blob/main/USB_HID_PROTOCOL.md)對照，再進入libusb傳輸；[Kernel USB sysfs ABI](https://github.com/torvalds/linux/blob/v6.6/Documentation/ABI/stable/sysfs-bus-usb)說明active configuration及device-node識別欄位。

完成後對照[libusb 章節的 interface／endpoint／report 契約](libusb.html#endpoints)。

#### driver 指向 usbhid 的意義

- `driver -> .../bus/usb/drivers/usbhid` 表示該USB interface已綁定Kernel HID driver。
- libusb程式開啟device後，需先協調interface ownership，再claim interface 0；`libusb_set_auto_detach_kernel_driver(handle, 1)` 在平台支援時可於claim／release階段自動detach／reattach。新開啟的handle預設未啟用auto-detach。
- 不支援auto-detach時，程式需受控地處理manual detach／claim／release／reattach，並記錄本程序實際取得的資源。這項唯讀查詢維持既有binding，尚未執行任何detach或claim。

API語意參見[libusb device handling](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html)。

<a id="endpoint-check"></a>

### 6.3 Interrupt endpoint 查詢

在 **Chili Target shell** 執行以下唯讀查詢。`ep_81`／`ep_02` 是自製firmware預期的endpoint目錄，沿用本次 `2-1:1.0`；重新接線後先確認實際device路徑。

```sh
usbif=/sys/bus/usb/devices/2-1:1.0
for ep in "$usbif/ep_81" "$usbif/ep_02"; do
    echo "$ep"
    for f in bEndpointAddress bmAttributes wMaxPacketSize bInterval; do
        printf '%s: ' "$f"
        cat "$ep/$f"
    done
done
```

| 欄位 | IN endpoint預期 | OUT endpoint預期 | 用途／判讀 |
|---|---|---|---|
| 目錄／`bEndpointAddress` | `ep_81`／`81` | `ep_02`／`02` | IN為M032→Host，OUT為Host→M032；位址包含方向bit |
| `bmAttributes` | `03` | `03` | Interrupt transfer |
| `wMaxPacketSize` | `0040` | `0040` | sysfs以十六進位顯示，0x0040=64 bytes |
| `bInterval` | `01` | `01` | 本次Full-speed descriptor的interval為1ms；不代表application每次都準時更新LED |

- 預期值來自本專案 `SampleCode/Template/descriptors.c`／`hid_transfer.h`，仍須與Target實際輸出比對；[Linux v6.6 endpoint sysfs來源](https://github.com/torvalds/linux/blob/v6.6/drivers/usb/core/endpoint.c)定義上述目錄及十六進位格式。
- 任一目錄／欄位不存在時，保存原錯誤，再執行 `ls -l "$usbif"` 檢查實際目錄；不以猜測的endpoint發送命令，也不寫入sysfs切換配置。
- 此步不執行USB transfer，不讀完整HID report descriptor。endpoint通過後，仍需核對report契約，並驗證libusb open／driver協調／claim及實際命令結果。

<a id="report-descriptor-check"></a>

### 6.4 HID report descriptor 查詢

在 **Chili Target shell** 讀取目前USB interface底下HID device的 `report_descriptor`。這個sysfs入口呈現Kernel HID解析後的report descriptor快取；`*` 對應動態產生的HID device名稱，不固定寫死尾碼。

- USB interface的 `usbhid` 是transport driver；HID child本身的driver則在HID bus，兩層分別確認。USB interface已綁定usbhid，不保證HID child已有driver完成report parsing。
- 若HID child沒有匹配的driver，解析後快取可能為空，讀取會得到0 bytes。保持既有binding，依下一節查HID bus；libusb路線不以hid-generic或hidraw為必要入口。

```sh
usbif=/sys/bus/usb/devices/2-1:1.0
ls -l "$usbif"/*/report_descriptor
for f in "$usbif"/*/report_descriptor; do
    [ -r "$f" ] || continue
    echo "$f"
    wc -c < "$f"
    od -An -v -tx1 "$f"
done
```

| 查詢 | 功能與用途 | 自製firmware預期／未符合時處理 |
|---|---|---|
| `ls -l .../report_descriptor` | 找出此USB interface對應的HID descriptor檔 | 可見HID child的檔案；路徑尾碼依實際分配 |
| `wc -c < ...` | 實際讀取並計算descriptor bytes | 本source為 `27`；sysfs的ls檔案大小不作report長度判準 |
| `od -An -v -tx1 ...` | 以逐byte十六進位列出內容，方便比對source | 預期與下列27bytes一致；保留完整輸出，不只比對長度 |

| 觀察結果 | 判讀與下一步 |
|---|---|
| `wc`為27且完整bytes相符 | sysfs讀出的格式與此自製source契約相符；仍需驗證libusb及LED命令 |
| 檔案存在，`wc`為0且`od`無內容 | 只確認sysfs未提供descriptor bytes；尚不能當成MCU回傳空descriptor，也不能標記配對通過。接續查HID child driver |
| `ls`顯示4096 | 是此sysfs binary attribute的容量標示；不代表已讀到4096-byte descriptor |
| bytes與預期不同 | 保留實際資料，核對韌體版本、HID解析／fixup及protocol後端，不僅靠VID／PID選命令 |

自製firmware `s_au8HidReportDescriptor` 的預期內容如下；這是source參考值，尚非Target本次查詢結果：

```text
06 00 ff 09 01 a1 01 15 00 26 ff 00 75 08 95 40
09 01 81 02 95 40 09 01 91 02 c0
```

| 契約 | 此descriptor的意義 |
|---|---|
| Usage Page | Vendor-defined `0xFF00` |
| Report Size／Count | 8 bits × 64，Input／Output各64 bytes |
| Report ID／Feature report | 此descriptor未定義；libusb直接傳64-byte自製protocol frame |
| Descriptor長度與report長度 | 27 bytes用來描述格式，64 bytes是每筆Input／Output report；兩者不能互換 |

- 欄位與讀取入口參見[Linux 6.6 HID report descriptor說明](https://docs.kernel.org/6.6/hid/hidintro.html)。本步不需開啟hidraw，也不發送LED命令或改變driver ownership。
- 若找不到descriptor檔，保存錯誤，查 `ls -l "$usbif"` 及 `ls -l /sys/bus/hid/devices/`；不直接判為USB枚舉失敗。若 `od` 顯示not found，記錄utility缺少，不當成USB傳輸錯誤。
- 原廠與自製firmware共用VID／PID及Interrupt endpoint位址；若bytes與此自製契約不同，先核對實際燒錄版本／Kernel呈現的descriptor，再選protocol後端，保留未知狀態。
- 完成配對後進入libusb程式的open／driver協調／claim及命令驗證；descriptor相符仍不代表LED控制已通過。

<a id="hid-driver-check"></a>

### 6.5 HID bus driver與空快取

在 **Chili Target shell** 執行以下唯讀查詢。HID名稱取自前一步實際路徑 `0003:0416:0125.0001`；重新連線後使用當次名稱。

```sh
hiddev=/sys/bus/hid/devices/0003:0416:0125.0001
ls -l "$hiddev/driver"
ls /sys/bus/hid/drivers/
```

| 查詢 | 功能與用途 | 判讀／未符合時處理 |
|---|---|---|
| HID child的 `driver` symlink | 確認HID bus上是否有driver綁定 | 找不到此symlink表示目前無HID driver綁定；與USB interface的usbhid分開判讀。保留原錯誤 |
| `/sys/bus/hid/drivers/` | 查看已註冊的HID drivers | 沒有hid-generic時，對照Kernel配置及其他driver；只列出driver不代表此child已綁定它 |

- Linux v6.6的sysfs `read_report_descriptor()` 依 `hdev->rsize` 回傳資料；rsize為0時立即EOF。`hid_open_report()` 才建立解析後的 `rdesc`／`rsize`，而 `hid_generic_probe()` 會呼叫 `hid_parse()`。來源為[hid-core.c](https://github.com/torvalds/linux/blob/v6.6/drivers/hid/hid-core.c)、[hid-generic.c](https://github.com/torvalds/linux/blob/v6.6/drivers/hid/hid-generic.c)；這是upstream對照，實際BSP差異另以本次source／runtime為準。
- `CONFIG_HID_GENERIC` 控制generic HID bus driver，`CONFIG_USB_HID` 控制USB HID transport；功能界線參見[Linux v6.6 HID Kconfig](https://github.com/torvalds/linux/blob/v6.6/drivers/hid/Kconfig)。
- 若HID child未綁driver，sysfs快取為空與未完成HID report parsing相符；若已綁driver仍讀0，保存driver名稱與相應HID log，保留原因未知。
- 本流程維持libusb-1.0路線；快取不可用時，後續libusb程式可透過USB GET_DESCRIPTOR直接讀取HID report descriptor，再核對protocol。這與sysfs快取讀取不同，不因快取為0就修改MCU、停用整個usbhid或重燒Linux。

直接讀取Device report的診斷入口見[libusb診斷程式](libusb.html#usb-probe)。

<a id="troubleshooting"></a>

## 7. 按層次找 USB 問題

| 現象 | 下一個檢查位置 |
|---|---|
| 完全沒有插入事件 | VBUS、資料線、Host role、port 選擇、controller 初始化 |
| descriptor read error | 供電品質、USB 線、M032 clock／firmware、PC 對照 |
| VID／PID 可見但無法 open | `/dev/bus/usb` node、owner／mode、libusb 錯誤碼 |
| open 成功但 claim 失敗 | interface number、kernel driver binding、其他程序占用 |
| transfer 成功但 LED 未變 | 命令格式／CRC、MCU UART、wire order、brightness、LED 電源 |

LED chain 使用足夠容量的電源，依電路設計共地並避免 5V 回灌 USB VBUS。供電、USB 枚舉與應用層命令是不同確認層次。

[下一章：libusb 與 M032 LED →](libusb.html)

## 完整產品安裝與 UART 更新

包含 UART4 接收服務的產品映像採獨立分區配置；空白 Flash 初次安裝與後續應用程式更新見[完整產品映像與 UART 更新](product-uart.html)。該組 environment／DTB／Kernel／JFFS2 成套使用。
