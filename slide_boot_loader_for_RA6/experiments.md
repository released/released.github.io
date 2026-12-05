[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# 各介面實驗資料

- [實驗資料與確認範圍](#experiment-scope)
- [量測條件與來源](#measurement-method)
- [I2C ISP 實板量測](#ra6m3-i2c-update-measurements)
- [UART ISP 實板量測](#ra6m3-uart-update-measurements)
- [UART Custom Transfer 實板紀錄](#ra6m3-uart-transfer-measurements)
- [Xmodem ISP 實板量測](#ra6m3-xmodem-update-measurements)
- [Xmodem Custom Transfer 實板紀錄](#ra6m3-xmodem-transfer-measurements)

<a id="experiment-scope"></a>

## 實驗資料與確認範圍

使用的 EVM：**EK-RA6M3 v1／R7FA6M3AH3CFC**。

工程存在、編譯結果與實板驗證分別判讀。各介面依下列量測表與來源紀錄確認，不由 UART 的結果推定其他介面已驗證。

| 介面 | 更新紀錄 | Transfer 紀錄 |
| --- | --- | --- |
| I2C | [量測表](#ra6m3-i2c-update-measurements) | 尚無實板紀錄 |
| UART | [量測表與結果限制](#ra6m3-uart-update-measurements) | [獨立 Transfer 紀錄](#ra6m3-uart-transfer-measurements) |
| Xmodem | [量測表與結果限制](#ra6m3-xmodem-update-measurements) | [獨立 Transfer 紀錄](#ra6m3-xmodem-transfer-measurements) |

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

[工程與接線](i2c-device.html#upgrade-ra6m3-i2c).

<a id="ra6m3-uart-update-measurements"></a>

## UART ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 正式 App | 21,508 | 0x63DEEB13 | 32,247 | 1,897 | 35,240 | [摘要](data/ra6m3_uart_21508b.html)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x27EE7C6D | 98,229 | 1,929 | 101,315 | [摘要](data/ra6m3_uart_65536b.html)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xB56C86BF | 196,474 | 2,425 | 200,091 | [摘要](data/ra6m3_uart_131072b.html)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0xC1B93D70 | 392,838 | 3,498 | 397,576 | [摘要](data/ra6m3_uart_262144b.html)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xDF9C25FC | 785,917 | 5,547 | 792,899 | [摘要](data/ra6m3_uart_524288b.html)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x4B84C660 | 1,572,192 | 6,892 | 1,580,821 | [摘要](data/ra6m3_uart_1048576b.html)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xFC4E4E56 | 2,999,119 | 6,925 | 3,008,372 | [摘要](data/ra6m3_uart_1998848b.html)<br>PASS | [JSON](data/ra6m3_uart_1998848b.json) |

[工程與接線](uart-device.html#upgrade-ra6m3-uart).

- 條件：EK-RA6M3 v1、UART ISP、115200／8-N-1。
- 每筆皆確認 END CRC、APP_READY 與完整 256-byte installed metadata。
- 本表各容量均為 PASS，Bridge UART RX errors／drops 均為 0。
- Host counter assessment 為 UNAVAILABLE，不代表整體 bus 已證明零錯誤。
- 診斷文字 LOG_DROP 與二進位 UART RX drops 分開判讀。

先前量測（獨立於上表）：1952 KiB / PASS_WITH_WARNINGS / Bridge RX errors +26。[JSON](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.json) / [HTML](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.html)

<a id="ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer 實板紀錄

- 三次 PING／96-byte ECHO／counters 測試通過。
- Standalone Transfer 不載入 App BIN、不擦寫 Flash。
- [來源紀錄識別與 SHA256](data/ra6m3_uart_transfer.json)。

<a id="ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP 實板量測

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 64 KiB | 65,536 | 0xAFB8AF5F | 57,463 | 1,928 | 61,496 | [摘要](data/ra6m3_xmodem_65536b.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b.json) |
| 128 KiB | 131,072 | 0xEB105964 | 115,023 | 2,473 | 119,698 | [摘要](data/ra6m3_xmodem_131072b.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 230,212 | 3,450 | 235,928 | [摘要](data/ra6m3_xmodem_262144b.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 460,513 | 5,435 | 468,374 | [摘要](data/ra6m3_xmodem_524288b.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 922,089 | 6,908 | 931,758 | [摘要](data/ra6m3_xmodem_1048576b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,756,865 | 6,940 | 1,767,140 | [摘要](data/ra6m3_xmodem_1998848b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b.json) |

[工程與接線](xmodem-device.html#upgrade-ra6m3-xmodem).

- 條件：EK-RA6M3 v1、XMODEM-CRC128、115200／8-N-1。
- 每筆皆確認 END CRC、APP_READY 與完整 256-byte installed metadata。
- 本表各容量均為 PASS，Bridge UART RX errors／drops 均為 0。
- Host counter assessment 為 UNAVAILABLE，不代表整體 bus 已證明零錯誤。
- 診斷文字 LOG_DROP 與二進位 UART RX drops 分開判讀。
- Boot 使用 `faci=atomic1`，每個 128-byte program 後輸出 Log。表中耗時包含逐頁文字輸出。

先前正式 App 量測：22,532 bytes，21,470 ms，PASS。使用較早、未啟用逐頁 Log 的 Boot，與上表分開判讀。 [JSON](data/ra6m3_xmodem_22532b_previous_default_3e851280.json) / [HTML](data/ra6m3_xmodem_22532b_previous_default_3e851280.html)

<a id="ra6m3-xmodem-transfer-measurements"></a>

## Xmodem Custom Transfer 實板紀錄

- 三次 PING／96-byte ECHO／counters 測試通過。
- Standalone Transfer 不載入 App BIN、不擦寫 Flash。
- [來源紀錄識別與 SHA256](data/ra6m3_xmodem_transfer.json)。
- 三次 XMODEM-CRC128 RAM sink 串流皆通過。

---

[RA6 Bootloader](index.html) · [章節索引](index.html#reader-tasks)
