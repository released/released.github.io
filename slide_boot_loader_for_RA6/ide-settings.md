[知識庫首頁](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# IDE 設定與特殊檔案操作

依選單、頁籤與欄位完成工程、周邊、linker、向量及下載設定。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## e² studio／FSP 設定與特殊檔案操作

<a id="ide-ra6m3"></a>

本頁適用 EK-RA6M3、`R7FA6M3AH3CFC`，使用 FSP `6.7.0`。UART、I2C、Xmodem 的 Boot／App／Transfer 各有獨立工程。

## 工具鏈與工程匯入

1. 開啟共用 e² studio。選 **Window → Preferences → Renesas → Renesas Toolchain Integration**，確認 **LLVM Embedded Toolchain for Arm** `22.1.0` 已整合，再按 **Apply and Close**。
2. 選 **File → Import → General → Existing Projects into Workspace → Next**。
3. 在 **Select root directory → Browse** 選工程根目錄，核對 **Projects** 清單中的工程名稱。取消 **Copy projects into workspace**，按 **Finish**。
4. 在 **Project Explorer** 選定工程，按右鍵選 **Build Configurations → Set Active → Debug**。
5. 在同一工程按右鍵選 **Properties → C/C++ Build → Settings**，於上方 **Configuration** 確認 `Debug`。
6. 選 **Toolchain** Tab 核對 LLVM<br>**Tool Settings** 保留既有 Compiler／Linker 節點。原工程的預設工具鏈維持 LLVM。

新建工程時，由 **File → New → Renesas C/C++ Project → Renesas RA** 進入 **Device and Tools Selection**，選 EK-RA6M3、對應器件、FSP `6.7.0`、**LLVM Embedded Toolchain for Arm** 與 `22.1.0`，再選 bare-metal 範本。

<a id="llvm-與獨立-gcc-工程"></a>
<a id="llvm-and-independent-gcc-projects"></a>

## LLVM 預設工具鏈

- e² studio 自 `2025-01` 起以 LLVM 作為 RA 新工程的預設工具鏈。
- 本系列範例沿用原工程建立時的 LLVM 設定，保留既有 FSP、linker、啟動與映像配置。
- FSP `6.7.0` 以 LLVM 作為主要開源工具鏈，仍支援另外整合的 GCC<br>本頁的工程匯入、設定與輸出路徑以既有 LLVM 工程為準。
- 每個 FSP 工程的 `configuration.xml` 與預設 linker 都屬於該工程<br>切換 Debug／Release 不等同於切換 LLVM／GCC。
- Boot 與 App 應選同一組工具鏈的配對工程<br>下載前核對 Debug Configurations 的 Project 與 C/C++ Application。

[e² studio 預設工具鏈變更](https://www.renesas.com/en/document/rln/e-studio-2025-01-release-note)

## FSP 元件、Clock、Pins 與 IRQ

1. 在 Project Explorer 雙擊工程根目錄的 `configuration.xml`，開啟 FSP Configuration editor。
2. 選 **Clocks** Tab，核對外部時脈、PLL、ICLK、PCLK 與 FCLK。此板級配置使用 24 MHz 外部時脈與 120 MHz ICLK。
3. 選 **Stacks** Tab，在 HAL thread 點選現有 stack，於 **Properties** 檢視 instance、channel、rate、callback 與中斷優先度。
4. SCI7 是 Log，SCI8 是 UART／Xmodem ISP data，IIC2 是 I2C data。依所選工程保留對應元件，不將 Log 與 data 合併。
5. Boot 新增 Flash 時，選 **New Stack → Storage → Flash (r_flash_hp)**，instance 使用 `g_flash`<br>於 Properties 啟用 Code Flash Programming，停用 Data Flash Programming 與 Data Flash Background Operation。
6. 選 **Pins** Tab，選中實際引腳，再核對其 peripheral function、方向及衝突提示。
7. IRQ 的 callback 與 priority 在所屬 stack 的 Properties 設定。按 **Generate Project Content**，核對 `ra_gen/vector_data.c`、`vector_data.h` 與 `hal_data.c`。
8. `ra_gen` 是產物。callback 函式實作放在工程手寫來源，後續變更回到 FSP 設定，不只手改 vector table。

## linker、ASM 與建置掛勾

1. 在工程按右鍵選 **Properties → C/C++ Build → Settings → Tool Settings**，展開 **Linker → Source**，核對 **Linker script**。
2. 在 Project Explorer 展開 `script`，開啟工程實際選用的 linker script。文字檔未關聯編輯器時，按右鍵選 **Open With → Text Editor**。
3. 分區的可編輯來源與自動產物見 [RA6 分區範例](flash-partition.html)。LLVM 的 `script/fsp.lld` 引入 `Debug/isp_layout.lld`，後者是建置產物，不直接修改。
4. 同一 Settings 視窗切換 **Build Steps** Tab，核對 pre-build／post-build<br>另外在工程根目錄開啟 `makefile.targets`，核對 linker 準備與封裝相依性。
5. 在 **Tool Settings → Compiler → Includes** 核對 **Include file directories**<br>在同頁的 **Macro Defines** 核對所選角色巨集。
6. `.project` 與 `.cproject` 是 Eclipse 工程設定。一般設定優先由 Properties 修改<br>修改特殊設定檔前核對所選工程並保存，避免另一個開啟中的 IDE 覆寫。
7. 在來源檔案按右鍵選 **Resource Configurations → Exclude from Build** 可核對組態的來源登錄<br>不要將另一套 startup 或重複 vector 實作加入同一工程。

## 輸出、Debug 與獨立執行

1. 在 Project Explorer 選定工程，選 **Project → Build Project**。由 **Window → Show View → Console** 檢查完整結果，並在 Problems view 核對錯誤。
2. 開啟所選工程的 `Debug` 目錄，核對本次 ELF、map、HEX／SREC 及 App update BIN。App update BIN 不能替代 Boot 燒錄映像。
3. 選 **Run → Debug Configurations**，在左側選本工程的 Renesas debug configuration。
4. 在 **Main** Tab 核對 **Project** 與 **C/C++ Application**，使用 **Browse** 指定本次工程的 ELF。
5. 在 **Debugger** Tab 核對 J-Link 與實際 MCU<br>在 **Startup** Tab 核對既有映像載入設定，按 **Apply** 後再開始 Debug。
6. 結束時在 **Debug** view 選定本工程 session，按 **Terminate**，依板卡供電條件重新啟動獨立執行。不要只切換編輯器便認為已結束 debug。

[FSP 官方版本與工具鏈說明](https://github.com/renesas/fsp/releases/tag/v6.7.0) · [RA6 Flash 教學](flash-library-ra6m3.html)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
