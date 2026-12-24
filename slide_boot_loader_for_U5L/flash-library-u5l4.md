[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# U5L4 Flash library 與 IDE 實作

依型號建立 Boot／App，設定 Flash、RAM、IRQ 與交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library-u5l4.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html#ide-u5l4)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**共同前置步驟：** [記憶體契約、工程建立與驗收](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-u5l4"></a>

## U5L4 Flash library 與 IDE 實作

1. 於 e² studio 複製配對工程並重新命名，核對 MCU、ROM／RAM 與所有工程內部路徑，保留原始板級初始化。

2. 保留 `drv_flash.c` 的 `Device_FlashInit()` 與 RFD28F RAM 執行路徑。`Device_FlashBegin(size)` 建立有界的更新工作階段。

3. 在新邏輯群組的第一筆資料前呼叫 `Device_FlashErase(address)`，依序用 `Device_FlashWriteWord(address, data)` 累積 512-byte 實體寫入。最後不足部分填 FF，不跨越 App 範圍。

4. 以 `Device_FlashRead(address, data, size)` 執行 ECC 安全讀取。寫入後恢復 read mode、快取與中斷狀態，再執行自訂完整性檢查。

5. 自訂協定取代 Middleware 封包入口，驗證方式取代映像驗證入口，並同步修改 App 打包及 Tool／Host 的接受條件。範例 Metadata 不應在仍由現有 ISP Tool 更新時移除。

6. 保留 App 的更新服務與完整回覆後返回 Boot 機制，或規畫獨立硬體進入方法。錯誤、斷電與無效 App 應保持可復原的 Boot 入口。

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
