[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Shared serial wiring and update flow](serial-isp.html)

<a id="article_top"></a>

# Serial Custom Transfer communication tests

Verify standalone Transfer communication and CRC without writing Flash.

<!-- TASK_BODY_BEGIN -->
<a id="serial-transfer-test"></a>

### Custom Transfer and Xmodem

After installing the selected standalone Transfer HEX, select its Transfer workflow and run **Discover Test Target → Transfer Test**.
These tests use no App BIN, perform no Flash erase / write and report no installed Boot / App metadata.

- Xmodem Transfer first declares 389 useful bytes and CRC32 through command0x24, then receives 128-byte block data.
- The final partial 128 bytes use 1A padding<br>after completion, return to framed control and read counters.
- CRC16 validates each block<br>CRC32 validates useful bytes.
- The diagnostic RAM sink does not start Flash or reset.

[Wiring and installation outputs](serial-wiring.html) · [Log and diagnostics](serial-diagnostics.html)

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-isp.html) · [Guide home](index.html)
