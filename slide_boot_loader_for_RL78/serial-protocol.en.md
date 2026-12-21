[Knowledge base](https://released.github.io/) · [RL78 Bootloader](index.html) · [Serial ISP project settings](serial-device.html)

<a id="article_top"></a>

# Serial Frame, commands and INFO reference

Look up shared control frames, commands, fields and Status for UART/I2C/Xmodem.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/serial-protocol.html) · [RH850](../slide_boot_loader_for_RH850/serial-protocol.html) · [RA6](../slide_boot_loader_for_RA6/serial-protocol.html) · [U5L](../slide_boot_loader_for_U5L/serial-protocol.html)

</details>

<!-- TASK_BODY_BEGIN -->
<a id="guide-serial-device-5"></a>

### Framed control and INFO

| Frame byte | Bytes | Meaning |
| --- | --- | --- |
| 0..1 | 2 | 49 53 marker |
| 2／3 | 1 each | framing version1/request0 or response1 |
| 4..5 | 2 | sequence LE16，1..65535 |
| 6／7 | 1 each | command／status，request status0 |
| 8..9 | 2 | payload length LE16, 0..96 |
| 10.. | 0..96 | payload |
| After the payload | 4 | CRC32 of the header and payload, LE32 |

- CRC32/ISO-HDLC：reflected polynomial EDB88320，initial／final XOR FFFFFFFF。
- 123456789=CBF43926。
- The Frame is at most 110bytes.
- UART partial frame200ms timeout.
- The same sequence permits replay only of an identical request.


| Command | Purpose |
| --- | --- |
| 01 INFO | 88-byte live contract／mode／MCU／geometry／installed App／capabilities |
| 02 ENTER | After reply completion, reset to the Boot<br>The Boot directly returns ACK |
| 03 METADATA | LE16 offset plus 4..64bytes<br>stage256 in order without erasing Flash |
| 04 START／0E FORCE_START | LE32 complete size plus LE32 trailing CRC<br>Validate metadata and policy first |
| 05 WRITE／06 END | UART/I2C: ordered64-byte write and full-image validation<br>The Xmodem Boot rejects this and uses raw block/EOT instead |
| 07 ABORT | Clear session/staging without restoring erased/programmed contents |
| 08 READ_METADATA／09 VERIFY | Read back valid App metadata/Boot read-only full-image recalculation |
| 20 PING／21 ECHO | The App/Transfer returns 0..96bytes |
| 22 STATS／23 CLEAR_STATS | App/Transfer four LE32 values: requests, replays, errors, written |
| 24 STREAM_TEST | Xmodem App/Transfer declares size1..65536 and CRC32, then enters the RAM diagnostic sink |
| 25 DIAGNOSTICS | A capability-advertising UART/Xmodem App/Transfer replies with a read-only 24-byte UART snapshot |

The following offset values are relative to INFO payload byte 0. Multi-byte integers use little-endian.

#### INFO payload：88 bytes

| Offset | Bytes | Field and meaning |
| --- | --- | --- |
| 00 | 1 | contract：UART＝1、I2C＝2、Xmodem＝3 |
| 01 | 1 | mode：Boot＝0、App＝1、Transfer＝2 |
| 02 | 1 | transport：I2C＝02、UART／Xmodem＝04 |
| 03 | 1 | max-write：UART／I2C＝64、Xmodem＝128 |
| 04..05 | 2 | MCU target ID |
| 06／07 | 1 each | installed App valid/update active |
| 08..0B | 4 | App start |
| 0C..0F | 4 | Complete App BIN capacity |
| 10..13 | 4 | Code Flash bytes |
| 14..17 | 4 | Reserved Boot bytes |
| 18..1B | 4 | Flash erase bytes |
| 1C..1F／20..23 | 4 each | Boot version／build |
| 24..27 | 4 | Compiled bus rate: UART baud or I2C Hz |
| 28..2B／2C..2F／30..33 | 4 each | installed App version/build/complete BIN size |
| 34／35 | 1 each | installed version-control policy／App ready |
| 36..37 | 2 | capabilities bitmap |
| 38..47 | 16 | part ASCII，NUL padding |
| 48..53 | 12 | family ASCII，NUL padding |
| 54..57 | 4 | IRQ ABI |

- Boot capability 0F, App3C, Transfer10.
- The Transfer does not report installed App/Boot partitions or IRQ ABI<br>corresponding values are zero.
- An App/Transfer with a UART diagnostic callback additionally advertises capability bit6 (0x40).
- The Boot does not add this bit.


#### Update command payload

| Command | Payload offset | Bytes | Meaning |
| --- | --- | --- | --- |
| 03 METADATA | 00..01 | 2 | Metadata offset, 4-byte aligned |
| 03 METADATA | 02.. | 4..64 | Metadata bytes<br>Each chunk is a multiple of 4, sequentially covering 256 bytes |
| 04 START／0E FORCE_START | 00..03 | 4 | Complete BIN bytes, including vectors, Metadata, padding, and trailing CRC |
| 04 START／0E FORCE_START | 04..07 | 4 | CRC32 value stored at the BIN end |
| 05 WRITE | 00..03 | 4 | offset from the BIN start |
| 05 WRITE | 04.. | 4..64 | UART/I2C bytes programmed in this transaction<br>Non-final blocks use 64 bytes<br>the final block uses the actual remainder |
| 06 END／07 ABORT／09 VERIFY | None | 0 | END complete validation, ABORT clears the transaction, VERIFY read-only validation |
| 08 READ_METADATA | 00..01／02 | 2／1 | Metadata offset/requested bytes<br>Requires a valid installed App |
| 24 STREAM_TEST | 00..03／04..07 | 4 each | Xmodem App/Transfer useful size/CRC32 |

- Successful replies retain the request sequence and command, with type=response and status=00.
- Commands with data include their corresponding payload.
- A decodable but rejected command returns an error status and an empty payload.


<a id="serial-status-codes"></a>

#### Status and error handling

| Status | Name | Meaning and checks |
| --- | --- | --- |
| 00 | OK | Command accepted<br>Completed updates still require END/EOT validation and App confirmation |
| 01 | BAD_COMMAND | Command is outside the current role, protocol, or capability |
| 02 | BAD_SIZE | payload, offset alignment, or data-block length does not meet the requirements |
| 03 | BAD_STATE | Incomplete Metadata staging, no START, or the current state rejects the command |
| 04 | BAD_SEQUENCE | Command sequence/replay contents or Metadata/BIN offset is out of order |
| 05 | BAD_METADATA | MCU, interface, layout, size, IRQ, or image-contract mismatch |
| 06 | BAD_VERSION | A valid installed App enables version control and the incoming version is older |
| 07 | FLASH_ERROR | Actual erase or write API failure |
| 08 | CRC_ERROR | Full-image or VERIFY validation failed |

Data that cannot form a valid frame executes no command and is not guaranteed a status reply.
- Status names/values come from project-local `hal/isp/isp_protocol.h`
- `isp_device.c` checks command conditions.

#### Bootloader and protocol format by interface

| Interface | Boot workflow | Protocol Format |
| --- | --- | --- |
| UART | [Reception, interrupts, and updates](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-boot-flow) | [UART frames and diagnostics](https://released.github.io/slide_boot_loader_for_RL78/uart-device.html#uart-protocol) |
| I2C | [Slave mailbox and updates](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-boot-flow) | [I2C request／reply window](https://released.github.io/slide_boot_loader_for_RL78/i2c-device.html#i2c-protocol) |
| Xmodem | [Control/raw block and completion](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-boot-flow) | [XMODEM-CRC128](https://released.github.io/slide_boot_loader_for_RL78/xmodem-device.html#xmodem-protocol) |

<!-- TASK_BODY_END -->

---

[Reading tasks](serial-device.html) · [Guide home](index.html)
