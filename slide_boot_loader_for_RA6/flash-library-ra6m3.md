[知識庫首頁](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RA6M3 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library-ra6m3.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-ra6m3)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-ra6m3"></a>

### RA6M3：e² studio、FSP Flash HP 與交接逐步配置

[先完成共同流程與驗收設定](flash-library.html#flash-library-workshop)

板卡為 EK-RA6M3，器件 `R7FA6M3AH3CFC`，使用專案配置相符的 FSP `6.7.0` 與 LLVM22.1.0。

#### 1．建立 e² studio Boot／App

1. 選 `File → New → Renesas C/C++ Project → Renesas RA`，分別建立獨立 Boot 與 App，選 EK-RA6M3／`R7FA6M3AH3CFC`、FSP `6.7.0`、LLVM22.1.0 與 bare-metal。
2. 開啟 `configuration.xml`，先設定 clocks、GPIO、SCI Log 與 GPT tick，再 `Generate Project Content`。確認 MCU／board package 與 FSP 版本都能解析。
3. 於 Stacks 選 `New Stack → Storage → Flash (r_flash_hp)`，instance 命名 `g_flash`。啟用 Code Flash Programming，停用 Data Flash Programming 及 Data Flash Background Operation。
4. 再次生成後核對 `hal_data.h` 的 `g_flash_ctrl`／`g_flash_cfg` 與 `ra_cfg/fsp_cfg/r_flash_hp_cfg.h` 的 Code Flash enable。一般 App 不需更新 Flash 時可不加入此 stack。
5. 由 Project Properties → C/C++ Build → Settings 的 linker 設定選本工程的 linker script。保留 FSP `script/fsp.lld` 的 section／copy table 結構，以本地受控 script 設定位址，不直接手改下一次生成會覆蓋的檔案。
6. Boot FLASH 範圍為 `[0, 0x10000)`。App 保留 `[0x10000, 0x10400)` 的洞、vectors 從 `0x10400`、code 從 `0x10600`，最後四 位元組 checksum 位於 `0x1F7FFC`。
7. SRAM origin `0x1FFE0000`，供一般 sections／stack 使用的上限 `0x2007FFE0`，其後 `32` 位元組 是交接區。核對 linker 的 RAM length `0x9FFE0`。
8. App 的 vector 區保留 `112` words，前 `16` 為 core vectors，其後 `96` 為 ICU slots。FSP 的 vector／ELC event table 與 App 自己的生成設定必須一致。

在受控 linker 設定加入下列值，並保留 FSP 的固定 vectors／options：

```text
Boot:
  FLASH_START = 0x440;
  FLASH_LENGTH = 0xFBC0;
App:
  FLASH_START = 0x10600;
  FLASH_LENGTH = 0x1E79FC;
  FLASH_GAP_START = 0x10400;
  FLASH_GAP_LENGTH = 0x200;
Both:
  RAM_START = 0x1FFE0000;
  RAM_LENGTH = 0x9FFE0;
```

Boot 的低位址固定 vectors／options 由 FSP 保留。App 將 `.fixed_vectors` 接 `.application_vectors` 放入 `FLASH_GAP`，總長 `448` 位元組，再補到 `512` 位元組。將 `__flash_readonly_gap$$` 內的 BSP 初始化表改放 `FLASH`，不能占用此向量區。

App 不加入 `image_metadata_profile.c`，也不需要 `.app_prefix`、`.app_metadata`、`.app_descriptor` 或原映像 descriptor 驗證。保留標準 `Reset_Handler`、FSP core／ICU vectors 與 App-entry cookie 的 startup 檢查。
9. 用 `Build Project` 建置所選工程。於 `Run → Debug Configurations` 核對 Project 與 C/C++ Application 指向該工程的本次 ELF，避免下載另一工程的舊 ELF。

[現有 Boot 的 linker 配置參照](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/scripts/prepare_linker.ps1)展示 RAM sections 與邊界 assertions。自訂工程需要其中的平台配置，不需要範例 Metadata header／descriptor section 或其封裝指令。

#### 2．Flash HP 初始化、擦除與寫入

1. 以 [FSP Flash HP 文件](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html)核對 API。使用 RA6M3 器件的 FCLK 規格，現有 adapter 要求 `20..60 MHz`，不能以其他 RA 的最低時鐘直接套用。
2. 呼叫 `R_FLASH_HP_Open(&g_flash_ctrl, &g_flash_cfg)`，檢查 `FSP_SUCCESS`。Data Flash BGO 必須保持停用，本流程 Code Flash 操作為 blocking。
3. Boot 的 Code Flash P/E driver、busy-time helper、constants 與必要 IRQ closure 都在 RAM。FSP 使用 `.ram_from_flash`／`.ram_code_from_flash`，保留 startup copy table 及 linker placement。
4. 若 Flash busy 期間繼續收 I2C／SCI 或 timer，中斷本體、所有被呼叫函式及資料也都必須在 RAM，並將 VTOR 指到對齊 `512` 位元組 的 RAM vector table。
5. 以[完整 Flash adapter](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/flash/ra6m3_flash.c)的 `Ra6m3FlashInit()` 檢查 RAM vector 範圍。只把 API 名稱標成 RAM，仍不足以保證整個 IRQ 呼叫鏈安全。
6. 擦除 App 第一個 block：`R_FLASH_HP_Erase(&g_flash_ctrl, 0x10000U, 1U)`。count `1` 是一個 `32 KiB` block，不是一個 byte。
7. 寫入使用 `R_FLASH_HP_Write(&g_flash_ctrl, source, destination, 128U)`。source 為四 位元組 對齊、整段有效的 RAM buffer，destination 為 `128` 位元組 對齊位址。
8. 一個 `128` 位元組 實體單位只寫一次。資料小於此單位時先累積到 RAM page，完成或最後一頁才補 `0xFF` 後寫入，避免重複寫同頁產生 Flash error。
9. API 成功及 read mode 恢復後執行 readback。完成全部資料再算整體 checksum。使用完畢並確認 idle 後才 `R_FLASH_HP_Close()`。
10. 正式更新驗收需以 standalone 執行。先 Terminate debug session，再重新斷電啟動，不能以 debugger 正在停住 CPU 的結果判斷 Host streaming。

#### 3．Boot→App 與可選 App→Boot

1. Boot 的 raw image 檢查需確認 MSP 對齊且位於允許 RAM，reset vector 的 Thumb bit 為 `1`，入口與非空白 IRQ handlers 都在 App 範圍。
2. 使用[完整 handoff source](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART/blob/main/src/hal/device/ra6m3_handoff.c)的 `Ra6m3LaunchApp()` 順序，保留 CPU 清理及 naked assembly branch。
3. 停資料、GPT、Log、SysTick，disable／clear NVIC pending，清除 PendSV／SysTick pending。App 以自己的 FSP startup 重新建立 ICU event links。
4. 更換 MSP 前停用 Boot 的 stack monitor，保留原 source 的 SPMON unlock／disable。PRIMASK 無法阻止錯誤 stack bounds 所產生的 NMI。
5. 建立 App-entry cookie，VTOR 指向 `0x10400`，重設需要的 FPU 狀態。assembly 設定 MSP、CONTROL／BASEPRI／FAULTMASK，最後 branch 到 App reset handler。
6. App 的 return adapter 完整回覆後，在前景呼叫 `Ra6m3RequestReset(RA6M3_RESET_ENTER)`。保留 magic／reason／complement、barrier 與 `NVIC_SystemReset()`，不直接呼叫 Boot main。
7. Boot startup 在一般 BSS 清除前保留並消費此 RAM 要求。`Ra6m3TakeBootRequest()` 核對 software reset／POR，再清除要求與 sticky reset flags，避免重啟後誤留 Boot。
8. 若產品沒有 App return 服務，Boot 仍需提供明確的硬體 recovery 條件，且無效 App 必須保持可更新。這個條件不能由 PC Tool 憑空補上。

[RA6M3 Boot 工程](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART) · [RA6M3 App 工程](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
