[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# Layer-by-layer CAN update walkthrough

Compare data flow across the Tool, MCU CAN host and MCU CAN device.

<!-- CAN_WALKTHROUGH_BEGIN -->
<a id="can-update-walkthrough"></a>

## CAN update walkthrough: Tool → MCU CAN host → MCU CAN device

This chapter follows one update path through Tool operations, transmitted data, processing functions and Flash write timing.
For complete byte specifications, see [Flash / metadata byte addresses and CAN formats](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).
[MD source](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_UPDATE_WALKTHROUGH_zh-TW.md) and
[Downloadable PDF (Traditional Chinese)](https://github.com/released/simple_renesas_isp_tool/blob/main/docs/CAN_UPDATE_WALKTHROUGH_zh-TW.pdf) are available for offline reference.

This chapter uses **F13 Classical CAN** CAN Upgrade as its example: control ID `0x700/0x701`, raw data IDs `0x720..0x727`,
App start `0x2000` and metadata at image offset `0x100..0x1FF`. These are example contracts, rather than fixed values for every MCU.
For updating the Host App itself, see [Misc / UART](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware).

### A. Three-layer responsibilities and information sources

| Layer | Inputs and outputs | Decisions owned | Outside responsibility |
| --- | --- | --- | --- |
| PC Tool | BIN／UI → Host Link UART commands | Offline BIN, update policy and live target compatibility<br>Build CAN update packets | Does not directly access a device Flash register |
| MCU CAN host App | Host Link → CAN TX<br>CAN RX → Host Link response | UART framing / CRC16, generic CAN record, transmission completion and wait conditions | Forward CAN frames<br>The device handles App metadata and erase / write |
| MCU CAN device Boot | CAN command／raw data → ACK | metadata contracts, RAM blocks, CRC, Flash boundaries, full image and Boot→App | Does not parse PC Host Link or need the COM name |
| MCU CAN device App | CAN INFO／ENTER | Report App / Boot summary<br>Explicitly request Boot reentry | Does not handle Boot block erase / write in normal App execution |

#### Three-layer data exchange

```mermaid
flowchart TD
    U["User: select CAN / load Device App BIN"] --> T["Tool: validate offline, then compare live target"]
    T --> H["MCU CAN host App<br/>Decode Host Link and forward generic CAN frames"]
    H --> D["MCU CAN device Boot<br/>Decode CAN, stage in RAM, validate before writing Flash"]
    D --> R["MCU CAN device ACK → MCU CAN host UART response → Tool checks"]
    R --> E["reset after successful END; Boot revalidates and App execution is confirmed separately"]
    X["Misc / UART: update MCU CAN host App itself<br/>A separate flow that does not traverse MCU CAN device"] -.-> H
```

| Data seen in UI / communication | Source | Meaning | Does not mean |
| --- | --- | --- | --- |
| UPDATE BIN / shared metadata | File loaded on the PC | Offline image and update policy for the pending write | Not the content installed on the board |
| DEVICE TARGET／BOOT CODE／INSTALLED APP | CAN INFO pages from MCU CAN device | Identity, layout, version, capacity and policy summary reported by live firmware | Discover does not read back complete 256-byte Flash metadata<br>Nor is it a read-back CRC |
| HOST BRIDGE／Host descriptor | MCU CAN host Host Link identity and its own metadata | Which bridge, supported port / commands and Host App information | Displayed separately from the external device App BIN |

### B. User operations and internal actions

| Operation order | What to inspect in UI | Actual action / code entry | Does F13 Flash change? |
| --- | --- | --- | --- |
| 1. Wire hardware / open Tool | COM friendly name only assists port selection | F24 and F13 / analyzer use the same CAN bitrate, common ground and termination<br>F13 EVB TJA1050T uses 5 V | No |
| 2. Open + Probe Host | HOST BRIDGE VERIFIED LINK / port / capabilities | Read Host Link identity and capabilities<br>For a self-updatable bridge, also validate its descriptor / metadata | No |
| 3. CAN／Load Update Image | UPDATE BIN is OFFLINE<br>CRC Result / Metadata Status / Allowed Updates | `CMainFrame::LoadBinaryFromPath` → `InspectImage` / `ValidateLoadedFirmwareImage`<br>Select `_update.bin`, rather than HEX or Host BIN | No |
| 4. Discover Target | DEVICE TARGET、BOOT CODE、INSTALLED APP | `ProcessDiscoverF13Boot` → `GetTargetInfo`: INFO pages check mode / rate / IDs | No |
| 5. Enter Boot (if still in App) | DEVICE TARGET changes to Bootloader | `ProcessEnterF13Bootloader` → ENTER ACK → wait for reset → INFO + HELLO | No |
| 6. Check Ready / Missing | The central prerequisite list must have no missing items | `CMainFrame::UpdateUi`<br>File, route, bit12, Boot ready and live layout must all be compatible | No |
| 7. Start Device Update | progress／shared log | worker revalidates → metadata RESET / stage / SEAL → START → blocks → END | Starts only at a valid COMMIT |
| 8. Confirm results | END ACK and App confirmed are recorded separately | The Tool waits for APP_READY, then compares live INFO identity / version / build / size with the loaded BIN<br>Reports are saved automatically | The update flow has written data |

- BIN loading and Probe can occur in either order.
- All checks must pass before Start.
- Transfer Test / Bridge Self Test only diagnose communication and do not replace CAN Upgrade image validation.
- For full operations, see [Tool operation](https://released.github.io/slide_simple_renesas_isp_tool/#tool-operation).


### C. How the Tool decides whether a BIN is updatable

```mermaid
flowchart TD
    F["LoadBinaryFromPath: read BIN bytes"] --> I["InspectImage: parse metadata<br/>Calculate stored / calculated CRC32 separately"]
    I --> M{"metadata structure and values valid?"}
    M -->|No| NO["BLOCKED: show reason; send no update"]
    M -->|Yes| C{"Full image CRC32 matches?"}
    C -->|No| NO
    C -->|Yes| P{"DEVICE_APP and CAN allowed?"}
    P -->|No| NO
    P -->|Yes| L["Offline validation passes<br/>Compatibility with the board remains unconfirmed"]
    L --> V["Await live target and Boot ready checks"]
```

| Validation gate | Checked byte / data | Rejection example | UI / code decision |
| --- | --- | --- | --- |
| Minimum structure | entry / vector reservation, 256-byte metadata from 0x100 and trailing CRC4<br>At least 516 bytes and 4-byte aligned | Empty, truncated or raw App code only | `ParseMetadata`<br>entry must not be FFFFFFFF |
| Format and identity | image magic, image format, core length, flags, protocol and checksum<br>MCU strings and padding | BUR1 Host BIN on CAN TAB, invalid magic / strings | Metadata Status and Allowed Updates<br>Checks more than the file extension |
| Geometry and capacity | image_size equals file length<br>start / capacity / Flash / Boot / erase / minimum | Exceeds Flash, or start is not erase-aligned | `ParseMetadata` bounds checks |
| Reserved region | metadata offset 0x80..0xFF, 128 bytes, must be FF | Incompatible extension fields without a contract update | reserved checks<br>Not an arbitrary zero-filled region |
| Integrity | CRC32 of the first N-4 bytes versus final 4 bytes LE32 | Valid metadata but corrupt code region | CRC Result MATCH<br>`ValidateImage` requires equality |
| Update policy | UPD1 role／allowed transports／IRQ ABI／minimum boot | Selecting I2C for a CAN-only Device App<br>Host App on CAN | `image_policy::Allows`<br>Recheck update policy after changing TAB |

`InspectImage` results “Metadata Status = VALID” and “CRC Result = MATCH” are independent,
and both passing establishes only offline validity. CRC provides integrity, not a signature or authentication.

### D. Comparing offline BIN with an online target

```mermaid
sequenceDiagram
    participant U as User／Tool UI
    participant W as Tool worker／target profile
    participant H as MCU CAN host
    participant D as MCU CAN device
    U->>W: Discover Target
    W->>H: generic TX_WAIT_RX (containing an INFO page)
    H->>D: CAN ID700：07 page
    D-->>H: CAN ID701：INFO summary
    H-->>W: Host Link response (containing CAN RX)
    W-->>U: Display live state / layout / Boot / App
    opt target is in App, user presses Enter Boot
        W->>H: generic request (containing ENTER06)
        H->>D: ENTER, MCU CAN device performs reset after ACK
        W->>H: INFO / HELLO again
        H->>D: Confirm Bootloader
        D-->>W: Report Boot capabilities through MCU CAN host
    end
    W-->>U: Compare BIN and live target, Ready only when all match
```

| Comparison group | BIN metadata | live INFO / Host capabilities | Failure handling |
| --- | --- | --- | --- |
| Identity | target_id、mcu_family、mcu_part | Same fields in target INFO | Do not infer identity from USB-UART descriptions or a loaded file |
| Protocol | image format、protocol ID／version、checksum | live format／protocol／checksum | Uses the BEGIN / raw data / COMMIT block flow |
| Flash | start、capacity、Flash size、Boot reserve、erase、minimum | All live layout fields match | Checks more than whether image size fits capacity |
| CAN | mode／ID format／nominal mask／data mask／request／response | Same live contract<br>Selected settings must also be supported | Changing bridge rate does not change the fixed F13 rate |
| Policy | DEVICE_APP, CAN allowed, fixed IRQ ABI and minimum boot | live role / CAN allowed / IRQ ABI<br>Sufficient boot_version | UI and worker `ImageMatchesTarget` check independently |
| Transport capabilities | This path requires generic burst | Host Link v2／128-byte payload／bit12<br>F13 block INFO | If bit12 is absent, update Host App through Misc first; do not start directly |
| Execution state | Valid file and compatible App Start Override | Confirmed Bootloader<br>HELLO target / capacity matches INFO | App requires ENTER first<br>Updates are blocked while COM is closed or busy |

### E. How a BIN block crosses UART and CAN

| Term / unit | Size | Purpose on this path | Scope and differences |
| --- | --- | --- | --- |
| metadata region | 256 bytes | image offset 0x100..0x1FF<br>128 core + 128 reserved | Not the size of one Host Link packet |
| metadata staging chunk | 4 bytes | METADATA08 carries 4 metadata bytes per request, 64 requests total | Not the current raw App data useful length |
| image block | Up to 64 bytes | RAM staging / block CRC / one COMMIT ACK | Not a CAN FD frame |
| raw CAN data frame | Up to 8 bytes | The low 3 bits of ID identify the segment; payload consists entirely of image bytes | Byte0 is not used for a command<br>The last segment may use DLC4 |
| Host Link burst payload | A full block is 122 bytes | 12-byte burst header + 10 ×（ID2 + DLC1 + data8） | Within the 128-byte payload limit<br>136 bytes including UART framing |
| Flash write word／erase block | 4／1024 bytes | F13 writes 4 bytes at a time and erases 1 block at each erase boundary | Write units differ from CAN transfer units |

#### Block encapsulation and reply

```mermaid
flowchart TD
    B["BIN: extract up to 64 bytes<br/>image_offset; calculate block CRC32"] --> C["Tool Client::SendBlock<br/>BEGIN + raw segments + COMMIT"]
    C --> U["UART cmd22 generic burst<br/>Full block: 10 frames / payload122 bytes"]
    U --> H["MCU CAN host: send 10 Classical CAN frames in order<br/>Not one CAN FD frame"]
    H --> R["MCU CAN device: BEGIN clears bitmap<br/>raw ID720..727 writes 64-byte RAM"]
    R --> V["COMMIT: compare bitmap / offset / CRC / metadata"]
    V --> F["Only then write Flash and return one ACK"]
    F --> A["MCU CAN host returns UART response; Tool checks block index / next address"]
```

### F. F24 (MCU CAN host) reception and forwarding flow

```mermaid
flowchart TD
    R["HostLink_Process<br/>Read bytes from UART RX queue"] --> P["consume_byte／evaluate_parser<br/>SOF／version／length／CRC16"]
    P -->|Invalid| X["Resynchronize / reply with error; do not start CAN transaction"]
    P -->|Valid| D["dispatch_request: cmd22<br/>cb_decode validates generic burst records"]
    D --> Q["schedule_can_transaction<br/>Enqueue in bounded transaction queue"]
    Q --> T["process_can_transaction<br/>CAN_HostTransmit / PollTransmit advances frame by frame"]
    T --> W["After sending all data, wait for RX matching ID / mask / DLC"]
    W --> S["finish_can_transaction → send_response<br/>Or bounded timeout / CAN error"]
```

| Code location | Check / action | Results available for comparison |
| --- | --- | --- |
| `host_link_protocol.c`：`validate_header`／`evaluate_parser` | UART header CRC16, payload length ≤128, payload CRC16<br>May arrive in fragments byte by byte | UART framing / CRC errors and CAN target status belong to different layers |
| `can_burst.inc`：`cb_decode` | 1..10 records, Standard ID, DLC≤8, timeout, nonzero mask and full length / gap | An invalid generic request returns BAD_ARGUMENT directly<br>No F13 command has been decoded yet |
| `host_link_protocol.c`：`schedule_can_transaction` | Bounded queue / replay handling for identical sequence and payload | UART retry does not arbitrarily add target Flash writes |
| `host_link_can_process.inc`：`process_can_transaction` | Nonblocking TX / GAP / RX / ABORT<br>Wait for matching RX after all frame transmissions | bridge TX complete means only the CAN transmission phase is complete |
| `can_fd_module.c`：`CAN_HostTransmit` | Pass decoded frame structures to `R_CAN_SendByTXMB`<br>ISR records events / RX queue | Registers and driver stay in the board backend; target logic stays outside ISR |
| `finish_can_transaction`／`send_response` | Place the CAN RX record in a Host Link response with the same sequence | After outer status OK, the Tool still parses inner F13 status / detail / value |

- Host Link 115200 / 460800 / 921600 applies to PC↔F24.
- CAN 500K applies to the separate F24↔F13 link.
- F24 does not write UART baud into F13 metadata or automatically program a received BIN into its own App.
- For F24 self-update, see [Misc Host App update](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware).


### G. How F13 (MCU CAN device) classifies CAN RX

```mermaid
flowchart TD
    F["CAN_BootRead<br/>R_CAN_ReadRxFIFO0"] --> V{"Standard data frame<br/>Valid ID and DLC greater than 0?"}
    V -->|No| N["Ignore and continue reception"]
    V -->|Yes| I{"CAN ID？"}
    I -->|"700 control"| C["CAN_BootReceive<br/>switch DB0; check DLC / state per command"]
    I -->|"720..727 raw"| S{"START accepted?"}
    S -->|No| N
    S -->|Yes| B["BlockSegment: segment = low 3bits of ID<br/>Update RAM / bitmap only; no per-segment ACK"]
    C --> A["Control reply through CAN_BootSend<br/>No BEGIN reply; block ACK only for COMMIT"]
```

| Received content | Decoder input | State / length requirements | Result |
| --- | --- | --- | --- |
| INFO07／HELLO01 | DB0 and INFO DB1 page | INFO DLC2<br>HELLO reports Boot state / capabilities | Read summary<br>No Flash writes |
| METADATA08 | DB1..2 metadata offset、DB3=00、DB4..7 bytes | Before START, DLC8<br>offset is 4-byte aligned and cannot skip | Write metadata RAM and return next offset |
| SEAL09／START02 | SEAL DB4..7 CRC<br>START protocol / target / size | Allow START only after all 256 metadata bytes are present and contract / CRC are valid | Create an update session only<br>No Flash erase |
| BLOCK_BEGIN0B | DB1..3 image offset、DB4..7 block CRC | After START, DLC8<br>64-byte offset<br>Current or previous committed block | Initialize block RAM / bitmap<br>No ACK |
| raw ID720..727 | index=ID&7<br>DB0..7 are all image data | After START with valid BEGIN<br>DLC must equal actual segment length | Complete the bitmap<br>Identical duplicates are accepted; conflicts invalidate the block |
| BLOCK_COMMIT0C | offset / CRC match BEGIN | started, DLC8, complete bitmap and matching block CRC | Only then compare metadata / write Flash<br>Return block ACK |
| END04／ABORT05 | DB0 | END requires full size / Flash metadata / full image CRC<br>ABORT ends the session | reset after successful END<br>ABORT does not restore the previous image |

### H. Complete metadata, SEAL and START

- Normal START also checks the currently valid App version policy.
- `FORCE_START 0E` bypasses version ordering only for this transaction.
- All other contract / CRC / Flash checks remain identical.
- For maintenance confirmation and password, see [force downgrade operations](https://released.github.io/slide_simple_renesas_isp_tool/#force-old-version).


```mermaid
flowchart TD
    R["METADATA_RESET0A<br/>staged＝0；sealed＝0"] --> C["64 METADATA08 requests<br/>offset 0000, 0004 … 00FC"]
    C --> S["SEAL09: complete 256 bytes?<br/>MetadataValid contract + metadata CRC32"]
    S -->|Failure| X["Reject START; Flash has not yet been erased"]
    S -->|Pass| P["sealed = 1; still only in RAM"]
    P --> A["START02: protocol / target / size<br/>Matches sealed metadata / Flash driver state?"]
    A -->|No| X
    A -->|Yes| V{"Normal START: installed policy permits version?<br/>Or an explicit FORCE_START this time"}
    V -->|No| X
    V -->|Yes| B["started = 1; expected offset = 0<br/>image block reception is now allowed"]
```

| Stage | Tool function / data | F13 function / decision | Guarantee and limits |
| --- | --- | --- | --- |
| RESET | `Client::StageMetadata` first clears the old session<br>On BAD_STATE, it can ABORT and retry once | `MetadataReset` clears staged / sealed | Does not clear Flash<br>Does not guarantee the old image remains usable |
| 64 chunks | Read image[0x100..0x1FF]<br>4 bytes per request, waiting for ACK | `MetadataStage`: no skipped offsets<br>Accept identical replays; reject conflicts | Update RAM only<br>ACK detail is the next metadata offset |
| SEAL | CRC32(metadata: all 256 bytes) | `MetadataSeal` → `MetadataValid` + CRC<br>Check fixed contract and reserved FF | Not full image CRC<br>Code region bytes remain unconfirmed |
| START | `Client::Start` sends protocol / target / image_size | size = sealed words[6]<br>FSL healthy<br>Set address / expected | START ACK does not mean erase completion |
| Transmit the actual image | `RunUpdate` starts at image offset0, with up to 64 bytes per block | The image blocks containing metadata are sent again<br>Compare against sealed RAM before COMMIT | It is invalid to stage metadata A and then write metadata B |

### I. Compare byte and address using the first metadata chunk

- This teaching example assumes Bootloader, before START and after a successful RESET.
- It does not authorize arbitrary analyzer scans or automatic erase / write.
- For the full byte-level table, see [Format reference](https://released.github.io/slide_boot_loader_for_RL78/#flash-metadata-can-reference).


| Packet | CAN ID／DLC | Data bytes | Interpretation |
| --- | --- | --- | --- |
| Read-only INFO page0 | TX700／2 | `07 00` | command INFO、page0 |
| Boot INFO reply | RX701／8 | `07 00 00 02 3B F1 05 06` | INFO／OK／page0／Bootloader<br>target F13B、protocol5、image format6 |
| First metadata chunk | TX700／8 | `08 00 00 00 43 41 4E 00` | METADATA<br>meta offset0000<br>reserved00<br>4 bytes contain ASCII CAN\0 |
| metadata chunk ACK | RX701／8 | `08 00 04 00 00 01 00 00` | OK<br>detail0004 = next metadata offset<br>value00000100 = 256 bytes |
| Successful first block commit ACK | RX701／8 | `0C 00 00 00 40 20 00 00` | COMMIT OK<br>block index0<br>Next absolute Flash address2040<br>Not a metadata offset |

#### Address conversion and ACK units

| The same magic byte C | Formula | Example value |
| --- | --- | --- |
| metadata-relative offset | First chunk offset + byte0 | 0x00 |
| BIN-relative offset | manifest offset + metadata offset | 0x100 + 0x00 = 0x100 |
| Staging location | metadata RAM bytes[offset] | The first byte of `g_metadata_words`, not yet in Flash |
| Actual write location | App start + BIN offset | 0x2000 + 0x100 = 0x2100 |
| The image block containing this byte | floor(BIN offset /64) | block index4, image offset0x100<br>Not block 0 |

- metadata chunk ACK detail counts bytes.
- BLOCK_COMMIT ACK detail is a block index.
- END ACK detail is the low 16 bits of image_size/4.
- Identical field locations do not imply identical units.


### J. COMMIT is the RAM → Flash boundary

- The following 4-byte writes and 1KiB erase boundaries apply to F13.
- RH850 uses a 256-byte Flash page buffer; each 64-byte COMMIT first validates and accumulates into the page.
- Flash is committed only when the page fills or the image ends.
- For full differences, see [RH850 blocks and page writes](https://released.github.io/slide_boot_loader_for_RH850/can-device.html#rh850-can-block-write).


```mermaid
flowchart TD
    C["BLOCK_COMMIT：BlockCheck<br/>BEGIN offset／CRC／bitmap／RAM CRC"] --> Q{"All checks pass?"}
    Q -->|No| E["Reply with error; do not enter Flash write this time"]
    Q -->|Yes| R{"replay of the last committed block?"}
    R -->|Yes| P["Check existing Flash block CRC<br/>On match, ACK without erase / rewrite"]
    R -->|No| M["For metadata blocks<br/>Compare each word with sealed metadata"]
    M -->|Mismatch| E
    M -->|Pass or not metadata| W["CAN_BootWrite: check boundaries<br/>erase at 1024-byte boundary, then write 4 bytes at a time"]
    W -->|All successful| A["Advance expected_offset<br/>ACK: block index + next address"]
    W -->|Failure| F["FLASH_ERROR; possibly partially written<br/>End session; not an ordinary replay"]
```

| Condition | Decision | Flash behavior | May the Tool advance? |
| --- | --- | --- | --- |
| Missing segment / wrong DLC / conflicting duplicate / wrong offset | bitmap / bad flag / BEGIN and COMMIT mismatch | No write this time | BAD_SEQUENCE<br>Bounded whole-block replay |
| block CRC mismatch | Calculate CRC32 over actual block length in RAM | No write this time | CRC_ERROR<br>Bounded whole-block replay |
| Actual metadata differs from SEAL | Compare image offset0x100..0x1FF words with staging RAM | Do not write this block<br>Earlier blocks may already have changed | BAD_IMAGE, terminate<br>Not rollback |
| Current normal block | offset = expected<br>Size fits image / Flash range | Erase at erase boundaries, then write 4 bytes at a time | Advance only with correct ACK index / next address |
| replay of the last committed block | offset is 64 below expected; both RAM / Flash CRC match | No rewrite or repeated erase | May return the same next address ACK<br>Not arbitrary-position resume |
| FSL erase / write failure | Flash library returns an error | Report partial write state and retain Boot recovery | FLASH_ERROR; do not mask with ordinary CRC retry |

- Currently, `Client::SendBlock` performs bounded whole-block replay on bridge TIMEOUT or F13 BAD_SEQUENCE / CRC_ERROR.
- It still checks ACK block index and next address.
- This is not disconnected-transfer resume.
- On cancellation / failure, `RunUpdate` attempts best-effort ABORT, then the worker stops CAN.
- If the physical link is disconnected, ABORT delivery cannot be guaranteed.


### K. END, reset and Boot→App are three steps

```mermaid
flowchart TD
    E["END04"] --> N{"All image_size bytes received<br/>and next address correct?"}
    N -->|No| X["Reply with error / remain in Boot; not update success"]
    N -->|Yes| M{"Flash metadata valid<br/>and size matches session?"}
    M -->|No| X
    M -->|Yes| C["Calculate CRC32 over N-4 Flash bytes<br/>Compare with stored CRC at Flash tail"]
    C -->|Mismatch| X
    C -->|Match| A["END ACK returns CRC; Tool checks<br/>MCU CAN device records completion and performs reset"]
    A --> B["Boot reruns boot decision / image validation at startup"]
    B --> V["Jump to App only with all conditions met<br/>Obtain separate App log / INFO / functional evidence"]
```

- For full ENTER, RAM handoff, checksum, timeout and failure-stays-in-Boot conditions, see the [F13 Boot→App conditions flowchart](https://released.github.io/slide_simple_renesas_isp_tool/#f13-boot-flow).
- Only an ENTER session with a valid old App enables 30-second inactivity.
- Before START, it may return after revalidating the old App; after START acceptance, timeout does not automatically return to App.
- Invalid-App recovery does not enable that timeout.
- ABORT / fatal error does not guarantee automatic return.


| Observed evidence | What it actually establishes | Further evidence needed |
| --- | --- | --- |
| PC BIN CRC MATCH | Local file N-4 bytes match trailing CRC | metadata / route / live target still require checks |
| analyzer sees 700 / raw frames | Those packets exist on the CAN bus | Does not establish F13 decoding, Flash success or App execution |
| CAN ACK bit／F24 TX complete | A node acknowledges link / controller transmission | Not equivalent to F13 Boot COMMIT ACK |
| Host Link status OK | bridge completes the specified transport transaction | Inner F13 status still needs decoding<br>It may indicate an error |
| F13 COMMIT ACK OK | That block succeeded<br>The Tool also checks index / next address | The full image has not yet passed END validation |
| END ACK＋matching CRC32 | F13 successfully validates the complete image written to Flash | Actual App entry after reset still needs independent evidence |
| New App UART log / refreshed INFO / actual function | Observable App execution and version / functionality | Does not establish acceptance of every IRQ / power-loss / high-speed reliability condition |

### L. Symptoms and layered diagnostics

| Symptom | First checks | Related flow | Handling |
| --- | --- | --- | --- |
| Tool Metadata VALID but CRC MISMATCH | Truncated file / post-build / trailing CRC | C: Offline validation | Start updates only after CRC passes |
| CRC MATCH but Update blocked | DEVICE_APP／CAN allowed、IRQ／minimum boot、live layout、bit12 | D: Online compatibility | Check the image and live target against the actual mismatched fields |
| Probe timeout | Correct COM, binary UART / Host baud and F24 App / Boot state | B／F：Host Link | Probe only the explicitly selected COM |
| F24 TX error／bus error | Power, CANH/L, common ground, termination and each node bitrate / clock<br>F13 transceiver 5V | F / G: Physical and transport layers | Confirm physical transport before protocol decoding |
| 700 present but no 701 | F13 state / RX filter / ID / DLC and transceiver<br>Transfer710 versus Boot700 | G: Receive classification | Use ID / protocol corresponding to the current mode |
| SEAL BAD_IMAGE／CRC_ERROR | All 64 chunks, fixed contract / reserved FF and metadata CRC | H：metadata RAM | Continue the update flow only after metadata passes SEAL |
| COMMIT BAD_SEQUENCE／CRC_ERROR | BEGIN offset / raw IDs / DLC / bitmap / CRC and bounded replay records | J：block RAM | Handle according to error category and retry limits |
| END succeeds but no new App log | reset / boot decision / vector / startup / App IRQ and board initialization | K: Startup validation | Also check APP_READY / live INFO and functional execution |

### M. Source reading order

| Topic to understand | Actual source link | Starting function / symbol |
| --- | --- | --- |
| File loading and UI metadata | [main_frame_image.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_image.cpp) | `LoadBinaryFromPath`／`ValidateLoadedFirmwareImage`／`UpdateFirmwareImageInfoText` |
| Ready / Missing and Start button | [main_frame_workflow.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/main_frame_workflow.cpp) | `UpdateUi`／`OnBnClickedStartFirmwareUpdate` |
| Offline App metadata validation | [firmware_update_profile.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/firmware_update_profile.cpp) | `ParseMetadata`／`InspectImage`／`ValidateImage` |
| worker rechecks / workflow | [worker_can_workflows.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/worker_can_workflows.cpp) | `ProcessDiscoverF13Boot`／`ValidateF13BootTarget`／`ProcessProgramF13Boot` |
| BIN versus live target | [worker_format.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/worker_format.cpp) | `ImageMatchesTarget` |
| Update state machine | [f13_boot_update.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/f13_boot_update.cpp) | `RunUpdate`／`AbortAfterStart` |
| CAN packet creation / ACK decoding | [f13_boot_profile.cpp](https://github.com/released/simple_renesas_isp_tool/blob/main/src/core/f13_boot_profile.cpp) | `Client::GetTargetInfo`／`StageMetadata`／`SendBlock`／`End` |
| F24 UART parser／generic dispatch | [host_link_protocol.c](https://github.com/released/simple_renesas_isp_tool/blob/main/firmware/RL78_F24_Bridge_app/host_link_protocol.c) | `HostLink_Process`／`evaluate_parser`／`dispatch_request` |
| F24 burst record validation | [can_burst.inc](https://github.com/released/simple_renesas_isp_tool/blob/main/firmware/common/can_burst.inc) | `cb_decode`／`cb_next` |
| F24 nonblocking CAN transaction | [host_link_can_process.inc](https://github.com/released/simple_renesas_isp_tool/blob/main/firmware/RL78_F24_Bridge_app/host_link_can_process.inc) | `process_can_transaction`／`next_burst_frame` |
| F24 driver／RX queue | [can_fd_module.c](https://github.com/released/simple_renesas_isp_tool/blob/main/firmware/RL78_F24_Bridge_app/can_fd_module.c) | `CAN_HostTransmit`／`CAN_HostPollTransmit`／`CAN_RxQueuePop` |
| F13 CAN reception and Flash entry | [can_boot_transport.c](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/hal/isp/can_boot_transport.c) | `CAN_BootRead`／`CAN_BootReceive`／`CAN_BootWrite`／`CAN_BootSend` |
| F13 metadata staging / contracts | [can_boot_metadata.inc](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/can_boot_metadata.inc) | `MetadataStage`／`MetadataSeal`／`MetadataValid` |
| F13 raw segments／bitmap／CRC | [can_boot_block.inc](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/hal/isp/can_boot_block.inc) | `BlockBegin`／`BlockSegment`／`BlockCheck` |
| F13 reset and revalidation | [custom_func.c](https://github.com/released/RL78_F13_Boot_loader_CAN/blob/main/custom_func.c) | `hardware_init` / `loop` / `verify_application_checksum`<br>`r_main.c` retains the startup adapter |

- To adapt a project, first fix partition / vector ABI / board clock, then generate metadata / CRC from image build settings.
- Update Tool target profile and device Boot contracts together, then validate every gate in this chapter.
- Adding ordinary App IRQ within the established ABI / layout / update protocol does not itself require Boot changes.
- Changing the update interface or image contract requires reevaluating Boot.
- See [Boot/App porting](https://released.github.io/slide_boot_loader_for_RL78/#boot-app-porting).


Physical disconnection / power loss, the full fault matrix, prolonged high-speed reliability,
and each custom App IRQ / startup still require validation records on the corresponding hardware.
<!-- CAN_WALKTHROUGH_END -->

---

[Previous: CAN / CAN FD App update](can-update.html) · [Guide home](index.html) · [Next: UART / Xmodem / I2C operations](serial-isp.html)
