[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Boot／App 移植與 Flash

位址、HAL 入口、FCL RAM 執行、startup 與映像交接。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

<!-- RH850_PORTING_CHAPTER_BEGIN -->
| 閱讀目的 | 操作路徑 |
| --- | --- |
| 沿用完整範例及 ISP Tool | [配對工程與逐步整合](project-integration.html) |
| 調整 Boot 保留容量 | [分區修改範例](flash-partition.html) |
| 已有自訂 Host／協定 | [Flash library 與 IDE 教學](flash-library.html) |
| 查閱 linker、IRQ 與交接條件 | [工程與交接參考](boot-app-contract.html) |

## 移植起步路徑

[從配對範例導入自己的應用](project-integration.html#project-integration-walkthrough)

[Boot Flash 分區調整範例](flash-partition.html#boot-partition-resize)

1. 從 [RH850 MCU／介面範例](examples.html#device-upgrade-paths)選定自己的 Boot／App／Transfer，先核對[板卡接線](examples.html#example-wiring)。
2. 依[共用變更範圍與最小導入順序](../slide_boot_loader_for_RL78/porting.html#porting-start)選擇 App 功能、通訊設定或新板卡的工作範圍<br>該順序由 RL78 章節維護。
3. 以以下 RH850 契約替換平台部分，再依本章細節建置及驗證。

| RH850 平台項目 | 必須核對的實作 | 本章入口 |
| --- | --- | --- |
| Clock／pin | R7F701684、X1 16 MHz／CPU 120 MHz，各介面與獨立 Log 的實際路由 | [工程與接線](examples.html#example-wiring) |
| Flash／RAM | 本系列 64 KiB Boot<br>FCL copy／prepare 與所需 RAM 區域，依目標器件重新核對 | [Flash／RAM 配置](boot-app-contract.html#guide-porting-3) |
| Startup／IRQ | R8V1、EBASE／INTBP、512-entry IRQ table<br>ECC 初始化避開 16-byte retention RAM | [Startup 與 IRQ](boot-app-contract.html#guide-porting-5) |
| 配對與輸出 | 實際 metadata、entry／IRQ／CRC 與 App 更新 BIN<br>App-only build 保留 paired Boot | [設定與建置](boot-app-contract.html#guide-porting-10) |
<!-- RH850_PORTING_CHAPTER_END -->

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
