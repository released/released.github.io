[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# IDE 設定與特殊檔案操作

依選單、頁籤與欄位完成工程、周邊、linker、向量及下載設定。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## e² studio 設定與特殊檔案操作

<a id="ide-u5l4"></a>

本頁適用 R-Car U5L4 的 CAN、CAN FD、I2C、UART、Xmodem Boot／App。此工程使用自己的 BSP 與 GCC 配置，不套用 RA6 的 FSP Stacks 操作。

## 匯入、複製與選定工程

1. 在 e² studio 選 **File → Import → General → Existing Projects into Workspace → Next**。
2. 在 **Select root directory → Browse** 指定所選工程的 `e2studio` 目錄，取消 **Copy projects into workspace**，核對名稱後按 **Finish**。
3. 需要建立自己的副本時，先完整複製包含 `src` 與 `e2studio` 的工程根目錄，再匯入副本。只複製 Eclipse 中的 `e2studio` 節點會遺漏相對來源。
4. 在 Project Explorer 選副本，按右鍵選 **Rename** 修改工程名稱。於 **Properties → Resource → Linked Resources** 核對來源連結仍指向副本。
5. 按右鍵選 **Build Configurations → Set Active → Debug**。
6. 開啟 **Properties → C/C++ Build → Settings**，核對上方 **Configuration** 與 **Toolchain** Tab。保留 GNU Arm Embedded `13.2.1.arm-13-7`。

## 編譯器、linker 與特殊來源

1. 在同一視窗選 **Tool Settings → GNU Arm Cross C Compiler → Includes** 核對工程自己的 include directories。
2. 在 **Preprocessor** 核對所選 Boot／App 與資料介面巨集，不以另一工程設定覆蓋本工程。
3. 展開 **GNU Arm Cross C Linker → General → Script files (-T)**，核對本工程 `src/config/section.ld` 的實際相對路徑。
4. 在 Project Explorer 展開連結的 `src → config`，開啟 `section.ld`。若無專用 editor，按右鍵選 **Open With → Text Editor**。
5. 修改 Boot／App ROM 起點與長度時，同步修改映像契約及封裝幾何，詳見 [分區流程](flash-partition.html)。保留 RAM 執行區與複製表。
6. 在 `src → PE0` 開啟 `cstart_pe0.s`、`vecttable_pe0.s`、`app_entry.s`。分別核對 startup、向量與 App 入口，不把它們當成一般 header。
7. 在來源檔按右鍵選 **Resource Configurations → Exclude from Build**，核對目前組態是否實際編譯該檔<br>新增來源時保留同一工程的相對位置。
8. 在 **Settings → Build Steps** 核對掛勾，並開啟 `e2studio/makefile.targets` 核對本工程的封裝相依性。一般 Build 會自動執行既有工程步驟。

## 建置與下載配置

1. 選定 Project Explorer 的目標工程，再選 **Project → Build Project**。
2. 由 **Window → Show View → Console** 開啟 Console，核對所建置工程名稱及錯誤<br>核對 `e2studio/Debug` 的 ELF、map 與映像。
3. 選 **Run → Debug Configurations**，在左側選本工程的 Renesas debug configuration。
4. 在 **Main** Tab 核對 **Project** 與 **C/C++ Application**，使用 **Browse** 指向本次工程 ELF。
5. 在 **Debugger** Tab 選 J-Link ARM，device 使用 IDE 清單中的 `R7F711002EBFP`。板上晶片標示 `R7F711002AEBFP`，兩者對照見 [EVM 設定](evb-setup.html)。
6. 在 **Startup** Tab 核對載入設定，按 **Apply**，再開始 Debug。Boot／App 的燒錄範圍與 App update BIN 分開核對。
7. 結束時在 **Debug** view 選本工程 session，按 **Terminate**，依 EVM 設定重新啟動。供電、jumper 與 header pin mapping 依 [EVM 設定](evb-setup.html)。

[U5L 工程設定](serial-device.html) · [Flash／交接條件](boot-app-contract.html)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
