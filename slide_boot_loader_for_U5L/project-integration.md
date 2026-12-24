[知識庫首頁](https://released.github.io/) · [U5L Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# 沿用範例導入自己的應用

選擇配對工程、保留更新服務、建立映像並完成首次更新。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/project-integration.html) · [RH850](../slide_boot_loader_for_RH850/project-integration.html) · [RA6](../slide_boot_loader_for_RA6/project-integration.html) · [U5L](../slide_boot_loader_for_U5L/project-integration.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<!-- PROJECT_INTEGRATION_BEGIN -->
<a id="project-integration-walkthrough"></a>

## 從配對工程開始

本教學使用 F24 Bridge。採用 USB-UART 直連 Basic Boot 的工程從 [Direct UART App 移植教學](../simple_renesas_isp_uart_tool/#porting) 開始。

[依型號與介面選擇工程及保留程式](#profile-porting-paths)

後續步驟的工程名稱換成所選介面的配對。共同步驟適用每個介面，實際 API 與 IRQ 見對應設定。

| 步驟 | 操作位置與工作 | 通過條件／下一步 |
| --- | --- | --- |
| 1．選定配對 | 在 e² studio 匯入同介面的 Boot／App，核對 MCU、板卡與獨立 Log。 | 保留原始配對及復原映像。 |
| 2．先完成原範例 | 先依接線頁安裝 Boot，再使用 F24 bridge 更新配對 App。 | 確認 INFO、APP_READY 與已安裝映像。 |
| 3．加入自有功能 | 將自有來源加入 App，保留 `custom_func.c` 的初始化與前景服務。 | 不新增第二份 main、startup、vector 或 formatter。 |
| 4．保留更新服務 | 每次前景迴圈保留所選介面的解析、回覆完成及延後重設。 | App 持續可查詢並可返回 Boot。 |
| 5．調整板卡與 IRQ | 在 Driver 調整 clock、pin、timer 與周邊，Middleware 保留共用封包。 | 核對實際向量與中斷來源，不以 GPIO 動作推定更新成功。 |
| 6．建立映像 | 在 `src/config/user_def.h` 選擇版本，分區修改另依專章同步 linker、startup 與 metadata。 | IDE Build Project 後使用新產生的 update BIN。 |
| 7．安裝與更新 | 契約變更時先安裝新 Boot。App 執行時先探索、Enter Boot，再確認契約。 | 完整回覆、CRC32 與 installed identity 都必須符合。 |
| 8．驗收與復原 | 驗證冷啟動、回到 Boot、錯配映像、範圍保護與中斷更新。 | 保存報告，結果不明不自動重送 erase／END。 |

`src/App/custom_func.c` · `src/Middleware/isp` · `src/App/drv_flash.c` · `src/PE0`

[App → Boot](app-development.html#app-enter-boot)
[CAN](#porting-profile-u5l4-can) · [CAN-FD](#porting-profile-u5l4-can-fd) · [I2C](#porting-profile-u5l4-i2c) · [UART](#porting-profile-u5l4-uart) · [XMODEM](#porting-profile-u5l4-xmodem)
<!-- PROJECT_INTEGRATION_END -->

<a id="profile-porting-paths"></a>

<a id="porting-profile-u5l4-can"></a>

### CAN

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-can)

<a id="porting-profile-u5l4-can-fd"></a>

### CAN FD

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_CAN_FD_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-can-fd)

<a id="porting-profile-u5l4-i2c"></a>

### I2C

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_I2C_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-i2c)

<a id="porting-profile-u5l4-uart"></a>

### UART

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_UART_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-uart)

<a id="porting-profile-u5l4-xmodem"></a>

### Xmodem

- Boot: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem`
- App: `Sample_Project_R-CAR_U5L4_ISP_Boot_loader_Xmodem_app`
- Boot: `0x8000` / App: `0x8000` / capacity: `0x1F8000` / active end: `0x200000` / physical Flash: `0x400000`
- `src/config/user_def.h` / `src/Middleware/isp/u5l_image_contract.h` / `src/PE0`

[Flash](flash-partition.html#boot-partition-resize) · [Integration](#project-integration-walkthrough) · [App → Boot](app-development.html#enter-profile-u5l4-xmodem)

<!-- PROFILE_PORTING_PATHS_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
