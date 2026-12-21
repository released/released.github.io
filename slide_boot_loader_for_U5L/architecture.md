<a id="article_top"></a>

# Bootloader 整體架構

<!-- GUIDE_PLATFORM_LINKS_BEGIN -->
<details>
<summary>MCU 系列同主題</summary>

**同主題指南：** [RL78](../slide_boot_loader_for_RL78/architecture.html) · [RH850](../slide_boot_loader_for_RH850/architecture.html) · [RA6](../slide_boot_loader_for_RA6/architecture.html) · [U5L](../slide_boot_loader_for_U5L/architecture.html)

</details>
<!-- GUIDE_PLATFORM_LINKS_END -->

## 系統與責任分工

使用 F24 bridge 與 ISP Tool，透過選定的周邊更新 App。Boot／App 各自是獨立的 e² studio 工程。

- PC 透過 USB UART 連到 F24，F24 以選定的 CAN／CAN FD／I2C／UART／Xmodem 介面連到 U5L4。

- App 層保留 `custom_func.c` 的 `hardware_init()`／`loop()`。封包與狀態機位於 Middleware，周邊與 Flash 存取位於 Driver。

```mermaid
flowchart TD
 PC[ISP Tool] --> Host[F24 bridge]
 Host --> Boot[U5L Boot]
 Boot --> Check{Metadata / vectors / CRC32 valid?}
 Check -->|Yes| App[U5L App]
 Check -->|No| Recovery[Stay in Boot recovery]
 App -->|ENTER reply completed, retained request, reset| Boot
```

<a id="boot-flow-u5l4-can"></a>
<a id="boot-flow-u5l4-can-fd"></a>
<a id="boot-flow-u5l4-i2c"></a>
<a id="boot-flow-u5l4-uart"></a>
<a id="boot-flow-u5l4-xmodem"></a>
<a id="boot-flow"></a>

## 開機與更新流程

1. 開機先執行 Boot，初始化 RRAM 請求字、板級設定、1ms timer 與資料介面。

2. 驗證已安裝的 App：完整 Metadata、映像範圍、U5V1 描述子、完整向量表與尾端 CRC32。

3. 一般開機在有效 App 下提供 `500ms` 連線窗口。有效握手延長停留時間，雜訊與無效封包不延長窗口。

4. 由 Enter Boot 進入時使用 `30s` 工作階段閒置界限。更新中閒置界限為 `5s`，逾時取消 RAM 暫存並重新驗證 App。

5. 更新成功須通過 END／EOT 驗證與完整回覆傳送，才寫入更新完成請求並重設。Boot 再驗證後交接 App。

## 與其他系列的差異

- Cortex-M33 使用 MSP、Thumb reset entry 與 VTOR。U5V1 與 RH850 的 EBASE／INTBP、RL78 的分派表不能互換。

- RFD28F 在 RAM 執行 Flash busy 路徑，另處理 ECC、讀取模式、快取與實體抹除範圍。

<a id="boot-flash-usage"></a>

## Boot Flash 占用

| 型號／介面 | Boot 保留 | 區段合計 | 位址占用 | 尾端連續餘裕 |
| --- | ---: | ---: | ---: | ---: |
| U5L4 / UART | `32,768` | `21,744` | `21,744` | `11,024` |
| U5L4 / I2C | `32,768` | `22,904` | `22,904` | `9,864` |
| U5L4 / Xmodem | `32,768` | `22,416` | `22,416` | `10,352` |
| U5L4 / CAN | `32,768` | `28,576` | `28,576` | `4,192` |
| U5L4 / CAN FD | `32,768` | `28,568` | `28,568` | `4,200` |

大小來自各工程實際映像與 map。保留容量與實際占用分開列出。

---

[U5L Bootloader](index.html)
