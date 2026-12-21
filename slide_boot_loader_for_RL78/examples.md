[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# MCU 範例與接線索引

依 MCU 與介面選擇範例、角色、接線及實板紀錄。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/examples.html) · [RH850](../slide_boot_loader_for_RH850/examples.html) · [RA6](../slide_boot_loader_for_RA6/examples.html) · [U5L](../slide_boot_loader_for_U5L/examples.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 依型號選擇介面 | [閱讀](#device-upgrade-paths) | [RH850](../slide_boot_loader_for_RH850/examples.html#device-upgrade-paths) |
| Transfer、Boot 與 App | [閱讀](#example-roles) | [RH850](../slide_boot_loader_for_RH850/examples.html#example-roles) |
| 接線入口 | [閱讀](#example-wiring) | [RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="device-upgrade-paths"></a>

## 依型號與周邊更新 App

各入口包含接線、配對映像、Tool 操作、Boot 接收驗證及 App 返回 Boot 流程。

| 型號 | Classical CAN | CAN FD | UART ISP | I2C ISP | Xmodem |
| --- | --- | --- | --- | --- | --- |
| F13 | [操作與機制](can-device.html#upgrade-f13-can) | — | [操作與機制](uart-device.html#upgrade-f13-uart) | [操作與機制](i2c-device.html#upgrade-f13-i2c) | [操作與機制](xmodem-device.html#upgrade-f13-xmodem) |
| F24 | [操作與機制](can-device.html#upgrade-f24-can) | [操作與機制](can-fd-device.html#upgrade-f24-can-fd) | [操作與機制](uart-device.html#upgrade-f24-uart) | [操作與機制](i2c-device.html#upgrade-f24-i2c) | [操作與機制](xmodem-device.html#upgrade-f24-xmodem) |
| G16 | — | — | [操作與機制](uart-device.html#upgrade-g16-uart) | [操作與機制](i2c-device.html#upgrade-g16-i2c) | [操作與機制](xmodem-device.html#upgrade-g16-xmodem) |
| G22 | — | — | [操作與機制](uart-device.html#upgrade-g22-uart) | [操作與機制](i2c-device.html#upgrade-g22-i2c) | [操作與機制](xmodem-device.html#upgrade-g22-xmodem) |

「—」表示本指南沒有該型號與介面的配對工程。

[完整 GitHub 範例入口：Custom Transfer／Boot／App](https://released.github.io/slide_simple_renesas_isp_tool/downloads.html#sample-repositories-rl78)

每個配置入口連到配對工程、安裝 HEX、App 更新 BIN、Tool 操作與實板紀錄。
工程存在、公開程式碼與各角色的實板確認範圍分開列於配置及實驗章節，不由同介面其他角色的結果推定。

<a id="example-roles"></a>

## Transfer、Boot 與 App

| 角色 | 用途與檔案 |
| --- | --- |
| Standalone Transfer | 獨立通訊測試<br>以 programmer 安裝自己的 HEX，不載入 App BIN、不擦寫 App Flash |
| Boot | 以 programmer 初次安裝 Boot HEX<br>管理相容 App 的更新及啟動 |
| App | 使用配對工程產生的 update BIN，由 Tool 更新<br>不能以 Boot／Transfer HEX 代替 |

<a id="example-wiring"></a>

## 接線入口

[F13／F24／G16／G22 串列資料與 Log](/slide_simple_renesas_isp_tool/serial-wiring.html#serial-rl78-wiring) · [CAN 板端配置](can-device.html#guide-can-device-2) · [CAN FD 配置](can-fd-device.html#guide-can-device-6)

- 接線表由各平台的既有章節維護。
- 資料介面與獨立診斷 Log 分開核對。


[各介面實驗資料與確認範圍](experiments.html#experiment-scope)。

---

[上一主題：ISP 封包格式入口](protocols.html) · [指南入口](index.html) · [下一主題：CAN Bootloader 與工程](can-device.html)
