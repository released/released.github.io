[Knowledge base home](https://released.github.io/) · [Simple Renesas ISP Tool and MCU bridge operations](index.html)

<a id="article_top"></a>

# MCU host firmware and self-update

Misc / UART Host App updates, Host projects and vector settings.

<a id="host-bridge-firmware"></a>

## MCU CAN host: update Host App through Misc / UART

This section updates the PC-connected host App itself through host Boot UART.

1. Open + Probe Host, then switch to Misc.
2. `Read Bridge Update Info` reads host MCU, partitions and App information.
3. For APP, press `Enter Bridge Boot (UART)` and the Tool reconnects at 115200<br>For BOOT, proceed directly to the next step.
4. Load `*_bridge_update.bin` and check HOST APP, MCU, metadata and CRC.
5. Confirm `Update HOST APP` to update.
6. After completion, press `Run Validated Bridge App`; the Tool reconnects and confirms App information automatically.

```mermaid
flowchart TD
    INFO["Probe MCU CAN host / Read Info"] --> MODE{"LIVE Host mode?"}
    MODE -->|APP| ENTER["Misc / Enter Bridge Boot"]
    ENTER --> LINK["Recheck identity at 115200"]
    MODE -->|BOOT| IMAGE["Load Host App BIN / metadata"]
    LINK --> IMAGE
    IMAGE --> STAGE["Stage and validate complete metadata"]
    STAGE --> UPDATE["BEGIN / update Host App / END"]
    UPDATE --> RUN["Run Validated Bridge App"]
    RUN --> PROBE["Tool reconnects on the same COM and confirms Host App automatically"]
```

### Initial Host installation

- Boot-only MOT, programmer App `_flash.mot` and Misc `_bridge_update.bin` filenames / downloads are maintained in [Delivery files and installation ranges](#downloads).
- Install Boot with a programmer, then update App through Misc.
- Alternatively, install paired Boot and App MOT with a programmer.


- Host Boot reserves 20 KiB, App starts at 0x5000 and the final 1 KiB is reserved.
- Host Boot retains fixed UART115200.
- For normal Host Link connection rates, see [Update policy and communication rates](#image-update-policy).


<!-- TOOL_BRIDGE_MEDIA_BEGIN -->
<a id="bridge-update-example"></a>

### Host App update screenshots

The following uses F24 (MCU CAN host). Misc updates the PC-connected host App itself at fixed UART115200.
For initial Boot MOT, programmer App MOT and Misc BIN selection, see [Download and operation overview](https://released.github.io/slide_simple_renesas_isp_tool/#downloads).

- Inspect Misc **LIVE Host mode** before choosing the next step.
- This information comes from the connected Host descriptor.
- A loaded BIN does not establish whether the board is currently running App or Boot.


| Reported Host state | Next step | Enter Bridge Boot |
| --- | --- | --- |
| BOOT without a valid App (such as immediately after Boot installation) | Load HOST APP BIN → Update HOST APP → Run Validated Bridge App | Already in Boot<br>The disabled button shows `Bridge Boot active` |
| BOOT with a valid App | Update directly<br>To start the installed App only, press Run Validated Bridge App | Already in Boot; no further Enter needed |
| APP, running Host App (routine update) | Enter Bridge Boot (UART) → confirm Boot → load / check BIN → Update HOST APP → Run | Switch to Boot first |
| Writing, CRC and metadata readback complete; still in Boot | **Run Validated Bridge App**<br>Do not repeat writing | No Enter needed |
| Mode unconfirmed | Open + Probe Host, then Read Bridge Update Info | Unavailable until a valid mode is obtained |

- Misc left-side guidance and Preflight follow this mode.
- While busy, show the last confirmed mode and wait guidance; after completion, the operation result determines the next step.
- The Enter Boot screenshot below demonstrates a **routine APP → BOOT update**.
- If BOOT is already reported after initial Boot installation, proceed from step 1 directly to step 3.


#### 1. Load Host App BIN

- Select Misc and load `RL78_F24_Bridge_app_bridge_update.bin`.
- Check HOST BRIDGE destination, MCU, metadata, CRC MATCH and UART115200.
- Device App BIN is rejected for a destination mismatch.


[![Misc loads Host App BIN and checks destination](images/tool_operation/tool_Bridge_update1_load_image.jpg)](images/tool_operation/tool_Bridge_update1_load_image.jpg)

#### 2. Confirm Host mode; enter Boot only from App

- Press `Read Bridge Update Info` to read current information.
- Press `Enter Bridge Boot (UART)` **only when APP is reported**.
- Check HOST BRIDGE, COM and MCU in the confirmation dialog.
- This enters Boot without App erase / write.
- For BOOT, skip Enter and check update requirements directly.


[![Confirm switching Host App to Bridge Boot](images/tool_operation/tool_Bridge_update2_enter_boot.jpg)](images/tool_operation/tool_Bridge_update2_enter_boot.jpg)

#### 3. Confirm Host Boot connection

- After entering Boot from App, wait for the Tool to Probe again on the same COM / 115200.
- If already in Boot, check the live descriptor directly.
- Update only after the destination reports BOOT and prerequisite Ready.
- `Bridge Boot active` means already in Boot, rather than a missing Boot entry step.


[![Reconnect and confirm Host Boot mode and update requirements](images/tool_operation/tool_Bridge_update3_enter_boot.jpg)](images/tool_operation/tool_Bridge_update3_enter_boot.jpg)

#### 4. Confirm and write Host App

- Press `Update HOST APP`, check file, MCU, App start and size, then confirm writing.
- Maintain UART and power.
- Boot / option / reserved regions are outside Misc App writing scope.


[![Confirm Host App update range and UART writing](images/tool_operation/tool_Bridge_update4_start_update.jpg)](images/tool_operation/tool_Bridge_update4_start_update.jpg)

#### 5. Writing complete; still in Boot

- `Host App update complete - RUN required` means image writing, CRC and metadata readback passed; **App has not started yet**.
- Explicit RUN is next; no reflashing is needed.
- The write result is saved automatically as a Firmware update report; view it with `Open Last Report`.
- [Report operations](https://released.github.io/slide_simple_renesas_isp_tool/#update-html-report) explains storage and interpretation.


[![Host App written; RUN still required](images/tool_operation/tool_Bridge_update5_after_update.jpg)](images/tool_operation/tool_Bridge_update5_after_update.jpg)

#### 6. Run Validated Bridge App

Press `Run Validated Bridge App`, check HOST BRIDGE destination and confirm.

[![Confirm execution of validated Host App](images/tool_operation/tool_Bridge_update6_run_valid.jpg)](images/tool_operation/tool_Bridge_update6_run_valid.jpg)

#### 7. Host App startup confirmation

- The Tool reconnects on the same COM and rereads / checks installed App information automatically.
- `Host App startup confirmed` and `[COMPLETE] Host App is running` indicate completion of this stage.
- Other device interfaces such as CAN can then be selected.
- A Log counter marked unavailable means no comparable pre/post-restart snapshot exists for that run; it does not itself mean App update failure.
- `Open Last Report` now opens this RUN confirmation report.
- The earlier write report remains in `reports/`.


[![Automatic reconnection and Host App confirmation after RUN](images/tool_operation/tool_Bridge_update7_update_finish.jpg)](images/tool_operation/tool_Bridge_update7_update_finish.jpg)
<!-- TOOL_BRIDGE_MEDIA_END -->

### Recovery entry

Hold SW1 (P32 LOW) and reset / power-cycle to enter host Boot.
Use the Tool to Probe at 115200, confirm Boot information and update App with the Misc flow above.

<!-- F24_APP_IRQ_BEGIN -->
<a id="host-app-engineering"></a>

### F24 (MCU CAN host): App project

This section supports developers reading or adapting host firmware.

| Source directory | Contents |
| --- | --- |
| `firmware/RL78_F24_Bridge_boot` | Host Boot、UART recovery |
| `firmware/RL78_F24_Bridge_app` | Host App、Host Link dispatch、bus service |
| `firmware/f24_board` | Shared board / driver / SC |
| `firmware/f24_bridge_common` | Host App partition and self-update contract |

#### Configuration, parsing and interface responsibilities

Host App owns `app_image_config.h` and `app_irq_handlers.h`.
Edit release information and IRQ mapping through C header files.
Run Build / Rebuild in CS+; existing hooks generate tables and package automatically.
MCU builds require no Python or JSON configuration files.

| Source | Responsibility | Change scope |
| --- | --- | --- |
| The App's `app_image_config.h` | Version, build, board ID, role and allowed update interfaces | App release settings<br>Identity and interfaces must match the Boot contract |
| The App's `app_irq_handlers.h` | `APP_IRQ_HANDLERS(X)` maps vector byte address to ISR | Interrupts used by App functionality |
| `f24_bridge_common/image_metadata_config.h` | MCU identity, Flash partitions, Boot version, IRQ ABI and fixed UART | Project configuration<br>Check Boot / App, linker and backend together when changing it |
| `f24_bridge_common/image_metadata_profile.c/.h` | Compose expected live descriptor values from project configuration | MCU / board profile, without register operations |
| `common/bridge_image_metadata.c/.h` | BUR1 / BUI1 field decoding, format validation and contract comparison | Portable C90 module without update commands or Flash driver |
| `common/bridge_update_contract.h`、`bridge_update_engine.c/.h` | Update commands, state machine and Flash callback | Reception, staging, CRC and update timing |
| `f24_bridge_common/boot_app_handoff.h` | no-init RAM addresses for recovery cookie and IRQ owner | startup / linker / handoff settings |

- Pre-build generates `bridge_vectors.asm` / `f24_app_identity.generated.h`.
- Post-build checks actual linked App identity, vector destinations and RETI / RETB, then packages the update image.
- Regenerating the header alone does not change an already compiled image's identity.
- Rebuild on mismatch.


```mermaid
flowchart TD
    CONFIG["Host App C headers and ISR sources"] --> GEN["App-local pre-build validation"]
    GEN --> TABLE["Vector table and identity"]
    TABLE --> LINK["CC-RL link / map"]
    LINK --> CHECK{"linked identity / IRQ match configuration?"}
    CHECK -->|No| STOP["Stop packaging; check configuration and rebuild"]
    CHECK -->|Yes| PACK["Package App BIN / flash MOT"]
    PACK --> UPDATE["Misc updates Host App"]
```

#### Edit App metadata

- Open `app_image_config.h` in the App project.
- Each define comment includes purpose, example and change conditions.


| Define | Example | Interpretation |
| --- | --- | --- |
| `APP_IMAGE_VERSION` | `0x00010600UL` = 1.6.0 | `0x00MMmmpp`, one byte each<br>Not a date or decimal string |
| `APP_IMAGE_BUILD` | `20261017UL` | Release identifier, permits 0..0xFFFFFFFE |
| `APP_IMAGE_TARGET_ID` | `0x0101U` | Equals the Boot board ID<br>Changing only to `0xF33BU` stops generation |
| `APP_IMAGE_ROLE` | `2U` = HOST BRIDGE APP | This project uses 2<br>Undefined values such as `5U` stop generation |
| `APP_IMAGE_UPDATE_TRANSPORTS` | `0x04U` = UART | bitmap: CAN=0x01, I2C=0x02, UART=0x04<br>This contract requires UART |

- For example, to release 1.6.1, change version and build only, then clean build App.
- Boot and App versions are independent release identities and need not match numerically.
- The Host App version provides identification.
- Updates still depend on board / partition / compatibility and CRC checks.


- Misc update UART is fixed at 115200, defined by `image_metadata_config.h`.
- Runtime App Host Link 115200 / 460800 / 921600, CAN bitrate and I2C speed do not change this update contract.
- Magic, core / region lengths and policy format are defined by `bridge_image_metadata.h` / `image_policy.h`.
- Retain the format contract when releasing App.


#### Edit App IRQ mapping

- Add `X(vector, handler)` in App `app_irq_handlers.h`.
- Vector is the hardware vector byte address, sourced from project `iodefine.h` interrupt definitions and the MCU hardware manual Interrupt Functions table.
- For example, `INTST0=0x16` maps to the table UART send ISR.
- The slot address is `0x5000 + 0x16 × 2 = 0x502C`.


To add a normal interrupt, register the ISR C file in App MTPJ, then add its X-macro entry:

```c
/* Example INTP0 mapping; initialize its flag/mask/pin separately. */
X(0x08, app_aux_irq)
```

- ISR uses a global interrupt pragma without `vect=`, and the compiler generates RETI.
- Pre-build checks valid vector, duplicates, actual registered sources and ISR definitions, producing a complete 64-slot table.
- Unlisted normal IRQ uses the default ISR.
- App still configures hardware initialization, flags and mask.
- Adding mapping within the fixed vector interface needs no Boot or linker table-length changes.


#### Porting metadata C modules

| API | Input | Success means |
| --- | --- | --- |
| `Bu_ParseManifest(p, length, &manifest)` | At least 128 bytes of BUR1 core | Valid core fields and geometry format |
| `Bu_ParseMetadataRegion(p, length, &manifest)` | Complete 256 bytes | Valid core and all final 128 bytes are FF |
| `Bu_ParseInfo(p, length, &info)` | At least 96 bytes of BUI1 descriptor | Valid live descriptor format |
| `Bu_MatchesDevice(&manifest, &info)` | Two parsed records | Matching board, MCU, partitions, UART, IRQ ABI and minimum Boot |

- Parse API checks null / available length and returns 1 or 0.
- Do not use output on failure.
- Decode little-endian fields from a byte buffer without casting a wire buffer to C struct.
- The compiler must provide 8-bit `uint8_t`, 16-bit `uint16_t` and 32-bit `uint32_t`.
- Existing projects obtain these from toolchain `stdint.h`.
- `Bu_Read16/32` and `Bu_Write16/32` are low-level helper functions used after validating a 2 / 4-byte range.
- Format and contract validity do not establish full image CRC, signature or bootability.
- The update engine and Boot check full CRC and execution conditions.


- When porting, register metadata C files separately in Boot / App compilation and retain `image_policy.h` format definitions.
- Provide the MCU contract through a local config / profile, then connect update-engine Flash callback, UART reception and linker / startup.
- Only the backend uses MCU register / Flash library interfaces.
- The metadata parser does not reference these interfaces.


#### App-only build

1. Create a local App project retaining MTPJ, startup, both C header files and source registration.
2. Pre-build uses `prepare_f24_app_irq.ps1 -AppProject "."`.
3. Post-build uses `package_f24_bridge.ps1 -Kind app -AppProject "."`.
4. Open the selected App project's `.mtpj` in CS+ and select `DefaultBuild`.
5. Use the project's configured CC-RL and select **Build / Rebuild**.
6. Check Output for successful compilation, linking and pre/post-build checks.

Packaging outputs `<專案名>_bridge_update.bin` and `<專案名>_flash.mot`.
Table generation and packaging check App mapping, BR destinations and RETI / RETB.
Update operations are maintained in [Misc / UART](https://released.github.io/slide_simple_renesas_isp_tool/#host-bridge-firmware).

#### Smart Configurator

SC configuration is `firmware/f24_board/f24_board.scfg`.
After moving or regenerating SC, use `prepare_f24_bridge_projects.ps1 -Kind app` to reconcile App relative paths and source registration, then build App.
For Host Boot hardware changes, reconcile and build separately with `-Kind boot`.
<!-- F24_APP_IRQ_END -->


<!-- REPORT_HOST_REASONS_BEGIN -->
<a id="host-boot-停留原因"></a>

<a id="host-boot-stay-reasons"></a>

#### Host Boot stay reason

| Host Boot stay reason | Interpretation |
| --- | --- |
| No valid App | No valid image marker yet |
| Metadata invalid | metadata structure / reserved mismatch |
| Contract mismatch | MCU / board / partition / update contract mismatch |
| CRC mismatch | Installed image full CRC mismatch |
| SW1 recovery | recovery button requests staying in Boot |
| Flash failure | Flash initialization / erase / write failure |
| ENTER request | App explicitly requests Boot |
| Update complete | END validated; awaiting explicit RUN |
<!-- REPORT_HOST_REASONS_END -->

---

[Previous: Custom Transfer communication validation](custom-transfer.html) · [Guide home](index.html) · [Next: MCU device project entry points](device-guides.html)
