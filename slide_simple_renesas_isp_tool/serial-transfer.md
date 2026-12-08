[知識庫首頁](https://released.github.io/) · [ISP Tool](index.html) · [串列共用接線與更新流程](serial-isp.html)

<a id="article_top"></a>

# 串列 Custom Transfer 通訊測試

驗證獨立 Transfer 的收送與 CRC，不擦寫 Flash。

<!-- TASK_BODY_BEGIN -->
<a id="serial-transfer-test"></a>

### Custom Transfer 與 Xmodem

安裝所選 standalone Transfer HEX 後，選表中的 Transfer workflow，依序 **Discover Test Target → Transfer Test**。
這些測試不使用 App BIN、不擦寫 Flash，也不回報 installed Boot／App metadata。

- Xmodem Transfer 先以 command0x24 宣告389 useful bytes及 CRC32，再進行128-byte block接收。
- 最後不足128 bytes以1A padding，完成後回到 framed control，讀取 counters。
- CRC16驗證每個區塊，CRC32驗證 useful bytes。
- 診斷用 RAM sink不啟動 Flash或reset。

[接線與安裝產物](serial-wiring.html) · [Log 與診斷](serial-diagnostics.html)

<!-- TASK_BODY_END -->

---

[閱讀任務](serial-isp.html) · [指南入口](index.html)
