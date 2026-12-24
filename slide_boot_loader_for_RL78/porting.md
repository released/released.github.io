[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Boot／App 移植與 Flash

分區、Boot 安裝、debug monitor、Flash RAM 執行與 CRC 後端。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/porting.html) · [RH850](../slide_boot_loader_for_RH850/porting.html) · [RA6](../slide_boot_loader_for_RA6/porting.html) · [U5L](../slide_boot_loader_for_U5L/porting.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<a id="porting-start"></a>

<!-- RL78_PORTING_BEGIN -->
| 閱讀目的 | 操作路徑 |
| --- | --- |
| 沿用完整範例及 ISP Tool | [配對工程與逐步整合](project-integration.html) |
| 調整 Boot 保留容量 | [分區修改範例](flash-partition.html) |
| 已有自訂 Host／協定 | [Flash library 與 IDE 教學](flash-library.html) |
| 查閱 linker、IRQ 與交接條件 | [工程與交接參考](boot-app-contract.html) |

## 移植起步路徑

[從配對範例導入自己的應用](project-integration.html#project-integration-walkthrough)

[Boot Flash 分區調整範例](flash-partition.html#boot-partition-resize)

- 起點由變更範圍決定。
- 各介面使用自己的獨立工程，不把 CAN 專用設定套到串列工程。


| 變更範圍 | 從哪裡開始 | 需要核對的配套 |
| --- | --- | --- |
| 僅修改 App 功能 | [MCU／介面範例](examples.html#device-upgrade-paths)選配對 App，修改 custom_func.c、app_image_config.h 與 App IRQ 設定 | 在既有映像／IRQ 契約內重建 App，核對 BIN 與報告<br>不改配對 Boot |
| 修改介面、速率或位址 | 所選 Boot／App 的通訊 header、SC／driver 與 metadata profile | Boot、App 與 Tool 設定一致<br>另保留獨立 Log |
| 移植新 MCU／板卡或變更分區 | 由最接近的 MCU／介面工程建立各自的 Transfer、Boot、App | 重新核對 Flash library、geometry、RAM、startup、IRQ、映像封裝及板端行為 |

### 最小導入順序

1. 由[範例索引](examples.html)選定 MCU、資料介面與角色，核對安裝 HEX、更新 BIN 與[接線](examples.html#example-wiring)。
2. 核對 clock、pin、SC／driver、timer 與獨立 Log<br>以 standalone Transfer 確認資料通道。
3. 依本章的 Flash／RAM、startup 與向量說明設定 Boot／App，保護 Boot、保留 RAM 及需要的尾端區域。
4. 依[Metadata／IRQ](app-development.html)設定相容契約，建置並核對實際 HEX／BIN、CRC 與 app_build_report.html。
5. 以 programmer 初次安裝 Boot，再依[Tool 操作](../slide_simple_renesas_isp_tool/index.html#tool-interfaces)更新配對 App BIN。
6. 確認完整映像、APP_READY、installed identity 與報告<br>冷啟動、返回 Boot 及中斷更新恢復依各自測試結果判讀。
<!-- RL78_PORTING_END -->

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
