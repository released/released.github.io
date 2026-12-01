[指南首頁](index.html) · [上一章：Chili 開機與 USB](board.html)

<a id="article_top"></a>

# libusb 與 M032 LED

此章定義 NUC980 Linux host 的整合路線：在 User Space 使用 libusb-1.0，傳輸層、協定編碼與 LED pattern 排程分開處理。下列 64-byte 命令表對應自製 M032 RGB 韌體；原廠範例的 Report ID／Feature report 契約另行對照。

完整 custom／vendor byte 表、RGB／亮度及原廠擴充格式見 [USB 協定參考](usb-protocol.html)。

<a id="kernel-path"></a>

## 1. HID device 為什麼也能用 libusb

HID 是 USB interface class，libusb 是 host application 存取 USB 的 library，兩者位於不同層次。Linux 可在使用者空間取得 device handle、claim interface，透過該 interface 的 Interrupt endpoints 傳輸資料。

```mermaid
flowchart TD
    accTitle: libusb 控制 M032 的資料路徑
    accDescr: NUC980 application 先產生 LED 命令，經 libusb 與 Linux usbfs、USB Core、Host controller 傳送至 M032 HID interface，最後由 M032 控制 LED。HID kernel driver 若已綁定，需協調 interface ownership。
    A["Pattern／effect command"] --> B["libusb-1.0<br/>open／claim／Control 或 Interrupt transfer"]
    B --> C["Linux usbfs<br/>/dev/bus/usb/BBB/DDD"]
    C --> D["USB Core／NUC980 Host controller"]
    D --> E["M032 HID interface 0"]
    E --> F["Command parser／SPI + PDMA／LED"]
    H["既有 HID kernel driver"] -. "claim 前協調 ownership" .-> B
```

| 需求 | 作用 |
|---|---|
| Kernel USB Core 與正確 Host controller | 實體 USB 枚舉及傳輸 |
| 可存取的 USB device nodes | 讓 libusb backend 開啟裝置 |
| libusb library 與 application | User Space 的傳輸 API |
| interface claim／driver 協調 | 確保同一 interface 的使用者明確 |

此路線不以 `/dev/hidrawN` 為必要入口，因此不需要為了 application 特別啟用 `CONFIG_HIDRAW`。若現有 Kernel 已綁定 HID driver，需在 claim／release 時協調，不能讓兩方同時占用 interface。參見 [libusb device handling](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html)。

<a id="endpoints"></a>

## 2. Interface、endpoint 與 report

以下是自製 M032 RGB HID 介面的契約值，需與實際燒錄版本的 descriptor 相符。

| 欄位 | 值 | 用途 |
|---|---|---|
| VID／PID | `0x0416`／`0x0125` | 篩選候選 device；仍需核對介面與 endpoint |
| Configuration | `1` | 此 device 的 USB configuration |
| Interface／Alternate setting | `0`／`0` | application 要 claim 的介面 |
| Class | HID `0x03` | 介面類別 |
| Interrupt OUT | `0x02`，64 bytes | Host → M032 command |
| Interrupt IN | `0x81`，64 bytes | M032 → Host response |
| Report ID | descriptor 未定義 | libusb wire transfer 直接傳送 64 bytes |

Endpoint address 的最高 bit 表示方向：`0x81` 是 IN endpoint 1，`0x02` 是 OUT endpoint 2。IN／OUT 以 host 方向定義。

MCU source 中 `EP2`／`EP3` 可能是 USB controller 的內部 slot 名稱，不是 host 要傳入 libusb 的 endpoint address。Windows HID API 可能要求在 buffer 前放一個 report-ID byte `0x00`；該 API 封裝 byte 不屬於此裝置的 64-byte wire report，libusb 不應照搬成 65 bytes。

<a id="protocol-pairing"></a>

### 原廠與自製韌體的 protocol 配對

`EC_M032_SPI_WS2812B_LED_Strip_V1.00` 與自製 RGB 範例都使用 `0416:0125`，Interrupt endpoint 也同為 IN `0x81`／OUT `0x02`。Host 需依明確的 protocol 選擇及／或 HID report descriptor 核對配對，VID/PID 本身不足以區分。

| 契約 | 原廠範例 | 自製 RGB 範例 |
|---|---|---|
| 一般命令 | Report ID1／2／3，各7-byte data＋ID，共8bytes | 無 Report ID，固定64bytes，A5／version／CRC-8 |
| 即時像素 | AP Sync：Feature ID4，301-byte data＋ID，共302bytes | SET_PIXELS，固定64-byte Interrupt frame |
| Host 傳輸路徑 | 一般命令用 Interrupt；AP Sync 用 EP0 HID SET_REPORT Control transfer | 現有命令表使用 Interrupt transfer |
| 依據 | 該套件的 descriptors.c／hid_transfer.c 及 NuLEDDongle TransferSyncColor | 自製 descriptor／USB_HID_PROTOCOL.md／command parser |

- Endpoint 最大封包64bytes與Feature完整report長度分開判讀；302-byte Control data stage由USB堆疊處理，不能直接當作一筆64-byte Interrupt命令。
- 原廠SetMode會呼叫WriteNewSetting並擦寫Data Flash；即時frame更新使用AP Sync通道，持久化設定與高頻畫面更新分開。
- 共用效果層可產生logical RGB frame，再由對應encoder封裝。兩種wire protocol需分別實作與驗證，不假設同一MCU image同時接受兩種格式。

效果參數可分為色彩、亮度、速度及適用的方向；[COUGAR鍵盤手冊](https://cougargaming.com/fileadmin/downloads/USERS_MANUAL/COUGAR%20Ultimus%20Pro_usermanual.pdf)第2頁提供靜態、呼吸、色彩循環等控制方式參考。M032的USB封包仍以各版本descriptor／handler為準。

<a id="ownership"></a>

## 3. 開啟與釋放 interface 的順序

| 階段 | 典型 API | 功能與處理重點 |
|---|---|---|
| 初始化 | `libusb_init` | 建立 context，失敗時保留錯誤碼 |
| 枚舉／識別 | `libusb_get_device_list`、descriptor APIs | 比對 VID／PID、interface、endpoint；多顆相同 device 需明確選擇 |
| 開啟 | `libusb_open` | 取得 handle；權限不足與 device 不存在需分開顯示 |
| 協調 driver | `libusb_set_auto_detach_kernel_driver` | 平台支援時，在 claim／release 階段自動協調 kernel driver |
| 取得介面 | `libusb_claim_interface` | application 獨占該 interface |
| 傳輸 | `libusb_interrupt_transfer`／`libusb_control_transfer` | 依操作選 Interrupt endpoint、Standard descriptor Control 或 HID Feature Control request，核對 buffer、長度與 timeout |
| 正常／錯誤結束 | `libusb_release_interface`、`libusb_close`、`libusb_exit` | 釋放已取得的資源，恢復需要恢復的 binding |

auto-detach 不支援時，可使用受控的 manual detach／claim／release／reattach 流程，並記錄是否由本程序 detach。成功與錯誤出口都需處理釋放；拔線後恢復 driver 可能無法完成，應保留實際狀態。

已在正確 configuration 的 device，應避免不必要地重設 configuration；[libusb configuration caveats](https://libusb.sourceforge.io/api-1.0/libusb_caveats.html)說明 configuration 與 interface ownership 的關係。

<a id="usb-probe"></a>

### libusb診斷：直接讀取report descriptor

`LinuxHost/src/usb_probe.c` 建置為 `m032_usb_probe`，透過libusb-1.0讀取Device的HID report descriptor，不依賴HID sysfs快取、hidraw或hid-generic。

| 階段 | 動作與用途 |
|---|---|
| 選取裝置 | 僅接受一個0416:0125；零個或多個時結束，不任意挑第一個 |
| descriptor前置核對 | active configuration1／interface0／alternate0／HID與IN81／OUT02的Interrupt64-byte契約；讀取HID descriptor宣告的report長度 |
| 取得interface | 查詢kernel driver；需要時僅detach interface0，記錄是否由本程序卸離，再claim |
| 讀取report | EP0 Standard Interface GET_DESCRIPTOR：request type81、request06、value2200、index0；完整內容須符合自製27-byte契約 |
| 釋放資源 | release已claim的interface，嘗試reattach本程序卸離的driver，再close／free／exit；任何cleanup錯誤都回傳非0 |

- 程式只讀descriptor，不送LED設定、mode、ISP或pattern命令；descriptor成功不代表LED功能已驗證。
- 這個診斷入口採受控manual detach以明確處理claim失敗的恢復出口；與應用程式可選auto-detach的API流程分開。
- 拔除裝置或強制終止程序可能無法恢復driver；保留實際錯誤。reattach可能重建HID child，後續查詢使用當次HID名稱。

使用VM共享資料夾的原始碼包時，先在 **Ubuntu VM Terminal** 確認檔案；以下包名為本教學範例，其他包名依實際檔案調整。若已從source checkout取得 `LinuxHost/`，直接在source根目錄進行後面的建置。

```sh
source_archive=/mnt/hgfs/vm_share_folder/m032-usb-probe-src-20261130-215415.tar.gz
ls -lh "$source_archive"
```

預期可見約14KB的tar.gz檔。若找不到，先核對HGFS掛載與共享檔名，不繼續解壓或build。檔案存在後，建立獨立工作目錄並解壓：

```sh
probe_work=$(mktemp -d "$HOME/workspace/NUC980/m032-usb-probe.XXXXXX")
tar -xzf "$source_archive" -C "$probe_work"
cd "$probe_work"
```

| 命令 | 功能與預期結果 |
|---|---|
| `mktemp -d ...` | 在既有NUC980 workspace建立新source目錄，避開舊工作檔 |
| `tar -xzf ...` | 解開source包；目錄內出現 `LinuxHost/`，不是Kernel映像 |
| `cd "$probe_work"` | 後續 `$PWD/LinuxHost` 指向此次source根目錄 |

執行位置為 **Ubuntu VM的firmware source根目錄**，其下有 `LinuxHost/`。以下使用既有Buildroot；位置不同時調整 `buildroot_dir`：

```sh
probe_dir="$PWD/LinuxHost"
buildroot_dir="$HOME/workspace/NUC980/buildroot_2024"
PKG_CONFIG_SYSROOT_DIR="$buildroot_dir/output/staging" \
PKG_CONFIG_LIBDIR="$buildroot_dir/output/staging/usr/lib/pkgconfig:$buildroot_dir/output/staging/usr/share/pkgconfig" \
make -C "$probe_dir" probe \
    CROSS_COMPILE="$buildroot_dir/output/host/bin/arm-nuvoton-linux-gnueabi-" \
    PKG_CONFIG="$buildroot_dir/output/host/bin/pkg-config"
probe_build_rc=$?
printf 'probe make exit=%s\n' "$probe_build_rc"
```

| 設定／命令 | 功能與用途 | 預期／未符合時處理 |
|---|---|---|
| `CROSS_COMPILE=...` | 使用本次Buildroot產生的ARM compiler | 產物為NUC980用ELF，不能在Ubuntu直接執行 |
| `PKG_CONFIG_SYSROOT_DIR`／`LIBDIR` | 選取ARM staging內的libusb headers／libraries | 避免誤用Ubuntu x86 library；缺pc檔／header時保存錯誤，先查同一Buildroot產物 |
| `make ... probe` | 只建置libusb診斷程式 | `LinuxHost/m032_usb_probe`產生；沒有重編Kernel或MCU |
| 立即保存 `$?` | 保留make數值結果 | `probe make exit=0`；非0時不複製或執行產物 |

建置成功後，在 **Ubuntu VM相同shell** 確認檔案型態：

```sh
file "$probe_dir/m032_usb_probe"
```

預期為ELF 32-bit ARM executable；若為x86／x86-64，先修正toolchain，不送到Chili執行。將ARM程式傳到Chili後，在 **Target程式所在目錄、root shell** 執行：

```sh
./m032_usb_probe
probe_rc=$?
printf 'probe exit=%s\n' "$probe_rc"
```

| 輸出／狀態 | 判讀 |
|---|---|
| report descriptor 27 bytes且custom matched | Device直接回傳內容符合自製契約；與先前sysfs空cache分開記錄 |
| `USB probe OK`、`probe exit=0` | 本次descriptor核對與正常資源釋放都成功 |
| `probe exit=1` | 保存operation名稱及libusb error；可能是device選擇、契約、權限、transfer或cleanup錯誤，不自動重送 |
| `probe exit=2` | 不支援的CLI參數；`--help`可查看用途 |

USB程式的handle／claim及Control transfer語意參見[libusb device handling](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html)與[synchronous I/O](https://libusb.sourceforge.io/api-1.0/group__libusb__syncio.html)。

<a id="nuwriter-application"></a>

### NuWriter整包映像部署（選用）

NuWriter的USB ISP路徑可用於部署包含應用程式的新Linux映像，適用於初次安裝或整機映像交付。日常修改應用程式可走16.4的檔案更新，不以重新燒錄uImage為必要步驟。NuWriter按Flash位址寫入映像，Linux則按filesystem路徑載入執行檔；兩者的資料單位不同。

| 檔案／內容 | 用途 | 本教學的部署位置 |
|---|---|---|
| `m032_usb_probe` ARM ELF | Linux user-space診斷程式 | rootfs內的 `/usr/bin/m032_usb_probe` |
| `rootfs.cpio` | Linux根檔案系統內容 | 本配置內建於Kernel映像，不作獨立Flash寫入 |
| `uImage` | Bootloader載入的Linux映像，包含本配置的initramfs | NuWriter Data／Kernel分區；完成映像核對後才提供本次Program步驟 |

部署流程為：

1. 使用16.2的ARM compiler建置診斷程式，確認make成功與ARM ELF型態。
2. 將ARM程式納入Buildroot的rootfs overlay，目標為 `/usr/bin/m032_usb_probe`；保留既有overlay／post-build設定。
3. 重新產生rootfs及含initramfs的 `uImage`。這是映像內容更新，不是為了讀sysfs快取啟用HID_GENERIC。
4. 核對新uImage的大小、header及hash，確認符合目前Flash map／boot設定，再進NuWriter USB ISP更新Kernel映像。
5. 恢復Linux USB0 Host接法、接回M032，從Target shell執行診斷程式。

- 原ARM ELF不能當作Kernel uImage直接寫入Kernel分區；Linux需要在rootfs目錄中取得可執行檔。
- 本教學Kernel分區上限為 `0x00C00000`（12,582,912 bytes）。既有uImage為12,571,664 bytes，只剩11,248 bytes；新映像另行量測，不預設會放得下。
- 超過上限時先停止本次寫入規劃，再評估映像內容或分區；不直接修改DTB／env或擦除JFFS2資料來取得空間。
- USB ISP使用先前確認的CON4 Device／Windows接法；Linux控制M032使用CON3 Host與J4 SHORT。CON3／CON4共用USB0，兩個階段的接線／role分開核對。

準備rootfs overlay前，先在 **Ubuntu VM的Buildroot根目錄** 讀取目前配置：

```sh
cd "$buildroot_dir"
grep -E '^(BR2_ROOTFS_OVERLAY|BR2_ROOTFS_POST_BUILD_SCRIPT|BR2_ROOTFS_POST_IMAGE_SCRIPT|BR2_TARGET_ROOTFS_INITRAMFS|BR2_TARGET_ROOTFS_CPIO)=' .config
```

此命令只查配置，目的是保留既有overlay／scripts並確認initramfs路徑。預期CPIO／INITRAMFS已啟用；overlay／script字串取自實際輸出，不能任意清空。Overlay與post-build機制參見[Buildroot 2024.02 rootfs自訂說明](https://github.com/buildroot/buildroot/blob/2024.02/docs/manual/customize-rootfs.adoc)。

<a id="application-update"></a>

### 日常應用程式更新與JFFS2

Linux應用程式通常以檔案更新。Ubuntu VM負責ARM編譯，Chili負責執行；NuWriter負責映像燒錄，三種操作分開。

| 階段 | 位置／動作 | 完成條件 |
|---|---|---|
| 1. 建置 | Ubuntu VM執行16.2 | make exit0，`file`確認ARM ELF |
| 2. 傳輸 | 經可用的網路或USB儲存媒體傳到Chili | 比對傳輸前後檔案hash，核對目的地及既有檔案 |
| 3. 保存 | 放入已確認可讀寫的JFFS2目錄，例如 `/mnt/mtdblock3` 下的應用程式子目錄 | 不格式化或清空既有分區；保留原有資料及程式版本 |
| 4. 執行 | Chili root shell執行診斷程式 | 讀取report、還原本程序取得的driver資源並取得exit status |

- 本教學使用RAM rootfs；放在RAM root的臨時檔案重新開機後可能消失。JFFS2是Flash filesystem，可保存後續啟動使用的程式。
- 是否可執行仍需確認mount選項、執行權限、ARM ABI及runtime libraries；「檔案已存入」不等於「程式已成功執行」。
- ARM建置及架構核對完成後，依可用的實體傳輸方式進行copy／hash／執行；USB儲存device名稱與網路IP取自當次實際配置。

<a id="frame"></a>

## 4. 自製協定的 64-byte LED 命令格式

| Byte offset | 內容 | 用途 |
|---|---|---|
| 0 | `0xA5` | Frame magic |
| 1 | `0x01` | Protocol version |
| 2 | Command ID | 指定操作 |
| 3 | Sequence | 對照請求、UART log 或已定義的回覆 |
| 4 | Payload length，`0..58` | 有效參數長度 |
| 5..62 | Payload + zero padding | 固定長度 report 的參數區 |
| 63 | CRC-8 of bytes 0..62 | 檢查 frame 內容 |

CRC-8 使用 polynomial `0x07`、initial `0x00`、no reflection、no final XOR。USB 傳輸長度與 command payload length 是兩個值：report 固定 64 bytes，payload 只占其中一部分。

| Command | ID | Payload | 用途 |
|---|---|---|---|
| `GET_INFO` | `0x01` | 無 | 依 firmware 版本取得已定義的裝置資訊 |
| `SET_CONFIG` | `0x02` | `[count, order, brightness]` | LED 數量、wire order 與亮度 |
| `SET_STATIC` | `0x03` | `[R,G,B]` | 全部 LED 使用單一顏色 |
| `SET_PIXELS` | `0x04` | `[count, R0,G0,B0, ...]` | 即時 pattern 的每顆 LED 顏色 |
| `SET_EFFECT` | `0x05` | `[effect,R,G,B,speed,brightness,direction]` | MCU 內建動畫 |
| `STOP` | `0x06` | 無 | LEDs off |

LED count 為 `1..10`，brightness 為 `0..255`，wire order 為 `0=GRB`／`1=RGB`。`SET_PIXELS` 的資料固定是 logical RGB，MCU 再轉換成設定的 wire order。完整協定以 firmware 專案的 `USB_HID_PROTOCOL.md` 及實際版本為準。

一般設定命令沒有逐筆應用層 ACK。USB transfer 成功只能證明該 transfer 完成；MCU 是否接受命令與 LED 是否呈現，需由已定義的回覆、MCU UART 或實際 LED 結果確認。`GET_INFO` 的支援與 response 格式亦須匹配 firmware 版本。

傳輸函式需同時檢查 return code 與實際 `transferred`，包括 timeout 情況；相關語意見 [libusb synchronous I/O](https://libusb.sourceforge.io/api-1.0/group__libusb__syncio.html)。

<a id="playback"></a>

## 5. NUC980 即時播放 pattern

| 模式 | NUC980 工作 | M032 工作 |
|---|---|---|
| 內建 effect | 傳送 effect／RGB／speed 等參數 | 自行生成並持續更新效果 |
| Host 即時 pattern | 讀取 frame 與 duration，依時間送 `SET_PIXELS` | 顯示收到的 RGB frame |

pattern 不需完整存放在 M032。Linux host 維護動畫資料及時間表，MCU 維護當前輸出。

```mermaid
flowchart TD
    accTitle: NUC980 即時 pattern 播放流程
    accDescr: 讀取 pattern 後先驗證 LED 數量、frame 與 duration，配置 LED chain，依 monotonic clock 排程各 frame。USB 錯誤或停止要求會進入明確結束流程，不自動重播舊命令。
    P["載入 pattern"] --> V{"格式／LED count／duration 合法？"}
    V -->|"否"| X["報告檔案錯誤"]
    V -->|"是"| C["SET_CONFIG"]
    C --> F["傳送目前 SET_PIXELS"]
    F --> R{"傳輸結果？"}
    R -->|"錯誤／結果不明"| E["停止排程，保留錯誤狀態"]
    R -->|"完成"| T["依 monotonic deadline 等待"]
    T --> N{"繼續播放？"}
    N -->|"是"| F
    N -->|"否"| S["結束／依停止策略清燈並釋放資源"]
```

- `CLOCK_MONOTONIC` 不受一般系統日期校時的跳動影響，適合量測時間間隔。
- 絕對 deadline 可避免每一 frame 的處理時間反覆累加成播放漂移。
- USB 與 Linux 排程仍有 jitter；追趕落後 deadline 時也需考慮 MCU 接收與輸出能力，避免無節流 burst。
- timeout 可能發生在部分或全部資料已到達 device 的時候。重試需依 command 語意、sequence 與可確認的狀態設計，不能把 timeout 一律當作「從未執行」。

拔線或 host 當機時，最後一個 STOP 命令無法送達，LED 可能保留最後 latched color。需要 fail-safe off 的產品應另外定義 MCU host watchdog／timeout policy。

<a id="cross-build"></a>

## 6. Application 的交叉編譯與部署關係

Linux 範例原始碼見 [Sample code 的 LinuxHost](https://github.com/released/NUC980_Linux_USB_RGB_UART_Update/tree/main/LinuxHost)；
`src/usb_control.c` 負責命令欄位與傳送，`src/usb_probe.c` 負責 descriptor 核對及 USB interface 接管／釋放。

| 位置 | 放置內容 | 用途 |
|---|---|---|
| Application source | C source、headers、build files | 由 Host 使用 ARM toolchain 編譯 |
| Buildroot staging／sysroot | ARM libusb headers、link libraries | 編譯及連結；不能混用 Ubuntu x86_64 library |
| Rootfs target／overlay／package | ARM executable、runtime library、設定、pattern | 打包後在 Chili 執行 |

交叉編譯需使用該次 BSP 產生的 compiler prefix 與 sysroot。先以 `file`、該 toolchain 的 `readelf -h`／`readelf -d` 檢查 ELF architecture、ABI、interpreter 與 shared-library 需求，再確認 Target rootfs 有相符 loader／libraries。

Rootfs 的正式整合可使用 Buildroot package 或 rootfs overlay；開機啟動依 BusyBox init 的腳本配置，需在 USB 尚未枚舉、無裝置及異常離線時有明確處理。Buildroot 不是 Target 上的 APT 套件管理器，加入套件通常回到 Host 配置、編譯與打包。

<a id="permissions"></a>

## 7. 權限與錯誤判讀

| libusb 結果 | 常見含義 | 下一步 |
|---|---|---|
| `LIBUSB_ERROR_ACCESS` | 裝置 node 權限不足 | 查 owner／mode；依 mdev／udev 的實際配置設計規則 |
| `LIBUSB_ERROR_BUSY` | interface 被 driver／其他程序占用 | 查 binding／claim 流程及使用者 |
| `LIBUSB_ERROR_NO_DEVICE` | 已拔線或裝置離線 | 停止當次傳輸，重新枚舉並確認 identity |
| `LIBUSB_ERROR_TIMEOUT` | timeout 內未完成預期傳輸 | 保存實際 transferred 與 command context，確認執行狀態 |
| `LIBUSB_ERROR_PIPE` | endpoint stall／操作不符合裝置狀態 | 核對 endpoint、interface、長度與 firmware 支援 |

開發初期的 root 權限執行可用於區分存取權限問題；產品 rootfs 應為目標 VID／PID 設定適當規則，不對所有 USB nodes 開放寫入。Chili 預設 mdev，udev 規則不能直接當作 mdev 配置使用。

[回到指南首頁](index.html)
