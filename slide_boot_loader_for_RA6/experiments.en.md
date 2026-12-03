[RA6 Bootloader](index.html?lang=en) · [RL78](../slide_boot_loader_for_RL78/) · [RH850](../slide_boot_loader_for_RH850/)

<a id="article_top"></a>

# Experiments by interface

- [Evidence and confirmation scope](#experiment-scope)
- [Measurement conditions and sources](#measurement-method)
- [I2C ISP board measurements](#ra6m3-i2c-update-measurements)
- [UART ISP board measurements](#ra6m3-uart-update-measurements)
- [Xmodem ISP board measurements](#ra6m3-xmodem-update-measurements)

<a id="experiment-scope"></a>

## Evidence and confirmation scope

EVM: **EK-RA6M3 v1 / R7FA6M3AH3CFC**.

Project existence, compilation and board acceptance are separate. No physical transfer/update measurement reports are available for this RA6M3 project set.

| Interface | Update records | Transfer records |
| --- | --- | --- |
| I2C | [Measurements](#ra6m3-i2c-update-measurements) | No board record |
| UART | [Measurements](#ra6m3-uart-update-measurements) | No board record |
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
| No board record | — | — | — | — | — | No summary | No source report |

[Projects and wiring](uart-device.html?lang=en#upgrade-ra6m3-uart).

<a id="ra6m3-xmodem-update-measurements"></a>

## Xmodem ISP board measurements

| App BIN | Bytes | CRC32 | Write (ms) | App confirmation (ms) | Total (ms) | Measurement summary | Source report |
| --- | --- | --- | --- | --- | --- | --- | --- |
| No board record | — | — | — | — | — | No summary | No source report |

[Projects and wiring](xmodem-device.html?lang=en#upgrade-ra6m3-xmodem).

---

[RA6 Bootloader](index.html?lang=en) · [Chapters](index.html?lang=en#reader-tasks)
