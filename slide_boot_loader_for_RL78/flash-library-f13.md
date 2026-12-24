[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RL78/F13 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library-f13.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-f13)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-f13"></a>

### F13：FSL Type01 逐步配置

[共同流程與驗收](flash-library.html#flash-library-workshop) · [CS+ 建立工程](flash-library.html#flash-csplus) · [IRQ／返回安排](flash-library.html#flash-rl78-handoff)

器件 `R5F10BMG`，教學配置沿用串列範例的 CPU `32 MHz`、Boot `8 KiB`。

1. 依共用 CS+ 步驟建立工程。加入原廠 `FSL/lib/fsl.lib`、`fsl.h` 與 `fsl_types.h`，include／library search path 指向本工程的 `FSL/lib`。
2. 對照[完整 Flash adapter](https://github.com/released/RL78_F13_ISP_Boot_loader_UART/blob/main/hal/flash/fsl_flash_interface.c)，建立本工程的 adapter。`init_fcl()` 是此範例的歷史函式名，內部實際使用 FSL。
3. 等 clock／PLL 確認正常後，descriptor 設 `FULL_SPEED_MODE`、`FREQUENCY_32M`、`INTERNAL_MODE`。呼叫 `FSL_Init()` 並檢查 `FSL_OK`。
4. 依序呼叫 `FSL_Open()`、`FSL_PrepareFunctions()`、需要擴充功能時的 `FSL_PrepareExtFunctions()`。不可在準備完成前開始擦寫。
5. Boot linker 沿用 `FSL_FCD`、`FSL_RCD`、`FSL_BCD`、`FSL_BECD`，ROM 區從 `0x000D8` 起。一般 data／BSS 從 `0xFE500` 起，保留 `0xFF700` 的 `.boot_info`。
6. 依 [FSL 手冊](https://www.renesas.com/en/document/mat/rl78-family-flash-self-programming-library-type01-users-manual)核對所選 part 的 self-RAM，不能把 library 工作區配置成一般變數。此配置使用 internal status check，Flash 期間關閉一般中斷。
7. 擦除 `0x2000` 時 block number 為 `0x2000 >> 10 = 8`。`FSL_BlankCheck(8)` 回 blank error 才呼叫 `FSL_Erase(8)`，其他錯誤直接停止。
8. 寫入使用 `__near fsl_write_t` 與 RAM source，destination `0x2000`、word count `1` 代表四 位元組。檢查 `FSL_Write()` 結果，再 readback 四 位元組。
9. 完成後依 library 生命週期呼叫 `FSL_Close()`，確認讀取可用再恢復 IRQ。自訂 Host 在此段採送一段、等待完成回覆的節奏。
10. App 一般 text 起點沿用 `0x02200`，`0x02000` 起保留完整 IRQ slots。交接 RAM 位址 `0xFF710`、大小 `16`，套用共用 RL78 交接步驟。

- 此 F13 part 的 FSL self-RAM 為 `0xFDF00..0xFE2FF`，不得配置一般資料。
- 另依[原廠 self-RAM 清單](https://www.renesas.com/en/document/mat/rl78-family-self-ram-list-flash-self-programming-library-rev305)，擦寫期間的 `0xFFE20..0xFFEDF` 不得放 stack、library buffer／arguments、ISR branch destination 或 DMA source／destination。

[F13 Boot 工程與設定](https://github.com/released/RL78_F13_ISP_Boot_loader_UART) · [F13 App startup／IRQ 參照](https://github.com/released/RL78_F13_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
