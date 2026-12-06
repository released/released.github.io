<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->
[繁體中文](README.md) | [English](README.en.md)
<!-- GUIDE_LANGUAGE_LINKS_END -->

# RA6 Bootloader

[Web guide](https://released.github.io/slide_boot_loader_for_RA6/)

EVM: EK-RA6M3 v1. MCU: R7FA6M3AH3CFC.

- [ISP architecture and Boot/App handoff](https://released.github.io/slide_boot_loader_for_RA6/architecture.html)
- [Packet format index](https://released.github.io/slide_boot_loader_for_RA6/protocols.html)
- [Projects and EVM wiring](https://released.github.io/slide_boot_loader_for_RA6/examples.html)
- [Evidence and confirmation scope](https://released.github.io/slide_boot_loader_for_RA6/experiments.html)
- [Traditional Chinese PDF](RA6_BOOTLOADER_zh-Hant.pdf) / [English PDF](RA6_BOOTLOADER_en.pdf)

- UART, I2C and Xmodem each have Transfer/Boot/App project documentation.
- Shared wire definitions link to RL78. Tool operation links to the ISP Tool guide.
- See experiments for UART and Xmodem Transfer/App update records.
- Current Xmodem measurements cover the formal App and 64–1952 KiB with Boot Log disabled. Per-page Log measurements remain separate.
- The earlier UART counter warning is separate. I2C has no corresponding board records.
