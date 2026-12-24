[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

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

<a id="ide-rh850"></a>

本頁適用 RH850/F1KM-S1 現行 CAN、CAN FD、UART、I2C、Xmodem 工程。每個角色使用自己的 `.mtpj`，不以其他型號工程代替。

## 開啟工程與設定頁

1. 在 CS+ 選 **File → Open Project**，開啟選定 Boot、App 或 Transfer 的 `.mtpj`。
2. 在 **Project Tree** 選 **CC-RH (Build Tool)**，於 **Property** 面板選擇對應 Tab。面板未顯示時選 **View → Property**。
3. 在 **Common Options → Build Mode** 核對 `DefaultBuild`，並在 **Version Select → Using compiler package version** 核對 CC-RH 版本。

| 目的 | Property 操作路徑 | 核對內容 |
| --- | --- | --- |
| header 搜尋路徑 | Compile Options → Preprocess → Additional include paths → `...` | 工程自己的 FCL、FCL_user 與 adapter 路徑 |
| 前處理巨集 | Compile Options → Preprocess → Macro definition → `...` | 所選角色、介面與 CPU 的既有設定 |
| section 位址 | Link Options → Section → Section start address → `...` | Boot 邊界、App entry、EBASE、INTBP、RAM 與 FCL 保留區 |
| ROM／RAM 複製配對 | Link Options → Section → ROM to RAM mapped section → `...` | 保留 FCL 與 RAM reader 的複製契約 |
| library | Link Options → Library → Using libraries → `...` | 所選器件的 FCL library<br>保留庫與 descriptor 的版本配對 |
| 自動建置掛勾 | Common Options → Others → Commands executed before build processing／Commands executed after build processing | 保留工程內既有生成、預算與映像檢查 |
| 帶位址輸出 | Hex Output Options → Hex Format → Hex file format | 保留本工程 HEX／MOT 格式及範圍 |

位址修改在 **Section Settings** 完成後按 **OK**，再選 **File → Save All**。`LinkOptionStart-0` 是 `.mtpj` 內的儲存欄位，日常操作由上述設定視窗完成。

## Smart Configurator

1. 在工程樹的 **Smart Configurator** 節點開啟本工程 `.scfg`。
2. 在 **Clocks** 核對 16 MHz 外部時脈與 120 MHz CPU 配置。
3. 在 **Components** 點選資料元件，在 **Configure** 核對通道、速率與 callback。Serial 的 `Config_UART1` 與 `Config_RIIC1` 不互換。
4. 保留獨立 UART0 Log 與本工程 timer。選 **Pins** 核對實際 pin assignment。
5. 按 **Generate Code**，再回 CS+ 重建本工程。user-code callback 與手寫 adapter 的歸屬見 [串列工程](serial-device.html)。

## startup、ASM 與完整 IRQ table

1. 在 Project Tree 展開來源群組，開啟 `hal/device/device_cpu.asm`。若未登錄，於該工程來源群組按右鍵，選 **Add → Add Files** 加入實際檔案。
2. 修改 `Device_JumpAsm` 時，同步核對 App entry、EBASE、INTBP 與 linker 設定，詳見 [分區步驟](flash-partition.html)。
3. 在同一工程開啟實際登錄的 `boot.asm`、`cstart.asm` 與 App entry。核對來源完整路徑，避免加入第二套 startup。
4. IRQ table 即使位於 C 檔案，仍需確認向量歸屬、512 entries、handler 位址與實際編譯來源。
5. SC 產物與手寫來源分開。產生檔應回到 `.scfg` 或原始 mapping 修改，不直接在產物修正後便結束。

## FCL 與 RAM 區域

1. 由 Project Tree 開啟本工程 `FCL_user/fcl_descriptor.h`，核對 FCL working RAM。
2. 回到 **CC-RH → Property → Link Options → Section → Section start address → `...`**，核對 FCL 保留區與 RAM reader，使用 [本型號 Flash 教學](flash-library-rh850.html) 的配置。
3. 需要 ROM-to-RAM 配對時，使用同一 Tab 的 **ROM to RAM mapped section**，每行保留一組 ROM／RAM section。
4. linker 配置不等於已完成 RAM 初始化。重建後以 map 與既有 guard 核對載入位址、執行位址及啟動搬移順序。

## 建置與下載對象

1. 選定工程，使用 **Build → Rebuild Project**，在 **View → Output** 檢查結果。
2. 核對 `DefaultBuild` 內的 map、HEX／MOT 與 App update BIN。只改 App 時不重建或覆蓋配對 Boot。
3. Debug 前在 Project Tree 選定該工程的 debug tool，於其 **Property → Download File Settings** 核對下載檔。
4. 使用獨立燒錄器時，在該燒錄器的工程重新核對 MCU、檔案完整路徑及範圍<br>不要沿用另一個已開啟工程的下載檔。
5. debugger 的 Work RAM 與獨立運行條件依 [工程交接參考](boot-app-contract.html) 保留，不能用 App update BIN 代表整顆帶位址映像。

[CC-RH 官方操作手冊](https://www.renesas.com/en/document/mat/cs-integrated-development-environment-users-manual-cc-rh-build-tool-operation) · [Flash library 教學](flash-library-rh850.html)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
