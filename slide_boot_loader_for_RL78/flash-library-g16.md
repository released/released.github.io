[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RL78/G16 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library-g16.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-g16)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-g16"></a>

### G16：RFSP Type01 逐步配置

[共同流程與驗收](flash-library.html#flash-library-workshop) · [CS+ 建立工程](flash-library.html#flash-csplus) · [IRQ／返回安排](flash-library.html#flash-rl78-handoff)

器件 `R5F121BCAFP`，CPU `16 MHz`、Code Flash `32 KiB`、RAM `2 KiB`。沿用 Boot `8 KiB`，本路徑不提供擴大到 `32 KiB` 的 Boot 配置。

1. 依共用 CS+ 步驟建立工程。加入 `RFSPRL78T01/include` 與 common／Code Flash source，不加入 F24／G22 的 RFD driver。
2. 對照[完整 adapter](https://github.com/released/RL78_G16_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 [Renesas Flash library 選型入口](https://www.renesas.com/en/software-tool/code-flash-libraries-flash-self-programming-libraries)，使用 G16 的 RFSP Type01。時鐘確認後呼叫 `R_RFSP_Init(16U)`。
3. G16 使用 CPU stall 模式，不把 F24 的整套 library RAM copy 搬入 `2 KiB` RAM。仍須讓 Host 在每次 Flash 動作完成後才送下一段。
4. Boot 一般 ROM 從 `0x000D8` 起、App text 從 `0x02200` 起。data／BSS 從 `0xFF720`，stack 保留 `512` 位元組，起點 `0xFFC20`，saddr 從 `0xFFE20` 起。
5. 交接 RAM 位址 `0xFF710`、大小 `16`，不能與 data／BSS 清除重疊。CC-RL 的 option byte 保留已選器件設定，尤其不可直接套用 IAR 的無 WDT 值。
6. 保存 IRQ 並 DI，進入 `R_RFSP_ENUM_FLASH_MODE_CODE_PROGRAMMING`。擦除 `0x2000` 使用 block `8`，呼叫 `R_RFSP_EraseCodeFlashReq()`。
7. 等待兩階段 seq end，再讀取 seq error status。寫入使用 `R_RFSP_WriteCodeFlashReq()`，位址與 RAM buffer 對齊四 位元組。
8. 確認切回 `R_RFSP_ENUM_FLASH_MODE_NONPROGRAMMABLE` 後才恢復 IRQ 與 readback。adapter 的 critical-section Exit 不自行 EI，避免與外層 owner 的 IRQ 還原衝突。
9. 配置完整 `g16_boot_vectors.asm` 與 App IRQ 表，套用共用 RL78 交接。App 可用區結束 `0x07C00`，不能因為 Boot 可編譯就忽略剩餘容量及 stack。

[G16 Boot 工程與設定](https://github.com/released/RL78_G16_ISP_Boot_loader_UART) · [G16 App startup／IRQ 參照](https://github.com/released/RL78_G16_ISP_Boot_loader_UART_app)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
