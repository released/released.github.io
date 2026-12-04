[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Experiments by interface

- [Evidence and confirmation scope](#experiment-scope)
- [Measurement conditions and sources](#measurement-method)
- [I2C ISP board measurements](#ra6m3-i2c-update-measurements)
- [UART ISP board measurements](#ra6m3-uart-update-measurements)
- [UART Custom Transfer board record](#ra6m3-uart-transfer-measurements)
- [Xmodem ISP board measurements](#ra6m3-xmodem-update-measurements)

<a id="experiment-scope"></a>

## Evidence and confirmation scope

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

Project existence, compilation and board acceptance are separate. Use each interface's measurement table and source records; UART results do not establish acceptance of another interface.

| Interface | Update records | Transfer records |
| --- | --- | --- |
| I2C | [Measurements](#ra6m3-i2c-update-measurements) | No board record |
| UART | [Measurements and limits](#ra6m3-uart-update-measurements) | [Standalone Transfer record](#ra6m3-uart-transfer-measurements) |
| Xmodem | [Measurements](#ra6m3-xmodem-update-measurements) | No board record |

An em dash means unavailable data, rather than 0 ms, a failed update or an unimplemented project.

<a id="measurement-method"></a>

## Measurement conditions and sources

- Every interface uses the same fields: App BIN, Bytes, CRC32, write, App confirmation, total, measurement summary and source report.
- Timings use ms and the report definitions used by [RL78](../slide_boot_loader_for_RL78/experiments.html?lang=en) and [RH850](../slide_boot_loader_for_RH850/experiments.html?lang=en).
- Each record identifies EVM/MCU, Tool/firmware versions, Host/Device settings, image and report provenance.
- Separate default and sized BINs, and separate Transfer from physical Flash updates.
- Preserve COMPLETE/WARNING/FAIL/CANCELED and counter semantics from the report.
- Without board evidence, baud, image size and model timing are not measurement values.

<a id="ra6m3-i2c-update-measurements"></a>

## I2C ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No board record | — | — | — | — | — | No summary | No source report |

[Projects and wiring](i2c-device.html?lang=en#upgrade-ra6m3-i2c).

<a id="ra6m3-uart-update-measurements"></a>

## UART ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Formal App | 21,508 | 0xEB51EA52 | 32,264 | 1,896 | 35,288 | [Summary](data/ra6m3_uart_21508b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_21508b.json) |
| 64 KiB | 65,536 | 0x72615DDB | 98,263 | 1,880 | 101,286 | [Summary](data/ra6m3_uart_65536b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_65536b.json) |
| 128 KiB | 131,072 | 0xE24882B4 | 196,669 | 2,392 | 200,252 | [Summary](data/ra6m3_uart_131072b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_131072b.json) |
| 256 KiB | 262,144 | 0x5EAF8A4A | 393,276 | 3,496 | 398,045 | [Summary](data/ra6m3_uart_262144b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_262144b.json) |
| 512 KiB | 524,288 | 0xAF64D217 | 787,390 | 5,465 | 794,286 | [Summary](data/ra6m3_uart_524288b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_524288b.json) |
| 1024 KiB | 1,048,576 | 0x5C4C463C | 1,573,260 | 6,937 | 1,581,950 | [Summary](data/ra6m3_uart_1048576b.html?lang=en)<br>PASS | [JSON](data/ra6m3_uart_1048576b.json) |
| 1952 KiB | 1,998,848 | 0x9FE53D1C | 2,998,873 | 6,953 | 3,008,154 | [Summary](data/ra6m3_uart_1998848b.html?lang=en)<br>PASS_WITH_WARNINGS<br>Bridge RX errors +26 | [JSON](data/ra6m3_uart_1998848b.json) |

[Projects and wiring](uart-device.html?lang=en#upgrade-ra6m3-uart).

- Conditions: EK-RA6M3 v1, UART ISP, 115200 / 8-N-1.
- Every record confirms END CRC, APP_READY and all 256 installed metadata bytes.
- The 1952 KiB case remains PASS_WITH_WARNINGS with 26 Bridge RX errors; the other six are PASS.
- Host counter assessment is UNAVAILABLE and does not establish a clean bus.
- Diagnostic LOG_DROP and binary UART RX drops have separate meanings.

<a id="ra6m3-uart-transfer-measurements"></a>

## UART Custom Transfer board record

- Three PING / 96-byte ECHO / counters tests passed.
- Standalone Transfer loads no App BIN and writes no Flash.
- [Source identity and SHA256](data/ra6m3_uart_transfer.json).

<a id="ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No board record | — | — | — | — | — | No summary | No source report |

[Projects and wiring](xmodem-device.html?lang=en#upgrade-ra6m3-xmodem).

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
