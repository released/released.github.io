[指南首頁](index.html) · [上一章：設定](configuration.html) · [下一章：Chili 板卡](board.html)

<a id="article_top"></a>

# Kernel configure 與 BSP 編譯

執行位置：Ubuntu VM 的 `buildroot_2024` 根目錄。此章依序處理 Host dependencies、Kernel configuration、完整 BSP build 及產物檢查。

<a id="build-targets"></a>

## 建置指令與預期結果對照

| 指令核心 | 功能與用途 | 預期主要結果 | 完成後的步驟 |
|---|---|---|---|
| `make linux-configure BR2_JLEVEL=4` | 準備 Kernel source、必要 toolchain／相依項目，載入 defconfig 並套用 fixups | Kernel 專用 `.config`；此流程通常為 `output/build/linux/.config` | 核對 USB Kernel 配置與 Chili DTS |
| `make BR2_JLEVEL=4` | 建置 Buildroot `.config` 選定的完整系統 | Kernel／DTB、U-Boot、Target packages 與 rootfs images | 核對 exit status 與 `output/images/` 產物，再規劃上板 |

`linux-configure` 是指定的 make target；省略 target 的 `make` 使用完整系統的預設目標。完整 build 會沿用已完成的相依產物，是否重建由目前 source／設定與建置狀態決定。[Kernel target 定義](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/linux/linux.mk)與 [Buildroot 預設目標](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/Makefile)可對照其範圍。

本章先建立原廠 BSP 與 libusb 工具鏈。它尚未加入本範例的 UART 更新服務；
完成後需依[產品建置流程](product-uart.html#sample-source)執行 `scripts/build_product.sh`，
產生包含應用程式、接收服務及 **16 MiB Kernel 分區**的整套 NuWriter 輸入。

`BR2_JLEVEL=4` 在兩者都控制套件內並行工作數。`set -o pipefail`、`2>&1`、`tee`、log 檔名與 `PIPESTATUS` 用來處理輸出及狀態，不改變 target 的工作範圍。以下結果均為操作預期或格式說明，當次建置仍需依實際輸出判定。

<a id="first-configure"></a>

## 1. 首次 linux-configure 為什麼會很久

**首次 `make linux-configure` 可能需要相當長的時間。** Buildroot 會先滿足相依條件，工作不限於讀取一份設定檔：

- 下載並解壓 Linux 6.6 source code。
- 建立所需的 ARM Cross Compiler，以及 C library、sysroot 與其他相依工具。
- 載入 `nuc980_defconfig`，並套用 Buildroot 所需的 Kernel 設定。
- 產生 **Linux Kernel 專用的 `.config`**。

實際執行順序由相依關係決定。曾建立相同工具鏈或下載快取時可省去部分工作；網路速度、VM CPU／RAM、Swap 與磁碟效能都會影響時間，不能用固定分鐘數判斷成敗。

```mermaid
flowchart TD
    accTitle: 首次 Kernel configure 的工作與完成判準
    accDescr: Buildroot 依工作配置滿足工具鏈與來源相依條件，準備 Linux source，套用 nuc980 defconfig 及 Kernel 設定，命令成功結束且產生 Kernel config 後，才進入 USB 配置核對與完整 build。
    C["Buildroot .config"] --> D["取得來源／滿足相依項目<br/>toolchain、glibc、Host tools"]
    D --> K["準備 Linux source"]
    K --> F["nuc980_defconfig<br/>Buildroot Kernel 調整"]
    F --> O["Kernel .config"]
    O --> R{"命令成功結束<br/>且配置可讀？"}
    R -->|"是"| V["核對 USB／DTS，接續完整 build"]
    R -->|"否"| E["保留 log，找實際失敗階段"]
```

看到 `host-gcc`、`gcc-initial`、`glibc`、`sysroot`、下載／解壓等內容，都可能是這一輪必要的相依工作。`Nothing to be done for ...` 通常只表示該子目錄不需更新，不能單憑這一行判斷整體完成。

<a id="dependencies"></a>

## 2. 檢查基本 Host dependencies

```bash
make dependencies
rc=$?
printf 'dependencies exit=%s\n' "$rc"
```

這個 target 檢查建置需要的基本 Host 工具。沒有訊息且 exit status 為 0 可正常通過；若列出缺工具，先處理對應項目。它沒有完成 ARM toolchain、Kernel 或所有套件的編譯。

<a id="configure-command"></a>

## 3. 啟動 Kernel configuration 並記錄 log

**使用 Bash**，在 Buildroot 根目錄執行。既有同名 log 應先保存，`tee` 預設會覆寫檔案。

```bash
set -o pipefail
make linux-configure BR2_JLEVEL=4 2>&1 | tee linux-configure.log
pipeline_status=("${PIPESTATUS[@]}")
printf 'make exit=%s, tee exit=%s\n' "${pipeline_status[0]}" "${pipeline_status[1]}"
```

| 片段 | 功能 | 用途 |
|---|---|---|
| `set -o pipefail` | 調整目前 Bash 的 pipeline exit status 規則 | make 失敗時，不讓 tee 成功掩蓋整段 pipeline 的失敗 |
| `make linux-configure` | 執行 Linux package 的 configure 階段及必要相依工作 | 取得可供後續編譯的 Kernel source／配置 |
| `BR2_JLEVEL=4` | 設定 Buildroot 套件建置的並行工作數 | 讓此 VM 的首次工具鏈／Kernel 工作保持合適負載 |
| `2>&1` | 將 stderr 合併到 stdout | 讓錯誤訊息也進入 log |
| `\| tee ...` | 同時顯示並寫入檔案 | 觀察進度、保留完整診斷 |
| `PIPESTATUS` | Bash 陣列，保留 pipeline 各段的狀態 | 分別確認 make 與 log 寫入結果 |

`pipeline_status=(...)` 必須緊接 pipeline，因為任何後續命令都會更新狀態。若已執行過其他命令，只能由 log／產物補充判讀，不能用新的 `$?` 當作先前 make 的結果。

**預期結果**：命令結束並返回 Shell，狀態保存命令印出：

```text
make exit=0, tee exit=0
```

Kernel source directory 應有可讀 `.config`，下一節提供查詢命令。首次可看到 source 準備、Host 工具及 Kconfig 等訊息；已有成功產物時可跳過部分階段，不要求每次 log 相同。任一非零時先保留 log 及錯誤，不能只因 `.config` 存在就當作整個命令成功。

<a id="progress"></a>

## 4. 建置期間如何觀察

保留正在建置的 Terminal。另一個 Ubuntu Terminal 切到同一個 Buildroot 工作目錄後，可執行：

```bash
tail -n 40 linux-configure.log
free -h
df -h /
```

- `tail` 讀取最近輸出，觀察目前 package／source 階段。
- `free` 檢查 available memory 與 Swap；大量 Swap 可能使建置明顯變慢。
- `df` 檢查檔案系統空間；下載與展開 source 會持續增加使用量。

以 `tail -f linux-configure.log` 持續觀察時，按 `Ctrl+C` 退出的是這個觀察命令。正在另一個 Terminal 執行的 build 仍需另行確認。避免同時啟動第二個指向同一 output 的 make。

<a id="configure-result"></a>

## 5. configure 結束後確認什麼

```bash
tail -n 40 linux-configure.log
find output/build -maxdepth 2 -type f \( -path '*/linux/.config' -o -path '*/linux-*/.config' \)
```

成功條件是 make 與 log 寫入成功，且實際 Kernel build directory 中出現可讀 `.config`。若找到多個 Linux directory，需依當次 log 與版本辨識，不能任選第一個。

此 Nuvoton BSP 的目錄可能直接名為 `output/build/linux`；目錄名稱不一定含版本尾綴。`find` 同時涵蓋 `linux` 與 `linux-*`，並應與當次 log 的 source／config 路徑核對。

| 配置階段訊息 | 功能與判讀 |
|---|---|
| `>>> linux Extracting` | 將下載的 source archive 解壓至 Kernel 工作目錄 |
| `>>> linux Patching` | 執行配置的補丁流程；實際套用哪些 patch 以完整 log 為準 |
| `HOSTCC`／`HOSTLD` | 建立在 Ubuntu 執行的 Kconfig 等工具 |
| `LEX`／`YACC` | 產生 Kconfig 使用的 lexer／parser 程式 |
| `Using .../.config as base` | 以該 Kernel 配置作為合併起點 |
| `merged configuration ... (needs make)` | 合併工具的中間提示，接續仍需 Kernel Kconfig 處理 |
| `Updating kernel config with fixups` | Buildroot 套用所需的 Kernel 配置調整 |
| `configuration written to .config` | 該階段已寫出配置，繼續看後續狀態與最終 exit status |

若 `needs make` 後已接續完成 fixups、寫出配置並返回 Shell，不能只用那句中間提示判斷失敗。`>>> linux Configuring` 是階段名稱；是否成功仍需結束狀態、log 與產物共同判讀。

| 檔案 | 所屬系統 | 控制範圍 |
|---|---|---|
| Buildroot 根目錄 `.config` | Buildroot | CPU／toolchain、packages、Kernel source、DTS 名稱、rootfs |
| `output/build/linux/.config`（或實際 `linux-*` 目錄） | Linux Kernel | driver、filesystem、USB、network 等 Kernel 功能 |

Kernel `.config` 產生後，仍需核對 USB／板卡設定；完整 Kernel image、rootfs 與 U-Boot 則由後續完整 build 產生。

<a id="kernel-usb"></a>

## 6. 核對 USB Host 與 Chili DTS

先從上一節 `find` 的結果，確認當次 Kernel `.config` 的路徑。在 Bash 輸入下列指令：

```bash
read -r -p 'Kernel directory (without /.config): ' KDIR
```

看到提示後，貼上該 `.config` 的上層目錄路徑，按 Enter。`read` 將輸入保存在變數 `KDIR`；路徑不包含最後的 `/.config`，也不使用萬用字元。接著檢查檔案存在：

例如 log 顯示 `output/build/linux/.config`，提示時填入 `output/build/linux`；該 BSP 已確定使用此目錄時，也可直接執行 `KDIR=output/build/linux`。

```bash
test -r "$KDIR/.config"
rc=$?
printf 'Kernel config readable: exit=%s\n' "$rc"
```

`test -r` 檢查檔案是否可讀，exit 0 才繼續以下查詢；非零時先修正目錄。

```bash
grep -E '^(CONFIG_(USB|USB_EHCI_HCD|USB_NUC980_EHCI|USB_OHCI_HCD|USB_NUC980_OHCI|DEVTMPFS|DEVTMPFS_MOUNT)=|# CONFIG_(USB|USB_EHCI_HCD|USB_NUC980_EHCI|USB_OHCI_HCD|USB_NUC980_OHCI) is not set)' "$KDIR/.config"
grep -n -A 12 -E 'usbh_ehci@|usbh_ohci@' "$KDIR/arch/arm/boot/dts/nuvoton/nuc980-chili.dts"
```

| 核對內容 | 配置符號／條件 | 原因 |
|---|---|---|
| USB Core | `CONFIG_USB=y` | 提供枚舉與傳輸的共用基礎 |
| EHCI／NUC980 EHCI | `CONFIG_USB_EHCI_HCD=y`、`CONFIG_USB_NUC980_EHCI=y` | 對應 High-speed Host controller 路徑 |
| OHCI／NUC980 OHCI | `CONFIG_USB_OHCI_HCD=y`、`CONFIG_USB_NUC980_OHCI=y` | 確認 Full-speed／Low-speed controller 路徑；M032 為 Full-speed device |
| devtmpfs | `CONFIG_DEVTMPFS=y`、`CONFIG_DEVTMPFS_MOUNT=y` | 配置裝置節點檔案系統支援，執行時仍需確認掛載／mdev 與 USB nodes |
| Chili DTS Host nodes | 各 node 的 `status = "okay"` | 硬體描述需啟用正確 controller |

`=y` 表示直接編入 Kernel；`=m` 表示 module，還需確認 module 的打包與載入。配置為 `y` 代表編譯功能已選定，實機仍需觀察 controller 初始化與裝置枚舉。

DTS 查詢的 `-n` 顯示行號，`-A 12` 顯示匹配行及後續 12 行，方便查看 node 內的 `status`。若沒有輸出，先核對該版 source 的路徑與節點寫法。

Chili source 的 Host nodes 為 `usbh_ehci@b0015000` 與 `usbh_ohci@b0017000`。兩者 `status = "okay"` 表示板級描述有啟用這些 controller；相鄰的 `usbdev` 屬 Device controller，需依其角色分開判讀。DT source、編譯後 DTB 與板卡實際載入的 DTB，仍是不同核對位置。

最終以實際 Kernel `.config` 與板卡接法為準。[官方 nuc980_defconfig](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/arch/arm/configs/nuc980_defconfig)與 [Chili DTS](https://github.com/OpenNuvoton/NUC980-linux-6.6.y/blob/master/arch/arm/boot/dts/nuvoton/nuc980-chili.dts)可用作 source 對照，遠端 `master` 的內容不等於當次已下載版本。

需要調整 driver 時使用 `make linux-menuconfig`；這是 Kernel 選單，與 Buildroot `make menuconfig` 不同。變更應另存成 Kernel defconfig／fragment，不能只留在 `output/build` 暫存目錄。

libusb 直接使用 USB device nodes；本流程不以 `CONFIG_HIDRAW` 產生 `/dev/hidrawN` 作必要條件，詳見 [libusb 章節](libusb.html#kernel-path)。

<a id="full-build"></a>

## 7. 完整 BSP build

完成 Kernel 配置核對後，在同一個 Buildroot 根目錄執行：

```bash
build_log="build-$(date +%Y%m%d-%H%M%S).log"
set -o pipefail
make BR2_JLEVEL=4 2>&1 | tee "$build_log"
pipeline_status=("${PIPESTATUS[@]}")
printf 'make exit=%s, tee exit=%s\n' "${pipeline_status[0]}" "${pipeline_status[1]}"
printf 'log=%s\n' "$build_log"
```

`build_log` 使用 VM 當時的日期與時間區分各次 build。`PIPESTATUS` 必須立即保存，兩個 exit status 皆為 0 才表示 build 與 log 寫入均成功；下一節再核對實際產物。保留同一個 Bash session，便於繼續讀取已保存的狀態。

**預期結果與完成判準**：

| 觀察位置 | 預期內容 | 判讀 |
|---|---|---|
| 執行期間 | 繼續完成選定的 Kernel、DTB、bootloader、套件與 filesystem images | 順序及訊息依相依項目與既有產物而異；首次仍可能很久 |
| 最後狀態 | `make exit=0, tee exit=0` | 任一非零先查 log，不進入 Flash 更新 |
| log 名稱 | `log=` 後印出 `build-YYYYMMDD-HHMMSS.log` 形式的實際檔名 | 日期／時間取自 VM，供後續讀取 |
| 產物目錄 | `output/images/` 內有當次選定的 images | 依下一節核對檔案，Shell 返回本身不能代替產物檢查 |

完整 `make` 會依工作配置繼續建立 Kernel、bootloader、Target packages 與 filesystem images。已有工具鏈與 source 時通常可沿用相依產物。配置輸入變動後是否需 rebuild，由變更種類決定；發生錯誤時先保留 log，而非直接清除全部 output。

### Rootfs 打包末段訊息

| 訊息／工具 | 功能與用途 |
|---|---|
| `buildroot-fs/tar/fakeroot` | Buildroot 為 TAR rootfs 產生的打包腳本 |
| `fakeroot` | 在 image 製作時模擬 root 權限相關檔案屬性，避免整個 build 以 root 執行 |
| `makedevs -d` | 依 device／permission table 處理 image 內的 metadata |
| `tar` 輸出到 `output/images/rootfs.tar` | 將組裝的 rootfs 封裝為 TAR 檔 |
| image 組裝樹中 `run`／`tmp` 等目錄的整理 | 處理 filesystem image 的建置內容 |
| `ln -snf` 與 `output/staging` | 建立指向 ARM toolchain sysroot 的 staging 入口 |

這些是 build 的腳本輸出，毋須手動複製重跑其打包／清理命令。[Buildroot manual 第 9.5 節](https://buildroot.org/downloads/manual/manual.html)說明 `fakeroot` 在 image 製作中的權限模擬用途。

`make exit=0, tee exit=0` 確認命令與 log 寫入成功；後續仍需用實際目錄清單確認 images，不能由 rootfs 打包訊息推定所有檔案的大小或 Flash layout。

<a id="outputs"></a>

## 8. 產物的用途與檢查

完整 build 結束後，在同一個 Bash session 執行：

第一步先列出 images 與實際 cross compiler：

```bash
ls -lh output/images/
ls output/host/bin/arm*-gcc
```

預期第一行顯示當次 images 的名稱／大小，第二行顯示 ARM compiler 的實際路徑與 prefix。清單與選定配置相符後，再進行下列完整狀態、log 及 SHA256 查詢：

```bash
printf 'make exit=%s, tee exit=%s\n' "${pipeline_status[0]}" "${pipeline_status[1]}"
tail -n 30 "$build_log"
ls -lh output/images/
ls output/host/bin/arm*-gcc
find output/images -maxdepth 1 -type f -exec sha256sum {} +
```

| 查詢命令 | 功能與用途 | 預期結果 |
|---|---|---|
| `printf` | 讀取已保存的 make／tee 狀態 | 成功時兩者皆為 0 |
| `tail -n 30 "$build_log"` | 取得 log 最後 30 行 | 近期建置訊息；錯誤時可據此開始定位 |
| `ls -lh output/images/` | 列出 image 檔名與大小 | 可見當次選定的 Kernel、Chili DTB、bootloader／rootfs 產物 |
| `ls output/host/bin/arm*-gcc` | 找實際 ARM compiler | 顯示該 BSP 產生的 compiler 路徑／prefix |
| `find ... -exec sha256sum` | 逐一讀取一般 image 檔案計算雜湊 | 每個檔案一行 SHA256 與檔名，供後續比對 |

這些查詢不啟動第二次 build。變數取自上一節，同一個 Bash 才能直接使用；若 session 已換過，先依實際檔案找到 log，不能以新的 `$?` 代替原 make 狀態。

| 位置／常見檔案 | 用途 | 後續確認 |
|---|---|---|
| `output/host/bin/arm*-gcc` | 在 Ubuntu 執行的 ARM cross compiler | 實際 prefix、CPU／ABI、sysroot |
| `output/staging/` | ARM library／header 的 sysroot 入口 | libusb headers／link library |
| `output/target/` | rootfs 組裝內容 | application、shared library、init scripts |
| `output/images/u-boot.bin` | bootloader binary | board、storage、environment 配置 |
| `output/images/uImage` | U-Boot 格式 Kernel image | image size、load／entry address、是否含 initramfs |
| `output/images/nuc980-chili.dtb` | Chili board 編譯後的 Device Tree | model、USB nodes、bootargs、partitions |
| `output/images/rootfs.cpio` | CPIO rootfs，可供 initramfs 配置使用 | 是否整合進 Kernel，或由 bootloader 另外載入 |
| `output/images/rootfs.jffs2` | JFFS2 rootfs image | Flash 分區、erase size 與 bootargs |
| `output/images/rootfs.tar` | Rootfs 封存檔 | 依選用方式解壓部署 |
| `output/images/980image` | BSP 額外複製的映像 | 實際 source 的封裝方式與對應啟動流程 |

實際檔名依版本與設定而異。`sha256sum` 保存檔案內容識別，用來比對傳輸／備份；它不能代替上板開機測試。

### 多個 DTB 與 compiler 檔名的判讀

- NUC980 的 [Buildroot 安裝規則](https://github.com/OpenNuvoton/buildroot_2024/blob/bd41f72a/linux/linux.mk) 會把 Kernel 相鄰 `image/` 目錄的 `980image` 及全部 `*.dtb` 複製到輸出目錄。因此同時出現其他板型 DTB 並不表示 Chili 配置失效；Chili board 選用 `nuc980-chili.dtb`。
- `980image` 的複製來源可由上述規則確認。可將 uImage 內 ARM zImage 的解壓內容與它比對；本教學配置的兩者 SHA256 相同，980image 是 raw Image，沒有 legacy uImage header，也不是整顆 Flash pack。本開機方案使用 uImage。
- Compiler 清單可能同時出現 `arm-linux-gcc` 與 `arm-nuvoton-linux-gnueabi-gcc`。檔名存在只確認工具入口；版本、target tuple、sysroot 及兩者是否為相同工具的連結，需另外查詢。
- 多種 rootfs 產物對應不同部署方式，不代表必須全部寫入 Flash。

### 精確檔案長度與 uImage header

`ls -lh` 的 `12M` 等數字經過取整，分區容量比對改用精確 bytes。在 Ubuntu VM 的 Buildroot 根目錄執行：

```bash
stat -c '%n: %s bytes' output/images/uImage output/images/nuc980-chili.dtb \
    output/images/u-boot.bin output/images/rootfs.jffs2 output/images/980image
output/host/bin/mkimage -l output/images/uImage
```

| 命令 | 功能與用途 | 預期結果 |
|---|---|---|
| `stat -c '%n: %s bytes' ...` | 讀取五個完整映像檔案的精確長度，供分區容量及傳輸比對 | 五行檔名與正整數 bytes |
| `output/host/bin/mkimage -l ...` | 使用 Buildroot Host 工具列出 uImage header | 可辨識的 image type、`Data Size`、`Load Address`、`Entry Point` 等欄位 |

- `stat` 的完整檔案長度與 header 的 Data Size 分別保存；Flash 分區 fit 判斷需核對完整映像長度與本地實際分區。
- 本範例產品 Kernel 分區為 16 MiB，即 `0x01000000`／16,777,216 bytes，不能僅憑 `12M` 顯示判定是否放得下。原廠 BSP 預設分區可能不同，需依[成套產品配置](product-uart.html)核對。
- Flash offset、Kernel load address、entry address 與 DTB RAM address 是不同值，需逐一核對。
- 若檔案不存在、Host 工具缺失或 header 無法辨識，保存錯誤，先核對工具／檔案來源。這兩行只讀取檔案，不修改映像，也不重新編譯 BSP。

### Header 與容量的判讀範例

| 欄位 | 範例 | 判讀 |
|---|---|---|
| Image Name | `Linux-6.6.93` | 映像內名稱；上板後另以 `uname -r` 確認實際執行版本 |
| Image Type | ARM Linux Kernel Image (uncompressed) | header 宣告的架構、種類與壓縮欄位 |
| Data Size | 12,587,416 bytes | 產品映像的 payload 長度範例 |
| 完整檔案長度（`stat`） | 12,587,480 bytes | 分區容量比對使用的檔案長度 |
| Load Address | `0x00008000` | image data 的 RAM 載入位址 |
| Entry Point | `0x00008000` | Kernel image 的執行入口 |

- 範例中完整檔案比 Data Size 多 64 bytes，符合 [U-Boot legacy image 的 header 格式](https://github.com/u-boot/u-boot/blob/master/doc/mkimage.1)。Load／entry address 與 Flash 儲存偏移分開核對。
- 使用本範例的 16 MiB 產品分區時，範例剩餘容量為 `16,777,216 - 12,587,480 = 4,189,736 bytes`。U-Boot 讀取範圍、映像格式與實際開機仍須確認。
- 增加套件或改變 initramfs 內容後，重新取得映像大小；範例數值不作為其他 build 的固定值。
- `uncompressed` 是 header 的壓縮欄位；payload 內部格式及 initramfs 壓縮配置另行核對。

下一步在[板卡章節核對本地 DTS 分區與 bootargs](board.html#uboot)，將實際容量與開機配置對上。

<a id="errors"></a>

## 9. 常見錯誤與下一步

| 現象 | 優先檢查 | 保留資料 |
|---|---|---|
| 下載 DNS／TLS／連線失敗 | 失敗 URL、網路、proxy、系統時間與上游狀態 | package 名稱與下載錯誤 |
| 缺 header／command not found | 對應 Host development package 或工具 | 第一個實際 compiler error |
| `Killed`／OOM | RAM、Swap、kernel log、工作數 | 失敗程序與資源狀態 |
| `No space left on device` | `df -h`、必要時 `df -i` | 失敗路徑與容量 |
| `make: ... Error 2` | 往前找到真正失敗的 package 與命令 | 完整 log；Error 2 通常只是外層回報 |
| `.config` 或必要 image 不存在 | 當次 exit status、配置與 source directory | 當次 log 與工作設定 |

重試前確認前一個 make 已結束，並保留前次 log。重載 board defconfig 或清除 output 會影響已完成的工作，不能當作所有錯誤的通用處理。

[下一章：Chili 開機與 USB Host →](board.html)
