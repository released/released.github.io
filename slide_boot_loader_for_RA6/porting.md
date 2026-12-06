[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot／App 移植與 Flash

- [移植起步路徑](#porting-start)
- [Flash 與 RAM 執行](#flash-ram)
- [Startup 與使用者入口](#startup-porting)

<a id="porting-start"></a>

## 移植起步路徑

1. 從 `Sample_Project_RA6M3_UART_printf` 確認獨立 Log、1-ms GPT0 與 LED。
2. 選擇一組介面的 Transfer，確認二進位收送與 diagnostic counters。
3. 配置配對 Boot／App 的 Flash、RAM、向量與 Metadata 契約。
4. 導入 Flash adapter，檢查所有 busy-time IRQ／helper／constant 的 RAM closure。
5. 以 Boot programmer 映像初次安裝，再由 Tool 更新 App BIN。
6. 依 [實驗紀錄](experiments.html) 分別保存 default／大容量 BIN、重啟與錯誤情境的證據。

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
