[RA6 Bootloader](index.html) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Experiment data by interface

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/experiments.html) · [RH850](../slide_boot_loader_for_RH850/experiments.html) · [RA6](../slide_boot_loader_for_RA6/experiments.html) · [U5L](../slide_boot_loader_for_U5L/experiments.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

- [Evidence and confirmation scope](#experiment-scope)
- [Measurement conditions and sources](#measurement-method)
- [I2C ISP board measurements](#ra6m3-i2c-update-measurements)
- [I2C Custom Transfer board record](#ra6m3-i2c-transfer-measurements)
- [UART ISP board measurements](#ra6m3-uart-update-measurements)
- [UART Custom Transfer board record](#ra6m3-uart-transfer-measurements)
- [Xmodem ISP board measurements](#ra6m3-xmodem-update-measurements)
- [Xmodem Custom Transfer board record](#ra6m3-xmodem-transfer-measurements)

<a id="experiment-scope"></a>

## Experiment data and confirmed scope

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

Project existence, compilation and board acceptance are separate. Use each interface's measurement table and source records; UART results do not establish acceptance of another interface.

| Interface | Update records | Transfer records |
| --- | --- | --- |
| I2C | [Measurements and limits](#ra6m3-i2c-update-measurements) | [Standalone Transfer record](#ra6m3-i2c-transfer-measurements) |
| UART | [Measurements and limits](#ra6m3-uart-update-measurements) | [Standalone Transfer record](#ra6m3-uart-transfer-measurements) |
| Xmodem | [Measurements and limits](#ra6m3-xmodem-update-measurements) | [Standalone Transfer record](#ra6m3-xmodem-transfer-measurements) |

An em dash means unavailable data, rather than 0 ms, a failed update or an unimplemented project.

<a id="measurement-method"></a>

## Measurement conditions and sources

- Every interface uses the same fields: App BIN, Bytes, CRC32, write, App confirmation, total, measurement summary and source report.
- Timings use ms and the report definitions used by [RL78](../slide_boot_loader_for_RL78/experiments.html) and [RH850](../slide_boot_loader_for_RH850/experiments.html).
- Each record identifies EVM/MCU, Tool/firmware versions, Host/Device settings, image and report provenance.
- List default BIN and sized test BIN separately. List Transfer and physical Flash updates separately.
- Preserve COMPLETE/WARNING/FAIL/CANCELED and counters semantics from the report.
- Without board evidence, baud, BIN size and model timing do not establish measured values.

<a id="ra6m3-i2c-update-measurements"></a>

## I2C ISP board measurements

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 23,044 | 0x284BD661 | 39,533 | 1,977 | 42,651 | [Summary](data/ra6m3_i2c_23044b.html)<br>PASS | [JSON](data/ra6m3_i2c_23044b.json) |
| 64 KiB | 65,536 | 0xE7ABD0FE | 112,521 | 2,005 | 115,747 | [Summary](data/ra6m3_i2c_65536b.html)<br>PASS | [JSON](data/ra6m3_i2c_65536b.json) |
| 128 KiB | 131,072 | 0x36E3855F | 224,891 | 2,519 | 228,633 | [Summary](data/ra6m3_i2c_131072b.html)<br>PASS | [JSON](data/ra6m3_i2c_131072b.json) |
| 256 KiB | 262,144 | 0xA909CBC4 | 450,022 | 3,586 | 454,879 | [Summary](data/ra6m3_i2c_262144b.html)<br>PASS | [JSON](data/ra6m3_i2c_262144b.json) |
| 512 KiB | 524,288 | 0x7963D4E3 | 903,792 | 5,590 | 910,873 | [Summary](data/ra6m3_i2c_524288b.html)<br>PASS | [JSON](data/ra6m3_i2c_524288b.json) |
| 1024 KiB | 1,048,576 | 0x24872AF6 | 1,802,289 | 7,064 | 1,811,183 | [Summary](data/ra6m3_i2c_1048576b.html)<br>PASS | [JSON](data/ra6m3_i2c_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xF9B89CBA | 3,446,398 | 6,999 | 3,455,777 | [Summary](data/ra6m3_i2c_1998848b.html)<br>PASS | [JSON](data/ra6m3_i2c_1998848b.json) |

[Projects and wiring](i2c-device.html#upgrade-ra6m3-i2c).

- Conditions: EK-RA6M3 v1, IIC2, 100 kHz and 7-bit address `0x20`.
- The default App and 64 / 128 / 256 / 512 / 1024 / 1952 KiB test BIN images all report PASS.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- All six App → Boot transitions were confirmed by live Boot after a single ENTER.
- Tool reports `link_retries=0`. Host counter assessment remains UNAVAILABLE; this does not establish an error-free bus.
- Diagnostic text LOG_DROP on UART is separate from binary I2C packet loss. An incomplete trace cannot establish complete receive/transmit counts.
- Timings use `elapsed_ms` and phase values from each update report, rather than the previous result shown before the next operation.

<a id="ra6m3-i2c-transfer-measurements"></a>

## I2C Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed, each followed by a successful final live INFO refresh.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_i2c_transfer.json).
- The Transfer UART diagnostic capture contains six LOG_DROP notices. This observation limit is retained.

<a id="ra6m3-uart-update-measurements"></a>

## UART ISP board measurements

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 21,508 | 0x63DEEB13 | 32,247 | 1,897 | 35,240 | [Summary](data/ra6m3_uart_21508b.html)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x27EE7C6D | 98,229 | 1,929 | 101,315 | [Summary](data/ra6m3_uart_65536b.html)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xB56C86BF | 196,474 | 2,425 | 200,091 | [Summary](data/ra6m3_uart_131072b.html)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0xC1B93D70 | 392,838 | 3,498 | 397,576 | [Summary](data/ra6m3_uart_262144b.html)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xDF9C25FC | 785,917 | 5,547 | 792,899 | [Summary](data/ra6m3_uart_524288b.html)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x4B84C660 | 1,572,192 | 6,892 | 1,580,821 | [Summary](data/ra6m3_uart_1048576b.html)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0xFC4E4E56 | 2,999,119 | 6,925 | 3,008,372 | [Summary](data/ra6m3_uart_1998848b.html)<br>PASS | [JSON](data/ra6m3_uart_1998848b.json) |

[Projects and wiring](uart-device.html#upgrade-ra6m3-uart).

- Conditions: EK-RA6M3 v1, UART ISP, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- Every size in this table is PASS, with zero Bridge UART RX errors/drops and a value of 0 for both counters.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.

Previous measurement (separate from the table above): 1952 KiB / PASS_WITH_WARNINGS / Bridge RX errors +26. [JSON](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.json) / [HTML](data/ra6m3_uart_1998848b_previous_warning_9a4b6a33.html)

<a id="ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_uart_transfer.json).

<a id="ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP board measurements

Current measurement configuration: `RA6M3_BOOT_LOG_ENABLE=0`.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Production App | 22,532 | 0x457A8D3C | 35,800 | 3,217 | 42,509 | [Summary](data/ra6m3_xmodem_22532b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_22532b_log_off.json) |
| 64 KiB | 65,536 | 0xAFB8AF5F | 53,938 | 1,959 | 58,048 | [Summary](data/ra6m3_xmodem_65536b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b_log_off.json) |
| 128 KiB | 131,072 | 0xEB105964 | 104,673 | 2,472 | 109,344 | [Summary](data/ra6m3_xmodem_131072b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b_log_off.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 210,503 | 3,496 | 216,262 | [Summary](data/ra6m3_xmodem_262144b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b_log_off.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 416,448 | 5,543 | 424,415 | [Summary](data/ra6m3_xmodem_524288b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b_log_off.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 836,341 | 6,904 | 845,956 | [Summary](data/ra6m3_xmodem_1048576b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b_log_off.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,581,809 | 6,936 | 1,592,083 | [Summary](data/ra6m3_xmodem_1998848b_log_off.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_log_off.json) |

[Projects and wiring](xmodem-device.html#upgrade-ra6m3-xmodem).

- Conditions: EK-RA6M3 v1, XMODEM-CRC128, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and complete 256-byte installed metadata.
- Every size in this table is PASS, with zero Bridge UART RX errors/drops and a value of 0 for both counters.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.
- This table uses `RA6M3_BOOT_LOG_ENABLE=0`, with Boot startup, START, page and error text disabled.
- FACI command protection and complete-reply/reset gates remain enabled.
- Formal App and size tests come from the individually identified sessions. Timings are observations.

### Independent measurements with per-page Boot Log enabled

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 64 KiB | 65,536 | 0xAFB8AF5F | 57,463 | 1,928 | 61,496 | [Summary](data/ra6m3_xmodem_65536b.html)<br>PASS | [JSON](data/ra6m3_xmodem_65536b.json) |
| 128 KiB | 131,072 | 0xEB105964 | 115,023 | 2,473 | 119,698 | [Summary](data/ra6m3_xmodem_131072b.html)<br>PASS | [JSON](data/ra6m3_xmodem_131072b.json) |
| 256 KiB | 262,144 | 0x877B49A2 | 230,212 | 3,450 | 235,928 | [Summary](data/ra6m3_xmodem_262144b.html)<br>PASS | [JSON](data/ra6m3_xmodem_262144b.json) |
| 512 KiB | 524,288 | 0xE3B1B79D | 460,513 | 5,435 | 468,374 | [Summary](data/ra6m3_xmodem_524288b.html)<br>PASS | [JSON](data/ra6m3_xmodem_524288b.json) |
| 1024 KiB | 1,048,576 | 0x9793C633 | 922,089 | 6,908 | 931,758 | [Summary](data/ra6m3_xmodem_1048576b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x83503740 | 1,756,865 | 6,940 | 1,767,140 | [Summary](data/ra6m3_xmodem_1998848b.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b.json) |

- These timings include per-page text output and remain separate from current Boot-Log-off measurements.

### Other confirmed updates (Boot Log setting not independently observed)

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1952 KiB | 1,998,848 | 0x83503740 | 3,226,331 | 6,956 | 3,238,491 | [Summary](data/ra6m3_xmodem_1998848b_additional_05bae1ee.html)<br>PASS | [JSON](data/ra6m3_xmodem_1998848b_additional_05bae1ee.json) |

- 1952 KiB / 3,238,491 ms / Tool `link_retries=1`.
- `link_retries` is not a Device XMODEM retransmission count and does not establish the cause of timing differences.

Earlier formal App measurement: 22,532 bytes, 21,470 ms, PASS. It used the earlier Boot without per-page Log and is separate from the current table. [JSON](data/ra6m3_xmodem_22532b_previous_default_3e851280.json) / [HTML](data/ra6m3_xmodem_22532b_previous_default_3e851280.html)

<a id="ra6m3-xmodem-transfer-measurements"></a>

## Xmodem Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_xmodem_transfer.json).
- All three XMODEM-CRC128 RAM-sink streams passed.

---

[RA6 Bootloader](index.html) · [Chapters](index.html#reader-tasks)
