[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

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



## 工程與交接條件

`src/PE0` 保留啟動與向量。`drv_handoff.c` 停止資料介面與 timer、清除 pending IRQ、設定 VTOR，最後以 App 的 MSP／Thumb entry 交接。Flash busy 期間使用 RAM 向量與 RAM 函式。

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
