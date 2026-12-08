[Knowledge base](https://released.github.io/) · [ISP Tool](index.html) · [Shared serial wiring and update flow](serial-isp.html)

<a id="article_top"></a>

# Serial Log and diagnostic counters

Review independent Log, RX/TX, queue and Device diagnostics.

<!-- TASK_BODY_BEGIN -->
<a id="serial-device-diagnostics"></a>

### Device serial diagnostics

<a id="serial-uart0-console"></a>

#### UART0 local controls and packet text

- F13, F24, G16 and G22 UART / I2C App and Custom Transfer provide diagnostic text through independent UART0<br>Data remains on UART1 or I2C.
- Terminal uses 115200, 8-N-1<br>Send `z` or `Z` to request a normal MCU reset. App restart still follows the original Boot validation flow<br>Use Tool Enter Boot for update mode.
- Valid packets show `RX` / `TX`, 16-bit `seq`, `cmd`, `len` and full payload. Replies must match the sequence<br>The Tool separately checks CRC and returned data.
- PING / ECHO test data is `i XOR 0xA5`, such as `A5 A4 A7 A6`<br>sequence increments per request, while data retains the fixed test pattern.
- Text output runs in the main loop<br>I2C TX trace waits for complete reply confirmation through final NACK / STOP. CRC errors or incomplete frame data do not produce valid packet trace.
- `TRACE ISP LOG_DROP` indicates dropped diagnostic text, not established data loss. G16 reuses existing packet buffers<br>text service delays the next parse by at most 200ms<br>Other MCU variants use a separate bounded text queue.
- If an I2C reply is not fully read, mailbox abandons the transaction 2 seconds after last activity. The reply is not successfully transmitted, associated pending trace is counted as text loss and pending ENTER is canceled.
- After transaction abandonment, with data bus idle and no update active, UART0 `z/Z` can request a normal reset<br>No additional transaction is required. If bus stays busy, it keeps waiting<br>timeout alone never automatically resets MCU.

This local control applies to UART / I2C App and Transfer above, without changing Boot or Xmodem project controls.

- Transfer Test separately records PING / ECHO / counter (plus CRC128 streaming for Xmodem) and the final live INFO refresh.
- If the subtests pass but INFO refresh fails, the overall operation still fails.
- Operation names and suggested error checks follow the actual I2C / UART / Xmodem interface.
- Original errors remain in Log and error details.


- For a UART / Xmodem App or Transfer advertising diagnostics, Tool shows `Device UART observations` during Discover, Transfer Test and post-update App confirmation.
- This is a snapshot of the current Device run, not a per-update delta.
- `Bridge UART1 observations` comes from the bridge.
- They are recorded separately and do not replace each other.


| Field | Meaning and checks |
| --- | --- |
| RX errors | Device UART receive hardware errors<br>Check baud, voltage, common ground and signals |
| RX drops | New Device data dropped by a full receive queue<br>Check main-loop work, long IRQ masking and transmission pacing |
| TX timeouts | Device local transmission did not complete within bounds<br>A different observation point from a peer missing ACK |
| RX peak／pending | Peak queue usage during this run / pending bytes at the snapshot |

- Without advertised diagnostic capability, Tool sends no diagnostic command and does not substitute zero for unavailable information.
- Boot update and I2C mailbox retain their respective capabilities.
- Missing UART diagnostics do not block updates.
- Packet fields are maintained in [Serial diagnostic format](https://released.github.io/slide_boot_loader_for_RL78/serial-device.html#serial-uart-diagnostics).

[Update cancellation and error interpretation](serial-app-update.html#serial-recovery-guidance)

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-isp.html) · [Guide home](index.html)
