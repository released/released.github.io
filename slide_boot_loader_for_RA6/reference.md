[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Flash、Metadata 與 A3V1 參考

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/reference.html) · [RH850](../slide_boot_loader_for_RH850/reference.html) · [RA6](../slide_boot_loader_for_RA6/reference.html) · [U5L](../slide_boot_loader_for_U5L/reference.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Flash 與 RAM 配置](#ra6m3-memory-map)
- [Metadata 與 offset decode](#ra6m3-metadata)
- [參考來源](#reference-sources)

<a id="ra6m3-memory-map"></a>

## Flash 與 RAM 配置

| 區域 | 位址／大小 |
| --- | --- |
| Code Flash | `0x00000000–0x001FFFFF`，2 MiB |
| Boot | `0x00000000–0x0000FFFF`，64 KiB |
| App | `0x00010000–0x001F7FFF`，1,998,848 bytes／1952 KiB |
| 尾端保留區 | `0x001F8000–0x001FFFFF`，32 KiB，不由 ISP 擦寫 |
| RAM | `0x1FFE0000–0x2007FFFF`，640 KiB |
| RAM handoff | `0x2007FFE0–0x2007FFFF`，32 bytes |
| App erase／program | 32 KiB／128 bytes |

更新 BIN 最小長度 `0x608`。完整映像 CRC32 位於最後四個 bytes。

<a id="ra6m3-metadata"></a>

## Metadata 與 offset decode

| App BIN offset | 內容 |
| --- | --- |
| `+0x000` | SP／Thumb reset entry，與完整向量前兩項一致 |
| `+0x100..0x1FF` | Metadata format 6，128-byte core＋128-byte reserved FF |
| `+0x200..0x21F` | A3V1 descriptor，八個 LE32 words |
| `+0x400..0x5BF` | 112 vectors，512-byte alignment |
| `+0x600` | 執行程式起點 |

Flash address = `0x10000 + BIN offset`。Metadata 欄位 offset 的基準為 `0x10100`。

- Target ID：`0xA603`。IRQ ABI：`0x31563341`（A3V1）。
- descriptor：`A3V1, 0x400, 112, 0x600, 0x1FFE0000, 0x2007FFE0, 0, 0`。
- [共用逐 byte Metadata 與 UPD1](../slide_boot_loader_for_RL78/reference.html#guide-reference-5)保留欄位定義。
- [CRC 類型與覆蓋範圍](../slide_boot_loader_for_RL78/reference.html#guide-reference-3)保留共用定義。

<a id="reference-sources"></a>

## 參考來源

- [RL78 Bootloader](../slide_boot_loader_for_RL78/)：共用 wire／Metadata／CRC。
- [RH850 Bootloader](../slide_boot_loader_for_RH850/)：平行章節與平台差異對照。
- [EK-RA6M3 v1 使用手冊](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual)：EVM 接線與 boot/debug straps。
- [FSP 6.7.0](https://github.com/renesas/fsp/releases/tag/v6.7.0)：SDK 與 e² studio 相容條件。
- 工程 `ra_gen/pin_data.c`、`hal_data.c` 與 `ra_cfg/`：實際產生的腳位、IRQ、時鐘與 driver 設定。
- 工程 `ra6m3_image_layout.h`、`ra6m3_image_contract.h`：映像固定值與向量驗證。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
