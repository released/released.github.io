[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# RL78/G22 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library-g22.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-g22)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-g22"></a>

### G22：RFD Type01 逐步配置

[共同流程與驗收](flash-library.html#flash-library-workshop) · [CS+ 建立工程](flash-library.html#flash-csplus) · [IRQ／返回安排](flash-library.html#flash-rl78-handoff)

器件 `R7F102GGE2DFB`、CPU `32 MHz`，使用 G22 的 RFD Type01，erase 單位是 `2 KiB`。

1. 依共用 CS+ 步驟建立工程。加入本工程 `RFDRL78T01/include` 與 common／Code Flash source，不使用 G16 的 RFSP。
2. 對照[完整 adapter](https://github.com/released/RL78_G22_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c)及 [RFD Type01 手冊](https://www.renesas.com/en/document/man/renesas-flash-driver-rl78-type-01-users-manual-rl78g23)。時鐘確認後呼叫 `R_RFD_Init(32U)`。
3. Boot ROM 從 `0x000D8` 起。data／BSS 從 `0xFEF20`，RAM 執行 sections 從 `0xFF400`，stack 從 `0xFFC20`，交接區位於 `0xFEF10`／`16` 位元組。
4. startup 複製 `RFD_DATA_n`、`RFD_CMN_f`、`RFD_CF_f`、`DRAM_f` 至對應 RAM sections。保留緊接執行區的 `RFD_EXEC_TAIL` 與 `10` 位元組 prefetch 餘裕。
5. 參照 F24 的 RAM call-chain／IRQ 保存流程，但使用本器件的 driver、位址與 enum。擦除 `0x2000` 的 block number 是 `0x2000 >> 11 = 4`，不是 F24 的 `8`。
6. programming mode 使用 `R_RFD_ENUM_FLASH_MODE_CODE_PROGRAMMING`，四 位元組 program、兩階段 seq end、error status 與 clear register 都由本工程 adapter 處理。
7. 返回前切到並確認 `R_RFD_ENUM_FLASH_MODE_UNPROGRAMMABLE`。不要把 F24 的 mode 名稱複製到 G22。
8. App text 從 `0x02200` 起、IRQ slots 從 `0x02000` 起，使用完整 `g22_boot_vectors.asm` 及 App mapping。依共用 RL78 流程保存要求、reset、消費要求並停留 Boot。
9. 最後保護區從 `0x0F800` 起，必須保留整個 `2 KiB` block，不能只保留 `1 KiB` debug 尾端。

[G22 Boot 工程與設定](https://github.com/released/RL78_G22_ISP_Boot_loader_UART) · [G22 App startup／IRQ 參照](https://github.com/released/RL78_G22_ISP_Boot_loader_UART_app)
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
