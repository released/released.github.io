[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RH850/F1KM-S1 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library-rh850.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-rh850)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-rh850"></a>

### RH850/F1KM-S1：CS+、FCL 與交接逐步配置

[先完成共同流程與驗收設定](flash-library.html#flash-library-workshop)

本路徑使用 `R7F701684`、CPU `120 MHz`、Code Flash `1 MiB` 與目前 EVM。其他 F1KM part 的容量／block table 不能直接套用。

#### 1．建立 CS+ Boot／App

1. 選 `File → New → Create New Project`，分別建立 Boot 與 App，選 `RH850`、`CC-RH` 與器件 `R7F701684`。
2. 設定板卡 clock：外部 `16 MHz`、CPU `120 MHz`。先讓 GPIO／timer／獨立 Log 正常，不把資料周邊當成 Flash 初始化條件。
3. 透過 `Add → Add Files` 加入本工程的 vendor startup、clock／system 產生碼、library、assembly adapter 與必要的 reset／IRQ helper。不能同時註冊兩份 reset 或中斷表。
4. Boot 的 reset 起點保持 `0`，Boot 載入範圍必須小於 `0x10000`。App entry `0x10000`、exception table `0x10200`、完整 INTBP table `0x10400`、一般 code `0x11000`。
5. 在 compiler Property 的 linker section 設定對照[Boot 工程](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART)與 [App 工程](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app)的 `.mtpj`，保留 section 名稱與 CPU ABI。
6. 自訂協定工程不註冊 Metadata／descriptor source 或範例封裝 hooks。保留入口、exception／IRQ 空間及未使用洞，依共同 raw BIN 流程打包。

#### 2．加入 FCL 與 RAM 配置

1. 加入 `FCL`、`FCL_user` 的原廠 source／header 與本工程 include path，使用 [FCL Type T01 手冊](https://www.renesas.com/en/document/apn/rh850-code-flash-libraries)。
2. `FCL_user/fcl_cfg.h` 保留 `R_FCL_NO_BFA_SWITCH` 與 `R_FCL_HANDLER_CALL_INTERNAL`。這些是所選 F1KM 路徑，不能任意換成其他器件的 FCU copy 選項。
3. `fcl_descriptor.h` 設 CPU frequency `120`、工作 RAM `0xFEDF8000`。linker 將 `FCL_RESERVED` 放在此處，大小 `0x7000`，Boot／App 的一般 RAM 與 stack 都不得重疊。
4. 在一般 read mode 呼叫 `R_FCL_Init()`，成功後呼叫 `R_FCL_CopySections()`。依目前 internal-handler 模式，以 `FCLUser_Open()`／`FCLUser_Close()` 包住 `R_FCL_Execute()`。
5. 第一個 request 設 `R_FCL_CMD_PREPARE_ENV`，要求最終 status `R_FCL_OK`。request 與 data buffer 存在 RAM 且保持有效，整個呼叫保存／關閉 IRQ。
6. 查詢 `R_FCL_CMD_GET_BLOCK_CNT` 與 `R_FCL_CMD_GET_BLOCK_END_ADDR`，核對完整容量及第一個 App block。低位址八個 `8 KiB` block 之後，App 使用 `32 KiB` block。
7. 例如 App 起點 `0x10000` 對應 erase index `8`，`0x18000` 對應 index `9`。request `R_FCL_CMD_ERASE` 的 count `1` 表示一個 block，不能使用 `address / 0x8000` 當 index。
8. `R_FCL_CMD_WRITE` 使用 destination address、count `1` 與四 位元組 對齊的 RAM buffer，代表一頁 `256` 位元組。頁面完成、read mode 恢復後才 readback。
9. 依[完整 Flash adapter](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 geometry 檢查建立範圍閘門。不能在 Flash busy 時印 Log、跑 Flash-resident ISR 或開始下一個 request。

#### 3．IRQ、Boot→App 與 App→Boot

1. 保留 App 的完整 `512` 項 IRQ table 及 exception table，未使用項目指向 default handler。新周邊的 IRQ mapping 依器件生成設定加入。
2. Boot 與 App startup 都初始化需要的 RAM ECC，並保留 `0xFEDFFFF0` 起的交接區。不可在讀取未初始化 Flash／RAM 前跳過器件的 ECC 安全流程。
3. Boot 先檢查 raw image checksum、entry 與完整向量。停止資料與 timer、保存 handoff 後，使用[實際 CPU assembly](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/device/device_cpu.asm)的 `Device_JumpAsm()`。
4. 該路徑 DI、設定 INTBP `0x10400`、EBASE `0x10200`、PSW 狀態並 `synci`，最後 branch 到 `0x10000`。App 從 startup 建立自己的 stack、gp／ep 與 data／BSS。
5. App 的自訂 return 服務完整送出回覆後，呼叫 `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`。從目前 `custom_func.c` 保留此函式及 reset helper，無須保留 ISP parser。
6. Boot 驗證 request／complement 與 reset 原因，消費一次性要求後停留。冷啟動不信任殘留 RAM request，沒有有效 App 也停留 Boot。

RH850 的 raw image checksum／readback 保留 `hal/device/device_read.c`：先 `Device_ReadPrepare()` 複製 RAM reader，再用 `Device_FlashRead()`。保留 `RAM_READ` 與 `READ_RAM` section、ECC 設定保存及還原，避免更新中斷後讀取未寫入區域造成例外。

若修改 App 起點，assembly 中 INTBP、EBASE、entry 與 App linker 必須同時修改。只改 C header 的容量不會改變這些固定 branch。
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
