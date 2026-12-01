[指南首頁](index.html) · [上一章：產品映像與 RGB 控制](product-uart.html)

<a id="article_top"></a>

# USB RGB 命令：逐 byte 格式、色彩與亮度

本章說明 Linux host 與 M032 之間的 RGB USB 資料。可直接執行的命令與 log 見
[操作指南](product-uart.html#rgb-command-list)。byte 索引均由 **0** 起算；封包表使用十六進位，CLI 參數使用十進位。

<a id="wire-overview"></a>

## 1. 傳輸介面與格式選擇

| 項目 | 自製 custom | 官方 vendor |
|---|---|---|
| Firmware | M031BSP_RGBLED_SPI_PDMA_USB | EC_M032_SPI_WS2812B_LED_Strip_V1.00 |
| VID／PID | `0416:0125` | `0416:0125` |
| Configuration／interface／alt | 1／0／0 | 1／0／0 |
| Interrupt OUT／IN 地址 | `0x02`／`0x81` | `0x02`／`0x81` |
| Endpoint max packet | 64 bytes | 64 bytes |
| HID report descriptor 長度 | 27 bytes | 84 bytes |
| 目前 CLI 的 LED Output report | 固定 64 bytes，無 Report ID | 固定 8 bytes，第一個 byte 是 Report ID |
| 應用層識別／校驗 | A5 header、version、command、CRC-8 | Report ID；SET_STRIPE／SET_MODE 沒有應用層 CRC 欄位 |

- 27／84 是描述格式的 descriptor 大小，不是每次 LED 命令大小。
- max packet 64 不要求官方命令補到 64；目前 `vendor` 正好傳 8 bytes。
- `0x02` endpoint 地址、custom command `0x02`、vendor Report ID `0x02` 是三個不同欄位。
- Nuvoton BSP 內部的 EP3 對應本介面的 OUT 地址 `0x02`；Linux 傳輸指定 endpoint 地址。
- CLI 每次先比對所選 profile 的 descriptor；相同 VID／PID 不能作為兩種協定相同的判據。

`check` 使用標準介面 GET_DESCRIPTOR，沒有送出自製 GET_INFO：

| Control transfer 欄位 | 值 | 意義 |
|---|---|---|
| bmRequestType | `0x81` | Device-to-host、Standard、Interface |
| bRequest | `0x06` | GET_DESCRIPTOR |
| wValue | `0x2200` | HID Report descriptor，index 0 |
| wIndex | `0x0000` | Interface 0 |
| wLength | 27 或 84 | 由 HID descriptor 宣告的長度 |

<a id="custom-frame"></a>

## 2. Custom：固定 64-byte frame

| Byte | 長度 | 欄位 | 格式與作用 |
|---:|---:|---|---|
| 0 | 1 | Magic | 固定 `0xA5` |
| 1 | 1 | Version | 固定 `0x01` |
| 2 | 1 | Command | 見下方命令表 |
| 3 | 1 | Sequence | `0..255`，目前供 M032 UART 記錄，不是 ACK 或重複命令過濾機制 |
| 4 | 1 | Payload length L | `0..58`，只計 payload，不含 header、padding 或 CRC |
| 5..62 | 58 | Payload／padding | 前 L bytes 是資料，剩餘部分由 host 填 `00` |
| 63 | 1 | CRC-8 | 對 byte 0..62 全部 63 bytes 計算，包含零填充 |

CRC-8 使用 polynomial `0x07`、initial `0x00`、不反射、final XOR `0x00`。
修改任一 header／payload／padding byte 後，都需重新計算 byte 63。

libusb 直接傳這 64 bytes，不在前方加 `00`。部分 Windows HID API 使用的前導 Report ID `00`
屬於該 API 的 buffer 契約，不是本 USB frame 的一部分。

<a id="custom-payloads"></a>

### 2.1 命令與實作範圍

| Command | 名稱 | L | Firmware 行為 | 目前 libusb CLI |
|---|---|---:|---|---|
| `01` | GET_INFO | 0 | 保留；UART 記錄收到，沒有資訊回報 | `check` 不使用此命令 |
| `02` | SET_CONFIG | 3 | count／線序／全域亮度 | static、effect 的第一筆 |
| `03` | SET_STATIC | 3 | 全條指定 RGB，沿用目前亮度 | 沒有獨立子命令 |
| `04` | SET_PIXELS | `1 + 3N` | 每顆各自的 RGB，最多 10 顆 | 沒有對應子命令 |
| `05` | SET_EFFECT | 7 | 選內建效果及參數 | static、effect 的第二筆 |
| `06` | STOP | 0 | 全部熄滅 | off |

目前沒有 command application ACK。IN endpoint 雖已宣告，不能據此等待命令完成回覆。
host header 的 `RGB_RSP_INFO` 常數也不是已實作的 GET_INFO 回應。

### 2.2 SET_CONFIG：command 02、L＝3

| Byte | 欄位 | 有效值與作用 |
|---:|---|---|
| 5 | Count | `1..10` |
| 6 | Order | `00`＝GRB／WS2812；`01`＝RGB／LTST-E563CEGBW |
| 7 | Brightness | `00..FF`＝十進位 0..255，全域亮度 |
| 8..62 | Padding | `00` |

單獨 SET_CONFIG 保留目前效果或逐顆色彩來源。數量減少時，firmware 先送舊長度並清黑移除的尾端 LED。
目前 CLI 的 static／effect 隨後還會送 SET_EFFECT，重新設定效果與動畫相位。

### 2.3 SET_STATIC：command 03、L＝3

| Byte | 欄位 | 作用 |
|---:|---|---|
| 5 | R | 紅色分量 `00..FF` |
| 6 | G | 綠色分量 `00..FF` |
| 7 | B | 藍色分量 `00..FF` |
| 8..62 | Padding | `00` |

此命令使用 SET_CONFIG 留下的全域亮度。CLI 的 `static` 使用下方 SET_EFFECT 的 Static 模式，
因此完整 Linux 範例不依賴另送 SET_STATIC。

### 2.4 SET_PIXELS：command 04、L＝1＋3N

| Byte | 欄位 | 作用 |
|---:|---|---|
| 5 | N | 本幀 LED 數量 `1..10` |
| `6 + 3i` | Rᵢ | 第 i 顆紅色 |
| `7 + 3i` | Gᵢ | 第 i 顆綠色 |
| `8 + 3i` | Bᵢ | 第 i 顆藍色 |
| `5 + L`..62 | Padding | `00`，i 的範圍為 `0..N-1` |

N＝10 時 L＝31（`1F`），最後一顆 B 在 byte 35，byte 36..62 為零填充。
資料一直使用邏輯 RGB triples；firmware 在 SPI 編碼時依 Order 轉為 RGB 或 GRB。
逐顆來源沿用已配置的全域亮度。此格式屬 firmware 功能，尚未由目前 libusb CLI 提供串流播放入口。

### 2.5 SET_EFFECT：command 05、L＝7

| Byte | 欄位 | 值／作用 |
|---:|---|---|
| 5 | Effect | 0 Static、1 Breathing、2 Blink、3 Gradient、4 Flow |
| 6 | R | 紅色分量 `0..255` |
| 7 | G | 綠色分量 `0..255` |
| 8 | B | 藍色分量 `0..255` |
| 9 | Speed | CLI `1..255`，越大越快；wire 值 0 由 firmware 視為 1 |
| 10 | Brightness | `0..255`，更新同一個全域亮度設定 |
| 11 | Direction | CLI 0／1；firmware 將非零值正規化為 1 |
| 12..62 | Padding | `00` |

- Static 忽略 Speed／Direction；Breathing／Blink 忽略 Direction。
- Gradient 使用指定 RGB 的空間明暗變化，Direction 0／1 的三角明暗波形相同。
- Flow 使用內建彩虹，忽略 RGB；Direction 1 改變色序，沒有反轉位移方向。
- firmware 對未知 Effect 回到 Static；CLI 僅允許 `0..4`，不依賴此 fallback。
- SET_EFFECT 重新開始相位；CLI 每次呼叫的 sequence 為 SET_CONFIG＝0、SET_EFFECT＝1。

### 2.6 STOP：command 06、L＝0

byte 5..62 全為 `00`，byte 63 仍須計算 CRC。CLI `off` 只送這一筆，sequence＝0。
STOP 產生黑色輸出；之後可直接用 static／effect 換到其他色彩或效果。

<a id="custom-example"></a>

### 2.7 紅色靜態：完整 frame 範例

```sh
m032_rgb_usb custom static 6 grb 255 0 0 32
```

第一筆 SET_CONFIG 共 64 bytes，每行 16 bytes，最後的 `FE` 為 CRC：

```text
a5 01 02 00 03 06 00 20 00 00 00 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 fe
```

第二筆 SET_EFFECT 共 64 bytes，effect＝0、RGB＝255／0／0、Speed＝128、亮度＝32：

```text
a5 01 05 01 07 00 ff 00 00 80 20 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 20
```

本例 byte 10 的亮度與 byte 63 的 CRC 恰巧都是 `20`，是兩個不同欄位。
以上依封包編碼器建構；CLI log 只印前 12 bytes，截圖沒有顯示完整 padding／CRC。

<a id="vendor-format"></a>

## 3. Vendor：含 Report ID 的 8-byte Output report

官方模式值與 custom 不同。CLI 的 static／effect 依序送 SET_STRIPE、SET_MODE；off 只送 SET_MODE Off。
兩種 report 沒有自製的 Magic、Version、Sequence、Length 或 CRC byte。

<a id="vendor-stripe"></a>

### 3.1 SET_STRIPE：Report ID 02

| Byte | 欄位 | 格式與作用 |
|---:|---|---|
| 0 | Report ID | 固定 `02` |
| 1 | Area bitmask | 原廠 `01`＝stripe 1、`02`＝stripe 2、`03`＝兩條；目前 CLI 固定 `01`／PA.0 |
| 2 | LEDNum | 目前 CLI `1..10`；不是原廠 firmware 的最大顆數宣告 |
| 3 | LED type | `00`＝GRB、`01`＝RGB |
| 4 | Direction | `00`＝Forward、`01`＝Backward；是否有方向差異取決於模式 |
| 5 | AP Sync | 原廠 0＝內建模式、1＝Host 提供逐顆色彩；目前 CLI 固定 `00` |
| 6 | Reserved | 目前 host 填 `00` |
| 7 | Reserved | 目前 host 填 `00` |

本 report 沒有 R／G／B、亮度或 Speed。官方 handler 會將設定寫入 Flash，並重設 TimeCounter。

<a id="vendor-mode"></a>

### 3.2 SET_MODE：Report ID 03

| Byte | 欄位 | 格式與作用 |
|---:|---|---|
| 0 | Report ID | 固定 `03` |
| 1 | Area bitmask | 同 SET_STRIPE；目前 CLI 固定 `01` |
| 2 | Lighting mode | `0x10 + MODE`，有效範圍 `10..1A`，不是直接填 MODE 數字 |
| 3 | R | `00..FF` |
| 4 | G | `00..FF` |
| 5 | B | `00..FF` |
| 6 | Brightness | `00..FF` |
| 7 | Speed | 原廠 byte 範圍 `0..255`；目前 CLI 接受 `1..255` |

| MODE | Byte 2 | 模式 | RGB／亮度的作用 |
|---:|---|---|---|
| 0 | `10` | Off | 黑色輸出 |
| 1 | `11` | Static | 指定 RGB 與亮度 |
| 2 | `12` | Breathing | 指定 RGB 與亮度，加呼吸包絡 |
| 3 | `13` | Strobe | 指定 RGB 與亮度，亮／滅交替 |
| 4 | `14` | Cycling | 內建輪替色彩與亮度 |
| 5 | `15` | Random | 內建隨機選色與亮度 |
| 6 | `16` | Music | 依音量資料與 Music Action 計算，需另送 SET_VOLUME |
| 7 | `17` | Wave | 全條內建色彩漸變；本版沒有套用 Brightness |
| 8 | `18` | Spring | 指定 RGB 與亮度 |
| 9 | `19` | Water | 指定 RGB 與亮度 |
| 10 | `1A` | Rainbow | 內建多色流動與亮度 |

- 主要時間型動畫的 Speed 越大越慢；不能直接套用 custom 的速度語意。
- 例如 Strobe 的半週期使用 `5 × Speed + 275` 個 TimeCounter 單位。
- SET_MODE 會寫 Flash 並重設 TimeCounter；沒有 SET_STRIPE／SET_MODE 的 application ACK。
- 原廠以 mode 作為函式表索引；主機應限制 `0..10`，不要送任意 byte 值試探模式。

### 3.3 官方紅色、亮度與關燈範例

```sh
m032_rgb_usb vendor static 6 grb 255 0 0 32
```

```text
SET_STRIPE: 02 01 06 00 00 00 00 00
SET_MODE:   03 01 11 ff 00 00 20 80
```

| 調整 | SET_MODE 的改變 |
|---|---|
| 紅換綠 | byte 3..5：`FF 00 00` → `00 FF 00` |
| 紅換藍 | byte 3..5：`FF 00 00` → `00 00 FF` |
| 亮度 32 換 128 | byte 6：`20` → `80` |
| Static 換 Breathing | byte 2：`11` → `12` |

`vendor off` 的完整內容為 `03 01 10 00 00 00 00 80`。沒有 SET_STRIPE，也不改動原來的 count／線序。
完整 log 與官方擷取順序見[操作指南](product-uart.html#vendor-log-capture)。

<a id="vendor-extensions"></a>

## 4. 原廠其他 report 格式與目前 CLI 範圍

以下為原廠 source 的擴充介面，供 RD 查閱；目前 `m032_rgb_usb` 沒有對應子命令。

### 4.1 General：Report ID 01、8 bytes

| Byte | SET_VOLUME 的格式 |
|---:|---|
| 0 | `01`，General Report ID |
| 1 | `C0`，SET_VOLUME |
| 2 | Area：`01`／`02`／`03` |
| 3 | Main volume：`0..100`，不是 RGB 的 0..255 |
| 4 | Left volume：`0..100` |
| 5 | Right volume：`0..100` |
| 6 | Music Action：1 POP、2 JAZZ、3 Mixed |
| 7 | Reserved＝`00` |

選 Music 模式本身沒有提供音量。Linux 若要音樂同步，需另實作音量擷取與此 report 的排程。
音量更新與 SET_MODE 的 Flash 設定寫入是不同操作。

General 另含 firmware version `A0`、checksum `A1` 查詢及 ISP 入口 `B0`。
查詢 request 為 `[01, command, 00, 00, 00, 00, 00, 00]`；原廠回覆為：

| Byte | Version 回覆 | Checksum 回覆 |
|---:|---|---|
| 0 | `01` | `01` |
| 1 | `5A` ACK | `5A` ACK |
| 2 | Major | Checksum low byte |
| 3 | Minor | Checksum high byte |
| 4..7 | `00` | `00` |

這些查詢回覆不代表 SET_STRIPE／SET_MODE 也有 ACK。ISP 是 firmware 維護功能，不屬於本 CLI 的 LED 控制入口。

### 4.2 AP Sync：Feature Report ID 04、原廠預設 302 bytes

| Byte | 欄位 | 原廠格式 |
|---:|---|---|
| 0 | Report ID | `04` |
| 1 | Area | `01`／`02`／`03` |
| `2 + 3i` | Rᵢ | 第 i 顆紅色 |
| `3 + 3i` | Gᵢ | 第 i 顆綠色 |
| `4 + 3i` | Bᵢ | 第 i 顆藍色，i＝0..99 |

descriptor 宣告 301 bytes Feature data，加 Report ID 共 302 bytes。
原廠工具透過 HID Feature／EP0 SET_REPORT 傳送；這不是 8-byte Interrupt SET_MODE report。
需配合 SET_STRIPE 的 AP Sync＝1，原廠預設迴圈輸出 100 顆資料。

| EP0 SET_REPORT 欄位 | 值 | 作用 |
|---|---|---|
| bmRequestType | `21` | Host-to-device、Class、Interface |
| bRequest | `09` | SET_REPORT |
| wValue | `0304` | Feature type 3、Report ID 4 |
| wIndex | `0000` | Interface 0 |
| wLength | `012E`＝302 | 包含 Report ID 的資料長度 |

- 原廠 AP Sync 路徑使用 `0xFF` 作輸出亮度，沒有套用 SET_MODE 的 Brightness；Host 需先縮放逐顆 RGB。
- 目前 Linux CLI 固定 AP Sync＝0，沒有此 Feature 串流入口。
- 原廠 100 顆的資料格式不能直接視為目前 CLI 的 `COUNT=1..10` 格式，需依實際 source 整合。

<a id="rgb-brightness"></a>

## 5. RGB 與全域亮度的欄位意義

### 5.1 色彩值與線序

| 輸入 | 意義 |
|---|---|
| R、G、B 各 `0..255` | 三個獨立的 8-bit 分量，並非 256 色調色盤索引 |
| `255 0 0` | 紅 |
| `0 255 0` | 綠 |
| `0 0 255` | 藍 |
| `255 255 0` | 黃 |
| `255 255 255` | 白 |
| `0 0 0` | 指定色為黑；Flow 等內建多色模式會忽略此欄位 |

RGB 有 256³ 種輸入組合；全域亮度縮放及整數量化會減少實際輸出階數。
兩種協定的色彩資料都填邏輯 **R、G、B**，GRB 是 firmware 對燈條的線序設定，不改 CLI 欄位排列。

### 5.2 亮度的縮放方式

設色彩分量為 C、亮度為 B，皆為十進位 `0..255`。目前 source 的靜態輸出為：

```text
custom: output = floor((C × B + 127) / 255)
vendor Static: output = floor(C × B / 255)
```

| C | B | Custom output | Vendor Static output |
|---:|---:|---:|---:|
| 255 | 0 | 0 | 0 |
| 255 | 32 | 32 | 32 |
| 255 | 128 | 128 | 128 |
| 255 | 255 | 255 | 255 |
| 100 | 32 | 13 | 12 |

- 亮度 32 是約 12.5% 的數位倍率，不是感知亮度的線性百分比。
- 呼吸／漸層還會先施加動畫包絡，實際每幀數值隨時間改變。
- custom SET_CONFIG 的 byte 7 與 SET_EFFECT 的 byte 10 都更新**同一份**全域亮度；CLI 填兩次 32 不會平方縮放。
- RGB 全為 0 的指定色，調高亮度仍為黑；custom Flow 使用內建色彩，RGB＝0 仍可亮。
- Vendor Wave 未套用亮度；需要保證熄燈時使用 Off，不以 Wave 的 Brightness＝0 代替。

### 5.3 CLI、封包數值與支援邊界

CLI 使用十進位數字，不接受 `0xFF` 或顏色名稱。常用值的對應：

| 十進位 CLI 值 | 封包十六進位 |
|---:|---|
| 0 | `00` |
| 6 | `06` |
| 10 | `0A` |
| 32 | `20` |
| 128 | `80` |
| 200 | `C8` |
| 255 | `FF` |

調顏色時保留亮度，替換 RGB；調亮度時保留 RGB，替換 Brightness。
目前 CLI 每次送完整配置，effect 命令會重啟相位；它沒有獨立只更新亮度的子命令。

<a id="protocol-source-map"></a>

## 6. RD 修改與對照位置

| 檔案／函式 | 負責內容 |
|---|---|
| `LinuxHost/src/usb_control.c` | `custom_command()`／`vendor_command()`、欄位填入、Interrupt OUT、參數範圍 |
| `LinuxHost/src/rgb_protocol.c` | `RGB_ProtocolBuild()` 的零填充／header／CRC-8 |
| `LinuxHost/src/usb_probe.c` | descriptor profile 與 USB interface ownership |
| 自製 `SampleCode/Template/hid_transfer.c` | 命令長度檢查及資料分派 |
| 自製 `SampleCode/Template/rgb_effect.c`／`rgb_led.c` | 效果、全域亮度與 RGB／GRB 編碼 |
| 官方 `hid_transfer.c`／`Global_Variable.h` | Report ID、General／SET_STRIPE／SET_MODE handler |
| 官方 `Serial_LED.c`／`main.c` | 效果函式表、亮度、Speed、AP Sync 輸出 |

新增 host 功能時，資料格式、firmware 接收行為與 CLI 支援範圍分別核對。
USB 傳送完成不等於 MCU 應用層回覆；log／LED／回覆格式各自確認，逾時不作盲目重送。

目前 custom host 在每筆 64-byte report 後等待 100 ms，包含最後一筆，供 firmware 前景處理及 UART 記錄。
這是傳送節奏，並非 ACK 或已量測的最差處理時間保證。官方 SET_STRIPE／SET_MODE 則涉及 Flash 設定寫入，
不能拿來作高頻逐幀動畫串流。

[回到指南首頁](index.html)
