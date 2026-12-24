[知識庫首頁](https://released.github.io/) · [RL78 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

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

## 調整 Boot Flash 分區

- 以下參數以 UART 參考工程命名。
- 其他介面將後續步驟的工程名稱換成[所選的 Boot／App 配對](project-integration.html#profile-porting-paths)<br>生成器與 IRQ 使用該介面表列的設定。

Boot 預留量是分區上限，實際占用量由 linker map 決定。變更分區會同時影響 App 起點、向量轉送、Metadata、擦寫保護與映像封裝，不能只改一個長度。

- 以下主範例使用 G22 UART Boot／App：現行 8 KiB，改為 16／32 KiB。
- 兩個新分區是移植設計範例，尚未代表已通過編譯或實板驗證。
- F13／F24／G16 使用相同檢查流程，容量依實際型號計算。
- Basic 範例的固定分區、手動 table 與校驗流程有自己的設定，不直接套用本節 ISP Metadata 工程的檔名或數值。

### 檔案與設定位置

路徑相對於所選 `RL78_G22_ISP_Boot_loader_UART` 與其 `_app` 工程。每個介面的 Boot／App 都要保持一致，各自生成自己的產物。

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`、`IMAGE_APPLICATION_CAPACITY`、`IMAGE_RESERVED_SIZE`<br>實體 Flash 與 erase size 依 MCU 保持正確 |
| `generate_irq_contract.ps1` | F13／G16／G22 配對 | 現行固定 `0x2000` 的 IRQ ABI 檢查<br>dispatcher 的 App table 基底及各 Boot ISR 比較位址 |
| App `.mtpj` 的 `LinkOptionStart-0` | App | 程式區由 App 起點加 `0x200` 開始<br>同步 HEX 分割輸出範圍 |
| `ftable.inc`、`app_metadata.generated.asm` 及 Boot vector ASM | 產生檔 | 由設定重新生成<br>不手動修改後等待下一次 build 覆寫 |
| `generate_update_image.ps1`、`generate_test_bins.ps1` | App | 輸入 HEX／輸出名稱、容量、Boot 保護路徑與 CRC32<br>不得將舊 App BIN 改 padding 後當成新分區映像 |
| `verify_boot_budget.ps1`、`post_build.ps1` | Boot／App | 新 Boot 上限及至少 512-byte spare<br>維持 ROM／RAM 與封裝檢查 |
| `hal/device/user_def.h`、`hal/flash/device_flash.c` | Boot | 核對 `APP_FLASH_START`／`FLASH_UPDATE_MAX_SIZE` 來源<br>保留本 MCU 的 library、擦除單位及尾端保護 |
| F24：`tools/prepare_projects.ps1`、`device_common.ps1`、`package_images.ps1` | F24 配對 | F24 使用這組 owner 產生 table／metadata／映像<br>同步固定 8-KiB guard、dispatcher 與輸出範圍 |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | 核對 IRQ ABI 是否仍被辨識<br>BIN 與 live Boot 必須採相同分區 |

F13／F24 CAN、CAN FD 的同名工具內容可能與 UART 工程不同。以所選 `.mtpj` 的 pre/post-build 命令確認 owner，不跨工程套用生成檔。

<a id="boot-partition-g22"></a>

### 兩種分區範例

- G22 此例為 64-KiB Code Flash，保護最後完整 2-KiB erase block：`0xF800–0xFFFF`。
- App 容量為保護區起點減去 App 起點，包含向量、Metadata、程式、填充與最後四個 CRC32 bytes。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0000–0x3FFF` | `0x0000–0x7FFF` |
| App 起點／`IMAGE_RESERVED_SIZE` | `0x4000` | `0x8000` |
| `IMAGE_APPLICATION_CAPACITY` | `0xB800`，47,104 bytes／46 KiB | `0x7800`，30,720 bytes／30 KiB |
| Metadata／程式區起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| Boot 最高使用位址 guard | `< 0x3E00`，保留 512 bytes | `< 0x7E00`，保留 512 bytes |
| 建議安裝 HEX 範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |

16 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x04000UL)
#define IMAGE_APPLICATION_CAPACITY (0x0B800UL)
#define IMAGE_RESERVED_SIZE (0x04000UL)
```

32 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x08000UL)
#define IMAGE_APPLICATION_CAPACITY (0x07800UL)
#define IMAGE_RESERVED_SIZE (0x08000UL)
```

G22 的 `IMAGE_ERASE_BLOCK_SIZE` 仍為 `0x800`。Boot 的 `IMAGE_RESERVED_SIZE` 與 Flash 尾端保護量是不同概念，不能把兩者混用。

| 現行 UART 範例 | Code Flash／尾端保護 | 16-KiB Boot 的 App 容量 | 32-KiB Boot 的 App 容量 |
| --- | --- | --- | --- |
| F13 | 128 KiB／1 KiB | 111 KiB | 95 KiB |
| F24 | 256 KiB／1 KiB | 239 KiB | 223 KiB |
| G16 | 32 KiB／1 KiB | 15 KiB | 無有效 App 空間，不適用 |
| G22 | 64 KiB／2 KiB | 46 KiB | 30 KiB |

表格只是區域算術，不保證目前 Boot／App 可以放入新容量。G16 若需要第二個有效範例，可使用 12-KiB Boot：App 起點 `0x3000`、容量 `0x4C00`／19 KiB，Metadata `0x3100`、程式 `0x3200`。

### IDE 修改、重建與安裝流程

1. 保留原配對與恢復映像。由同一 MCU／介面建立移植配對，確認新的 App 完整容量足夠，Boot 實際占用另保留至少 512 bytes。
2. 同步兩邊的三個分區巨集。維持 `App+0x100` 的完整 256-byte Metadata、`App+0x200` 的程式起點及 MCU 的尾端完整 erase block。
3. 更新 IRQ 產生器中固定 App 在 `0x2000` 的限制，使其驗證選定的新分區。同步 dispatcher 的所有絕對比較位址，不直接刪除檢查。例：G22 UART 的 `0x204C` 隨兩個範例改為 `0x404C`／`0x804C`。
4. 在 CS+ 的 linker 設定搬移 App 程式區及分割輸出範圍。由生成器更新 table／metadata／vector，核對跳轉目標與 startup，不手改生成檔。
5. 同步 Boot budget guard、封裝器、HEX 名稱、配對 Boot 保護清單及 test BIN 上限。若原腳本仍只接受 8-KiB Boot，先修改對應的範圍契約，保留 spare、RAM、CRC 與 IRQ 檢查。
6. 在 CS+ 分別 Rebuild 所選 Boot、App。核對 map、向量反組譯、HEX 位址、metadata 起點／容量及 App BIN CRC32。App-only build 必須保留已建立的新 Boot。
7. 以適用燒錄器重新安裝新 Boot，再由 Tool Discover 確認分區。新 Boot 只接受相容的新 App BIN，原先 `0x2000` 的 App 不能直接沿用。

若改變 IRQ table 結構、offset 或 dispatcher 語意，需重新定義並支援相應 ABI。單改 ABI 常數不會自動生成新向量，也不能跳過 Tool 的已知 ABI 檢查。

<!-- MODEL_PARTITION_EXAMPLES_BEGIN -->
<a id="boot-partition-f13"></a>

### RL78/F13：逐步修改範例

配對工程為 `RL78_F13_ISP_Boot_loader_UART` 與 `RL78_F13_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App 起點／Boot 預留量 | `0x4000` | `0x8000` |
| App 完整容量 | `0x1BC00`，113,664 bytes／111 KiB | `0x17C00`，97,280 bytes／95 KiB |
| Metadata／程式起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR 比較位址 | `0x4080` | `0x8080` |
| 最高使用位址 guard | `< 0x3E00` | `< 0x7E00` |
| Boot 安裝檔範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX 分割範圍 | `0x4000–0x1FBFF` | `0x8000–0x1FBFF` |

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x1BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x17C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `generate_irq_contract.ps1` | 固定 `0x2000` 的判斷改為驗證所選新起點<br>UART 比較位址與 timer 比較式都指向新 table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_F13.asm` | `.mtpj` 的程式區搬到表中位置<br>table／metadata 由 pre-build 生成，不能只手改 `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Boot 上限改為新起點減 512 bytes<br>封裝輸入 HEX、Boot 名稱／保護路徑及 App 上限同步修改 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_F13_ISP_Boot_loader_UART.mtpj` 與 `RL78_F13_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x1FC00–0x1FFFF`，不納入 App 可寫容量。

<a id="boot-partition-f24"></a>

### RL78/F24：逐步修改範例

配對工程為 `RL78_F24_ISP_Boot_loader_UART` 與 `RL78_F24_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 16 KiB | Boot 32 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x3FFF` | `0x0–0x7FFF` |
| App 起點／Boot 預留量 | `0x4000` | `0x8000` |
| App 完整容量 | `0x3BC00`，244,736 bytes／239 KiB | `0x37C00`，228,352 bytes／223 KiB |
| Metadata／程式起點 | `0x4100`／`0x4200` | `0x8100`／`0x8200` |
| UART ISR 比較位址 | `0x4080` | `0x8080` |
| 最高使用位址 guard | `< 0x3E00` | `< 0x7E00` |
| Boot 安裝檔範圍名稱 | `boot0000_3FFF.hex` | `boot0000_7FFF.hex` |
| App HEX 分割範圍 | `0x4000–0x3FBFF` | `0x8000–0x3FBFF` |

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3BC00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

#### 32 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x8000UL)
#define IMAGE_APPLICATION_CAPACITY (0x37C00UL)
#define IMAGE_RESERVED_SIZE (0x8000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `tools/prepare_projects.ps1` | 核對 dispatcher 使用新的 table 基底<br>UART 比較值從 `0x2080` 改為表中的新值 |
| 兩邊 `tools/package_images.ps1` | `Test-DeviceBoot` 的固定 `8192` 分區判斷同步新起點<br>保留 `$start-512`、RAM／IRQ 檢查及真實映像驗證 |
| App `.mtpj`、`tools/device_common.ps1` | `.app_vectors` 位於 App 起點，程式區位於 App+0x200<br>由本機 header 重新生成 metadata／table，核對保存的 linker 設定 |
| `tools/package_images.ps1`、`generate_test_bins.ps1` | 更新 `boot0000_1FFF.hex` 名稱與其配對保護引用<br>App 輸出範圍及 test BIN 使用新的容量 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_F24_ISP_Boot_loader_UART.mtpj` 與 `RL78_F24_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x3FC00–0x3FFFF`，不納入 App 可寫容量。

<a id="boot-partition-g16"></a>

### RL78/G16：逐步修改範例

配對工程為 `RL78_G16_ISP_Boot_loader_UART` 與 `RL78_G16_ISP_Boot_loader_UART_app`。先保留原本可正常更新的 8-KiB 配對，再建立自己的移植配對。

以下兩例都需要同步修改 Boot／App、生成器、linker 與封裝。數值是修改範例，沒有宣稱新分區已完成編譯或實板驗證。

| 項目 | Boot 12 KiB | Boot 16 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x0–0x2FFF` | `0x0–0x3FFF` |
| App 起點／Boot 預留量 | `0x3000` | `0x4000` |
| App 完整容量 | `0x4C00`，19,456 bytes／19 KiB | `0x3C00`，15,360 bytes／15 KiB |
| Metadata／程式起點 | `0x3100`／`0x3200` | `0x4100`／`0x4200` |
| UART ISR 比較位址 | `0x3040` | `0x4040` |
| 最高使用位址 guard | `< 0x2E00` | `< 0x3E00` |
| Boot 安裝檔範圍名稱 | `boot0000_2FFF.hex` | `boot0000_3FFF.hex` |
| App HEX 分割範圍 | `0x3000–0x7BFF` | `0x4000–0x7BFF` |

#### 12 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x3000UL)
#define IMAGE_APPLICATION_CAPACITY (0x4C00UL)
#define IMAGE_RESERVED_SIZE (0x3000UL)
```

#### 16 KiB：修改兩份 header

```c
#define IMAGE_APPLICATION_START (0x4000UL)
#define IMAGE_APPLICATION_CAPACITY (0x3C00UL)
#define IMAGE_RESERVED_SIZE (0x4000UL)
```

| 編輯位置 | 修改與核對 |
| --- | --- |
| Boot／App 的 `image_metadata_config.h` | 使用上面選定的一組三個數值<br>實體 Flash、erase size、RAM 與協定設定維持本型號 |
| 兩邊 `generate_irq_contract.ps1` | 固定 `0x2000` 的判斷改為驗證所選新起點<br>UART 比較位址與 timer 比較式都指向新 table |
| App `.mtpj`、`ftable.inc`、`ftable_RL78_G16.asm` | `.mtpj` 的程式區搬到表中位置<br>table／metadata 由 pre-build 生成，不能只手改 `ftable.inc` |
| `verify_boot_budget.ps1`、`generate_update_image.ps1` | Boot 上限改為新起點減 512 bytes<br>封裝輸入 HEX、Boot 名稱／保護路徑及 App 上限同步修改 |

#### IDE 操作與預期結果

1. 在 CS+ 分別開啟 `RL78_G16_ISP_Boot_loader_UART.mtpj` 與 `RL78_G16_ISP_Boot_loader_UART_app.mtpj`，確認正在編輯所選配對的本地檔案。
2. 依上面檔案表完成 header 與生成／檢查程式修改，保留本型號的 Flash library 及完整尾端保護區。
3. 在 App 的 CC-RL 建置工具屬性中，使用 **Link Options → Section → Section start address** 修改程式區。儲存後核對 `.mtpj` 的 `LinkOptionStart-0`，以及 HEX 輸出的 App 範圍。
4. 先 Rebuild Boot，再 Rebuild App。核對 Boot 最高使用位址低於表中 guard、App 起點／Metadata／程式位址一致，且完整 BIN 未超過新容量。
5. 用 programmer 安裝這次新 Boot，重新 Discover 後核對 live 分區，再選新 App 的 update BIN。原起點為 `0x2000` 的 BIN 不適用此配對。
6. 更新成功後驗證 App 執行、冷啟動及 Enter Boot。依[分區變更驗收](#boot-partition-checks)保存 CRC／metadata／Boot 保護結果。

`IMAGE_RESERVED_SIZE` 是 Boot 預留量。最後保護區維持 `0x7C00–0x7FFF`，不納入 App 可寫容量。

<!-- MODEL_PARTITION_EXAMPLES_END -->

<a id="boot-partition-checks"></a>

### 分區變更驗收

以下流程亦適用 [RH850](/slide_boot_loader_for_RH850/flash-partition.html#boot-partition-resize)及 [RA6](/slide_boot_loader_for_RA6/flash-partition.html#boot-partition-resize)，實際地址以各平台範例為準。

| 階段 | 核對內容 | 不符合時 |
| --- | --- | --- |
| 分區設計 | Boot／App 邊界對齊擦除單位<br>扣除該 MCU 的完整尾端保護，無重疊 | 修正幾何與容量，不縮小實體保護區 |
| 建置產物 | Boot map／RAM 載入來源符合分區與 spare<br>App entry、Metadata、IRQ、程式及 CRC32 位址一致 | 回查輸入、生成器與 linker，不放寬 guard |
| 安裝與探索 | Programmer 安裝／compare 新 Boot<br>Tool live 與 BIN 的 start、capacity、Boot reserve、erase／ABI 一致 | 保留恢復映像，修正配對或 PC profile |
| 更新與執行 | default／接近新上限／新上限 BIN<br>END、APP_READY、256-byte installed Metadata、冷啟動及 ENTER | 保存結果與最後確認階段，不自動重送 erase／END |
| 負向與保護 | 舊分區 BIN、超限及不對齊輸入被拒絕<br>App-only build／更新不改 Boot，尾端保護不被擦寫 | 停止發布，回查範圍與拒絕路徑 |

擴大 Boot 可能覆蓋舊 App，縮小 Boot 則讓 App 搬到更前方。兩種情況都需要重新規劃初次安裝範圍，不能把分區變更當成既有 App 的一般版本更新。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
