[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# 串列 ISP 共用工程與協定契約

平台配置、C header、建置、Metadata、SC 與共用 Frame／命令／INFO／Status。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 配置與資料來源 | [閱讀](#guide-serial-device-1) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-1) |
| 編輯、產生與建置 | [閱讀](#guide-serial-device-2) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-2) |
| Metadata offset與協定配置 | [閱讀](#guide-serial-device-3) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-3) |
| SC設定與重新產生 | [閱讀](#guide-serial-device-4) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-4) |
| Framed control與INFO | [閱讀](#guide-serial-device-5) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5) |
| 驗證範圍 | [閱讀](#guide-serial-device-9) | [RL78](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-9) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- RH850_SERIAL_CHAPTER_BEGIN -->
## MCU 串列 ISP 工程配置

本章的UART／Xmodem／I2C各使用獨立Boot／App／Transfer工程，並保留獨立文字Log。
Flash、IRQ與RAM執行細節集中於 [移植與Flash](porting.html)。

#### RH850 文件入口

| 目的 | 說明位置 |
| --- | --- |
| Classical CAN／CAN FD、CAN port 與接收資源 | [CAN device 工程](can-device.html) |
| UART／Xmodem／I2C、獨立 Log 與串列主迴圈 | 本文件 |
| Tool 操作、完成提示與更新報告 | [串列操作](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html)、[共用操作](../slide_simple_renesas_isp_tool/operation.html) |
| 格式欄位與通訊封包 | [串列工程配置](#guide-serial-device-3)<br>實際地址與 IRQ 使用本文件配置 |

各介面都有獨立 Boot／App／Transfer 工程。
共用格式與操作透過上方連結查閱，平台地址、腳位與中斷配置集中在各自工程章節。

<!-- RH850_SERIAL_WIRING_BEGIN -->
<a id="rh850-serial-wiring"></a>

## RH850 接線速查

適用板卡：RH850/F1KM-S1 BLDC Starter Kit V2，MCU 為 R7F701684。資料介面連到 F24 Bridge，UART0 診斷 Log 使用另一條 UART/USB 路徑。

[UART／Xmodem 資料接線](#rh850-uart-wiring) · [I2C 資料接線](#rh850-i2c-wiring) · [UART0 Log 接線](#rh850-uart0-wiring) · [CAN／CAN FD 接線](can-device.html#rh850-evm-can-ports)

<a id="rh850-uart-wiring"></a>

### UART／Xmodem 資料接線

| F24 Bridge | RH850 Device | 方向 |
| --- | --- | --- |
| UART1 TX `P74` | RLIN31 RX `P0_4` | Bridge → Device |
| UART1 RX `P75` | RLIN31 TX `P0_5` | Device → Bridge |
| GND | GND | 共地 |

- UART 與 Xmodem 共用此組資料接線，使用 8-N-1<br>Device baud 須與已安裝韌體一致，範例為 115200。
- 從 CN9 引出時，pin 4 經 `S8_2` 接 TX，pin 5 經 `S8_5` 接 RX<br>同一接點的 I2C／CAN 選擇須斷開。
- `P0_4`／`P0_5` 也連到 CAN1 transceiver 選擇 `S7_1`／`S7_3` 與 LPS 選擇 `J21`。直接連接 Bridge 時，這些共用分支須斷開，避免另一個周邊占用資料腳位。
- `J21` 的 **3–4（RX）及 5–6（TX）短路帽須移除**。3–4 接到 `R152`、5–6 接到 `R151`，兩者均為 10 kΩ 下拉<br>重置期間 UART 腳位釋放為輸入時，這些分支會影響閒置電位。
- 兩板須共地並確認 I/O 電壓相容<br>此處的 TX／RX 為 MCU 邏輯訊號，不接 RS-232 電位。

<a id="rh850-i2c-wiring"></a>

### I2C 資料接線

| F24 Bridge | RH850 Device | 訊號 |
| --- | --- | --- |
| IICA0 SCL `P62` | RIIC1 SCL `P8_1` | SCL |
| IICA0 SDA `P63` | RIIC1 SDA `P8_0` | SDA |
| GND | GND | 共地 |

- SCL／SDA 使用與兩端 I/O 相容的上拉<br>7-bit 位址及速率依韌體與 Tool 設定，範例為 `0x20`／100 kHz。
- CN9 的 I2C 切換路徑接到 RIIC0 `P0_11`／`P0_12`。此處 RIIC1 工程須從 `P8_1`／`P8_0` 的實際引出點接線。

<a id="rh850-uart0-wiring"></a>

### UART0 診斷 Log 接線

| RH850 Device | BLDC Starter Kit V2 板載路徑 |
| --- | --- |
| RLIN30 TX `P0_2` | `J14` 1–2 → UART/USB |
| RLIN30 RX `P0_3` | `J14` 3–4 ← UART/USB |

- Terminal 選板卡的 UART/USB COM，使用 115200、8-N-1。此路徑與 CAN／CAN FD 範例一致。
- UART0 負責文字 Log<br>更新資料走前述 RLIN31 或 RIIC1。
- 接頭、切換與共用腳位來源：[Renesas 板卡手冊](https://www.renesas.com/en/document/mat/rh850f1km-s1-bldc-starter-kit-v2-users-manual)，表 15、26、27、32<br>MCU 腳位與實際工程設定須一併核對。
<!-- RH850_SERIAL_WIRING_END -->

<a id="guide-serial-device-1"></a>

### 配置與資料來源

#### 專案與目錄

- 下列 Boot／App／Transfer 各自包含來源碼、設定與建置工具，可獨立編譯。
- 每個介面使用自己的工程與映像契約。
- 搭配安裝的 Boot／App 保持相容設定。
- 目錄與使用者入口見 [工程目錄與程式入口](boot-app-contract.html#rh850-project-entry)。


| 介面 | Boot | App | Custom Transfer |
| --- | --- | --- | --- |
| UART ISP | Sample_Project_RH850_S1_ISP_Boot_loader_UART | Boot 名稱加 `_app` | Sample_Project_RH850_S1_UART_Transfer |
| XMODEM-CRC128 | Sample_Project_RH850_S1_ISP_Boot_loader_Xmodem | Boot 名稱加 `_app` | Sample_Project_RH850_S1_Xmodem_Transfer |
| I2C ISP | Sample_Project_RH850_S1_ISP_Boot_loader_I2C | Boot 名稱加 `_app` | Sample_Project_RH850_S1_I2C_Slave_Transfer |

- Transfer 是以燒錄器安裝的獨立診斷程式，不是 App 更新 BIN。
- 診斷路徑不擦寫 Flash。
- Xmodem Transfer 使用 command24 接收串流並核對 CRC32。


#### 周邊、中斷與時脈

| 用途 | MCU 周邊／腳位 | 設定 | EIINT channel |
| --- | --- | --- | --- |
| UART／Xmodem 資料 | [RLIN31 接線](#rh850-uart-wiring) | 115200、8-N-1 | RX122、Error123 |
| I2C 資料 | [RIIC1 接線](#rh850-i2c-wiring) | 7-bit address0x20、100kHz | TX240、Event241、RX242<br>TEI243 保持遮罩 |
| 獨立文字 Log | [RLIN30 接線](#rh850-uart0-wiring) | 115200、8-N-1，接收 IRQ 遮罩 | 前景讀取 |
| 系統 tick | OSTM0 | 1ms | 84 |
| 系統時脈 | 外部16MHz／PLL | CPU120MHz | App 檢查 Boot 交接時脈 |

資料與 Log 的腳位、接頭及切換集中於 [RH850 接線速查](#rh850-serial-wiring)。

文字 Log 使用專案內 `retarget.c`／`retarget.h` 的 `tiny_printf()`，由 `SendChar()` 輸出至 UART0。
格式與使用位置見 [App 執行標記與 counter](app-development.html#rh850-runtime-log)。

- UART建置以 `validate_serial_settings.ps1` 比對INFO／metadata baud與該工程SC產生的採樣、prescaler及LBRP。
- 執行時另核對實際UART暫存器計算的baud誤差，EVM的RLIN source為40MHz。
- 變更速率時同步調整配對Boot／App的SC與 `isp_transport_config.h`。
- 不變更獨立文字Log設定。


<a id="guide-serial-device-2"></a>

### 編輯、產生與建置

#### 建置與檔案使用

1. 以 CS+ 開啟所選 Boot、App 或 Transfer 工程的 `.mtpj`。
2. 選擇 `DefaultBuild`，執行 **Build／Rebuild**。
3. 在 Output 確認編譯、連結及 pre/post-build 檢查均成功，再核對產物。

CS+ 會自動執行工程既有的產生、驗證與封裝 hooks。
選用命令列入口見 [CS+ 建置與選用命令列](app-development.html#rh850-build-products)。

- 工程保留所選 UART／RIIC 的 Smart Configurator component。
- 建置使用受控的 clock、system／IRQ projection。
- 重新產生 SC 原始碼後，核對獨立 Log、資料腳位與時脈設定，再執行同一份建置檢查。


#### 建置訊息

| 訊息 | 來源與處理 |
| --- | --- |
| `W0561322` `.text` alignment mismatch | 專案輸入採4-byte 對齊，原廠預編譯 C library 採2-byte。最終 `.text` 仍以4-byte 連結<br>保留診斷，未修改 library 或關閉警告 |
| `W0561017` CC-RH 授權 | 由目前編譯環境的授權狀態產生<br>依正式 CC-RH 授權配置處理。不是 firmware 功能警告，也不表示零警告建置 |

| 產物 | 用途 |
| --- | --- |
| Boot DefaultBuild/boot0000_FFFF.hex | 燒錄器安裝 Boot |
| App DefaultBuild/專案名稱_update.bin | Tool 對 device 更新 App |
| App DefaultBuild/app_build_report.html | 實際 BIN、CRC、metadata／IRQ 的建置結果 |
| Transfer DefaultBuild/專案名稱.hex | 燒錄器安裝獨立 Transfer 測試程式 |

Tool 使用 UART／Xmodem 或 I2C 的對應 Workflow。
操作步驟及訊息說明見[串列 ISP 操作](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html)，欄位定義見[串列工程配置](#guide-serial-device-3)。
本頁的MCU、地址、EIINT與腳位表作為RH850工程配置來源。

<a id="guide-serial-device-3"></a>

### Metadata offset與協定配置

- 位址以App起點10000h、Metadata起點10100h計算。
- 欄位offset的基準為Metadata，不是BIN起點。
- CAN與串列工程分別使用其介面契約。
- 此表為串列ISP。


| Offset | Bytes | 此RH850串列工程的內容／來源 |
| --- | --- | --- |
| 00 | 4 | ISP加NUL，49 53 50 00 |
| 04..07 | 4 | format6、core128、工程flags |
| 08..0B | 4 | UART protocol55h、I2C49h、Xmodem58h<br>版本／checksum宣告 |
| 0C | 2 | target8501h<br>另有介面配置bytes |
| 10／14／18 | 各4 | App version／build／實際image_size |
| 1C／20／24／28／2C | 各4 | App10000h／capacityF0000h／Flash100000h／Boot10000h／erase8000h |
| 30／34／38／3C | 各4 | I2C編譯Hz／7-bit address／0／0<br>UART、Xmodem為0 |
| 40..4F／50..5B | 16／12 | part與family ASCII、NUL padding |
| 5C | 4 | 最小格式長度，實際向量／code範圍另由映像驗證器檢查 |
| 60..67 | 8 | UPD1、policy3、32bytes、DEVICE_APP<br>UART／Xmodem允許UART04，I2C允許02 |
| 68／6C | 各4 | R8V1 IRQ ABI31563852h／最低Boot版本 |
| 70／74 | 各4 | UART／Xmodem編譯baud（I2C為0）／version control |
| 78..7F／80..FF | 8／128 | zero／FF |

- 編輯位置為`app_image_config.h`、`image_metadata_config.h`及`isp_transport_config.h`。
- size與CRC由post-build產生。
- 例如version control位於Flash10174h。
- 其餘位址依本表offset加10100h換算。



<a id="guide-serial-device-4"></a>

### SC設定與重新產生

<a id="rh850-serial-sc-roundtrip"></a>

#### Smart Configurator 重新產生與建置

1. 保存工程設定及 App 的兩份 C header<br>由本工程 `.scfg` 開啟 Smart Configurator。
2. 核對 device 為 R7F701684、外部晶振16MHz。資料介面選用 Config_UART1 或 Config_RIIC1，另保留 Config_UART0、Config_OSTM0 與 Config_TAUJ0_0。
3. 執行 Generate Code，保存 SC 產生結果。既有 user-code 區保留對應 callback<br>資料 ISP adapter 不置於產生檔中。
4. 在該工程的 CS+ 執行 **Rebuild**。建置會由最新 SC 來源產生受控 clock、timer／system 與完整 IRQ table，不自動重設使用者 `.scfg`。
5. 核對建置後檢查成功<br>App 另開啟 `app_build_report.html`，確認 metadata、CRC、512項 IRQ 與實際 BIN。App-only 變更不重建 Boot。
6. 上板時確認資料傳輸、診斷 Log、tick、中斷及重啟<br>離線建置通過不代表這些硬體動作已驗證。

| 可編輯來源 | 建置衍生結果 | 核對重點 |
| --- | --- | --- |
| `.scfg`／SC user-code 區 | `src/smc_gen` | 選定周邊與 pin 設定 |
| SC clock／system／timer 來源 | `generated_projection` 的受控 C 檔 | Boot 時脈設定、App 繼承檢查、timer ISR 無重複 channel 所有權 |
| `app_irq_handlers.h` | 完整512-entry IRQ table | 使用 EIINT channel<br>編譯後目的地與 C header 相符 |
| `app_image_config.h`／共用工程契約 | identity、metadata、更新 BIN、HTML | 編輯值與實際連結映像一致 |

<!-- RH850_SERIAL_WIRE_BEGIN -->
<a id="guide-serial-device-5"></a>

### Framed control與INFO

[共用 Frame、命令、INFO 與 Status](../slide_boot_loader_for_RL78/serial-device.html#guide-serial-device-5)由 RL78 共用契約章節維護。RH850 的 RLIN31／RIIC1、IRQ、位址與計數上限以本頁平台設定及各介面工程為準。
<!-- RH850_SERIAL_WIRE_END -->

<a id="rh850-serial-runtime"></a>

#### UART／I2C 中斷與完成邊界

| 平台實作 | 中斷與資料處理 | 完成條件與說明 |
| --- | --- | --- |
| RLIN31 UART | RX IRQ 只放入512-slot RAM ring（511 bytes可用）<br>滿時丟棄新資料並計數。Error IRQ 清除並記錄錯誤 | 主迴圈處理 protocol／CRC／Flash／Log<br>TX 完整送完才執行 pending action。見[UART流程](uart-device.html#uart-boot-flow) |
| RIIC1 I2C | Event IRQ 優先於 byte IRQ<br>STOP 與最後 RX 同時待處理時先收該 byte。NACK 保留至 STOP，期間遮罩 NACK IRQ | 完成計數扣除 DRT 預載<br>未完成 ready read 不 reset。見[I2C格式](i2c-device.html#i2c-protocol) |
| Xmodem | 與資料 UART 共用接收 queue，framed／raw parser 分階段使用 | 最終 ACK 完整送完才可 reset<br>App／Transfer使用RAM sink。見[Xmodem流程](xmodem-device.html#xmodem-boot-flow) |

RLIN31 資料傳送的完成邊界：

- `LUOR1.UTIGTS=1` 選擇傳送結束事件，TX CPU 中斷保持遮罩，以前景輪詢 request flag。
- 每個 byte 先清除舊 TX request，再寫入 LUTDR 並同步<br>收到新的完成 request 且 `LST.UTS=0` 才能繼續。
- 等待保留依 frame bytes／baud 計算的期限及有限輪詢 guard。傳送失敗時，現有 runtime 取消 pending reset，保留錯誤計數。
- UART0 文字 Log、RIIC1 完成條件及二進位封包格式各自維持原有契約。

- App 的 ready 回覆須已觀察到系統 tick。
- Transfer 不宣告已安裝 App 或 Flash 分區。


串列 Boot 的啟動碼先完成保留 RAM 的冷啟動 ECC 初始化，Boot 再透過 `RESFC9` 清除已鎖存的上電重置旗標。後續軟體重置與 App 入口保留 Boot／App 交接標記。
串列診斷欄位集中於[UART診斷格式](uart-device.html#serial-uart-diagnostics)。
RIIC 暫存器與交易順序依 [RH850/F1KH、F1KM 硬體手冊](https://in.element14.com/wcsstore/ExtendedSitesCatalogAssetStore/cms/asset/pdf/common/renesas-automotive/rh850-users-manual.pdf) 第23章核對，特別是23.3.15、23.4、23.5.5。

<a id="guide-serial-device-9"></a>

### 驗證範圍

#### 離線檢查與實板範圍

- `test_rh850_isp.ps1` 使用實際 App BIN、C 引擎／Flash page adapter／映像驗證器及 Tool client，核對完整960KiB、512-entry table、CRC／replay／失敗後不得 reset 等條件。
- `test_rh850_isp_runtime.ps1` 直接編譯實際 `RuntimePoll`、角色設定與 Flash／串流 adapter，分別測試三介面的 Boot／App／Transfer。
- 測試包含分段／損壞封包、精確重送、ready、角色權限、最終回覆完成及傳送失敗。
- Xmodem 診斷另涵蓋短尾、block wrap、CRC16 重試、完整 CRC32、取消與 timeout。
- `test_rh850_isp_hal.ps1` 使用實際 ISR adapter 與模擬暫存器，核對 queue／NACK／STOP／短讀。
- 它不模擬電氣波形與硬體時序。


- `test_rh850_scfg_roundtrip.ps1` 在隔離副本呼叫已安裝的 Smart Configurator 重新產生原始碼，再建置及核對映像／RAM／IRQ。
- 不以手工複製來源取代 SC 產生動作。
- 完成後比較原工程來源與 App-only Boot 交付檔雜湊，將設定檢查、實際產生、連結結果及硬體結果分開記錄。


- UART、I2C、Xmodem 的正常更新與 warm ENTER 證據集中於 [各介面實驗資料](experiments.html#experiment-scope)。
- 各表分別標明映像與 Transfer 版本範圍。
- 正常更新不代替獨立冷啟動、UART0 z/Z、中斷／斷電及完整復原驗證。
<!-- RH850_SERIAL_CHAPTER_END -->

---

[上一主題：App Metadata 與 IRQ](app-development.html) · [指南入口](index.html) · [下一主題：Boot／App 移植與 Flash](porting.html)
