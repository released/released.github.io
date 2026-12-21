[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html)

<a id="article_top"></a>

# Experiment data by interface

Find board records, measurement conditions, reports, and confirmed scope by interface and MCU.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/experiments.html) · [RH850](../slide_boot_loader_for_RH850/experiments.html) · [RA6](../slide_boot_loader_for_RA6/experiments.html) · [U5L](../slide_boot_loader_for_U5L/experiments.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Experiment data and confirmed scope | [Read](#experiment-scope) | [RH850](../slide_boot_loader_for_RH850/experiments.html#experiment-scope) |
| App BIN update duration reference | [Read](#guide-app-development-8) | [RH850](../slide_boot_loader_for_RH850/experiments.html#guide-app-development-8) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="experiment-scope"></a>

## Experiment data and confirmed scope

- Each table preserves the selected image, transport conditions, result, and limits.
- Project availability and board confirmation are separate facts.
- An unlisted record does not imply either an unimplemented combination or a validated one.


| Interface | MCU/data | Direct entry |
| --- | --- | --- |
| CAN | [F13](#rl78-f13-can-update-measurements)、[F24](#rl78-f24-can-update-measurements) | [Measurement conditions](#device-update-timing) |
| CAN FD | [F24](#rl78-f24-can-fd-update-measurements) | [Projects and conditions](can-fd-device.html) |
| I2C | [F13](#f13-i2c-update-measurements)／[F24](#f24-i2c-update-measurements)／[G16](#g16-i2c-update-measurements)／[G22](#g22-i2c-update-measurements) | [Projects and mechanisms](i2c-device.html) |
| UART | [F13](#f13-uart-update-measurements)／[F24](#f24-uart-update-measurements)／[G16](#g16-uart-update-measurements)／[G22](#g22-uart-update-measurements) | [Projects and mechanisms](uart-device.html) |
| Xmodem | [F13](#f13-xmodem-update-measurements)／[F24](#f24-xmodem-update-measurements)／[G16](#g16-xmodem-update-measurements)／[G22](#g22-xmodem-update-measurements) | [Projects and mechanisms](xmodem-device.html) |
| Other project combinations | No board update record listed in this guide | [Select a project by interface](index.html#boot-interfaces) |

Tables show the Tool programming phase, App confirmation, and total time in milliseconds. An em dash indicates a value missing from the original record. Summaries list supported phase data; source reports link to publishable JSON field extracts.

<a id="device-update-timing"></a>

<a id="guide-app-development-8"></a>

### App BIN update duration reference

Each measurement uses the Tool report's `elapsed_ms` as total duration, in milliseconds.
Total time includes workflow checks, transfer and Flash erase/programming, END CRC, App startup confirmation, and cleanup. It is not pure Flash programming speed.
Actual duration also depends on the Host Link UART, computer, and communication conditions.

Classical CAN uses **500 kbit/s**.
CAN FD entries use **nominal 500 kbit/s / data 2 Mbit/s / BRS enabled**. The entire transfer does not run at 500 kbit/s.

- Each row is the actual App BIN length, including vectors, metadata, code/padding, and CRC.
- 1 KiB＝1024 bytes。


##### F13 measurement conditions and sources

| Item | Measured conditions used in this table |
| --- | --- |
| Date/MCU | 2026-11-02／RL78/F13 R5F10BMG |
| Host Link UART／CAN | 115200 baud／Classical CAN 500 kbit/s |
| Detailed trace | None of the four corresponding Log files contains per-frame `TRACE UART`/`TRACE CAN` records |
| Tool／Host firmware | 0.1.0.0114／Host 1.8.1、build 20261023 |
| Device Boot／App | Boot 1.7.2、build 20261022／App 1.6.1、build 20261017 |
| Test image contents | Original App and derived test BIN files padded with `0xFF`, with length and CRC32 updated |
| Update completion criteria | All four are PASS: END CRC, APP_READY/live image comparison, and CAN_STOP confirmation pass<br>Each Device UART capture shows App startup and a continually incrementing timer |
| Retries/recorded Host errors | All four have `link_retries=0`<br>UART overflow and CAN lost/warning/passive/bus-off/recovery/TX failure deltas are 0 |

Original update-report filenames are retained in individual summaries and JSON extracts.
- The Tool Log is `firmware_upgrade_tool_20261102_165702_065_63508_2.log`.
- The Device UART is `20261102_165055_1.log`.


<a id="rl78-f13-can-update-measurements"></a>

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 20,320 | 0xCD08B2B9 | — | — | 13,458 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_20320b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_20320b.json) |
| 24 KiB | 24,576 | 0x51F4F5C7 | — | — | 15,586 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_24576b.json) |
| 56 KiB | 57,344 | 0xED614B1F | — | — | 32,332 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_57344b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_57344b.json) |
| 119 KiB | 121,856 | 0xAC872843 | — | — | 65,778 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_121856b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f13_can_121856b.json) |

##### F24 Classical CAN measurement conditions and sources

| Item | Measured conditions used in this table |
| --- | --- |
| Date/MCU | 2026-11-02／RL78/F24 R7F124FPJ5xFB |
| Host Link UART／CAN | 115200 baud／Classical CAN 500 kbit/s |
| Per-frame recording | The corresponding Log has no `TRACE UART`/`TRACE CAN` records |
| Tool／Host firmware | 0.1.0.0114／Host 1.8.1、build 20261023 |
| Device Boot／App | Boot 1.1.1、build 20261022／App 1.0.3、build 20261019 |
| Test image contents | Original App and derived test BIN files padded with `0xFF`, with length and CRC32 updated |
| Update completion criteria | All six are PASS: END CRC, APP_READY/live image comparison, and CAN_STOP confirmation pass<br>Each Device UART capture shows App startup and a continually incrementing timer |
| Retries/recorded Host errors | All six have `link_retries=0`<br>UART overflow and CAN lost/warning/passive/bus-off/recovery/TX failure deltas are 0 |

Original update-report filenames are retained in individual summaries and JSON extracts.
- The Tool Log is `firmware_upgrade_tool_20261102_175402_275_63508_5.log`.
- The Device UART is `20261102_175038_1.log`.
- Tables show actual duration for the entire operation. Diagnostic details remain in the original reports.


<a id="rl78-f24-can-update-measurements"></a>

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 4,252 | 0xCB558EB5 | — | — | 5,253 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_4252b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_4252b.json) |
| 8 KiB | 8,192 | 0x1C3D3D65 | — | — | 7,240 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_8192b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_8192b.json) |
| 24 KiB | 24,576 | 0x53023D7D | — | — | 15,551 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_24576b.json) |
| 56 KiB | 57,344 | 0xAC393491 | — | — | 32,211 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_57344b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_57344b.json) |
| 120 KiB | 122,880 | 0xBD9980C1 | — | — | 65,912 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_122880b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_122880b.json) |
| 247 KiB | 252,928 | 0x2E5DCE5B | — | — | 132,962 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_252928b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_252928b.json) |

##### F24 CAN FD measurement conditions and sources

- 2026-11-02，RL78/F24 R7F124FPJ5xFB。
- Host Link UART 115200 baud; CAN FD nominal 500 kbit/s, data 2 Mbit/s, BRS enabled.
- Tool 0.1.0.0114，Host firmware 1.8.1／build 20261023，Device Boot 1.2.1／build 20261022、App 1.0.4／build 20261020。


- Test images are the original App and derived BIN files padded with `0xFF`, with length and CRC32 updated.
- All six are PASS: END CRC, APP_READY/live image comparison, and CAN_STOP confirmation pass.
- Each Device UART capture shows App startup and a continually incrementing timer.
- All six have `link_retries=0`.
- UART overflow and CAN lost/warning/passive/bus-off/recovery/TX failure deltas are all 0.
- The corresponding Tool Log has no per-frame `TRACE UART`/`TRACE CAN` records.


Original update-report filenames are retained in individual summaries and JSON extracts.
- The Tool Log is `firmware_upgrade_tool_20261102_180627_598_63508_7.log`.
- The Device UART is `20261102_180636_1.log`.
- Tables show actual duration for the entire operation. Diagnostic details remain in the original reports.
- Measurement conditions are defined by the Tool and firmware above.
- Different configurations require separate measurements.


<a id="rl78-f24-can-fd-update-measurements"></a>

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 4,780 | 0x2089154D | — | — | 5,527 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_4780b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_4780b.json) |
| 8 KiB | 8,192 | 0xD9EE0401 | — | — | 7,266 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_8192b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_8192b.json) |
| 24 KiB | 24,576 | 0x5DF8A8EB | — | — | 15,590 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_24576b.json) |
| 56 KiB | 57,344 | 0xB96554B0 | — | — | 32,232 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_57344b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_57344b.json) |
| 120 KiB | 122,880 | 0x8E554348 | — | — | 65,894 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_122880b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_122880b.json) |
| 247 KiB | 252,928 | 0x8AAD47CE | — | — | 133,070 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_252928b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/rl78_f24_can_fd_252928b.json) |

##### Related references

- [CAN update protocol and per-byte packet format](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference)
- [Complete Boot IRQ table and App software dispatch](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-ownership)
- [Software dispatch timing and stack cost](https://released.github.io/slide_boot_loader_for_RL78/#device-irq-dispatch-cost)
- [Boot installation and Flash trailing protection](https://released.github.io/slide_boot_loader_for_RL78/#device-debug-monitor): when CS+ installs the Boot, the App limit is 119/247 KiB. The final 1 KiB is reserved for the erase block containing the debug monitor. The full 120/248 KiB requires adjusting the matching projects, and the **Boot must be installed with RFP**.

<a id="experiment-i2c"></a>

## I2C

<!-- F13_I2C_MEASURED_BEGIN -->
<a id="f13-i2c-update-measurements"></a>

### F13 I2C update measurements and scope

- Conditions: R5F10BMG, F24 bridge, I2C 100 kHz / 7-bit 0x20, and Host Link 115200.
- Tool 0.1.0.138、Host FW 1.8.1／build 20261023。
- Time is in milliseconds.


| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 12,316 | 0x242F24AE | 21,071 | 1,990 | 24,127 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_12316b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_12316b.json) |
| 24 KiB | 24,576 | 0xBC9F37C2 | 42,026 | 2,007 | 45,238 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_24576b.json) |
| 56 KiB | 57,344 | 0x20681ABC | 98,240 | 2,150 | 101,918 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_57344b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_57344b.json) |
| 119 KiB | 121,856 | 0x5CA665EA | 208,912 | 3,385 | 214,357 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_121856b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/f13_i2c_121856b.json) |

- All four images receive successful START/END replies and APP_READY, with all 256-byte installed metadata matched<br>UART0 captures show corresponding boot-validated startup and subsequent counter output.
- The 119 KiB App has four I2C_NACK results during post-restart read-only confirmation, then confirms successfully<br>Host Link retries=0 does not imply that every I2C query succeeds on its first attempt.
- Host counter assessment is UNAVAILABLE, assessed separately from update PASS<br>Total duration uses this report's elapsed_ms rather than the previous Result/Elapsed still displayed when loading the next BIN.
- Results cover normal updates and post-restart confirmation for those four images<br>Cold startup, power-loss/fault recovery, other rates, and other MCU models require separate confirmation.
<!-- F13_I2C_MEASURED_END -->

<!-- F24_I2C_MEASURED_BEGIN -->
<a id="f24-i2c-update-measurements"></a>

### F24 I2C App update measurements

- Conditions: F24 device R7F124FPJ5xFB, F24 bridge, I2C 100 kHz / 7-bit 0x20, and Host Link 115200.
- Tool 0.1.0.138。
- Host FW 1.8.1／build 20261023。
- The table uses actual fields from six selected update reports. Time is in milliseconds.


| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 6,960 | 0xF371CA90 | 12,566 | 1,990 | 15,666 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_6960b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_6960b.json) |
| 8 KiB | 8,192 | 0xB4659C80 | 14,711 | 2,074 | 17,890 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_8192b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_8192b.json) |
| 24 KiB | 24,576 | 0xC53DC866 | 44,282 | 1,994 | 47,493 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_24576b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_24576b.json) |
| 56 KiB | 57,344 | 0xAD51426F | 99,547 | 2,039 | 103,055 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_57344b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_57344b.json) |
| 120 KiB | 122,880 | 0x430CAE5A | 215,953 | 2,806 | 220,635 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_122880b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_122880b.json) |
| 247 KiB | 252,928 | 0x28C0D304 | 439,099 | 4,536 | 446,359 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_252928b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_i2c_252928b.json) |

- All six images receive successful START/END replies and APP_READY, with all 256-byte installed metadata matched<br>The independent UART0 Log shows corresponding boot-validated startup text and subsequent counter output.
- Total duration uses the report's elapsed_ms, including Metadata, START, WRITE, END CRC, App confirmation, and workflow overhead<br>It does not use the previous Result/Elapsed retained on the BIN loading screen.
- During post-restart read-only confirmation, the 120/247 KiB images have 2/7 I2C_NACK observations respectively, then both confirm the App. A report link_retries of 0 does not mean all I2C queries succeeded on the first attempt.
- Host counter assessment is UNAVAILABLE and cannot establish an error-free bus<br>This is assessed separately from image/App confirmation.
- The largest tested App is 247 KiB and does not enter the final 1 KiB reservation. Results apply to these images and wiring conditions<br>Cold startup, power-loss recovery, fault injection, other MCU models, and other rates need separate validation.
<!-- F24_I2C_MEASURED_END -->

<!-- G16_I2C_MEASURED_BEGIN -->
<a id="g16-i2c-update-measurements"></a>

### G16 I2C App update measurements

Matching wiring, operation steps, and Boot/App workflows are in [G16 × I2C](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-g16-i2c).

- Device：R5F121BCAFP，HOCO／CPU 16 MHz<br>F24 bridge<br>I2C 100 kHz／7-bit 0x20<br>Host Link 115200。Tool 0.1.0.139，Host FW 1.8.1 build 20261023。
- Both reports match the corresponding BIN length and CRC32; SHA256 identifies the images and source reports. START/END, complete accepted bytes, APP_READY, and all 256-byte installed metadata are confirmed.
- The independent UART0 capture contains two boot-validated/update completed sequences and subsequent counter output<br>Read-only metadata replies match the 256 bytes in each of the two BIN files.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 12,116 | 0x275F9435 | 20,736 | 1,992 | 23,959 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_i2c_12116b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_i2c_12116b.json) |
| 23 KiB | 23,552 | 0xA8948137 | 40,147 | 2,039 | 43,606 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_i2c_23552b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_i2c_23552b.json) |

- The maximum complete App BIN is 23 KiB, extending through `0x07BFF`<br>The Boot 8 KiB and trailing `0x07C00..0x07FFF` reservation are outside the App update range.
- The second update returns from the running App to the Boot through ENTER. Its UART0 capture shows ENTER RX without a corresponding TX trace<br>The Tool's Boot confirmation and later successful update are recorded separately; no cause of the missing reply is inferred.
- Host counter assessment is **UNAVAILABLE** and Host Link retry is 0<br>No App-confirmation I2C_NACK is observed in this section, but that does not establish zero errors across all bus counters throughout the operation.
- This standalone Transfer capture covers Discover/INFO and one RX/TX pair, 8 bytes per row, with no Flash commands<br>The capture does not establish PING/ECHO/counters. [Discover summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_i2c_transfer.html)
- Results cover normal post-update App confirmation. Manual UART0 z/Z reset, cold startup, power-loss recovery, other interfaces/models, and fault injection require separate validation.
<!-- G16_I2C_MEASURED_END -->

<a id="g22-i2c-update-measurements"></a>

### G22 I2C ISP App update measurements

R7F102GGE2DFB (`0x022B`), I2C 100 kHz / 7-bit `0x20`, Host Link 115200. Matching projects: [G22 I2C ISP engineering](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#upgrade-g22-i2c).

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 11,848 | 0x0A733A2D | 20,218 | 1,990 | 23,314 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_11848b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_11848b.json) |
| 24 KiB | 24,576 | 0x9AB171EA | 43,562 | 1,992 | 46,786 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_24576b.json) |
| 54 KiB | 55,296 | 0xD1D2F9F3 | 94,673 | 2,086 | 98,235 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_55296b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_i2c_55296b.json) |

- All three updates confirm START/END, obtain APP_READY, and match all 256 bytes of installed metadata. UART0 records three App startups after Boot handoff. The last two return from the running App to the Boot through ENTER.
- Standalone I2C Transfer passes PING/ECHO/counters and final INFO queries three times. UART0-paired 96-byte ECHO transmit/receive data matches. No Flash commands are executed.
- The three update reports have Host Link retries of 0 and Host comparison counters of UNAVAILABLE. Cold power-on and power-loss recovery need separate validation.

<a id="experiment-uart"></a>

## UART

<!-- F13_UART_MEASURED_BEGIN -->
<a id="f13-uart-update-measurements"></a>

### F13 UART ISP App update measurements

- Device: R5F10BMG<br>F24 bridge<br>Device UART1 and Host Link each use 115200/8-N-1. Tool 0.1.0.139; Host FW 1.8.1 build 20261023.
- All four reports match actual BIN size, CRC32, and SHA256. START, END/EOT, complete accepted bytes, APP_READY, and all 256-byte installed metadata are confirmed.
- UART0 contains four boot-validated/update completed sequences, subsequent counter output, and complete framed RX/TX<br>payload uses 8 bytes per row.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 10,556 | 0x3B0DE7F8 | 15,750 | 1,944 | 18,761 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_10556b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_10556b.json) |
| 24 KiB | 24,576 | 0xB83A5B58 | 36,784 | 1,960 | 39,940 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_24576b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_24576b.json) |
| 56 KiB | 57,344 | 0xECDEFE67 | 85,957 | 2,024 | 89,445 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_57344b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_57344b.json) |
| 119 KiB | 121,856 | 0xF6C3BBE1 | 182,768 | 3,209 | 188,001 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_121856b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_121856b.json) |

- Post-update Device UART snapshots have RX errors/drops/TX timeouts of 0<br>Bridge UART1 deltas RX errors/drops are 0; each records backend aborts=1. abort counts and Device UART errors are separate observations.
- Host counter assessment is **UNAVAILABLE** and Host Link retry is 0<br>This does not establish zero errors across all Host counters throughout the operation.
- Standalone Transfer passes PING/ECHO/counters with no Flash commands. The 8 UART0 RX/TX pairs match in sequence, command, payload, and eight-byte row formatting. [Transfer summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_uart_transfer.html)
- Cumulative Device RX errors is **1159** both before and after the successful Transfer segment; drops/TX timeouts are 0<br>Do not subtract across runs from the post-update App's 0. An earlier Host command 0x61 INTERNAL_ERROR is also recorded<br>Its cause is not established by this evidence.
- This batch covers normal post-update App confirmation<br>Manual z/Z reset, cold startup, power loss, and other models require separate validation.
<!-- F13_UART_MEASURED_END -->

<!-- F24_UART_MEASURED_BEGIN -->
<a id="f24-uart-update-measurements"></a>

### F24 UART App update measurements

- Device：R7F124FPJ5xFB<br>F24 bridge<br>UART1 115200／8-N-1，Host Link 115200。
- Tool 0.1.0.139<br>Host FW 1.8.1 build 20261023. Six independent reports match the actual BIN size/CRC32.
- All six START/END outcomes are confirmed; accepted bytes equals image size<br>APP_READY and all 256-byte installed metadata match. UART0 contains boot-validated, update completed, and subsequent counter output.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 6,724 | 0x4ACC44A0 | 10,573 | 1,930 | 13,615 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_6724b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_6724b.json) |
| 8 KiB | 8,192 | 0xD010D86C | 12,208 | 1,946 | 15,187 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_8192b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_8192b.json) |
| 24 KiB | 24,576 | 0xC314EE41 | 36,835 | 1,961 | 39,942 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_24576b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_24576b.json) |
| 56 KiB | 57,344 | 0x0E39C491 | 86,038 | 1,962 | 89,369 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_57344b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_57344b.json) |
| 120 KiB | 122,880 | 0x380AF100 | 184,479 | 2,635 | 188,949 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_122880b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_122880b.json) |
| 247 KiB | 252,928 | 0x7FBF91B0 | 380,445 | 9,557 | 392,734 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_252928b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_uart_252928b.json) |

- Device UART RX errors, RX drops, and TX timeouts are all 0<br>These fields are snapshots from that Device run.
- Host counter assessment is **UNAVAILABLE**, which does not establish an error-free Host throughout the operation<br>Host Link retry is 0.
- Read-only App confirmation for the 247 KiB image has 37 Host BUSY observations and eventually succeeds<br>No Flash START/END is resent.
- Both UART Custom Transfer and standalone Xmodem Transfer have successful records<br>Xmodem Boot/App updates and UART0 trace evidence are owned by [F24 Xmodem update measurements](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html#f24-xmodem-update-measurements).
- This table covers normal updates and App confirmation after software restart<br>Cold startup, power loss, and other fault recovery are not inferred from these records.
<!-- F24_UART_MEASURED_END -->

<!-- G16_UART_MEASURED_BEGIN -->
<a id="g16-uart-update-measurements"></a>

### G16 UART ISP App update measurements

Matching projects, wiring, and Boot/App mechanisms are in [G16 × UART ISP](uart-device.html#upgrade-g16-uart).

- Device: R5F121BCAFP; HOCO/CPU 16 MHz<br>F24 bridge<br>Device UART1 and Host Link each use 115200/8-N-1. Tool 0.1.0.146; Host FW 1.8.1 build 20261023.
- Both reports match actual BIN length and CRC32; SHA256 identifies source reports and images. START, END/EOT, complete accepted bytes, APP_READY, and all 256-byte installed metadata are confirmed.
- Each UART0 capture contains two boot-validated/update completed sequences, subsequent counter output, and complete RX/TX. payload uses at most 8 bytes per row<br>The four-page metadata combinations match the 256 bytes of their two BIN files.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 10,240 | 0x2DCD9F43 | 15,271 | 1,944 | 18,359 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_uart_10240b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_uart_10240b.json) |
| 23 KiB | 23,552 | 0x690C64C4 | 35,247 | 1,945 | 38,577 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_uart_23552b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_uart_23552b.json) |

- The maximum complete App BIN is 23 KiB, extending through `0x07BFF`<br>The Boot 8 KiB and `0x07C00..0x07FFF` reservation are outside the App update range. The second image updates by returning from the running App to the Boot through ENTER.
- Post-update Device UART snapshots have RX errors/drops/TX timeouts of 0<br>Bridge RX errors/drops are 0, while backend aborts=1 is retained. Host counter assessment is **UNAVAILABLE** and Host Link retry is 0; no all-operation zero-error claim is inferred.
- Standalone UART Transfer passes PING/ECHO/counters and final INFO three times, with no Flash commands. [Transfer summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_uart_transfer.html)
- Cumulative Device RX errors stays at **119** during the successful Transfer segment; drops/TX timeouts are 0<br>This batch has no Transfer UART0 capture, and values cannot be subtracted across runs from the App's 0.
- Results cover normal post-update App confirmation<br>Manual z/Z reset, cold startup, power-loss recovery, and other interfaces/models need separate validation.
<!-- G16_UART_MEASURED_END -->

<!-- G22_UART_MEASURED_BEGIN -->
<a id="g22-uart-update-measurements"></a>

### G22 UART ISP App update measurements

R7F102GGE2DFB (`0x022B`); Device UART and Host Link both use 115200, 8-N-1. Matching projects: [G22 UART ISP engineering](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#upgrade-g22-uart).

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 9,956 | 0xD66CF93F | 14,886 | 1,944 | 17,897 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_9956b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_9956b.json) |
| 24 KiB | 24,576 | 0x5174BBF4 | 36,784 | 1,944 | 39,939 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_24576b.json) |
| 54 KiB | 55,296 | 0xAF4A3CD9 | 82,950 | 1,993 | 86,435 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_55296b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_uart_55296b.json) |

- All three updates confirm START and END; `APP_READY` and 256 bytes of installed metadata match. The last two use ENTER from the App to return to the Boot. Host Link retries are 0; Host comparison counters are UNAVAILABLE.
- All three Discover operations for Custom Transfer return INFO and UART diagnostics. Cumulative Device RX errors snapshots are 182; drops and TX timeouts are 0.
<!-- G22_UART_MEASURED_END -->

<a id="experiment-xmodem"></a>

## Xmodem

<!-- F13_XMODEM_MEASURED_BEGIN -->
<a id="f13-xmodem-update-measurements"></a>

### F13 Xmodem App update measurements

- Device: R5F10BMG<br>F24 bridge<br>Device UART1 and Host Link each use 115200/8-N-1. Tool 0.1.0.139; Host FW 1.8.1 build 20261023.
- All four reports match actual BIN size, CRC32, and SHA256. START, END/EOT, complete accepted bytes, APP_READY, and all 256-byte installed metadata are confirmed.
- UART0 contains four boot-validated/update completed sequences, subsequent counter output, and complete framed RX/TX<br>payload uses 8 bytes per row.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 12,636 | 0xAA86D072 | 11,108 | 1,944 | 15,143 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_12636b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_12636b.json) |
| 24 KiB | 24,576 | 0xE9D0D471 | 21,721 | 1,958 | 25,862 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_24576b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_24576b.json) |
| 56 KiB | 57,344 | 0x7CE73F18 | 51,094 | 2,022 | 55,588 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_57344b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_57344b.json) |
| 119 KiB | 121,856 | 0x99707C5E | 108,767 | 3,208 | 115,010 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_121856b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_121856b.json) |

- Post-update Device UART snapshots have RX errors/drops/TX timeouts of 0<br>Bridge UART1 deltas RX errors/drops are 0; each records backend aborts=1. abort counts and Device UART errors are separate observations.
- Host counter assessment is **UNAVAILABLE** and Host Link retry is 0<br>This does not establish zero errors across all Host counters throughout the operation.
- Standalone Transfer passes PING/ECHO/counters and CRC128 streaming, with no Flash commands. The 11 UART0 RX/TX pairs match in sequence, command, payload, and eight-byte row formatting. [Transfer summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f13_xmodem_transfer.html)
- Cumulative Device RX errors is **658** both before and after the successful Transfer segment; drops/TX timeouts are 0<br>Do not subtract across runs from the post-update App's 0.
- This batch covers normal post-update App confirmation<br>Manual z/Z reset, cold startup, power loss, and other models require separate validation.
<!-- F13_XMODEM_MEASURED_END -->

<!-- F24_XMODEM_MEASURED_BEGIN -->
<a id="f24-xmodem-update-measurements"></a>

### F24 Xmodem App update measurements

- Device：R7F124FPJ5xFB<br>F24 bridge<br>UART1 115200／8-N-1，Host Link 115200。
- Tool 0.1.0.139<br>Host FW 1.8.1 build 20261023. Six independent reports match the actual BIN size/CRC32.
- All six START/END outcomes are confirmed; accepted bytes equals image size<br>APP_READY and all 256-byte installed metadata match. UART0 contains boot-validated, update completed, and subsequent counter output.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 7,856 | 0xEF1D2B2A | 6,883 | 1,944 | 10,851 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_7856b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_7856b.json) |
| 8 KiB | 8,192 | 0x95861932 | 7,155 | 1,956 | 11,138 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_8192b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_8192b.json) |
| 24 KiB | 24,576 | 0x69911C74 | 21,464 | 1,943 | 25,544 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_24576b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_24576b.json) |
| 56 KiB | 57,344 | 0x58E90533 | 50,549 | 1,958 | 54,884 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_57344b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_57344b.json) |
| 120 KiB | 122,880 | 0x5C936D4C | 108,125 | 2,648 | 113,598 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_122880b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_122880b.json) |
| 247 KiB | 252,928 | 0x819F52E5 | 222,702 | 9,531 | 235,969 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_252928b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_252928b.json) |

- Device UART RX errors, RX drops, and TX timeouts are all 0<br>These fields are snapshots from that Device run.
- Host counter assessment is **UNAVAILABLE**, which does not establish an error-free Host throughout the operation<br>Host Link retry is 0.
- Read-only App confirmation for the 247 KiB image has 37 Host BUSY observations and eventually succeeds<br>No Flash START/END is resent.
- Standalone Xmodem Transfer passes PING, 96-byte ECHO, 389-byte CRC32 sink/CRC128 streaming, and counters<br>The 9 framed RX/TX pairs in UART0 can be cross-checked for sequence/command, complete payload, and 8 bytes per row. [Transfer summary](https://released.github.io/slide_simple_renesas_isp_tool/data/f24_xmodem_transfer.html)
- Device UART RX errors is **44** both before and after the successful Transfer segment; RX drops/TX timeouts are 0<br>These are cumulative snapshots from the same run. They do not establish an entirely error-free run and cannot be subtracted across runs from the post-update App's 0.
- The original connection phase has a Host command 0x61 TIMEOUT and read interruption 995<br>The above Transfer passes occur only after another Open + Probe. These records do not establish the error causes.
- All six App restarts have boot-validated, update completed, UART0 console, and subsequent counter output<br>The supplied log contains no manual z/Z reset messages; feature advertisement is not treated as board evidence of that operation.
- This table covers normal updates and App confirmation after software restart<br>Cold startup, power loss, and other fault recovery are not inferred from these records.
<!-- F24_XMODEM_MEASURED_END -->

<!-- G16_XMODEM_MEASURED_BEGIN -->
<a id="g16-xmodem-update-measurements"></a>

### G16 Xmodem App update measurements

Matching projects, wiring, and Boot/App mechanisms are in [G16 × Xmodem](xmodem-device.html#upgrade-g16-xmodem).

- Device: R5F121BCAFP; HOCO/CPU 16 MHz<br>F24 bridge<br>Device UART1 and Host Link each use 115200/8-N-1. Tool 0.1.0.146; Host FW 1.8.1 build 20261023.
- All three reports match actual BIN length and CRC32; SHA256 identifies source reports and images. START, END/EOT, complete accepted bytes, APP_READY, and all 256-byte installed metadata are confirmed.
- Each UART0 capture contains two boot-validated/update completed sequences, subsequent counter output, and complete RX/TX. payload uses at most 8 bytes per row<br>The four-page metadata combinations match the 256 bytes of their two BIN files.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Original App | 12,304 | 0x07C9213C | 10,773 | 1,945 | 14,917 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_xmodem_12304b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_xmodem_12304b.json) |
| 23 KiB | 23,552 | 0x1BD99DE5 | 20,616 | 1,944 | 24,952 | [Summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_xmodem_23552b.html) | [JSON](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_xmodem_23552b.json) |

- The original App also has a PASS report of 14.949 seconds<br>The table lists a separate 14.917-second run of the same image. Both confirm APP_READY/installed metadata.
- The maximum complete App BIN is 23 KiB, extending through `0x07BFF`<br>The Boot 8 KiB and `0x07C00..0x07FFF` reservation are outside the App update range. The second image updates by returning from the running App to the Boot through ENTER.
- Post-update Device UART snapshots have RX errors/drops/TX timeouts of 0<br>Bridge RX errors/drops are 0, while backend aborts=1 is retained. Host counter assessment is **UNAVAILABLE** and Host Link retry is 0; no all-operation zero-error claim is inferred.
- Standalone Xmodem Transfer has board validation<br>Discover/INFO succeeds three times, with no Flash commands. [Transfer summary](https://released.github.io/slide_simple_renesas_isp_tool/data/g16_xmodem_transfer.html)
- Cumulative Device RX errors stays at **104** during the successful Transfer segment; drops/TX timeouts are 0<br>This batch has no Transfer UART0 capture, and values cannot be subtracted across runs from the App's 0.
- Results cover normal post-update App confirmation<br>Manual z/Z reset, cold startup, power-loss recovery, and other interfaces/models need separate validation.
<!-- G16_XMODEM_MEASURED_END -->

<!-- G22_XMODEM_MEASURED_BEGIN -->
<a id="g22-xmodem-update-measurements"></a>

### G22 XMODEM-CRC128 App update measurements

R7F102GGE2DFB (`0x022B`); Device UART and Host Link both use 115200, 8-N-1. Matching projects: [G22 XMODEM-CRC128 engineering](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#upgrade-g22-xmodem).

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 12,036 | 0x87B7136E | 10,644 | 1,944 | 14,660 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_12036b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_12036b.json) |
| 24 KiB | 24,576 | 0xA7AEA7F8 | 21,417 | 1,945 | 25,545 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_24576b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_24576b.json) |
| 54 KiB | 55,296 | 0xBEBCE5E4 | 48,325 | 2,008 | 52,789 | [Summary](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_55296b.html) | [JSON](https://released.github.io/slide_boot_loader_for_RL78/data/g22_xmodem_55296b.json) |

- All three updates confirm START and END; `APP_READY` and 256 bytes of installed metadata match. The last two use ENTER from the App to return to the Boot. Host Link retries are 0; Host comparison counters are UNAVAILABLE.
- All three Xmodem Transfer tests complete PING, ECHO, counter queries, CRC128 streaming, and the final INFO query.
<!-- G22_XMODEM_MEASURED_END -->

---

[Previous: Flash, Metadata, and CAN packet references](reference.html) · [Guide home](index.html) · [Next: Tool operation and communication-test entries](tool-guides.html)
