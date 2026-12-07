[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# 串列 ISP 共用工程與協定契約

平台配置、C header、建置、Metadata、SC 與共用 Frame／命令／INFO／Status。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 配置與資料來源 | [閱讀](#guide-serial-device-1) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-1) |
| 編輯、產生與建置 | [閱讀](#guide-serial-device-2) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-2) |
| Metadata offset與協定配置 | [閱讀](#guide-serial-device-3) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-3) |
| SC設定與重新產生 | [閱讀](#guide-serial-device-4) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-4) |
| Framed control與INFO | [閱讀](#guide-serial-device-5) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-5) |
| 驗證範圍 | [閱讀](#guide-serial-device-9) | [RH850](../slide_boot_loader_for_RH850/serial-device.html#guide-serial-device-9) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<!-- SERIAL_DEVICE_GUIDE_BEGIN -->
<a id="serial-device-engineering"></a>

## MCU 串列 ISP 工程配置

- F13、F24、G16、G22 分別提供 UART、Xmodem、I2C 的獨立 Boot／App／Transfer。
- 每份 Device Boot 只編入所選的一種更新介面／協定。
- UART0保留診斷文字。
- Tool操作與接線見 [串列 device 操作](https://released.github.io/slide_simple_renesas_isp_tool/#uart-device-operation)，本節集中於工程編輯與資料契約。
- Tool選取值、Boot／App初始化、live INFO與BIN需對應的項目集中於[通訊設定與更新必要條件](https://released.github.io/slide_simple_renesas_isp_tool/#serial-update-requirements)。


<a id="guide-serial-device-1"></a>

### 配置與資料來源

UART／I2C／Xmodem App 與 Transfer 的 `custom_func.c` 擁有 UART0 console：

- `isp_console.inc` 在主迴圈輸出有效封包的 sequence、command、length 與完整 payload<br>ISR 不解析文字或執行 reset。
- Xmodem 的 trace 對應 framed ISP control request／reply<br>CRC128 資料串流由獨立 receiver 處理。串流期間持續服務診斷 UART，z/Z 等待串流釋放後才允許一般重置。
- G16 Xmodem 在完整 framed request 解碼後，借用已閒置的 parser bytes 傳送同步 reply<br>reply 完成後才切換同一 union 為 Xmodem 接收狀態。保持原有 512-byte stack 與 no-init RAM 分區。
- F13／F24／G22 保存有上限的封包快照<br>G16 保留原 stack，借用既有 request／reply，最多200ms後釋放並記錄文字丟棄。
- UART0 `z`／`Z` 只要求一般重置<br>資料介面完成目前回覆後才允許重置，I2C 包含最後 NACK／STOP。診斷 TX 停滯不會無限阻擋已可執行的重置。
- I2C backend 區分完整回覆與已放棄交易。最後活動後 2 秒仍未完成的 mailbox 會清除<br>App／Transfer 同步取消該回覆的待執行動作及未完成文字，不將放棄視為成功 ACK。
- 交易放棄後，明確輸入 UART0 `z/Z` 仍須通過 bus idle 與非更新中條件<br>不會自動重置，也不會沿用已取消的 ENTER 動作。
- Boot／App metadata、IRQ、Flash geometry、UART1 binary 與 I2C mailbox 格式維持各自契約。UART0 接線與操作集中於[串列 device 操作](https://released.github.io/slide_simple_renesas_isp_tool/#uart-device-operation)。

| MCU | CPU／時鐘 | Code Flash／RAM | App最大完整BIN | 尾端保護區 |
| --- | --- | --- | --- | --- |
| F13 | 32MHz／X1 4MHz | 128KiB／8KiB | 119KiB | 0x1FC00..0x1FFFF |
| F24 | 40MHz／X1 4MHz | 256KiB／24KiB | 247KiB | 0x3FC00..0x3FFFF |
| G16 | 16MHz／HOCO | 32KiB／2KiB | 23KiB | 0x07C00..0x07FFF |
| G22 | 32MHz／HOCO | 64KiB／4KiB | 54KiB | 0x0F800..0x0FFFF |

- 各工程Boot為0x0000..0x1FFF（8KiB），建置檢查至少512-byte餘裕。
- App表為0x2000..0x20FF，metadata為0x2100..0x21FF，程式從0x2200開始。
- 完整BIN含上述內容、padding及末端4-byte CRC32。
- 尾端保護與安裝方式見 [Flash尾端與debug monitor](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor)。


| MCU | 更新UART RX向量 | IICA0向量 | 1-ms timer向量 | Flash實作 |
| --- | --- | --- | --- | --- |
| F13 | 0x40 | 0x28 | 0x1E | FSL Type01，Flash busy鏈位於RAM |
| F24 | 0x40 | 0x28 | 0x2E | RFD Type02，Flash busy鏈位於RAM |
| G16 | 0x20 | 0x2C | 0x1C | RFSP Type01，Code Flash操作期間CPU停止執行 |
| G22 | 0x26 | 0x2A | 0x2E | RFD Type01，startup複製Flash driver到RAM |

- 向量值是MCU實體vector的byte address，來源為對應硬體手冊的向量表及工程iodefine.h。
- G16／G22 UART1使用SAU0 channels2／3。
- 實際pin與PIOR值由各board adapter管理。
- Flash函式的ROM儲存與RAM執行概念見 [Flash執行位置](https://released.github.io/slide_boot_loader_for_RL78/#flash-ram-execution)。


- UART速率由 `isp_transport_config.h` 宣告。
- INFO、metadata及周邊分頻需一致。
- `isp_bus_contract.h` 檢查各宣告值。
- SAU adapter依目前選定的UART source clock產生SDR， `isp_uart_timing.h` 拒絕無法表示或誤差超過2%的組合。
- UART0 Log維持獨立分頻。
- 若速率需要不同的SPS時脈來源，先調整board adapter與其source clock，再重建配對Boot／App。
- 設定檢查通過不代替實際電氣與通訊時序驗證。


<a id="guide-serial-device-2"></a>

### 編輯、產生與建置

| 輸入／來源 | 用途與編輯時機 |
| --- | --- |
| App app_image_config.h | 發行version、build、target、DEVICE_APP、update transport、version control<br>每個define附註解 |
| App app_irq_handlers.h | 實體vector與global ISR mapping<br>新增中斷時編輯 |
| App custom_func.c | hardware_init／loop 入口、業務功能、APP_LOG_TAG與counter觀察<br>[入口與產碼說明](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry) |
| 各工程 image_metadata_config.h | MCU／Flash、App起點／容量、格式、IRQ ABI、Boot identity |
| 各工程 isp_transport_config.h | UART／I2C／Xmodem的編譯契約、速率、位址、timeout |
| 各工程 boot_app_handoff.h | owner與RAM保留區、ENTER／更新完成marker |
| 工程同名 .scfg | SC適用工程的MCU、時脈、UART／IICA與腳位配置，見[SC設定與重新產生](#serial-scfg-workflow) |
| image_metadata.c/.h、image_metadata_profile.c | 中性parser與expected profile<br>不操作UART／I2C／Flash |
| 產生的INC／identity／vectors | Pre-build輸出<br>由上述C headers產生，不另行手改 |

Boot／App／Transfer 各自包含 API、設定 header 與建置工具，不依賴相鄰工程。
目錄分工見 [工程目錄與程式入口](https://released.github.io/slide_boot_loader_for_RL78/#device-project-entry)。
1. 以 CS+ 開啟所選工程的 `.mtpj`，使用工程設定的 CC-RL。
2. 選擇 `DefaultBuild`，執行 **Build／Rebuild**。
3. 在 Output 確認編譯、連結及 pre/post-build 檢查均成功。

CS+ 會自動執行既有的產表、驗證與封裝 hooks。
選用命令列入口見 [CS+ 建置與選用命令列](https://released.github.io/slide_boot_loader_for_RL78/app-development.html#device-app-build)。

- Pre-build產生完整表與metadata。
- post-build核對實際linked image、ISR返回方式、CRC、ROM／RAM範圍後產生_update.bin與app_build_report.html。
- HTML列出實際BIN的metadata bytes、IRQ、CRC與雜湊。
- 它是編譯報告，不是板上更新結果。


- F13 UART／I2C／Xmodem App 以 `.boot_info` 保留 `0xFF710..0xFF71F` 的 no-init 交接 RAM<br>owner、HANDOFF、更新完成與返回 Boot 標記不由 startup 清除。
- F13 App post-build 以實際 map 核對交接區、堆疊及一般 RAM 初始化範圍互不重疊，且堆疊至少保留 512 bytes<br>動態堆疊用量仍需依 App 工作負載驗證。各標記的生命週期與位址差異見 [RAM 交接契約](https://released.github.io/slide_boot_loader_for_RL78/porting.html#guide-porting-5)。

```mermaid
flowchart TD
    H["App C headers / MCU與ISP工程配置"] --> P["Pre-build檢查設定與產生 identity / metadata / App IRQ表"]
    S["SC適用工程：編輯 .scfg"] --> G["Generate Code：產生周邊設定"]
    G --> P
    P --> C["CS+分開編譯連結 Boot與App"]
    C --> V["核對實際映像 / 全表 / ROM與RAM範圍"]
    V -- 不符合 --> E["停止封裝 / 保留錯誤"]
    V -- 符合 --> B["封裝_update.bin / 完整CRC32 / HTML摘要"]
    B --> T["Tool離線驗證 / 與即時Device比對"]
```

- Boot持有完整實體vector。
- AA選Boot，55經App表轉送。
- App ISR為global、無vect=的interrupt pragma，並列於app_irq_handlers.h。
- 同一專案不能重複定義同名ISR。
- 分開連結的Boot／App可以同名。
- 新增IRQ亦包含C來源註冊、周邊初始化與旗標清除。
- 完整流程見 [App IRQ編輯](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership)。


<a id="guide-serial-device-3"></a>

### Metadata offset與協定配置

- 總長256bytes，core128bytes、其餘128為FF。
- 除ASCII與byte欄位外，多byte整數採little-endian。
- 下列offset相對於metadata起點0x2100。
- 例如version在0x2110，policy在0x2174。


| Offset | Bytes | 內容／來源 |
| --- | --- | --- |
| 00 | 4 | 49 53 50 00，ISP加NUL<br>不是周邊名稱 |
| 04 | 4 | 0x00038006：format6、core128、flags3 |
| 08 | 4 | 0x01010055 UART、0x01010049 I2C、0x01010058 Xmodem |
| 0C | 4 | MCU target：F13B／F24B／016B／022B |
| 10／14 | 各4 | App version／build，來自App header |
| 18 | 4 | 完整BIN實際長度，由post-build產生 |
| 1C／20／24／28／2C | 各4 | App起點／容量／Code Flash／Boot／erase bytes |
| 30／34／38／3C | 各4 | I2C為編譯Hz／7-bit address／0／0，範例100000／20h／0／0<br>UART與Xmodem皆0 |
| 40..4F／50..5B | 16／12 | MCU part／family，ASCII與NUL padding |
| 5C | 4 | 最小完整BIN516bytes |
| 60 | 4 | UPD1 policy magic |
| 64 | 4 | UART／Xmodem=04012003h，I2C=02012003h<br>policy3、32bytes、DEVICE_APP與允許transport |
| 68／6C | 各4 | MCU IRQ ABI／最低Boot版本 |
| 70 | 4 | UART／Xmodem編譯baud，範例115200<br>I2C=0 |
| 74 | 4 | version control：0任意版本、1同版／新版 |
| 78..7F／80..FF | 8／128 | 零／FF |

- 版本號採00MMmmpp，build分開回報。
- 最低Boot不是App／Boot版號相等要求。
- 只有完整驗證通過的installed App提供版本下限。
- FORCE_START只略過該交易版本排序，其他格式、identity、layout、IRQ與CRC檢查不變。


<a id="serial-scfg-workflow"></a>

<a id="guide-serial-device-4"></a>

### SC設定與重新產生

F24、G16、G22 的 UART／Xmodem／I2C Boot、App、Transfer各自帶有同名 `.scfg`。
F13使用工程內的Code Generator與board設定，沿用相同的metadata與App IRQ編輯方式。

| 配置 | SC元件 | Runtime負責 |
| --- | --- | --- |
| UART／Xmodem | UART0 Log、UART1更新、TAU0_1一毫秒tick、r_bsp時脈資料 | 有界RX queue、協定處理與傳送完成判斷 |
| I2C | UART0 Log、IICA0 Slave、TAU0_1一毫秒tick、r_bsp時脈資料 | Mailbox、STOP／NACK與回覆完成後的reset條件 |

- Xmodem與UART使用相同周邊配置。
- XMODEM-CRC128的資料處理由協定程式負責。
- 各MCU的腳位見工程README。
- G16的16MHz時脈依據[原廠器件規格](https://www.renesas.com/en/products/rl78-g16/part-details/r5f121bcana-40)。


G16 的 UART／I2C／Xmodem Boot、App、Transfer 使用相同的 16 MHz 除錯設定：

- CC-RL 的 User option bytes 為 `EEF7F9`，OCD option byte 為 `85`<br>對應 Flash `0xC0..0xC3` 的 `EE F7 F9 85`。
- Security option byte 維持停用、值留空<br>此欄位與獨立的 10-byte OCD Security ID 不同。
- CC-RL 明確設定 `C0=EE`，停用 WDT 與待機計數。SC 未配置 WDT 時產生的 IAR 專用預設 `EF` 不適用此設定<br>保留產生檔，由 linker 選項決定 CC-RL 映像。
- 其餘 option bytes 與產生的 BSP 設定核對。BSP 中標示供 IAR 使用的巨集，不會取代 CC-RL 的專案設定。
- Pre-build 核對設定<br>post-build 直接核對 linked HEX 的四個位元組，再進行封裝。App 更新 BIN 從 `0x2000` 起，不包含 Boot 的 option bytes<br>App-only 建置不改寫配對 Boot。

G16 的 option bytes 有以下限制，位元定義見 [G16 硬體手冊第 21 章](https://www.renesas.com/en/document/mah/rl78g16-users-manual-hardware)：

- `C0=EF` 的 `WDTON=0、WDSTBYON=1` 為禁止組合<br>此設定使用 `EE`。
- `C2=F9` 選擇 16 MHz，`F8` 屬禁止設定。
- OCD 的低 7 位固定為 `0000101`，啟用除錯時使用 `C3=85`。G16 不支援以 `84` 選擇 ID 認證失敗清除 Flash。

1. 在CS+開啟所選工程，進入Smart Configurator節點，開啟工程同名 `.scfg`。
2. 修改通訊設定時，同步核對配對Boot的 `isp_transport_config.h`，以及Boot／App／Transfer各自的SC設定。
- UART1 baud與編譯契約一致。
- UART0保留獨立Log設定。

3. I2C契約與Tool使用7-bit位址。SC的address欄位對應SVA暫存器值：`SVA = 7-bit address << 1`。
- 例如7-bit `0x20` 對應SVA `0x40`，SC十進位輸入值為 `64`。
- 7-bit `0x42` 對應SVA `0x84`，十進位值為 `132`。

4. 在 SC 執行 **Generate Code**，再於 CS+ 執行 **Rebuild**。
5. 核對建置輸出的 `PASS SC MCU/pins/clocks/serial/timer and actual generated registers`。
   App建置完成後，再開啟 `DefaultBuild/app_build_report.html` 檢查實際BIN的metadata與IRQ內容。

- Pre-build會對照 `.scfg`、實際 `src/smc_gen` 產物與C header契約， 將核對過的時脈、UART0分頻、timer及IICA timing輸出至工程自己的 `sc_peripheral_config.generated.h`，供runtime初始化使用。
- 此header是產物，不另行編輯。
- 修改設定後，透過SC重新產生及Rebuild更新。


- 若出現 `SC consistency` 或 `Regenerate SC`，建置會在產表與封裝前停止。
- 訊息會指出MCU、腳位、時脈、速率、位址或尚未更新的產物。
- 調整對應輸入後再產生。
- 目前board adapter固定管理所列的clock與pin路由。
- 若改用其他腳位或clock來源，也需修改adapter及其檢查條件。


- 工程保留自己的startup與IRQ入口。
- SC的周邊設定透過上述header接入。
- UART／IICA預設callback ISR不另外加入連結，App也不產生第二套實體vector。
- App新增中斷仍由[App IRQ編輯流程](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership)處理。
- SC重新產生與建置檢查不代表已完成板上通訊、動態stack或Flash操作驗證。


<!-- SERIAL_WIRE_REFERENCE_BEGIN -->
<a id="guide-serial-device-5"></a>

### Framed control與INFO

| Frame byte | Bytes | 意義 |
| --- | --- | --- |
| 0..1 | 2 | 49 53 marker |
| 2／3 | 各1 | framing version1／request0或response1 |
| 4..5 | 2 | sequence LE16，1..65535 |
| 6／7 | 各1 | command／status，request status0 |
| 8..9 | 2 | payload長度LE16，0..96 |
| 10.. | 0..96 | payload |
| payload之後 | 4 | header與payload的CRC32，LE32 |

- CRC32/ISO-HDLC：reflected polynomial EDB88320，initial／final XOR FFFFFFFF。
- 123456789=CBF43926。
- Frame最長110bytes。
- UART partial frame200ms逾時。
- 相同sequence僅允許完全相同request重播。


| Command | 作用 |
| --- | --- |
| 01 INFO | 88-byte live contract／mode／MCU／geometry／installed App／capabilities |
| 02 ENTER | 回覆完成後reset到Boot<br>Boot直接ACK |
| 03 METADATA | LE16 offset加4..64bytes，依序stage256，不擦Flash |
| 04 START／0E FORCE_START | LE32完整size加LE32末端CRC<br>先驗證metadata與policy |
| 05 WRITE／06 END | UART／I2C：ordered64-byte write與完整映像驗證<br>Xmodem Boot拒絕，改由raw block／EOT處理 |
| 07 ABORT | 清session／staging，不復原已擦寫內容 |
| 08 READ_METADATA／09 VERIFY | 有效App metadata讀回／Boot唯讀重算完整映像 |
| 20 PING／21 ECHO | App／Transfer回傳0..96bytes |
| 22 STATS／23 CLEAR_STATS | App／Transfer四個LE32：requests、replays、errors、written |
| 24 STREAM_TEST | Xmodem App／Transfer宣告size1..65536與CRC32，轉到RAM診斷sink |
| 25 DIAGNOSTICS | 宣告能力的UART／Xmodem App／Transfer，回覆唯讀24-byte UART快照 |

以下 offset 以 INFO payload byte 0 為基準，多 byte 整數使用 little-endian。

#### INFO payload：88 bytes

| Offset | Bytes | 欄位與意義 |
| --- | --- | --- |
| 00 | 1 | contract：UART＝1、I2C＝2、Xmodem＝3 |
| 01 | 1 | mode：Boot＝0、App＝1、Transfer＝2 |
| 02 | 1 | transport：I2C＝02、UART／Xmodem＝04 |
| 03 | 1 | max-write：UART／I2C＝64、Xmodem＝128 |
| 04..05 | 2 | MCU target ID |
| 06／07 | 各1 | installed App valid／更新 active |
| 08..0B | 4 | App 起點 |
| 0C..0F | 4 | App 完整 BIN 容量 |
| 10..13 | 4 | Code Flash bytes |
| 14..17 | 4 | Boot 保留 bytes |
| 18..1B | 4 | Flash erase bytes |
| 1C..1F／20..23 | 各4 | Boot version／build |
| 24..27 | 4 | 編譯 bus rate：UART baud 或 I2C Hz |
| 28..2B／2C..2F／30..33 | 各4 | installed App version／build／完整 BIN size |
| 34／35 | 各1 | installed version-control policy／App ready |
| 36..37 | 2 | capabilities bitmap |
| 38..47 | 16 | part ASCII，NUL padding |
| 48..53 | 12 | family ASCII，NUL padding |
| 54..57 | 4 | IRQ ABI |

- Boot能力0F、App3C、Transfer10。
- Transfer不回報installed App／Boot分區與IRQ ABI，其對應值為零。
- 提供UART診斷callback的App／Transfer另加能力bit6（0x40）。
- Boot不加此位元。


#### 更新命令 payload

| Command | Payload offset | Bytes | 意義 |
| --- | --- | --- | --- |
| 03 METADATA | 00..01 | 2 | Metadata offset，4-byte 對齊 |
| 03 METADATA | 02.. | 4..64 | Metadata bytes<br>每段為4的倍數，依序涵蓋256 bytes |
| 04 START／0E FORCE_START | 00..03 | 4 | 完整 BIN bytes，包含向量、Metadata、padding 與末端 CRC |
| 04 START／0E FORCE_START | 04..07 | 4 | BIN 末端保存的 CRC32 值 |
| 05 WRITE | 00..03 | 4 | 從 BIN 起點計算的 offset |
| 05 WRITE | 04.. | 4..64 | UART／I2C 本次寫入 bytes<br>非末塊64 bytes，末塊使用實際剩餘長度 |
| 06 END／07 ABORT／09 VERIFY | 無 | 0 | END 完整驗證、ABORT 清交易、VERIFY 唯讀驗證 |
| 08 READ_METADATA | 00..01／02 | 2／1 | Metadata offset／要求 bytes<br>須為有效 installed App |
| 24 STREAM_TEST | 00..03／04..07 | 各4 | Xmodem App／Transfer 的 useful size／CRC32 |

- 成功回覆保留 request 的 sequence 與 command，type＝response、status＝00。
- 有資料時依命令附 payload。
- 可解碼但被拒絕的命令回覆錯誤 status 與空 payload。


<a id="serial-status-codes"></a>

#### Status 與錯誤處理

| Status | 名稱 | 作用與核對方向 |
| --- | --- | --- |
| 00 | OK | 此命令已接受<br>更新完成仍需 END／EOT 驗證及 App 確認 |
| 01 | BAD_COMMAND | 命令不屬於目前角色、協定或能力 |
| 02 | BAD_SIZE | payload、offset 對齊或資料區塊長度不符合條件 |
| 03 | BAD_STATE | 尚未完成 Metadata staging、未 START 或目前狀態不接受命令 |
| 04 | BAD_SEQUENCE | 命令 sequence／重播內容或 Metadata／BIN offset 不符合順序 |
| 05 | BAD_METADATA | MCU、介面、配置、size、IRQ 或映像契約不符合 |
| 06 | BAD_VERSION | 有效 installed App 啟用版控，且 incoming version 較低 |
| 07 | FLASH_ERROR | 實際擦除或寫入 API 失敗 |
| 08 | CRC_ERROR | 完整映像或 VERIFY 檢查未通過 |

無法形成有效 frame 的資料不執行命令，也不保證有 status 回覆。
Status 名稱與值來自工程內 `hal/isp/isp_protocol.h`，命令條件由 `isp_device.c` 核對。

#### 各介面 Bootloader 與協定格式

| 介面 | Boot 流程 | Protocol Format |
| --- | --- | --- |
| UART | [接收、中斷與更新](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) | [UART frame 與診斷](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-protocol) |
| I2C | [Slave mailbox 與更新](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) | [I2C request／reply window](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) |
| Xmodem | [Control／raw block 與完成](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) | [XMODEM-CRC128](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) |

<!-- SERIAL_WIRE_REFERENCE_END -->

<a id="guide-serial-device-9"></a>

### 驗證範圍

- 共用驅動修正須分別檢查 MCU、介面與 Boot／App／Transfer 的適用範圍。
- 來源同步、目標建置、更新 BIN 與容量測試 BIN 是不同產物。
- 同步來源後，既有 BIN 仍保有原本的執行內容。


- F13、F24、G16、G22 的 I2C 工程各自編譯本地 driver<br>Boot 與 App 都需納入修正評估。
- App-only 建置保留配對 Boot<br>Boot 更新另依安裝流程處理。
- App 重建後重新產生容量測試 BIN，核對來源雜湊、CRC、長度與保護區<br>Tool 重新載入該檔案。
- 其他介面及 RH850 依實際 driver／IRQ／timer 判斷，不直接套用 RL78 暫存器對策。

操作與容量測試順序見[Tool I2C 流程](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#i2c-test-bin-sequence)。

- F24 I2C 一般更新已涵蓋原始 App 與 8／24／56／120／247 KiB 映像： END 成功、App ready 與全部 installed metadata 相符，UART0 也有重啟後持續運作紀錄。
- 環境、分階段耗時及限制集中於[F24 I2C 更新量測](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-i2c-update-measurements)。
- 此結果不延伸為其他 MCU／介面、冷啟動、斷電恢復或原始異常根因的驗證。


- 離線檢查包含實際App BIN、production PC client、C engine、transport loop／receiver、四系列IICA register模型，以及CS+ linked metadata／vector／ROM／RAM guards。
- App-only建置會比對Boot來源與產物雜湊，確認未被改寫。
- 這些檢查不代替實板電氣、Flash timing、中斷、動態stack、重啟與斷電測試。
- F24 Xmodem 的 Transfer 與原始 App／8..247 KiB 更新有獨立實板紀錄。
- 完整映像 CRC、重啟後 APP_READY 與 installed metadata 均相符，UART0 trace 及 counter 可互相核對。
- Transfer 的累積 RX errors=44 與先前連線錯誤另列限制。
- 其餘型號、z/Z 人工重置、冷啟動與斷電恢復不由本批資料推定。
- 見 [F24 Xmodem 量測與限制](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-xmodem-update-measurements)。


- F24 Xmodem 的原始 App 與 8..247 KiB 映像已有 EOT／END CRC、APP_READY、全部 installed metadata 及 UART0 重啟與持續 counter 的對照資料。
- 獨立 Transfer 有 framed trace，但累積 RX errors=44 保留。
- 實測條件與限制見 [F24 Xmodem 量測](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-xmodem-update-measurements)。
- 不延伸為其他 MCU、z/Z 人工重置、冷啟動或斷電恢復的實板證據。


- F13 的 UART ISP 與 Xmodem 各有獨立的接線、更新步驟及 Boot／App 流程。
- [UART ISP 量測](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f13-uart-update-measurements)與 [Xmodem 量測](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f13-xmodem-update-measurements)包含原始 App、24／56／119 KiB 的更新結果及 UART0 輸出條件。
- Transfer 的累積 RX 錯誤與更新後 App 快照分別呈現。
- 冷啟動、斷電恢復與人工 z/Z 操作不由這批更新資料推定。


<a id="g16-boot-console-security"></a>

### G16 Boot 診斷與下載認證

- UART／Xmodem Boot 保留診斷程式，Board 初始化後、App 檢查前設定靜默<br>執行期間沒有 UART0 `0`／`1` log 控制入口。App／Transfer 的 UART0 console 與 Boot 分開。
- G16 的 on-chip debug Security ID 位於 `0xC4..0xCD`，長度 10 bytes<br>範例的 linker 與 CS+ debugger ID 均為 `00000000000000000000`。建置檢查連結輸出及分割後 Boot HEX 的實際 ID，避免未設定區域被填成全 FF。
- OCD `0xC3=0x85` 保持啟用<br>G16 的認證失敗不會自動清除 Flash。此 ID 與 Flash programmer 的 serial programming security ID 是不同設定。[G16 硬體手冊](https://www.renesas.com/en/document/mah/rl78g16-users-manual-hardware)

- G16 的設定與量測依介面查閱：[I2C](experiments.html#g16-i2c-update-measurements)／[UART](experiments.html#g16-uart-update-measurements)／[Xmodem](experiments.html#g16-xmodem-update-measurements)。
- 各表分別列出正常更新與獨立 Transfer 的證據範圍。
- 冷啟動等結果不由正常更新推定。


<!-- SERIAL_DEVICE_GUIDE_END -->

---

[上一主題：App Metadata 與 IRQ](app-development.html) · [指南入口](index.html) · [下一主題：Boot／App 移植與 Flash](porting.html)
