[Knowledge base](https://released.github.io/) · [RH850 Bootloader](index.html) · [Boot / App porting and Flash](porting.html)

<a id="article_top"></a>

# RH850/F1KM-S1 Flash library and IDE implementation

Create model-specific Boot / App projects and configure Flash, RAM, IRQ and handoff.

<details>
<summary>Same topic by MCU family</summary>

**Same topic across families:** [RL78](../slide_boot_loader_for_RL78/flash-library.html) · [RH850](../slide_boot_loader_for_RH850/flash-library-rh850.html) · [RA6](../slide_boot_loader_for_RA6/flash-library.html) · [U5L](../slide_boot_loader_for_U5L/flash-library.html)

</details>

<!-- TASK_BODY_BEGIN -->
<!-- TASK_AID_BEGIN -->
[IDE settings and special-file operations](ide-settings.html#ide-rh850)
<!-- TASK_AID_END -->

<!-- TASK_AID_BEGIN -->
**Common prerequisites:** [Memory contract, project setup and acceptance](flash-library.html#flash-library-workshop)
<!-- TASK_AID_END -->

<a id="flash-only-rh850"></a>

### RH850/F1KM-S1: CS+, FCL and handoff steps

[Complete the common workflow and acceptance setup first](flash-library.html#flash-library-workshop)

This path uses `R7F701684`, CPU `120 MHz`, Code Flash `1 MiB` and the current EVM. Other F1KM parts require their own capacity/block table.

#### 1. Create CS+ Boot/App projects

1. Select `File → New → Create New Project` for separate Boot and App projects, using `RH850`, `CC-RH` and device `R7F701684`.
2. Configure board clocks: external `16 MHz`, CPU `120 MHz`. Establish GPIO/timer/independent Log before Flash integration<br>the data peripheral is not a Flash initialization prerequisite.
3. Use `Add → Add Files` for this project's vendor startup, generated clock/system code, library, assembly adapter and required reset/IRQ helpers. Register only one reset and interrupt-table implementation.
4. Keep Boot reset at `0` and all Boot load addresses below `0x10000`. App entry is `0x10000`, exception table `0x10200`, complete INTBP table `0x10400`, ordinary code `0x11000`.
5. In compiler Property linker sections, compare the `.mtpj` files in the [Boot project](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART) and [App project](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART_app), preserving section names and CPU ABI.
6. The custom-protocol project excludes Metadata/descriptor sources and example packaging hooks. Preserve entry, exception/IRQ space and unused holes, then package with the common raw BIN workflow.

#### 2. Add FCL and RAM placement

1. Add vendor source/header files from `FCL` and `FCL_user` and the local include paths, following the [FCL Type T01 manual](https://www.renesas.com/en/document/apn/rh850-code-flash-libraries).
2. Retain `R_FCL_NO_BFA_SWITCH` and `R_FCL_HANDLER_CALL_INTERNAL` in `FCL_user/fcl_cfg.h`. These select the F1KM path<br>do not substitute another device's FCU-copy options.
3. Set CPU frequency `120` and work RAM `0xFEDF8000` in `fcl_descriptor.h`. Place `FCL_RESERVED` there in the linker with size `0x7000`<br>exclude it from ordinary Boot/App RAM and stack.
4. In ordinary read mode, call `R_FCL_Init()` followed by `R_FCL_CopySections()` on success. With the current internal-handler mode, wrap `R_FCL_Execute()` with `FCLUser_Open()`/`FCLUser_Close()`.
5. Set the first request to `R_FCL_CMD_PREPARE_ENV` and require final status `R_FCL_OK`. Keep the request and data buffer valid in RAM, saving/masking IRQ state for the complete call.
6. Query `R_FCL_CMD_GET_BLOCK_CNT` and `R_FCL_CMD_GET_BLOCK_END_ADDR` to verify capacity and the first App block. After eight low-address `8 KiB` blocks, App uses `32 KiB` blocks.
7. For example, App address `0x10000` maps to erase index `8`, and `0x18000` to index `9`. request `R_FCL_CMD_ERASE` with count `1` means one block<br>`address / 0x8000` is not the index.
8. `R_FCL_CMD_WRITE` uses a destination address, count `1` and a four-byte-aligned RAM buffer for one `256`-byte page. Perform readback after page completion and read-mode restoration.
9. Use the [complete Flash adapter](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/flash/device_flash.c) and geometry checks for range guards. Do not print Log, run Flash-resident ISRs or start another request during Flash busy time.

#### 3. IRQ, Boot-to-App and App-to-Boot

1. Retain the complete App `512`-entry IRQ table and exception table<br>unused entries point to a default handler. Add peripheral IRQ mapping from the selected device configuration.
2. Both Boot and App startup initialize required RAM ECC and preserve handoff at `0xFEDFFFF0`. Follow device ECC-safe handling before reading uninitialized Flash/RAM.
3. Boot validates the raw-image checksum, entry and complete vectors. After stopping data/timer activity and saving handoff, use `Device_JumpAsm()` from the [actual CPU assembly](https://github.com/released/Sample_Project_RH850_S1_ISP_Boot_loader_UART/blob/main/hal/device/device_cpu.asm).
4. This path executes DI, sets INTBP `0x10400`, EBASE `0x10200` and PSW state, executes `synci` and branches to `0x10000`. App startup establishes its stack, gp/ep and data/BSS.
5. After the custom return service sends its complete reply, App calls `Device_RequestReset(BOOT_APP_ENTER_REQUEST)`. Retain this function and reset helper from current `custom_func.c`<br>the ISP parser is unnecessary.
6. Boot checks request/complement and reset cause, consumes the one-shot request and stays active. Cold startup does not trust residual RAM requests<br>an invalid App also keeps Boot active.

For RH850 raw image checksum/readback, retain `hal/device/device_read.c`: first copy the RAM reader with `Device_ReadPrepare()`, then use `Device_FlashRead()`. Preserve `RAM_READ` and `READ_RAM` sections and ECC save/restore to avoid exceptions when reading unprogrammed areas after an interrupted update.

If App origin changes, update assembly INTBP, EBASE, entry and the App linker together. A capacity change in a C header does not alter fixed branches.
<!-- FLASH_LIBRARY_WORKSHOP_END -->

<!-- TASK_BODY_END -->

---

[Reading tasks](porting.html) · [Guide home](index.html)
