[知識庫首頁](https://released.github.io/) · [Simple Renesas ISP Tool 與 MCU bridge 操作](index.html)

<a id="article_top"></a>

# 下載與韌體產物

Tool、Host 與 Device 原始碼、安裝檔及更新 BIN。

<!-- PUBLIC_RESOURCES_BEGIN -->
<a id="downloads"></a>

## 下載與操作總覽

[MCU 範例 GitHub 入口：依型號與介面選擇 Transfer／Boot／App](#sample-repositories)

- Host 透過 Host Link 連接 PC，再經選定的 CAN、UART 或 I2C 連接 device。
- F13／F24 (MCU CAN device) 與 RH850 各自具有獨立的 Transfer／Boot／App 工程。
- F24 (MCU CAN host) 使用獨立的 Bridge Boot／App，透過 Misc／UART 更新自身 App。


- 以下連結提供 Tool、MCU host 與 MCU device 的下載及工程說明。
- 首次安裝Boot使用燒錄器，之後更新App才使用對應的Tool流程。
- 不可把Host與Device映像互換。


| 項目 | 下載／原始碼／說明 | 適用方式 |
| --- | --- | --- |
| PC Tool | [Windows EXE](https://raw.githubusercontent.com/released/simple_renesas_isp_tool/main/build/FirmwareUpgradeTool.exe)／[完整原始碼](https://github.com/released/simple_renesas_isp_tool) | Windows x64<br>先安裝實際VCOM所需driver，再選COM並Probe Host |
| F24 (MCU CAN host) Boot | [Boot專案](https://github.com/released/simple_renesas_isp_tool/tree/main/firmware/RL78_F24_Bridge_boot)／[Boot MOT](https://raw.githubusercontent.com/released/simple_renesas_isp_tool/main/firmware/RL78_F24_Bridge_boot/DefaultBuild/RL78_F24_Bridge_boot.mot) | 首次以燒錄器安裝<br>Misc不更新Boot |
| F24 (MCU CAN host) App | [App專案](https://github.com/released/simple_renesas_isp_tool/tree/main/firmware/RL78_F24_Bridge_app)／[Misc 更新 BIN](https://raw.githubusercontent.com/released/simple_renesas_isp_tool/main/firmware/RL78_F24_Bridge_app/DefaultBuild/RL78_F24_Bridge_app_bridge_update.bin)／[燒錄器初裝 App MOT](https://raw.githubusercontent.com/released/simple_renesas_isp_tool/main/firmware/RL78_F24_Bridge_app/DefaultBuild/RL78_F24_Bridge_app_flash.mot) | Misc 載入 `_bridge_update.bin`，使用 UART115200<br>`_flash.mot` 搭配 Boot MOT 供燒錄器初裝 |

<!-- SAMPLE_REPOSITORIES_BEGIN -->
<a id="sample-repositories"></a>

### MCU 範例 GitHub 入口

依 MCU 與介面選擇獨立的 Custom Transfer、Boot 或 App repository。

- [RL78](#sample-repositories-rl78)：[F13](#sample-repositories-f13)／[F24](#sample-repositories-f24)／[G16](#sample-repositories-g16)／[G22](#sample-repositories-g22)
- [RH850](#sample-repositories-rh850)
- [RA6M3](#sample-repositories-ra6)
- [R-Car U5L4](#sample-repositories-u5l)

- Custom Transfer 使用自己的燒錄器映像，執行通訊測試。
- Boot 使用燒錄器初次安裝。
- App repository 提供來源碼與配對的更新 BIN。
- 工程與接線連結包含 MCU 設定、映像契約及實板紀錄。

<a id="sample-repositories-rl78"></a>

<a id="sample-repositories-f13"></a>

#### RL78/F13

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| CAN | [Transfer](https://github.com/released/RL78_F13_CAN_Transfer) | [Boot](https://github.com/released/RL78_F13_Boot_loader_CAN) | [App](https://github.com/released/RL78_F13_Boot_loader_CAN_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#upgrade-f13-can) |
| UART | [Transfer](https://github.com/released/RL78_F13_UART_Transfer) | [Boot](https://github.com/released/RL78_F13_ISP_Boot_loader_UART) | [App](https://github.com/released/RL78_F13_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#upgrade-f13-uart) |
| I2C | [Transfer](https://github.com/released/RL78_F13_I2C_Slave_Transfer) | [Boot](https://github.com/released/RL78_F13_ISP_Boot_loader_I2C) | [App](https://github.com/released/RL78_F13_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-f13-i2c) |
| Xmodem | [Transfer](https://github.com/released/RL78_F13_Xmodem_Transfer) | [Boot](https://github.com/released/RL78_F13_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/RL78_F13_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#upgrade-f13-xmodem) |

<a id="sample-repositories-f24"></a>

#### RL78/F24

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| CAN | [Transfer](https://github.com/released/RL78_F24_CAN_Transfer) | [Boot](https://github.com/released/RL78_F24_Boot_loader_CAN) | [App](https://github.com/released/RL78_F24_Boot_loader_CAN_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/can-device.html#upgrade-f24-can) |
| CAN FD | [Transfer](https://github.com/released/RL78_F24_CAN_FD_Transfer) | [Boot](https://github.com/released/RL78_F24_Boot_loader_CAN_FD) | [App](https://github.com/released/RL78_F24_Boot_loader_CAN_FD_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/can-fd-device.html#upgrade-f24-can-fd) |
| UART | [Transfer](https://github.com/released/RL78_F24_UART_Transfer) | [Boot](https://github.com/released/RL78_F24_ISP_Boot_loader_UART) | [App](https://github.com/released/RL78_F24_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#upgrade-f24-uart) |
| I2C | [Transfer](https://github.com/released/RL78_F24_I2C_Slave_Transfer) | [Boot](https://github.com/released/RL78_F24_ISP_Boot_loader_I2C) | [App](https://github.com/released/RL78_F24_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-f24-i2c) |
| Xmodem | [Transfer](https://github.com/released/RL78_F24_Xmodem_Transfer) | [Boot](https://github.com/released/RL78_F24_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/RL78_F24_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#upgrade-f24-xmodem) |

<a id="sample-repositories-g16"></a>

#### RL78/G16

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| UART | [Transfer](https://github.com/released/RL78_G16_UART_Transfer) | [Boot](https://github.com/released/RL78_G16_ISP_Boot_loader_UART) | [App](https://github.com/released/RL78_G16_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#upgrade-g16-uart) |
| I2C | [Transfer](https://github.com/released/RL78_G16_I2C_Slave_Transfer) | [Boot](https://github.com/released/RL78_G16_ISP_Boot_loader_I2C) | [App](https://github.com/released/RL78_G16_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-g16-i2c) |
| Xmodem | [Transfer](https://github.com/released/RL78_G16_Xmodem_Transfer) | [Boot](https://github.com/released/RL78_G16_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/RL78_G16_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#upgrade-g16-xmodem) |

<a id="sample-repositories-g22"></a>

#### RL78/G22

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| UART | [Transfer](https://github.com/released/RL78_G22_UART_Transfer) | [Boot](https://github.com/released/RL78_G22_ISP_Boot_loader_UART) | [App](https://github.com/released/RL78_G22_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#upgrade-g22-uart) |
| I2C | [Transfer](https://github.com/released/RL78_G22_I2C_Slave_Transfer) | [Boot](https://github.com/released/RL78_G22_ISP_Boot_loader_I2C) | [App](https://github.com/released/RL78_G22_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-g22-i2c) |
| Xmodem | [Transfer](https://github.com/released/RL78_G22_Xmodem_Transfer) | [Boot](https://github.com/released/RL78_G22_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/RL78_G22_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#upgrade-g22-xmodem) |

<a id="sample-repositories-rh850"></a>

#### RH850/F1KM

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| CAN | [Transfer](https://github.com/released/Sample_Project_RH850_S1_CAN_Transfer) | [Boot](https://github.com/released/Sample_Project_RH850_S1_Boot_loader_CAN) | [App](https://github.com/released/Sample_Project_RH850_S1_Boot_loader_CAN_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RH850/can-device.html#upgrade-rh850-can) |
| CAN FD | [Transfer](https://github.com/released/Sample_Project_RH850_S1_CAN_FD_Transfer) | [Boot](https://github.com/released/Sample_Project_RH850_S1_Boot_loader_CAN_FD) | [App](https://github.com/released/Sample_Project_RH850_S1_Boot_loader_CAN_FD_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RH850/can-fd-device.html#upgrade-rh850-can-fd) |
| UART | [Transfer](https://github.com/released/Sample_Project_RH850_S1_UART_Transfer) | [Boot](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART) | [App](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RH850/uart-device.html#upgrade-rh850-uart) |
| I2C | [Transfer](https://github.com/released/Sample_Project_RH850_S1_I2C_Slave_Transfer) | [Boot](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C) | [App](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RH850/i2c-device.html#upgrade-rh850-i2c) |
| Xmodem | [Transfer](https://github.com/released/Sample_Project_RH850_S1_Xmodem_Transfer) | [Boot](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RH850/xmodem-device.html#upgrade-rh850-xmodem) |

<a id="sample-repositories-ra6"></a>

#### RA6M3

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| I2C | [Transfer](https://github.com/released/Sample_Project_RA6M3_I2C_Slave_Transfer) | [Boot](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_I2C) | [App](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_I2C_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RA6/i2c-device.html#upgrade-ra6m3-i2c) |
| UART | [Transfer](https://github.com/released/Sample_Project_RA6M3_UART_Transfer) | [Boot](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART) | [App](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_UART_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RA6/uart-device.html#upgrade-ra6m3-uart) |
| Xmodem | [Transfer](https://github.com/released/Sample_Project_RA6M3_Xmodem_Transfer) | [Boot](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_Xmodem) | [App](https://github.com/released/Sample_Project_RA6M3_ISP_Boot_loader_Xmodem_app) | [設定與接線](https://released.github.io/slide_boot_loader_for_RA6/xmodem-device.html#upgrade-ra6m3-xmodem) |

<a id="sample-repositories-u5l"></a>

#### RH850/F1KM

| 介面 | Custom Transfer | Boot | App | 工程與接線 |
| --- | --- | --- | --- | --- |
| CAN | 未提供 | 未提供 | 未提供 | [設定與接線](https://released.github.io/slide_boot_loader_for_U5L/can-device.html#upgrade-u5l4-can) |
| CAN FD | 未提供 | 未提供 | 未提供 | [設定與接線](https://released.github.io/slide_boot_loader_for_U5L/can-fd-device.html#upgrade-u5l4-can-fd) |
| I2C | 未提供 | 未提供 | 未提供 | [設定與接線](https://released.github.io/slide_boot_loader_for_U5L/i2c-device.html#upgrade-u5l4-i2c) |
| UART | 未提供 | 未提供 | 未提供 | [設定與接線](https://released.github.io/slide_boot_loader_for_U5L/uart-device.html#upgrade-u5l4-uart) |
| Xmodem | 未提供 | 未提供 | 未提供 | [設定與接線](https://released.github.io/slide_boot_loader_for_U5L/xmodem-device.html#upgrade-u5l4-xmodem) |

「未提供」表示此組合目前沒有公開 GitHub repository。工程與接線仍可由對應連結查閱。

<!-- SAMPLE_REPOSITORIES_END -->

- F24 host firmware 使用完整 Tool repository，包含 firmware 共用來源與 scripts。
- Device 的 Boot、App 與 Transfer 各自持有來源、設定與工具，可分開建置。
- App-only 建置不需要 Boot checkout。
- 實際搭配安裝的 Boot／App 仍須符合 metadata、IRQ ABI、通訊與分區契約。
- 以 CS+ 開啟 App 的 `.mtpj` 並執行 Build／Rebuild，既有 hooks 自動產生、封裝及驗證。


### 交付檔與安裝範圍

F13 CAN 安裝與更新檔：

- [Boot 專用 HEX](https://raw.githubusercontent.com/released/RL78_F13_Boot_loader_CAN/main/DefaultBuild/boot0000_1FFF.hex)：範圍為 `0x0000..0x1FFF`，不包含 App。
- [初裝合併 HEX](https://raw.githubusercontent.com/released/RL78_F13_Boot_loader_CAN_app/main/boot_app.hex)：供燒錄器整體初裝。
- [CAN 更新 BIN](https://raw.githubusercontent.com/released/RL78_F13_Boot_loader_CAN_app/main/DefaultBuild/RL78_F13_Boot_loader_CAN_app_update.bin)：用於 Tool 的 CAN App 更新。

- Boot 使用燒錄器安裝。
- 日常 App 更新才在 Tool 載入 BIN。
- F24 host 的 `_bridge_update.bin` 用於 Misc。
- F13 device 的 `_update.bin` 用於 CAN。
- F24 host 更新寫入完成後，按 `Run Validated Bridge App` 啟動並重新確認 Host App。


- HEX（Intel HEX）與 MOT（Motorola S-record）含位址記錄。
- BIN 為連續映像資料，Tool 依 metadata 與 live Boot 契約核對目的地。
- 副檔名不能互換，檔案的文字大小也不等於 Flash 程式大小。


- F13 App 根目錄 `boot_app.hex` 包含 Boot、App 與剩餘區域的 `0xFF`，供燒錄器整體初裝。
- 同目錄 `boot_app.bin` 內容相同，僅供需要 raw binary 的燒錄方式使用，起點為 `0x0000`。
- 它不是 CAN 更新 BIN。
- 僅更新 App 時使用上述 CAN 更新 BIN，不使用合併映像。


- F24 App 原始 `.mot` 與 F13 原始專案 `.hex` 是編譯／封裝輸入。
- 正式安裝使用已加入 metadata／CRC 的 `_flash.mot`、`flash_app_variable_CRC.hex` 或配套合併 HEX。
- 日常更新使用對應的更新 BIN。
- 以燒錄器重燒 Boot／App 前，核對實際 MCU、檔案位址及 erase 設定。
- 分區映像不代表燒錄器一定採分區擦除。


### 操作與工程入口

| 想了解的動作 | 網站操作／流程圖 | Tool docs中的詳細說明 |
| --- | --- | --- |
| Tool／F24 (MCU CAN host) 流程與責任 | [Tool與bridge動作圖](https://released.github.io/slide_simple_renesas_isp_tool/#tool-bridge-flow) | [多介面架構與流程](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/MULTIBUS_TOOL_GUIDE_zh-TW.md) |
| MCU CAN device Boot啟動、ENTER與逾時 | [Boot→App完整條件圖](https://released.github.io/slide_boot_loader_for_RL78/#f13-boot-decision) | [Boot decision與更新流程](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/F13_BOOT_UPDATE_FLOW_zh-TW.md) |
| Tool operation | [COM／Host識別與操作起點](https://released.github.io/slide_simple_renesas_isp_tool/#tool-operation) | [共用畫面與操作指南](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/SHARED_CONSOLE_BRIDGE_GUIDE_zh-TW.md) |
| 更新確認／診斷／報告 | [App 確認、差異與驗證表](https://released.github.io/slide_simple_renesas_isp_tool/#update-confirmation) | [更新確認與驗證紀錄](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/UPDATE_VALIDATION_zh-TW.md) |
| 更新F24 (MCU CAN host) App | [Misc：Host App更新圖與RUN](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware) | [F24 UART自更新協定](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/BRIDGE_SELF_UPDATE_PROTOCOL.md) |
| Classical CAN device App 更新 | [CAN：驗證、Enter Boot、更新與確認](https://released.github.io/slide_simple_renesas_isp_tool/#f13-device-update) | [CAN區塊更新及保護](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_BLOCK_TRANSFER_V5_zh-TW.md) |
| Classical CAN Custom Transfer 通訊驗證 | [Custom Transfer 操作](https://released.github.io/slide_simple_renesas_isp_tool/#custom-transfer) | [通訊測試協定](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/F13_TRANSFER_PROTOCOL.md) |
| CAN FD device App 更新 | [CAN FD：設定、更新與 App 確認](https://released.github.io/slide_simple_renesas_isp_tool/#can-fd-update) | [CAN FD 更新說明](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_FD_UPDATE_zh-TW.md#can-fd-update) |
| CAN FD Custom Transfer 通訊驗證 | [Discover／Transfer Test 操作](https://released.github.io/slide_simple_renesas_isp_tool/#can-fd-custom-transfer) | [CAN FD 通訊測試說明](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_FD_UPDATE_zh-TW.md#can-fd-custom-transfer) |
| Boot code如何移植 | [Boot/App移植與向量工程](https://released.github.io/slide_boot_loader_for_RL78/#boot-app-porting) | [完整移植指南](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/RL78_BOOT_APP_PORTING_GUIDE_zh-TW.md) |

<a id="tool-bridge-flow"></a>

- [CAN 更新逐層導讀](https://released.github.io/slide_simple_renesas_isp_tool/#can-update-walkthrough) 對照 Tool 操作／BIN 驗證、MCU CAN host 轉送、MCU CAN device metadata／receive／Flash。
- [MD](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_UPDATE_WALKTHROUGH_zh-TW.md)／[PDF](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_UPDATE_WALKTHROUGH_zh-TW.pdf)提供相同內容的離線版本。


Flash mapping、metadata全部256個byte的address／範例值、產生與解析程式，以及CAN逐byte格式，
集中於[Flash／Metadata／CAN移植對照](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference)。

<!-- PUBLIC_RESOURCES_END -->

---

[指南入口](index.html) · [下一主題：Tool 連線與操作](operation.html)
