[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# IDE 設定與特殊檔案操作

依選單、頁籤與欄位完成工程、周邊、linker、向量及下載設定。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/ide-settings.html) · [RH850](../slide_boot_loader_for_RH850/ide-settings.html) · [RA6](../slide_boot_loader_for_RA6/ide-settings.html) · [U5L](../slide_boot_loader_for_U5L/ide-settings.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="ide-settings"></a>

## CS+ 設定與特殊檔案操作

本頁適用 F13、F24、G16、G22 的 Boot、App 與 Transfer。先選定型號與介面，再使用該角色自己的 `.mtpj`。

## 開啟工程與設定頁

1. 啟動 CS+，選 **File → Open Project**，開啟所選工程的 `.mtpj`。
2. 在 **Project Tree** 選取 **CC-RL (Build Tool)**。若未顯示屬性，選 **View → Property**。
3. 在 **Property** 面板上方選擇下表的 Tab，再展開指定群組。多個工程同時開啟時，先核對節點所屬的工程名稱。
4. 選 **Common Options → Build Mode** 核對目前組態。既有範例使用 `DefaultBuild`。

| 目的 | Property 操作路徑 | 修改與核對 |
| --- | --- | --- |
| 選擇編譯器版本 | Common Options → Version Select → Using compiler package version | 使用工程指定的 CC-RL<br>不以變更 MCU 取代工具鏈設定 |
| 加入 header 搜尋路徑 | Compile Options → Preprocess → Additional include paths → `...` | 每行一個工程相對路徑<br>保留既有搜尋順序 |
| 加入前處理巨集 | Compile Options → Preprocess → Macro definition → `...` | 保留所選角色與介面的既有巨集 |
| 配置程式與向量 section | Link Options → Section → Section start address → `...` | 在 Section Settings 編輯位址與 section<br>使用所選型號的分區範例數值 |
| 配置 ROM 複製至 RAM | Link Options → Section → ROM to RAM mapped section → `...` | 每行一組 ROM section 與 RAM section<br>保留 library 規定的配對 |
| 加入 library | Link Options → Library → Using libraries → `...` | F13 使用自己的 FSL library<br>F24、G16、G22 不互換 Flash driver |
| 檢查自動建置掛勾 | Common Options → Others → Commands executed before build processing／Commands executed after build processing | 保留既有順序及工程相對路徑<br>不另行手動執行掛勾 |
| 輸出 HEX／MOT | Hex Output Options → Hex Format → Hex file format | 保留範例格式<br>修改分區時同步檢查輸出範圍 |

修改後選 **File → Save All**。設定欄位右側的 `...` 會開啟多行編輯視窗，完成後按 **OK**。

## 開啟與加入 ASM／INC 檔案

1. 在 Project Tree 展開工程的檔案群組，雙擊已登錄的 `.asm` 或 `.inc`。
2. 已存在於磁碟但不在工程樹的來源，於所選工程檔案群組按右鍵，選 **Add → Add Files**，指定實際路徑。
3. `.asm` 必須屬於正確角色的編譯來源。`.inc` 是由 ASM 引用的文字，不另加入一份可重複連結的向量實作。
4. 在檔案節點的 Property 核對是否排除建置。相同名稱的檔案，須核對完整路徑。
5. 由設定或掛勾產生的檔案，先改來源設定，再重新產生。直接修改產物會在下次產生時被覆蓋。

<a id="ide-f13"></a>

## F13：Code Generator 與向量

1. 在 Project Tree 展開 **Code Generator (Design Tool)**，開啟 **Clock Generator**，核對本工程時脈。
2. 在同一樹狀清單開啟使用中的 Serial Array Unit、Timer Array Unit 或 IICA 元件，核對資料通道與獨立 Log。
3. 完成設定後按 **Generate Code**，檢查產生結果及 user-code 區。
4. App 的 `ftable_RL78_F13.asm` 引用 `ftable.inc`。IRQ mapping 的編輯來源與產生流程見 [App IRQ](app-development.html#guide-app-development-3)。
5. 分區位址依 [F13 分區步驟](flash-partition.html) 同步至 Boot／App。修改前述 linker 視窗後，再核對 map 與 HEX。

<a id="ide-f24"></a>

## F24：Smart Configurator 與受控 startup

1. 在 Project Tree 開啟 **Smart Configurator** 節點，再開啟工程同名 `.scfg`。
2. 選 **Clocks** 設定時脈，選 **Components**，點選所選 UART／IICA／timer 元件，在右側 **Configure** 調整其設定。
3. 選 **Pins**，核對同一元件的 pin assignment 與衝突提示，再按 **Generate Code**。
4. Serial Boot 實際使用 `generated_projection/cstart.asm` 與 `f24_boot_vectors.asm`。`src/smc_gen/r_bsp/mcu/all/cstart.asm` 是不同來源，不能只修改它便認為已修改實際 startup。
5. 產生碼與受控投影的歸屬見 [串列工程設定](serial-device.html)。CAN／CAN FD 使用其獨立工程，不套用 serial 的來源清單。

<a id="ide-g16"></a>

## G16：Smart Configurator 與 option bytes

1. 由工程同名 `.scfg` 進入 **Clocks → Components → Pins**，逐項確認時脈、資料通道與 Log。
2. 在 CS+ 的 **CC-RL (Build Tool) → Property → Link Options → Device** 展開 **Set user option byte**、**User option byte value**、**Option byte values for OCD** 與 **Set security option byte**。
3. **User option byte value** 使用既有 `EEF7F9`，**Option byte values for OCD** 使用 `85`，security option 保留停用及空值。這組 no-WDT 設定的 `C0=EE`、16 MHz 的 `C2=F9` 與除錯的 `C3=85` 不由 SC 的 IAR 設定取代。
4. `ftable_RL78_G16.asm`／`ftable.inc` 與 `app_irq_handlers.h` 的產生及編輯歸屬依 [App IRQ](app-development.html#guide-app-development-3)。
5. 小 Flash 的分區限制仍適用，見 [分區範例](flash-partition.html)。

<a id="ide-g22"></a>

## G22：Smart Configurator 與分區

1. 由工程同名 `.scfg` 開啟 **Clocks**，保留本工程 32 MHz 配置。
2. 在 **Components** 選取資料 UART1 或 IICA0，於 **Configure** 核對 baud 或 slave address<br>UART0 保留 Log。
3. 在 **Pins** 核對 pin assignment，再按 **Generate Code**。
4. `ftable_RL78_G22.asm`／`ftable.inc` 的 App table 位址與 linker 程式起點須一起改，詳見 [G22 分區範例](flash-partition.html)。

## 建置、輸出與下載核對

1. 在 Project Tree 選定目標工程，選 **Build → Rebuild Project**。
2. 在 **Output** 面板檢查 compile、link 與既有掛勾結果。若面板未顯示，選 **View → Output**。
3. 由工程目錄開啟 `DefaultBuild`，核對本次 map、帶位址 HEX／MOT，以及 App 的 update BIN／報告。
4. Debug 或燒錄前先核對所選工程及輸出檔完整路徑。App update BIN 與燒錄器用 HEX／MOT 的用途不同。
5. 分區變更後先重新安裝相符 Boot，再使用相符 App。下載操作與接線依 [各型號工程入口](examples.html)。

[CC-RL 官方操作手冊](https://www.renesas.com/en/document/mat/cs-integrated-development-environment-users-manual-cc-rl-build-tool-operation) · [Flash library 教學](flash-library.html)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
