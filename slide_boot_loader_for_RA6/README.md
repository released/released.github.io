<!-- GUIDE_LANGUAGE_LINKS_BEGIN -->
[繁體中文](README.md) | [English](README.en.md)
<!-- GUIDE_LANGUAGE_LINKS_END -->

# RA6 Bootloader

[網頁指南](https://released.github.io/slide_boot_loader_for_RA6/)

適用 EVM：EK-RA6M3 v1，MCU：R7FA6M3AH3CFC。

- [ISP 架構與 Boot／App 交接](https://released.github.io/slide_boot_loader_for_RA6/architecture.html)
- [封包格式入口](https://released.github.io/slide_boot_loader_for_RA6/protocols.html)
- [工程與 EVM 接線](https://released.github.io/slide_boot_loader_for_RA6/examples.html)
- [實驗資料與確認範圍](https://released.github.io/slide_boot_loader_for_RA6/experiments.html)
- [中文 PDF](RA6_BOOTLOADER_zh-Hant.pdf)／[English PDF](RA6_BOOTLOADER_en.pdf)

- UART、I2C、Xmodem 各有 Transfer／Boot／App 工程說明。
- 共用 wire 定義連至 RL78，Tool 操作連至 ISP Tool 指南。
- UART 與 Xmodem 的 Transfer／App 更新紀錄見實驗章節。
- Xmodem 目前列出關閉 Boot Log 的正式 App 與 64–1952 KiB 量測，逐頁 Log 開啟的數據另外保留。
- 先前 UART counter warning 另列，I2C 尚無對應實板紀錄。
