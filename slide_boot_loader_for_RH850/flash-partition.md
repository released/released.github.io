[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot／App 移植與 Flash](porting.html)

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

以下以 R7F701684 的 `Sample_Project_RH850_S1_ISP_Boot_loader_UART` 與其 `_app` 為例。CAN／CAN FD／I2C／Xmodem 依自己的工程檔名與建置工具核對同一組契約。

- 現行 Boot 預留 64 KiB，App 起點為 `0x10000`。
- 32／128 KiB 是移植設計範例，尚未代表這兩種分區已通過編譯或實板驗證。
- 修改分區需要重建並重新安裝 Boot，再使用相容的 App。單次 App 更新不會改寫 Boot 分區。
- 現行 UART Boot 的位址占用為 33,592 bytes，無法放進 32 KiB。保留 512-byte spare 後，新映像的位址占用上限為 32,256 bytes，必須先縮減映像或重排配置再驗證，不能直接改值燒錄。
- [現行各介面 Boot 用量](architecture.html#boot-flash-usage)同時列出載入量與位址占用。僅看到較小的載入量，不代表中間間隙與 spare 都已符合分區。

### 檔案與設定位置

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `image_metadata_config.h` | Boot／App | `IMAGE_APPLICATION_START`、`IMAGE_APPLICATION_CAPACITY`、`IMAGE_RESERVED_SIZE`<br>保留器件 Flash 大小與相對 IRQ offsets |
| App `.mtpj` 的 `LinkOptionStart-0` | App | `APP_ENTRY`、`APP_METADATA.const`、`RESET`、`EIINTTBL.const`、程式區的位址 |
| `hal/device/device_cpu.asm` | Boot／App 本地副本 | `Device_JumpAsm` 內的 App entry、EBASE、INTBP 絕對位址 |
| `tools/device_build.ps1` | 串列 Boot／App | post-build 的 `$low`、`$code`、`$table`、Metadata 位址<br>Boot 上限／spare guard、輸出長度及 HEX 名稱 |
| `hal/flash/flash_geometry.c`、`flash_geometry.h` | Boot | 實體 block 編號、全器件區塊數、邏輯擦除對應 |
| `hal/flash/device_flash.c` | Boot | `Device_FlashInit` 的邊界查詢、`Device_FlashErase` 的 count<br>保留 FCL RAM copy 與錯誤檢查 |
| `generate_test_bins.ps1`、`app_build_report` 相關產生端 | App | 新容量上限、每個映像的 metadata size／CRC32 與報告 |
| Tool：`src/core/image_vectors.h`、`can_image_contract.h` | PC | R8V1 以 App 相對偏移驗證向量<br>仍須確認 BIN 與 live Boot 的分區完全相符 |

CAN／CAN FD 的建置入口可能使用 `tools/device_common.ps1`、`prepare_projects.ps1`、`package_images.ps1`。依所選工程的 `.mtpj` pre/post-build 命令追到實際 owner，不把串列腳本名稱硬套到其他工程。

### 兩種分區範例

此 1-MiB 器件範例的 App 上限為 `0x100000`，不另扣除 RL78 或 RA6 的尾端保留量。`IMAGE_RESERVED_SIZE` 表示 Boot 預留量。

| 項目 | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| App 起點／Boot 預留量 | `0x8000` | `0x20000` |
| App 完整容量 | `0xF8000`，1,015,808 bytes／992 KiB | `0xE0000`，917,504 bytes／896 KiB |
| Metadata／EBASE | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| INTBP／程式起點 | `0x8400`／`0x9000` | `0x20400`／`0x21000` |
| Boot 最高使用位址 guard | `< 0x7E00`，保留 512 bytes | `< 0x1FE00`，保留 512 bytes |
| 建議安裝 HEX 範圍名稱 | `boot0000_7FFF.hex` | `boot0000_1FFFF.hex` |

32 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x00008000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000F8000UL)
#define IMAGE_RESERVED_SIZE (0x00008000UL)
```

128 KiB 的 header 修改範例：

```c
#define IMAGE_APPLICATION_START (0x00020000UL)
#define IMAGE_APPLICATION_CAPACITY (0x000E0000UL)
#define IMAGE_RESERVED_SIZE (0x00020000UL)
```

`IMAGE_APP_EXCEPTION_OFFSET=0x200`、`IMAGE_APP_IRQ_OFFSET=0x400`、512-entry table 及 `IMAGE_APP_CODE_OFFSET=0x1000` 維持原相對契約。RAM cookie、FCL RAM、ECC／monitor RAM 保護不隨 Boot 容量搬動。

### 實體 block 與邊界查詢

器件的 block 0–7 各為 8 KiB，其後為 32 KiB。1 MiB Code Flash 共 38 個實體區塊，不能用新的 App 容量重新推算整顆器件的區塊數。

| 項目 | Boot 32 KiB | 現行 64 KiB | Boot 128 KiB |
| --- | --- | --- | --- |
| 第一個 App 實體 block | `4` | `8` | `10` |
| Boot 最後一個實體 block | `3` | `7` | `9` |
| 第一段 32-KiB 邏輯擦除所需實體數 | `4`，block 4–7 | `1` | `1` |

- 現行 `Device_FlashBlockAllowed` 使用 `8 + (address - IMAGE_APPLICATION_START) / 0x8000`，只適用現行起點，不能直接沿用到兩個新範例。
- 映射需依器件的絕對區域計算：`address < 0x10000` 使用 `address / 0x2000`，其餘使用 `8 + (address - 0x10000) / 0x8000`。
- 保留 `IMAGE_ERASE_BLOCK_SIZE=0x8000` 作為邏輯單位時，`0x8000–0xFFFF` 對應四個 8-KiB block。從 `0x10000` 開始才是一個 32-KiB block。
- 現行 `Device_FlashInit` 查詢 block `7` 並要求其尾端等於 App 起點減一。新範例分別改查 block `3`／`9`，保留查詢與相等檢查。
- `DEVICE_FLASH_BLOCK_COUNT` 應維持實際器件的 `38`，而非繼續使用 `8 + AppCapacity / 0x8000`。

### IDE 修改、重建與安裝流程

1. 保留原 Boot／App 及恢復映像。為同一 MCU／介面建立移植配對，選定上述分區並檢查 Boot 實際 ROM 與至少 512-byte spare。
2. 同步兩邊 `image_metadata_config.h`。修改 App linker 的五個 Flash 入口，保留原有 RAM、FCL、reader 及 cookie 區域。
3. 修改 `Device_JumpAsm` 的三個絕對位址。以 map 與反組譯核對 entry、EBASE、INTBP，不只核對 header。
4. 修改 FCL geometry、整顆器件的 block count、Boot 邊界查詢及每段實體擦除 count。保留所有失敗回傳與 RAM 執行條件。
5. 同步 post-build 的硬編碼位址、Boot 512-byte guard、填充長度、HEX 輸出名稱及 App test BIN 上限。依實際 header 重新生成 Metadata、向量與 CRC32。
6. 在 CS+ 分別 Rebuild 所選 Boot、App。核對 MOT／HEX／map、512-entry IRQ 目的地及報告。App-only build 仍保留配對的新 Boot。
7. 以適用燒錄器重新安裝新 Boot，再以 Tool Discover 核對新的分區與 App BIN。現行 R8V1 PC 向量驗證使用相對位址，仍不能跳過 live／BIN 配對與容量檢查。

驗收項目見[分區變更驗收](/slide_boot_loader_for_RL78/flash-partition.html#boot-partition-checks)。32-KiB 範例另測 block 4–7 與 block 8 的轉換，128-KiB 範例確認 block 0–9 均不受 App 更新擦寫。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<!-- TASK_BODY_END -->

---

[閱讀任務](porting.html) · [指南入口](index.html)
