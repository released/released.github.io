[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Boot／App 移植與 Flash

- [移植起步路徑](#porting-start)
- [Flash 與 RAM 執行](#flash-ram)
- [Startup 與使用者入口](#startup-porting)

<a id="porting-start"></a>

## 移植起步路徑

[Boot Flash 分區調整範例](#boot-partition-resize)

1. 從 `Sample_Project_RA6M3_UART_printf` 確認獨立 Log、1-ms GPT0 與 LED。
2. 選擇一組介面的 Transfer，確認二進位收送與 diagnostic counters。
3. 配置配對 Boot／App 的 Flash、RAM、向量與 Metadata 契約。
4. 導入 Flash adapter，檢查所有 busy-time IRQ／helper／constant 的 RAM closure。
5. 以 Boot programmer 映像初次安裝，再由 Tool 更新 App BIN。
6. 依 [實驗紀錄](experiments.html) 分別保存 default／大容量 BIN、重啟與錯誤情境的證據。

<!-- BOOT_PARTITION_RESIZE_BEGIN -->
<a id="boot-partition-resize"></a>

## 調整 Boot Flash 分區

以下以 EK-RA6M3 v1／R7FA6M3AH3CFC 的 UART Boot／App 為例。I2C、Xmodem 使用同一套分區概念，各工程持有自己的設定。

- 現行 Boot 預留 64 KiB，App 從 `0x10000` 開始。
- 32／128 KiB 是移植設計範例，尚未代表這兩種分區已通過編譯或實板驗證。
- 分區變更需要配對 Boot、App、映像工具及 PC 驗證器同步修改，再以燒錄器安裝新 Boot。
- 完整 App BIN 包含入口、Metadata、descriptor、向量、程式、填充與 CRC32。容量不是單指使用者程式。

### 檔案與設定位置

以下路徑相對於所選 `Sample_Project_RA6M3_ISP_Boot_loader_UART` 及其 `_app` 工程。其他介面替換工程名稱，保留其資料與 Log 配置。

| 檔案 | 角色 | 調整內容 |
| --- | --- | --- |
| `src/hal/image/ra6m3_image_layout.h` | Boot／App | `RA6M3_IMAGE_BOOT_SIZE`、`RA6M3_IMAGE_APP_START`<br>容量由保留區起點減去 App 起點 |
| `src/hal/image/image_metadata_profile.c` | Boot／App | 現行陣列內的 App 起點、容量、Boot 預留量是數值常數<br>更新 `g_image_metadata_contract`，App 另更新 `g_app_metadata` |
| `src/image_metadata_config.h` | Boot／App | 核對容量別名與最低映像長度<br>`IMAGE_BOOT_VERSION` 是版本，不能當分區位址替換 |
| `scripts/prepare_linker.ps1` | 各工程本地副本 | Boot Flash 上限、RAM 程式的載入來源上限<br>App header、vector gap、程式區起點與長度 |
| `scripts/package_image.ps1` | App | `Write-AppHex` 基底、App 長度上限、容量測試清單<br>重新封裝 size／CRC32 與 HEX 位址 |
| `scripts/verify_boot_startup.ps1` | Boot | 將 reset／bootstrap 的有效範圍改為新 Boot 上限<br>保留先搬 RAM 再呼叫 FSP 的檢查 |
| `src/hal/flash/ra6m3_flash.c` | Boot | `Ra6m3FlashErase` 的實體區塊數與範圍<br>保留 128-byte writer、FACI 保護及 RAM closure |
| `.cproject`、`makefile.targets` | Boot／App | 核對既有 linker／pre/post-build 綁定<br>`Debug/isp_layout.lld` 是產物，不直接修改 |
| Tool：`firmware/common/isp_ra6m3/ra6m3_image_layout.h`、`src/core/image_vectors.h` | PC 驗證器 | 現行 A3V1 驗證固定 64 KiB 幾何<br>新增可辨識的分區設定及配對檢查，保留現行設定 |

### 兩種分區範例

保留 2 MiB Code Flash、最後 32 KiB 保護區與既有 A3V1 相對偏移。保護區起點固定為 `0x1F8000`。

| 項目 | Boot 32 KiB | Boot 128 KiB |
| --- | --- | --- |
| Boot 範圍 | `0x00000–0x07FFF` | `0x00000–0x1FFFF` |
| `RA6M3_IMAGE_BOOT_SIZE`／`RA6M3_IMAGE_APP_START` | `0x8000` | `0x20000` |
| App 完整容量 | `0x1F0000`，2,031,616 bytes／1984 KiB | `0x1D8000`，1,933,312 bytes／1888 KiB |
| Metadata／descriptor | `0x8100`／`0x8200` | `0x20100`／`0x20200` |
| VTOR 向量／程式起點 | `0x8400`／`0x8600` | `0x20400`／`0x20600` |
| Boot `FLASH_LENGTH` | `0x7BC0` | `0x1FBC0` |
| App `FLASH_START`／`FLASH_LENGTH` | `0x8600`／`0x1EFA00` | `0x20600`／`0x1D7A00` |
| App `FLASH_GAP_START`／長度 | `0x8400`／`0x200` | `0x20400`／`0x200` |
| App `APP_HEADER` 起點／長度 | `0x8000`／`0x400` | `0x20000`／`0x400` |

`FLASH_LENGTH` 是 linker 區域長度，不等於整個 Boot 或 App 容量。現行 FSP Boot 程式區從 `0x440` 開始，因此 Boot 長度為分區上限減 `0x440`。App 程式區則從 App 起點加 `0x600` 開始。

32 KiB 的 header 修改範例：

```c
#define RA6M3_IMAGE_APP_START (0x00008000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00008000UL)
```

128 KiB 的 header 修改範例：

```c
#define RA6M3_IMAGE_APP_START (0x00020000UL)
#define RA6M3_IMAGE_BOOT_SIZE (0x00020000UL)
```

`RA6M3_IMAGE_APP_CAPACITY` 保留既有相減公式。`RA6M3_IMAGE_FLASH_SIZE`、Metadata offset、RAM cookie 及 FSP 的實體區域定義維持原來的意義。

### 32 KiB 範例的擦除差異

- FSP 的 `num_blocks` 表示實體區塊數，不是 ISP 邏輯範圍的大小。
- `0x00000–0x0FFFF` 的實體區塊為 8 KiB，`0x10000` 之後為 32 KiB。
- 保留 ISP 的 32-KiB 邏輯擦除單位時，第一段 `0x8000–0xFFFF` 必須擦除四個 8-KiB 區塊。
- 現行 `Ra6m3FlashErase` 呼叫 `R_FLASH_HP_Erase(..., 1U)`，在 `0x8000` 只擦除 8 KiB。需要修改 backend 的區塊數，不能只修改 header。
- 從 `0x10000` 開始，每段 32 KiB 仍對應一個實體區塊。128-KiB Boot 的 App 起點已在此區域。

依據：[FSP Flash HP API](https://renesas.github.io/fsp/group___f_l_a_s_h___h_p.html)及專案內 `ra/fsp/src/bsp/mcu/ra6m3/bsp_feature.h`。以實際器件幾何為準，不修改 FSP 原廠區域定義來遷就分區。

### IDE 修改、重建與安裝流程

1. 保留原 Boot／App 與恢復映像。由同一介面的獨立工程建立移植版本，列出新的 Boot 上限、App 起點與尾端保護區。
2. 更新兩邊 layout header 與 metadata 陣列。維持 Metadata 的 `+0x100`、descriptor 的 `+0x200`、向量的 `+0x400` 及程式的 `+0x600` 相對偏移。
3. 更新 `prepare_linker.ps1` 的 header／gap／程式區及各項 ASSERT。Boot 的 Flash 上限與 RAM 載入來源上限均使用新分區，不能直接停用檢查。
4. 同步修改 Flash backend、封裝上限、HEX 基底與 test BIN 容量清單。128-KiB 範例不能再保留超過 1888 KiB 的有效容量測試映像。
5. 更新 PC 的 RA6M3 分區識別與向量驗證。現行 GUI 沒有把 64 KiB 改為任意大小的選項，單改韌體會被既有 Tool 拒絕。
6. 在 e² studio 分別選定 Boot、App 專案執行 Rebuild。核對實際 ELF／map、產生的 linker、metadata、完整向量、Boot RAM closure 及 CRC32。
7. 以板載 J-Link 或適用燒錄器安裝新的 Boot，再使用配對 Tool／App BIN 更新。App-only build 仍須保留已建立的新 Boot，不能拿舊 Boot 的保護清單作為配對證據。

驗收項目見[分區變更驗收](../slide_boot_loader_for_RL78/porting.html#boot-partition-checks)。另確認 32-KiB 範例的第一段四區塊擦除，以及 `0x10000` 邊界兩側的連續寫入。

---

<!-- BOOT_PARTITION_RESIZE_END -->

<a id="flash-ram"></a>

## Flash 與 RAM 執行

- FSP Flash HP 擁有 Code Flash PE chain，Boot adapter 提供範圍與順序檢查。
- START 僅驗證／建立 session。每個 32-KiB App block 在第一次 WRITE 才擦除。
- 既有 4-byte 寫入介面由 page writer 合併為 128 bytes，最後不足頁補 FF。
- Flash 錯誤鎖定 session，不自動重試可能已執行的寫入。
- busy-time SCI／IIC／GPT、callbacks、相關 constants 與 helper 必須可在 RAM 執行。
- SRAM 執行程式尾端保留至少 12 個已初始化 bytes，並檢查實際 ELF。
- [固定區域與尾端保護](reference.html#ra6m3-memory-map)。

<a id="startup-porting"></a>

## Startup 與使用者入口

- 保留 FSP startup、warm-start、clock 與 reset-source 邏輯。
- 使用 BSP soft-reset clock 設定，不以 `BSP_CFG_SKIP_INIT` 略過必要初始化。
- RAM cookie 排除於 stack／BSS／data 初始化，並驗證 reset source。
- 保留 `hardware_init()`／`loop()`／`tmr_1ms_IRQ()`／`SendChar()`。
- Timer ISR 計數與舉旗標，前景進行 LED、Log 與 ISP dispatch。
- FSP 重產生後檢查資料／Log pin、IRQ binding 與 linker。
- 一般建置不重設 FSP 設定。

[RAM cookie 與 Cortex-M 交接流程](architecture.html#boot-app-handoff)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
