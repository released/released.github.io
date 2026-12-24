[知識庫首頁](https://released.github.io/) · [RA6 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# Boot／App 工程與交接參考

查閱 linker、startup、Flash、RAM 與工程交接條件。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/boot-app-contract.html) · [RH850](../slide_boot_loader_for_RH850/boot-app-contract.html) · [RA6](../slide_boot_loader_for_RA6/boot-app-contract.html) · [U5L](../slide_boot_loader_for_U5L/boot-app-contract.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->



<a id="flash-ram"></a>

## Flash 與 RAM 執行

- FSP Flash HP 擁有 Code Flash PE chain，Boot adapter 提供範圍與順序檢查。
- START 僅驗證／建立 session。每個 32-KiB App block 在第一次 WRITE 才擦除。
- 既有 4-byte 寫入介面由 page writer 合併為 128 bytes，最後不足頁補 FF。
- Flash 錯誤鎖定 session，不自動重試可能已執行的寫入。
- busy-time SCI／IIC／GPT、callbacks、相關 constants 與 helper 必須可在 RAM 執行。
- SRAM 執行程式尾端保留至少 12 個已初始化 bytes，並檢查實際 ELF。
- [固定區域與尾端保護](reference.html#ra6m3-memory-map)。

<a id="startup-porting"></a>

## Startup 與使用者入口

- 保留 FSP startup、warm-start、clock 與 reset-source 邏輯。
- 使用 BSP soft-reset clock 設定，不以 `BSP_CFG_SKIP_INIT` 略過必要初始化。
- RAM cookie 排除於 stack／BSS／data 初始化，並驗證 reset source。
- 保留 `hardware_init()`／`loop()`／`tmr_1ms_IRQ()`／`SendChar()`。
- Timer ISR 計數與舉旗標，前景進行 LED、Log 與 ISP dispatch。
- FSP 重產生後檢查資料／Log pin、IRQ binding 與 linker。
- 一般建置不重設 FSP 設定。

[RAM cookie 與 Cortex-M 交接流程](architecture.html#boot-app-handoff)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
