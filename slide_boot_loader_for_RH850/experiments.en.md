[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html)

<a id="article_top"></a>

# Experiment data by interface

Find board records, measurement conditions, reports, and confirmed scope by interface and MCU.

<!-- BOOTLOADER_TOPICS_BEGIN -->
<details>
<summary>Chapter and MCU family comparison</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/experiments.html) · [RH850](../slide_boot_loader_for_RH850/experiments.html) · [RA6](../slide_boot_loader_for_RA6/experiments.html) · [U5L](../slide_boot_loader_for_U5L/experiments.html)

| Chapter / specification | This page | Corresponding section |
| --- | --- | --- |
| Experiment data and confirmed scope | [Read](#experiment-scope) | [RL78](../slide_boot_loader_for_RL78/experiments.html#experiment-scope) |
| App BIN update duration reference | [Read](#guide-app-development-8) | [RL78](../slide_boot_loader_for_RL78/experiments.html#guide-app-development-8) |

</details>
<!-- BOOTLOADER_TOPICS_END -->

<a id="experiment-scope"></a>

## Experiment data and confirmed scope

- Each table preserves the selected image, transport conditions, result, and limits.
- Project availability and board confirmation are separate facts.
- An unlisted record does not imply either an unimplemented combination or a validated one.


| Interface | MCU/data | Direct entry |
| --- | --- | --- |
| CAN | RH850<br>Grouped by report conditions | [Image sizes and reports](#rh850-can-update-measurements) |
| CAN FD | RH850<br>FD+BRS | [Image sizes and reports](#rh850-can-fd-update-measurements) |
| I2C | RH850<br>Transfer and App updates | [Board measurements](#rh850-i2c-update-measurements) |
| UART | RH850<br>Transfer and App updates | [Board measurements](#rh850-uart-update-measurements) |
| Xmodem | RH850<br>App updates | [Board measurements](#rh850-xmodem-update-measurements) |

Tables show the Tool programming phase, App confirmation, and total time in milliseconds. An em dash indicates a value missing from the original record. Summaries list supported phase data; source reports link to publishable JSON field extracts.

<!-- RH850_TIMING_BEGIN -->
<a id="rh850-update-timing"></a>

<a id="guide-app-development-8"></a>

### App BIN update duration reference

- The table below uses actual Firmware update report records as update-duration references.
- Image size uses `input_bytes`.
- Total duration uses `elapsed_ms`, including Metadata, START, transfer, END CRC, App startup confirmation and Tool overhead.
- For equal size and matching image / communication conditions, use the first record completing CRC / App confirmation.
- Other runs are retained in the source summary.
- App BIN includes entry, Metadata, IRQ table, code, padding and CRC.
- The 64 KiB Boot is excluded from the update BIN; this EVM App capacity is 960 KiB.
- Classical CAN and CAN FD are grouped by Host Baud / bus conditions, retaining measurement date, Tool and source reports separately.
- Each measurement provides an HTML summary and public JSON excerpt containing source filenames, SHA-256 and per-phase values.


- Classical CAN conditions: R7F701684 EVM, X1 16 MHz / CPU 120 MHz / CAN 40 MHz, 500 kbit/s and Host Link 115200 baud.
- Host firmware 1.8.1／build 20261023。
- Device Boot 1.0.0／build 20261022、App 1.0.0／build 20261021。
- The original App is 35,768 bytes.
- Padded test BIN sizes are 64 / 192 / 448 / 960 KiB.
- All five runs passed END CRC, App startup / image comparison and CAN_STOP.
- The UART timer kept incrementing; retries and recorded Host error deltas were all 0.


- CAN FD completion records also include the 35,768 bytes original App and padded images of 64 / 192 / 448 KiB and 944 / 956 / 959 / 960 KiB.
- Reports for 944 / 956 / 959 / 960 KiB confirm the previously installed image and post-update live INFO in sequence.
- All four runs completed END CRC, App startup confirmation and CAN_STOP, with recorded Host error deltas and retries of 0.
- These results cover the last 32 KiB Flash block; 960 KiB includes the full tail.
- They do not establish validation under every power, debugger or fault condition.


- The same 960 KiB image also had a result where END CRC passed but App was not confirmed.
- Failed and successful runs are retained separately; the cause remains undetermined.
- The user separately confirmed normal cold startup of the 960 KiB image on hardware.
- This manual observation is recorded separately from post-update App confirmation in the table below; no separate cold-start UART capture is attached.
- For Flash / Work RAM ranges, see [Boot installation and tail layout](boot-app-contract.html#guide-porting-4).


<!-- RH850_TIMING_DATA_BEGIN -->
<a id="rh850-can-update-measurements"></a>

#### Classical CAN／Host 115200 baud

- Measurement date: 2026-11-02.
- Tool：0.1.0.0114。
- Host Baud：115200 bit/s。
- Reported bus conditions: Classical CAN 500K, standard data RX filter 0x00000701 / 0x000007FF.


| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 34.93 KiB | 35,768 | 0xAD7DD399 | 18,168 | 1,489 | 21,291 | [Summary](data/update_20261102_104340_302_63508_432104234_17.html) | [JSON](data/update_20261102_104340_302_63508_432104234_17.json) |
| 64 KiB | 65,536 | 0x2D01230A | 33,046 | 1,506 | 36,234 | [Summary](data/update_20261102_104440_865_63508_432164796_18.html) | [JSON](data/update_20261102_104440_865_63508_432164796_18.json) |
| 192 KiB | 196,608 | 0x434C2F85 | 99,187 | 2,515 | 103,513 | [Summary](data/update_20261102_104640_859_63508_432284781_19.html) | [JSON](data/update_20261102_104640_859_63508_432284781_19.json) |
| 448 KiB | 458,752 | 0x7ADB00FA | 231,390 | 4,565 | 238,036 | [Summary](data/update_20261102_105059_529_63508_432543421_20.html) | [JSON](data/update_20261102_105059_529_63508_432543421_20.json) |
| 960 KiB | 983,040 | 0x54AE5981 | 496,944 | 6,488 | 506,058 | [Summary](data/update_20261102_105946_691_63508_433070515_21.html) | [JSON](data/update_20261102_105946_691_63508_433070515_21.json) |

<a id="rh850-can-fd-update-measurements"></a>

#### CAN FD／Host 115200 baud

- Measurement dates: 2026-10-27 and 2026-11-05.
- Tool：0.1.0.0109、0.1.0.0115。
- Host Baud：115200 bit/s。
- Reported bus conditions: CAN FD 500K/2M, standard data RX filter 0x00000701 / 0x000007FF.


| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| 29.18 KiB | 29,876 | 0x124A14E6 | 15,077 | 10,099 | 26,795 | [Summary](data/update_20261027_070530_320_31112_4626953_1.html) | [JSON](data/update_20261027_070530_320_31112_4626953_1.json) |
| 64 KiB | 65,536 | 0x3949BA50 | 33,151 | 9,761 | 44,578 | [Summary](data/update_20261027_070726_000_31112_4742640_2.html) | [JSON](data/update_20261027_070726_000_31112_4742640_2.json) |
| 192 KiB | 196,608 | 0xAB3FB559 | 99,113 | 10,441 | 111,366 | [Summary](data/update_20261027_070952_777_31112_4889406_3.html) | [JSON](data/update_20261027_070952_777_31112_4889406_3.json) |
| 448 KiB | 458,752 | 0xAD67DD2E | 232,331 | 10,305 | 244,718 | [Summary](data/update_20261027_071505_750_31112_5202390_4.html) | [JSON](data/update_20261027_071505_750_31112_5202390_4.json) |
| 960 KiB | 983,040 | 0x49986C9A | 497,394 | 11,751 | 511,840 | [Summary](data/update_20261027_072426_940_31112_5763562_5.html) | [JSON](data/update_20261027_072426_940_31112_5763562_5.json) |
| 34.93 KiB | 35,768 | 0x47BDE4F7 | 18,118 | 1,473 | 21,226 | [Summary](data/update_20261105_023439_091_16348_73046265_1.html) | [JSON](data/update_20261105_023439_091_16348_73046265_1.json) |
| 64 KiB | 65,536 | 0x73BA9049 | 32,998 | 1,489 | 36,169 | [Summary](data/update_20261105_023543_273_16348_73110453_2.html) | [JSON](data/update_20261105_023543_273_16348_73110453_2.json) |
| 192 KiB | 196,608 | 0x79DEACDA | 100,053 | 2,643 | 104,513 | [Summary](data/update_20261105_023742_825_16348_73230000_3.html) | [JSON](data/update_20261105_023742_825_16348_73230000_3.json) |
| 448 KiB | 458,752 | 0x6B88CB4D | 232,770 | 4,565 | 239,435 | [Summary](data/update_20261105_024204_512_16348_73491671_4.html) | [JSON](data/update_20261105_024204_512_16348_73491671_4.json) |
| 944 KiB | 966,656 | 0x52277288 | 487,526 | 6,472 | 496,995 | [Summary](data/update_20261105_110744_756_15320_103831187_1.html) | [JSON](data/update_20261105_110744_756_15320_103831187_1.json) |
| 956 KiB | 978,944 | 0x75C04946 | 493,488 | 6,472 | 502,954 | [Summary](data/update_20261105_112021_170_15320_104587578_2.html) | [JSON](data/update_20261105_112021_170_15320_104587578_2.json) |
| 959 KiB | 982,016 | 0x7632E406 | 495,009 | 6,488 | 504,505 | [Summary](data/update_20261105_112941_593_15320_105148000_3.html) | [JSON](data/update_20261105_112941_593_15320_105148000_3.json) |
| 960 KiB | 983,040 | 0xF54CD5D8 | 496,234 | 6,471 | 505,715 | [Summary](data/update_20261105_114227_919_15320_105914296_4.html) | [JSON](data/update_20261105_114227_919_15320_105914296_4.json) |

<!-- RH850_TIMING_DATA_END -->

- The write column represents the Tool transfer phase.
- Total duration includes Metadata, START, writing, END CRC, App confirmation and workflow overhead.
- Classical CAN uses 500 kbit/s.
- CAN FD uses nominal 500 kbit/s / data 2 Mbit/s, with BRS on the example data frames.
- PC-to-MCU-host Host Baud and CAN bus rates are recorded separately; data rate is not treated as effective write throughput.
- Durations provide an order-of-magnitude reference under matching Host Baud / CAN settings.


For capacity and Boot partitioning, see [Flash mapping](boot-app-contract.html#rh850-flash-layout); for packet and page accumulation, [Format reference](reference.html#rh850-can-frames); for App IRQ / handoff, [App development](app-development.html#rh850-app-editing).
Actual operation results are determined by the [Firmware update report](/slide_simple_renesas_isp_tool/update-results.html#update-confirmation).
<!-- RH850_TIMING_END -->

<!-- RH850_I2C_MEASURED_BEGIN -->
<a id="rh850-i2c-update-measurements"></a>

### I2C ISP board measurements

R7F701684, F24 Bridge, I2C 100 kHz, 7-bit address `0x20`, Host Link 115200. See [RH850 × I2C project configuration](i2c-device.html#upgrade-rh850-i2c) for wiring, paired images and flow.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 26,380 | 0x1E2D1D94 | 45,242 | 1,996 | 48,401 | [Summary](data/rh850_i2c_26380b.html) | [JSON](data/rh850_i2c_26380b.json) |
| 64 KiB | 65,536 | 0x052022B6 | 112,564 | 2,007 | 115,796 | [Summary](data/rh850_i2c_65536b.html) | [JSON](data/rh850_i2c_65536b.json) |
| 192 KiB | 196,608 | 0xD7C171E5 | 337,683 | 3,033 | 342,004 | [Summary](data/rh850_i2c_196608b.html) | [JSON](data/rh850_i2c_196608b.json) |
| 448 KiB | 458,752 | 0xD14E042C | 790,122 | 5,069 | 796,665 | [Summary](data/rh850_i2c_458752b.html) | [JSON](data/rh850_i2c_458752b.json) |
| 960 KiB | 983,040 | 0x153845EB | 1,695,078 | 6,993 | 1,703,928 | [Summary](data/rh850_i2c_983040b.html) | [JSON](data/rh850_i2c_983040b.json) |

- All five updates confirmed START, END, APP_READY and all 256 bytes of installed Metadata. Each run observed App entering Boot and UART0 printed App startup and completion markers after update.
- Standalone Transfer completed three rounds of PING, ECHO, counters and final INFO. The three 96-byte ECHO pairs in the UART0 capture matched, with no Flash commands throughout.
- Host Link retry was 0; Host error counter deltas could not be compared. Coverage is normal updates and warm ENTER. Independent cold startup, UART0 z/Z and interrupted-update recovery require separate validation.
<!-- RH850_I2C_MEASURED_END -->

<!-- RH850_UART_MEASURED_BEGIN -->
<a id="rh850-uart-update-measurements"></a>

### UART ISP board measurements

R7F701684, F24 Bridge, Host Link and Device UART both 115200 / 8-N-1, framed UART ISP. See [RH850 × UART project configuration](uart-device.html#upgrade-rh850-uart) for projects and wiring.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 24,936 | 0x0381E090 | 37,438 | 1,962 | 40,529 | [Summary](data/rh850_uart_24936b.html) | [JSON](data/rh850_uart_24936b.json) |
| 64 KiB | 65,536 | 0xA2917A98 | 98,779 | 1,962 | 101,902 | [Summary](data/rh850_uart_65536b.html) | [JSON](data/rh850_uart_65536b.json) |
| 192 KiB | 196,608 | 0xDD67D0B1 | 295,662 | 2,987 | 299,908 | [Summary](data/rh850_uart_196608b.html) | [JSON](data/rh850_uart_196608b.json) |
| 448 KiB | 458,752 | 0x6CB00CE7 | 690,280 | 5,038 | 696,749 | [Summary](data/rh850_uart_458752b.html) | [JSON](data/rh850_uart_458752b.json) |
| 960 KiB | 983,040 | 0xC49C53D4 | 1,479,786 | 6,960 | 1,488,516 | [Summary](data/rh850_uart_983040b.html) | [JSON](data/rh850_uart_983040b.json) |

- All five updates confirmed START, END, APP_READY and all 256 bytes of installed Metadata<br>UART0 recorded five update completions and App startups. The first run began in Boot; the following four warm ENTER operations confirmed Boot normally.
- Wiring follows the independent RLIN31 data and RLIN30 Log paths in [RH850 wiring quick reference](serial-device.html#rh850-uart-wiring), with J21 3–4 and 5–6 removed.
- Bridge RX error / drop were 0 before END, after END ACK and at update completion<br>Device UART error / drop / TX timeout and Host Link retry were also 0. backend abort was 1 and the generic Host comparison was UNAVAILABLE; each scope is retained separately.
- Standalone UART Transfer completed six rounds of PING / ECHO / counter and final INFO, without Flash commands. The UART0 capture covers the last five 96-byte ECHO groups, with matching RX / TX and eight bytes per row<br>The first round preceded UART0 recording. [Measurement summary](data/rh850_uart_transfer.html) / [Source JSON excerpt](data/rh850_uart_transfer.json).
- The Transfer record also begins with a Host Link open timeout<br>The following six Device communication rounds are recorded separately. Independent cold startup, UART0 z/Z, update interruption and full fault recovery are outside these normal-update confirmations.
<!-- RH850_UART_MEASURED_END -->

<!-- RH850_XMODEM_MEASURED_BEGIN -->
<a id="rh850-xmodem-update-measurements"></a>

### Xmodem ISP board measurements

R7F701684, F24 Bridge, Host Link and Device UART both 115200 / 8-N-1, XMODEM-CRC128. See [RH850 × Xmodem project configuration](xmodem-device.html#upgrade-rh850-xmodem) for projects and wiring.

| App BIN | Bytes | CRC32 | Programming (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | ---: | --- | ---: | ---: | ---: | --- | --- |
| Production App | 26,108 | 0x9B31BF9D | 21,221 | 1,946 | 25,304 | [Summary](data/rh850_xmodem_26108b.html) | [JSON](data/rh850_xmodem_26108b.json) |
| 64 KiB | 65,536 | 0x4B316275 | 53,591 | 1,964 | 57,725 | [Summary](data/rh850_xmodem_65536b.html) | [JSON](data/rh850_xmodem_65536b.json) |
| 192 KiB | 196,608 | 0x7A06BCF1 | 160,987 | 2,989 | 166,241 | [Summary](data/rh850_xmodem_196608b.html) | [JSON](data/rh850_xmodem_196608b.json) |
| 448 KiB | 458,752 | 0xCBC3A972 | 377,163 | 5,038 | 384,626 | [Summary](data/rh850_xmodem_458752b.html) | [JSON](data/rh850_xmodem_458752b.json) |
| 960 KiB | 983,040 | 0xF72A285D | 808,758 | 6,927 | 818,449 | [Summary](data/rh850_xmodem_983040b.html) | [JSON](data/rh850_xmodem_983040b.json) |

- All five updates confirmed START, EOT, APP_READY and all 256 bytes of installed Metadata. UART0 recorded five update completions and App startups<br>All five warm ENTER operations confirmed Boot normally.
- J21 3–4 and 5–6 jumpers were removed during testing<br>The complete switching and wiring conditions are maintained in [RH850 wiring quick reference](serial-device.html#rh850-uart-wiring).
- Bridge UART RX error / drop were 0 before EOT, after EOT ACK and at update completion<br>Device UART error / drop / TX timeout were also 0. Host Link retry was 0<br>The backend abort count was 1, recorded separately from RX error.
- Generic Host error counter comparison remains UNAVAILABLE, which does not establish a clean comparison of all bus counters. Independent cold startup, UART0 z/Z, update interruption and full fault recovery are outside these five updates.
- Standalone Xmodem Transfer completed three rounds of PING/96-byte ECHO/counter, CRC128 RAM streaming, and final INFO on 2026-11-27, with no Flash commands.
- The 23 RX/TX packet pairs in UART0 match by sequence and command, with three matching ECHO payloads. Each stream is 389 bytes with CRC32 `0x815B903C`; cumulative received bytes are 389/778/1,167 bytes.
- All four Device UART diagnostic snapshots have RX errors/drops/TX timeouts of 0. Summaries and source hashes are in the [Transfer communication summary](data/rh850_xmodem_transfer.html)/[JSON extract](data/rh850_xmodem_transfer.json).
- The current delivery HEX has separately passed a physical Transfer Test. The 11/27 per-packet capture and current HEX board confirmation are recorded separately; the three-round counts and packet statistics above describe only the 11/27 records.
<!-- RH850_XMODEM_MEASURED_END -->

---

[Previous: Flash, Metadata, and CAN packet references](reference.html) · [Guide home](index.html) · [Next: Tool operation and communication-test entries](tool-guides.html)
