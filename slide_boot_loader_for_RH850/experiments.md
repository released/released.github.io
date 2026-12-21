[知識庫首頁](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# 各介面實驗資料

依介面與 MCU 查閱實板紀錄、量測條件、報告與確認範圍。

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>章節與 MCU 系列對照</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/experiments.html) · [RH850](../slide_boot_loader_for_RH850/experiments.html) · [RA6](../slide_boot_loader_for_RA6/experiments.html) · [U5L](../slide_boot_loader_for_U5L/experiments.html)

| 章節／規格 | 本頁 | 對照段落 |
| --- | --- | --- |
| 實驗資料與確認範圍 | [閱讀](#experiment-scope) | [RL78](../slide_boot_loader_for_RL78/experiments.html#experiment-scope) |
| App BIN 更新耗時參考 | [閱讀](#guide-app-development-8) | [RL78](../slide_boot_loader_for_RL78/experiments.html#guide-app-development-8) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="experiment-scope"></a>

## 實驗資料與確認範圍

- 各表保留所選映像、傳輸條件、結果及限制。
- 工程存在與實板確認是不同資訊。
- 未列紀錄的組合不推定為未實作或已驗證。


| 介面 | MCU／資料 | 直接入口 |
| --- | --- | --- |
| CAN | RH850<br>按報告條件分列 | [映像大小與報告](#rh850-can-update-measurements) |
| CAN FD | RH850<br>FD+BRS | [映像大小與報告](#rh850-can-fd-update-measurements) |
| I2C | RH850<br>Transfer 與 App 更新 | [實板量測](#rh850-i2c-update-measurements) |
| UART | RH850<br>Transfer 與 App 更新 | [實板量測](#rh850-uart-update-measurements) |
| Xmodem | RH850<br>App 更新 | [實板量測](#rh850-xmodem-update-measurements) |

各表以毫秒顯示 Tool 寫入階段、App 確認及總耗時。「—」表示原有記錄缺少該欄數值。量測摘要列出有據可查的分階段資料，來源報告連至可公開的 JSON 欄位摘錄。

<!-- RH850_TIMING_BEGIN -->
<a id="rh850-update-timing"></a>

<a id="guide-app-development-8"></a>

### App BIN 更新耗時參考

- 下表採用 Firmware update report 的實際紀錄，作為估算更新時間的參考。
- 映像大小使用 `input_bytes`。
- 總耗時使用 `elapsed_ms`，包含 Metadata、START、傳送、END CRC、App 啟動確認與 Tool 流程開銷。
- 同大小及相同映像／通訊條件採首次完成 CRC／App 確認的紀錄。
- 其餘測次保留在來源摘要。
- App BIN 包含 entry、Metadata、IRQ table、程式、填充與 CRC。
- 64 KiB Boot 不在更新 BIN 內，此 EVM 的 App 容量為960 KiB。
- Classical CAN 與 CAN FD 依 Host Baud／bus 條件分組，各自保留量測日期、Tool 與來源報告。
- 各筆量測提供 HTML 摘要與公開 JSON 欄位摘錄，包含來源檔名、SHA-256 及各階段數值。


- Classical CAN 量測條件為 R7F701684 EVM、X1 16 MHz／CPU 120 MHz／CAN 40 MHz、500 kbit/s，Host Link 115200 baud。
- Host firmware 1.8.1／build 20261023。
- Device Boot 1.0.0／build 20261022、App 1.0.0／build 20261021。
- 原始 App 為35,768 bytes。
- 填充測試 BIN 為64／192／448／960 KiB。
- 五次均通過 END CRC、App 啟動／映像比對及 CAN_STOP。
- UART timer 持續遞增，重試與已記錄的 Host 錯誤差值均為 0。


- CAN FD的完成紀錄另包含35,768 bytes原始App、64／192／448 KiB與944／956／959／960 KiB填充映像。
- 944／956／959／960 KiB的報告依序確認前一個已安裝映像及更新後live INFO。
- 四次均完成END CRC、 App啟動確認及CAN_STOP，記錄的Host錯誤差值與重試為0。
- 這些結果涵蓋最後32 KiB Flash block， 其中960 KiB包含完整尾端。
- 不代表每種電源、debugger連線或故障條件皆已驗證。


- 相同960 KiB映像亦曾發生END CRC通過、App未確認的結果。
- 失敗紀錄與成功測次分別保留， 原因尚未確定。
- 960 KiB映像另經使用者實板操作確認，冷啟動可正常動作。
- 這項人工觀察結果與下表報告中的更新後App確認分別記錄，未另附冷啟動UART紀錄。
- Flash／Work RAM範圍見 [Boot安裝與尾端配置](boot-app-contract.html#guide-porting-4)。


<!-- RH850_TIMING_DATA_BEGIN -->
<a id="rh850-can-update-measurements"></a>

#### Classical CAN／Host 115200 baud

- 量測日期：2026-11-02。
- Tool：0.1.0.0114。
- Host Baud：115200 bit/s。
- 報告記錄的 bus 條件：Classical CAN 500K, standard data RX filter 0x00000701 / 0x000007FF。


| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 34.93 KiB | 35,768 | 0xAD7DD399 | 18,168 | 1,489 | 21,291 | [摘要](data/update_20261102_104340_302_63508_432104234_17.html) | [JSON](data/update_20261102_104340_302_63508_432104234_17.json) |
| 64 KiB | 65,536 | 0x2D01230A | 33,046 | 1,506 | 36,234 | [摘要](data/update_20261102_104440_865_63508_432164796_18.html) | [JSON](data/update_20261102_104440_865_63508_432164796_18.json) |
| 192 KiB | 196,608 | 0x434C2F85 | 99,187 | 2,515 | 103,513 | [摘要](data/update_20261102_104640_859_63508_432284781_19.html) | [JSON](data/update_20261102_104640_859_63508_432284781_19.json) |
| 448 KiB | 458,752 | 0x7ADB00FA | 231,390 | 4,565 | 238,036 | [摘要](data/update_20261102_105059_529_63508_432543421_20.html) | [JSON](data/update_20261102_105059_529_63508_432543421_20.json) |
| 960 KiB | 983,040 | 0x54AE5981 | 496,944 | 6,488 | 506,058 | [摘要](data/update_20261102_105946_691_63508_433070515_21.html) | [JSON](data/update_20261102_105946_691_63508_433070515_21.json) |

<a id="rh850-can-fd-update-measurements"></a>

#### CAN FD／Host 115200 baud

- 量測日期：2026-10-27、2026-11-05。
- Tool：0.1.0.0109、0.1.0.0115。
- Host Baud：115200 bit/s。
- 報告記錄的 bus 條件：CAN FD 500K/2M, standard data RX filter 0x00000701 / 0x000007FF。


| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 29.18 KiB | 29,876 | 0x124A14E6 | 15,077 | 10,099 | 26,795 | [摘要](data/update_20261027_070530_320_31112_4626953_1.html) | [JSON](data/update_20261027_070530_320_31112_4626953_1.json) |
| 64 KiB | 65,536 | 0x3949BA50 | 33,151 | 9,761 | 44,578 | [摘要](data/update_20261027_070726_000_31112_4742640_2.html) | [JSON](data/update_20261027_070726_000_31112_4742640_2.json) |
| 192 KiB | 196,608 | 0xAB3FB559 | 99,113 | 10,441 | 111,366 | [摘要](data/update_20261027_070952_777_31112_4889406_3.html) | [JSON](data/update_20261027_070952_777_31112_4889406_3.json) |
| 448 KiB | 458,752 | 0xAD67DD2E | 232,331 | 10,305 | 244,718 | [摘要](data/update_20261027_071505_750_31112_5202390_4.html) | [JSON](data/update_20261027_071505_750_31112_5202390_4.json) |
| 960 KiB | 983,040 | 0x49986C9A | 497,394 | 11,751 | 511,840 | [摘要](data/update_20261027_072426_940_31112_5763562_5.html) | [JSON](data/update_20261027_072426_940_31112_5763562_5.json) |
| 34.93 KiB | 35,768 | 0x47BDE4F7 | 18,118 | 1,473 | 21,226 | [摘要](data/update_20261105_023439_091_16348_73046265_1.html) | [JSON](data/update_20261105_023439_091_16348_73046265_1.json) |
| 64 KiB | 65,536 | 0x73BA9049 | 32,998 | 1,489 | 36,169 | [摘要](data/update_20261105_023543_273_16348_73110453_2.html) | [JSON](data/update_20261105_023543_273_16348_73110453_2.json) |
| 192 KiB | 196,608 | 0x79DEACDA | 100,053 | 2,643 | 104,513 | [摘要](data/update_20261105_023742_825_16348_73230000_3.html) | [JSON](data/update_20261105_023742_825_16348_73230000_3.json) |
| 448 KiB | 458,752 | 0x6B88CB4D | 232,770 | 4,565 | 239,435 | [摘要](data/update_20261105_024204_512_16348_73491671_4.html) | [JSON](data/update_20261105_024204_512_16348_73491671_4.json) |
| 944 KiB | 966,656 | 0x52277288 | 487,526 | 6,472 | 496,995 | [摘要](data/update_20261105_110744_756_15320_103831187_1.html) | [JSON](data/update_20261105_110744_756_15320_103831187_1.json) |
| 956 KiB | 978,944 | 0x75C04946 | 493,488 | 6,472 | 502,954 | [摘要](data/update_20261105_112021_170_15320_104587578_2.html) | [JSON](data/update_20261105_112021_170_15320_104587578_2.json) |
| 959 KiB | 982,016 | 0x7632E406 | 495,009 | 6,488 | 504,505 | [摘要](data/update_20261105_112941_593_15320_105148000_3.html) | [JSON](data/update_20261105_112941_593_15320_105148000_3.json) |
| 960 KiB | 983,040 | 0xF54CD5D8 | 496,234 | 6,471 | 505,715 | [摘要](data/update_20261105_114227_919_15320_105914296_4.html) | [JSON](data/update_20261105_114227_919_15320_105914296_4.json) |

<!-- RH850_TIMING_DATA_END -->

- 寫入欄為 Tool 的 transfer 階段。
- 總耗時包含 Metadata、START、寫入、END CRC、App 確認及流程開銷。
- Classical CAN 使用 500 kbit/s。
- CAN FD 使用 nominal 500 kbit/s／data 2 Mbit/s，對應範例的資料幀使用 BRS。
- PC 到 MCU host 的 Host Baud 與 CAN bus 速率分別記錄，不將 data rate 當成實際有效寫入速率。
- 耗時供相同 Host Baud／CAN 設定下的量級參考。


容量與 Boot 分區見 [Flash mapping](boot-app-contract.html#rh850-flash-layout)，封包與 page 累積見 [格式參考](reference.html#rh850-can-frames)，App IRQ／交接見 [App 開發](app-development.html#rh850-app-editing)。
操作後的實際結果以 [Firmware update report](/slide_simple_renesas_isp_tool/update-results.html#update-confirmation) 為準。
<!-- RH850_TIMING_END -->

<!-- RH850_I2C_MEASURED_BEGIN -->
<a id="rh850-i2c-update-measurements"></a>

### I2C ISP 實板量測

R7F701684、F24 Bridge、I2C 100 kHz、7-bit 位址 `0x20`，Host Link 115200。接線、配對映像及流程見 [RH850 × I2C 工程設定](i2c-device.html#upgrade-rh850-i2c)。

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 正式 App | 26,380 | 0x1E2D1D94 | 45,242 | 1,996 | 48,401 | [摘要](data/rh850_i2c_26380b.html) | [JSON](data/rh850_i2c_26380b.json) |
| 64 KiB | 65,536 | 0x052022B6 | 112,564 | 2,007 | 115,796 | [摘要](data/rh850_i2c_65536b.html) | [JSON](data/rh850_i2c_65536b.json) |
| 192 KiB | 196,608 | 0xD7C171E5 | 337,683 | 3,033 | 342,004 | [摘要](data/rh850_i2c_196608b.html) | [JSON](data/rh850_i2c_196608b.json) |
| 448 KiB | 458,752 | 0xD14E042C | 790,122 | 5,069 | 796,665 | [摘要](data/rh850_i2c_458752b.html) | [JSON](data/rh850_i2c_458752b.json) |
| 960 KiB | 983,040 | 0x153845EB | 1,695,078 | 6,993 | 1,703,928 | [摘要](data/rh850_i2c_983040b.html) | [JSON](data/rh850_i2c_983040b.json) |

- 五筆更新均確認 START、END、APP_READY 和全部 256 bytes 的已安裝 Metadata。每筆都觀察到 App 進入 Boot，更新後 UART0 印出 App 啟動標記及完成訊息。
- 獨立 Transfer 完成三輪 PING、ECHO、計數器及最終 INFO。UART0 紀錄中的三對 96-byte ECHO 內容相符，全程無 Flash 指令。
- Host Link retry 為 0，Host 錯誤計數差值無法比較。測試範圍為正常更新與 warm ENTER。獨立冷啟動、UART0 z/Z 和更新中斷復原另需驗證。
<!-- RH850_I2C_MEASURED_END -->

<!-- RH850_UART_MEASURED_BEGIN -->
<a id="rh850-uart-update-measurements"></a>

### UART ISP 實板量測

R7F701684、F24 Bridge、Host Link 與 Device UART 各為 115200／8-N-1，framed UART ISP。工程與接線見 [RH850 × UART 工程設定](uart-device.html#upgrade-rh850-uart)。

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 正式 App | 24,936 | 0x0381E090 | 37,438 | 1,962 | 40,529 | [摘要](data/rh850_uart_24936b.html) | [JSON](data/rh850_uart_24936b.json) |
| 64 KiB | 65,536 | 0xA2917A98 | 98,779 | 1,962 | 101,902 | [摘要](data/rh850_uart_65536b.html) | [JSON](data/rh850_uart_65536b.json) |
| 192 KiB | 196,608 | 0xDD67D0B1 | 295,662 | 2,987 | 299,908 | [摘要](data/rh850_uart_196608b.html) | [JSON](data/rh850_uart_196608b.json) |
| 448 KiB | 458,752 | 0x6CB00CE7 | 690,280 | 5,038 | 696,749 | [摘要](data/rh850_uart_458752b.html) | [JSON](data/rh850_uart_458752b.json) |
| 960 KiB | 983,040 | 0xC49C53D4 | 1,479,786 | 6,960 | 1,488,516 | [摘要](data/rh850_uart_983040b.html) | [JSON](data/rh850_uart_983040b.json) |

- 五筆更新均確認 START、END、APP_READY 及全部 256 bytes 的已安裝 Metadata<br>UART0 有五次更新完成與 App 啟動。首筆從 Boot 開始，後續四次 warm ENTER 均正常確認 Boot。
- 接線採 [RH850 接線速查](serial-device.html#rh850-uart-wiring)的獨立 RLIN31 資料與 RLIN30 Log 路徑，J21 3–4、5–6 保持移除。
- END 前、END ACK 後與更新結束的 Bridge RX error／drop 均為 0<br>Device UART error／drop／TX timeout 與 Host Link retry 亦為 0。backend abort 為 1，Host 通用計數比較為 UNAVAILABLE，保留各自範圍。
- Standalone UART Transfer 完成六輪 PING／ECHO／counter 及最終 INFO，全程無 Flash 指令。UART0 錄製範圍涵蓋後五組 96-byte ECHO，RX／TX 內容相符，每列八個 bytes<br>第一輪早於 UART0 錄製起點。[量測摘要](data/rh850_uart_transfer.html)／[來源 JSON 摘錄](data/rh850_uart_transfer.json)。
- Transfer 紀錄開頭另有 Host Link 開啟逾時<br>後續六輪 Device 通訊結果分開記錄。獨立冷啟動、UART0 z/Z、更新中斷與完整故障復原不在上述正常更新的確認範圍。
<!-- RH850_UART_MEASURED_END -->

<!-- RH850_XMODEM_MEASURED_BEGIN -->
<a id="rh850-xmodem-update-measurements"></a>

### Xmodem ISP 實板量測

R7F701684、F24 Bridge、Host Link 與 Device UART 各為 115200／8-N-1，XMODEM-CRC128。工程與接線見 [RH850 × Xmodem 工程設定](xmodem-device.html#upgrade-rh850-xmodem)。

| App BIN | Bytes | CRC32 | 寫入（ms） | App 確認（ms） | 總耗時（ms） | 量測摘要 | 來源報告 |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 正式 App | 26,108 | 0x9B31BF9D | 21,221 | 1,946 | 25,304 | [摘要](data/rh850_xmodem_26108b.html) | [JSON](data/rh850_xmodem_26108b.json) |
| 64 KiB | 65,536 | 0x4B316275 | 53,591 | 1,964 | 57,725 | [摘要](data/rh850_xmodem_65536b.html) | [JSON](data/rh850_xmodem_65536b.json) |
| 192 KiB | 196,608 | 0x7A06BCF1 | 160,987 | 2,989 | 166,241 | [摘要](data/rh850_xmodem_196608b.html) | [JSON](data/rh850_xmodem_196608b.json) |
| 448 KiB | 458,752 | 0xCBC3A972 | 377,163 | 5,038 | 384,626 | [摘要](data/rh850_xmodem_458752b.html) | [JSON](data/rh850_xmodem_458752b.json) |
| 960 KiB | 983,040 | 0xF72A285D | 808,758 | 6,927 | 818,449 | [摘要](data/rh850_xmodem_983040b.html) | [JSON](data/rh850_xmodem_983040b.json) |

- 五筆更新均確認 START、EOT、APP_READY 及全部 256 bytes 的已安裝 Metadata。UART0 記錄五次更新完成及 App 啟動<br>五次 warm ENTER 均正常確認 Boot。
- 測試時移除 J21 3–4、5–6 短路帽<br>完整切換與接線條件由 [RH850 接線速查](serial-device.html#rh850-uart-wiring)維護。
- EOT 前、EOT ACK 後及更新結束的 Bridge UART RX error／drop 均為 0<br>Device UART error／drop／TX timeout 亦為 0。Host Link retry 為 0<br>backend abort 計數為 1，與 RX error 分開記錄。
- Host 通用錯誤計數比較仍為 UNAVAILABLE，不代表已取得所有 bus counter 的乾淨比較。獨立冷啟動、UART0 z/Z、更新中斷及完整故障復原不在這五筆更新的確認範圍。
- Standalone Xmodem Transfer 於 2026-11-27 完成三輪 PING／96-byte ECHO／counter、CRC128 RAM streaming 及最終 INFO，未執行 Flash 指令。
- UART0 的 23 組 RX／TX 封包可依 sequence 與 command 配對，三組 ECHO 資料相符。每輪串流為 389 bytes、CRC32 `0x815B903C`，累計接收量依序為 389／778／1,167 bytes。
- 四次 Device UART 診斷快照中的 RX errors／drops／TX timeouts 均為 0。摘要與來源雜湊見 [Transfer 通訊摘要](data/rh850_xmodem_transfer.html)／[JSON 摘錄](data/rh850_xmodem_transfer.json)。
- 目前交付 HEX 已另行確認通過實板 Transfer Test。11/27 的逐封包擷取與目前 HEX 的實板確認分別記錄，以上三輪次數及封包統計僅對應 11/27 紀錄。
<!-- RH850_XMODEM_MEASURED_END -->

---

[上一主題：Flash、Metadata 與 CAN 封包參考](reference.html) · [指南入口](index.html) · [下一主題：Tool 操作與通訊驗證入口](tool-guides.html)
