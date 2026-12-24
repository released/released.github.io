[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RL78/F24 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library-f24.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-f24)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-f24"></a>

### F24：RFD Type02 逐步配置

[共同流程與驗收](flash-library.html#flash-library-workshop) · [CS+ 建立工程](flash-library.html#flash-csplus) · [IRQ／返回安排](flash-library.html#flash-rl78-handoff)

器件 `R7F124FPJ5xFB`，此路徑以串列範例的 CPU `40 MHz` 為準。CAN 比較範例的 `4 MHz` 不能直接代入。

1. 依共用 CS+ 步驟建立工程。加入本工程 `RFDRL78T02/include` 與 common／Code Flash source，保留其 CC-RL 設定。
2. 使用[完整 adapter](https://github.com/released/RL78_F24_ISP_Boot_loader_UART/blob/main/hal/flash/f24_flash.c)與 [RFD Type02 手冊](https://www.renesas.com/en/document/mat/renesas-flash-driver-rl78-type-02-users-manual-rl78f23-and-rl78f24-rev111)。CPU 時鐘確認後呼叫 `R_RFD_Init(40U)`。
3. linker 將 ROM 的 `RFD_DATA_n`、`RFD_CMN_f`、`RFD_CF_f`、`DRAM_f` 與對應 RAM 執行區分開。現有 Boot 的 RAM 群組從 `0xF9F00` 起，實際區間依 map 核對。
4. startup 在第一次 Flash 呼叫前完成 ROM→RAM copy。F24 原工程的手寫投影位於 `generated_projection/cstart.asm`，不是只修改 SC 原始 startup 就會生效。
5. 將 adapter 的 `execute()`、`wait_end()`、失敗 reset 與所需 constants 一起放在 `DRAM` 執行區。Flash programming mode 期間的整條呼叫鏈都不能回到 Code Flash。
6. 先保存 IRQ 狀態並 DI，再進入 `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`。擦除 `0x2000` 使用 block `8`，以 `R_RFD_EraseCodeFlashReq()` 送出要求。
7. 依序等待 `R_RFD_CheckCFDFSeqEndStep1()`、`R_RFD_CheckCFDFSeqEndStep2()`，取得 error status，再呼叫 `R_RFD_ClearSeqRegister()`。保留 adapter 的有限等待與失敗 reset。
8. 四 位元組 RAM buffer 透過 `R_RFD_WriteCodeFlashReq()` 寫入四 位元組 對齊位址，完成後使用相同結束流程。
9. 必須切到並確認 `R_RFD_ENUM_FLASH_MODE_CODE_TO_NONPROGRAMMABLE`，才返回 Flash-resident 呼叫端、readback 與恢復 IRQ。切換失敗走 RAM 中的 reset 路徑。
10. App text 起點 `0x02200`，IRQ slots 從 `0x02000` 起。交接 RAM `0xFF710`／`16` 位元組，與 startup 的清除範圍及 vector owner 配對。

[F24 Boot 工程與設定](https://github.com/released/RL78_F24_ISP_Boot_loader_UART) · [F24 App startup／IRQ 參照](https://github.com/released/RL78_F24_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
