[指南首頁](index.html) · [上一章：Ubuntu VM](environment.html) · [下一章：編譯](build.html)

<a id="article_top"></a>

# Buildroot 與 Chili 設定

本章在 Ubuntu VM 設定要產生的系統：NUC980 Chili、Nuvoton Linux 6.6、Chili Device Tree、BusyBox／mdev，以及 libusb。

<a id="clone"></a>

## 1. 建立獨立 BSP 工作目錄

```bash
mkdir -p ~/workspace/NUC980
cd ~/workspace/NUC980
git clone https://github.com/OpenNuvoton/buildroot_2024.git
cd buildroot_2024
git rev-parse HEAD
ls configs/ | grep nuc980
```

| 指令 | 功能與用途 | 結果 |
|---|---|---|
| `mkdir -p` | 建立工作目錄，保留 VM 隨附的其他 BSP | 新工作目錄 |
| `cd` | 將接下來的 Git／make 限定在該目錄 | `pwd` 可確認位置 |
| `git clone` | 取得廠商 Buildroot source 與 Git history | `buildroot_2024/` |
| `git rev-parse HEAD` | 記錄完整 source commit | 可重現的版本識別 |
| `ls ... \| grep nuc980` | 查看此 checkout 實際提供的 NUC980 board presets | 應包含 Chili defconfig |

本文設定名稱以 Buildroot commit [`bd41f72a`](https://github.com/OpenNuvoton/buildroot_2024/tree/bd41f72a)為參考。新 clone 取得的分支可能已更新，應記錄實際 commit 並比對選項；有既存工作目錄時，先確認 `pwd`、`git status --short` 與設定備份，再繼續。

<a id="board-defconfig"></a>

## 2. 載入 Chili board defconfig

首次設定、尚無需保留的自訂 `.config` 時，在 Buildroot 根目錄執行：

```bash
make nuvoton_nuc980_chili_defconfig
```

這個 target 將廠商的 Chili 系統預設值展開成 Buildroot 根目錄的 `.config`。首次可能先以 Host GCC 建置 Kconfig 工具，正常會看到 compiler 與目錄建立訊息。

```text
# configuration written to .../buildroot_2024/.config
```

`defconfig` 是起點，`.config` 是目前工作設定。完成自訂設定後再次載入 board defconfig，會重建工作設定；接續既有進度時應直接讀取現有 `.config`。

<a id="menuconfig"></a>

## 3. menuconfig 的操作

```bash
make menuconfig
```

| 按鍵／標記 | 意義 |
|---|---|
| 上下方向鍵 | 移動反白游標 |
| Enter | 進入子選單、選擇 choice 或編輯字串 |
| Y／N／Space | 啟用、停用或切換可選設定 |
| `/` | 搜尋設定 symbol |
| Search Results 中的 `1` 等數字 | 跳轉至該搜尋結果的設定位置 |
| Esc 兩次 | 返回上一層；搜尋跳轉後可能先回搜尋結果 |
| `[*]`／`[ ]` | 已啟用／未啟用 |
| `()` | 字串目前為空 |

搜尋結果描述設定與相依條件；真正的選項在跳轉後的選單。需依搜尋結果實際顯示的數字操作。

<a id="linux-version"></a>

## 4. 選擇 Nuvoton Linux 6.6

1. 主選單選 `Kernel`，按 Enter。
2. 啟用 `Linux Kernel`。
3. `Kernel version` 選 `Nuvoton NUC980`。
4. `NUC980 Version` 選 `Kernel 6.6`。
5. `Custom repository version` 設定來源版本。初次依廠商流程使用 `master` 時，需另記錄實際解析的 source version。
6. `Kernel configuration` 選 `Using an in-tree defconfig file`。
7. `Defconfig name` 填 `nuc980`，不加 `_defconfig`。
8. `Kernel binary format` 選 `uImage`；保留該板卡配置的 compression 與 load address，後續和 U-Boot 核對。

![Buildroot Kernel 選單：Nuvoton NUC980、Kernel 6.6、nuc980 defconfig 與 uImage](assets/01-kernel-menu.png)

`Nuvoton NUC980` 選項會使用廠商 BSP 的 source 選擇邏輯。另一個名稱為 `Latest version (6.6)` 的選項屬於通用上游 Kernel 路線，不能只依數字相同就當作同一份 source。[此版本 Kernel Kconfig](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/linux/Config.in)定義這些選項。

<a id="libusb-package"></a>

## 5. 啟用 libusb 套件

目的：讓 NUC980 rootfs 具備 libusb library，並讓交叉編譯的 sysroot 提供對應 header／library。

1. 在 menuconfig 按 `/`，輸入 `BR2_PACKAGE_LIBUSB`，按 Enter。
2. 搜尋結果若標示 `(1)`，直接按鍵盤 `1` 跳轉。
3. 在 `Target packages → Libraries → Hardware handling` 找到 `libusb`，按 Y。
4. 保持 `build libusb examples` 未啟用即可；它是額外範例程式，不是 library 本體。

![libusb Search Results：BR2_PACKAGE_LIBUSB 尚為 n，左側的 1 用於跳轉設定](assets/02-libusb-search.png)

圖中是**啟用前的搜尋結果**。需先按 `1`，進入實際選單後才按 Y；完成應顯示 `[*] libusb`。

[libusb 套件定義](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/package/libusb/Config.in)要求 toolchain 支援 threads 且 GCC 至少 4.9。條件不符時，先檢查 toolchain 設定。

`usbutils` 提供完整 `lsusb` 等工具；此版 [usbutils 定義](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/package/usbutils/Config.in)另依賴 udev。Chili 預設使用 mdev，可先保留，並以 sysfs／libusb 進行 USB 識別；libusb 與 usbutils 是不同套件。

<a id="chili-dts"></a>

## 6. 指定 Chili Device Tree

Device Tree 描述板上的記憶體、controller、pinmux、Flash partition 等。只選 `nuc980` Kernel defconfig，仍需指定 Chili 的板級 DTS。

1. 在 menuconfig 按 `/`，搜尋 `BR2_LINUX_KERNEL_INTREE_DTS_NAME`。
2. 依 Search Results 的數字跳轉。
3. 反白 `In-tree Device Tree Source file names`，按 Enter。
4. 填入 `nuvoton/nuc980-chili`，按 Enter。
5. 保留其他 DTS／overlay 欄位原值，離開並保存設定。

![Device Tree 選單：In-tree DTS name 填入前的空白欄位](assets/03-dts-menu.png)

圖中是**填入前**的狀態。填入後應出現 `(nuvoton/nuc980-chili)`；此值不帶 `.dts` 或 `.dtb` 副檔名，對應 Kernel source 內的 `arch/arm/boot/dts/nuvoton/nuc980-chili.dts`。

<a id="save-check"></a>

## 7. 保存並核對工作配置

Exit 回到最外層，出現保存詢問時選 Yes；若使用底部 Save，確認保存到目前工作目錄的 `.config`。回 Terminal 執行：

```bash
grep -E '^BR2_(LINUX_KERNEL|TARGET_KERNEL_NUC980|PACKAGE_LIBUSB)' .config
```

關鍵設定應包含：

```ini
BR2_LINUX_KERNEL=y
BR2_LINUX_KERNEL_NUC980=y
BR2_LINUX_KERNEL_NUC980_6_6_VERSION=y
BR2_LINUX_KERNEL_DEFCONFIG="nuc980"
BR2_LINUX_KERNEL_DTS_SUPPORT=y
BR2_LINUX_KERNEL_INTREE_DTS_NAME="nuvoton/nuc980-chili"
BR2_PACKAGE_LIBUSB=y
```

`grep` 顯示的是**Buildroot 工作配置**。這證明選項已保存，尚不代表 Kernel、DTB、libusb 或 rootfs 已編譯完成。

<a id="toolchain-rootfs"></a>

## 8. 交叉檢查 toolchain、rootfs 與 bootloader

```bash
grep -E '^BR2_(arm|ARM|GCC_TARGET_|TOOLCHAIN_BUILDROOT|GCC_VERSION|USE_MMU)' .config
grep -E '^BR2_(TARGET_ROOTFS|TARGET_UBOOT|ROOTFS_|INIT_)' .config
```

| 元件 | Chili 此流程的設定方向 | 用途 |
|---|---|---|
| CPU／ABI | ARM926EJ-S、ARMv5、EABI、soft-float | 產生可在 NUC980 執行的程式 |
| Toolchain | Buildroot internal | 由 BSP 建立 compiler、C library 與 sysroot |
| Init | BusyBox | 開機後啟動 shell 與服務 |
| `/dev` 管理 | mdev | 建立／管理裝置節點 |
| Rootfs formats | CPIO／initramfs、JFFS2、TAR 等，以實際 `.config` 為準 | 各自有不同的打包／開機用途 |
| U-Boot | 廠商 source、`nuc980_chili` board config | 在 Linux 前載入映像與 DTB |

多個 rootfs 格式被啟用，不代表所有檔案都要寫入 Flash。實際開機路線由 U-Boot、Kernel command line、DTB 與 storage layout 決定。

<a id="preserve"></a>

## 9. 備份與保存設定

在重新配置或重試前，保存 `.config` 與 source version：

```bash
git rev-parse HEAD
git status --short
backup="../nuc980-chili-$(date +%Y%m%d-%H%M%S).config"
cp -ip .config "$backup"
```

`cp -p` 保留時間等屬性，`-i` 在同名檔存在時詢問。`.config` 常被 Git 忽略，因此 `git status` 沒有變更也不能代替設定備份。

作為正式可重現配置時，可另用 `make savedefconfig` 保存精簡設定；其輸出位置由 `BR2_DEFCONFIG` 決定，執行前應確認位置及既有檔案。Kernel driver 的自訂則需用 Kernel defconfig／fragment 保存，兩種設定分開維護。

廠商 Chili post-build script 使用預設 `output/target` 路徑。改用 `O=...` 前需先確認 [post-build script](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/board/nuvoton/nuc9x0/install_rootfs_chili.sh)是否支援；本流程保留預設 output 位置。

[下一章：Kernel configure 與 BSP 編譯 →](build.html)
