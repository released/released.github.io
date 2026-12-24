[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

<a id="article_top"></a>

# 自訂協定的 Flash 與 IDE 教學

沿用自訂 Host 與協定，建立獨立 Boot／App 工程。

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE 設定與特殊檔案操作](ide-settings.html)
<!-- TASK_AID_END -->

<!-- FLASH_WORKSHOP_DOWNLOADS_BEGIN -->
[PDF（繁體中文）](FLASH_LIBRARY_WORKSHOP_RL78_zh-Hant.pdf) · [PDF（English）](FLASH_LIBRARY_WORKSHOP_RL78_en.pdf)
<!-- FLASH_WORKSHOP_DOWNLOADS_END -->

<!-- FLASH_LIBRARY_WORKSHOP_BEGIN -->
<a id="flash-library-workshop"></a>

## 自訂協定：Flash library 與 IDE 實作路徑

本路徑適用已有自訂 Host 與量產通訊協定，只需要建立 Renesas Boot／App、導入 Flash library 及安排交接的工程。

- 不需要本套範例的 Metadata、ISP Tool、INFO、ENTER 或更新封包。
- 保留的是 CPU startup、Flash 驅動、RAM 執行、中斷與交接所需的平台機制。
- 下列位址沿用目前串列範例的保守分區。空出的 Metadata／descriptor 區可填 `0xFF`，不把那些欄位當作啟動條件。
- 這是新建工程的操作與設計範例。現有範例的板端結果不代表新工程、自訂協定或新分區也已完成板端驗收。

### 閱讀順序與交付物

1. 先完成本節的共同流程，再選型號詳細頁的 IDE、library 與交接步驟。
2. 建立獨立 `Boot` 與 `App` 工程，以及共同的 `boot_layout.h`。
3. 完成 Flash 與交接後，才接入自訂協定 adapter。
4. 產出 Boot 安裝 HEX／MOT／ELF、App 安裝映像及固定範圍 raw BIN。
5. 依共同驗收順序，在自己的板卡與 Host 驗證。

### 共同步驟 1：固定記憶體契約

以下範圍使用半開區間：起點包含、終點不包含。`APP_LIMIT` 之後與 `APP_BASE` 之前都不可被更新擦寫。

| 型號 | `APP_BASE` | `APP_LIMIT` | erase／program 單位 | 教學 App 入口／向量 |
| --- | --- | --- | --- | --- |
| F13 | `0x02000` | `0x1FC00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| F24 | `0x02000` | `0x3FC00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G16 | `0x02000` | `0x07C00` | `1024`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| G22 | `0x02000` | `0x0F800` | `2048`／`4` 位元組 | entry `0x02000`<br>software IRQ slots `APP_BASE + 2 * vector` |
| RH850/F1KM-S1 | `0x10000` | `0x100000` | App `32768`／`256` 位元組 | entry `0x10000`<br>EBASE `0x10200`<br>INTBP `0x10400` |
| RA6M3 | `0x10000` | `0x1F8000` | App `32768`／`128` 位元組 | vectors `0x10400`<br>code `0x10600` |

1. 將所選列的 `APP_BASE`、`APP_LIMIT`、erase／program 單位寫入 `boot_layout.h`。Boot 與 App 都包含此檔。
2. 在 linker 設定相同位址與長度。原始碼常數不會自動移動 linker section。
3. 保留型號步驟指定的 IRQ、library 與交接 RAM。兩份 startup 都不能清除交接區。
4. 檢查 map：Boot 的最高載入位址小於 `APP_BASE`，App 的最低／最高載入位址都在自己的範圍。
5. 若更改分區，先完成[分區修改與限制](flash-partition.html#boot-partition-resize)，再繼續本流程。

### 共同步驟 2：建立不依賴範例協定的工程

1. 依型號步驟建立兩個 IDE 工程，選相同 MCU、compiler、clock 與板卡。
2. 先讓兩份一般工程分別完成 GPIO、timer 與獨立 Log。ISR 只計數／舉旗標，工作放在前景迴圈。
3. 將 App 搬到表列的位址，再加入型號步驟指定的 startup／IRQ／handoff 機制。先用 programmer 同時安裝 Boot 與 App，證明交接正常。
4. 將 Flash library 與 adapter 加入 Boot。一般 App 只加入返回要求與 reset，不需要帶入整份 Flash library。
5. 不加入範例的 `hal/isp` parser、`image_metadata.c`、`image_metadata_profile.c` 或產生 update BIN 的 pre/post-build。
6. Flash adapter 中若包含 `user_def.h` 或 image header，將其 geometry 依賴改為 `boot_layout.h` 的同值常數。保留範圍檢查與原廠型別。
7. 不移除 IDE 正常需要的 vendor startup、section copy、option 位元組、BSP 或 Flash library source。重新產生周邊後核對只有一份 vector／callback 實作。

### 共同步驟 3：固定長度 raw BIN 與啟動判斷

本教學提供一種不含範例 Metadata 的具體配置：整個 App 範圍填滿，最後四個 位元組 存放 little-endian CRC32。既有產品可由自己的完整性格式取代這個配置。

1. 將 App linker 的可用結束位址設為 `APP_LIMIT - 4`，保留尾端 checksum。
2. 從 App HEX／MOT／ELF 取出 `[APP_BASE, APP_LIMIT - 4)` 的位址資料。未使用的洞填 `0xFF`，不得用整個 programmer 檔當作 raw 位元組。
3. CRC32 使用 reflected polynomial `0xEDB88320`、initial `0xFFFFFFFF`、final XOR `0xFFFFFFFF`，範圍不含最後四個 位元組。
4. 在 BIN 尾端附加這個 checksum，總長度必須剛好等於 `APP_LIMIT - APP_BASE`。Host 與 Boot 都驗證相同範圍。
5. 供 programmer 首次安裝的 App HEX／MOT 也要在 `APP_LIMIT - 4` 放入同一個 checksum。僅安裝沒有此 footer 的一般 App 輸出，會被此教學 Boot 的啟動檢查拒絕。
6. Boot 上電先檢查入口／向量合法，再用 Flash 內容重算 checksum。全空白、錯誤入口或 checksum 不符都停留 Boot。
7. 新更新先擦除 App 第一個 block，使舊入口失效，再依序完成其餘擦寫。所有頁面與整體 checksum 正確才允許啟動。

這種單一 App 區配置提供更新失敗後回到 Boot 的恢復能力，不提供舊 App 回滾或密碼學驗證。CRC 也不等於韌體來源認證。

### 共同步驟 4：接入自訂協定的唯一邊界

自訂協定 adapter 負責下列四種事件。事件名稱是教學中的軟體邊界，不是要求修改既有 wire command。

| 事件 | Boot 的完整平台動作 | 回覆時機 |
| --- | --- | --- |
| begin | 檢查更新長度及目標範圍<br>初始化 library<br>拒絕忙碌或錯配狀態 | 尚未擦寫時可拒絕<br>成功後才接受資料 |
| data | 將資料放入 RAM buffer<br>先擦除該 block，再寫入完整 program 單位<br>readback 比較 | 寫入及 readback 完成後 |
| finish | 補齊最後 program 單位<br>核對全部長度與 Flash checksum<br>回到 read mode | 全部檢查完成後 |
| return | App 先結束資料收送及回覆<br>記錄一次性 Boot request，再 reset | 完整回覆離開周邊後才 reset |

- 每次呼叫先檢查 `address >= APP_BASE`、`length <= APP_LIMIT - address` 與 alignment，先檢查 address 上限再做減法，避免整數溢位。
- buffer 的生命週期涵蓋整個 library 呼叫。尾頁先填 `0xFF`，每個實體 program 單位只寫一次。
- Flash busy 時的收包／回覆策略依型號步驟處理。不能假定原本在其他平台可連續 streaming 的協定，在此平台也不會丟資料。
- library 回傳失敗、取消或逾時後不自動重複 erase／write。保留原始狀態，確認 read mode 與實際範圍後，由既有協定決定恢復。

### 共同步驟 5：App 自己使用 Flash 時

一般韌體更新由 Boot 寫 App。若 App 另需儲存參數，不能直接把 Boot 的 App 擦除 API 用來寫目前正在執行的程式區。

1. 在自己的 linker 契約另保留完整 erase block，從 App 可用容量扣除。
2. 優先依器件能力選擇 Data Flash。Code Flash 與 Data Flash API、單位、BGO 與讀取限制不同。
3. 若使用 Code Flash，依本型號相同的 RAM／IRQ／busy 規則建立另一個限定範圍 adapter，禁止擦除執行中的 App 與 Boot。
4. 同一時間只能有一個 Flash owner。先完成參數寫入或更新，再交接 library。不能從 ISR 或兩個 task 同時呼叫。

### 驗收與失敗時的檢查順序

1. 在 IDE 的 map 檢查分區、startup、RAM copy、stack、交接 RAM 及 IRQ，先不要執行 Flash。
2. 用 programmer 安裝 Boot＋App，關閉 debug session，斷電重啟。確認真正由 Boot 進入 App，以及 timer／資料／Log 中斷均正確。
3. 用自己的 Host 只送 discovery／狀態與 return，確認 App 完整回覆後回到 Boot。沒有 return 服務時，以硬體 recovery 條件進入 Boot。
4. 先在 App 最後一個允許 block 測試 erase、blank check、單頁 program 與 readback，不使用 Boot 或 option 區做測試。
5. 更新小映像，再更新最大映像。比對 Host 原資料、Flash readback 與完整 checksum，不能只看收到 ACK。
6. 在更新中斷電／取消後，上電應停在 Boot。測試第一／最後頁、錯位址、超限、重複頁、缺頁及錯 checksum。
7. library 初始化失敗先核對 MCU、clock、voltage、library Type 與工作 RAM。擦寫後無法執行先核對 read mode、向量、stack、入口與實際下載檔。

若使用 CS+ Debug 安裝 RL78，保留表列尾端區域給 debug monitor。需要使用尾端容量時，依分區章節改用 RFP 的正式安裝路徑，不能只拔掉 debugger。

<a id="flash-csplus"></a>

### RL78：在 CS+ 建立兩個工程

1. 以 `File → New → Create New Project` 建立獨立 Boot 與 App，選 `RL78`、`CC-RL`，器件使用所選型號步驟中的完整 part number。
2. 在 Project Tree 選 compiler，於 Property 的 compile／link 設定加入本工程的 include 目錄、library 與 section。使用本機 IDE 的對應語言標籤即可。
3. F13 使用 Code Generator。F24、G16、G22 使用自己的 Smart Configurator 設定 clock、timer 與所需資料周邊，生成後加入產生碼。
4. 在檔案群組以 `Add → Add Files` 加入型號詳細頁列出的 library、adapter、startup 與向量檔。排除重複 startup／vector 及另一工程的 source。
5. 在 linker 的 section start 設定 Boot 及 App 位址，在 ROM-to-RAM 設定資料／程式複製配對。map 必須能對應每個執行區與儲存區。
6. 兩份工程都保留器件正確的 option 位元組／security ID。App 安裝／更新範圍不包含 Boot 的低位址 option 區。
7. 以 `Build → Rebuild Project` 重建所選工程，核對輸出目錄、map、HEX 與時間。燒錄配置指定這份絕對輸出路徑，不以最後開啟的 debug session 猜測工程。

<a id="flash-rl78-handoff"></a>

### RL78：共用 IRQ 與返回安排

1. Boot 保有硬體 reset／normal vector。App 不再於硬體 vector 位址產生第二份表。
2. 保留所選工程的 `*_boot_vectors.asm`、App `app_irq_table.inc`、`app_irq_config.h` 與 `app_irq_handlers.h`。每個向量使用四 位元組 的 `BR !!handler` slot。

自訂格式的 App 只保留 IRQ wrapper，不沿用 Metadata 的 assembly emission：

- F13／G16／G22 的 `ftable_RL78_*.asm` 保留 `app_irq_table.inc`，移除 `.appmeta .CSEG AT APP_MANIFEST_TABLE` 起的 Metadata 資料區。`ftable.inc` 只保留向量需要的 `FLASH_TABLE .EQU 0x2000`。
- F24 的 Metadata 位於 `ftable.inc`，移除其 `.appmeta` 資料區。`ftable_RL78_F24.asm` 仍包含 `app_irq_table.inc`，linker 將 `.app_vectors` 放在 `0x02000`。
- 不執行原範例的完整映像生成 hook，避免下次建置又補回 Metadata。向量 slot 本身仍須完整，不能連同 table 一起移除。
3. App 表的 reset slot 位於 `APP_BASE`，normal vector slot 位於 `APP_BASE + 2 * vector`。例如 G16 timer vector `0x1C` 對應 `0x2038`。
4. 新增 ISR 時改 App handler mapping，生成完整表並檢查 map／反組譯有正確 branch／RETI。未使用的向量也保留 default ISR。
5. Boot 驗證 raw image 後先停資料與 timer、DI、寫入 handoff signature 及 App owner `0x55`，最後以所選 assembly 的 `Device_Jump()` branch 到 `APP_BASE`。
6. App 從自己的 reset slot 進 startup，重新建立 stack、data／BSS 與周邊。不能直接呼叫 `main()` 跳過 startup。
7. App 收到自訂 return 事件後，在前景等完整回覆完成及 Flash idle，再於交接區 `+12` 寫 `0xAA55AA55`，執行所選工程的 `IspBoardReset()`。
8. Boot startup 先保存這個要求，消費後清除，並將 IRQ owner 設為 Boot `0xAA`。要求有效時停留 Boot，不能因 App checksum 正確就立即跳回 App。

完成前述停止周邊、handoff 與 owner 寫入後，最小 CC-RL branch helper 如下。將此 assembly 檔加入 Boot，且只保留一個 `_Device_Jump` 定義。

```asm
.PUBLIC _Device_Jump
.SECTION .text, TEXT
_Device_Jump:
    DI
    BR !!0x02000
```

F24 現有 helper 已包含停止周邊與 handoff，沿用時不另加第二份。其他工程若只有 C 的 extern 宣告而沒有 assembly body，必須補入上面的定義，並在 map 核對解析到本工程。

- 這些 RAM owner／request 是本機 startup／IRQ 契約，與 wire protocol 或範例 Metadata 格式無關。
- 可替換此契約，但 Boot／App、startup 與 vector dispatcher 必須成套修改。



<!-- TASK_AID_BEGIN -->
### 依型號進入實作

- [RL78/F13](flash-library-f13.html#flash-only-f13)
- [RL78/F24](flash-library-f24.html#flash-only-f24)
- [RL78/G16](flash-library-g16.html#flash-only-g16)
- [RL78/G22](flash-library-g22.html#flash-only-g22)
<!-- TASK_AID_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
