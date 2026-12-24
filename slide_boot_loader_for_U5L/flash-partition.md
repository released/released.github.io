[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# 修改 Boot Flash 分區

依型號同步修改 Boot、App、IRQ 與映像範圍。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-partition.html) · [RH850](../slide_boot_loader_for_RH850/flash-partition.html) · [RA6](../slide_boot_loader_for_RA6/flash-partition.html) · [U5L](../slide_boot_loader_for_U5L/flash-partition.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<!-- BOOT_PARTITION_RESIZE_BEGIN -->

<a id="boot-partition-resize"></a>

## 修改 Boot 分區

目前 Boot 為 `32KiB`，App 起點為 `0x8000`。修改需同時維護兩個工程與產物，不能只更動一個 linker 長度。

1. 在兩個工程的 `src/Middleware/isp/u5l_image_contract.h` 修改 `U5L_IMAGE_BOOT_SIZE`／`U5L_IMAGE_APP_START`／`U5L_IMAGE_APP_CAPACITY`。

2. 同步修改 Boot／App linker 的 ROM 起點與長度、App 入口前綴與 descriptor 常數、`scripts/package_image.ps1` 的映像幾何檢查。

3. Flash driver 的 `32KiB` 邏輯更新群組需與新 App 起點對齊。低位址實體區塊為 `16KiB`，高位址為 `64KiB`，每次抹除前須確認整個實體區塊不包含 Boot。

4. 例如改成 `64KiB`，App 起點為 `0x10000`，容量為 `0x1F0000`。重新檢查完整向量位址、打包幾何、Tool 契約及抹除保護。

`16KiB` 需要另行縮減 Boot 並修改 Flash 邏輯群組，現有工程不能直接套用。編譯後先確認 Boot 真正占用與最後可用區段，再進行板上復原驗證。

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
