[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [串列共用接線與更新流程](serial-isp.html)

<a id="article_top"></a>

# G16 I2C Reference 唯讀探索

讀取 reference sample 資訊與核對唯讀操作範圍。

<!-- TASK_BODY_BEGIN -->
<a id="4-i2c-master"></a>

## I2C：G16 Reference 探索

選擇 G16 Reference workflow 時，可依指定 port／address 讀取參考裝置資訊。
UART／Xmodem／I2C App 更新與 Custom Transfer 見[串列 device 操作](https://released.github.io/slide_simple_renesas_isp_tool/serial-isp.html)。

1. Probe Host → I2C Master → IICA0／100kHz。
2. Slave 使用7-bit位址 `0x09`。
3. `Probe G16 Reference` 讀取 inquiry／signature／area。
4. Port、rate 或 address 調整後重新 Probe。

探索回覆用於核對連線與參考資訊。
此模式提供探索及 BIN CRC16 檢查，Start Firmware Update 顯示 BLOCKED。

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-isp.html) · [指南入口](index.html)
