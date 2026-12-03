[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# 各介面實驗資料

- [實驗資料與確認範圍](#experiment-scope)
- [量測條件與來源](#measurement-method)
- [I2C ISP 實板量測](#ra6m3-i2c-update-measurements)
- [UART ISP 實板量測](#ra6m3-uart-update-measurements)
- [Xmodem ISP 實板量測](#ra6m3-xmodem-update-measurements)

<a id="experiment-scope"></a>

## 實驗資料與確認範圍

使用的 EVM：**EK-RA6M3 v1／R7FA6M3AH3CFC**。

工程存在、編譯結果與實板驗證分別判讀。目前尚無此套 RA6M3 工程的實板傳輸／更新量測報告。

| 介面 | 更新紀錄 | Transfer 紀錄 |
| --- | --- | --- |
| I2C | [量測表](#ra6m3-i2c-update-measurements) | 尚無實板紀錄 |
| UART | [量測表](#ra6m3-uart-update-measurements) | 尚無實板紀錄 |
| Xmodem | [量測表](#ra6m3-xmodem-update-measurements) | 尚無實板紀錄 |

「—」表示沒有對應數據，不代表 0 ms、更新失敗或該工程未實作。

<a id="measurement-method"></a>

## 量測條件與來源

- 各介面使用相同欄位：App BIN、Bytes、CRC32、寫入、App 確認、總耗時、量測摘要、來源報告。
- 耗時使用 ms，定義沿用 [RL78](../slide_boot_loader_for_RL78/experiments.html)／[RH850](../slide_boot_loader_for_RH850/experiments.html) 的報告口徑。
- 每筆資料須有 EVM／MCU、Tool 與韌體版本、Host／Device 設定、映像識別及報告來源。
- default BIN 與各尺寸測試 BIN 分列。Transfer 與實際 Flash 更新分列。
- COMPLETE／WARNING／FAIL／CANCELED 與 counters 保留原報告語意。
- 無對應實板證據時不以 baud、BIN 大小或模型時間推算量測值。

<a id="ra6m3-i2c-update-measurements"></a>

## I2C ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 尚無實板紀錄 | — | — | — | — | — | 尚無量測摘要 | 尚無來源報告 |

[工程與接線](i2c-device.html#upgrade-ra6m3-i2c)。

<a id="ra6m3-uart-update-measurements"></a>

## UART ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 尚無實板紀錄 | — | — | — | — | — | 尚無量測摘要 | 尚無來源報告 |

[工程與接線](uart-device.html#upgrade-ra6m3-uart)。

<a id="ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 尚無實板紀錄 | — | — | — | — | — | 尚無量測摘要 | 尚無來源報告 |

[工程與接線](xmodem-device.html#upgrade-ra6m3-xmodem)。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
