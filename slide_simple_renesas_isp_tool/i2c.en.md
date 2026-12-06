[Knowledge base](https://released.github.io/) · [ISP Tool](index.html)

<a id="article_top"></a>

# I2C operation

I2C port, 7-bit address, clock, App updates and Custom Transfer.

<a id="i2c-operation"></a>


1. Follow the MCU/EVM wiring entries below for SCL/SDA, common ground and compatible pull-ups, then complete [Open + Probe Host](operation.html#tool-operation).
2. Select the **I2C** tab, connected **Bridge port**, **I2C speed** and unshifted **Slave (7-bit)** address<br>Values must match installed Boot / App and BIN. Example defaults are 100 kHz / `0x20`, rather than fixed limits.
3. For App updates, select **I2C ISP** and follow the [Shared update flow](serial-isp.html#serial-app-update)<br>For standalone Transfer, select **Custom Transfer → Discover Test Target → Transfer Test**, without loading BIN or erasing / writing Flash.

| Reference topic | Direct entry |
| --- | --- |
| MCU projects, Boot / App mechanisms and experiment data | [RL78 I2C](../slide_boot_loader_for_RL78/i2c-device.html)／[RH850 I2C](../slide_boot_loader_for_RH850/i2c-device.html)／[RA6 I2C](../slide_boot_loader_for_RA6/i2c-device.html) |
| MCU/EVM data and independent Log wiring | [RL78](../slide_boot_loader_for_RL78/examples.html#example-wiring)／[RH850](../slide_boot_loader_for_RH850/examples.html#example-wiring)／[RA6](../slide_boot_loader_for_RA6/serial-device.html#ra6m3-evm-wiring) |
| Address / rate and image requirements | [Communication settings and update requirements](serial-isp.html#serial-update-requirements) |
| NACK, timeout or unconfirmed App | [Errors and unknown results](status-and-reports.html#tool-error-guidance) |

- G16 Reference is a separate read-only workflow without ISP erase / write / jump.
- See [Reference discovery](serial-isp.html#4-i2c-master).


---

[Tool home](index.html) · [Shared wiring and update flow](serial-isp.html) · [Results and reports](status-and-reports.html)
