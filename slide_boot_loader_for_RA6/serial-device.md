[知識庫首頁](https://released.github.io/) · [RA6 Bootloader](index.html)

<a id="article_top"></a>

# 串列工程、EVM 與接線

串列工程、EVM 與接線

<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/serial-device.html) · [RH850](../slide_boot_loader_for_RH850/serial-device.html) · [RA6](../slide_boot_loader_for_RA6/serial-device.html) · [U5L](../slide_boot_loader_for_U5L/serial-device.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
**封包查表：** [Frame、命令、INFO 與 Status](serial-protocol.html#guide-serial-device-5)
<!-- TASK_AID_END -->


[IDE 設定與特殊檔案操作](https://released.github.io/slide_boot_loader_for_RA6/ide-settings.html)

- [EK-RA6M3 接線速查](#ra6m3-evm-wiring)
- [J-Link、J15 與 J16](#ra6m3-debug-boot)
- [配置與資料來源](#guide-serial-device-1)
- [e² studio 建置與產物](#guide-serial-device-2)

<a id="ra6m3-evm-wiring"></a>

## EK-RA6M3 接線速查

EVM：**EK-RA6M3 v1**。MCU：**R7FA6M3AH3CFC，LQFP176**。資料線接 MCU Host Bridge，SCI7 Log 另接 USB-UART。

| 用途 | MCU 訊號 | EVM 接點 |
| --- | --- | --- |
| UART／Xmodem TX | SCI8／P105 | PMOD2 J25-2 |
| UART／Xmodem RX | SCI8／P104 | PMOD2 J25-3 |
| I2C SCL | IIC2／P512 | J24-10 |
| I2C SDA | IIC2／P511 | J24-9 |
| Log TX | SCI7／P613 | J23-2 |
| Log RX | SCI7／P614 | J23-1 |
| 共地 | GND | 例如 J25-5／J25-11 |
| LED1 | P403，active-high | 藍色 LED，E27 保持連通 |

- UART TX 接對端 RX，RX 接對端 TX。
- I/O 使用相容的 3.3 V 訊號，各裝置共地。
- I2C 的 R11／R41 為 1.5 kΩ 上拉至 3.3 V。其他模組的上拉須一併評估。
- PMOD／mikroBUS／shield 的共享腳位須避免其他輸出占用。
- Tool 文件中的 Device UART0 Log，在此對應 SCI7。SCI8 通道號不等於 Bridge port 編號。

來源：[EK-RA6M3 v1 手冊](https://www.renesas.com/en/document/mat/ek-ra6m3-v1-users-manual)，connector tables 與 schematics。

<a id="ra6m3-debug-boot"></a>

## J-Link、J15 與 J16

- J10 DEBUG USB 提供版載 SEGGER J-Link。下載／除錯介面選 SWD。
- J8 使用 1–2，J9 開路，J29 四組保持接上。
- J16 開路時從使用者 Flash 啟動，適用此套 Boot／App。
- J16 短路後重置會進入 MCU ROM SCI／USB loader。
- P201／MD 保留為硬體 boot-mode strap，不設為 GPIO 輸出。
- J15 預設 1–2，負責 USB FS 電源路徑。
- SCI7 Log 從 J23 引出，與 J-Link debug USB 分開。

<a id="guide-serial-device-1"></a>

## 配置與資料來源

| 可編輯輸入 | 作用 |
| --- | --- |
| `configuration.xml` | FSP Stack／Pins／Clock |
| `src/isp_project_config.h` | bus rate、I2C address、Log enable |
| `src/app_image_config.h` | App version、build、version policy |
| `src/custom_func.c/.h` | hardware_init／loop、timer flags、LED／Log |
| `src/hal/` | ISP、bus、image、Flash adapters |

預設 24-MHz crystal、PLL 240 MHz、CPU／PCLKA／PCLKD 120 MHz、PCLKB／FCLK 60 MHz。GPT0 每 1 ms 計數並舉旗標，前景執行 LED／Log。

<a id="guide-serial-device-2"></a>

## e² studio 建置與產物

1. 以 Existing Projects into Workspace 匯入所選工程。
2. 確認 R7FA6M3AH3CFC、FSP 6.7.0 與 LLVM22.1.0。
3. 在 `configuration.xml` 檢視 Stack、Pins 與 Clock。
4. 修改 FSP 設定後執行 Generate Project Content。
5. 執行 Project → Build Project。

- `Debug/*.elf`：J-Link 下載與除錯。
- `Debug/*.hex`：該角色的 programmer 映像。
- App `Debug/*_update.bin`：ISP 更新映像。
- App `test_bins/auto/`：保留真實程式的 64／128／256／512／1024／1952-KiB 測試映像。
- 一般建置檢查既有 FSP 產物，不自動重設使用者設定。

<!-- TASK_BODY_END -->

---

[指南入口](index.html)
